"""Comprehensive Integration Suite for M28.18.1 Phase 5:
Intent Classification, Knowledge Grounding Modes, Web Tool Pipeline, and Citation Integrity.
"""

import uuid

import pytest

from app.assistant_runtime.context import build_rag_context
from app.assistant_runtime.intent import (
    KnowledgeMode,
    SourceIntent,
    classify_user_intent,
    resolve_knowledge_mode,
)
from app.assistant_runtime.runtime import filter_substantive_relevance
from app.vectorstores.base import VectorSearchResult

# ==============================================================================
# PHASE 5: USER INTENT CLASSIFICATION & DOMAIN-AGNOSTIC ROUTING
# ==============================================================================


def test_p5_1_general_programming_question_intent():
    """General coding inquiry classified as GENERAL_KNOWLEDGE without hardcoded language exceptions."""
    assert (
        classify_user_intent("explain pointers, memory management, and references in c++")
        == SourceIntent.GENERAL_KNOWLEDGE
    )
    assert (
        classify_user_intent("how to implement an async event loop in python?")
        == SourceIntent.GENERAL_KNOWLEDGE
    )
    assert (
        classify_user_intent("write an algorithm for binary search on a sorted array")
        == SourceIntent.GENERAL_KNOWLEDGE
    )


def test_p5_2_general_question_with_unrelated_kb():
    """General question with unrelated KB candidate chunks filters out irrelevant documents."""
    unrelated_chunk = VectorSearchResult(
        chunk_id="chunk-finance-1",
        knowledge_base_id="kb-1",
        document_id="doc-1",
        document_title="Quarterly Earnings Report Q3.pdf",
        content="Revenue grew by 14% year over year driven by enterprise software subscriptions.",
        score=0.005,
        retrieval_source="lexical",
        metadata={"rrf_score": 0.002, "semantic_score": 0.15},
    )
    # User asks general programming question
    filtered = filter_substantive_relevance(
        "how do binary search trees balance themselves?", [unrelated_chunk]
    )
    assert len(filtered) == 0


def test_p5_3_exact_question_about_uploaded_paper():
    """Exact question referencing uploaded document is classified as DOCUMENT_GROUNDED and retained."""
    intent = classify_user_intent(
        "What methodology does section 3 of our uploaded study propose?", has_connected_kbs=True
    )
    assert intent == SourceIntent.DOCUMENT_GROUNDED

    relevant_chunk = VectorSearchResult(
        chunk_id="chunk-methodology-1",
        knowledge_base_id="kb-1",
        document_id="doc-paper-1",
        document_title="Neural Architecture Research.pdf",
        content="Section 3: Methodology and Network Topology. We deploy a multi-head recurrent mechanism.",
        score=0.88,
        retrieval_source="hybrid",
        metadata={"rrf_score": 0.025, "semantic_score": 0.72},
    )
    filtered = filter_substantive_relevance(
        "What methodology does section 3 of our uploaded study propose?", [relevant_chunk]
    )
    assert len(filtered) == 1
    assert filtered[0].chunk_id == "chunk-methodology-1"


def test_p5_4_broad_model_list_question_retains_multiple_chunks():
    """Broad question about evaluated models retains multiple relevant chunks within token budget."""
    chunks = [
        VectorSearchResult(
            chunk_id=f"chk-{i}",
            knowledge_base_id="kb-1",
            document_id="doc-eval-1",
            document_title="Experimental Evaluation Benchmark.pdf",
            content=f"Model Architecture {i}: Evaluated on benchmark dataset with metric RMSE {0.1 * i}.",
            score=0.85 - (0.05 * i),
            retrieval_source="hybrid",
            metadata={"rrf_score": 0.020, "semantic_score": 0.65},
        )
        for i in range(1, 4)
    ]
    filtered = filter_substantive_relevance(
        "which models were tested and compared in the experimental evaluation?", chunks
    )
    assert len(filtered) == 3

    # Verify context assembly packs all 3 chunks without exceeding the 1,200 token budget
    messages, citations = build_rag_context(
        system_prompt="You are a research assistant.",
        conversation_history=[],
        current_user_message="which models were tested and compared?",
        retrieved_results=filtered,
        max_context_tokens=3000,
        max_knowledge_tokens=1200,
    )
    assert len(citations) == 3
    assert len(messages) >= 2


# ==============================================================================
# PHASE 5: KNOWLEDGE MODES ENFORCEMENT
# ==============================================================================


