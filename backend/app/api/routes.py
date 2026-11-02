from fastapi import APIRouter
from langchain_core.messages import HumanMessage
from app.models.schemas import ChatRequest, CodeRequest, ChatResponse, CodeResponse
from app.graph.workflow import app_graph
from app.core.quota import check_and_reset_quota, increment_tokens
from app.db.firestore_service import (
    get_or_create_session,
    update_session,
    add_code_log,
    update_learner_insights
)

router = APIRouter()

@router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "message": "PyTutor Agent API is ready!",
        "service": "FastAPI + LangGraph + Firestore"
    }

@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    user_id = req.user_id or req.session_id
    
    # 1. ตรวจสอบโควต้า Token (Lazy Reset 70,000 tokens/วัน)
    user_data = check_and_reset_quota(user_id)
    long_term_memory = user_data.get("long_term_memory", {})
    usage_quota = user_data.get("usage_quota", {})

    # 2. เตรียม Session ใน Firestore
    get_or_create_session(
        session_id=req.session_id,
        user_id=user_id,
        topic=req.message if req.is_first_topic else ""
    )

    # 3. ส่งข้อมูลให้ LangGraph รัน
    config = {"configurable": {"thread_id": req.session_id}}
    inputs = {
        "user_id": user_id,
        "session_id": req.session_id,
        "latest_action": "chat",
        "chat_history": [HumanMessage(content=req.message)],
        "is_first_topic": req.is_first_topic,
        "long_term_memory": long_term_memory
    }
    if req.is_first_topic:
        inputs["user_goal"] = req.message
        
    result = app_graph.invoke(inputs, config=config)
    
    reply_content = result["chat_history"][-1].content
    dynamic_plan = result.get("dynamic_plan", [])
    starting_code = result.get("starting_code", "")
    current_step = result.get("current_step", 0)

    # 4. บวกเพิ่มจำนวน Token ที่ Gemini ใช้งาน
    tokens_used = result.get("tokens_used", 0)
    if tokens_used > 0:
        increment_tokens(user_id, tokens_used)
        usage_quota["daily_tokens_used"] = usage_quota.get("daily_tokens_used", 0) + tokens_used

    # 5. ซิงค์สถานะกลับเข้า Firestore (sessions/{session_id})
    update_session(req.session_id, {
        "dynamic_plan": dynamic_plan,
        "current_step": current_step,
        "short_term_memory.recent_chats": [
            {"role": "user", "text": req.message},
            {"role": "ai", "text": reply_content}
        ],
        "short_term_memory.latest_code": starting_code
    })

    return ChatResponse(
        reply=reply_content,
        plan=dynamic_plan,
        starting_code=starting_code,
        daily_tokens_used=usage_quota.get("daily_tokens_used", 0),
        max_daily_tokens=usage_quota.get("max_daily_tokens", 70000)
    )

@router.post("/run-code", response_model=CodeResponse)
async def run_code_endpoint(req: CodeRequest):
    user_id = req.user_id or req.session_id
    
    # 1. ตรวจสอบโควต้า Token (Lazy Reset 70,000 tokens/วัน)
    user_data = check_and_reset_quota(user_id)
    long_term_memory = user_data.get("long_term_memory", {})
    usage_quota = user_data.get("usage_quota", {})

    # 2. ส่งโค้ดเข้า Sandbox และ Analysis Node ใน LangGraph
    config = {"configurable": {"thread_id": req.session_id}}
    inputs = {
        "user_id": user_id,
        "session_id": req.session_id,
        "latest_action": "run_code",
        "user_code": req.code,
        "long_term_memory": long_term_memory
    }
    result = app_graph.invoke(inputs, config=config)
    
    terminal_output = result.get("execution_results", "")
    ai_feedback = result["chat_history"][-1].content

    # 3. บวกเพิ่มจำนวน Token ที่ Gemini ใช้งาน
    tokens_used = result.get("tokens_used", 0)
    if tokens_used > 0:
        increment_tokens(user_id, tokens_used)
        usage_quota["daily_tokens_used"] = usage_quota.get("daily_tokens_used", 0) + tokens_used

    # 4. บันทึก Insights ลงใน Sub-collection: sessions/{session_id}/code_logs
    has_error = "Error" in terminal_output or "SyntaxError" in terminal_output or "Traceback" in terminal_output
    encountered_errors = [terminal_output.split("\n")[0]] if has_error else []
    
    add_code_log(req.session_id, {
        "topic_name": req.topic_name or "Python Practice",
        "attempts_count": 1,
        "time_spent_mins": req.time_spent_mins or 1.0,
        "encountered_errors": encountered_errors,
        "ai_summary": ai_feedback[:300] if ai_feedback else "",
        "final_code": req.code
    })

    # 5. ซิงค์สถานะโค้ดและข้อผิดพลาดล่าสุดเข้า Short-term memory
    update_session(req.session_id, {
        "short_term_memory.latest_code": req.code,
        "short_term_memory.latest_error": terminal_output if has_error else None
    })

    # 6. วิเคราะห์ข้อผิดพลาดและผลลัพธ์เพื่ออัปเดต Episodic & Long-term Memory สำหรับวิเคราะห์ผู้เรียน
    update_learner_insights(
        session_id=req.session_id,
        uid=user_id,
        topic_name=req.topic_name or "Python Practice",
        code=req.code,
        results=terminal_output,
        ai_feedback=ai_feedback
    )

    return CodeResponse(
        terminal_output=terminal_output,
        ai_feedback=ai_feedback,
        daily_tokens_used=usage_quota.get("daily_tokens_used", 0),
        max_daily_tokens=usage_quota.get("max_daily_tokens", 70000)
    )