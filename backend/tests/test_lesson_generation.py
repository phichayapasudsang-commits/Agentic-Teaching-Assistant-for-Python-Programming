import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from app.core import lessons, rag


class LessonGenerationTests(unittest.TestCase):
    def test_concept_retrieval_and_missing_coverage(self):
        outline = {"objectives": [{"title": concept, "concept": concept}
                                  for concept in ("iteration", "condition", "termination")]}
        chunk = {"id": "chunk", "content": "A loop repeats statements.", "metadata": {"page": 99}}
        draft = {"sections": [
            {"objective_index": 0, "supported": True, "content": "Loop example", "evidence": [1]},
            {"objective_index": 1, "supported": False, "content": "Unsupported guess", "evidence": []},
            {"objective_index": 2, "supported": False, "content": "Unsupported guess", "evidence": []},
        ]}
        with patch.object(lessons, "retrieve_chunks", side_effect=[[chunk, chunk], [], []]) as retrieve, \
                patch.object(lessons, "llm") as model:
            model.invoke.side_effect = [SimpleNamespace(content=json.dumps(value)) for value in (outline, draft)]
            result = lessons.generate_lesson("Loops")
        self.assertEqual([call.args[0] for call in retrieve.call_args_list],
                         ["Loops iteration", "Loops condition", "Loops termination"])
        self.assertEqual(len(result["sources"]), 1)
        self.assertEqual(result["sources"][0]["metadata"]["page"], 99)
        self.assertNotIn("99", model.invoke.call_args.args[0][0].content)
        self.assertNotIn("Unsupported guess", result["content"])
        self.assertFalse(result["sections"][1]["supported"])

    def test_textbook_context_removes_page_labels_and_metadata(self):
        with patch.object(rag, "get_chroma_collection") as collection:
            collection.return_value.query.return_value = {
                "ids": [["one"]], "documents": [["Page 35\nLoops repeat statements.\n35"]],
                "metadatas": [[{"page": 35, "source": "internal.pdf"}]],
            }
            self.assertEqual(rag.search_textbook("loops"), "Loops repeat statements.")
