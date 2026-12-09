import os
import copy
import uuid
import logging
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone
from pathlib import Path
import firebase_admin
from firebase_admin import credentials, firestore

logger = logging.getLogger("uvicorn")

# กำหนด Path ของ Service Account Key
cred_path_env = os.getenv("FIREBASE_CREDENTIALS_PATH", "serviceAccountKey.json")

if os.path.isabs(cred_path_env):
    cred_file = Path(cred_path_env)
else:
    backend_root = Path(__file__).resolve().parent.parent.parent
    cred_file = backend_root / cred_path_env

db = None
is_mock_mode = False

# ==========================================================
# In-Memory Firestore Fallback (สำหรับกรณีที่ยังไม่มีไฟล์ Key)
# ==========================================================
class MockDocSnapshot:
    def __init__(self, doc_id: str, data: dict, exists: bool):
        self.id = doc_id
        self._data = copy.deepcopy(data) if data is not None else None
        self.exists = exists

    def to_dict(self):
        return copy.deepcopy(self._data) if self._data else {}

class MockDocumentReference:
    def __init__(self, doc_id: str, store: dict, parent_path: str = ""):
        self.id = doc_id
        self.store = store
        self.parent_path = parent_path
        self.sub_collections = {}

    def get(self):
        data = self.store.get(self.id)
        return MockDocSnapshot(self.id, data, exists=(data is not None))

    def create(self, data: dict):
        from google.api_core.exceptions import AlreadyExists

        if self.id in self.store:
            raise AlreadyExists("Document already exists")
        self.set(data)

    def set(self, data: dict, merge: bool = False):
        clean_data = self._clean_data(data)
        if merge and self.id in self.store and isinstance(self.store[self.id], dict):
            self._deep_merge(self.store[self.id], clean_data)
        else:
            self.store[self.id] = copy.deepcopy(clean_data)

    def update(self, updates: dict):
        if self.id not in self.store or self.store[self.id] is None:
            self.store[self.id] = {}
        target = self.store[self.id]
        clean_updates = self._clean_data(updates)
        for key, value in clean_updates.items():
            if "." in key:
                parts = key.split(".")
                curr = target
                for p in parts[:-1]:
                    if p not in curr or not isinstance(curr[p], dict):
                        curr[p] = {}
                    curr = curr[p]
                last_key = parts[-1]
                if hasattr(value, "value"): # firestore.Increment
                    curr[last_key] = curr.get(last_key, 0) + value.value
                else:
                    curr[last_key] = value
            else:
                if hasattr(value, "value"): # firestore.Increment
                    target[key] = target.get(key, 0) + value.value
                else:
                    target[key] = value

    def delete(self):
        self.store.pop(self.id, None)

    def collection(self, name: str):
        if name not in self.sub_collections:
            self.sub_collections[name] = MockCollectionReference(name, f"{self.parent_path}/{self.id}/{name}")
        return self.sub_collections[name]

    def _clean_data(self, d: dict) -> dict:
        if not isinstance(d, dict):
            return d
        res = {}
        for k, v in d.items():
            if isinstance(v, dict):
                res[k] = self._clean_data(v)
            elif str(type(v)).find("Sentinel") != -1 or v == firestore.SERVER_TIMESTAMP:
                res[k] = datetime.now(timezone.utc).isoformat()
            elif hasattr(v, "value"): # Increment
                res[k] = v.value
            else:
                res[k] = v
        return res

    def _deep_merge(self, dest: dict, src: dict):
        for k, v in src.items():
            if isinstance(v, dict) and k in dest and isinstance(dest[k], dict):
                self._deep_merge(dest[k], v)
            else:
                dest[k] = copy.deepcopy(v)

class MockQuery:
    def __init__(self, collection_ref, filters=None, limit_val=None):
        self.collection_ref = collection_ref
        self.filters = filters or []
        self.limit_val = limit_val

    def where(self, field: str, op: str, value: Any):
        new_filters = list(self.filters)
        new_filters.append((field, op, value))
        return MockQuery(self.collection_ref, new_filters, self.limit_val)

    def limit(self, count: int):
        return MockQuery(self.collection_ref, self.filters, count)

    def get(self):
        docs = []
        for doc_id, data in self.collection_ref.store.items():
            if data is None:
                continue
            match = True
            for field, op, val in self.filters:
                # รองรับ dot notation เช่น "profile.display_name"
                parts = field.split(".")
                curr = data
                for p in parts:
                    if isinstance(curr, dict) and p in curr:
                        curr = curr[p]
                    else:
                        curr = None
                        break
                if op == "==" and curr != val:
                    match = False
                    break
            if match:
                docs.append(MockDocSnapshot(doc_id, data, True))
                if self.limit_val and len(docs) >= self.limit_val:
                    break
        return docs

class MockCollectionReference:
    def __init__(self, name: str, path: str = ""):
        self.name = name
        self.path = path or name
        self.store = {}
        self._documents = {}

    def document(self, doc_id: str = None):
        if not doc_id:
            doc_id = uuid.uuid4().hex
        if doc_id not in self._documents:
            self._documents[doc_id] = MockDocumentReference(doc_id, self.store, self.path)
        return self._documents[doc_id]

    def add(self, data: dict):
        doc_id = uuid.uuid4().hex
        doc_ref = self.document(doc_id)
        doc_ref.set(data)
        return (datetime.now(timezone.utc), doc_ref)

    def where(self, field: str, op: str, value: Any):
        return MockQuery(self).where(field, op, value)

    def get(self):
        return MockQuery(self).get()

class MockFirestore:
    def __init__(self):
        self._collections = {}

    def collection(self, name: str):
        if name not in self._collections:
            self._collections[name] = MockCollectionReference(name)
        return self._collections[name]


# ==========================================================
# เริ่มต้นการเชื่อมต่อ
# ==========================================================
try:
    if not firebase_admin._apps:
        if cred_file.exists():
            cred = credentials.Certificate(str(cred_file))
            firebase_admin.initialize_app(cred)
            db = firestore.client()
            logger.info(f"Firebase Admin SDK initialized successfully using {cred_file}")
        else:
            is_mock_mode = True
            db = MockFirestore()
            logger.warning(
                f"[Firebase Notice] ยังไม่พบไฟล์ {cred_file}\n"
                "ระบบจะทำงานด้วย In-Memory Firestore ชั่วคราว (จะเชื่อมต่อกับ Cloud Firestore จริงอัตโนมัติเมื่อวางไฟล์ serviceAccountKey.json)"
            )
    else:
        db = firestore.client()
except Exception as e:
    logger.error(f"[Firebase Error] เกิดข้อผิดพลาดในการเชื่อมต่อ Firebase: {e}")
    is_mock_mode = True
    db = MockFirestore()

def get_firestore_db():
    """คืนค่า Firestore Client (ทั้ง Cloud Firestore จริง และ In-Memory Fallback)"""
    return db
