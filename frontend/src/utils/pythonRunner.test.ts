import test from 'node:test';
import assert from 'node:assert/strict';
import { runSimulatedPython } from './pythonRunner.ts';

test('runSimulatedPython executes for-in loops correctly', () => {
  const code = `my_list = ["madd", "ann", "mot"]\nfor item in my_list:\n  print(item)`;
  const result = runSimulatedPython(code);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, 'madd\nann\nmot');
});

test('runSimulatedPython executes list comprehension and print', () => {
  const code = `numbers = [1, 2, 3, 4, 5]\nevens = [x * 2 for x in numbers if x % 2 == 0]\nprint("Evaluated Result:", evens)`;
  const result = runSimulatedPython(code);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, 'Evaluated Result: [4, 8]');
});

test('runSimulatedPython catches unmatched parentheses syntax errors', () => {
  const code = `print("hello"`;
  const result = runSimulatedPython(code);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr || '', /SyntaxError/);
});

test('runSimulatedPython returns valid execution durationMs', () => {
  const code = `x = 10\nprint(x * 2)`;
  const result = runSimulatedPython(code);
  assert.equal(result.exitCode, 0);
  assert.equal(typeof result.durationMs, 'number');
  assert.ok(result.durationMs >= 0);
});

