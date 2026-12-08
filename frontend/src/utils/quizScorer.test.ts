import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuizScore } from './quizScorer.ts';
import { QuizQuestion } from '../types/index.ts';

const sampleQuestions: QuizQuestion[] = [
  {
    id: 1,
    title: 'Q1',
    subtitle: '',
    category: 'Core',
    points: 10,
    options: [{ key: 'A', text: 'Opt A' }, { key: 'B', text: 'Opt B' }],
    correctOption: 'B',
    explanation: '',
    selectedOption: 'B',
  },
  {
    id: 2,
    title: 'Q2',
    subtitle: '',
    category: 'Core',
    points: 10,
    options: [{ key: 'A', text: 'Opt A' }, { key: 'B', text: 'Opt B' }],
    correctOption: 'A',
    explanation: '',
    selectedOption: 'A',
  },
  {
    id: 3,
    title: 'Q3',
    subtitle: '',
    category: 'Comprehensions',
    points: 10,
    options: [{ key: 'A', text: 'Opt A' }, { key: 'B', text: 'Opt B' }],
    correctOption: 'B',
    explanation: '',
    selectedOption: 'A', // Incorrect
  },
];

test('calculateQuizScore computes correct percentages and points', () => {
  const result = calculateQuizScore(sampleQuestions);
  assert.equal(result.totalQuestions, 3);
  assert.equal(result.submittedCount, 3);
  assert.equal(result.correctCount, 2);
  assert.equal(result.percentage, 67);
  assert.equal(result.earnedPoints, 20);
  assert.equal(result.totalPoints, 30);
  assert.equal(result.hasBypassedBasics, false);
});

test('calculateQuizScore detects >=80% pass threshold for test-out placement', () => {
  const highScoringQuestions: QuizQuestion[] = [
    { ...sampleQuestions[0], selectedOption: 'B' },
    { ...sampleQuestions[1], selectedOption: 'A' },
    { ...sampleQuestions[2], selectedOption: 'B' }, // All 3 correct = 100%
  ];
  const result = calculateQuizScore(highScoringQuestions);
  assert.equal(result.percentage, 100);
  assert.equal(result.hasBypassedBasics, true);
  assert.match(result.recommendedTrack, /Intermediate/);
});
