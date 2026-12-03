"""Intent-aware source routing and knowledge mode policy for assistants.

Defines decision policies classifying user query intent and assistant knowledge mode:
1. SourceIntent: What evidence does the user query require?
   - GENERAL_KNOWLEDGE: Conceptual, coding, math, general questions without document reference.
   - DOCUMENT_GROUNDED: Specific questions about uploaded documents, study materials, or empirical results.
   - EXPLICIT_URL_READ: Explicit request to read, extract, or summarize a web URL.
   - EXTERNAL_RESEARCH: Request to search academic papers, preprints, or external research.
   - MULTI_SOURCE_COMPARISON: Comparison of internal documents against external research or web sources.
   - CONVERSATIONAL_FOLLOWUP: Follow-up turns referencing previous discussion.
   - CAPABILITY_QUERY: Inquiries about what the assistant knows or can do.

2. KnowledgeMode: How does the assistant govern external vs general knowledge?
   - HYBRID_PREFERENCE (default): Prioritize connected KB for domain queries; permit general knowledge for general topics.
   - STRICT_DOCUMENT_ONLY: Strictly refuse to answer facts outside the connected documents.
   - GENERAL_KNOWLEDGE_ALLOWED: Open conversational knowledge.
   - WEB_ASSISTED: Actively leverages authorized web reading tools.
"""

import re
from enum import Enum
from typing import Any, Optional


class SourceIntent(str, Enum):
    GENERAL_KNOWLEDGE = "GENERAL_KNOWLEDGE"
    DOCUMENT_GROUNDED = "DOCUMENT_GROUNDED"
    EXPLICIT_URL_READ = "EXPLICIT_URL_READ"
    EXTERNAL_RESEARCH = "EXTERNAL_RESEARCH"
    MULTI_SOURCE_COMPARISON = "MULTI_SOURCE_COMPARISON"
    CONVERSATIONAL_FOLLOWUP = "CONVERSATIONAL_FOLLOWUP"
    CAPABILITY_QUERY = "CAPABILITY_QUERY"


class KnowledgeMode(str, Enum):
    HYBRID_PREFERENCE = "hybrid_preference"
    STRICT_DOCUMENT_ONLY = "strict_document_only"
    GENERAL_KNOWLEDGE_ALLOWED = "general_knowledge_allowed"
    WEB_ASSISTED = "web_assisted"


# Domain-agnostic query indicators for technical, programming, and mathematical inquiries
GENERAL_TECHNICAL_PATTERNS = (
    r"\b(?:code|coding|program|programming|script|scripting|syntax|function|functions|class|classes|method|methods|variable|variables|loop|loops)\b",
    r"\b(?:algorithm|algorithms|data structures?|binary tree|linked list|hash table|hash map|array|stack|queue|graph|recursion|sorting)\b",
    r"\b(?:math|mathematics|calculus|linear algebra|derivative|integral|probability|statistics|equation|formula)\b",
    r"\b(?:how to|how do i|how can i|explain|what is|what are|difference between|pros and cons|tutorial|implement|create a|write a)\b",
)


def resolve_knowledge_mode(
    tools_config: Optional[dict[str, Any]] = None,
    system_prompt: Optional[str] = None,
    template_id: Optional[str] = None,
    has_connected_kbs: bool = False,
) -> KnowledgeMode:
    """Resolve the effective knowledge mode for an assistant."""
    cfg = tools_config or {}
    explicit_mode = cfg.get("knowledge_mode")
    if explicit_mode:
        for mode in KnowledgeMode:
            if mode.value == explicit_mode.lower():
                return mode

    # Check for legacy explicit document-only flags
    if cfg.get("require_document_grounding") or template_id == "document_only":
        return KnowledgeMode.STRICT_DOCUMENT_ONLY

    # If system prompt specifically mandates strictly document-only behavior
    p_lower = (system_prompt or "").lower()
    if "strictly grounded in" in p_lower and "only answer from" in p_lower:
        return KnowledgeMode.STRICT_DOCUMENT_ONLY

    if has_connected_kbs:
        return KnowledgeMode.HYBRID_PREFERENCE

    return KnowledgeMode.GENERAL_KNOWLEDGE_ALLOWED


