import json
from langchain_core.messages import HumanMessage, AIMessage
from app.core.llm import llm, extract_token_count
from app.core.rag import search_textbook
from app.graph.state import TutorState

def planner_node(state: TutorState):
    goal = state.get("user_goal", "")
    long_term = state.get("long_term_memory", {})
    learning_style = long_term.get("learning_style", "step-by-step")

    # ดึงเนื้อหาจากฐานเวกเตอร์ของตำรา Liang
    retrieved_knowledge = search_textbook(goal, n_results=4)

    prompt = f"""
    คุณคือผู้ช่วยสอนภาษา Python (PyTutor Agent)
    สไตล์การเรียนรู้ของผู้เรียน: {learning_style}
    
    [เนื้อหาอ้างอิงจาก Introduction to Programming Using Python]:
    {retrieved_knowledge}

    ข้อกำหนดเรื่องแหล่งความรู้ (Strict Grounding Policy):
    1. สร้างแผนการเรียนและโค้ดเริ่มต้นจากเนื้อหาอ้างอิงที่ให้มาเท่านั้น
    2. ห้ามนำความรู้ภายนอก นอกตำรา หรือไลบรารีอื่นที่ไม่มีการกล่าวถึงในตำรานี้มาสอนเด็ดขาด
    3. ใช้ตัวอย่างโค้ดจากแนวทางในเนื้อหาอ้างอิง โดยไม่แสดงเลขหน้าหรือ metadata
    
    หน้าที่ของคุณ:
    1. แบ่งหัวข้อเป็น 3 หัวข้อย่อยตามลำดับที่เหมาะกับการเรียน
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
        f"มาเริ่มเรียนเรื่อง '{goal}' จากเนื้อหาอ้างอิงของตำรา Liang กันครับ\n\n"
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
