import secrets
import smtplib
from email.message import EmailMessage
from datetime import datetime, timedelta
from pathlib import Path
from app.core.config import settings


def generate_verification_token() -> str:
    return secrets.token_urlsafe(32)


def get_verification_expiry() -> datetime:
    return datetime.utcnow() + timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS)


def build_verification_link(token: str) -> str:
    base = settings.FRONTEND_BASE_URL.rstrip('/')
    return f"{base}/verify-email?token={token}"


def send_verification_email(to_email: str, name: str, token: str) -> dict:
    """Send verification email. Returns info dict with link (and dev flag)."""
    link = build_verification_link(token)
    subject = "Verify your BloodNow email address"
    body = f"""Hello {name},

Thank you for registering with BloodNow.

Please verify your email address by clicking the link below:
{link}

This link will expire in {settings.EMAIL_VERIFICATION_EXPIRE_HOURS} hours.

If you did not create this account, you can ignore this message.

BloodNow - Real-Time Blood Availability Finder
"""

    sent_via = "log"
    smtp_configured = bool(settings.SMTP_HOST and settings.SMTP_FROM_EMAIL)

    if smtp_configured:
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.SMTP_FROM_EMAIL
            msg["To"] = to_email
            msg.set_content(body)
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                if settings.SMTP_USERNAME:
                    server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(msg)
            sent_via = "smtp"
        except Exception as e:
            # Fall back to log so dev/testing still works
            _log_email(to_email, subject, body, error=str(e))
            sent_via = "log_fallback"
    else:
        _log_email(to_email, subject, body)

    result = {"sent_via": sent_via, "email": to_email}
    if settings.DEV_MODE:
        result["verification_link"] = link
    return result


def _log_email(to_email: str, subject: str, body: str, error: str = None) -> None:
    log_path = Path(__file__).resolve().parents[2] / "sent_emails.log"
    entry = (
        "\n" + "=" * 60 + "\n"
        f"Time: {datetime.utcnow().isoformat()}Z\n"
        f"To: {to_email}\n"
        f"Subject: {subject}\n"
        + (f"SMTP Error: {error}\n" if error else "")
        + "\n"
        + body
        + "\n"
    )
    try:
        with open(log_path, "a", encoding="utf-8") as f:
            f.write(entry)
    except Exception:
        pass
    # Also print for local dev visibility
    print(entry)
