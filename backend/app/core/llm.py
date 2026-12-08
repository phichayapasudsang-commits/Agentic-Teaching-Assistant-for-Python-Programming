import os
from typing import Any
from langchain_google_genai import ChatGoogleGenerativeAI
from app.core.config import GEMINI_MODEL, GOOGLE_API_KEY

os.environ["GOOGLE_API_KEY"] = GOOGLE_API_KEY or ""

# ตั้งค่า LLM หลักของระบบ
llm = ChatGoogleGenerativeAI(model=GEMINI_MODEL, temperature=0.2)

def extract_token_count(response: Any, prompt_estimate: str = "") -> int:
    """ดึงจำนวน Token ที่ใช้งานจริงจาก Gemini Response หรือคำนวณโดยประมาณ"""
    try:
        # ตรวจสอบ usage_metadata จาก LangChain Google GenAI
        if hasattr(response, "usage_metadata") and response.usage_metadata:
            total = response.usage_metadata.get("total_tokens")
            if total and isinstance(total, int) and total > 0:
                return total
                
        # ตรวจสอบ response_metadata
        if hasattr(response, "response_metadata") and isinstance(response.response_metadata, dict):
            token_usage = response.response_metadata.get("token_usage", {})
            if "total_tokens" in token_usage:
                return int(token_usage["total_tokens"])
    except Exception:
        pass

    # Fallback: ประมาณการจากจำนวนตัวอักษร (~4 ตัวอักษรต่อ 1 token)
    content_len = len(getattr(response, "content", "") or "")
    prompt_len = len(prompt_estimate)
    estimated = max(50, (content_len + prompt_len) // 4)
    return estimated
