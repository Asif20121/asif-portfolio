from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    environment: str = "development"
    database_url: str = "sqlite:///./portfolio.db"
    secret_key: str = Field(min_length=32)  # required: no default so a weak key can never ship
    access_token_minutes: int = 15
    refresh_token_days: int = 7
    cors_origins: str = "http://localhost:5173"
    upload_dir: str = "./uploads"
    max_image_mb: int = 5
    max_pdf_mb: int = 10
    public_base_url: str = "http://localhost:8000"
    trust_proxy: bool = False
    max_login_attempts: int = 5
    lockout_minutes: int = 15
    contact_rate_limit: int = 5          # messages per window per IP
    contact_rate_window: int = 3600
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    notify_email: str = ""               # where contact notifications are sent
    send_acknowledgement: bool = False

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_prod(self) -> bool:
        return self.environment.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
