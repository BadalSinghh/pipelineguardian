"""
api.py — FastAPI backend wrapping agent.audit() and conditions.run_audit().

POST /audit accepts a notebook/script file upload (.ipynb or .py), an optional
CSV (for schema_inspector), an optional target column name, and an optional
`condition` ("production" | "rule_only" | "llm_only" | "llm_with_context" | "hybrid").
When `condition` is omitted or "production", behavior matches the default
production auditor (agent.audit).

Run locally: uvicorn pipelineguardian.api:app --reload
"""

import ast
import os
import tempfile
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pipelineguardian import agent
from pipelineguardian.conditions import AuditCondition, run_audit
from pipelineguardian.models import AuditReport
from pipelineguardian.tools.notebook_parser import load_source

app = FastAPI(title="PipelineGuardian API")

# CORS wide open deliberately: this is a public audit tool with no user data
# persistence and no auth, so there's nothing sensitive to protect by
# restricting origins. Tighten this if that ever changes.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _is_llm_configured() -> bool:
    load_dotenv()
    return bool(os.environ.get("GROQ_API_KEY", "").strip())


def _is_llm_dependency_error(exc: Exception) -> bool:
    if isinstance(exc, (TimeoutError, ConnectionError)):
        return True
    cls_name = type(exc).__name__.lower()
    mod_name = getattr(type(exc), "__module__", "").lower()
    msg = str(exc).lower()
    return (
        mod_name.startswith(("groq", "httpx", "httpcore", "openai", "langchain"))
        or "groq" in cls_name
        or "timeout" in cls_name
        or "connection" in cls_name
        or "outputparser" in cls_name
        or "authentication" in cls_name
        or "rate_limit" in cls_name
        or "ratelimit" in cls_name
        or "apistatus" in cls_name
        or "api_key" in msg
        or "groq_api_key" in msg
        or "tool_use_failed" in msg
        or "empty response" in msg
        or "timed out" in msg
        or "timeout" in msg
        or "connection error" in msg
        or "network unreachable" in msg
        or "rate limit" in msg
        or "429" in msg
        or "401" in msg
    )


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/capabilities")
def capabilities():
    return {
        "default_condition": "production",
        "conditions": [
            "production",
            AuditCondition.RULE_ONLY.value,
            AuditCondition.LLM_ONLY.value,
            AuditCondition.LLM_WITH_CONTEXT.value,
            AuditCondition.HYBRID.value,
        ],
        "llm_configured": _is_llm_configured(),
    }


@app.post("/audit", response_model=AuditReport)
async def audit_endpoint(
    source_file: UploadFile = File(..., description=".ipynb or .py file"),
    data_file: UploadFile | None = File(None, description="Optional CSV for schema_inspector"),
    target_col: str | None = Form(None),
    condition: str | None = Form(None),
):
    filename = source_file.filename or "upload.py"
    lower_filename = filename.lower()
    if not (lower_filename.endswith(".ipynb") or lower_filename.endswith(".py")):
        raise HTTPException(400, "source_file must be a .ipynb or .py file")

    norm_condition = (condition or "production").strip().lower()
    valid_conditions = {"production", *(c.value for c in AuditCondition)}
    if norm_condition not in valid_conditions:
        raise HTTPException(
            400,
            f"Unsupported condition '{condition}'. Expected one of: {sorted(valid_conditions)}",
        )

    requires_llm = norm_condition in {
        AuditCondition.LLM_ONLY.value,
        AuditCondition.LLM_WITH_CONTEXT.value,
        AuditCondition.HYBRID.value,
    }
    if requires_llm and not _is_llm_configured():
        raise HTTPException(
            503,
            f"LLM dependency unavailable: GROQ_API_KEY is not configured on the backend for condition '{norm_condition}'.",
        )

    suffix = ".ipynb" if lower_filename.endswith(".ipynb") else ".py"
    with tempfile.NamedTemporaryFile(mode="wb", suffix=suffix, delete=False) as tmp:
        tmp.write(await source_file.read())
        tmp_path = tmp.name

    df = None
    if data_file is not None:
        try:
            df = pd.read_csv(data_file.file)
        except Exception as e:
            os.unlink(tmp_path)
            raise HTTPException(400, f"Could not parse data_file as CSV: {e}")

    try:
        try:
            pset = load_source(tmp_path)
            ast.parse(pset.source)
        except SyntaxError as e:
            raise HTTPException(422, f"Python syntax error in uploaded source: {e}")
        except Exception as e:
            raise HTTPException(422, f"Could not parse source file: {e}")

        if norm_condition == "production":
            report = agent.audit(tmp_path, df=df, target_col=target_col)
        else:
            report = run_audit(
                tmp_path,
                AuditCondition(norm_condition),
                df=df,
                target_col=target_col,
            )
        report.source_path = filename  # don't leak the server tempfile path to the client
        return report
    except SyntaxError as e:
        raise HTTPException(422, f"Python syntax error in uploaded source: {e}")
    except HTTPException:
        raise
    except Exception as e:
        if _is_llm_dependency_error(e) or requires_llm:
            raise HTTPException(503, f"LLM dependency unavailable: {e}")
        raise HTTPException(422, f"Could not parse or audit source file: {e}")
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
