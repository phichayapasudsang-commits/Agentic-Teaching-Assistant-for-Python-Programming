import {
  Badge,
  ChatMessage,
  LearningSession,
  LearnedTopicSummary,
  Topic,
  TopicCategory,
  TopicLevel,
  UserProfile,
} from '../types/index.ts';
import { INITIAL_TOPICS } from './data.ts';
import { filterTopics } from '../utils/filterTopics.ts';
import { ExecutionResult, runPython } from '../utils/pythonRunner.ts';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(/\/$/, '');
const TOKEN_KEY = 'pytutor_access_token';
const SESSION_TOKEN_KEY = 'pytutor_session_access_token';
const ACTIVE_SESSION_KEY = 'pytutor_active_session_id';
const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
const AI_REQUEST_TIMEOUT_MS = 90_000;

type AuthResponse = { access_token: string; profile: UserProfile };
type ChatResponse = { messages: ChatMessage[]; reply: string; starting_code: string };
type CodeResponse = { terminal_output: string; ai_feedback: string };
export type WorkspaceResource = { id: string; title: string; content: string };
export type WorkspaceResourceKind = 'files' | 'notes' | 'lessons';
export type CheckpointQuestion = {
  id: string;
  title: string;
  prompt: string;
  codeSnippet: string;
  options: { key: 'A' | 'B' | 'C' | 'D'; text: string }[];
  points: number;
};
type QuizAnswer = { is_correct: boolean; feedback: string; points_awarded: number; attempts: number };
export type Pretest = {
  id: string;
  session_id: string;
  topic: string;
  questions: { id: string; prompt: string; options: { key: string; text: string }[]; learning_objective: string; difficulty: 'beginner' | 'intermediate' | 'advanced' }[];
  completed?: boolean;
  answers?: Record<string, string>;
  result?: PretestResult;
  theory_summary?: string;
};
export type PretestAnswerFeedback = {
  question_id: string; is_correct: boolean; correct_option: string; explanation: string;
  completed: boolean; result?: PretestResult; theory_summary?: string;
};
export type PretestResult = {
  score: number; total: number; percentage: number; strengths: string[]; knowledge_gaps: string[];
  counts?: Record<'correct' | 'incorrect' | 'unsure' | 'unanswered', number>;
  uncertain_concepts?: string[];
  recommended_start?: string[];
  by_bloom_level?: Record<string, Record<'correct' | 'incorrect' | 'unsure' | 'unanswered', number>>;
  theory_summary?: string;
  details: { question_id: string; selected_option: string | null; correct_option: string; is_correct: boolean; explanation: string }[];
};
export type LearningWorkflow = {
  status: 'TOPIC_PROPOSED' | 'PRETEST_AVAILABLE' | 'PRETEST_IN_PROGRESS' | 'RESULTS_ANALYZED' | 'LEARNING_ACTIVE';
  confirmed_topic_id: string | null;
  result: PretestResult | null;
};
type ApiErrorBody = { detail?: string };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

function getToken(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(SESSION_TOKEN_KEY);
}

