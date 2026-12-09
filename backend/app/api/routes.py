from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends
from langchain_core.messages import AIMessage, HumanMessage

from app.api.auth import get_authenticated_user, _db
from app.api.catalog import _learning_workflow
from app.api.sessions import _owned_session
from app.models.schemas import ChatRequest, CodeRequest, ChatResponse, CodeResponse, SessionMessage
from app.graph.workflow import app_graph
from app.graph.nodes.analyzer import analysis_node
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
async def chat_endpoint(
    req: ChatRequest,
    auth: tuple[str, dict, str] = Depends(get_authenticated_user),
):
    user_id = auth[0]
    session_ref, session_data = _owned_session(user_id, req.session_id)
    
    # 1. ตรวจสอบโควต้า Token (Lazy Reset 70,000 tokens/วัน)
    user_data = check_and_reset_quota(user_id)
    workflow = _learning_workflow(session_data)
    assessment_result = workflow["result"]
    long_term_memory = {"pre_assessment": assessment_result or {}}
    workspace = _db().collection("learning_topic_workspaces").document(session_data["workspaceId"])
    workspace_state = workspace.get().to_dict() or {}
    lesson = workspace.collection("lessons").document("curriculum").get().to_dict() or {}
    teaching_sections = [section for section in lesson.get("sections", []) if section["supported"]]
    priorities = [concept.casefold() for concept in (assessment_result or {}).get("recommended_start", []) if concept.strip()]
    if not workspace_state.get("teaching_order") and not session_data.get("teaching_step"):
        teaching_sections.sort(key=lambda section: not any(
            concept in f"{section.get('title', '')} {section.get('concept', '')}".casefold()
            for concept in priorities
        ))
    teaching_order = workspace_state.get("teaching_order")
    if teaching_order:
        order_by_concept = {concept: index for index, concept in enumerate(teaching_order)}
        teaching_sections.sort(key=lambda section: order_by_concept.get(section.get("concept"), len(teaching_order)))
    teaching_step = min(max(0, workspace_state.get("teaching_step", session_data.get("teaching_step", 0))), len(teaching_sections))
    usage_quota = user_data.get("usage_quota", {})

    # 2. เตรียม Session ใน Firestore
    get_or_create_session(session_id=req.session_id, user_id=user_id, topic=req.topic)

    # 3. ส่งข้อมูลให้ LangGraph รัน
    history = []
    for item in session_data.get("messages", [])[-12:]:
        if item.get("sender") == "user":
            history.append(HumanMessage(content=item.get("text", "")))
        elif item.get("sender") == "ai":
            history.append(AIMessage(content=item.get("text", "")))
    user_message = HumanMessage(content=req.message)
    config = {"configurable": {"thread_id": f"{user_id}:{req.session_id}:{uuid4().hex}"}}
    inputs = {
        "user_id": user_id,
        "session_id": req.session_id,
        "latest_action": "chat",
        "chat_history": [*history, user_message],
        "is_first_topic": False,
        "teaching_section": teaching_sections[teaching_step] if teaching_step < len(teaching_sections) else None,
        "teaching_complete": bool(teaching_sections) and teaching_step == len(teaching_sections),
        "topic_title": session_data["moduleLabel"],
        "long_term_memory": long_term_memory
    }
    if req.is_first_topic:
        inputs["user_goal"] = req.message
        
    if assessment_result:
        result = app_graph.invoke(inputs, config=config)
    else:
        learner_message = req.message.strip().casefold()
        if workflow["confirmed_topic_id"]:
            reply = "ทำแบบทดสอบก่อนเรียนให้เสร็จก่อนนะคะ ผลจะช่วยให้เลือกตัวอย่างและจุดเริ่มต้นที่เหมาะกับคุณค่ะ"
        elif learner_message in {"hello", "hi", "hey", "สวัสดี", "สวัสดีค่ะ", "สวัสดีครับ"}:
            reply = "สวัสดีค่ะ วันนี้อยากเรียน Python เรื่องไหน หรืออยากให้ช่วยแนะนำหัวข้อเริ่มต้นไหมคะ?"
        elif any(term in learner_message for term in ("ไม่รู้", "ไม่แน่ใจ", "don't know", "not sure", "แนะนำ")):
            reply = "ถ้าเพิ่งเริ่ม ลองตัวแปรและชนิดข้อมูลค่ะ ถ้าเคยเขียนโปรแกรมมาบ้าง ลองเงื่อนไขหรือการวนลูป คุณเคยเขียน Python มาก่อนไหมคะ?"
        else:
            reply = f"หัวข้อที่เปิดอยู่คือ {session_data['moduleLabel']} ค่ะ อยากเรียนหัวข้อนี้ไหมคะ? กด «ยืนยันหัวข้อ» เพื่อเลือก หรือ «เปลี่ยนหัวข้อ» เพื่อดูตัวเลือกอื่นค่ะ"
        result = {"chat_history": [AIMessage(content=reply)]}
    
    reply_content = result["chat_history"][-1].content
    dynamic_plan = result.get("dynamic_plan", [])
    starting_code = result.get("starting_code", "")
    current_step = result.get("current_step", 0)
    if result.get("advance_teaching") and teaching_step < len(teaching_sections):
        teaching_step += 1
    if assessment_result:
        workspace.set({
            "user_id": user_id, "courseId": session_data["courseId"], "topicId": session_data["topicId"],
            "teaching_step": teaching_step,
            "teaching_order": [section.get("concept") for section in teaching_sections],
            "learning_started_at": workspace_state.get("learning_started_at") or datetime.now(timezone.utc).isoformat(),
        }, merge=True)
    timestamp = datetime.now().astimezone().strftime("%H:%M")
    user_message_payload = SessionMessage(
        id=f"msg-{uuid4().hex}", sender="user", senderName="You", text=req.message, timestamp=timestamp
    )
    ai_message_payload = SessionMessage(
        id=f"msg-{uuid4().hex}", sender="ai", senderName="Tutor AI", text=reply_content, timestamp=timestamp
    )
    messages = [*session_data.get("messages", []), user_message_payload.model_dump(), ai_message_payload.model_dump()]
    session_ref.set({
        "messages": messages,
        "preview": req.message[:80],
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "status": "in_progress",
        "teaching_step": teaching_step,
        **({"learning_started_at": session_data.get("learning_started_at") or datetime.now(timezone.utc).isoformat()}
           if assessment_result else {}),
        "codeSnippet": starting_code or session_data.get("codeSnippet", ""),
    }, merge=True)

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
        max_daily_tokens=usage_quota.get("max_daily_tokens", 70000),
        messages=messages,
    )

