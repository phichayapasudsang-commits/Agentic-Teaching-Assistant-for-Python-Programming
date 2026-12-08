import re
import logging
from typing import Dict, Any, Optional, List
from google.cloud import firestore
from app.db.firebase import get_firestore_db

logger = logging.getLogger("uvicorn")
SESSION_COLLECTION = "learning_sessions"

def get_or_create_session(session_id: str, user_id: str, topic: str = "") -> Dict[str, Any]:
    """ดึงหรือสร้าง Session ใน Firestore: sessions/{session_id}"""
    try:
        db = get_firestore_db()
        session_ref = db.collection(SESSION_COLLECTION).document(session_id)
        doc = session_ref.get()
        
        if doc.exists:
            return doc.to_dict() or {}
            
        initial_session = {
            "user_id": user_id,
            "start_time": firestore.SERVER_TIMESTAMP,
            "status": "active",
            "current_topic": topic,
            "dynamic_plan": [],
            "current_step": 0,
            "short_term_memory": {
                "recent_chats": [],
                "latest_code": "",
                "latest_error": None
            },
            "episodic_memory": {
                "session_summary": "",
                "passed_tasks": [],
                "daily_bottlenecks": []
            }
        }
        session_ref.set(initial_session)
        return initial_session
    except Exception as e:
        logger.warning(f"[Firestore] ไม่สามารถ get_or_create_session: {e}")
        return {}

def update_session(session_id: str, updates: Dict[str, Any]):
    """อัปเดตข้อมูล Session เช่น short_term_memory, dynamic_plan, current_step"""
    try:
        db = get_firestore_db()
        session_ref = db.collection(SESSION_COLLECTION).document(session_id)
        session_ref.update(updates)
    except Exception as e:
        logger.warning(f"[Firestore] ไม่สามารถ update_session {session_id}: {e}")

def add_code_log(session_id: str, log_data: Dict[str, Any]) -> Optional[str]:
    """
    บันทึก Sub-collection: sessions/{session_id}/code_logs/{log_id}
    เก็บประวัติสรุป เช่น attempts_count, errors, ai_summary, final_code
    """
    try:
        db = get_firestore_db()
        logs_ref = db.collection(SESSION_COLLECTION).document(session_id).collection("code_logs")
        log_payload = {
            **log_data,
            "timestamp": firestore.SERVER_TIMESTAMP
        }
        _, doc_ref = logs_ref.add(log_payload)
        return getattr(doc_ref, "id", None)
    except Exception as e:
        logger.warning(f"[Firestore] ไม่สามารถ add_code_log สำหรับ session {session_id}: {e}")
        return None

def get_user_profile_and_memory(uid: str) -> Dict[str, Any]:
    """ดึงข้อมูล User Profile, Quota และ Long-term Memory"""
    try:
        db = get_firestore_db()
        doc = db.collection("users").document(uid).get()
        if doc.exists:
            return doc.to_dict() or {}
        return {}
    except Exception as e:
        logger.warning(f"[Firestore] ไม่สามารถ get_user_profile_and_memory สำหรับ {uid}: {e}")
        return {}

def update_user_memory(uid: str, updates: Dict[str, Any]):
    """อัปเดตข้อมูล Long-term Memory ของผู้เรียน เช่น skill_tree, recurring_bugs"""
    try:
        db = get_firestore_db()
        user_ref = db.collection("users").document(uid)
        user_ref.set(updates, merge=True)
    except Exception as e:
        logger.warning(f"[Firestore] ไม่สามารถ update_user_memory สำหรับ {uid}: {e}")

def update_learner_insights(
    session_id: str,
    uid: str,
    topic_name: str,
    code: str,
    results: str,
    ai_feedback: str
):
    """
    วิเคราะห์ผลรันโค้ดและข้อความ เพื่ออัปเดต Episodic Memory (Session)
    และ Long-term Memory (User Skill Tree / Recurring Bugs) ลง Firestore
    """
    try:
        db = get_firestore_db()
        user_doc = get_user_profile_and_memory(uid)
        long_term = user_doc.get("long_term_memory", {})
        existing_bugs = list(long_term.get("recurring_bugs", []))
        skill_tree = dict(long_term.get("skill_tree", {}))

        session_doc = get_or_create_session(session_id, uid, topic_name)
        episodic = session_doc.get("episodic_memory", {})
        daily_bottlenecks = list(episodic.get("daily_bottlenecks", []))
        passed_tasks = list(episodic.get("passed_tasks", []))

        # ตรวจจับข้อผิดพลาดทั่วไปของ Python
        error_matches = re.findall(r"([A-Za-z]+Error):", results)
        if error_matches:
            for err in error_matches:
                if err not in existing_bugs:
                    existing_bugs.append(err)
                if err not in daily_bottlenecks:
                    daily_bottlenecks.append(err)
        
        # หากรันผ่าน (ไม่มีข้อผิดพลาด)
        is_success = not error_matches and "Traceback" not in results
        if is_success and topic_name:
            if topic_name not in passed_tasks:
                passed_tasks.append(topic_name)
            # ปรับปรุง Skill Tree
            topic_key = topic_name.lower().replace(" ", "_")
            skill_tree[topic_key] = "learning"

        # อัปเดตกลับเข้า Session Episodic Memory
        session_summary = ai_feedback[:200] if ai_feedback else episodic.get("session_summary", "")
        update_session(session_id, {
            "episodic_memory.daily_bottlenecks": daily_bottlenecks,
            "episodic_memory.passed_tasks": passed_tasks,
            "episodic_memory.session_summary": session_summary
        })

        # อัปเดตกลับเข้า User Long-term Memory
        update_user_memory(uid, {
            "long_term_memory": {
                "skill_tree": skill_tree,
                "recurring_bugs": existing_bugs
            }
        })
    except Exception as e:
        logger.warning(f"[Firestore] ไม่สามารถ update_learner_insights: {e}")
