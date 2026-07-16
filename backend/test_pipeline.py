import asyncio
import json
from app.services.verification_pipeline import run_verification_stream

async def main():
    print("=== Testing Aletheia Pipeline on False Premise ===")
    async for event in run_verification_stream("Water boils at 200 degrees Celsius under standard atmospheric conditions.", max_sources=3):
        if event["event_type"] == "INSPECTOR_LOG":
            print(f"[{event['data']['step']}] {event['data']['details']}")
        elif event["event_type"] == "VERDICT_COMPLETE":
            print("\n=== VERDICT SYNTHESIS COMPLETE ===")
            print(json.dumps(event["data"], indent=2))

if __name__ == "__main__":
    asyncio.run(main())
