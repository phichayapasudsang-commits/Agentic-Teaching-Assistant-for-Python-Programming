import json
from langchain_core.messages import HumanMessage, AIMessage
from app.core.llm import llm, extract_token_count
from app.core.rag import search_textbook
from app.graph.state import TutorState

def planner_node(state: TutorState):
    goal = state.get("user_goal", "")
    long_term = state.get("long_term_memory", {})
    learning_style = long_term.get("learning_style", "step-by-step")

    # ดึงความรู้เฉพาะจาก Vector Database (ตำรา Think Python)
    retrieved_knowledge = search_textbook(goal, n_results=4)

    prompt = f"""
    คุณคือผู้ช่วยสอนภาษา Python (PyTutor Agent)
    สไตล์การเรียนรู้ของผู้เรียน: {learning_style}
    
    [เนื้อหาอ้างอิงจากตำรา Think Python (Vector Database)]:
    {retrieved_knowledge}

    ข้อกำหนดเรื่องแหล่งความรู้ (Strict Grounding Policy):
    1. คุณต้องสร้างแผนการเรียน (Micro-Plan) และโค้ดเริ่มต้น (starting_code) โดยอ้างอิงจาก "เนื้อหาตำรา Think Python ที่ได้รับจาก Vector Database ข้างต้นเท่านั้น"
    2. ห้ามนำความรู้ภายนอก นอกตำรา หรือไลบรารีอื่นที่ไม่มีการกล่าวถึงในตำรานี้มาสอนเด็ดขาด
    3. ตัวอย่างโค้ดเริ่มต้น (starting_code) ต้องเน้นหลักการคิดและตัวอย่างโค้ดตามแนวทางของตำรา Think Python
    
    หน้าที่ของคุณ:
    1. แตกหัวข้อที่นักศึกษาสงสัยออกเป็น 3 หัวข้อย่อย (Micro-Plan) ตามลำดับการสอนของตำรา Think Python
    2. สร้างตัวอย่างโค้ดเริ่มต้น (starting_code) ที่สอดคล้องกับหัวข้อและเนื้อหาในตำรา
    
    หัวข้อที่นักศึกษาสงสัย: "{goal}"
    
    ตอบกลับมาเป็น JSON object เท่านั้น ที่มี keys ดังนี้:
    - "plan": เป็น JSON array ของ String 3 ข้อ เช่น ["1. คอนเซปต์พื้นฐาน", "2. ไวยากรณ์", "3. การนำไปใช้จริง"]
    - "starting_code": เป็น string ของโค้ด Python เริ่มต้น
    ห้ามพิมพ์ markdown backticks นอก JSON
    """
    response = llm.invoke([HumanMessage(content=prompt)])
    tokens_used = extract_token_count(response, prompt)
    
    try:
        cleaned_response = response.content.strip().replace("```json", "").replace("```", "")
        parsed = json.loads(cleaned_response)
        plan = parsed.get("plan", ["1. ทำความเข้าใจคอนเซปต์", "2. ดูตัวอย่างไวยากรณ์", "3. ลองเขียนโค้ด"])
        starting_code = parsed.get("starting_code", "# Write your code here\n")
    except Exception:
        plan = ["1. ทำความเข้าใจคอนเซปต์", "2. ดูตัวอย่างไวยากรณ์", "3. ลองเขียนโค้ด"]
        starting_code = "# Write your code here\n"

    welcome_msg = (
        f"เข้าใจแล้วครับ! เรามาเริ่มเรียนเรื่อง '{goal}' อ้างอิงตามเนื้อหาตำรา Think Python กันนะครับ\n\n"
        "ทางซ้ายมือคือขั้นตอนการเรียน (Plan) และทางขวาคือ Code Editor "
        "ผมเตรียมโค้ดเริ่มต้นไว้ให้แล้ว ลองสังเกตแล้วกดปุ่ม **Run Code** หรือเริ่มลงมือเขียนโค้ดได้เลยครับ!"
    )
    
    return {
        "dynamic_plan": plan,
        "starting_code": starting_code,
        "current_step": 0,
        "chat_history": [AIMessage(content=welcome_msg)],
        "tokens_used": tokens_used,
        "retrieved_knowledge": retrieved_knowledge
    }