import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTopics } from './filterTopics.ts';
import { Topic } from '../types/index.ts';

const mockTopics: Topic[] = [
  {
    id: 'core-vars',
    title: 'Variables & Data Types',
    description: 'Types, mutability, and casting basics.',
    category: 'core',
    categoryLabel: 'Core Syntax',
    level: 'beginner',
    lessonsCount: 6,
    completedLessons: 6,
    status: 'completed',
    codeSnippet: 'user_id: int = 1042',
  },
  {
    id: 'core-loops',
    title: 'Loops & Iterations',
    description: 'for/while loops, enumerate, zip utilities.',
    category: 'core',
    categoryLabel: 'Core Syntax',
    level: 'beginner',
    lessonsCount: 10,
    completedLessons: 7,
    status: 'in_progress',
    codeSnippet: 'for i, val in enumerate(items): yield (i, val)',
  },
  {
    id: 'data-list-comp',
    title: 'List Comprehensions & Lambdas',
    description: 'Functional syntax, map/filter, expressions.',
    category: 'data',
    categoryLabel: 'Data Structures',
    level: 'intermediate',
    lessonsCount: 7,
    completedLessons: 0,
    status: 'ready',
    codeSnippet: 'squares = [x**2 for x in nums if x > 0]',
  },
  {
    id: 'oop-classes',
    title: 'Object-Oriented Python (OOP)',
    description: 'Classes, inheritance, and dunder methods.',
    category: 'oop',
    categoryLabel: 'OOP',
    level: 'intermediate',
    lessonsCount: 12,
    completedLessons: 0,
    status: 'ready',
    codeSnippet: 'class Model(Base): @property def weight(self): pass',
  },
  {
    id: 'algo-decorators',
    title: 'Decorators & Generators',
    description: 'Higher-order functions and memory streams.',
    category: 'algorithms',
    categoryLabel: 'Advanced',
    level: 'advanced',
    lessonsCount: 8,
    completedLessons: 0,
    status: 'locked',
    codeSnippet: '@functools.wraps(fn)\ndef wrapper(*a, **k): return fn(*a)',
  },
];

test('filterTopics returns all topics when no filters applied', () => {
  const result = filterTopics(mockTopics, { query: '', category: 'all', level: 'all' });
  assert.equal(result.length, 5);
});

test('filterTopics filters by difficulty level', () => {
  const beginners = filterTopics(mockTopics, { level: 'beginner' });
  assert.equal(beginners.length, 2);
  assert.equal(beginners[0].id, 'core-vars');
  assert.equal(beginners[1].id, 'core-loops');

  const advanced = filterTopics(mockTopics, { level: 'advanced' });
  assert.equal(advanced.length, 1);
  assert.equal(advanced[0].id, 'algo-decorators');
});

test('filterTopics filters by category', () => {
  const dataCat = filterTopics(mockTopics, { category: 'data' });
  assert.equal(dataCat.length, 1);
  assert.equal(dataCat[0].title, 'List Comprehensions & Lambdas');
});

test('filterTopics searches keywords across title, description, and code snippet', () => {
  const bySnippet = filterTopics(mockTopics, { query: 'enumerate' });
  assert.equal(bySnippet.length, 1);
  assert.equal(bySnippet[0].id, 'core-loops');

  const byTitle = filterTopics(mockTopics, { query: 'Object-Oriented' });
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].id, 'oop-classes');
});
