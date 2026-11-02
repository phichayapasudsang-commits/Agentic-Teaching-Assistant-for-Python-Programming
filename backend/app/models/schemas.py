from typing import Optional, List
from pydantic import BaseModel

class ChatRequest(BaseModel):
    session_id: str
    message: str
    user_id: Optional[str] = None
    is_first_topic: bool = False

class CodeRequest(BaseModel):
    session_id: str
    code: str
    user_id: Optional[str] = None
    topic_name: Optional[str] = ""
    time_spent_mins: Optional[float] = 0.0

class ChatResponse(BaseModel):
    reply: str
    plan: List[str] = []
    starting_code: str = ""
    daily_tokens_used: int = 0
    max_daily_tokens: int = 70000

class CodeResponse(BaseModel):
    terminal_output: str
    ai_feedback: str
    daily_tokens_used: int = 0
    max_daily_tokens: int = 70000