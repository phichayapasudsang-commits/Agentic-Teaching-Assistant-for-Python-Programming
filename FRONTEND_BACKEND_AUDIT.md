# Frontend / Backend Compatibility Audit

**Status:** Integrated for the primary learning flows; deployment-dependent features and remaining gaps are listed below. No credential file was read or changed, and no real learner data or AI request was used during validation.

## Project Structure

- `frontend/` is the canonical React/Vite application. Its entry point is `frontend/index.html` -> `frontend/src/main.tsx` -> `frontend/src/App.tsx`.
- `backend/` is the canonical FastAPI application, served from `app.main:app` on port 8000.
- Root npm scripts forward to `frontend/`; frontend dependencies are managed by npm with `frontend/package-lock.json`.
- `frontend/.env.example` documents `VITE_API_BASE_URL`; the default is `http://localhost:8000/api`.

## Feature-to-API Matrix

| Frontend feature | Data / behavior | Backend compatibility | Status |
|---|---|---|---|
| Login and registration | Email, password, remember-me preference | `/api/auth/register`, `/api/auth/login`; PBKDF2 password hashes and persisted opaque bearer sessions | Implemented |
| Existing accounts | Legacy SHA-256 password hashes | Successful login upgrades a legacy hash to PBKDF2 | Implemented |
| Profile and preferences | Name, username, email, bio, theme, editor size, Socratic mode, notification preference, 2FA preference | Authenticated `/api/auth/me` GET/PATCH and `/api/auth/password` | Implemented as stored profile settings; 2FA and notification delivery are not provider integrations |
| OAuth buttons | Google and GitHub | Firebase ID-token verification exists at `/api/auth/sync`; no browser OAuth/Firebase SDK flow is configured | Not connected; UI reports that sign-in is unavailable |
| Authored curriculum | Bundled topic descriptions and starter examples | Kept as frontend curriculum content; per-user completion overlays come from persisted learning summaries | Partial; no server endpoint for the authored catalog |
| Generated challenge | Learner prompt, AI description/plan/starter code | `/api/topics/generate` uses the existing Gemini and Think Python retrieval services and persists the generated topic under its owner | Implemented; requires valid Gemini configuration and available textbook collection |
| Socratic chat | Chat history, first-topic planning, starter code | Authenticated `/api/chat` invokes the existing LangGraph planner/tutor and returns persisted frontend-shaped messages | Implemented; requires Gemini and Chroma runtime configuration |
| Textbook retrieval | Context used for AI plan, tutor, code analysis, and generated topics | Existing Chroma collection is used through `search_textbook` | Implemented for AI workflows; the visible Theory drawer remains static content |
| Python sandbox | Python execution, stdout/stderr, timeout | Pyodide runs in a browser Web Worker; `/api/run-code` receives bounded results for AI analysis and persistence, not execution | Implemented; browser execution was tested in dev and production preview |
| Learning sessions | Chat, code snapshot, active session | Authenticated session CRUD persists to Firestore; ownership is enforced; delete archives rather than removes records | Implemented |
| Learning history | Sessions and learned-topic summaries | `/api/sessions` and `/api/sessions/learned-topics` derive results from persisted sessions | Partial; granular lesson completion/progress updates are not represented by the current UI contracts |
| Checkpoint quiz | The visible single-question checkpoint | `/api/quiz/checkpoint` returns the question without the answer key; `/api/quiz/checkpoint/submit` grades and persists user-scoped attempts | Implemented for the visible checkpoint |
| Topic pre-test | Five topic-grounded AI-generated questions by default (configurable with `PRETEST_QUESTION_COUNT`), shown one at a time; each answer is graded before advancing and no answer key is exposed in advance | `/api/assessments/pretest` generates/reuses the assessment and `/api/assessments/pretest/{session_id}/answer` grades sequentially, persists strengths/gaps, and opens personalized theory after completion | Implemented |
| Badges | Achievement labels and progress | `/api/badges` derives state from persisted attempts and learner records; new accounts start locked | Partial; badge criteria are basic and should not be treated as certification |
| Temporary UI state | Active session ID, filters, drawer/split-pane state, current quiz selection | Remains browser-local or in component state | Intentionally local |

## Security and Data Handling

### Mandatory pre-test workflow

Topic selection proposes a topic. The authenticated confirmation endpoint records the workspace confirmation timestamp before the assessment endpoints permit generation or grading. The workflow endpoint derives its state from the confirmation, workspace assessment, and teaching progress. Existing completed results qualify their topic for continued learning. The lesson generator and structured tutor check the result server-side. Code execution can still return browser output while AI analysis is locked.

Assessment drafts survive a refresh within the same browser tab. Submitted results and teaching progress are workspace scoped. New assessment creation uses a Firestore create precondition. Updates use the document update timestamp in Cloud Firestore. To verify locally, open an unassessed topic, send a greeting, confirm the topic, complete the Pre-Test, then choose **เริ่มหรือเรียนต่อกับ AI**. Open a second chat in the same topic and a chat in another topic to compare their workflow states.

