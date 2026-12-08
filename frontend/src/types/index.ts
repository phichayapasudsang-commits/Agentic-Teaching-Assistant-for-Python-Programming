/**
 * PyTutor Agent Data Models & Types
 * Cleanly defined for seamless future backend integration.
 */

export type AppView = 'home' | 'topics' | 'learning' | 'account' | 'login';

export type TopicLevel = 'beginner' | 'intermediate' | 'advanced';
export type TopicCategory = 'all' | 'core' | 'data' | 'algorithms' | 'oop' | 'io' | 'async';

export interface Topic {
  id: string;
  title: string;
  description: string;
  category: 'core' | 'data' | 'algorithms' | 'oop' | 'io' | 'async';
  categoryLabel: string;
  level: TopicLevel;
  lessonsCount: number;
  completedLessons: number;
  status: 'completed' | 'in_progress' | 'ready' | 'locked';
  codeSnippet: string;
  codeAnnotation?: string;
  prerequisites?: string;
}

export interface QuizQuestion {
  id: number;
  title: string;
  subtitle: string;
  category: string;
  points: number;
  codeSnippet?: string;
  codeFilename?: string;
  options: {
    key: 'A' | 'B' | 'C' | 'D';
    text: string;
    explanation?: string;
  }[];
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  selectedOption?: 'A' | 'B' | 'C' | 'D';
  isSubmitted?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user' | 'system';
  senderName: string;
  avatarText?: string;
  text?: string;
  timestamp: string;
  codeSnippet?: string;
  actionCards?: {
    type: 'theory' | 'sandbox' | 'editor' | 'quiz' | 'overview';
    title: string;
    subtitle: string;
    icon: string;
    actionLabel: string;
  }[];
  quickPrompts?: string[];
}

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  bio: string;
  streakDays: number;
  levelTitle: string;
  solvedKatas: number;
  replHours: number;
  currentTrackProgress: number; // e.g. 67%
  twoFactorEnabled: boolean;
  themePreference: 'auto' | 'light' | 'dark';
  editorFontSize: number;
  socraticModeEnabled: boolean;
  emailNotificationsEnabled: boolean;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: string;
  unlocked: boolean;
  progressText?: string;
}

export interface LearningSession {
  id: string;
  workspaceId?: string;
  courseId?: string;
  topicId: string;
  moduleLabel: string;
  title: string;
  thaiTitle?: string;
  preview: string;
  timestamp: string;
  dateGroup: 'today' | 'yesterday' | 'this_week' | 'older';
  status: 'completed' | 'in_progress' | 'ready';
  progressPercent: number;
  tags: string[];
  messages: ChatMessage[];
  codeSnippet?: string;
}

export interface LearnedTopicSummary {
  topicId: string;
  title: string;
  thaiTitle: string;
  category: string;
  status: 'completed' | 'in_progress' | 'ready' | 'locked';
  progress: number;
  completedLessons: number;
  totalLessons: number;
  keyConcepts: string[];
  lastStudied?: string;
  summaryNote: string;
}

