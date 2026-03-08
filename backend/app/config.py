"""Gradiora Backend – Application Configuration."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Database
    database_url: str = "postgresql+asyncpg://gradiora:gradiora_pass@localhost:5432/gradiora_db"

    # Security
    secret_key: str = "change-this-to-a-random-secret-key-at-least-32-chars"
    jwt_algorithm: str = "HS256"
    jwt_expiration_minutes: int = 60

    # Server
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    backend_cors_origins: str = "http://localhost:3000"

    # ML
    ml_model_path: str = "./ml_engine/trained_models"
    risk_threshold_high: float = 0.7
    risk_threshold_medium: float = 0.4

    # Email
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    email_from: str = "noreply@gradiora.app"

    model_config = {"env_file": ".env", "extra": "ignore"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()
