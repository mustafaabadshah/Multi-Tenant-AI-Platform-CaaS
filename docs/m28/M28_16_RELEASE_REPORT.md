# M28.16 & M28.18.1 Release Verification Report

## Executive Summary
This document establishes verifiable local release readiness for **M28.16** (Groq Rate-Limit Recovery, Gemini Model Compatibility, Disciplined Token Budgeting, Conversational URL Retention, and Educational Quiz Generation) and **M28.18.1** (Deterministic User Intent Classification, Dynamic Knowledge Grounding Modes, and Citation Anti-Hallucination Integrity).

---

## 1. Root Cause Analyses & Fixed Issues

### A. Empty KB / Hallucinated Answers (`tr_44b83ef2dc85405d`)
- **Observed Behavior:** When all documents/KBs were detached, the assistant still answered questions with specific machine learning model details and hallucinated `[1]`, `[2]` bracket citations.
- **Root Cause:**
  1. `context.py` contained hardcoded domain text inside global behavioral rules mentioning solar irradiance, Bi-LSTM, and CNN architectures.
  2. The system prompt unconditionally instructed the LLM to format assertions with bracket badges `[1]`, `[2]` even when zero reference documents were provided.
- **Fix:**
  - Removed domain-specific text from global system prompts.
  - Added conditional citation instructions: when `knowledge_blocks` is empty, system prompt explicitly asserts `NO KNOWLEDGE BASE SOURCES ATTACHED` and strictly forbids generating bracket citations.
  - Introduced `SourceIntent` and `filter_substantive_relevance` to discard background documents for pure capability queries.

### B. Gemini Streaming HTTP 404 (`tr_e5eeae162b35455b`)
- **Observed Behavior:** `Error: Gemini streaming failed: HTTP 404 - { "error": { "code": 404, "message": "models/gemini-1.5-flash is not found for API version v1beta, or is not supported for generateContent" } }`.
- **Root Cause:**
  1. Default model was `gemini-1.5-flash`, which is deprecated on `v1beta` `generateContent`.
  2. URL construction prefixed `/models/` without stripping leading `models/`, risking duplicate paths.
  3. 404 was erroneously mapped to `LLMConnectionError`.
- **Fix:**
  - Updated default model resolution to `gemini-3.5-flash-lite` (with `gemini-3.8-flash` in catalog; configurable via `GEMINI_DEFAULT_MODEL`).
  - Added path normalization to strip leading `models/`.
  - Mapped HTTP 404 directly to `LLMModelUnavailableError` with `MODEL_UNAVAILABLE` error category and actionable UI guidance.
  - Implemented `list_available_models` to query supported methods via Google API.

### C. Groq 429 Rate Limit Exhaustion (`tr_0c3983c22a024f37`)
- **Observed Behavior:** Rate limit exceeded: Limit 8000, Used 6216, Requested 4443. Please try again in 19.94s.
- **Root Cause:**
  1. Default model `openai/gpt-oss-120b` has an 8,000 TPM limit on Groq Free.
  2. The RAG pipeline appended all candidate chunks into the prompt without a knowledge token cap, consuming 4,443 tokens and overflowing the available budget.
- **Fix:**
  - Updated default Groq model to `openai/gpt-oss-20b` (active Free/Developer tier default; configurable via `GROQ_DEFAULT_MODEL`).
  - Added chunk-level `max_knowledge_tokens=1200` budget.
  - Conservative token estimation: `len(text) / 3.3`.
  - Bounded academic research preprints to top 2 arXiv papers and 650 chars.
  - Parsed `retry-after` from headers and body regex (`try again in Xs`), displaying friendly retry countdowns.

### D. Conversational URL Forgetting
- **Observed Behavior:** Assistant forgot a W3Schools URL shared 4–5 turns earlier.
- **Root Cause:** History was capped at 10 messages, dropping earlier shared links from context.
- **Fix:**
  - Increased history retrieval to 25 messages (`limit(25)`).
  - Added cross-turn URL link harvesting and domain-agnostic hostname matching to resolve follow-up inquiries.

### E. Educational Assessment & Quiz Formatting
- **Observed Behavior:** Output cramped questions, options, and answers horizontally in a markdown table.
- **Fix:**
  - Added educational quiz formatting guidelines in `context.py`: options A–D must appear on separate indented lines, with a dedicated `Answer Key & Explanations` section at the end.

---

## 2. Test Verification Matrix

| Test Suite | Total Tests | Status | Duration |
|---|---|---|---|
| `backend/tests/test_m28_18_real_workflow_verification.py` | 11 | **PASS (11/11)** | 2.6s |
| `backend/tests/test_m28_16_intent_and_knowledge_mode.py` | 16 | **PASS (16/16)** | 1.8s |
| `backend/tests/test_m28_16_provider_limits_and_model_resolution.py` | 21 | **PASS (21/21)** | 2.1s |
| `backend/tests/test_groq_and_api_hardening.py` | 10 | **PASS (10/10)** | 1.2s |
| `backend/tests/test_m28_12_groq_tool_choice_and_research_search.py` | 29 | **PASS (29/29)** | 2.3s |
| **Backend Total** | **87** | **PASS (87/87)** | **10.0s** |
| `frontend` Jest & Node Test Suites | 52 | **PASS (52/52)** | 3.9s |
| `frontend` TypeScript (`tsc --noEmit`) | Full AST | **PASS (0 errors)** | 15.1s |
| `frontend` Next.js Production Build (`next build`) | 24 routes | **PASS (24/24 static/prerender)** | 20.1s |


---

## 3. Preservation of Accepted M28.15 Workflows
1. **Upload & Save to PF:** Deterministic single-KB destination policy remains 100% active.
2. **Ingestion & Hybrid RAG:** Bounded polling lifecycle and pgvector hybrid search remain 100% active.
3. **Back, Forward & Refresh:** URL deep-linking query synchronization remains 100% active.
4. **Historical Cricket Document:** Preserved in Neon PostgreSQL without data loss.

---

## 4. Release Gate Status
- **Final Verdict:** `LOCAL_PASS_STAGING_APPROVAL_REQUIRED`
- **Zero unapproved git commits, pushes, or Render deployments have been initiated.**