@router.post("/run-code", response_model=CodeResponse)
async def run_code_endpoint(
    req: CodeRequest,
    auth: tuple[str, dict, str] = Depends(get_authenticated_user),
):
    user_id = auth[0]
    _, session_data = _owned_session(user_id, req.session_id)
    
    # 1. ตรวจสอบโควต้า Token (Lazy Reset 70,000 tokens/วัน)
    user_data = check_and_reset_quota(user_id)
    long_term_memory = {"pre_assessment": session_data.get("pre_assessment", {})}
    usage_quota = user_data.get("usage_quota", {})

    execution = req.execution_result
    terminal_output = execution.stderr or execution.stdout
    workflow = _learning_workflow(session_data)
    if not workflow["result"]:
        return CodeResponse(terminal_output=terminal_output, ai_feedback="")
    long_term_memory["pre_assessment"] = workflow["result"]
    analysis = analysis_node({
        "user_code": req.code,
        "execution_results": terminal_output,
        "long_term_memory": long_term_memory,
    })
    ai_feedback = analysis["chat_history"][-1].content

    # 3. บวกเพิ่มจำนวน Token ที่ Gemini ใช้งาน
    tokens_used = analysis.get("tokens_used", 0)
    if tokens_used > 0:
        increment_tokens(user_id, tokens_used)
        usage_quota["daily_tokens_used"] = usage_quota.get("daily_tokens_used", 0) + tokens_used

    # 4. บันทึก Insights ลงใน Sub-collection: sessions/{session_id}/code_logs
    has_error = execution.exit_code != 0 or bool(execution.stderr)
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
        "short_term_memory.latest_error": execution.stderr if has_error else None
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
