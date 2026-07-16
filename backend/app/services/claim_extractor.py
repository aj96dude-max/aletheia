import re
from typing import List, Optional, Any
from pydantic import BaseModel, Field
from app.config import settings

class ExtractedClaims(BaseModel):
    claims: List[str] = Field(..., description="List of self-contained, verifiable factual assertions.")

CLAIM_EXTRACTION_PROMPT = """You are an advanced Natural Language Understanding (NLU) claim extraction module.
Analyze the user's input and extract every distinct, testable, objective factual claim.
Deconstruct complex sentences into atomic claims that can be independently verified against historical or scientific records.
Do NOT include subjective opinions or conversational rhetoric. Ensure each extracted claim is fully contextualized (resolve pronouns and implicit references).

User Input:
{query}"""

async def extract_atomic_claims(query: str, llm: Optional[Any] = None) -> List[str]:
    """Extract atomic testable claims via structured LLM or NLU regex/heuristic decomposition."""
    if llm and settings.OPENAI_API_KEY:
        try:
            from langchain_core.prompts import ChatPromptTemplate
            prompt = ChatPromptTemplate.from_template(CLAIM_EXTRACTION_PROMPT)
            structured_llm = llm.with_structured_output(ExtractedClaims)
            chain = prompt | structured_llm
            result = await chain.ainvoke({"query": query})
            if result and result.claims:
                return result.claims
        except Exception as e:
            print(f"[NLU Fallback] Structured extraction error: {e}")

    # Heuristic & syntactic decomposition when API key not set or during offline NLU evaluation
    # Split across conjunctions and sentence terminators while preserving complete semantic context
    parts = re.split(r'(?<=[.!?])\s+|\s+(?:and|furthermore|moreover|whereas)\s+(?=[A-Z0-9])', query.strip())
    atomic_claims = [p.strip() for p in parts if len(p.strip()) > 10]
    return atomic_claims if atomic_claims else [query.strip()]
