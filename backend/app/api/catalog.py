from typing import Any
from uuid import uuid4
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from langchain_core.messages import HumanMessage

from app.api.auth import _db, get_authenticated_user
from app.api.sessions import _owned_session
from app.core.llm import extract_token_count, llm
from app.core.quota import check_and_reset_quota, increment_tokens
from app.core.rag import search_textbook
from app.db.firestore_service import SESSION_COLLECTION
from app.models.schemas import (
    AnswerPretestRequest,
    CheckpointQuestionResponse,
    GeneratePretestRequest,
    GenerateTopicRequest,
    QuizAnswerResponse,
    SubmitQuizAnswerRequest,
    SubmitPretestRequest,
    TopicResponse,
)

router = APIRouter()


def _public_pretest(record: dict[str, Any]) -> dict[str, Any]:
    public = {
        "id": record["id"],
        "session_id": record["session_id"],
        "topic": record["topic"],
        "questions": [
            {"id": item["id"], "prompt": item["prompt"], "options": item["options"]}
            for item in record["questions"]
        ],
        "completed": record.get("completed", False),
    }
    if record.get("completed"):
        public["result"] = record.get("result")
        public["theory_summary"] = record.get("theory_summary", "")
    return public


@router.post("/assessments/pretest")
def generate_pretest(
    req: GeneratePretestRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    _owned_session(uid, req.session_id)
    ref = _db().collection("pre_assessments").document(req.session_id)
    existing = ref.get()
    if existing.exists and not req.regenerate:
        existing_record = existing.to_dict() or {}
        if len(existing_record.get("questions", [])) == 10 and existing_record.get("theory_summary"):
            return _public_pretest(existing_record)

    knowledge = search_textbook(req.topic, n_results=8)
    prompt = f"""
Create exactly 10 multiple-choice diagnostic questions ONLY about this selected learning topic: {req.topic}
Every question must directly measure prerequisite or core knowledge needed for that exact topic. Do not ask about unrelated Python subjects.
Ground every question and the teaching summary in this Think Python context:
{knowledge}
Return JSON only: {{"theory_summary":"A concise beginner-friendly theory lesson for the selected topic, in Thai.","questions":[{{"id":"q1","prompt":"...","options":[{{"key":"A","text":"..."}},{{"key":"B","text":"..."}},{{"key":"C","text":"..."}},{{"key":"D","text":"..."}}],"correct_option":"A","explanation":"Explain why the answer is correct in Thai.","concept":"A short concept name"}}]}}
Use unique ids q1 through q10 and exactly four plausible options per question. Do not mention textbook page numbers.
"""
    try:
        response = llm.invoke([HumanMessage(content=prompt)])
    except Exception as error:
        raise HTTPException(status_code=503, detail="AI pre-test generation is temporarily unavailable. Please try again later.") from error
    try:
        parsed = __import__("json").loads(str(response.content).strip().removeprefix("```json").removesuffix("```").strip())
        questions = parsed["questions"]
        theory_summary = parsed["theory_summary"]
        valid = isinstance(theory_summary, str) and bool(theory_summary.strip()) and len(questions) == 10 and all(
            item.get("id") and item.get("prompt") and len(item.get("options", [])) == 4
            and item.get("correct_option") in {"A", "B", "C", "D"}
            and item.get("explanation") and item.get("concept")
            for item in questions
        )
        if not valid:
            raise ValueError("invalid questions")
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=502, detail="The AI service returned an invalid pre-test")

    record = {
        "id": f"pretest-{uuid4().hex}", "session_id": req.session_id, "user_id": uid,
        "topic": req.topic, "questions": questions,
        "theory_summary": theory_summary, "answers": {},
        "created_at": datetime.now(timezone.utc).isoformat(), "completed": False,
    }
    ref.set(record)
    tokens_used = extract_token_count(response, prompt)
    if tokens_used:
        increment_tokens(uid, tokens_used)
    return _public_pretest(record)


def _grade_pretest(record: dict[str, Any], answers: dict[str, str]) -> dict[str, Any]:
    details, strengths, gaps = [], [], []
    for item in record["questions"]:
        selected = answers[item["id"]]
        is_correct = selected == item["correct_option"]
        (strengths if is_correct else gaps).append(item["concept"])
        details.append({"question_id": item["id"], "selected_option": selected,
                        "correct_option": item["correct_option"], "is_correct": is_correct,
                        "explanation": item["explanation"]})
    correct = sum(int(item["is_correct"]) for item in details)
    return {"score": correct, "total": len(details), "percentage": round(correct * 100 / len(details)),
            "strengths": list(dict.fromkeys(strengths)), "knowledge_gaps": list(dict.fromkeys(gaps)),
            "details": details, "completed_at": datetime.now(timezone.utc).isoformat()}


