from typing import Literal, Optional, List
from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=120)
    message: str = Field(min_length=1, max_length=10000)
    user_id: Optional[str] = None
    is_first_topic: bool = False
    topic: str = ""
    history: List["ChatHistoryItem"] = []

class ChatHistoryItem(BaseModel):
    role: str
    text: str

class CodeRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=120)
    code: str = Field(max_length=20000)
    user_id: Optional[str] = None
    topic_name: Optional[str] = ""
    time_spent_mins: Optional[float] = 0.0
    execution_result: "ExecutionResultPayload"

class ExecutionResultPayload(BaseModel):
    stdout: str = Field(default="", max_length=5000)
    stderr: str = Field(default="", max_length=5000)
    exit_code: int

class ChatResponse(BaseModel):
    reply: str
    plan: List[str] = []
    starting_code: str = ""
    daily_tokens_used: int = 0
    max_daily_tokens: int = 70000
    messages: List["SessionMessage"] = []

class CodeResponse(BaseModel):
    terminal_output: str
    ai_feedback: str
    daily_tokens_used: int = 0
    max_daily_tokens: int = 70000

class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=128)
    full_name: str = Field(min_length=1, max_length=120)
    username: Optional[str] = Field(default=None, min_length=2, max_length=32)

class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

class UserProfileResponse(BaseModel):
    id: str
    fullName: str
    username: str
    email: str
    isEmailVerified: bool = False
    bio: str = ""
    streakDays: int = 0
    levelTitle: str = "Learner"
    solvedKatas: int = 0
    replHours: float = 0
    currentTrackProgress: int = 0
    twoFactorEnabled: bool = False
    themePreference: str = "light"
    editorFontSize: int = 11
    socraticModeEnabled: bool = True
    emailNotificationsEnabled: bool = False

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    profile: UserProfileResponse

class ProfileUpdateRequest(BaseModel):
    fullName: Optional[str] = None
    username: Optional[str] = None
    email: Optional[str] = None
    bio: Optional[str] = None
    themePreference: Optional[str] = None
    editorFontSize: Optional[int] = None
    socraticModeEnabled: Optional[bool] = None
    emailNotificationsEnabled: Optional[bool] = None
    twoFactorEnabled: Optional[bool] = None

class PasswordChangeRequest(BaseModel):
    currentPassword: str = Field(min_length=1, max_length=128)
    newPassword: str = Field(min_length=12, max_length=128)

class FirebaseSyncRequest(BaseModel):
    id_token: str

class TopicResponse(BaseModel):
    id: str
    title: str
    description: str
    category: str
    categoryLabel: str
    level: str
    lessonsCount: int
    completedLessons: int = 0
    status: str = "ready"
    codeSnippet: str = ""

class GenerateTopicRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=500)

class CheckpointOption(BaseModel):
    key: str
    text: str

class CheckpointQuestionResponse(BaseModel):
    id: str
    title: str
    prompt: str
    codeSnippet: str
    options: List[CheckpointOption]
    points: int

class SubmitQuizAnswerRequest(BaseModel):
    question_id: str
    selected_option: str

class QuizAnswerResponse(BaseModel):
    is_correct: bool
    feedback: str
    points_awarded: int
    attempts: int

class GeneratePretestRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=120)
    topic: str = Field(min_length=1, max_length=200)
    regenerate: bool = False

PretestOption = Literal["A", "B", "C", "D", "E", "unsure"]


class SubmitPretestRequest(BaseModel):
    answers: dict[str, PretestOption]

class AnswerPretestRequest(BaseModel):
    question_id: str = Field(min_length=1, max_length=40)
    selected_option: PretestOption

class ChatActionCard(BaseModel):
    type: str
    title: str
    subtitle: str
    icon: str
    actionLabel: str

class SessionMessage(BaseModel):
    id: str
    sender: str
    senderName: str
    text: Optional[str] = ""
    timestamp: str
    codeSnippet: Optional[str] = None
    actionCards: List[ChatActionCard] = []
    quickPrompts: List[str] = []

class LearningSessionPayload(BaseModel):
    id: str
    topicId: str
    courseId: str = "python"
    workspaceId: str = ""
    moduleLabel: str
    title: str
    thaiTitle: Optional[str] = None
    preview: str = ""
    timestamp: str
    dateGroup: str = "today"
    status: str = "in_progress"
    progressPercent: int = 0
    tags: List[str] = []
    messages: List[SessionMessage] = []
    codeSnippet: Optional[str] = ""

class CreateSessionRequest(BaseModel):
    courseId: str = Field(default="python", min_length=1, max_length=120)
    topicId: str = "custom"
    title: str = "New learning session"
    categoryLabel: str = "Python"

class LearnedTopicResponse(BaseModel):
    topicId: str
    title: str
    thaiTitle: str = ""
    category: str = "Python"
    status: str = "in_progress"
    progress: int = 0
    completedLessons: int = 0
    totalLessons: int = 0
    keyConcepts: List[str] = []
    lastStudied: Optional[str] = None
    summaryNote: str = ""
