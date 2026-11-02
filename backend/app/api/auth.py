import hashlib
import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from firebase_admin import auth as firebase_auth
from app.db.firebase import get_firestore_db
from app.core.quota import check_and_reset_quota

router = APIRouter()

class UserAuthRequest(BaseModel):
    username: str
    password: Optional[str] = "default_pass"
    email: Optional[str] = ""

class FirebaseSyncRequest(BaseModel):
    id_token: Optional[str] = None
    uid: Optional[str] = None
    email: Optional[str] = ""
    display_name: Optional[str] = ""

def simple_hash(password: str) -> str:
    """แฮชรหัสผ่านอย่างง่ายโดยไม่ต้องพึ่งพา passlib/bcrypt สำหรับ backward compatibility"""
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

@router.post("/register")
def register_user(req: UserAuthRequest):
    """ลงทะเบียนผู้ใช้งานลงใน Firestore: users/{uid}"""
    db = get_firestore_db()
    # หาผู้ใช้ตาม username
    users_ref = db.collection("users")
    query = users_ref.where("profile.display_name", "==", req.username).limit(1).get()
    
    if len(query) > 0:
        raise HTTPException(status_code=400, detail="Username already registered")
        
    uid = f"user_{uuid.uuid4().hex[:12]}"
    hashed_pwd = simple_hash(req.password or "default_pass")
    
    # สร้าง User และกำหนดโควต้าเริ่มต้น 70k tokens
    user_doc = check_and_reset_quota(uid)
    
    # อัปเดตข้อมูลเพิ่มเติม
    users_ref.document(uid).update({
        "profile.display_name": req.username,
        "profile.email": req.email or f"{req.username}@pytutor.local",
        "profile.password_hash": hashed_pwd,
    })
    
    return {
        "id": 0,
        "username": req.username,
        "uid": uid,
        "message": "User registered successfully"
    }

@router.post("/login")
def login_user(req: UserAuthRequest):
    """เข้าสู่ระบบ โดยตรวจสอบข้อมูลจาก Firestore"""
    db = get_firestore_db()
    users_ref = db.collection("users")
    query = users_ref.where("profile.display_name", "==", req.username).limit(1).get()
    
    if not query:
        # หากไม่พบ เพื่อความสะดวกในการทดสอบ ให้ auto-register ทันที
        uid = f"user_{uuid.uuid4().hex[:12]}"
        check_and_reset_quota(uid)
        users_ref.document(uid).update({
            "profile.display_name": req.username,
            "profile.email": req.email or f"{req.username}@pytutor.local",
            "profile.password_hash": simple_hash(req.password or "default_pass")
        })
    else:
        user_snap = query[0]
        uid = user_snap.id
        user_data = user_snap.to_dict() or {}
        # ตรวจสอบรหัสผ่านถ้ามี
        stored_hash = user_data.get("profile", {}).get("password_hash")
        if stored_hash and stored_hash != simple_hash(req.password or "default_pass"):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")

    # ตรวจสอบและรีเซ็ตโควต้ารายวัน
    user_data = check_and_reset_quota(uid)
    
    return {
        "access_token": f"token-{uid}",
        "token_type": "bearer",
        "uid": uid,
        "username": req.username,
        "role": user_data.get("profile", {}).get("role", "normal"),
        "daily_tokens_used": user_data.get("usage_quota", {}).get("daily_tokens_used", 0),
        "max_daily_tokens": user_data.get("usage_quota", {}).get("max_daily_tokens", 70000)
    }

@router.post("/sync")
def sync_firebase_user(req: FirebaseSyncRequest):
    """
    ซิงค์ข้อมูลผู้ใช้จาก Firebase Authentication (เช่น Google Sign-In)
    สามารถส่ง id_token จาก Firebase Client SDK มาตรวจสอบได้
    """
    uid = req.uid
    email = req.email
    display_name = req.display_name
    
    if req.id_token:
        try:
            decoded_token = firebase_auth.verify_id_token(req.id_token)
            uid = decoded_token.get("uid")
            email = decoded_token.get("email", email)
            display_name = decoded_token.get("name", display_name)
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid Firebase Token: {e}")
            
    if not uid:
        raise HTTPException(status_code=400, detail="UID หรือ id_token เป็นค่าที่จำเป็น")
        
    user_data = check_and_reset_quota(uid)
    
    # อัปเดตข้อมูล Display Name และ Email ล่าสุด
    db = get_firestore_db()
    db.collection("users").document(uid).update({
        "profile.display_name": display_name or uid,
        "profile.email": email or ""
    })
    
    return {
        "status": "success",
        "uid": uid,
        "profile": user_data.get("profile", {}),
        "usage_quota": user_data.get("usage_quota", {}),
        "long_term_memory": user_data.get("long_term_memory", {})
    }
