from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

# --- Collection: users/{uid} ---

class ProfileSchema(BaseModel):
    display_name: str = "ผู้ใช้งาน"
    email: str = ""
    role: str = "normal"  # "normal" หรือ "vip"
    mapping_token: str = ""
    created_at: Optional[Any] = None
    last_login: Optional[Any] = None

class UsageQuotaSchema(BaseModel):
    daily_tokens_used: int = 0
    last_reset_date: str = ""
    max_daily_tokens: int = 70000

class LongTermMemorySchema(BaseModel):
    skill_tree: Dict[str, str] = Field(default_factory=lambda: {
        "variables": "not_started",
        "loops": "not_started",
        "functions": "not_started"
    })
    learning_style: str = "step-by-step"
    recurring_bugs: List[str] = Field(default_factory=list)

class UserDocumentSchema(BaseModel):
    profile: ProfileSchema = Field(default_factory=ProfileSchema)
    usage_quota: UsageQuotaSchema = Field(default_factory=UsageQuotaSchema)
    long_term_memory: LongTermMemorySchema = Field(default_factory=LongTermMemorySchema)


# --- Collection: sessions/{session_id} ---

class ChatMessageSchema(BaseModel):
    role: str  # "user" หรือ "ai" / "assistant"
    text: str
    time: Optional[str] = None

class ShortTermMemorySchema(BaseModel):
    recent_chats: List[Dict[str, Any]] = Field(default_factory=list)
    latest_code: str = ""
    latest_error: Optional[str] = None

class EpisodicMemorySchema(BaseModel):
    session_summary: str = ""
    passed_tasks: List[str] = Field(default_factory=list)
    daily_bottlenecks: List[str] = Field(default_factory=list)

class SessionDocumentSchema(BaseModel):
    user_id: str
    start_time: Optional[Any] = None
    status: str = "active"
    current_topic: str = ""
    dynamic_plan: List[str] = Field(default_factory=list)
    current_step: int = 0
    short_term_memory: ShortTermMemorySchema = Field(default_factory=ShortTermMemorySchema)
    episodic_memory: EpisodicMemorySchema = Field(default_factory=EpisodicMemorySchema)


# --- Sub-collection: sessions/{session_id}/code_logs/{log_id} ---

class CodeLogDocumentSchema(BaseModel):
    topic_name: str = ""
    attempts_count: int = 1
    time_spent_mins: float = 0.0
    encountered_errors: List[str] = Field(default_factory=list)
    ai_summary: str = ""
    final_code: str = ""
    timestamp: Optional[Any] = None
