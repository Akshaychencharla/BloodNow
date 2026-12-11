from pydantic import BaseModel, EmailStr, Field, field_serializer
from typing import Optional, List
from datetime import datetime, timezone


def _as_utc(value: Optional[datetime]) -> Optional[datetime]:
    """Attach UTC to naive datetimes so clients parse them correctly."""
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str

class LoginRequest(BaseModel):
    identifier: str = Field(..., description="Email, username, or phone")
    password: str

class DonorRegister(BaseModel):
    name: str
    email: EmailStr
    phone: str
    blood_group: str
    city: str
    password: str = Field(min_length=6)
    contact_consent: bool = False

class DonorUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    blood_group: Optional[str] = None
    city: Optional[str] = None
    contact_consent: Optional[bool] = None

class DonorStatusUpdate(BaseModel):
    availability_status: str

class DonorOut(BaseModel):
    id: int
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    blood_group: str
    city: str
    availability_status: str
    contact_consent: bool
    last_updated: Optional[datetime] = None

    @field_serializer("last_updated")
    def serialize_last_updated(self, value: Optional[datetime]) -> Optional[datetime]:
        return _as_utc(value)

    class Config:
        from_attributes = True

class BloodBankRegister(BaseModel):
    bank_name: str
    registration_reference: str
    contact_person: str
    phone: str
    email: EmailStr
    address: str
    city: str
    password: str = Field(min_length=6)

class BloodBankUpdate(BaseModel):
    bank_name: Optional[str] = None
    registration_reference: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    city: Optional[str] = None

class BloodBankOut(BaseModel):
    id: int
    bank_name: str
    registration_reference: str
    contact_person: str
    phone: str
    email: Optional[str] = None
    address: str
    city: str
    approval_status: str
    created_at: Optional[datetime] = None

    @field_serializer("created_at")
    def serialize_created_at(self, value: Optional[datetime]) -> Optional[datetime]:
        return _as_utc(value)

    class Config:
        from_attributes = True

class InventoryCreate(BaseModel):
    blood_group: str
    component: str
    quantity: int = Field(ge=0)
    unit: str = "units"
    availability_status: str = "available"

class InventoryUpdate(BaseModel):
    blood_group: Optional[str] = None
    component: Optional[str] = None
    quantity: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = None
    availability_status: Optional[str] = None

class InventoryOut(BaseModel):
    id: int
    blood_bank_id: int
    blood_group: str
    component: str
    quantity: int
    unit: str
    availability_status: str
    last_updated: Optional[datetime] = None
    blood_bank: Optional[BloodBankOut] = None

    @field_serializer("last_updated")
    def serialize_last_updated(self, value: Optional[datetime]) -> Optional[datetime]:
        return _as_utc(value)

    class Config:
        from_attributes = True

class AdminStats(BaseModel):
    total_donors: int
    active_donors: int
    inactive_donors: int
    total_blood_banks: int
    pending_blood_banks: int
    approved_blood_banks: int
    total_inventory: int
    unavailable_inventory: int

class ApprovalUpdate(BaseModel):
    approval_status: str

class AdminDonorStatusUpdate(BaseModel):
    availability_status: str
    reason: Optional[str] = None

class VerifyEmailRequest(BaseModel):
    token: str

class ResendVerificationRequest(BaseModel):
    email: EmailStr
    role: str = Field(..., description="donor or blood_bank")

class MessageResponse(BaseModel):
    message: str
    verification_link: Optional[str] = None
