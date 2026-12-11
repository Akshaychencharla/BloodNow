from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.db.database import get_db
from app.models.models import Donor, User
from app.schemas.schemas import DonorOut, DonorUpdate, DonorStatusUpdate
from app.core.security import require_role

router = APIRouter(prefix="/api/donors", tags=["donors"])

ALLOWED_BLOOD_GROUPS = {"A+","A-","B+","B-","AB+","AB-","O+","O-"}

@router.get("/search", response_model=List[DonorOut])
def search_donors(
    blood_group: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Donor).filter(Donor.availability_status == "active", Donor.contact_consent == True)
    if blood_group:
        q = q.filter(Donor.blood_group == blood_group)
    if city:
        q = q.filter(Donor.city.ilike(f"%{city.strip()}%"))
    donors = q.order_by(Donor.last_updated.desc()).all()
    # Only expose safe public fields (no email exposed publicly)
    return [
        DonorOut(
            id=d.id,
            name=d.name,
            phone=d.phone,
            email=None,
            blood_group=d.blood_group,
            city=d.city,
            availability_status=d.availability_status,
            contact_consent=d.contact_consent,
            last_updated=d.last_updated,
        ) for d in donors
    ]

@router.get("/me", response_model=DonorOut)
def get_my_donor_profile(current_user: User = Depends(require_role("donor")), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor profile not found")
    return donor

@router.put("/me", response_model=DonorOut)
def update_my_donor_profile(payload: DonorUpdate, current_user: User = Depends(require_role("donor")), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor profile not found")
    if payload.blood_group and payload.blood_group not in ALLOWED_BLOOD_GROUPS:
        raise HTTPException(status_code=400, detail="Invalid blood group")
    if payload.phone:
        # ensure no other donor uses this phone
        existing = db.query(User).filter(User.phone == payload.phone.strip(), User.role == "donor", User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Phone number already in use")
        donor.phone = payload.phone.strip()
        current_user.phone = payload.phone.strip()
        current_user.username = payload.phone.strip()
    if payload.name:
        donor.name = payload.name.strip()
        current_user.name = payload.name.strip()
    if payload.blood_group:
        donor.blood_group = payload.blood_group
    if payload.city:
        donor.city = payload.city.strip()
    if payload.contact_consent is not None:
        donor.contact_consent = payload.contact_consent
    donor.last_updated = datetime.utcnow()
    db.commit()
    db.refresh(donor)
    return donor

@router.patch("/me/status", response_model=DonorOut)
def update_my_status(payload: DonorStatusUpdate, current_user: User = Depends(require_role("donor")), db: Session = Depends(get_db)):
    if payload.availability_status not in {"active", "inactive"}:
        raise HTTPException(status_code=400, detail="Status must be active or inactive")
    donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor profile not found")
    donor.availability_status = payload.availability_status
    donor.last_updated = datetime.utcnow()
    db.commit()
    db.refresh(donor)
    return donor
