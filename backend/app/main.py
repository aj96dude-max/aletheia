from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse
import json
from app.schemas import VerificationRequest, VerificationResponse
from app.services.verification_pipeline import run_verification_stream

app = FastAPI(
    title="Aletheia Fact-Verification & Lie Detection API",
    description="High-precision RAG + NLI Cross-Encoder Verification Engine",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/v1/verify", response_model=VerificationResponse)
async def verify_claim(request: VerificationRequest):
    """Synchronous endpoint returning full verification results and NLI logit breakdown."""
    try:
        final_result = None
        async for event in run_verification_stream(request.query, request.max_sources_per_claim):
            if event.get("event_type") == "VERDICT_COMPLETE":
                final_result = event.get("data")
        if not final_result:
            raise HTTPException(status_code=500, detail="Pipeline failed to produce final verdict.")
        return final_result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/v1/verify/stream")
async def verify_claim_stream(query: str = Query(..., description="Query string to verify"), max_sources: int = Query(5)):
    """Server-Sent Events (SSE) endpoint emitting real-time Inspector/Terminal updates."""
    async def event_generator():
        async for event in run_verification_stream(query, max_sources):
            yield {
                "event": event.get("event_type", "message"),
                "data": json.dumps(event)
            }
    return EventSourceResponse(event_generator())

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "Aletheia Verification Engine", "nli_cross_encoder": "nli-deberta-v3-large"}