### Liang textbook retrieval and tutoring

The existing Chroma collection `langchain` contains 1,583 chunks and 384-dimensional embeddings. SQLite metadata identifies the source as *Introduction to Programming Using Python* by Y. Daniel Liang and includes page and page label fields. The repository did not contain a discoverable ingestion script, so the original chunking parameters and edition were not verified. The previous retrieval formatter injected page labels into generation prompts and mislabeled the source as Think Python.

The workspace lesson generator maps objectives to individual concept queries and stores the lesson and internal evidence in the same workspace. It checks section coverage and evidence references, and labels gaps where the model reports insufficient coverage. The Tutor uses one saved section and recent history from the active chat. Its section position is persisted per chat, with answer gaps and uncertainty supplied separately. Use **สรุปทฤษฎี → สร้างบทเรียนจากตำรา** to create the lesson, then send a chat message to start guided tutoring.

### Topic workspace rollout

```text
User → course ID → LearningTopicWorkspace
                       ├── Learning sessions → independent chat messages
                       ├── Files, notes and saved lessons
                       └── Topic pre-test → answers and result
```

Workspace IDs are derived from the authenticated user ID, course ID and stable topic ID. Unclassified legacy chats keep their own session ID as a topic key. Existing sessions remain in `learning_sessions`; workspace resource access creates missing workspace metadata lazily. The pre-test lookup uses a workspace-keyed record for new quizzes and reuses a matching historical record when available, preferring completed records and then the newest creation timestamp. It does not delete or merge historical records. No bulk migration was run. Legacy per-chat draft code and progress are still stored on sessions.

To verify locally, open Variables and Loops and save a different `main.py` in each under the workspace resource panel. Add a note in Loops, create a second Loops chat from history, and check the new chat starts empty while the file and note remain accessible. Complete a Loops pre-test, reopen it from another Loops chat, and check the score persists. Archive a chat and reopen the topic to check its resources. Repeat after refreshing and signing in again.

- Authenticated routes use server-stored opaque tokens and resolve the user from the token; caller-supplied `user_id` is not used as authorization.
- Login no longer auto-registers unknown users or returns fabricated tokens.
- Session access is owner-scoped. Session deletion is a reversible archive flag, not a document deletion.
- Learner code is not executed in the API process. Pyodide runs in a terminable Web Worker; the API analyzes the submitted source and browser-reported result.
- Registration, topic prompts, chat messages, code, and output are length-bounded. AI topic responses are validated and invalid responses produce errors rather than placeholder successes.
- Firestore mock mode deliberately returns `503` for auth/persistence APIs; it does not pretend data is durable.

## Validation

- `npm run lint`: passed.
- `npm run build`: passed. Vite reports Node built-ins externalized from Pyodide's package loader; the production preview worker nevertheless loaded the self-hosted runtime assets and returned `2` for `print(1 + 1)`.
- Frontend utility tests (`npx --no-install tsx --test src/utils/*.test.ts`): 17 passed.
- Backend contract tests: 12 passed, covering gated development login, authentication, legacy hash upgrade, session ownership/archive, chat persistence, code-analysis-only behavior, user-scoped topics/badges, checkpoint grading, and pre-test grading/personalization.
- Opt-in live Gemini smoke test: passed for both chat and five-question pre-test generation using in-memory Firestore.
- FastAPI OpenAPI generation: 17 API paths confirmed.
- `npm --prefix frontend audit --audit-level=low`: zero vulnerabilities after aligning esbuild with the patched Vite-compatible range.
- Live Firestore and Gemini end-to-end calls were not run. Validation used an in-memory test adapter and test-only placeholder environment values; no service credentials were inspected or sent.

## Remaining Work / Runtime Requirements

- Configure Firebase Admin credentials and `GOOGLE_API_KEY` through the existing backend deployment configuration before using real accounts, persistence, or Gemini features. Start the frontend with `npm run dev`; start the API from `backend/` with `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`.
- Google/GitHub OAuth buttons need provider configuration and a frontend Firebase sign-in flow. Firebase token sync is available but is not wired to those buttons.
- Password reset, actual two-factor authentication, and notification delivery are not implemented by the existing UI/backend; the current settings only persist preferences.
- The unused legacy diagnostic-pretest seed data can be removed in a separate cleanup after confirming no downstream consumer relies on it. Dynamic Theory drawer content, precise lesson-progress accounting, and richer badge criteria would require new product contracts rather than compatibility fixes for the current UI.
- Detailed per-stage AI progress and token streaming remain unavailable because the backend currently exposes a request/response chat endpoint rather than an event stream. The frontend therefore shows the truthful generic `Generating response` state without simulated milestones.
- Browser-reported code output is useful for tutoring but is not authoritative grading evidence. Do not use it as a tamper-proof certification or assessment result.
