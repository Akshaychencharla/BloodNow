from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_sqlite_schema():
    """Lightweight MVP migration for SQLite: add new columns if missing."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return
    with engine.connect() as conn:
        # users table columns
        user_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()}
        if user_cols:
            if "is_email_verified" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN is_email_verified BOOLEAN DEFAULT 0"))
            if "email_verification_token" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN email_verification_token VARCHAR(255)"))
            if "email_verification_expires" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN email_verification_expires DATETIME"))
        # donors table columns
        donor_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(donors)")).fetchall()}
        if donor_cols:
            if "email" not in donor_cols:
                conn.execute(text("ALTER TABLE donors ADD COLUMN email VARCHAR(120)"))
        conn.commit()
