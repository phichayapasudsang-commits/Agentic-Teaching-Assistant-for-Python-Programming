export type ScreenType = 'home' | 'catalog' | 'workspace' | 'profile' | 'pretest' | 'login';

export interface TopicModule {
  id: string;
  category: 'core' | 'data' | 'algorithms' | 'oop' | 'io' | 'async';
  categoryLabel: string;
  title: string;
  description: string;
  codeSnippet: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  levelLabel: string;
  totalLessons: number;
  completedLessons: number;
  status: 'completed' | 'in_progress' | 'ready' | 'locked';
  progressPercent: number;
  badge?: string;
  tierLock?: string;
}

export interface PretestQuestion {
  id: number;
  title: string;
  topic: string;
  points: number;
  question: string;
  description: string;
  code: string;
  filename: string;
  languageVersion: string;
  options: {
    key: string;
    label: string;
    isCorrect?: boolean;
  }[];
  correctOptionKey: string;
  explanation: string;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  code?: string;
  timestamp: string;
}

export interface UserProfile {
  name: string;
  handle: string;
  email: string;
  bio: string;
  level: string;
  streakDays: number;
  solvedKatas: number;
  replHours: number;
  enrolledTrack: string;
  trackProgress: number;
  twoFactorEnabled: boolean;
  editorFontSize: number;
  socraticMode: boolean;
  theme: 'auto' | 'light' | 'dark';
  emailNotifications: boolean;
}
