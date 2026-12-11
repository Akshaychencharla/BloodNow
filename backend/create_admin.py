# Run this once to create the initial admin account.
# Usage (from backend folder): python create_admin.py
from app.db.database import SessionLocal, Base, engine, ensure_sqlite_schema
from app.models.models import User
from app.core.security import get_password_hash

Base.metadata.create_all(bind=engine)
ensure_sqlite_schema()

def main():
    db = SessionLocal()
    try:
        username = "admin"
        password = "Admin@123"
        existing = db.query(User).filter(User.role == "admin", User.username == username).first()
        if existing:
            # Ensure admin is marked verified
            if not existing.is_email_verified:
                existing.is_email_verified = True
                db.commit()
                print("Admin already exists (marked as verified)." )
            else:
                print("Admin already exists.")
            print(f"Username: {username}")
            return
        admin = User(
            name="BloodNow Admin",
            username=username,
            email="admin@bloodnow.local",
            phone="0000000000",
            password_hash=get_password_hash(password),
            role="admin",
            is_active=True,
            is_email_verified=True,
        )
        db.add(admin)
        db.commit()
        print("Admin account created successfully.")
        print(f"Username: {username}")
        print(f"Password: {password}")
        print("Please change this password after first login in a real deployment.")
    finally:
        db.close()

if __name__ == "__main__":
    main()
