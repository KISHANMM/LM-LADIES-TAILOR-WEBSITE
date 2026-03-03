"""
Auth routes:
  POST /api/auth/login
  GET  /api/auth/profile
  POST /api/auth/change-password
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from database import users_col, pwd_context
from auth_utils import create_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Auth"])


# ── Schemas ──────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    username: str
    fullName: str | None
    roles: list[str]


class ProfileResponse(BaseModel):
    userName: str
    email: str
    fullName: str | None
    roles: list[str]


class ChangePasswordRequest(BaseModel):
    currentPassword: str
    newPassword: str


class MessageResponse(BaseModel):
    message: str


# ── Routes ───────────────────────────────────────────────────────────
@router.post("/login", response_model=LoginResponse)
def login(body: LoginRequest):
    user = users_col.find_one({"userName": body.username})
    if not user or not pwd_context.verify(body.password, user["passwordHash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")

    token = create_token(user["userName"])
    return LoginResponse(
        token=token,
        username=user["userName"],
        fullName=user.get("fullName"),
        roles=user.get("roles", []),
    )


@router.get("/profile", response_model=ProfileResponse)
def profile(user=Depends(get_current_user)):
    return ProfileResponse(
        userName=user["userName"],
        email=user.get("email", ""),
        fullName=user.get("fullName"),
        roles=user.get("roles", []),
    )


@router.post("/change-password", response_model=MessageResponse)
def change_password(body: ChangePasswordRequest, user=Depends(get_current_user)):
    if not pwd_context.verify(body.currentPassword, user["passwordHash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    if len(body.newPassword) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    users_col.update_one(
        {"_id": user["_id"]},
        {"$set": {"passwordHash": pwd_context.hash(body.newPassword)}},
    )
    return MessageResponse(message="Password updated successfully!")
