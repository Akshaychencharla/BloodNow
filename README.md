# BloodNow - Real-Time Blood Availability Finder

BloodNow is a beginner-friendly MVP web application for discovering reported blood availability.

## Features (MVP)

- Public blood search (no login required) by blood group, component, and city
- Public donor search (no login required) showing only active donors who opted in to be contacted
- Donor registration/login and dashboard (Active/Inactive + contact consent)
- Blood bank registration/login and dashboard (inventory management)
- Admin login/dashboard (approve/deactivate banks, manage donors/inventory, view stats)
- SQLite database + FastAPI backend + React frontend

## Safety / Accuracy Notes

- Inventory is shown as **reported availability**, not verified live stock.
- Users are warned to call the blood bank/donor before traveling.
- No blood compatibility or transfusion advice is provided.
- Donor "Active" means available to be contacted, not medical clearance.
- Donor contact details are shown publicly only when the donor explicitly opts in.

## Tech Stack

- Frontend: React (Vite), JavaScript, React Router, Axios, CSS
- Backend: Python, FastAPI, SQLAlchemy, SQLite, JWT auth, Passlib (bcrypt)

## Project Structure

```text
Default Project/
  backend/
    requirements.txt
    create_admin.py
    smoke_test.py
    app/
      main.py
      core/
        config.py
        security.py
        email.py
      db/
        database.py
      models/
        models.py
      routes/
        auth.py
        search.py
        donors.py
        blood_bank.py
        admin.py
      schemas/
        schemas.py
  frontend/
    package.json
    vite.config.js
    index.html
    src/
      api.js
      AuthContext.jsx
      ProtectedRoute.jsx
      App.jsx
      App.css
      main.jsx
      components/
        Navbar.jsx
        Footer.jsx
      pages/
        Home.jsx
        SearchBlood.jsx
        SearchDonors.jsx
        DonorRegister.jsx
        DonorLogin.jsx
        DonorDashboard.jsx
        BloodBankRegister.jsx
        BloodBankLogin.jsx
        BloodBankDashboard.jsx
        AdminLogin.jsx
        AdminDashboard.jsx
        VerifyEmail.jsx
        About.jsx
        Contact.jsx
```

## Windows PowerShell Run Instructions

### 1) Backend setup

Open PowerShell and run:

```powershell
cd "C:\Users\aksha\OneDrive\Documents\Default Project\backend"
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python create_admin.py
uvicorn app.main:app --reload
```

Backend will run at:

- API: http://127.0.0.1:8000
- Docs: http://127.0.0.1:8000/docs

### 2) Frontend setup (new PowerShell window)

```powershell
cd "C:\Users\aksha\OneDrive\Documents\Default Project\frontend"
npm install
npm run dev
```

Frontend will run at:

- http://127.0.0.1:5173

## Default Admin (local setup)

- Username: `admin`
- Password: `Admin@123`

Change this for any real deployment.

## Email Verification (disabled)

Email verification is currently **disabled**: donor and blood bank accounts can
log in immediately after registration. The old verification endpoints
(`/api/auth/verify-email`, `/api/auth/resend-verification`) and the
`VerifyEmail` page still exist but are no longer part of the normal flow.

To re-enable verification later, set `is_email_verified=False` when creating
users in `backend/app/routes/auth.py`, restore the login checks in the same
file, and configure SMTP in `backend/app/core/config.py`.

## Quick Test Flow

1. Register a blood bank (Blood Bank Register page).
2. Login as admin and approve the blood bank.
3. Login as blood bank and add inventory.
4. Use "Find Blood" page to search the inventory (no login).
5. Register a donor (choose consent), then login to toggle Active/Inactive.
6. Use "Find Donors" page to confirm only active + consented donors appear.

## Automated Smoke Test

The smoke test uses a throwaway `smoke_test.db` and does not touch your
development database:

```powershell
cd "C:\Users\aksha\OneDrive\Documents\Default Project\backend"
.\venv\Scripts\python.exe smoke_test.py
```

It checks registration, immediate login, bank approval, inventory, public
search, donor visibility, and admin stats.

## Known MVP Limitations

- No password reset or password-change flow
- Email verification is disabled in this build (accounts work immediately)
- No detailed audit log UI (donor status changes are stored in `audit_logs`)
- No map/geolocation distance sorting
- No pagination for large datasets
- No production deployment config (environment secrets, HTTPS, CORS hardening)
- No rate limiting on login endpoints
- Frontend production build may be blocked on some locked-down Windows systems
  by Application Control policies; dev mode (`npm run dev`) still works.
