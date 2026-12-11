from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.db.database import get_db
from app.models.models import User, Donor, BloodBank, BloodInventory, AuditLog
from app.schemas.schemas import AdminStats, DonorOut, BloodBankOut, InventoryOut, ApprovalUpdate, AdminDonorStatusUpdate
from app.core.security import require_role

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/stats", response_model=AdminStats)
def stats(current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    total_donors = db.query(Donor).count()
    active_donors = db.query(Donor).filter(Donor.availability_status == "active").count()
    inactive_donors = db.query(Donor).filter(Donor.availability_status == "inactive").count()
    total_blood_banks = db.query(BloodBank).count()
    pending_blood_banks = db.query(BloodBank).filter(BloodBank.approval_status == "pending").count()
    approved_blood_banks = db.query(BloodBank).filter(BloodBank.approval_status == "approved").count()
    total_inventory = db.query(BloodInventory).count()
    unavailable_inventory = db.query(BloodInventory).filter(BloodInventory.availability_status == "unavailable").count()
    return AdminStats(
        total_donors=total_donors,
        active_donors=active_donors,
        inactive_donors=inactive_donors,
        total_blood_banks=total_blood_banks,
        pending_blood_banks=pending_blood_banks,
        approved_blood_banks=approved_blood_banks,
        total_inventory=total_inventory,
        unavailable_inventory=unavailable_inventory,
    )

@router.get("/donors", response_model=List[DonorOut])
def list_donors(current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    return db.query(Donor).order_by(Donor.created_at.desc()).all()

@router.patch("/donors/{donor_id}/status", response_model=DonorOut)
def update_donor_status(donor_id: int, payload: AdminDonorStatusUpdate, current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    if payload.availability_status not in {"active", "inactive"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    donor = db.query(Donor).filter(Donor.id == donor_id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor not found")
    old_status = donor.availability_status
    donor.availability_status = payload.availability_status
    donor.last_updated = datetime.utcnow()
    log = AuditLog(
        actor_user_id=current_user.id,
        action="donor_status_change",
        target_type="donor",
        target_id=donor.id,
        details=f"from={old_status};to={payload.availability_status};reason={payload.reason or ''}",
    )
    db.add(log)
    db.commit()
    db.refresh(donor)
    return donor

@router.delete("/donors/{donor_id}")
def delete_donor(donor_id: int, current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    donor = db.query(Donor).filter(Donor.id == donor_id).first()
    if not donor:
        raise HTTPException(status_code=404, detail="Donor not found")
    user = db.query(User).filter(User.id == donor.user_id).first()
    db.delete(donor)
    if user:
        db.delete(user)
    db.commit()
    return {"message": "Donor removed"}

@router.get("/blood-banks", response_model=List[BloodBankOut])
def list_blood_banks(current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    return db.query(BloodBank).order_by(BloodBank.created_at.desc()).all()

@router.patch("/blood-banks/{bank_id}/approval", response_model=BloodBankOut)
def update_bank_approval(bank_id: int, payload: ApprovalUpdate, current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    if payload.approval_status not in {"pending", "approved", "deactivated"}:
        raise HTTPException(status_code=400, detail="Invalid approval status")
    bank = db.query(BloodBank).filter(BloodBank.id == bank_id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Blood bank not found")
    bank.approval_status = payload.approval_status
    db.commit()
    db.refresh(bank)
    return bank

@router.get("/inventory", response_model=List[InventoryOut])
def list_inventory(current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    return db.query(BloodInventory).order_by(BloodInventory.last_updated.desc()).all()

@router.delete("/inventory/{item_id}")
def delete_inventory(item_id: int, current_user: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    item = db.query(BloodInventory).filter(BloodInventory.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    db.delete(item)
    db.commit()
    return {"message": "Inventory item removed"}
