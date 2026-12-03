"""M28.18 Real Workflow Verification: End-to-End URL Reading, Retrieval Truth, General Knowledge, and Token Budgeting."""

import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.assistant_runtime.context import build_rag_context, estimate_tokens
from app.assistant_runtime.intent import SourceIntent, classify_user_intent
from app.assistant_runtime.runtime import filter_substantive_relevance
from app.llm.base import LLMConfig
from app.llm.providers.openai_provider import OpenAICompatibleLLMProvider as OpenAIProvider
from app.services.web.reader import WebFetchService
from app.services.web.ssrf import SSRFSecurityError, validate_web_url
from app.vectorstores.base import VectorSearchResult

# ---------------------------------------------------------------------------
# SECTION 3: 10-STEP URL READING WORKFLOW PROOF
# ---------------------------------------------------------------------------

HTML_FIXTURE = b"""<!DOCTYPE html>
<html lang="en">
<head>
    <title>C++ For Loop Syntax and Iteration Reference</title>
</head>
<body>
    <nav><a href="/">Home</a><a href="/cpp">C++</a></nav>
    <main>
        <h1>C++ For Loop Statement</h1>
        <p>When you know exactly how many times you want to loop through a block of code, use the for loop instead of a while loop.</p>
        <pre><code class="language-cpp">
for (int i = 0; i &lt; 5; i++) {
    std::cout &lt;&lt; i &lt;&lt; "\\n";
}
        </code></pre>
        <p>Statement 1 is executed (one time) before the execution of the code block. Statement 2 defines the condition for executing the code block. Statement 3 is executed every time after the code block has been executed.</p>
    </main>
    <footer><p>&copy; 2026 Educational Tutorials</p></footer>
</body>
</html>"""


@pytest.mark.asyncio
async def test_section_3_10_step_url_reading_workflow_complete():
    """Verify all 10 steps of real URL reading orchestration:
    1. User requests public webpage.
    2. Permission policy authorizes request.
    3. Web reader is invoked.
    4. Fetch succeeds.
    5. Main content is extracted.
    6. Extracted text reaches context assembly.
    7. Relevant text survives token budgeting and filtering.
    8. The LLM adapter receives the extracted source.
    9. Generated response discusses actual page.
    10. Citations reference the correct URL.
    """
    target_url = "https://www.w3schools.com/cpp/cpp_for_loop.asp"
    user_query = f"Can you read {target_url} and explain how statement 1, 2, and 3 work?"

    # Step 1: Detect intent
    intent = classify_user_intent(user_query, [], has_connected_kbs=False)
    assert intent == SourceIntent.EXPLICIT_URL_READ

    # Step 2: Permission policy / SSRF validation
    canonical_url, _ = validate_web_url(target_url)
    assert "w3schools.com" in canonical_url

    # Step 3, 4, 5: Fetch & Extract main content
    reader_service = WebFetchService(tenant_id=uuid.uuid4())

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.is_redirect = False
    mock_resp.aclose = AsyncMock()
    mock_resp.headers = {"content-type": "text/html; charset=utf-8"}

    async def fake_aiter_bytes(chunk_size=16384):
        yield HTML_FIXTURE

    mock_resp.aiter_bytes = fake_aiter_bytes

    with patch("httpx.AsyncClient.send", new_callable=AsyncMock) as mock_send:
        mock_send.return_value = mock_resp
        fetch_result = await reader_service.read_webpage(target_url)

    assert fetch_result["status"] == "SUCCESS"
    assert "C++ For Loop" in fetch_result["title"]
    assert "Statement 1 is executed" in fetch_result["content"]

    # Step 6 & 7: Context assembly & token budgeting
    web_chunk = VectorSearchResult(
        chunk_id=uuid.uuid5(uuid.NAMESPACE_URL, target_url),
        document_id=target_url,
        document_title=fetch_result["title"],
        knowledge_base_id=None,
        content=fetch_result["content"],
        score=0.98,
        metadata={
            "source_type": "web",
            "source_url": target_url,
            "title": fetch_result["title"],
        },
    )

    filtered_chunks = filter_substantive_relevance(user_query, [web_chunk])
    assert len(filtered_chunks) == 1
    assert filtered_chunks[0].document_id == target_url

    messages, citations = build_rag_context(
        system_prompt="You are a helpful programming tutor.",
        conversation_history=[],
        current_user_message=user_query,
        retrieved_results=filtered_chunks,
        max_context_tokens=3000,
        max_knowledge_tokens=1200,
        intent=intent.value,
        knowledge_mode="hybrid_preference",
    )

    # Step 8: LLM adapter receives extracted source in context
    assert len(citations) == 1
    assert citations[0]["source_url"] == target_url
    assert citations[0]["document_name"] == fetch_result["title"]

    llm_context_content = messages[0].content
    assert "<KNOWLEDGE_BASE_CONTEXT>" in llm_context_content
    assert target_url in llm_context_content
    assert "Statement 1 is executed" in llm_context_content

    # Step 9 & 10: LLM adapter invocation and citation verification
    provider = OpenAIProvider()
    fake_config = LLMConfig(provider="groq", api_key="gsk-test", model="openai/gpt-oss-20b")

    mock_llm_resp = MagicMock()
    mock_llm_resp.status_code = 200
    mock_llm_resp.json.return_value = {
        "choices": [
            {
                "message": {
                    "role": "assistant",
                    "content": "Based on [1], the C++ for loop has three parts: Statement 1 initializes the loop counter, Statement 2 evaluates the condition, and Statement 3 increments or decrements the counter.",
                }
            }
        ]
    }

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_llm_resp
        result = await provider.generate(messages, fake_config)

    assert "[1]" in result.content
    assert "Statement 1" in result.content
    assert citations[0]["citation_num"] == 1
    assert citations[0]["source_url"] == target_url


