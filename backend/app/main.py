from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.database import Base, engine, ensure_sqlite_schema
from app.routes import auth, search, donors, blood_bank, admin

Base.metadata.create_all(bind=engine)
ensure_sqlite_schema()

app = FastAPI(title="BloodNow API", description="Real-Time Blood Availability Finder API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(search.router)
app.include_router(donors.router)
app.include_router(blood_bank.router)
app.include_router(admin.router)

@app.get("/")
def root():
    return {"message": "BloodNow API is running", "docs": "/docs"}
