from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from datetime import datetime
from app.db.database import get_db
from app.models.models import User, Donor, BloodBank
from app.schemas.schemas import (
    DonorRegister, BloodBankRegister, LoginRequest, Token, DonorOut, BloodBankOut,
    VerifyEmailRequest, ResendVerificationRequest, MessageResponse
)
from app.core.security import get_password_hash, verify_password, create_access_token, get_current_user
from app.core.email import generate_verification_token, get_verification_expiry, send_verification_email

router = APIRouter(prefix="/api/auth", tags=["auth"])

ALLOWED_BLOOD_GROUPS = {"A+","A-","B+","B-","AB+","AB-","O+","O-"}


def _prepare_verification(user: User) -> str:
    """Set a fresh verification token on the user. Caller commits."""
    token = generate_verification_token()
    user.email_verification_token = token
    user.email_verification_expires = get_verification_expiry()
    user.is_email_verified = False
    return token


def _issue_verification(user: User, db: Session) -> str:
    """Create and persist a fresh verification token (used by resend)."""
    token = _prepare_verification(user)
    db.commit()
    db.refresh(user)
    return token


def _send_verification(user: User, token: str) -> dict:
    return send_verification_email(user.email, user.name, token)


def _duplicate_account_error() -> HTTPException:
    return HTTPException(
        status_code=400,
        detail="An account with this email or phone number already exists",
    )


@router.post("/donor/register", response_model=MessageResponse)
def register_donor(payload: DonorRegister, db: Session = Depends(get_db)):
    if payload.blood_group not in ALLOWED_BLOOD_GROUPS:
        raise HTTPException(status_code=400, detail="Invalid blood group")

    email = payload.email.lower().strip()
    phone = payload.phone.strip()

    existing_email = db.query(User).filter(User.email == email).first()
    if existing_email:
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    existing_phone = db.query(User).filter(User.phone == phone, User.role == "donor").first()
    if existing_phone:
        raise HTTPException(status_code=400, detail="A donor account with this phone number already exists")

    user = User(
        name=payload.name.strip(),
        email=email,
        phone=phone,
        username=email,  # use email as username for donor login
        password_hash=get_password_hash(payload.password),
        role="donor",
        is_active=True,
        is_email_verified=True,
    )
    try:
        db.add(user)
        db.flush()  # assign user.id without committing
        donor = Donor(
            user_id=user.id,
            name=payload.name.strip(),
            email=email,
            phone=phone,
            blood_group=payload.blood_group,
            city=payload.city.strip(),
            availability_status="active",
            contact_consent=payload.contact_consent,
        )
        db.add(donor)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise _duplicate_account_error()

    return MessageResponse(message="Registration successful. You can now log in.")


