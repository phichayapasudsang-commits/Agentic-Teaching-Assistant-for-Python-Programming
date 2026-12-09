from datetime import datetime, timezone
from hashlib import sha256
import json
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from app.api.auth import get_authenticated_user, _db
from app.core.lessons import generate_lesson
from app.models.schemas import (
    CreateSessionRequest,
    LearningSessionPayload,
    LearnedTopicResponse,
)

router = APIRouter()


def _workspace_id(uid: str, course_id: str, topic_id: str) -> str:
    key = json.dumps([uid, course_id, topic_id], ensure_ascii=False)
    return sha256(key.encode()).hexdigest()


def _attach_workspace(uid: str, data: dict[str, Any]) -> dict[str, Any]:
    course_id = data.get("courseId") or "python"
    topic_id = data.get("topicId")
    if not topic_id or topic_id == "custom":
        topic_id = data["id"]
    return {**data, "topicId": topic_id, "courseId": course_id,
            "workspaceId": _workspace_id(uid, course_id, topic_id)}


def _session_ref(uid: str, session_id: str):
    return _db().collection("learning_sessions").document(session_id)


def _owned_session(uid: str, session_id: str) -> tuple[Any, dict[str, Any]]:
    ref = _session_ref(uid, session_id)
    snapshot = ref.get()
    data = snapshot.to_dict() if snapshot.exists else None
    if not data or data.get("user_id") != uid or data.get("archived"):
        raise HTTPException(status_code=404, detail="Learning session not found")
    return ref, _attach_workspace(uid, data)


@router.get("/sessions", response_model=list[LearningSessionPayload])
def list_sessions(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    uid = auth[0]
    docs = _db().collection("learning_sessions").where("user_id", "==", uid).get()
    records = [doc.to_dict() or {} for doc in docs]
    records = [item for item in records if not item.get("archived")]
    records.sort(key=lambda item: item.get("updated_at", ""), reverse=True)
    return [_attach_workspace(uid, item) for item in records]


@router.get("/workspaces/{workspace_id}/chats", response_model=list[LearningSessionPayload])
def list_workspace_chats(
    workspace_id: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    return [chat for chat in list_sessions(auth) if chat["workspaceId"] == workspace_id]


@router.post("/workspaces/{workspace_id}/chats", response_model=LearningSessionPayload, status_code=201)
def create_workspace_chat(
    workspace_id: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    chats = list_workspace_chats(workspace_id, auth)
    if not chats:
        raise HTTPException(status_code=404, detail="Learning workspace not found")
    source = chats[0]
    return create_session(CreateSessionRequest(
        topicId=source["topicId"],
        title=source["moduleLabel"], courseId=source["courseId"],
        categoryLabel=(source.get("tags") or ["Python"])[0],
    ), auth)


class WorkspaceResource(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(max_length=40000)


class GeneratedLesson(WorkspaceResource):
    id: str


def _workspace_resources(uid: str, workspace_id: str, kind: str):
    if kind not in {"files", "notes", "lessons"}:
        raise HTTPException(status_code=404, detail="Resource category not found")
    workspace = _db().collection("learning_topic_workspaces").document(workspace_id)
    snapshot = workspace.get()
    if not snapshot.exists:
        chats = _db().collection("learning_sessions").where("user_id", "==", uid).get()
        for chat in chats:
            data = _attach_workspace(uid, chat.to_dict() or {})
            if data["workspaceId"] == workspace_id:
                workspace.set({"user_id": uid, "courseId": data["courseId"], "topicId": data["topicId"]}, merge=True)
                return workspace.collection(kind)
    if (snapshot.to_dict() or {}).get("user_id") != uid:
        raise HTTPException(status_code=404, detail="Learning workspace not found")
    return workspace.collection(kind)


@router.get("/workspaces/{workspace_id}/resources/{kind}")
def list_workspace_resources(
    workspace_id: str, kind: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    return [{key: value for key, value in doc.to_dict().items() if key != "sources"}
            for doc in _workspace_resources(auth[0], workspace_id, kind).get()]


@router.post("/workspaces/{workspace_id}/generate-lesson", response_model=GeneratedLesson)
def generate_workspace_lesson(
    workspace_id: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    from app.api.catalog import _require_completed_pretest

    chats = list_workspace_chats(workspace_id, auth)
    if not chats:
        raise HTTPException(404, "Learning workspace has no active topic chat")
    _require_completed_pretest(chats[0])
    lessons = _workspace_resources(auth[0], workspace_id, "lessons")
    ref = lessons.document("curriculum")
    stored = ref.get().to_dict()
    if stored:
        return stored
    lesson = generate_lesson(chats[0]["moduleLabel"])
    now = datetime.now(timezone.utc).isoformat()
    record = {**lesson, "id": "curriculum", "workspaceId": workspace_id,
              "created_at": now, "updated_at": now}
    ref.set(record)
    return record


@router.put("/workspaces/{workspace_id}/resources/{kind}/{resource_id}")
def save_workspace_resource(
    workspace_id: str, kind: str, resource_id: str, req: WorkspaceResource,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    ref = _workspace_resources(auth[0], workspace_id, kind).document(resource_id)
    if kind == "lessons" and resource_id == "curriculum":
        raise HTTPException(409, "Generated curriculum is read-only")
    previous = ref.get().to_dict() or {}
    now = datetime.now(timezone.utc).isoformat()
    record = {**req.model_dump(), "id": resource_id, "workspaceId": workspace_id,
              "created_at": previous.get("created_at", now), "updated_at": now}
    ref.set(record)
    return record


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
        "courseId": req.courseId,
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
    record = _attach_workspace(uid, record)
    _db().collection("learning_topic_workspaces").document(record["workspaceId"]).set({
        "user_id": uid, "courseId": record["courseId"], "topicId": record["topicId"],
    }, merge=True)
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
    ref, previous = _owned_session(uid, session_id)
    if req.id != session_id:
        raise HTTPException(status_code=422, detail="Session ID does not match request path")
    record = req.model_dump()
    for key in ("courseId", "topicId", "workspaceId"):
        record[key] = previous[key]
    record.update({"updated_at": datetime.now(timezone.utc).isoformat()})
    ref.set(record, merge=True)
    return record


@router.delete("/sessions/{session_id}", status_code=204)
def archive_session(
    session_id: str,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    ref, _ = _owned_session(auth[0], session_id)
    ref.set({"archived": True, "updated_at": datetime.now(timezone.utc).isoformat()}, merge=True)
    return Response(status_code=204)
