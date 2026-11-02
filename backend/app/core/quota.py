from datetime import datetime, timezone
try:
    from zoneinfo import ZoneInfo
    BANGKOK_TZ = ZoneInfo("Asia/Bangkok")
except Exception:
    BANGKOK_TZ = None

from fastapi import HTTPException, status
from firebase_admin import firestore
from app.db.firebase import get_firestore_db

def get_current_date_str() -> str:
    """คืนค่าวันที่ปัจจุบันในรูปแบบ YYYY-MM-DD ตามเวลาประเทศไทย"""
    if BANGKOK_TZ:
        return datetime.now(BANGKOK_TZ).strftime("%Y-%m-%d")
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")

def check_and_reset_quota(uid: str) -> dict:
    """
    ตรวจสอบโควต้า Token ของผู้ใช้ด้วยเทคนิค Lazy Reset:
    1. ถ้ายังไม่มีผู้ใช้ใน Firestore ให้สร้าง Document เริ่มต้น
    2. เช็คว่าข้ามวันหรือยัง (last_reset_date != today) ถ้าข้ามวันแล้วให้รีเซ็ต daily_tokens_used = 0
    3. ตรวจสอบสิทธิ์ (role):
       - VIP: ไม่จำกัดโควต้า
       - Normal: ถ้า daily_tokens_used >= max_daily_tokens (70,000) ให้ตัดสิทธิ์คืนค่า HTTP 429
    """
    db = get_firestore_db()
    user_ref = db.collection("users").document(uid)
    user_doc = user_ref.get()
    
    today_str = get_current_date_str()
    
    if not user_doc.exists:
        # กำหนดค่าเริ่มต้นสำหรับผู้ใช้ใหม่
        initial_data = {
            "profile": {
                "display_name": uid,
                "email": "",
                "role": "normal",
                "mapping_token": f"sk-{uid[:10]}",
                "created_at": firestore.SERVER_TIMESTAMP,
                "last_login": firestore.SERVER_TIMESTAMP,
            },
            "usage_quota": {
                "daily_tokens_used": 0,
                "last_reset_date": today_str,
                "max_daily_tokens": 70000,
            },
            "long_term_memory": {
                "skill_tree": {
                    "variables": "learning",
                    "loops": "not_started",
                    "functions": "not_started"
                },
                "learning_style": "step-by-step",
                "recurring_bugs": []
            }
        }
        user_ref.set(initial_data)
        return initial_data

    user_data = user_doc.to_dict() or {}
    profile = user_data.get("profile", {})
    usage_quota = user_data.get("usage_quota", {})
    
    daily_tokens = usage_quota.get("daily_tokens_used", 0)
    last_reset_date = usage_quota.get("last_reset_date", "")
    max_daily_tokens = usage_quota.get("max_daily_tokens", 70000)
    role = profile.get("role", "normal")
    
    # Lazy Reset: ตรวจสอบการข้ามวัน
    if last_reset_date != today_str:
        daily_tokens = 0
        user_ref.update({
            "usage_quota.daily_tokens_used": 0,
            "usage_quota.last_reset_date": today_str,
            "profile.last_login": firestore.SERVER_TIMESTAMP
        })
        usage_quota["daily_tokens_used"] = 0
        usage_quota["last_reset_date"] = today_str
    
    # ตรวจสอบสิทธิ์โควต้า
    if role != "vip" and daily_tokens >= max_daily_tokens:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"โควต้ารายวันหมดแล้ว ({daily_tokens:,}/{max_daily_tokens:,} tokens) กรุณาลองใหม่ในวันถัดไป หรืออัปเกรดเป็น VIP"
        )
        
    return user_data

def increment_tokens(uid: str, token_count: int):
    """
    บวกจำนวน Token ที่ใช้ไปในวันนี้เข้ากับ Firestore
    """
    if token_count <= 0:
        return
        
    try:
        db = get_firestore_db()
        user_ref = db.collection("users").document(uid)
        user_ref.update({
            "usage_quota.daily_tokens_used": firestore.Increment(token_count)
        })
    except Exception as e:
        # บันทึก error แต่ไม่ทำให้ระบบหลักล่ม
        print(f"[Quota Error] ไม่สามารถเพิ่ม token สำหรับ {uid}: {e}")
