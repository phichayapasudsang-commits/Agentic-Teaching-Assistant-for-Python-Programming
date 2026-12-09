from typing import Any
from uuid import uuid4
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from google.api_core.exceptions import AlreadyExists, FailedPrecondition
from google.cloud.firestore_v1 import LastUpdateOption
from langchain_core.messages import HumanMessage

from app.api.auth import _db, get_authenticated_user
from app.api.sessions import _attach_workspace, _owned_session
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


def _workspace_pretest_ref(session: dict[str, Any]):
    db = _db()
    assessments = db.collection("pre_assessments")
    ref = assessments.document(session["workspaceId"])
    if ref.get().exists:
        return ref
    # Keep legacy attempts intact and reuse a matching historical assessment.
    chats = db.collection("learning_sessions").where("user_id", "==", session["user_id"]).get()
    candidates = []
    for chat in chats:
        data = chat.to_dict() or {}
        if _attach_workspace(session["user_id"], data)["workspaceId"] != session["workspaceId"]:
            continue
        stored = assessments.document(chat.id).get().to_dict() or {}
        if stored.get("user_id") == session["user_id"]:
            candidates.append(stored)
    if candidates:
        latest = max(candidates, key=lambda item: (item.get("completed", False), item.get("created_at", "")))
        return assessments.document(latest["session_id"])
    return ref


BLOOM_LEVELS = (1, 1, 2, 2, 3, 3, 4, 4, 5, 6)


def _learning_workflow(session: dict[str, Any]) -> dict[str, Any]:
    workspace = _db().collection("learning_topic_workspaces").document(session["workspaceId"])
    confirmation = workspace.get().to_dict() or {}
    assessment = _workspace_pretest_ref(session).get().to_dict() or {}
    if assessment.get("user_id") != session["user_id"]:
        assessment = {}
    confirmed_at = confirmation.get("topic_confirmed_at")
    # A historical completed assessment qualifies the workspace for continued learning.
    result = assessment.get("result") if assessment.get("completed") else None
    if result:
        status = "LEARNING_ACTIVE" if confirmation.get("learning_started_at") or session.get("learning_started_at") else "RESULTS_ANALYZED"
    elif not confirmed_at:
        status = "TOPIC_PROPOSED"
    else:
        status = "PRETEST_IN_PROGRESS" if assessment.get("questions") else "PRETEST_AVAILABLE"
    return {
        "status": status,
        "selected_course_id": session["courseId"],
        "proposed_topic_id": session["topicId"],
        "confirmed_topic_id": session["topicId"] if confirmed_at or result else None,
        "topic_confirmed_at": confirmed_at,
        "result": result,
    }


@router.get("/sessions/{session_id}/learning-workflow")
def get_learning_workflow(session_id: str, auth=Depends(get_authenticated_user)):
    return _learning_workflow(_owned_session(auth[0], session_id)[1])


@router.post("/sessions/{session_id}/confirm-topic")
def confirm_topic(session_id: str, auth=Depends(get_authenticated_user)):
    _, session = _owned_session(auth[0], session_id)
    workspace = _db().collection("learning_topic_workspaces").document(session["workspaceId"])
    if not _learning_workflow(session)["confirmed_topic_id"]:
        workspace.set({
            "user_id": auth[0], "courseId": session["courseId"], "topicId": session["topicId"],
            "topic_confirmed_at": datetime.now(timezone.utc).isoformat(),
        }, merge=True)
    return _learning_workflow(session)


def _require_confirmation(session: dict[str, Any]) -> None:
    if not _learning_workflow(session)["confirmed_topic_id"]:
        raise HTTPException(409, "Confirm the topic before starting the pre-test")


def _require_completed_pretest(session: dict[str, Any]) -> None:
    if not _learning_workflow(session)["result"]:
        raise HTTPException(409, "Complete the topic pre-test before starting the lesson")


def _update_assessment(ref, snapshot, changes):
    update_time = getattr(snapshot, "update_time", None)
    if update_time is None:
        ref.update(changes)
        return
    try:
        ref.update(changes, option=LastUpdateOption(update_time))
    except FailedPrecondition as error:
        raise HTTPException(409, "Assessment changed in another session. Reopen the pre-test.") from error


