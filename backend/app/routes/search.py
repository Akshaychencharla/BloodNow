from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.db.database import get_db
from app.models.models import BloodInventory, BloodBank
from app.schemas.schemas import InventoryOut, BloodBankOut

router = APIRouter(prefix="/api/search", tags=["search"])

@router.get("/blood", response_model=List[InventoryOut])
def search_blood(
    blood_group: Optional[str] = Query(None),
    component: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(BloodInventory).options(joinedload(BloodInventory.blood_bank)).join(BloodBank, BloodInventory.blood_bank_id == BloodBank.id)
    # Only show inventory from approved banks and available items
    q = q.filter(BloodBank.approval_status == "approved")
    q = q.filter(BloodInventory.availability_status == "available")
    q = q.filter(BloodInventory.quantity > 0)
    if blood_group:
        q = q.filter(BloodInventory.blood_group == blood_group)
    if component:
        q = q.filter(BloodInventory.component == component)
    if city:
        q = q.filter(BloodBank.city.ilike(f"%{city.strip()}%"))
    results = q.order_by(BloodInventory.last_updated.desc()).all()
    return results

@router.get("/blood-banks/{bank_id}", response_model=BloodBankOut)
def get_blood_bank(bank_id: int, db: Session = Depends(get_db)):
    bank = db.query(BloodBank).filter(BloodBank.id == bank_id, BloodBank.approval_status == "approved").first()
    if not bank:
        raise HTTPException(status_code=404, detail="Blood bank not found")
    return bank
