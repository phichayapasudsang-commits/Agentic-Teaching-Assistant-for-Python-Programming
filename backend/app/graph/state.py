import operator
from typing import List, Annotated, TypedDict, Optional, Dict, Any
from langchain_core.messages import BaseMessage

class TutorState(TypedDict, total=False):
    user_id: str
    session_id: str
    user_goal: str
    dynamic_plan: List[str]
    current_step: int
    chat_history: Annotated[List[BaseMessage], operator.add]
    user_code: str
    execution_results: str
    latest_action: str
    starting_code: str
    is_first_topic: bool
    tokens_used: int
    long_term_memory: Dict[str, Any]
    retrieved_knowledge: str
    topic_title: str
    teaching_section: Optional[Dict[str, Any]]
    teaching_complete: bool
    advance_teaching: bool
