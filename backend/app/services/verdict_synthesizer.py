import json
from typing import List, Dict, Any, Optional
from app.schemas import ClaimVerdict, VerificationResponse, NLIScore
from app.config import settings

SYSTEM_PROMPT = """You are a clinical, hyper-logical verification engine. You do not generate creative fiction, opinions, or conversational filler. When a user inputs a statement, history, or claim, you will dissect it. If a premise is false, you will state 'FALSE' immediately and provide the empirical or historical data that refutes it. Cite sources using bracketed references. Maintain a cold, professional, and developer-like tone. Prioritize absolute factual accuracy above all else."""

SYNTHESIS_TEMPLATE = """You are synthesizing mathematical Natural Language Inference (NLI) scores and empirical evidence chunks to assign a rigorous verdict to each extracted claim.

Extracted Atomic Claim: {atomic_claim}

NLI Evaluation Matrix (Cross-Encoder Output):
{nli_matrix_json}

INSTRUCTIONS:
1. Examine the contradiction_prob and entailment_prob across the authoritative evidence items.
2. If mathematical contradiction_prob is high (>0.75) from credible empirical/historical records, assign verdict: "FALSE".
3. If entailment_prob is high (>0.70) supporting the claim without discrepancy, assign verdict: "TRUE".
4. If the claim contains both true and false elements or distorts context, assign verdict: "MISLEADING".
5. If evidence is inconclusive or non-existent, assign verdict: "UNVERIFIABLE".
6. Provide a clinical, developer-like breakdown citing specific evidence snippets and bracketed source URLs [1], [2].

Output MUST be strictly formatted as a JSON object matching the ClaimVerdict schema."""

async def synthesize_verdict(query: str, claims_data: List[Dict[str, Any]], llm: Optional[Any] = None) -> VerificationResponse:
    claim_verdicts = []
    has_false = False
    has_misleading = False
    has_unverifiable = False
    
    for c_item in claims_data:
        claim_text = c_item["atomic_claim"]
        nli_evals = c_item["nli_evaluations"]
        
        # Calculate aggregate confidence score & verdict from NLI probabilities
        if not nli_evals:
            v_type = "UNVERIFIABLE"
            conf = 0.0
        else:
            max_contra = max([e["contradiction_prob"] for e in nli_evals], default=0.0)
            max_entail = max([e["entailment_prob"] for e in nli_evals], default=0.0)
            if max_contra > 0.75:
                v_type = "FALSE"
                conf = max_contra
            elif max_entail > 0.70:
                v_type = "TRUE"
                conf = max_entail
            elif max_contra > 0.35 and max_entail > 0.35:
                v_type = "MISLEADING"
                conf = (max_contra + max_entail) / 2.0
            else:
                v_type = "UNVERIFIABLE"
                conf = max(max_contra, max_entail)

        if v_type == "FALSE": has_false = True
        elif v_type == "MISLEADING": has_misleading = True
        elif v_type == "UNVERIFIABLE": has_unverifiable = True

        clinical_breakdown = ""
        if llm and settings.OPENAI_API_KEY:
            try:
                from langchain_core.prompts import ChatPromptTemplate
                prompt = ChatPromptTemplate.from_messages([
                    ("system", SYSTEM_PROMPT),
                    ("user", SYNTHESIS_TEMPLATE)
                ])
                chain = prompt | llm
                synthesis_resp = await chain.ainvoke({
                    "atomic_claim": claim_text,
                    "nli_matrix_json": json.dumps(nli_evals, indent=2)
                })
                clinical_breakdown = synthesis_resp.content
            except Exception as e:
                print(f"[Verdict Synthesis LLM Fallback] {e}")

        if not clinical_breakdown:
            # Deterministic clinical synthesis strictly following SYSTEM_PROMPT
            if v_type == "FALSE":
                contra_sources = [e for e in nli_evals if e["predicted_relation"] == "Contradiction"]
                top_src = contra_sources[0] if contra_sources else nli_evals[0]
                clinical_breakdown = f"FALSE. Mathematical NLI evaluation registers high contradiction probability ({top_src['contradiction_prob']*100:.1f}%) against established empirical records. Evidence from [{top_src['source_title']}] specifically refutes this assertion: \"{top_src['evidence_snippet']}\" [1]."
            elif v_type == "TRUE":
                entail_sources = [e for e in nli_evals if e["predicted_relation"] == "Entailment"]
                top_src = entail_sources[0] if entail_sources else nli_evals[0]
                clinical_breakdown = f"TRUE. Cross-Encoder NLI evaluation verifies high entailment ({top_src['entailment_prob']*100:.1f}%) with no mathematical contradictions detected across retrieved scientific literature. Verified by [{top_src['source_title']}]: \"{top_src['evidence_snippet']}\" [1]."
            elif v_type == "MISLEADING":
                clinical_breakdown = f"MISLEADING. NLI evaluation detects conflicting probability distribution (Contradiction: {max_contra*100:.1f}%, Entailment: {max_entail*100:.1f}%), indicating partial empirical alignment coupled with contextual distortion or omission of critical scientific consensus."
            else:
                clinical_breakdown = "UNVERIFIABLE. Retrieved database evidence is non-conclusive and lacks sufficient cross-encoder entailment threshold to establish definitive factual truth."

        # Format sources
        cited_sources = [{"title": e["source_title"], "url": e["source_url"]} for e in nli_evals]
        
        # Convert raw dicts to NLIScore models if needed or pass validated
        validated_nli = [NLIScore(**e) if isinstance(e, dict) else e for e in nli_evals]

        claim_verdicts.append(ClaimVerdict(
            atomic_claim=claim_text,
            verdict=v_type,
            confidence_score=round(conf, 4),
            nli_evaluations=validated_nli,
            clinical_breakdown=clinical_breakdown,
            cited_sources=cited_sources
        ))

    # Determine overall verdict
    if has_false:
        overall = "FALSE"
        summary = "FALSE. One or more core premises have been mathematically contradicted by verified historical or scientific records. See clinical breakdown below."
    elif has_misleading:
        overall = "MISLEADING"
        summary = "MISLEADING. The premise contains verifiable factual distortions or lacks critical empirical context."
    elif has_unverifiable and not all([cv.verdict == "TRUE" for cv in claim_verdicts]):
        overall = "UNVERIFIABLE"
        summary = "UNVERIFIABLE. Insufficient empirical consensus or authoritative data exists to confirm or refute the claims."
    else:
        overall = "TRUE"
        summary = "TRUE. All extracted premises are fully entailed by verified scientific and historical data."

    return VerificationResponse(
        overall_verdict=overall,
        clinical_summary=summary,
        claims=claim_verdicts,
        execution_log=[]
    )
