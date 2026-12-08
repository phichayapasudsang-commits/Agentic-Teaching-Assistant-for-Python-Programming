import os
import logging
import re
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)

# ระบุ Path ไปยังไดเรกทอรี textbook_vectordb
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
VECTOR_DB_PATH = os.path.abspath(os.path.join(CURRENT_DIR, "..", "..", "textbook_vectordb"))
COLLECTION_NAME = "langchain"

_chroma_client = None
_collection = None

def get_chroma_collection():
    """Open the existing Liang textbook collection."""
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

def clean_text(text: str) -> str:
    text = re.sub(r"[\x00-\x08\x0b-\x1f]", "", text)
    return re.sub(r"(?im)^\s*(?:\d{1,4}|(?:page|หน้า)\s*\d+(?:\s*of\s*\d+)?)\s*$", "", text).strip()


def retrieve_chunks(query: str, n_results: int = 3) -> list[dict]:
    if not query or not query.strip():
        return []

    collection = get_chroma_collection()
    if collection is None:
        return []

    try:
        results = collection.query(
            query_texts=[query],
            n_results=n_results
        )

        documents = results.get("documents") or [[]]
        metadatas = (results.get("metadatas") or [[]])[0]
        chunks = []
        for index, (chunk_id, doc) in enumerate(zip(results["ids"][0], documents[0])):
            content = clean_text(doc or "")
            if content:
                metadata = (metadatas[index] or {}) if index < len(metadatas) else {}
                chunks.append({"id": chunk_id, "content": content, "metadata": metadata})
        return chunks
    except Exception as e:
        logger.error(f"เกิดข้อผิดพลาดในการสืบค้น Vector DB: {e}")
        return []


def search_textbook(query: str, n_results: int = 3) -> str:
    return "\n\n".join(dict.fromkeys(chunk["content"] for chunk in retrieve_chunks(query, n_results)))