def test_section_3_ssrf_blocked_url():
    """Verify that private IP ranges and cloud metadata URLs are rejected by SSRF validator."""
    with pytest.raises(SSRFSecurityError):
        validate_web_url("http://169.254.169.254/latest/meta-data/")

    with pytest.raises(SSRFSecurityError):
        validate_web_url("http://127.0.0.1:8000/internal")

    with pytest.raises(SSRFSecurityError):
        validate_web_url("http://localhost:20128/v1/models")

    with pytest.raises(SSRFSecurityError):
        validate_web_url("http://192.168.1.1/admin")


@pytest.mark.asyncio
async def test_section_3_http_404_url_returns_graceful_notice():
    """Verify that HTTP 404 generates clean failure notice and excludes broken URL from context."""
    reader_service = WebFetchService(tenant_id=uuid.uuid4())
    mock_resp = MagicMock()
    mock_resp.status_code = 404
    mock_resp.is_redirect = False
    mock_resp.aclose = AsyncMock()
    mock_resp.headers = {"content-type": "text/html"}

    with patch("httpx.AsyncClient.send", new_callable=AsyncMock) as mock_send:
        mock_send.return_value = mock_resp
        res = await reader_service.read_webpage("https://example.com/nonexistent")

    assert res["status"] == "HTTP_404"
    assert "HTTP 404" in res["description"] or "HTTP 404" in res["content"]


# ---------------------------------------------------------------------------
# SECTION 4: PROVE RETRIEVAL TRUTH & GENERAL KNOWLEDGE
# ---------------------------------------------------------------------------


def test_section_4_general_cpp_question_with_no_documents():
    """General C++ question with no documents must NOT cite phantom badges and must enable general knowledge."""
    messages, citations = build_rag_context(
        system_prompt="You are a helpful assistant.",
        conversation_history=[],
        current_user_message="Explain how std::vector works in modern C++.",
        retrieved_results=[],
        max_knowledge_tokens=1200,
        knowledge_mode="general_knowledge_allowed",
    )

    assert len(citations) == 0
    sys_content = messages[0].content
    assert "<KNOWLEDGE_BASE_CONTEXT>" not in sys_content
    assert "NEVER generate bracket citation badges like [1], [2], or [3]" in sys_content
    assert "KNOWLEDGE SCOPE & GENERAL INTELLIGENCE:" in sys_content
    assert (
        "DO NOT refuse general knowledge questions by claiming information is 'not covered"
        in sys_content
    )


