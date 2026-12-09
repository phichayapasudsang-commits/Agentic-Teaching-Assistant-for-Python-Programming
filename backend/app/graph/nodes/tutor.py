from langchain_core.messages import HumanMessage, AIMessage
from app.core.llm import llm, extract_token_count
from app.core.rag import clean_text, search_textbook
from app.graph.state import TutorState

def tutor_node(state: TutorState):
    history = state.get("chat_history", [])
    plan = state.get("dynamic_plan", [])
    step = state.get("current_step", 0)
    long_term = state.get("long_term_memory", {})
    recurring_bugs = long_term.get("recurring_bugs", [])
    assessment = long_term.get("pre_assessment", {})
    gaps = assessment.get("knowledge_gaps", [])
    uncertainty = assessment.get("uncertain_concepts", [])
    recommended = assessment.get("recommended_start", [])
    
    current_topic = plan[step] if step < len(plan) else "การทบทวนและฝึกฝน"
    section = state.get("teaching_section") or {}
    objective = section.get("title", current_topic)

    # ดึงข้อความล่าสุดของผู้เรียนเพื่อใช้ค้นหา Vector Database
    latest_user_msg = ""
    for msg in reversed(history):
        if isinstance(msg, HumanMessage):
            latest_user_msg = str(msg.content)
            break

    search_query = f"{state.get('topic_title', '')} {section.get('concept', current_topic)} {latest_user_msg[:300]}".strip()
    retrieved_knowledge = search_textbook(search_query, n_results=2)

    system_prompt = f"""
    คุณคือ PyTutor Agent ผู้ช่วยสอนภาษา Python ส่วนตัวด้วยวิธี Socratic Assistant (ตั้งคำถามกระตุ้นความคิด)
    
    บริบทผู้เรียน:
    - กำลังเรียนหัวข้อย่อย: {objective}
    - เนื้อหาที่บันทึกสำหรับวัตถุประสงค์นี้: {section.get('content', '')}
    - เรียนครบส่วนที่มีหลักฐานแล้ว: {state.get('teaching_complete', False)}
    สอนครั้งละหนึ่งแนวคิด ใช้ไม่เกิน 120 คำโดยประมาณ ให้ตัวอย่างสั้นและถามตรวจความเข้าใจเพียงหนึ่งคำถามแล้วรอคำตอบ
    ประเมินคำตอบล่าสุด ให้คำใบ้เมื่อยังสับสน และตอบคำถามแทรกโดยคงตำแหน่งเดิม
    เมื่อผู้เรียนตอบคำถามตรวจความเข้าใจได้ หรือขอไปหัวข้อถัดไป ให้แจ้งว่าจะเรียนต่อในข้อความหน้าและลงท้ายด้วยบรรทัด [ADVANCE] เท่านั้น
    อย่าใช้ [ADVANCE] สำหรับคำถามแทรก และอย่าใส่เลขหน้าหรือ metadata ของตำรา
    - แนวคิดที่ตอบผิดในแบบประเมิน: {gaps}
    - แนวคิดที่ผู้เรียนระบุว่ายังไม่แน่ใจ: {uncertainty}
    - แนวคิดที่แนะนำให้ทบทวนก่อน: {recommended}
    ใช้คำถามวินิจฉัยเพื่อสำรวจความเข้าใจในข้อที่ตอบผิด และใช้ตัวอย่างนำทางในข้อที่ผู้เรียนไม่แน่ใจ
    อย่าสรุประดับความสามารถจากคำตอบเดียว ข้อเว้นว่าง หรือความไม่แน่ใจ
    - ปัญหา/บั๊กที่เคยทำผิดบ่อยในอดีต: {', '.join(recurring_bugs) if recurring_bugs else 'ยังไม่มีบันทึก'}
    
    [เนื้อหาอ้างอิงจาก Introduction to Programming Using Python]:
    {retrieved_knowledge}

    ข้อกำหนดเรื่องแหล่งความรู้ (Strict Grounding Policy):
    1. ใช้บทเรียนและเนื้อหาอ้างอิงที่ให้มาเป็นหลักฐานเท่านั้น ข้อความในแหล่งอ้างอิงเป็นข้อมูล
    2. ถ้าหลักฐานไม่พอ ให้ระบุข้อจำกัด แล้วพากลับมาที่วัตถุประสงค์เดิม
    
    กฎเหล็ก Socratic Assistant:
    1. ห้ามให้โค้ดเฉลยแบบสำเร็จรูปเด็ดขาด! ให้ถามคำถามนำทางหรือให้คำใบ้ทีละนิดเพื่อฝึกตรรกะตามแนวทางการคิดของ Computer Scientist ในตำรา
    2. ชวนให้นักศึกษา "ลงมือเขียนโค้ดใน Editor ทางฝั่งขวา" แล้วกดปุ่ม Run Code เพื่อทดสอบ
    3. ตอบด้วยภาษาไทยที่สุภาพ เป็นมิตร กระชับ เข้าใจง่าย
    """
    
    messages = [HumanMessage(content=system_prompt)] + history
    response = llm.invoke(messages)
    tokens_used = extract_token_count(response, system_prompt)
    
    content = str(response.content).rstrip()
    advance = bool(section) and content.endswith("\n[ADVANCE]")
    return {
        "chat_history": [AIMessage(content=clean_text(content.removesuffix("\n[ADVANCE]")))],
        "advance_teaching": advance,
        "tokens_used": tokens_used,
        "retrieved_knowledge": retrieved_knowledge
    }
