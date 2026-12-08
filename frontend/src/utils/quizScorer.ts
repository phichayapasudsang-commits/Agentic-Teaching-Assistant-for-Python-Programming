import { QuizQuestion } from '../types/index.ts';

export interface ScoreSummary {
  totalQuestions: number;
  submittedCount: number;
  correctCount: number;
  percentage: number;
  totalPoints: number;
  earnedPoints: number;
  hasBypassedBasics: boolean;
  recommendedTrack: string;
}

/**
 * Calculates pretest diagnostic assessment score and placement recommendation.
 */
export function calculateQuizScore(questions: QuizQuestion[]): ScoreSummary {
  const totalQuestions = questions.length;
  let submittedCount = 0;
  let correctCount = 0;
  let totalPoints = 0;
  let earnedPoints = 0;

  for (const q of questions) {
    totalPoints += q.points;
    if (q.selectedOption) {
      submittedCount++;
      if (q.selectedOption === q.correctOption) {
        correctCount++;
        earnedPoints += q.points;
      }
    }
  }

  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  // Score >= 80% automatically bypasses foundational curriculum directly to intermediate/advanced projects
  const hasBypassedBasics = percentage >= 80 && submittedCount >= totalQuestions * 0.8;

  let recommendedTrack = 'Python Core Foundations (Step 1)';
  if (percentage >= 80) {
    recommendedTrack = 'Intermediate Algorithms & OOP Mastery (Step 3 & 4)';
  } else if (percentage >= 50) {
    recommendedTrack = 'Functions & Control Flow (Step 2)';
  }

  return {
    totalQuestions,
    submittedCount,
    correctCount,
    percentage,
    totalPoints,
    earnedPoints,
    hasBypassedBasics,
    recommendedTrack,
  };
}
