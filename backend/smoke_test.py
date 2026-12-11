"""End-to-end smoke test for BloodNow.

Runs against a throwaway SQLite database (backend/smoke_test.db) so it never
touches the development database. Usage:

    python smoke_test.py

Exits with code 0 when every check passes.
"""

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
DB_PATH = BACKEND_DIR / "smoke_test.db"

# These must be set before importing the app modules.
os.environ["DATABASE_URL"] = "sqlite:///./smoke_test.db"
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))

if DB_PATH.exists():
    DB_PATH.unlink()

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.db.database import SessionLocal, engine  # noqa: E402
from app.models.models import User  # noqa: E402
from app.core.security import get_password_hash  # noqa: E402

client = TestClient(app)
failures = []


def check(name: str, condition: bool, detail: str = "") -> None:
    if condition:
        print(f"[PASS] {name}")
    else:
        print(f"[FAIL] {name}" + (f" - {detail}" if detail else ""))
        failures.append(name)


def expect(name: str, response, status_code: int):
    check(
        name,
        response.status_code == status_code,
        f"expected {status_code}, got {response.status_code}: {response.text[:300]}",
    )
    return response


def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def create_admin() -> None:
    db = SessionLocal()
    try:
        db.add(
            User(
                name="Smoke Test Admin",
                username="admin",
                email="admin@smoke.local",
                phone="0000000000",
                password_hash=get_password_hash("Admin@123"),
                role="admin",
                is_active=True,
                is_email_verified=True,
            )
        )
        db.commit()
    finally:
        db.close()


def main() -> int:
    create_admin()

    expect("root endpoint", client.get("/"), 200)

    # --- Donor registration + immediate login -----------------------------
    donor_email = "smoke.donor@example.com"
    expect(
        "donor register",
        client.post(
            "/api/auth/donor/register",
            json={
                "name": "Smoke Donor",
                "email": donor_email,
                "phone": "9999999999",
                "blood_group": "O+",
                "city": "Smokeville",
                "password": "pass123",
                "contact_consent": True,
            },
        ),
        200,
    )
    r = expect(
        "donor login immediately after registration",
        client.post(
            "/api/auth/donor/login",
            json={"identifier": donor_email, "password": "pass123"},
        ),
        200,
    )
    donor_token = r.json().get("access_token")
    check("donor token returned", bool(donor_token))
    expect("donor profile", client.get("/api/donors/me", headers=auth(donor_token)), 200)

    # --- Blood bank registration + immediate login ------------------------
    bank_email = "smoke.bank@example.com"
    expect(
        "blood bank register",
        client.post(
            "/api/auth/blood-bank/register",
            json={
                "bank_name": "Smoke City Blood Bank",
                "registration_reference": "SMOKE-LIC-001",
                "contact_person": "Smoke Raj",
                "phone": "8888888888",
                "email": bank_email,
                "address": "1 Smoke Street",
                "city": "Smokeville",
                "password": "pass123",
            },
        ),
        200,
    )
    r = expect(
        "blood bank login immediately after registration",
        client.post(
            "/api/auth/blood-bank/login",
            json={"identifier": bank_email, "password": "pass123"},
        ),
        200,
    )
    bank_token = r.json().get("access_token")
    check("blood bank token returned", bool(bank_token))

    # --- Admin login + approval ------------------------------------------
    r = expect(
        "admin login",
        client.post(
            "/api/auth/admin/login",
            json={"identifier": "admin", "password": "Admin@123"},
        ),
        200,
    )
    admin_token = r.json().get("access_token")
    check("admin token returned", bool(admin_token))

    r = expect(
        "swagger-style oauth2 token endpoint",
        client.post(
            "/api/auth/token",
            data={"username": "admin", "password": "Admin@123"},
        ),
        200,
    )
    check("oauth2 token returned", bool(r.json().get("access_token")))

    r = expect("admin list banks", client.get("/api/admin/blood-banks", headers=auth(admin_token)), 200)
    bank = next((b for b in r.json() if b.get("email") == bank_email), None)
    check("registered bank visible to admin", bank is not None)
    if not bank:
        return 1

    expect(
        "admin approve bank",
        client.patch(
            f"/api/admin/blood-banks/{bank['id']}/approval",
            json={"approval_status": "approved"},
            headers=auth(admin_token),
        ),
        200,
    )

    # --- Inventory --------------------------------------------------------
    inventory_payload = {
        "blood_group": "O+",
        "component": "Whole Blood",
        "quantity": 5,
        "unit": "units",
        "availability_status": "available",
    }
    r = expect(
        "bank add inventory",
        client.post("/api/blood-bank/inventory", json=inventory_payload, headers=auth(bank_token)),
        200,
    )
    check("inventory item returned", bool(r.json().get("id")))
    expect(
        "duplicate inventory rejected",
        client.post("/api/blood-bank/inventory", json=inventory_payload, headers=auth(bank_token)),
        409,
    )

    r = expect(
        "public blood search",
        client.get("/api/search/blood", params={"blood_group": "O+", "city": "Smokeville"}),
        200,
    )
    check(
        "public blood search finds inventory",
        any(item.get("blood_group") == "O+" for item in r.json()),
    )

    # --- Donor visibility ------------------------------------------------
    r = expect(
        "public donor search",
        client.get("/api/donors/search", params={"blood_group": "O+", "city": "Smokeville"}),
        200,
    )
    check(
        "public donor search finds active consented donor",
        any(d.get("name") == "Smoke Donor" for d in r.json()),
    )

    expect(
        "donor set inactive",
        client.patch(
            "/api/donors/me/status",
            json={"availability_status": "inactive"},
            headers=auth(donor_token),
        ),
        200,
    )
    r = expect(
        "public donor search after inactive",
        client.get("/api/donors/search", params={"blood_group": "O+", "city": "Smokeville"}),
        200,
    )
    check(
        "inactive donor hidden from public search",
        not any(d.get("name") == "Smoke Donor" for d in r.json()),
    )

    expect("admin stats", client.get("/api/admin/stats", headers=auth(admin_token)), 200)

    return 0


if __name__ == "__main__":
    exit_code = 1
    try:
        exit_code = main()
        print()
        if failures:
            print(f"{len(failures)} check(s) failed: {', '.join(failures)}")
        else:
            print("All smoke checks passed.")
    finally:
        client.close()
        engine.dispose()
        try:
            if DB_PATH.exists():
                DB_PATH.unlink()
        except OSError:
            pass
    if failures:
        exit_code = 1
    sys.exit(exit_code)
