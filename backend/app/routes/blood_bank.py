from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.db.database import get_db
from app.models.models import BloodBank, BloodInventory, User
from app.schemas.schemas import BloodBankOut, BloodBankUpdate, InventoryCreate, InventoryUpdate, InventoryOut
from app.core.security import require_role

router = APIRouter(prefix="/api/blood-bank", tags=["blood_bank"])

ALLOWED_BLOOD_GROUPS = {"A+","A-","B+","B-","AB+","AB-","O+","O-"}
ALLOWED_COMPONENTS = {"Whole Blood", "Packed Red Cells (PRBC)", "Platelets", "Plasma"}

def get_my_bank(db: Session, user_id: int) -> BloodBank:
    bank = db.query(BloodBank).filter(BloodBank.user_id == user_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Blood bank profile not found")
    return bank

def ensure_approved(bank: BloodBank):
    if bank.approval_status != "approved":
        raise HTTPException(status_code=403, detail="Blood bank must be approved by admin before managing inventory")

@router.get("/me", response_model=BloodBankOut)
def get_profile(current_user: User = Depends(require_role("blood_bank")), db: Session = Depends(get_db)):
    return get_my_bank(db, current_user.id)

@router.put("/me", response_model=BloodBankOut)
def update_profile(payload: BloodBankUpdate, current_user: User = Depends(require_role("blood_bank")), db: Session = Depends(get_db)):
    bank = get_my_bank(db, current_user.id)
    if payload.email:
        existing = db.query(User).filter(User.email == payload.email.lower().strip(), User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        bank.email = payload.email.lower().strip()
        current_user.email = bank.email
        current_user.username = bank.email
    for field in ["bank_name", "registration_reference", "contact_person", "phone", "address", "city"]:
        val = getattr(payload, field)
        if val is not None:
            setattr(bank, field, val.strip() if isinstance(val, str) else val)
            if field == "bank_name":
                current_user.name = val.strip()
    db.commit()
    db.refresh(bank)
    return bank

@router.get("/inventory", response_model=List[InventoryOut])
def list_inventory(current_user: User = Depends(require_role("blood_bank")), db: Session = Depends(get_db)):
    bank = get_my_bank(db, current_user.id)
    items = db.query(BloodInventory).filter(BloodInventory.blood_bank_id == bank.id).order_by(BloodInventory.last_updated.desc()).all()
    return items

@router.post("/inventory", response_model=InventoryOut)
def add_inventory(payload: InventoryCreate, current_user: User = Depends(require_role("blood_bank")), db: Session = Depends(get_db)):
    bank = get_my_bank(db, current_user.id)
    ensure_approved(bank)
    if payload.blood_group not in ALLOWED_BLOOD_GROUPS:
        raise HTTPException(status_code=400, detail="Invalid blood group")
    if payload.component not in ALLOWED_COMPONENTS:
        raise HTTPException(status_code=400, detail="Invalid blood component")
    if payload.availability_status not in {"available", "unavailable"}:
        raise HTTPException(status_code=400, detail="Invalid availability status")
    existing = db.query(BloodInventory).filter(
        BloodInventory.blood_bank_id == bank.id,
        BloodInventory.blood_group == payload.blood_group,
        BloodInventory.component == payload.component,
    ).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail="This blood group and component already exist for your bank. Edit the existing item instead.",
        )
    item = BloodInventory(
        blood_bank_id=bank.id,
        blood_group=payload.blood_group,
        component=payload.component,
        quantity=payload.quantity,
        unit=payload.unit.strip() or "units",
        availability_status=payload.availability_status,
        last_updated=datetime.utcnow(),
    )
    try:
        db.add(item)
        db.commit()
        db.refresh(item)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This blood group and component already exist for your bank. Edit the existing item instead.",
        )
    return item

@router.put("/inventory/{item_id}", response_model=InventoryOut)
def update_inventory(item_id: int, payload: InventoryUpdate, current_user: User = Depends(require_role("blood_bank")), db: Session = Depends(get_db)):
    bank = get_my_bank(db, current_user.id)
    ensure_approved(bank)
    item = db.query(BloodInventory).filter(BloodInventory.id == item_id, BloodInventory.blood_bank_id == bank.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    if payload.blood_group is not None:
        if payload.blood_group not in ALLOWED_BLOOD_GROUPS:
            raise HTTPException(status_code=400, detail="Invalid blood group")
        item.blood_group = payload.blood_group
    if payload.component is not None:
        if payload.component not in ALLOWED_COMPONENTS:
            raise HTTPException(status_code=400, detail="Invalid blood component")
        item.component = payload.component
    if payload.quantity is not None:
        item.quantity = payload.quantity
    if payload.unit is not None:
        item.unit = payload.unit.strip() or "units"
    if payload.availability_status is not None:
        if payload.availability_status not in {"available", "unavailable"}:
            raise HTTPException(status_code=400, detail="Invalid availability status")
        item.availability_status = payload.availability_status
    item.last_updated = datetime.utcnow()
    try:
        db.commit()
        db.refresh(item)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Another inventory item already uses this blood group and component.",
        )
    return item

@router.delete("/inventory/{item_id}")
def delete_inventory(item_id: int, current_user: User = Depends(require_role("blood_bank")), db: Session = Depends(get_db)):
    bank = get_my_bank(db, current_user.id)
    ensure_approved(bank)
    item = db.query(BloodInventory).filter(BloodInventory.id == item_id, BloodInventory.blood_bank_id == bank.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    db.delete(item)
    db.commit()
    return {"message": "Inventory item deleted"}
