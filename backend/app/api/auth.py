import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.quota import check_and_reset_quota
from app.db.firebase import get_firestore_db, is_mock_mode
from app.models.schemas import (
    AuthResponse,
    FirebaseSyncRequest,
    LoginRequest,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    UserProfileResponse,
)

router = APIRouter()
bearer_scheme = HTTPBearer(auto_error=False)
SESSION_DAYS = 7
PASSWORD_ITERATIONS = 310_000
PROFILE_FIELDS = {
    "fullName": "display_name",
    "username": "username",
    "email": "email",
    "bio": "bio",
    "themePreference": "theme_preference",
    "editorFontSize": "editor_font_size",
    "socraticModeEnabled": "socratic_mode_enabled",
    "emailNotificationsEnabled": "email_notifications_enabled",
    "twoFactorEnabled": "two_factor_enabled",
}


def _db():
    if is_mock_mode or get_firestore_db() is None:
        raise HTTPException(status_code=503, detail="Persistent Firestore is not configured")
    return get_firestore_db()


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PASSWORD_ITERATIONS)
    return f"pbkdf2_sha256${PASSWORD_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    if "$" not in encoded:
        legacy_digest = hashlib.sha256(password.encode("utf-8")).hexdigest()
        return hmac.compare_digest(legacy_digest, encoded)
    try:
        scheme, iterations, salt_hex, digest_hex = encoded.split("$")
        if scheme != "pbkdf2_sha256":
            return False
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), int(iterations))
        return hmac.compare_digest(candidate.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


def _profile(uid: str, data: dict[str, Any]) -> UserProfileResponse:
    profile = data.get("profile", {})
    return UserProfileResponse(
        id=uid,
        fullName=profile.get("display_name", "Learner"),
        username=profile.get("username", ""),
        email=profile.get("email", ""),
        isEmailVerified=profile.get("email_verified", False),
        bio=profile.get("bio", ""),
        streakDays=profile.get("streak_days", 0),
        levelTitle=profile.get("level_title", "Learner"),
        solvedKatas=profile.get("solved_katas", 0),
        replHours=profile.get("repl_hours", 0),
        currentTrackProgress=profile.get("current_track_progress", 0),
        twoFactorEnabled=profile.get("two_factor_enabled", False),
        themePreference=profile.get("theme_preference", "light"),
        editorFontSize=profile.get("editor_font_size", 11),
        socraticModeEnabled=profile.get("socratic_mode_enabled", True),
        emailNotificationsEnabled=profile.get("email_notifications_enabled", False),
    )


def _issue_token(uid: str) -> str:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    _db().collection("auth_sessions").document(hashlib.sha256(token.encode()).hexdigest()).set({
        "uid": uid,
        "expires_at": expires.timestamp(),
    })
    return token


def get_authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> tuple[str, dict[str, Any], str]:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication required", headers={"WWW-Authenticate": "Bearer"})
    token_hash = hashlib.sha256(credentials.credentials.encode()).hexdigest()
    session_ref = _db().collection("auth_sessions").document(token_hash)
    session = session_ref.get()
    session_data = session.to_dict() if session.exists else None
    if not session_data or session_data.get("expires_at", 0) <= datetime.now(timezone.utc).timestamp():
        raise HTTPException(status_code=401, detail="Invalid or expired session", headers={"WWW-Authenticate": "Bearer"})
    uid = session_data["uid"]
    user_snapshot = _db().collection("users").document(uid).get()
    user_data = user_snapshot.to_dict() if user_snapshot.exists else None
    if not user_data:
        raise HTTPException(status_code=401, detail="Account not found")
    return uid, user_data, token_hash


@router.post("/register", response_model=AuthResponse, status_code=201)
def register_user(req: RegisterRequest):
    db = _db()
    email = req.email.strip().lower()
    username = (req.username or email.split("@", 1)[0]).strip()
    users = db.collection("users")
    if users.where("profile.email", "==", email).limit(1).get():
        raise HTTPException(status_code=409, detail="Email already registered")
    if users.where("profile.username", "==", username).limit(1).get():
        raise HTTPException(status_code=409, detail="Username already registered")

    uid = f"user_{secrets.token_hex(12)}"
    check_and_reset_quota(uid)
    users.document(uid).update({
        "profile.display_name": req.full_name.strip(),
        "profile.username": username,
        "profile.email": email,
        "profile.password_hash": hash_password(req.password),
        "profile.bio": "",
        "profile.theme_preference": "light",
        "profile.editor_font_size": 11,
        "profile.socratic_mode_enabled": True,
        "profile.email_notifications_enabled": False,
        "profile.two_factor_enabled": False,
        "profile.email_verified": False,
    })
    user_data = users.document(uid).get().to_dict() or {}
    return AuthResponse(access_token=_issue_token(uid), profile=_profile(uid, user_data))


@router.post("/login", response_model=AuthResponse)
def login_user(req: LoginRequest):
    email = req.email.strip().lower()
    test_login_enabled = os.getenv("ENABLE_TEST_LOGIN", "false").lower() == "true"
    app_environment = os.getenv("APP_ENV", "production").lower()
    if email == "test" and req.password == "test" and test_login_enabled and app_environment in {"development", "test"}:
        uid = "development_test_user"
        user_ref = _db().collection("users").document(uid)
        if not user_ref.get().exists:
            user_ref.set({"profile": {
                "display_name": "Test Learner", "username": "test", "email": "test",
                "password_hash": hash_password("test"), "theme_preference": "light",
                "editor_font_size": 11, "socratic_mode_enabled": True,
            }})
        user_data = check_and_reset_quota(uid)
        return AuthResponse(access_token=_issue_token(uid), profile=_profile(uid, user_data))
    matches = _db().collection("users").where("profile.email", "==", email).limit(1).get()
    if not matches:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user = matches[0].to_dict() or {}
    stored_hash = user.get("profile", {}).get("password_hash", "")
    if not verify_password(req.password, stored_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    uid = matches[0].id
    if not stored_hash.startswith("pbkdf2_sha256$"):
        _db().collection("users").document(uid).update({
            "profile.password_hash": hash_password(req.password),
        })
    quota = check_and_reset_quota(uid)
    return AuthResponse(access_token=_issue_token(uid), profile=_profile(uid, quota))


@router.get("/me", response_model=UserProfileResponse)
def current_user(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    return _profile(auth[0], auth[1])


@router.patch("/me", response_model=UserProfileResponse)
def update_profile(
    req: ProfileUpdateRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid, user_data, _ = auth
    updates = req.model_dump(exclude_unset=True)
    profile = user_data.get("profile", {})
    for field in ("email", "username"):
        new_value = updates.get(field)
        if new_value and new_value != profile.get(field, ""):
            duplicate = _db().collection("users").where(f"profile.{field}", "==", new_value.strip().lower() if field == "email" else new_value.strip()).limit(1).get()
            if any(doc.id != uid for doc in duplicate):
                raise HTTPException(status_code=409, detail=f"{field.capitalize()} already registered")
    db_updates = {f"profile.{PROFILE_FIELDS[key]}": value for key, value in updates.items()}
    if "email" in updates:
        db_updates["profile.email"] = updates["email"].strip().lower()
    if "username" in updates:
        db_updates["profile.username"] = updates["username"].strip()
    if db_updates:
        _db().collection("users").document(uid).update(db_updates)
    latest = _db().collection("users").document(uid).get().to_dict() or {}
    return _profile(uid, latest)


@router.post("/logout", status_code=204)
def logout(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    _db().collection("auth_sessions").document(auth[2]).delete()


@router.post("/password", status_code=204)
def change_password(
    req: PasswordChangeRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid, user_data, _ = auth
    stored_hash = user_data.get("profile", {}).get("password_hash", "")
    if not verify_password(req.currentPassword, stored_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    _db().collection("users").document(uid).update({
        "profile.password_hash": hash_password(req.newPassword),
    })


@router.post("/sync", response_model=AuthResponse)
def sync_firebase_user(req: FirebaseSyncRequest):
    try:
        from firebase_admin import auth as firebase_auth

        decoded = firebase_auth.verify_id_token(req.id_token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid Firebase ID token")
    uid = decoded.get("uid")
    if not uid:
        raise HTTPException(status_code=401, detail="Invalid Firebase ID token")
    user_data = check_and_reset_quota(uid)
    profile = user_data.get("profile", {})
    _db().collection("users").document(uid).update({
        "profile.email": decoded.get("email", profile.get("email", "")),
        "profile.display_name": decoded.get("name", profile.get("display_name", uid)),
        "profile.email_verified": bool(decoded.get("email_verified", False)),
    })
    synced_data = _db().collection("users").document(uid).get().to_dict() or {}
    return AuthResponse(access_token=_issue_token(uid), profile=_profile(uid, synced_data))