@router.post("/assessments/pretest/{session_id}/answer")
def answer_pretest_question(
    session_id: str,
    req: AnswerPretestRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    session_ref, _ = _owned_session(uid, session_id)
    ref = _db().collection("pre_assessments").document(session_id)
    snapshot = ref.get()
    record = snapshot.to_dict() if snapshot.exists else None
    if not record or record.get("user_id") != uid:
        raise HTTPException(status_code=404, detail="Pre-test not found")
    question = next((item for item in record["questions"] if item["id"] == req.question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Pre-test question not found")
    answers = dict(record.get("answers", {}))
    if req.question_id in answers:
        raise HTTPException(status_code=409, detail="This question has already been answered")
    expected_id = record["questions"][len(answers)]["id"]
    if req.question_id != expected_id:
        raise HTTPException(status_code=409, detail="Answer questions in order")
    answers[req.question_id] = req.selected_option
    is_correct = req.selected_option == question["correct_option"]
    response = {"question_id": req.question_id, "is_correct": is_correct,
                "correct_option": question["correct_option"], "explanation": question["explanation"],
                "completed": len(answers) == len(record["questions"])}
    ref.update({"answers": answers})
    if response["completed"]:
        result = _grade_pretest(record, answers)
        ref.update({"completed": True, "result": result})
        session_ref.update({"pre_assessment": result, "theory_summary": record["theory_summary"]})
        _db().collection("users").document(uid).update({"long_term_memory.pre_assessment": {
            "topic": record["topic"], "strengths": result["strengths"], "knowledge_gaps": result["knowledge_gaps"]
        }})
        response.update({"result": result, "theory_summary": record["theory_summary"]})
    return response


@router.post("/assessments/pretest/{session_id}/submit")
def submit_pretest(
    session_id: str,
    req: SubmitPretestRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    session_ref, _ = _owned_session(uid, session_id)
    ref = _db().collection("pre_assessments").document(session_id)
    snapshot = ref.get()
    record = snapshot.to_dict() if snapshot.exists else None
    if not record or record.get("user_id") != uid:
        raise HTTPException(status_code=404, detail="Pre-test not found")
    questions = record["questions"]
    if set(req.answers) != {item["id"] for item in questions}:
        raise HTTPException(status_code=422, detail="Answer all pre-test questions before submitting")
    result = _grade_pretest(record, req.answers)
    ref.update({"completed": True, "result": result})
    session_ref.update({"pre_assessment": result})
    _db().collection("users").document(uid).update({"long_term_memory.pre_assessment": {
        "topic": record["topic"], "strengths": result["strengths"], "knowledge_gaps": result["knowledge_gaps"]
    }})
    return result

BADGE_DEFINITIONS = [
    ("b-1", "Loop Master", "Complete a loops learning session", "all_inclusive", "Loops"),
    ("b-2", "Bug Hunter", "Complete eight code runs", "pest_control", "runs"),
    ("b-3", "Clean Syntax", "Complete twenty successful code runs", "spellcheck", "successes"),
    ("b-4", "Comprehension Sage", "Complete a list-comprehension exercise", "psychology", "Comprehension"),
    ("b-5", "OOP Architect", "Complete an object-oriented exercise", "account_tree", "OOP"),
    ("b-6", "Asyncio Pioneer", "Complete an asynchronous Python exercise", "bolt", "Async"),
]
CHECKPOINT_QUESTION = {
    "id": "loops-output-1",
    "title": "Python loop output",
    "prompt": "When this code runs, what output appears in the terminal?",
    "codeSnippet": 'fruits = ["apple", "banana"]\nfor fruit in fruits:\n    print(fruit.upper(), end=" ")',
    "options": [
        {"key": "A", "text": "APPLE BANANA "},
        {"key": "B", "text": "apple banana"},
        {"key": "C", "text": "['APPLE', 'BANANA']"},
        {"key": "D", "text": "TypeError"},
    ],
    "points": 100,
    "correct_option": "A",
}


def _get_badges(uid: str) -> list[dict[str, Any]]:
    db = _db()
    user_snapshot = db.collection("users").document(uid).get()
    user_data = user_snapshot.to_dict() or {}
    user_sessions = db.collection(SESSION_COLLECTION).where("user_id", "==", uid).get()
    code_runs = 0
    successful_runs = 0
    passed_tasks = []
    for session in user_sessions:
        session_data = session.to_dict() or {}
        passed_tasks.extend(session_data.get("episodic_memory", {}).get("passed_tasks", []))
        session_ref = db.collection(SESSION_COLLECTION).document(session.id)
        for log in session_ref.collection("code_logs").get():
            record = log.to_dict() or {}
            code_runs += 1
            if not record.get("encountered_errors"):
                successful_runs += 1

    results = []
    for badge_id, title, description, icon, criterion in BADGE_DEFINITIONS:
        if criterion == "runs":
            progress = code_runs
            unlocked = progress >= 8
            progress_text = f"{min(progress, 8)}/8 runs"
        elif criterion == "successes":
            progress = successful_runs
            unlocked = progress >= 20
            progress_text = f"{min(progress, 20)}/20 successful runs"
        else:
            unlocked = any(criterion.lower() in task.lower() for task in passed_tasks)
            progress_text = "Completed" if unlocked else "Not yet completed"
        results.append({
            "id": badge_id,
            "title": title,
            "description": description,
            "icon": icon,
            "tier": "Unlocked" if unlocked else "Locked",
            "unlocked": unlocked,
            "progressText": progress_text,
        })
    return results


@router.get("/badges")
def list_badges(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    return _get_badges(auth[0])


@router.get("/quiz/checkpoint", response_model=CheckpointQuestionResponse)
def get_checkpoint_question(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    return {key: value for key, value in CHECKPOINT_QUESTION.items() if key != "correct_option"}


@router.post("/quiz/checkpoint/submit", response_model=QuizAnswerResponse)
def submit_checkpoint_answer(
    req: SubmitQuizAnswerRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    if req.question_id != CHECKPOINT_QUESTION["id"]:
        raise HTTPException(status_code=404, detail="Checkpoint question not found")
    if req.selected_option not in {option["key"] for option in CHECKPOINT_QUESTION["options"]}:
        raise HTTPException(status_code=422, detail="Select one of the available options")

    is_correct = req.selected_option == CHECKPOINT_QUESTION["correct_option"]
    db = _db()
    attempts_ref = db.collection("quiz_attempts")
    attempts_ref.add({
        "user_id": auth[0],
        "question_id": req.question_id,
        "selected_option": req.selected_option,
        "is_correct": is_correct,
        "points_awarded": CHECKPOINT_QUESTION["points"] if is_correct else 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    attempt_count = len(attempts_ref.where("user_id", "==", auth[0]).where("question_id", "==", req.question_id).get())
    feedback = (
        "ถูกต้องแล้วครับ! .upper() เปลี่ยนข้อความเป็นตัวพิมพ์ใหญ่ และ end=\" \" คั่นผลลัพธ์ด้วยช่องว่าง"
        if is_correct
        else "ยังไม่ถูกต้องครับ พิจารณาผลของ .upper() และ end=\" \" ในแต่ละรอบของลูปอีกครั้ง"
    )
    return QuizAnswerResponse(
        is_correct=is_correct,
        feedback=feedback,
        points_awarded=CHECKPOINT_QUESTION["points"] if is_correct else 0,
        attempts=attempt_count,
    )


@router.get("/topics/custom", response_model=list[TopicResponse])
def list_custom_topics(auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user)):
    docs = _db().collection("user_topics").where("user_id", "==", auth[0]).get()
    return [doc.to_dict() for doc in docs if doc.to_dict()]


@router.post("/topics/generate", response_model=TopicResponse)
def generate_topic(
    payload: GenerateTopicRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    prompt = payload.prompt.strip()
    if not prompt:
        raise HTTPException(status_code=422, detail="Prompt must contain non-whitespace text")

    uid = auth[0]
    user_data = check_and_reset_quota(uid)
    knowledge = search_textbook(prompt, n_results=4)
    generation_prompt = f"""
Create a concise Python learning challenge grounded only in the Think Python reference context below.
If the context does not support the request, say so in the description and do not invent textbook facts.
Return JSON only with these keys: description (one or two sentences), plan (array of 3 short steps), starting_code (a short incomplete Python starter), category (one of core, data, algorithms, oop, io, async), and level (one of beginner, intermediate, advanced).
Learner request: {prompt}
Think Python reference context:
{knowledge}
"""
    response = llm.invoke([HumanMessage(content=generation_prompt)])
    tokens_used = extract_token_count(response, generation_prompt)
    if tokens_used:
        increment_tokens(uid, tokens_used)
    import json

    try:
        generated = json.loads(str(response.content).strip().removeprefix("```json").removesuffix("```").strip())
    except (ValueError, TypeError):
        raise HTTPException(status_code=502, detail="The AI service returned an invalid challenge")
    plan = generated.get("plan")
    starter = generated.get("starting_code")
    description = generated.get("description")
    category = generated.get("category")
    level = generated.get("level")
    if (
        not isinstance(plan, list)
        or not all(isinstance(step, str) for step in plan)
        or not isinstance(starter, str)
        or not isinstance(description, str)
        or category not in {"core", "data", "algorithms", "oop", "io", "async"}
        or level not in {"beginner", "intermediate", "advanced"}
    ):
        raise HTTPException(status_code=502, detail="The AI service returned an incomplete challenge")

    topic_id = f"ai-topic-{uuid4().hex}"
    topic = {
        "id": topic_id,
        "title": prompt[:64],
        "description": description,
        "category": category,
        "categoryLabel": "AI Challenge",
        "level": level,
        "lessonsCount": len(plan),
        "completedLessons": 0,
        "status": "ready",
        "codeSnippet": starter,
        "user_id": uid,
        "plan": plan,
    }
    _db().collection("user_topics").document(topic_id).set(topic)
    return topic