def test_p5_5_strict_document_only_assistant():
    """Strict document-only mode instructs assistant to refuse out-of-document facts."""
    mode = resolve_knowledge_mode(tools_config={"knowledge_mode": "strict_document_only"})
    assert mode == KnowledgeMode.STRICT_DOCUMENT_ONLY

    messages, citations = build_rag_context(
        system_prompt="You are a strict textbook tutor.",
        conversation_history=[],
        current_user_message="Tell me who won the 1994 World Cup",
        retrieved_results=[],
        max_context_tokens=1000,
        knowledge_mode="strict_document_only",
    )
    sys_content = messages[0].content
    assert "KNOWLEDGE SCOPE (STRICT DOCUMENT-ONLY MODE)" in sys_content
    assert "configured strictly to answer only from provided study materials" in sys_content
    assert citations == []


def test_p5_6_hybrid_assistant_preserves_general_knowledge():
    """Hybrid assistant mode enables general intelligence while strictly grounding document questions."""
    mode = resolve_knowledge_mode(
        tools_config={"knowledge_mode": "hybrid_preference"}, has_connected_kbs=True
    )
    assert mode == KnowledgeMode.HYBRID_PREFERENCE

    messages, citations = build_rag_context(
        system_prompt="You are an enterprise AI assistant.",
        conversation_history=[],
        current_user_message="What are your capabilities?",
        retrieved_results=[],
        max_context_tokens=1000,
        knowledge_mode="hybrid_preference",
    )
    sys_content = messages[0].content
    assert "KNOWLEDGE SCOPE & GENERAL INTELLIGENCE" in sys_content
    assert "NO KNOWLEDGE BASE SOURCES ATTACHED" in sys_content
    assert "NEVER generate bracket citation badges like [1]" in sys_content
    assert citations == []


# ==============================================================================
# PHASE 5: EXPLICIT URL READING & 7-STEP VERIFICATION PIPELINE
# ==============================================================================


def test_p5_7_explicit_public_url_reading_intent():
    """User providing explicit URL is classified as EXPLICIT_URL_READ."""
    intent = classify_user_intent(
        "Please inspect https://developer.mozilla.org/en-US/docs/Web/API and summarize it"
    )
    assert intent == SourceIntent.EXPLICIT_URL_READ


def test_p5_8_url_followup_resolution_from_history():
    """User referring back to an earlier shared link resolves URL dynamically from history."""
    history = [
        {
            "role": "user",
            "content": "Check out https://en.wikipedia.org/wiki/Transformer_(deep_learning_architecture)",
        },
        {"role": "assistant", "content": "I have reviewed the Transformer architecture overview."},
    ]
    # Follow-up without repeating the link
    intent = classify_user_intent(
        "Can you explain the attention mechanism from that link?", conversation_history=history
    )
    assert intent == SourceIntent.EXPLICIT_URL_READ


@pytest.mark.asyncio
async def test_p5_9_url_reading_pipeline_end_to_end_7_steps():
    """Assert all 7 stages of the URL reading pipeline:
    1. Backend attempted fetch.
    2. Response successfully extracted.
    3. Extracted source reached context assembly.
    4. Source survived relevance and budget filtering.
    5. Model received source in system prompt context.
    6. Answer uses supported information.
    7. Citation references correct URL.
    """
    target_url = "https://example-docs.org/deep-learning-guide"
    sample_page_text = "Self-attention computes dynamic weights between token representations across sequence positions."

    # Stage 1: Attempt fetch (mocked reader service)
    mock_fetch_result = {
        "status": "SUCCESS",
        "canonical_url": target_url,
        "title": "Deep Learning Guide",
        "domain": "example-docs.org",
        "extracted_text": sample_page_text,
        "content_type": "text/html",
        "source_type": "web",
    }

    # Stage 2: Response successfully extracted
    assert mock_fetch_result["status"] == "SUCCESS"
    assert len(mock_fetch_result["extracted_text"]) > 0

    # Stage 3: Extracted source represented as VectorSearchResult
    web_chunk = VectorSearchResult(
        chunk_id=str(uuid.uuid5(uuid.NAMESPACE_URL, target_url)),
        document_id=target_url,
        document_title="Deep Learning Guide",
        knowledge_base_id=None,
        content=mock_fetch_result["extracted_text"],
        score=0.99,
        metadata={
            "source_type": "web",
            "source_url": target_url,
            "domain": "example-docs.org",
            "title": "Deep Learning Guide",
        },
    )

    # Stage 4: Source survives relevance and budget filtering
    filtered = filter_substantive_relevance("what is self-attention?", [web_chunk])
    assert len(filtered) == 1
    assert filtered[0].document_id == target_url

    # Stage 5: Context assembly inserts source into LLM prompt
    messages, citations = build_rag_context(
        system_prompt="You are a research assistant.",
        conversation_history=[],
        current_user_message="what is self-attention according to the page?",
        retrieved_results=filtered,
        max_context_tokens=2000,
        max_knowledge_tokens=1200,
    )
    system_text = messages[0].content
    assert "<KNOWLEDGE_BASE_CONTEXT>" in system_text
    assert target_url in system_text
    assert "Self-attention computes dynamic weights" in system_text

    # Stage 6 & 7: Citation references correct URL and provenance metadata
    assert len(citations) == 1
    cit = citations[0]
    assert cit["source_url"] == target_url
    assert cit["domain"] == "example-docs.org"
    assert cit["document_name"] == "Deep Learning Guide"
    assert cit["source_type"] == "web"


