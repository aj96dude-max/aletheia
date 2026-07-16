from pydantic import BaseModel, Field
from typing import List, Dict, Any, Literal, Optional

class VerificationRequest(BaseModel):
    query: str = Field(..., description="User statement, history, or complex claim to verify")
    max_sources_per_claim: int = Field(5, description="Number of evidence chunks to retrieve per atomic claim")

class EvidenceItem(BaseModel):
    source_title: str
    source_url: str
    snippet: str
    retrieval_timestamp: str
    metadata: Dict[str, Any] = {}

class NLIScore(BaseModel):
    claim: str
    evidence_snippet: str
    source_url: str
    source_title: str
    entailment_prob: float
    contradiction_prob: float
    neutral_prob: float
    predicted_relation: Literal["Entailment", "Contradiction", "Neutral"]

class ClaimVerdict(BaseModel):
    atomic_claim: str
    verdict: Literal["TRUE", "FALSE", "MISLEADING", "UNVERIFIABLE"]
    confidence_score: float
    nli_evaluations: List[NLIScore]
    clinical_breakdown: str
    cited_sources: List[Dict[str, str]]

class VerificationResponse(BaseModel):
    overall_verdict: Literal["TRUE", "FALSE", "MISLEADING", "UNVERIFIABLE"]
    clinical_summary: str
    claims: List[ClaimVerdict]
    execution_log: List[Dict[str, Any]] = []
