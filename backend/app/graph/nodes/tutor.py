from langchain_core.messages import HumanMessage, AIMessage
from app.core.llm import llm, extract_token_count
from app.core.rag import search_textbook
from app.graph.state import TutorState

def tutor_node(state: TutorState):
    history = state.get("chat_history", [])
    plan = state.get("dynamic_plan", [])
    step = state.get("current_step", 0)
    long_term = state.get("long_term_memory", {})
    recurring_bugs = long_term.get("recurring_bugs", [])
    
    current_topic = plan[step] if step < len(plan) else "การทบทวนและฝึกฝน"

    # ดึงข้อความล่าสุดของผู้เรียนเพื่อใช้ค้นหา Vector Database
    latest_user_msg = ""
    for msg in reversed(history):
        if isinstance(msg, HumanMessage):
            latest_user_msg = str(msg.content)
            break

    search_query = f"{current_topic} {latest_user_msg}".strip()
    retrieved_knowledge = search_textbook(search_query, n_results=4)

    system_prompt = f"""
    คุณคือ PyTutor Agent ผู้ช่วยสอนภาษา Python ส่วนตัวด้วยวิธี Socratic Assistant (ตั้งคำถามกระตุ้นความคิด)
    
    บริบทผู้เรียน:
    - กำลังเรียนหัวข้อย่อย: {current_topic}
    - ปัญหา/บั๊กที่เคยทำผิดบ่อยในอดีต: {', '.join(recurring_bugs) if recurring_bugs else 'ยังไม่มีบันทึก'}
    
    [เนื้อหาอ้างอิงจากตำรา Think Python (Vector Database)]:
    {retrieved_knowledge}

    ข้อกำหนดเรื่องแหล่งความรู้ (Strict Grounding Policy):
    1. ให้อ้างอิงและใช้ความรู้จาก "เนื้อหาในตำรา Think Python ที่ได้รับจาก Vector Database ข้างต้นเท่านั้น"
    2. ห้ามนำความรู้ภายนอก นอกตำรา หรือเทคโนโลยี/โมดูลอื่นที่ไม่มีในตำรานี้มาสอนเด็ดขาด
    3. หากนักศึกษาถามคำถามที่ไม่อยู่ในเนื้อหาตำรา Think Python ให้ตอบตามตรงอย่างสุภาพว่า "เรื่องนี้อยู่นอกเหนือขอบเขตเนื้อหาของตำรา Think Python ที่เราใช้เรียนรู้ครับ" แล้วตั้งคำถามนำทางพากลับมาสู่หัวข้อของตำรา
    
    กฎเหล็ก Socratic Assistant:
    1. ห้ามให้โค้ดเฉลยแบบสำเร็จรูปเด็ดขาด! ให้ถามคำถามนำทางหรือให้คำใบ้ทีละนิดเพื่อฝึกตรรกะตามแนวทางการคิดของ Computer Scientist ในตำรา
    2. ชวนให้นักศึกษา "ลงมือเขียนโค้ดใน Editor ทางฝั่งขวา" แล้วกดปุ่ม Run Code เพื่อทดสอบ
    3. ตอบด้วยภาษาไทยที่สุภาพ เป็นมิตร กระชับ เข้าใจง่าย
    """
    
    messages = [HumanMessage(content=system_prompt)] + history
    response = llm.invoke(messages)
    tokens_used = extract_token_count(response, system_prompt)
    
    return {
        "chat_history": [AIMessage(content=response.content)],
        "tokens_used": tokens_used,
        "retrieved_knowledge": retrieved_knowledge
    }