@router.post("/donor/login", response_model=Token)
def login_donor(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    ident_lower = ident.lower()
    user = db.query(User).filter(
        User.role == "donor"
    ).filter(
        (User.email == ident_lower) | (User.phone == ident)
    ).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email/phone or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return Token(access_token=token, role=user.role, name=user.name)


@router.post("/blood-bank/register", response_model=MessageResponse)
def register_blood_bank(payload: BloodBankRegister, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    user = User(
        name=payload.bank_name.strip(),
        email=email,
        username=email,
        phone=payload.phone.strip(),
        password_hash=get_password_hash(payload.password),
        role="blood_bank",
        is_active=True,
        is_email_verified=True,
    )
    try:
        db.add(user)
        db.flush()  # assign user.id without committing
        bank = BloodBank(
            user_id=user.id,
            bank_name=payload.bank_name.strip(),
            registration_reference=payload.registration_reference.strip(),
            contact_person=payload.contact_person.strip(),
            phone=payload.phone.strip(),
            email=email,
            address=payload.address.strip(),
            city=payload.city.strip(),
            approval_status="pending",
        )
        db.add(bank)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise _duplicate_account_error()

    return MessageResponse(
        message="Registration submitted. You can now log in. Admin approval is still required for inventory management."
    )


@router.post("/blood-bank/login", response_model=Token)
def login_blood_bank(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.lower().strip()
    user = db.query(User).filter(User.role == "blood_bank", User.email == ident).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")
    bank = db.query(BloodBank).filter(BloodBank.user_id == user.id).first()
    if not bank:
        raise HTTPException(status_code=404, detail="Blood bank profile not found")
    if bank.approval_status == "deactivated":
        raise HTTPException(status_code=403, detail="This blood bank account has been deactivated by admin")
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return Token(access_token=token, role=user.role, name=user.name)


@router.post("/admin/login", response_model=Token)
def login_admin(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = db.query(User).filter(User.role == "admin").filter(
        (User.username == ident) | (User.email == ident.lower())
    ).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid admin credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return Token(access_token=token, role=user.role, name=user.name)


@router.post("/token", response_model=Token)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """OAuth2 password-flow endpoint (used by the Swagger UI Authorize button)."""
    ident = form_data.username.strip()
    user = db.query(User).filter(
        (User.email == ident.lower()) | (User.username == ident) | (User.phone == ident)
    ).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")
    if user.role == "blood_bank":
        bank = db.query(BloodBank).filter(BloodBank.user_id == user.id).first()
        if not bank:
            raise HTTPException(status_code=404, detail="Blood bank profile not found")
        if bank.approval_status == "deactivated":
            raise HTTPException(status_code=403, detail="This blood bank account has been deactivated by admin")
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return Token(access_token=token, role=user.role, name=user.name)


@router.post("/verify-email", response_model=MessageResponse)
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    token = payload.token.strip()
    if not token:
        raise HTTPException(status_code=400, detail="Verification token is required")
    user = db.query(User).filter(User.email_verification_token == token).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    if user.is_email_verified:
        return MessageResponse(message="Email is already verified. You can log in.")
    if not user.email_verification_expires or user.email_verification_expires < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Verification token has expired. Please request a new verification email.")
    user.is_email_verified = True
    user.email_verification_token = None
    user.email_verification_expires = None
    db.commit()
    return MessageResponse(message="Email verified successfully. You can now log in.")


@router.post("/resend-verification", response_model=MessageResponse)
def resend_verification(payload: ResendVerificationRequest, db: Session = Depends(get_db)):
    role = payload.role.strip().lower()
    if role not in {"donor", "blood_bank"}:
        raise HTTPException(status_code=400, detail="Role must be donor or blood_bank")
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email, User.role == role).first()
    # Avoid leaking whether an account exists; but be helpful for this MVP.
    if not user:
        raise HTTPException(status_code=404, detail="No account found for this email and role")
    if user.is_email_verified:
        return MessageResponse(message="Email is already verified. You can log in.")
    token = _issue_verification(user, db)
    info = _send_verification(user, token)
    return MessageResponse(
        message="Verification email resent. Please check your inbox.",
        verification_link=info.get("verification_link"),
    )


@router.get("/me")
def me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    base = {
        "id": current_user.id,
        "name": current_user.name,
        "role": current_user.role,
        "email": current_user.email,
        "phone": current_user.phone,
        "is_email_verified": current_user.is_email_verified,
    }
    if current_user.role == "donor":
        donor = db.query(Donor).filter(Donor.user_id == current_user.id).first()
        base["profile"] = {
            "blood_group": donor.blood_group if donor else None,
            "city": donor.city if donor else None,
            "availability_status": donor.availability_status if donor else None,
            "contact_consent": donor.contact_consent if donor else None,
        }
    if current_user.role == "blood_bank":
        bank = db.query(BloodBank).filter(BloodBank.user_id == current_user.id).first()
        base["profile"] = {
            "bank_name": bank.bank_name if bank else None,
            "approval_status": bank.approval_status if bank else None,
            "city": bank.city if bank else None,
        }
    return base
