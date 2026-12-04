"""Phase 6: Non-invasive Token Telemetry Design (0 API calls executed)."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


def extract_usage_record(
    raw_response: Any,
    *,
    condition: str,
    nb_id: str,
    run_index: int,
    model: str,
    latency_s: float,
    status: str,
    attempts: int = 1,
) -> dict:
    """Extract token usage from LangChain AIMessage.usage_metadata / response_metadata
    without logging any API keys or secrets.
    """
    usage = getattr(raw_response, "usage_metadata", None) or {}
    meta = getattr(raw_response, "response_metadata", None) or {}
    token_usage = meta.get("token_usage", {}) if isinstance(meta, dict) else {}

    prompt_tokens = usage.get("input_tokens") or token_usage.get("prompt_tokens")
    completion_tokens = usage.get("output_tokens") or token_usage.get("completion_tokens")
    total_tokens = usage.get("total_tokens") or token_usage.get("total_tokens")

    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "condition": condition,
        "nb_id": nb_id,
        "run_index": run_index,
        "model": model,
        "prompt_tokens": prompt_tokens,
        "completion_tokens": completion_tokens,
        "total_tokens": total_tokens,
        "latency_s": round(latency_s, 3),
        "status": status,
        "attempts": attempts,
    }
