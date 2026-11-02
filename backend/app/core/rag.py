import os
import logging
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)

# ระบุ Path ไปยังไดเรกทอรี textbook_vectordb
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
VECTOR_DB_PATH = os.path.abspath(os.path.join(CURRENT_DIR, "..", "..", "textbook_vectordb"))
COLLECTION_NAME = "langchain"

_chroma_client = None
_collection = None

def get_chroma_collection():
    """เชื่อมต่อกับ Chroma PersistentClient และดึง Collection ตำราเรียน Think Python"""
    global _chroma_client, _collection
    if _collection is not None:
        return _collection

    if not os.path.exists(VECTOR_DB_PATH):
        logger.error(f"ไม่พบไดเรกทอรี Vector DB ที่พาธ: {VECTOR_DB_PATH}")
        return None

    try:
        import chromadb
        _chroma_client = chromadb.PersistentClient(path=VECTOR_DB_PATH)
        _collection = _chroma_client.get_collection(name=COLLECTION_NAME)
        logger.info(f"เชื่อมต่อ Chroma Vector DB สำเร็จ: {COLLECTION_NAME} (จำนวน { _collection.count() } ชิ้น)")
        return _collection
    except Exception as e:
        logger.error(f"เกิดข้อผิดพลาดในการโหลด Chroma Collection: {e}")
        return None

def search_textbook(query: str, n_results: int = 3) -> str:
    """
    สืบค้นเนื้อหาจาก Vector Database (ตำรา Think Python)
    และจัดรูปแบบข้อความให้อยู่ในรูป Context สำหรับป้อนให้ Agent
    """
    if not query or not query.strip():
        return ""

    collection = get_chroma_collection()
    if collection is None:
        return "ไม่สามารถเชื่อมต่อฐานข้อมูลตำรา Think Python ได้"

    try:
        results = collection.query(
            query_texts=[query],
            n_results=n_results
        )

        documents = results.get("documents", [[]])[0]
        metadatas = results.get("metadatas", [[]])[0]

        if not documents:
            return "ไม่พบเนื้อหาที่เกี่ยวข้องในตำรา Think Python"

        formatted_sections = []
        for i, (doc, meta) in enumerate(zip(documents, metadatas), 1):
            page = meta.get("page", "ไม่ระบุ")
            source = meta.get("source", "thinkpython2.pdf")
            header = f"[อ้างอิงตำรา Think Python หน้า {page}]"
            formatted_sections.append(f"{header}\n{doc.strip()}")

        context = "\n\n---\n\n".join(formatted_sections)
        return context
    except Exception as e:
        logger.error(f"เกิดข้อผิดพลาดในการสืบค้น Vector DB: {e}")
        return f"เกิดข้อผิดพลาดในการสืบค้น: {str(e)}"
