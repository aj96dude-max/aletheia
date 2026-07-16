import asyncio
import time
from typing import AsyncGenerator, Dict, Any, Optional
from app.services.claim_extractor import extract_atomic_claims
from app.services.retriever import retrieve_evidence_for_claim
from app.services.nli_engine import get_nli_engine
from app.services.verdict_synthesizer import synthesize_verdict
from app.config import settings

async def run_verification_stream(query: str, max_sources: int = 5) -> AsyncGenerator[Dict[str, Any], None]:
    start_time = time.time()
    execution_log = []

    def log_step(step_name: str, details: Any, level: str = "INFO") -> Dict[str, Any]:
        entry = {
            "timestamp": round(time.time() - start_time, 3),
            "step": step_name,
            "level": level,
            "details": details
        }
        execution_log.append(entry)
        return {"event_type": "INSPECTOR_LOG", "data": entry}

    yield log_step("INITIALIZATION", {"query": query, "nli_cross_encoder": settings.NLI_MODEL_NAME})

    llm = None
    if settings.OPENAI_API_KEY:
        try:
            from langchain_openai import ChatOpenAI
            llm = ChatOpenAI(model="gpt-4o", temperature=0.0)
        except Exception as e:
            yield log_step("LLM_INIT_NOTICE", {"message": f"OpenAI init fallback: {e}"}, level="WARN")

    # 1. Claim Extraction
    yield log_step("NLU_CLAIM_EXTRACTION_START", {"status": "Parsing input into atomic claims via RoBERTa/NLU logic..."})
    claims = await extract_atomic_claims(query, llm)
    yield log_step("NLU_CLAIM_EXTRACTION_DONE", {"extracted_claims": claims, "count": len(claims)})

    # 2. RAG & Knowledge Retrieval + 3. NLI Cross-Encoder Execution
    nli_engine = get_nli_engine()
    claims_nli_data = []

    for c in claims:
        yield log_step("RAG_SEARCH_START", {"claim": c, "max_results": max_sources})
        evidence = await retrieve_evidence_for_claim(c, max_sources)
        yield log_step("RAG_SEARCH_DONE", {"claim": c, "retrieved_chunks": len(evidence), "sources": [e["source_url"] for e in evidence]})

        yield log_step("NLI_CROSS_ENCODER_START", {"claim": c, "engine": settings.NLI_MODEL_NAME, "status": "Computing exact Contradiction/Entailment/Neutral softmax logits..."})
        nli_results = await asyncio.to_thread(nli_engine.evaluate_claim_evidence_pairs, c, evidence)
        yield log_step("NLI_CROSS_ENCODER_DONE", {"claim": c, "nli_evaluations": nli_results})

        claims_nli_data.append({
            "atomic_claim": c,
            "nli_evaluations": nli_results
        })

    # 4. Verdict Synthesis
    yield log_step("VERDICT_SYNTHESIS_START", {"status": "Synthesizing clinical verdicts under strict Aletheia system prompt..."})
    final_response = await synthesize_verdict(query, claims_nli_data, llm)
    final_response.execution_log = execution_log
    
    yield log_step("PIPELINE_COMPLETE", {"overall_verdict": final_response.overall_verdict, "total_time_s": round(time.time() - start_time, 3)})
    yield {"event_type": "VERDICT_COMPLETE", "data": final_response.model_dump()}