def classify_user_intent(
    user_message: str,
    conversation_history: Optional[list[dict[str, str]]] = None,
    has_connected_kbs: bool = False,
) -> SourceIntent:
    """Classify the primary source intent for a user message."""
    msg = user_message.strip()
    m_lower = msg.lower()

    # 1. Explicit URL reading intent
    # Look for HTTP/HTTPS URLs outside markdown code fences
    clean_msg = re.sub(r"```[\s\S]*?```", "", msg)
    clean_msg = re.sub(r"`[^`]*`", "", clean_msg)
    url_matches = re.findall(r"https?://[^\s<>'\"{}|\\^`]+", clean_msg)
    if url_matches and not re.search(
        r"\b(?:don't|do not|ignore)\b.*\b(?:url|link|page|web)\b", m_lower
    ):
        return SourceIntent.EXPLICIT_URL_READ

    # Check for follow-up reference to a past URL without hardcoded domain names
    past_link_phrases = (
        "the link",
        "this link",
        "that link",
        "the url",
        "this url",
        "the webpage",
        "that page",
        "the site",
        "that site",
        "from the link",
        "from the url",
        "from the webpage",
        "from the website",
        "from that link",
        "from that page",
    )
    if any(kw in m_lower for kw in past_link_phrases):
        if conversation_history:
            for hist in reversed(conversation_history):
                if re.search(r"https?://", hist.get("content", "")):
                    return SourceIntent.EXPLICIT_URL_READ

    # Check if user mentioned a domain present in conversation history URLs
    if conversation_history:
        for hist in reversed(conversation_history):
            content = hist.get("content", "")
            hist_urls = re.findall(r"https?://([a-zA-Z0-9\.\-]+)", content)
            for domain_host in hist_urls:
                parts = [
                    p
                    for p in domain_host.lower().split(".")
                    if len(p) > 2 and p not in ("www", "com", "org", "net", "edu", "gov", "io")
                ]
                if any(p in m_lower for p in parts):
                    return SourceIntent.EXPLICIT_URL_READ

    # 2. Multi-source comparison (combining uploaded/internal materials with external literature)
    comp_keywords = (
        "compare",
        "comparison",
        "versus",
        "vs",
        "benchmark against",
        "how does it compare",
        "difference between",
    )
    internal_keywords = (
        "my document",
        "my paper",
        "my study",
        "uploaded",
        "internal",
        "our document",
        "the pdf",
        "the study",
        "in the file",
    )
    external_keywords = (
        "recent research",
        "literature",
        "arxiv",
        "external papers",
        "current research",
        "web results",
        "other studies",
        "external research",
    )
    if any(c in m_lower for c in comp_keywords) and (
        (
            any(i in m_lower for i in internal_keywords)
            and any(e in m_lower for e in external_keywords)
        )
        or "compare my" in m_lower
        or "compare with recent" in m_lower
        or "compare against literature" in m_lower
    ):
        return SourceIntent.MULTI_SOURCE_COMPARISON

    # 3. External academic research
    acad_search_keywords = (
        "search papers",
        "search research",
        "search literature",
        "find papers",
        "find studies",
        "arxiv",
        "recent papers on",
        "latest research on",
        "academic search",
    )
    if any(k in m_lower for k in acad_search_keywords):
        return SourceIntent.EXTERNAL_RESEARCH

    # 4. Assistant capability queries (domain-agnostic)
    cap_patterns = (
        r"\b(?:what|tell me about your)\s+(?:capabilities|features|functions)\b",
        r"\b(?:what|do you have)\s+(?:knowledge|understanding|info)\b",
        r"\bwhat (?:can you do|are your capabilities|knowledge do you have)\b",
        r"\bwhat do you know about\b",
        r"\bwhat\s+are\s+you\s+(?:built|designed|made)\s+for\b",
        r"\bwhat\s+are\s+you\b",
        r"\bwhat\s+is\s+your\s+purpose\b",
        r"\bwho\s+are\s+you\b",
    )
    if any(re.search(p, m_lower) for p in cap_patterns) and not any(
        k in m_lower for k in ("in my", "in the uploaded", "in our document", "in the pdf")
    ):
        return SourceIntent.CAPABILITY_QUERY

    # 5. Document-grounded queries
    doc_explicit_patterns = (
        r"\b(?:in|according to|from|based on)\s+(?:my|the|our|this)\s+(?:paper|document|study|pdf|textbook|notes|file|materials?)\b",
        r"\bwhat does (?:the|my|this)\s+(?:paper|document|study|pdf|textbook)\s+(?:say|cover|evaluate|propose|show)\b",
        r"\b(?:uploaded|attached)\s+(?:study|paper|document|pdf|file|materials?)\b",
    )
    if any(re.search(p, m_lower) for p in doc_explicit_patterns):
        return SourceIntent.DOCUMENT_GROUNDED

    # Generalized empirical query indicators when KBs are connected (evaluating models, metrics, experiments, benchmarks)
    if has_connected_kbs:
        empirical_results_patterns = (
            r"\b(?:all models|list models|compare models|which models?|which model performed|best model|top model)\b",
            r"\b(?:models? used|models? evaluated|models? tested|architectures? tested)\b",
            r"\b(?:experimental results?|findings?|reported metrics?|accuracy|error rate|performance table|benchmark results?)\b",
            r"\b(?:mean rank|horizon|forecast|baseline|persistence|ablation|metrics?|loss|evaluation|table \d+|figure \d+)\b",
        )
        if any(re.search(p, m_lower) for p in empirical_results_patterns):
            return SourceIntent.DOCUMENT_GROUNDED

    # 6. General knowledge & technical inquiries
    if any(re.search(p, m_lower) for p in GENERAL_TECHNICAL_PATTERNS):
        if not any(re.search(p, m_lower) for p in doc_explicit_patterns):
            return SourceIntent.GENERAL_KNOWLEDGE

    # 7. Conversational follow-up
    if (
        conversation_history
        and len(m_lower.split()) <= 6
        and any(
            m_lower.startswith(w)
            for w in (
                "which",
                "what about",
                "and",
                "why",
                "how",
                "give an example",
                "show me",
                "can you",
            )
        )
    ):
        return SourceIntent.CONVERSATIONAL_FOLLOWUP

    # Default fallback
    if has_connected_kbs:
        return SourceIntent.DOCUMENT_GROUNDED
    return SourceIntent.GENERAL_KNOWLEDGE
