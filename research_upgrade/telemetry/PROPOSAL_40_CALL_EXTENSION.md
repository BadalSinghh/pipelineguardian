# Phase 6 Proposal — Limited K=1 Token-Telemetry Extension (Awaiting Approval)

- **Status:** **NOT EXECUTED** (0 API calls made). Separate $K=1$ telemetry extension; will not be merged into original $K=3$ Phase 10 results.
- **Selection Strategy:** 20 notebooks stratified by source length from the $N=62$ common set (10 shorter, 10 medium-length within the 7,000 ITPM preflight cap).
- **Call Budget:** `llm_only` ($K=1$, 20 calls) + `llm_with_context` ($K=1$, 20 calls) = **40 calls total**.
- **Uncertainty & Quota:** Based on `7,000` ITPM / `1,000` OTPM Groq limits and 25s pacing, 40 calls require ~17 minutes wall-clock; exact token consumption cannot be pre-verified until `usage_metadata` is captured live.
- **Telemetry Fields:** `timestamp`, `condition`, `nb_id`, `run_index`, `model`, `prompt_tokens`, `completion_tokens`, `total_tokens`, `latency_s`, `status`, `attempts` (no API keys logged).
- **Proposed Output Directory:** `research_upgrade/telemetry/runs_k1/` (with separate frozen config).
