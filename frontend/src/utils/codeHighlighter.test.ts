import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizePythonLine } from './codeHighlighter.tsx';

test('tokenizePythonLine identifies comments', () => {
  const tokens = tokenizePythonLine('# Type Hinting');
  assert.equal(tokens.length, 1);
  assert.equal(tokens[0].type, 'comment');
  assert.equal(tokens[0].value, '# Type Hinting');
});

test('tokenizePythonLine classifies keywords, variables, builtins, and numbers', () => {
  const tokens = tokenizePythonLine('for i, val in enumerate(items):');
  const types = tokens.map(t => t.type);
  assert.ok(types.includes('keyword')); // 'for', 'in'
  assert.ok(types.includes('variable')); // 'i', 'val', 'items'
  assert.ok(types.includes('builtin')); // 'enumerate'
});

test('tokenizePythonLine separates function calls from variables', () => {
  const tokens = tokenizePythonLine('def solve(args): return print(args)');
  const funcToken = tokens.find(t => t.value === 'solve');
  assert.equal(funcToken?.type, 'function');
  const printToken = tokens.find(t => t.value === 'print');
  assert.equal(printToken?.type, 'builtin');
});

test('tokenizePythonLine identifies strings and numbers with precision', () => {
  const tokens = tokenizePythonLine('user_id: int = 1042 + "alex"');
  const numToken = tokens.find(t => t.value === '1042');
  assert.equal(numToken?.type, 'number');
  const strToken = tokens.find(t => t.value === '"alex"');
  assert.equal(strToken?.type, 'string');
});