function setToken(token: string, rememberMe = true): void {
  clearToken();
  if (rememberMe) localStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  const abortFromCaller = () => controller.abort();
  init.signal?.addEventListener('abort', abortFromCaller, { once: true });

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !init.signal?.aborted) {
      throw new ApiError(`API request timed out after ${timeoutMs / 1000} seconds`, 0);
    }
    if (error instanceof ApiError) throw error;
    throw new ApiError(`Cannot reach API at ${API_BASE_URL}`, 0);
  } finally {
    window.clearTimeout(timeoutId);
    init.signal?.removeEventListener('abort', abortFromCaller);
  }

  if (!response.ok) {
    let message = `API request failed (${response.status})`;
    try {
      const body = await response.json() as ApiErrorBody;
      if (body.detail) message = body.detail;
    } catch {
      // Keep the status-based message for non-JSON errors.
    }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function toTopicPayload(topic?: Topic | { id: string; title: string; categoryLabel: string; userPrompt?: string }) {
  return {
    topicId: topic?.id ?? 'custom',
    title: topic?.title ?? 'New learning session',
    categoryLabel: topic?.categoryLabel ?? 'Python',
  };
}

export const api = {
  auth: {
    hasStoredSession(): boolean {
      return Boolean(getToken());
    },
    async getCurrentUser(): Promise<UserProfile | null> {
      if (!getToken()) return null;
      try {
        return await request<UserProfile>('/auth/me');
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearToken();
          return null;
        }
        throw error;
      }
    },
    async isLoggedIn(): Promise<boolean> {
      return Boolean(getToken());
    },
    async login(email: string, password: string, rememberMe = true): Promise<UserProfile> {
      const result = await request<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(result.access_token, rememberMe);
      return result.profile;
    },
    async register(fullName: string, email: string, password: string, rememberMe = true): Promise<UserProfile> {
      const result = await request<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      setToken(result.access_token, rememberMe);
      return result.profile;
    },
    async syncFirebaseToken(idToken: string): Promise<UserProfile> {
      const result = await request<AuthResponse>('/auth/sync', {
        method: 'POST',
        body: JSON.stringify({ id_token: idToken }),
      });
      setToken(result.access_token);
      return result.profile;
    },
    async logout(): Promise<void> {
      try {
        if (getToken()) await request<void>('/auth/logout', { method: 'POST' });
      } finally {
        clearToken();
      }
    },
    async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
      return request<UserProfile>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    },
    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
      await request<void>('/auth/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    },
  },

  topics: {
    async list(filters?: { query?: string; category?: TopicCategory; level?: TopicLevel | 'all' }): Promise<Topic[]> {
      const [generated, learnedTopics] = await Promise.all([
        request<Topic[]>('/topics/custom'),
        request<LearnedTopicSummary[]>('/sessions/learned-topics'),
      ]);
      const progressByTopic = new Map(learnedTopics.map((topic) => [topic.topicId, topic]));
      const authored = INITIAL_TOPICS.map((topic) => {
        const progress = progressByTopic.get(topic.id);
        if (progress) {
          return {
            ...topic,
            status: progress.status,
            completedLessons: progress.completedLessons,
            lessonsCount: progress.totalLessons || topic.lessonsCount,
          };
        }
        return topic.status === 'locked'
          ? { ...topic, completedLessons: 0 }
          : { ...topic, status: 'ready' as const, completedLessons: 0 };
      });
      const all = [...generated, ...authored];
      return filters ? filterTopics(all, filters) : all;
    },
    async getById(id: string): Promise<Topic | undefined> {
      const authored = INITIAL_TOPICS.find((topic) => topic.id === id);
      if (authored) return authored;
      const generated = await request<Topic[]>('/topics/custom');
      return generated.find((topic) => topic.id === id);
    },
    async generateAiTopic(promptText: string): Promise<Topic> {
      return request<Topic>('/topics/generate', {
        method: 'POST',
        body: JSON.stringify({ prompt: promptText }),
      }, AI_REQUEST_TIMEOUT_MS);
    },
  },

  learning: {
    async getChatMessages(): Promise<ChatMessage[]> {
      return [];
    },
    async sendChatMessage(
      text: string,
      sessionId: string,
      options: { topic?: string; isFirstTopic?: boolean } = {},
    ): Promise<ChatResponse> {
      return request<ChatResponse>('/chat', {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          message: text,
          topic: options.topic ?? '',
          is_first_topic: options.isFirstTopic ?? false,
        }),
      }, AI_REQUEST_TIMEOUT_MS);
    },
  },

  code: {
    async execute(code: string, sessionId: string, topicName = 'Python Practice'): Promise<ExecutionResult> {
      const result = await runPython(code);
      const analysis = await request<CodeResponse>('/run-code', {
        method: 'POST',
        body: JSON.stringify({
          session_id: sessionId,
          code,
          topic_name: topicName,
          execution_result: {
            stdout: result.stdout,
            stderr: result.stderr ?? '',
            exit_code: result.exitCode,
          },
        }),
      }, AI_REQUEST_TIMEOUT_MS);
      return { ...result, aiFeedback: analysis.ai_feedback };
    },
  },

  quiz: {
    async getCheckpointQuestion(): Promise<CheckpointQuestion> {
      return request<CheckpointQuestion>('/quiz/checkpoint');
    },
    async submitCheckpointAnswer(questionId: string, selectedOption: string): Promise<QuizAnswer> {
      return request<QuizAnswer>('/quiz/checkpoint/submit', {
        method: 'POST',
        body: JSON.stringify({ question_id: questionId, selected_option: selectedOption }),
      });
    },
  },

  pretest: {
    async generate(sessionId: string, topic: string, regenerate = false): Promise<Pretest> {
      return request<Pretest>('/assessments/pretest', {
        method: 'POST', body: JSON.stringify({ session_id: sessionId, topic, regenerate }),
      }, AI_REQUEST_TIMEOUT_MS);
    },
    async submit(sessionId: string, answers: Record<string, string>): Promise<PretestResult> {
      return request<PretestResult>(`/assessments/pretest/${encodeURIComponent(sessionId)}/submit`, {
        method: 'POST', body: JSON.stringify({ answers }),
      });
    },
    async answer(sessionId: string, questionId: string, selectedOption: string): Promise<PretestAnswerFeedback> {
      return request<PretestAnswerFeedback>(`/assessments/pretest/${encodeURIComponent(sessionId)}/answer`, {
        method: 'POST', body: JSON.stringify({ question_id: questionId, selected_option: selectedOption }),
      });
    },
  },

  badges: {
    async list(): Promise<Badge[]> {
      return request<Badge[]>('/badges');
    },
  },

  sessions: {
    async workflow(sessionId: string): Promise<LearningWorkflow> {
      return request(`/sessions/${encodeURIComponent(sessionId)}/learning-workflow`);
    },
    async confirmTopic(sessionId: string): Promise<LearningWorkflow> {
      return request(`/sessions/${encodeURIComponent(sessionId)}/confirm-topic`, { method: 'POST' });
    },
    async generateLesson(workspaceId: string): Promise<WorkspaceResource> {
      return request(`/workspaces/${encodeURIComponent(workspaceId)}/generate-lesson`, { method: 'POST' }, AI_REQUEST_TIMEOUT_MS);
    },
    async listResources(workspaceId: string, kind: WorkspaceResourceKind): Promise<WorkspaceResource[]> {
      return request(`/workspaces/${encodeURIComponent(workspaceId)}/resources/${kind}`);
    },
    async saveResource(workspaceId: string, kind: WorkspaceResourceKind, resource: WorkspaceResource): Promise<WorkspaceResource> {
      return request(`/workspaces/${encodeURIComponent(workspaceId)}/resources/${kind}/${encodeURIComponent(resource.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ title: resource.title, content: resource.content }),
      });
    },
    async createWorkspaceChat(workspaceId: string): Promise<LearningSession> {
      return request<LearningSession>(`/workspaces/${encodeURIComponent(workspaceId)}/chats`, { method: 'POST' });
    },
    async list(): Promise<LearningSession[]> {
      return request<LearningSession[]>('/sessions');
    },
    async getById(id: string): Promise<LearningSession | undefined> {
      try {
        return await request<LearningSession>(`/sessions/${encodeURIComponent(id)}`);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return undefined;
        throw error;
      }
    },
    async getActiveSessionId(): Promise<string> {
      return localStorage.getItem(ACTIVE_SESSION_KEY) ?? '';
    },
    async setActiveSessionId(id: string): Promise<void> {
      localStorage.setItem(ACTIVE_SESSION_KEY, id);
    },
    async saveSession(session: LearningSession): Promise<LearningSession[]> {
      await request<LearningSession>(`/sessions/${encodeURIComponent(session.id)}`, {
        method: 'PUT',
        body: JSON.stringify(session),
      });
      return this.list();
    },
    async createSession(topic?: Topic | { id: string; title: string; categoryLabel: string; userPrompt?: string }): Promise<LearningSession> {
      return request<LearningSession>('/sessions', {
        method: 'POST',
        body: JSON.stringify(toTopicPayload(topic)),
      });
    },
    async deleteSession(id: string): Promise<LearningSession[]> {
      await request<void>(`/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      return this.list();
    },
    async listLearnedTopics(): Promise<LearnedTopicSummary[]> {
      return request<LearnedTopicSummary[]>('/sessions/learned-topics');
    },
  },
};
