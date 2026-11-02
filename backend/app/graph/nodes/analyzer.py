from langchain_core.messages import HumanMessage, AIMessage
from app.core.llm import llm, extract_token_count
from app.core.rag import search_textbook
from app.graph.state import TutorState

def analysis_node(state: TutorState):
    code = state.get("user_code", "")
    results = state.get("execution_results", "")
    long_term = state.get("long_term_memory", {})
    recurring_bugs = long_term.get("recurring_bugs", [])
    
    # สร้าง Query เพื่อค้นหาหลักการตรวจโค้ด/ข้อผิดพลาดจากตำรา Think Python
    query_parts = []
    if results and results.strip():
        query_parts.append(f"Error debugging: {results.strip()[:200]}")
    if code and code.strip():
        query_parts.append(code.strip()[:200])
    search_query = " ".join(query_parts) if query_parts else "python syntax and debugging"

    retrieved_knowledge = search_textbook(search_query, n_results=3)

    prompt = f"""
    คุณคือ PyTutor Analyzer (ระบบตรวจและวิเคราะห์โค้ด Python)
    
    [โค้ดของนักศึกษา]:
    {code}

    [ผลลัพธ์จาก Terminal / Sandbox]:
    {results}

    [ประวัติบั๊กที่มักเกิดก่อนหน้า]:
    {', '.join(recurring_bugs) if recurring_bugs else 'ไม่มี'}

    [เนื้อหาอ้างอิงจากตำรา Think Python (Vector Database)]:
    {retrieved_knowledge}

    ข้อกำหนดเรื่องแหล่งความรู้ (Strict Grounding Policy):
    - ให้อธิบายสาเหตุของ Error และให้ข้อคิดเห็นในการปรับปรุงโค้ดโดยอิงจาก "หลักการและไวยากรณ์ในตำรา Think Python เท่านั้น"
    - ห้ามแนะนำฟังก์ชันหรือโมดูลภายนอกที่ไม่มีสอนในตำรานี้เด็ดขาด

    กฎเหล็ก Socratic Auto-Grader (Explain-then-Grade):
    1. ห้ามให้โค้ดเฉลยที่แก้เสร็จแล้วเด็ดขาด!
    2. หากมี Error: วิเคราะห์ Syntax หรือ Logical Error ที่เกิดขึ้น อธิบายสาเหตุด้วยภาษาไทยที่เข้าใจง่าย และชี้เป้าหมายเลขบรรทัด
    3. หากรันผ่าน (Success): ชื่นชม และถามคำถามต่อยอดเพื่อให้คิดต่อ หรือแนะนำว่าโค้ดสามารถปรับปรุงส่วนไหนได้บ้างตามแนวคิดในตำรา
    4. ลงท้ายด้วยการชวนให้นักศึกษาปรับแก้โค้ดใน Editor แล้วกด Run Code อีกครั้ง
    """
    response = llm.invoke([HumanMessage(content=prompt)])
    tokens_used = extract_token_count(response, prompt)
    
    return {
        "chat_history": [AIMessage(content=response.content)],
        "tokens_used": tokens_used,
        "retrieved_knowledge": retrieved_knowledge
    }