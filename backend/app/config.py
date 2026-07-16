import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Aletheia Fact-Verification Engine"
    VERSION: str = "1.0.0"
    TAVILY_API_KEY: str = os.getenv("TAVILY_API_KEY", "")
    SERPAPI_API_KEY: str = os.getenv("SERPAPI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
    # Using nli-deberta-v3-large as required cross-encoder NLI engine
    NLI_MODEL_NAME: str = "cross-encoder/nli-deberta-v3-large"
    USE_TRANSFORMERS_NLI: bool = os.getenv("USE_TRANSFORMERS_NLI", "false").lower() == "true"
    NLU_CLAIM_MODEL: str = "FacebookAI/roberta-large-mnli"
    CONTRADICTION_THRESHOLD: float = 0.75
    ENTAILMENT_THRESHOLD: float = 0.70

    class Config:
        env_file = ".env"

settings = Settings()
