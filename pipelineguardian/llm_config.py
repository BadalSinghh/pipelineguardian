"""
llm_config.py — single source of truth for all LLM configuration.

Every LLM-backed component (validation_strategy_reviewer, llm_only_auditor,
llm_context_auditor, and the LLM sub-path of hybrid_router) imports its
model/temperature from this file. No component hardcodes its own model string
or temperature value.

IMPORTANT: if you change LLM_MODEL or LLM_TEMPERATURE, you MUST bump
PROMPT_VERSION and/or CONTEXT_SCHEMA_VERSION (as applicable) and re-tag
`experiment-frozen` before running any more Yang-corpus evaluations. The
run_manifest.jsonl and experiment_config.yaml record these values at each run.

Model change history (recorded here rather than as a PROMPT_VERSION bump when
only the model or provider configuration changed, not the prompt text itself):
  v1 / llama-3.3-70b-versatile — original model (commit ae2a9bd)
  v1 / qwen/qwen3.8-27b        — model swapped (commit dc1eba2); LLM_MAX_TOKENS
                                   parameter added; prompt text (_build_prompt)
                                   is byte-for-byte unchanged. PROMPT_VERSION
                                   intentionally kept at v1 because no
                                   instruction or few-shot content changed.
                                   Yang-corpus LLM runs with the new model must
                                   be treated as a separate experimental
                                   condition from llama-3.3-70b runs — do not
                                   mix results across model versions.
"""

LLM_MODEL = "qwen/qwen3.8-27b"
LLM_PROVIDER = "groq"
LLM_TEMPERATURE = 0
LLM_MAX_TOKENS = 1500
LLM_RUNS_PER_NOTEBOOK = 3   # for llm_only, llm_with_context, hybrid during final Yang eval
PROMPT_VERSION = "v1"       # bump this and re-freeze if any prompt text changes
CONTEXT_SCHEMA_VERSION = "v1"  # bump this and re-freeze if NotebookContext fields change

# Stable identifier used in test assertions and benchmark metadata to confirm
# which model was active at the time a run was recorded.
MODEL_CHANGE_LOG = [
    {
        "commit": "ae2a9bd",
        "model": "llama-3.3-70b-versatile",
        "prompt_version": "v1",
        "note": "Original model at project launch.",
    },
    {
        "commit": "dc1eba2",
        "model": "qwen/qwen3.8-27b",
        "prompt_version": "v1",
        "note": (
            "Model swapped to qwen/qwen3.8-27b; LLM_MAX_TOKENS added. "
            "Prompt text unchanged — PROMPT_VERSION intentionally kept at v1."
        ),
    },
]