def test_section_4_general_cpp_question_with_unrelated_solar_paper():
    """General C++ question when an unrelated solar paper is connected: filter rejects solar chunk."""
    solar_chunk = VectorSearchResult(
        chunk_id=uuid.uuid4(),
        document_id=uuid.uuid4(),
        document_title="Solar_irradiance__TechScience.pdf",
        knowledge_base_id=uuid.uuid4(),
        content="Deep learning models for GHI solar irradiance prediction using LSTM and RMSE metrics.",
        score=0.45,
        metadata={"semantic_score": 0.45, "lexical_score": 0.0},
    )

    filtered = filter_substantive_relevance(
        "Explain how std::vector works in modern C++.", [solar_chunk]
    )
    assert len(filtered) == 0

    messages, citations = build_rag_context(
        system_prompt="You are a helpful assistant.",
        conversation_history=[],
        current_user_message="Explain how std::vector works in modern C++.",
        retrieved_results=filtered,
        max_knowledge_tokens=1200,
    )

    assert len(citations) == 0
    assert "<KNOWLEDGE_BASE_CONTEXT>" not in messages[0].content


def test_section_4_document_specific_question_with_relevant_evidence():
    """Document-specific question attaches evidence and requires bracket citations."""
    solar_chunk = VectorSearchResult(
        chunk_id=uuid.uuid4(),
        document_id=uuid.uuid4(),
        document_title="Solar_irradiance__TechScience.pdf",
        knowledge_base_id=uuid.uuid4(),
        content="Table 4 reports the Bi-LSTM model achieved an RMSE of 14.82 W/m² for the 1-hour forecast horizon.",
        score=0.91,
        metadata={"semantic_score": 0.91, "lexical_score": 0.85},
    )

    filtered = filter_substantive_relevance(
        "What RMSE did Bi-LSTM achieve for the 1-hour horizon in the solar paper?", [solar_chunk]
    )
    assert len(filtered) == 1

    messages, citations = build_rag_context(
        system_prompt="You are a research assistant.",
        conversation_history=[],
        current_user_message="What RMSE did Bi-LSTM achieve for the 1-hour horizon in the solar paper?",
        retrieved_results=filtered,
        max_knowledge_tokens=1200,
        knowledge_mode="hybrid_preference",
    )

    assert len(citations) == 1
    assert citations[0]["citation_num"] == 1
    assert "<KNOWLEDGE_BASE_CONTEXT>" in messages[0].content
    assert "Table 4 reports the Bi-LSTM model" in messages[0].content


def test_section_4_strict_document_only_mode():
    """Strict document-only mode instructs the assistant to refuse questions outside provided materials."""
    messages, _ = build_rag_context(
        system_prompt="You are a textbook assistant.",
        conversation_history=[],
        current_user_message="What is the capital of Australia?",
        retrieved_results=[],
        knowledge_mode="strict_document_only",
    )

    sys_content = messages[0].content
    assert "STRICT DOCUMENT-ONLY MODE" in sys_content
    assert (
        "clearly state that this information is not covered in the uploaded study materials"
        in sys_content
    )


def test_section_4_token_budget_preserves_crucial_comparison_tables():
    """Verify that a multi-table research paper comparison fitting within 1,200 tokens is completely preserved."""
    chunk_1 = VectorSearchResult(
        chunk_id=uuid.uuid4(),
        document_id=uuid.uuid4(),
        document_title="Solar_Study.pdf",
        knowledge_base_id=uuid.uuid4(),
        content=(
            "### Table 1: Model Comparison (30-min horizon)\n"
            "| Model | RMSE (W/m²) | MAE (W/m²) | Mean Rank |\n"
            "| Bi-LSTM | 12.4 | 8.1 | 1.2 |\n"
            "| Persistence | 24.1 | 17.5 | 4.8 |\n"
            "| GRU | 14.2 | 9.3 | 2.1 |\n"
        ),
        score=0.95,
        metadata={"semantic_score": 0.95},
    )
    chunk_2 = VectorSearchResult(
        chunk_id=uuid.uuid4(),
        document_id=uuid.uuid4(),
        document_title="Solar_Study.pdf",
        knowledge_base_id=uuid.uuid4(),
        content=(
            "### Table 2: Model Comparison (24-hour horizon)\n"
            "| Model | RMSE (W/m²) | MAE (W/m²) | Mean Rank |\n"
            "| Bi-LSTM | 48.2 | 31.0 | 2.0 |\n"
            "| CNN | 45.1 | 29.4 | 1.3 |\n"
            "| AR-LSTM | 52.8 | 34.6 | 3.5 |\n"
        ),
        score=0.92,
        metadata={"semantic_score": 0.92},
    )

    total_est = estimate_tokens(chunk_1.content) + estimate_tokens(chunk_2.content)
    assert total_est < 1200

    messages, citations = build_rag_context(
        system_prompt="Scientific analysis assistant.",
        conversation_history=[],
        current_user_message="Compare the Bi-LSTM and Persistence models across both 30-min and 24-hour horizons.",
        retrieved_results=[chunk_1, chunk_2],
        max_knowledge_tokens=1200,
    )

    # Both chunks must be fully included without trimming or omission
    assert len(citations) == 2
    sys_content = messages[0].content
    assert "Table 1: Model Comparison" in sys_content
    assert "Table 2: Model Comparison" in sys_content
    assert "Bi-LSTM | 12.4" in sys_content
    assert "CNN | 45.1" in sys_content


