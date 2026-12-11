import os


class Settings:
    APP_NAME: str = "BloodNow API"
    SECRET_KEY: str = "change-this-secret-in-production-bloodnow-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./bloodnow.db")

    # Email / verification settings
    FRONTEND_BASE_URL: str = "http://127.0.0.1:5173"
    EMAIL_VERIFICATION_EXPIRE_HOURS: int = 24
    DEV_MODE: bool = True  # When True, API responses may include verification link for local testing

    # Optional SMTP (leave empty to use dev log mode)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "noreply@bloodnow.local"
    SMTP_USE_TLS: bool = True

settings = Settings()
