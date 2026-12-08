import test from 'node:test';
import assert from 'node:assert/strict';
import { extractTopicTitle } from './extractTopicTitle.ts';

test('extractTopicTitle keeps only the requested Thai topic', () => {
  assert.equal(extractTopicTitle('อยากเรียนเรื่องตัวแปรค่ะ'), 'ตัวแปร');
  assert.equal(extractTopicTitle('ช่วยสอนเรื่อง for loop หน่อยครับ'), 'for loop');
});

test('extractTopicTitle removes presentation markdown and Python label', () => {
  assert.equal(extractTopicTitle('**อยากเรียน Python เรื่องตัวแปรค่ะ**'), 'ตัวแปร');
});

test('extractTopicTitle preserves an already concise topic', () => {
  assert.equal(extractTopicTitle('List Comprehension'), 'List Comprehension');
});