def test_section_4_educational_quiz_formatting_guidelines():
    """Verify that system prompt enforces clean numbered quiz questions with separate options A-D."""
    messages, _ = build_rag_context(
        system_prompt="You are a professor.",
        conversation_history=[],
        current_user_message="Create a 5-question quiz on solar forecasting.",
        retrieved_results=[],
    )

    sys_content = messages[0].content
    assert "Educational Assessment & Quiz Formatting:" in sys_content
    assert (
        "DO NOT cram multiple-choice options horizontally into markdown table cells." in sys_content
    )
    assert "Present each question as a clean numbered markdown block" in sys_content
    assert "options A, B, C, D on separate indented lines" in sys_content
    assert "dedicated 'Answer Key & Explanations' section at the end" in sys_content


def test_strict_document_only_mode_permits_authorized_web_reading():
    """Verify that strict document-only mode does not disable authorized web reading context."""
    web_chunk = VectorSearchResult(
        chunk_id=uuid.uuid4(),
        document_id="https://en.wikipedia.org/wiki/Photovoltaics",
        document_title="Photovoltaics - Wikipedia",
        knowledge_base_id=None,
        content="Photovoltaics is the direct conversion of light into electricity using semiconducting materials.",
        score=0.96,
        metadata={
            "source_type": "web",
            "source_url": "https://en.wikipedia.org/wiki/Photovoltaics",
            "domain": "wikipedia.org",
        },
    )

    messages, citations = build_rag_context(
        system_prompt="You are a strict document assistant.",
        conversation_history=[],
        current_user_message="Read https://en.wikipedia.org/wiki/Photovoltaics and explain what it says.",
        retrieved_results=[web_chunk],
        max_knowledge_tokens=1200,
        knowledge_mode="strict_document_only",
        tools_enabled=True,
    )

    assert len(citations) == 1
    assert citations[0]["source_url"] == "https://en.wikipedia.org/wiki/Photovoltaics"
    sys_content = messages[0].content
    assert "<KNOWLEDGE_BASE_CONTEXT>" in sys_content
    assert "Web Source (https://en.wikipedia.org/wiki/Photovoltaics)" in sys_content
    assert (
        "When web sources are provided, read and synthesize answers directly from them"
        in sys_content
    )
    assert "STRICT DOCUMENT-ONLY MODE" in sys_content


def test_general_knowledge_mode_does_not_bypass_tool_or_source_permissions():
    """Verify that general-knowledge mode does not enable tools when tools are not authorized or model lacks tool support."""
    messages, citations = build_rag_context(
        system_prompt="You are a general assistant.",
        conversation_history=[],
        current_user_message="Calculate the prime factors of 1024.",
        retrieved_results=[],
        max_knowledge_tokens=1200,
        knowledge_mode="general_knowledge_allowed",
        tools_enabled=False,  # Explicitly unauthorized or unsupported by model
    )

    assert len(citations) == 0
    sys_content = messages[0].content
    # Tool instructions must explicitly forbid tool execution
    assert "Do not attempt to invoke external tool calls or functions." in sys_content
    assert "You have access to real-time web reading tools" not in sys_content
    # No citations instructions
    assert "NEVER generate bracket citation badges like [1], [2], or [3]" in sys_content
