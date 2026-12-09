import hashlib
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

os.environ["GOOGLE_API_KEY"] = "test-key-not-used"
os.environ["FIREBASE_CREDENTIALS_PATH"] = "missing-test-credentials.json"
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

import app.api.auth as auth_api
import app.api.catalog as catalog_api
import app.api.routes as learning_api
import app.db.firebase as firebase
from app.db.firebase import MockFirestore
from app.main import app


class ApiContractTests(unittest.TestCase):
    def setUp(self):
        self.db = MockFirestore()
        self.original_db = firebase.db
        self.original_mock_mode = auth_api.is_mock_mode
        firebase.db = self.db
        auth_api.is_mock_mode = False
        self.client = TestClient(app)

    def tearDown(self):
        firebase.db = self.original_db
        auth_api.is_mock_mode = self.original_mock_mode

    def register(self, email="learner@example.test", password="a-strong-password", full_name="Test Learner"):
        response = self.client.post("/api/auth/register", json={
            "email": email,
            "password": password,
            "full_name": full_name,
        })
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()

    @staticmethod
    def headers(token):
        return {"Authorization": f"Bearer {token}"}

    def test_registration_login_and_profile_contract(self):
        registered = self.register()
        self.assertEqual(registered["profile"]["email"], "learner@example.test")
        self.assertNotEqual(registered["access_token"], "token-" + registered["profile"]["id"])

        rejected = self.client.post("/api/auth/login", json={
            "email": "learner@example.test",
            "password": "wrong-password",
        })
        self.assertEqual(rejected.status_code, 401)

        login = self.client.post("/api/auth/login", json={
            "email": "learner@example.test",
            "password": "a-strong-password",
        })
        self.assertEqual(login.status_code, 200, login.text)
        profile = self.client.get("/api/auth/me", headers=self.headers(login.json()["access_token"]))
        self.assertEqual(profile.json()["id"], registered["profile"]["id"])

    def test_development_test_login_is_explicitly_gated(self):
        with patch.dict(os.environ, {"APP_ENV": "production", "ENABLE_TEST_LOGIN": "true"}):
            rejected = self.client.post("/api/auth/login", json={"email": "test", "password": "test"})
        self.assertEqual(rejected.status_code, 401)
        with patch.dict(os.environ, {"APP_ENV": "development", "ENABLE_TEST_LOGIN": "true"}):
            accepted = self.client.post("/api/auth/login", json={"email": "test", "password": "test"})
        self.assertEqual(accepted.status_code, 200, accepted.text)
        self.assertEqual(accepted.json()["profile"]["username"], "test")

    def test_legacy_password_hash_is_upgraded_after_login(self):
        legacy_hash = hashlib.sha256(b"legacy-password").hexdigest()
        self.db.collection("users").document("legacy-user").set({
            "profile": {
                "display_name": "Legacy Learner",
                "username": "legacy",
                "email": "legacy@example.test",
                "password_hash": legacy_hash,
            },
        })
        response = self.client.post("/api/auth/login", json={
            "email": "legacy@example.test",
            "password": "legacy-password",
        })
        self.assertEqual(response.status_code, 200, response.text)
        stored = self.db.collection("users").document("legacy-user").get().to_dict()
        self.assertTrue(stored["profile"]["password_hash"].startswith("pbkdf2_sha256$"))

    def test_sessions_are_owned_and_archive_is_non_destructive(self):
        first = self.register()
        second = self.register("other@example.test", "another-strong-password", "Other Learner")
        headers = self.headers(first["access_token"])
        created = self.client.post("/api/sessions", headers=headers, json={
            "topicId": "topic-3",
            "title": "Loops",
            "categoryLabel": "Python Core",
        })
        self.assertEqual(created.status_code, 201, created.text)
        session_id = created.json()["id"]

        forbidden = self.client.get(f"/api/sessions/{session_id}", headers=self.headers(second["access_token"]))
        self.assertEqual(forbidden.status_code, 404)

        saved = self.client.put(f"/api/sessions/{session_id}", headers=headers, json=created.json())
        self.assertEqual(saved.status_code, 200, saved.text)
        archived = self.client.delete(f"/api/sessions/{session_id}", headers=headers)
        self.assertEqual(archived.status_code, 204)
        self.assertNotIn(session_id, [item["id"] for item in self.client.get("/api/sessions", headers=headers).json()])

    def seed_completed_pretest(self, session, account):
        self.db.collection("pre_assessments").document(session["workspaceId"]).set({
            "user_id": account["profile"]["id"], "completed": True,
            "result": {"score": 8, "total": 10},
        })

    def test_learning_workflow_requires_explicit_confirmation(self):
        headers = self.headers(self.register()["access_token"])
        stranger = self.headers(self.register("workflow-stranger@example.test")["access_token"])
        session = self.client.post("/api/sessions", headers=headers, json={"topicId": "loops", "title": "Loops"}).json()
        root = f"/api/sessions/{session['id']}"
        request = {"session_id": session["id"], "topic": "Loops"}
        state = self.client.get(f"{root}/learning-workflow", headers=headers).json()
        self.assertEqual(state["status"], "TOPIC_PROPOSED")
        with patch.object(learning_api.app_graph, "invoke") as graph:
            response = self.client.post("/api/chat", headers=headers, json={**request, "message": "Hello", "is_first_topic": True})
            self.assertEqual(response.status_code, 200, response.text)
            self.assertIn("?", response.json()["reply"])
            graph.assert_not_called()
        self.assertEqual(self.client.post("/api/assessments/pretest", headers=headers, json=request).status_code, 409)
        self.assertEqual(self.client.post(f"{root}/confirm-topic", headers=stranger).status_code, 404)
        confirmed = self.client.post(f"{root}/confirm-topic", headers=headers).json()
        self.assertEqual(confirmed["status"], "PRETEST_AVAILABLE")
        self.assertEqual(confirmed["confirmed_topic_id"], "loops")
        self.assertEqual(self.client.post(f"{root}/confirm-topic", headers=headers).json(), confirmed)
        self.assertEqual(self.client.post(f"/api/workspaces/{session['workspaceId']}/generate-lesson", headers=headers).status_code, 409)
        second = self.client.post(f"/api/workspaces/{session['workspaceId']}/chats", headers=headers).json()
        self.assertEqual(self.client.get(f"/api/sessions/{second['id']}/learning-workflow", headers=headers).json(), confirmed)
        other = self.client.post("/api/sessions", headers=headers, json={"topicId": "functions", "title": "Functions"}).json()
        self.assertEqual(self.client.get(f"/api/sessions/{other['id']}/learning-workflow", headers=headers).json()["status"], "TOPIC_PROPOSED")

    def test_generated_lesson_is_reused_and_sources_stay_private(self):
        account = self.register()
        headers = self.headers(account["access_token"])
        session = self.client.post("/api/sessions", headers=headers, json={"topicId": "loops", "title": "Loops"}).json()
        root = f"/api/workspaces/{session['workspaceId']}"
        self.seed_completed_pretest(session, account)
        lesson = {"title": "Loops", "content": "Loop lesson", "sections": [],
                  "sources": [{"chunk_id": "one", "metadata": {"page": 99}}]}
        with patch("app.api.sessions.generate_lesson", return_value=lesson) as generate:
            first = self.client.post(f"{root}/generate-lesson", headers=headers)
            second = self.client.post(f"{root}/generate-lesson", headers=headers)
            generate.assert_called_once_with("Loops")
        self.assertEqual(first.status_code, 200, first.text)
        self.assertEqual(first.json(), second.json())
        self.assertNotIn("sources", first.json())
        listed = self.client.get(f"{root}/resources/lessons", headers=headers)
        self.assertNotIn("sources", listed.json()[0])

    def test_workspace_separates_chats_and_resources(self):
        headers = self.headers(self.register()["access_token"])
        stranger = self.headers(self.register("stranger@example.test")["access_token"])
        loops = self.client.post("/api/sessions", headers=headers, json={"topicId": "loops", "title": "Loops"}).json()
        variables = self.client.post("/api/sessions", headers=headers, json={"topicId": "variables", "title": "Variables"}).json()
        root = f"/api/workspaces/{loops['workspaceId']}"
        other = f"/api/workspaces/{variables['workspaceId']}"
        second = self.client.post(f"{root}/chats", headers=headers).json()
        self.assertEqual(second["workspaceId"], loops["workspaceId"])
        self.assertNotEqual(second["id"], loops["id"])
        self.assertEqual(second["messages"], [])
        for path, source in ((root, "loop source"), (other, "variable source")):
            saved = self.client.put(f"{path}/resources/files/main", headers=headers,
                                    json={"title": "main.py", "content": source})
            self.assertEqual(saved.status_code, 200, saved.text)
        self.client.delete(f"/api/sessions/{loops['id']}", headers=headers)
        self.assertEqual(self.client.get(f"{root}/resources/files", headers=headers).json()[0]["content"], "loop source")
        self.assertEqual(self.client.get(f"{other}/resources/files", headers=headers).json()[0]["content"], "variable source")
        self.assertEqual(self.client.get(f"{root}/resources/files", headers=stranger).status_code, 404)

    def test_chat_persists_frontend_messages_and_returns_contract(self):
        account = self.register()
        headers = self.headers(account["access_token"])
        session = self.client.post("/api/sessions", headers=headers, json={"topicId": "topic-3", "title": "Loops"}).json()
        graph_result = {
            "chat_history": [AIMessage(content="ลองพิจารณาลำดับของ iterator ครับ")],
            "dynamic_plan": ["Iteration"],
            "starting_code": "for item in items:\n    print(item)",
            "current_step": 0,
            "tokens_used": 0,
        }
        self.seed_completed_pretest(session, account)
        with patch.object(learning_api.app_graph, "invoke", return_value=graph_result):
            response = self.client.post("/api/chat", headers=headers, json={
                "session_id": session["id"],
                "message": "ขอคำใบ้",
                "topic": "Loops",
                "is_first_topic": True,
            })
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual([message["sender"] for message in result["messages"]], ["user", "ai"])
        persisted = self.client.get(f"/api/sessions/{session['id']}", headers=headers).json()
        self.assertEqual(persisted["messages"], result["messages"])
        stored = self.db.collection("learning_sessions").document(session["id"]).get().to_dict()
        self.assertEqual(stored["dynamic_plan"], ["Iteration"])
        self.assertEqual(stored["short_term_memory"]["recent_chats"][-1]["role"], "ai")
        self.assertFalse(self.db.collection("sessions").document(session["id"]).get().exists)

    def test_code_route_uses_browser_result_without_server_execution(self):
        account = self.register()
        headers = self.headers(account["access_token"])
        session = self.client.post("/api/sessions", headers=headers, json={"topicId": "topic-3", "title": "Loops"}).json()
        self.seed_completed_pretest(session, account)
        analysis = {"chat_history": [AIMessage(content="ผลลัพธ์ถูกต้องครับ")], "tokens_used": 0}
        with patch.object(learning_api, "analysis_node", return_value=analysis) as analyzer:
            response = self.client.post("/api/run-code", headers=headers, json={
                "session_id": session["id"],
                "code": "raise RuntimeError('must not run on the server')",
                "execution_result": {"stdout": "browser output", "stderr": "", "exit_code": 0},
            })
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["ai_feedback"], "ผลลัพธ์ถูกต้องครับ")
        analyzer.assert_called_once()
        self.assertEqual(analyzer.call_args.args[0]["execution_results"], "browser output")

    def test_badges_start_locked_without_learner_records(self):
        account = self.register()
        response = self.client.get("/api/badges", headers=self.headers(account["access_token"]))
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json())
        self.assertTrue(all(not badge["unlocked"] for badge in response.json()))

    def test_badges_read_canonical_learning_sessions(self):
        account = self.register()
        self.db.collection("learning_sessions").document("completed-loops").set({
            "user_id": account["profile"]["id"],
            "episodic_memory": {"passed_tasks": ["Loops practice completed"]},
        })

        response = self.client.get("/api/badges", headers=self.headers(account["access_token"]))

        self.assertEqual(response.status_code, 200, response.text)
        loop_badge = next(badge for badge in response.json() if badge["id"] == "b-1")
        self.assertTrue(loop_badge["unlocked"])
        self.assertEqual(loop_badge["progressText"], "Completed")

    def test_generated_topics_are_persisted_per_user(self):
        first = self.register()
        second = self.register("other@example.test", "another-strong-password", "Other Learner")

        class FakeAiResponse:
            content = (
                '{"description":"Practice list iteration.","plan":["Read", "Loop", "Review"],'
                '"starting_code":"items = []\\nfor item in items:\\n    pass",'
                '"category":"core","level":"beginner"}'
            )

        class FakeLlm:
            @staticmethod
            def invoke(_messages):
                return FakeAiResponse()

        with patch.object(catalog_api, "search_textbook", return_value="Think Python reference"), \
             patch.object(catalog_api, "llm", FakeLlm()):
            created = self.client.post("/api/topics/generate", headers=self.headers(first["access_token"]), json={
                "prompt": "Practice list iteration",
            })
        self.assertEqual(created.status_code, 200, created.text)
        self.assertEqual(created.json()["lessonsCount"], 3)
        own_topics = self.client.get("/api/topics/custom", headers=self.headers(first["access_token"]))
        other_topics = self.client.get("/api/topics/custom", headers=self.headers(second["access_token"]))
        self.assertEqual([topic["id"] for topic in own_topics.json()], [created.json()["id"]])
        self.assertEqual(other_topics.json(), [])

    def test_quiz_grading_is_server_side_and_attempts_are_user_scoped(self):
        first = self.register()
        second = self.register("other@example.test", "another-strong-password", "Other Learner")
        first_headers = self.headers(first["access_token"])
        second_headers = self.headers(second["access_token"])
        question = self.client.get("/api/quiz/checkpoint", headers=first_headers)
        self.assertEqual(question.status_code, 200, question.text)
        self.assertNotIn("correct_option", question.json())

        correct = self.client.post("/api/quiz/checkpoint/submit", headers=first_headers, json={
            "question_id": question.json()["id"],
            "selected_option": "A",
        })
        incorrect = self.client.post("/api/quiz/checkpoint/submit", headers=first_headers, json={
            "question_id": question.json()["id"],
            "selected_option": "B",
        })
        self.assertTrue(correct.json()["is_correct"])
        self.assertFalse(incorrect.json()["is_correct"])
        self.assertEqual(incorrect.json()["attempts"], 2)

        other_correct = self.client.post("/api/quiz/checkpoint/submit", headers=second_headers, json={
            "question_id": question.json()["id"],
            "selected_option": "A",
        })
        self.assertEqual(other_correct.json()["attempts"], 1)

    def test_pretest_hides_answers_grades_and_persists_personalization(self):
        account = self.register()
        headers = self.headers(account["access_token"])
        session = self.client.post("/api/sessions", headers=headers, json={
            "topicId": "topic-3", "title": "Loops", "categoryLabel": "Python Core",
        }).json()

        self.client.post(f"/api/sessions/{session['id']}/confirm-topic", headers=headers)
        questions = [{
            "id": f"q{i}", "prompt": f"Question {i}",
            "options": [{"key": key, "text": key} for key in "ABCD"],
            "correct_option": "A", "explanation": f"Explanation {i}", "concept": f"Concept {i}",
            "learning_objective": f"Objective {i}", "difficulty": "beginner",
            "bloom_level": (1, 1, 2, 2, 3, 3, 4, 4, 5, 6)[i - 1],
        } for i in range(1, 11)]

        class FakeAiResponse:
            content = __import__("json").dumps({"theory_summary": "ทฤษฎีเรื่อง Loops", "questions": questions})

        class FakeLlm:
            @staticmethod
            def invoke(_messages):
                return FakeAiResponse()

        with patch.object(catalog_api, "search_textbook", return_value="reference"), \
             patch.object(catalog_api, "llm", FakeLlm()):
            generated = self.client.post("/api/assessments/pretest", headers=headers, json={
                "session_id": session["id"], "topic": "Loops",
            })
        self.assertEqual(generated.status_code, 200, generated.text)
        self.assertEqual(len(generated.json()["questions"]), 10)
        self.assertNotIn("correct_option", generated.text)
        self.assertEqual([option["key"] for option in generated.json()["questions"][0]["options"]],
                         ["A", "B", "C", "D", "E"])
        self.assertEqual(generated.json()["questions"][0]["learning_objective"], "Objective 1")

        first = self.client.post(f"/api/assessments/pretest/{session['id']}/answer", headers=headers, json={
            "question_id": "q1", "selected_option": "A",
        })
        self.assertEqual(first.status_code, 200, first.text)
        self.assertTrue(first.json()["is_correct"])
        self.assertIn("explanation", first.json())
        duplicate = self.client.post(f"/api/assessments/pretest/{session['id']}/answer", headers=headers, json={
            "question_id": "q1", "selected_option": "A",
        })
        self.assertEqual(duplicate.status_code, 409)
        final = self.client.post(f"/api/assessments/pretest/{session['id']}/submit", headers=headers, json={
            "answers": {"q1": "A", "q2": "A", "q3": "A", "q4": "B", "q10": "E"},
        })
        self.assertEqual(final.status_code, 200, final.text)
        self.assertEqual(final.json()["score"], 3)
        self.assertEqual(self.client.get(f"/api/sessions/{session['id']}/learning-workflow", headers=headers).json()["status"], "RESULTS_ANALYZED")
        self.assertEqual(final.json()["counts"], {"correct": 3, "incorrect": 1, "unsure": 1, "unanswered": 5})
        self.assertEqual(final.json()["by_bloom_level"]["1"]["correct"], 2)
        self.assertEqual(final.json()["by_bloom_level"]["6"]["unsure"], 1)
        self.assertEqual(final.json()["by_learning_objective"]["Objective 5"]["unanswered"], 1)
        self.assertEqual(final.json()["theory_summary"], "ทฤษฎีเรื่อง Loops")
        stored = self.db.collection("learning_sessions").document(session["id"]).get().to_dict()
        self.assertEqual(stored["pre_assessment"]["knowledge_gaps"], ["Concept 4"])
        self.assertEqual(stored["pre_assessment"]["uncertain_concepts"], ["Concept 10"])
        self.assertEqual(stored["pre_assessment"]["details"][-1]["selected_option"], "unsure")
        self.assertFalse(stored["pre_assessment"]["details"][-1]["is_correct"])
        second = self.client.post(f"/api/workspaces/{session['workspaceId']}/chats", headers=headers).json()
        resumed = self.client.post("/api/assessments/pretest", headers=headers,
                                   json={"session_id": second["id"], "topic": "Loops"})
        self.assertEqual(resumed.status_code, 200, resumed.text)
        self.assertEqual(resumed.json()["id"], generated.json()["id"])
        self.assertEqual(resumed.json()["result"]["score"], 3)

    def test_pretest_generation_failure_is_retryable(self):
        account = self.register()
        headers = self.headers(account["access_token"])
        session = self.client.post("/api/sessions", headers=headers, json={
            "topicId": "topic-3", "title": "Loops", "categoryLabel": "Python Core",
        }).json()
        self.client.post(f"/api/sessions/{session['id']}/confirm-topic", headers=headers)
        class FailingLlm:
            @staticmethod
            def invoke(_messages):
                raise RuntimeError("quota exhausted")

        with patch.object(catalog_api, "search_textbook", return_value="reference"), \
             patch.object(catalog_api, "llm", FailingLlm()):
            response = self.client.post("/api/assessments/pretest", headers=headers, json={
                "session_id": session["id"], "topic": "Loops", "regenerate": True,
            })
        self.assertEqual(response.status_code, 503, response.text)
        self.assertIn("try again", response.json()["detail"].lower())


if __name__ == "__main__":
    unittest.main()