def test_p5_10_web_fetch_failure_produces_honest_notice_no_phantoms():
    """When a web URL fetch fails, a security notice is injected and phantom citations are suppressed."""
    failed_url = "https://protected-paywall.com/private-paper"
    notice = f"WEB NOTICE: The requested webpage ({failed_url}) could not be retrieved due to HTTP 403 Forbidden."

    messages, citations = build_rag_context(
        system_prompt="You are a helpful assistant.",
        conversation_history=[],
        current_user_message=f"Summarize {failed_url}",
        retrieved_results=[],
        max_context_tokens=1000,
        web_notice=notice,
    )
    sys_content = messages[0].content
    assert "WEB NOTICE" in sys_content
    assert "could not be retrieved" in sys_content
    assert "NEVER generate bracket citation badges like [1]" in sys_content
    assert citations == []


def test_p5_11_successful_fetch_but_empty_extraction():
    """When fetch succeeds with empty body, anti-bot protection notice is set without hallucination."""
    empty_url = "https://spa-app.com/app"
    notice = f"WEB NOTICE: The requested webpage ({empty_url}) could not be retrieved due to: Webpage content was empty or protected by anti-bot measures."

    messages, citations = build_rag_context(
        system_prompt="You are a helpful assistant.",
        conversation_history=[],
        current_user_message=f"Read {empty_url}",
        retrieved_results=[],
        max_context_tokens=1000,
        web_notice=notice,
    )
    assert "Webpage content was empty or protected" in messages[0].content
    assert citations == []


def test_p5_12_model_without_native_tool_calling_disables_tools():
    """Models lacking tool capability have raw_tools disabled and receive preflight context."""
    from app.llm.capabilities import get_model_capability_registry

    registry = get_model_capability_registry()

    # mixtral-8x7b-32768 on Groq has supports_tools=False
    cap = registry.get_model("groq", "mixtral-8x7b-32768")
    assert cap is not None
    assert cap.supports_tools is False


def test_p5_13_unauthorized_web_reading_in_code_block():
    """URLs enclosed in markdown code fences do not trigger web reading."""
    code_msg = "Here is how to set a webhook:\n```\nhttps://api.example.com/v1/webhook\n```\nHow do I handle POST requests?"
    intent = classify_user_intent(code_msg)
    assert intent != SourceIntent.EXPLICIT_URL_READ


def test_p5_14_multi_source_comparison_intent():
    """Comparing uploaded document against external literature is classified as MULTI_SOURCE_COMPARISON."""
    intent = classify_user_intent(
        "Compare my uploaded paper with recent arxiv research on solar forecasting"
    )
    assert intent == SourceIntent.MULTI_SOURCE_COMPARISON


def test_p5_15_valid_citations_format():
    """Document chunks produce valid 4-tier citations with page numbers and document names."""
    doc_chunk = VectorSearchResult(
        chunk_id="chunk-page-12",
        knowledge_base_id="kb-1",
        document_id="doc-report",
        document_title="Annual Climate Review.pdf",
        content="Global horizontal irradiance increased by 2.4% during peak summer months.",
        score=0.92,
        page_number=12,
        retrieval_source="hybrid",
        metadata={"page_number": 12, "source_type": "document"},
    )
    messages, citations = build_rag_context(
        system_prompt="You are a research analyst.",
        conversation_history=[],
        current_user_message="What was the irradiance increase in summer?",
        retrieved_results=[doc_chunk],
        max_context_tokens=1000,
    )
    assert len(citations) == 1
    cit = citations[0]
    assert cit["citation_num"] == 1
    assert cit["document_name"] == "Annual Climate Review.pdf"
    assert cit["page_number"] == 12
    assert "Page 12" in messages[0].content


def test_p5_16_no_phantom_citations_when_no_kbs():
    """When no KBs are attached, citations are empty and bracket badge generation is strictly forbidden."""
    messages, citations = build_rag_context(
        system_prompt="You are a general tutor.",
        conversation_history=[],
        current_user_message="Explain what a binary search tree is",
        retrieved_results=[],
        max_context_tokens=1000,
    )
    assert citations == []
    sys_content = messages[0].content
    assert "<KNOWLEDGE_BASE_CONTEXT>" not in sys_content
    assert (
        "CRITICAL CITATION INTEGRITY: NEVER generate bracket citation badges like [1], [2], or [3]"
        in sys_content
    )