def _public_pretest(record: dict[str, Any]) -> dict[str, Any]:
    public = {
        "id": record["id"],
        "session_id": record["session_id"],
        "topic": record["topic"],
        "questions": [
            {"id": item["id"], "prompt": item["prompt"],
             "options": [{"key": option["key"], "text": option["text"]} for option in item["options"]]
             + [{"key": "E", "text": "ไม่แน่ใจ"}],
             "bloom_level": item.get("bloom_level"),
             "learning_objective": item.get("learning_objective", item.get("concept", "")),
             "difficulty": item.get("difficulty", "beginner")}
            for item in record["questions"]
        ],
        "completed": record.get("completed", False),
        "answers": record.get("answers", {}),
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
    _, session = _owned_session(uid, req.session_id)
    _require_confirmation(session)
    topic = session["moduleLabel"]
    ref = _workspace_pretest_ref(session)
    question_count = len(BLOOM_LEVELS)
    existing = ref.get()
    if existing.exists:
        existing_record = existing.to_dict() or {}
        existing_questions = existing_record.get("questions", [])
        current_format = [item.get("bloom_level") for item in existing_questions] == list(BLOOM_LEVELS)
        has_progress = existing_record.get("answers") or existing_record.get("completed")
        if existing_questions and existing_record.get("theory_summary") and (has_progress or current_format and not req.regenerate):
            return _public_pretest(existing_record)

    knowledge = search_textbook(topic, n_results=8)
    prompt = f"""
Create exactly {question_count} multiple-choice diagnostic questions ONLY about this selected learning topic: {topic}
Every question must directly measure prerequisite or core knowledge needed for that exact topic. Do not ask about unrelated Python subjects.
Ground every question and the teaching summary in this context from Introduction to Programming Using Python:
{knowledge}
Return JSON only: {{"theory_summary":"A concise beginner-friendly theory lesson for the selected topic, in Thai.","questions":[{{"id":"q1","prompt":"...","options":[{{"key":"A","text":"..."}},{{"key":"B","text":"..."}},{{"key":"C","text":"..."}},{{"key":"D","text":"..."}}],"correct_option":"A","explanation":"Explain why the answer is correct in Thai.","concept":"A short concept name","learning_objective":"What this question measures","difficulty":"beginner"}}]}}
Use unique ids q1 through q{question_count}, exactly four plausible options per question, and a difficulty of beginner, intermediate, or advanced. Do not mention textbook page numbers.
Include bloom_level as an integer in every question, in this exact order: {list(BLOOM_LEVELS)}.
Levels are Remember, Understand, Apply, Analyze, Evaluate, and Create respectively.
Q9 must ask learners to evaluate alternatives against explicit criteria.
Q10 must present a design scenario and ask for the best proposed solution as a proxy for design reasoning.
Each question has one correct A–D option and three plausible distractors.
Do not generate an E option, All of the above, or None of the above.
"""
    try:
        response = llm.invoke([HumanMessage(content=prompt)])
    except Exception as error:
        raise HTTPException(status_code=503, detail="AI pre-test generation is temporarily unavailable. Please try again later.") from error
    try:
        parsed = __import__("json").loads(str(response.content).strip().removeprefix("```json").removesuffix("```").strip())
        questions = parsed["questions"]
        theory_summary = parsed["theory_summary"]
        valid = isinstance(theory_summary, str) and bool(theory_summary.strip()) and len(questions) == question_count and all(
            item.get("id") and item.get("prompt") and len(item.get("options", [])) == 4
            and item.get("correct_option") in {"A", "B", "C", "D"}
            and item.get("explanation") and item.get("concept") and item.get("learning_objective")
            and item.get("difficulty") in {"beginner", "intermediate", "advanced"}
            and [option["key"] for option in item["options"]] == list("ABCD")
            and all(isinstance(option["text"], str) and option["text"].strip()
                    and not option["text"].strip().casefold().startswith(
                        ("all of the above", "none of the above", "ถูกทุกข้อ", "ไม่มีข้อใด"))
                    for option in item["options"])
            and len({option["text"].strip().casefold() for option in item["options"]}) == 4
            for item in questions
        ) and len({item["id"] for item in questions}) == question_count and [
            item.get("bloom_level") for item in questions
        ] == list(BLOOM_LEVELS)
        if not valid:
            raise ValueError("invalid questions")
    except (AttributeError, KeyError, TypeError, ValueError):
        raise HTTPException(status_code=502, detail="The AI service returned an invalid pre-test")

    record = {
        "id": f"pretest-{uuid4().hex}", "session_id": req.session_id, "user_id": uid,
        "topic": topic, "questions": questions, "workspaceId": session["workspaceId"],
        "theory_summary": theory_summary, "answers": {},
        "created_at": datetime.now(timezone.utc).isoformat(), "completed": False,
    }
    if existing.exists:
        latest = ref.get().to_dict() or {}
        if latest.get("completed") or latest.get("answers") or latest.get("id") != existing_record.get("id"):
            return _public_pretest(latest)
        _update_assessment(ref, existing, record)
    else:
        try:
            ref.create(record)
        except AlreadyExists:
            return _public_pretest(ref.get().to_dict())
    tokens_used = extract_token_count(response, prompt)
    if tokens_used:
        increment_tokens(uid, tokens_used)
    return _public_pretest(record)


def _grade_pretest(record: dict[str, Any], answers: dict[str, str]) -> dict[str, Any]:
    details, strengths, gaps, uncertainty = [], [], [], []
    counts = dict.fromkeys(("correct", "incorrect", "unsure", "unanswered"), 0)
    by_level, by_objective = {}, {}
    for item in record["questions"]:
        selected = answers.get(item["id"])
        is_correct = selected == item["correct_option"]
        status = "unanswered" if selected is None else "unsure" if selected == "unsure" else "correct" if is_correct else "incorrect"
        objective = item.get("learning_objective") or item["concept"]
        level = item.get("bloom_level")
        counts[status] += 1
        by_objective.setdefault(objective, dict.fromkeys(counts, 0))[status] += 1
        if level is not None:
            by_level.setdefault(str(level), dict.fromkeys(counts, 0))[status] += 1
        if status == "correct":
            strengths.append(item["concept"])
        elif status == "incorrect":
            gaps.append(item["concept"])
        elif status == "unsure":
            uncertainty.append(item["concept"])
        details.append({"question_id": item["id"], "selected_option": selected,
                        "correct_option": item["correct_option"], "is_correct": is_correct,
                        "answer_status": status, "points": int(is_correct),
                        "bloom_level": level, "learning_objective": objective,
                        "explanation": item["explanation"]})
    correct = sum(int(item["is_correct"]) for item in details)
    return {"score": correct, "total": len(details), "percentage": round(correct * 100 / len(details)),
            "strengths": list(dict.fromkeys(strengths)), "knowledge_gaps": list(dict.fromkeys(gaps)),
            "uncertain_concepts": list(dict.fromkeys(uncertainty)),
            "recommended_start": list(dict.fromkeys([*gaps, *uncertainty]))[:3],
            "counts": counts, "by_bloom_level": by_level, "by_learning_objective": by_objective,
            "details": details, "theory_summary": record.get("theory_summary", ""),
            "completed_at": datetime.now(timezone.utc).isoformat()}


@router.post("/assessments/pretest/{session_id}/answer")
def answer_pretest_question(
    session_id: str,
    req: AnswerPretestRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    session_ref, session = _owned_session(uid, session_id)
    _require_confirmation(session)
    ref = _workspace_pretest_ref(session)
    snapshot = ref.get()
    record = snapshot.to_dict() if snapshot.exists else None
    if not record or record.get("user_id") != uid:
        raise HTTPException(status_code=404, detail="Pre-test not found")
    if record.get("completed"):
        raise HTTPException(status_code=409, detail="Pre-test has already been submitted")
    question = next((item for item in record["questions"] if item["id"] == req.question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Pre-test question not found")
    answers = dict(record.get("answers", {}))
    if req.question_id in answers:
        raise HTTPException(status_code=409, detail="This question has already been answered")
    expected_id = record["questions"][len(answers)]["id"]
    if req.question_id != expected_id:
        raise HTTPException(status_code=409, detail="Answer questions in order")
    answers[req.question_id] = "unsure" if req.selected_option == "E" else req.selected_option
    is_correct = req.selected_option == question["correct_option"]
    response = {"question_id": req.question_id, "is_correct": is_correct,
                "correct_option": question["correct_option"], "explanation": question["explanation"],
                "completed": len(answers) == len(record["questions"])}
    if response["completed"]:
        result = _grade_pretest(record, answers)
        _update_assessment(ref, snapshot, {"answers": answers, "completed": True, "result": result})
        session_ref.update({"pre_assessment": result, "theory_summary": record["theory_summary"]})
        _db().collection("users").document(uid).update({"long_term_memory.pre_assessment": {
            "topic": record["topic"], "strengths": result["strengths"], "knowledge_gaps": result["knowledge_gaps"]
        }})
        response.update({"result": result, "theory_summary": record["theory_summary"]})
    else:
        _update_assessment(ref, snapshot, {"answers": answers})
    return response


@router.post("/assessments/pretest/{session_id}/submit")
def submit_pretest(
    session_id: str,
    req: SubmitPretestRequest,
    auth: tuple[str, dict[str, Any], str] = Depends(get_authenticated_user),
):
    uid = auth[0]
    session_ref, session = _owned_session(uid, session_id)
    _require_confirmation(session)
    ref = _workspace_pretest_ref(session)
    snapshot = ref.get()
    record = snapshot.to_dict() if snapshot.exists else None
    if not record or record.get("user_id") != uid:
        raise HTTPException(status_code=404, detail="Pre-test not found")
    questions = record["questions"]
    if record.get("completed"):
        return record["result"]
    if set(req.answers) - {item["id"] for item in questions}:
        raise HTTPException(status_code=422, detail="Unknown pre-test question")
    answers = {key: "unsure" if value == "E" else value for key, value in req.answers.items()}
    result = _grade_pretest(record, answers)
    _update_assessment(ref, snapshot, {"completed": True, "result": result, "answers": answers})
    session_ref.update({"pre_assessment": result, "theory_summary": record["theory_summary"]})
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
Create a concise Python learning challenge grounded only in the reference context from Introduction to Programming Using Python below.
If the context does not support the request, say so in the description and do not invent textbook facts.
Return JSON only with these keys: description (one or two sentences), plan (array of 3 short steps), starting_code (a short incomplete Python starter), category (one of core, data, algorithms, oop, io, async), and level (one of beginner, intermediate, advanced).
Learner request: {prompt}
Textbook reference context:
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
