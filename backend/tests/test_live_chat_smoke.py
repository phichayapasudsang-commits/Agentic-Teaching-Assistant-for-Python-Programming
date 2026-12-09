"""Opt-in smoke test for the real Gemini chat path without writing to Cloud Firestore."""

import os
import unittest

from fastapi.testclient import TestClient

import app.api.auth as auth_api
import app.db.firebase as firebase
from app.db.firebase import MockFirestore
from app.main import app


@unittest.skipUnless(os.getenv("RUN_LIVE_AI_TEST") == "1", "live Gemini test is opt-in")
class LiveChatSmokeTest(unittest.TestCase):
    def setUp(self):
        self.original_db = firebase.db
        self.original_mock_mode = auth_api.is_mock_mode
        firebase.db = MockFirestore()
        auth_api.is_mock_mode = False
        self.client = TestClient(app)

    def tearDown(self):
        firebase.db = self.original_db
        auth_api.is_mock_mode = self.original_mock_mode

    def test_real_model_chat_round_trip(self):
        registered = self.client.post("/api/auth/register", json={
            "email": "live-chat-smoke@example.test",
            "password": "live-chat-test-password",
            "full_name": "Live Chat Smoke Test",
        })
        self.assertEqual(registered.status_code, 201, registered.text)
        headers = {"Authorization": f"Bearer {registered.json()['access_token']}"}

        created = self.client.post("/api/sessions", headers=headers, json={
            "topicId": "topic-3",
            "title": "Python loops",
            "categoryLabel": "Python Core",
        })
        self.assertEqual(created.status_code, 201, created.text)
        session_id = created.json()["id"]
        confirmed = self.client.post(f"/api/sessions/{session_id}/confirm-topic", headers=headers)
        self.assertEqual(confirmed.status_code, 200, confirmed.text)
        pretest = self.client.post("/api/assessments/pretest", headers=headers, json={
            "session_id": session_id, "topic": "Python loops",
        })
        self.assertEqual(pretest.status_code, 200, pretest.text)
        self.assertEqual(len(pretest.json()["questions"]), 10)
        self.assertNotIn("correct_option", pretest.text)
        submitted = self.client.post(f"/api/assessments/pretest/{session_id}/submit", headers=headers, json={
            "answers": {item["id"]: "E" for item in pretest.json()["questions"]},
        })
        self.assertEqual(submitted.status_code, 200, submitted.text)

        response = self.client.post("/api/chat", headers=headers, json={
            "session_id": session_id,
            "message": "ช่วยถามคำถามนำทางสั้น ๆ เรื่อง for loop ใน Python",
            "topic": "Python loops",
            "is_first_topic": False,
        })
        self.assertEqual(response.status_code, 200, response.text)
        payload = response.json()
        self.assertTrue(payload["reply"].strip())
        self.assertEqual([item["sender"] for item in payload["messages"]], ["user", "ai"])

        stored = firebase.db.collection("learning_sessions").document(session_id).get().to_dict()
        self.assertEqual(stored["messages"], payload["messages"])
        self.assertTrue(stored["short_term_memory"]["recent_chats"])



if __name__ == "__main__":
    unittest.main()
