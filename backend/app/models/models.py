from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=True)
    username = Column(String(120), unique=True, index=True, nullable=True)
    phone = Column(String(30), nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(30), nullable=False)  # admin, donor, blood_bank
    is_active = Column(Boolean, default=True)
    is_email_verified = Column(Boolean, default=False)
    email_verification_token = Column(String(255), nullable=True, index=True)
    email_verification_expires = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    donor_profile = relationship("Donor", back_populates="user", uselist=False)
    blood_bank_profile = relationship("BloodBank", back_populates="user", uselist=False)

class BloodBank(Base):
    __tablename__ = "blood_banks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    bank_name = Column(String(200), nullable=False)
    registration_reference = Column(String(120), nullable=False)
    contact_person = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    email = Column(String(120), nullable=True)
    address = Column(Text, nullable=False)
    city = Column(String(100), nullable=False, index=True)
    approval_status = Column(String(30), default="pending")  # pending, approved, deactivated
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="blood_bank_profile")
    inventory_items = relationship("BloodInventory", back_populates="blood_bank", cascade="all, delete-orphan")

class Donor(Base):
    __tablename__ = "donors"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    name = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    email = Column(String(120), nullable=True)
    blood_group = Column(String(10), nullable=False, index=True)
    city = Column(String(100), nullable=False, index=True)
    availability_status = Column(String(20), default="active")  # active, inactive
    contact_consent = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="donor_profile")

class BloodInventory(Base):
    __tablename__ = "blood_inventory"
    __table_args__ = (
        UniqueConstraint("blood_bank_id", "blood_group", "component", name="uq_bank_group_component"),
    )

    id = Column(Integer, primary_key=True, index=True)
    blood_bank_id = Column(Integer, ForeignKey("blood_banks.id"), nullable=False, index=True)
    blood_group = Column(String(10), nullable=False, index=True)
    component = Column(String(50), nullable=False, index=True)
    quantity = Column(Integer, nullable=False, default=0)
    unit = Column(String(30), nullable=False, default="units")
    availability_status = Column(String(20), default="available")  # available, unavailable
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    blood_bank = relationship("BloodBank", back_populates="inventory_items")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(100), nullable=False)
    target_type = Column(String(50), nullable=False)
    target_id = Column(Integer, nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
