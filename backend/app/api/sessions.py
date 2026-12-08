from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response

from app.api.auth import get_authenticated_user, _db
from app.models.schemas import (
    CreateSessionRequest,
    LearningSessionPayload,
    LearnedTopicResponse,
)

router = APIRouter()


def _session_ref(uid: str, session_id: str):
    return _db().collection("learning_sessions").document(session_id)


def _owned_session(uid: str, session_id: str) -> tuple[Any, dict[str, Any]]:
    ref = _session_ref(uid, session_id)
    snapshot = ref.get()
    data = snapshot.to_dict() if snapshot.exists else None
    if not data or data.get("user_id") != uid or data.get("archived"):
        raise HTTPException(status_code=404, detail="Learning session not found")
    return ref, data


@router.get("/sessions", response_model=list[LearningSessionPayload])
def list_sessions(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    uid = auth[0]
    docs = _db().collection("learning_sessions").where("user_id", "==", uid).get()
    records = [doc.to_dict() or {} for doc in docs]
    records = [item for item in records if not item.get("archived")]
    records.sort(key=lambda item: item.get("updated_at", ""), reverse=True)
    return records


@router.get("/sessions/learned-topics", response_model=list[LearnedTopicResponse])
def list_learned_topics(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    sessions = list_sessions(auth)
    by_topic: dict[str, dict[str, Any]] = {}
    for session in sessions:
        topic_id = session.get("topicId", "")
        if topic_id and topic_id not in by_topic:
            progress = session.get("progressPercent", 0)
            by_topic[topic_id] = {
                "topicId": topic_id,
                "title": session.get("title", ""),
                "thaiTitle": session.get("thaiTitle") or session.get("title", ""),
                "category": (session.get("tags") or ["Python"])[0],
                "status": "completed" if progress >= 100 else "in_progress",
                "progress": progress,
                "completedLessons": 0,
                "totalLessons": 0,
                "keyConcepts": [],
                "lastStudied": session.get("updated_at"),
                "summaryNote": session.get("preview", ""),
            }
    return list(by_topic.values())


@router.post("/sessions", response_model=LearningSessionPayload, status_code=201)
def create_session(
    req: CreateSessionRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    now = datetime.now(timezone.utc).isoformat()
    session_id = f"session-{uuid4().hex}"
    record = {
        "id": session_id,
        "topicId": req.topicId,
        "moduleLabel": req.title,
        "title": req.title,
        "thaiTitle": req.title,
        "preview": "",
        "timestamp": now,
        "dateGroup": "today",
        "status": "in_progress",
        "progressPercent": 0,
        "tags": [req.categoryLabel],
        "messages": [],
        "codeSnippet": "",
        "user_id": uid,
        "updated_at": now,
        "archived": False,
    }
    _session_ref(uid, session_id).set(record)
    return record


@router.get("/sessions/{session_id}", response_model=LearningSessionPayload)
def get_session(
    session_id: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    return _owned_session(auth[0], session_id)[1]


@router.put("/sessions/{session_id}", response_model=LearningSessionPayload)
def save_session(
    session_id: str,
    req: LearningSessionPayload,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    ref, _ = _owned_session(uid, session_id)
    if req.id != session_id:
        raise HTTPException(status_code=422, detail="Session ID does not match request path")
    record = req.model_dump()
    record.update({"user_id": uid, "updated_at": datetime.now(timezone.utc).isoformat(), "archived": False})
    ref.set(record)
    return record


@router.delete("/sessions/{session_id}", status_code=204)
def archive_session(
    session_id: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    ref, _ = _owned_session(auth[0], session_id)
    ref.set({"archived": True, "updated_at": datetime.now(timezone.utc).isoformat()}, merge=True)
    return Response(status_code=204)