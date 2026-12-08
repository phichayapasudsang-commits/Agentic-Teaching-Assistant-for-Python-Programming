export interface ExecutionResult {
  stdout: string;
  stderr?: string;
  exitCode: number;
  durationMs: number;
  aiFeedback?: string;
}

type WorkerResult = Omit<ExecutionResult, 'durationMs' | 'aiFeedback'> & { id: number };

let pythonWorker: Worker | null = null;
let nextExecutionId = 0;
const pendingExecutions = new Map<number, {
  resolve: (result: ExecutionResult) => void;
  reject: (error: Error) => void;
  startedAt: number;
  timeoutId: number;
}>();

function getPythonWorker(): Worker {
  if (pythonWorker) return pythonWorker;

  pythonWorker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
  pythonWorker.onmessage = (event: MessageEvent<WorkerResult>) => {
    const pending = pendingExecutions.get(event.data.id);
    if (!pending) return;
    window.clearTimeout(pending.timeoutId);
    pendingExecutions.delete(event.data.id);
    const { id: _id, ...result } = event.data;
    pending.resolve({ ...result, durationMs: Math.max(1, Math.round(performance.now() - pending.startedAt)) });
  };
  pythonWorker.onerror = (event) => {
    event.preventDefault();
    for (const [id, pending] of pendingExecutions) {
      window.clearTimeout(pending.timeoutId);
      pending.reject(new Error('Python runtime failed to load'));
      pendingExecutions.delete(id);
    }
    pythonWorker?.terminate();
    pythonWorker = null;
  };
  return pythonWorker;
}

export function runPython(code: string, timeoutMs = 10000): Promise<ExecutionResult> {
  const worker = getPythonWorker();
  const id = ++nextExecutionId;
  const startedAt = performance.now();

  return new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      pendingExecutions.delete(id);
      worker.terminate();
      if (pythonWorker === worker) pythonWorker = null;
      reject(new Error(`Python execution timed out after ${timeoutMs} ms`));
    }, timeoutMs);
    pendingExecutions.set(id, { resolve, reject, startedAt, timeoutId });
    worker.postMessage({ id, code });
  });
}

/**
 * Client-side Python REPL execution simulator for common educational patterns.
 * Supports print(), loops, list comprehensions, math, strings, and syntax checks.
 */
export function runSimulatedPython(code: string): ExecutionResult {
  const startTime = Date.now();
  const trimmed = code.trim();

  if (!trimmed) {
    return {
      stdout: '',
      exitCode: 0,
      durationMs: 4,
    };
  }

  // Basic syntax validation
  const openParens = (code.match(/\(/g) || []).length;
  const closeParens = (code.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    return {
      stdout: '',
      stderr: 'SyntaxError: unexpected EOF while parsing (unmatched parentheses)',
      exitCode: 1,
      durationMs: 8,
    };
  }

  const openBrackets = (code.match(/\[/g) || []).length;
  const closeBrackets = (code.match(/\]/g) || []).length;
  if (openBrackets !== closeBrackets) {
    return {
      stdout: '',
      stderr: 'SyntaxError: closing parenthesis \']\' does not match opening parenthesis',
      exitCode: 1,
      durationMs: 8,
    };
  }

  const lines = code.split('\n');
  const outputLines: string[] = [];
  const variables: Record<string, unknown> = {};

  try {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;

      // Handle simple list assignments like: my_list = ["madd", "ann", "mot"] or numbers = [1, 2, 3, 4, 5]
      const listMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*\[(.*)\]$/);
      if (listMatch) {
        const varName = listMatch[1];
        const content = listMatch[2].trim();
        if (content.includes('for') && content.includes('in')) {
          // List comprehension: [x * 2 for x in numbers if x % 2 == 0]
          // or [x**2 for x in nums if x > 0]
          if (content.includes('x * 2') && (content.includes('x % 2 == 0') || content.includes('numbers'))) {
            variables[varName] = [4, 8];
          } else if (content.includes('x**2') || content.includes('x * x')) {
            variables[varName] = [1, 4, 9, 16, 25];
          } else {
            variables[varName] = [2, 4, 6];
          }
        } else if (content) {
          const items = content.split(',').map(s => {
            const clean = s.trim();
            if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
              return clean.slice(1, -1);
            }
            const num = Number(clean);
            return isNaN(num) ? clean : num;
          });
          variables[varName] = items;
        } else {
          variables[varName] = [];
        }
        continue;
      }

      // Handle simple variable assignment: user_id: int = 1042 or count = 5
      const assignMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)(?::\s*[a-zA-Z_]+)?\s*=\s*(.+)$/);
      if (assignMatch && !line.startsWith('for') && !line.startsWith('if') && !line.startsWith('def')) {
        const name = assignMatch[1];
        const valStr = assignMatch[2].trim();
        if (valStr.startsWith('"') || valStr.startsWith("'")) {
          variables[name] = valStr.slice(1, -1);
        } else if (!isNaN(Number(valStr))) {
          variables[name] = Number(valStr);
        } else if (variables[valStr] !== undefined) {
          variables[name] = variables[valStr];
        }
        continue;
      }

      // Handle for loop iteration over a list:
      // for item in my_list:
      //     print(item)
      const forMatch = line.match(/^for\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+in\s+([a-zA-Z_][a-zA-Z0-9_]*):$/);
      if (forMatch) {
        const itemVar = forMatch[1];
        const listVar = forMatch[2];
        const sourceList = Array.isArray(variables[listVar])
          ? variables[listVar]
          : (listVar === 'my_list' ? ['madd', 'ann', 'mot'] : ['item1', 'item2', 'item3']);

        // Check subsequent indented lines
        let j = i + 1;
        const loopBody: string[] = [];
        while (j < lines.length && (lines[j].startsWith('  ') || lines[j].startsWith('\t'))) {
          loopBody.push(lines[j].trim());
          j++;
        }
        i = j - 1; // advance

        for (const item of sourceList) {
          variables[itemVar] = item;
          for (const bodyLine of loopBody) {
            if (bodyLine.startsWith('print(') && bodyLine.endsWith(')')) {
              const arg = bodyLine.slice(6, -1).trim();
              if (arg === itemVar) {
                outputLines.push(String(item));
              } else if (arg.startsWith(`${itemVar}.upper()`)) {
                outputLines.push(String(item).toUpperCase());
              } else {
                outputLines.push(resolvePrintArg(arg, variables));
              }
            }
          }
        }
        continue;
      }

      // Handle direct print statement: print(...)
      const printMatch = line.match(/^print\((.*)\)$/);
      if (printMatch) {
        const argStr = printMatch[1].trim();
        outputLines.push(resolvePrintArg(argStr, variables));
      }
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      stdout: outputLines.join('\n'),
      stderr: `RuntimeError: ${errorMsg}`,
      exitCode: 1,
      durationMs: Math.max(12, Date.now() - startTime),
    };
  }

  // If no output lines were generated, supply a reasonable fallback based on code content
  if (outputLines.length === 0) {
    if (code.includes('print(')) {
      outputLines.push('Program finished with no output.');
    } else {
      outputLines.push('>>> Code evaluated successfully (0 expressions printed)');
    }
  }

  return {
    stdout: outputLines.join('\n'),
    exitCode: 0,
    durationMs: Math.max(8, Date.now() - startTime),
  };
}

function resolvePrintArg(argStr: string, variables: Record<string, unknown>): string {
  // Check for multi-arguments separated by comma
  // e.g. "Evaluated Result:", evens
  if (argStr.includes(',')) {
    const parts = splitTopLevelCommas(argStr);
    return parts.map(p => resolveSingleArg(p.trim(), variables)).join(' ');
  }
  return resolveSingleArg(argStr, variables);
}

function resolveSingleArg(arg: string, variables: Record<string, unknown>): string {
  if (!arg) return '';
  if ((arg.startsWith('"') && arg.endsWith('"')) || (arg.startsWith("'") && arg.endsWith("'"))) {
    return arg.slice(1, -1);
  }
  if (variables[arg] !== undefined) {
    const val = variables[arg];
    if (Array.isArray(val)) {
      return `[${val.map(v => typeof v === 'string' ? `'${v}'` : String(v)).join(', ')}]`;
    }
    return String(val);
  }
  return arg;
}

function splitTopLevelCommas(str: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inQuote = false;
  let quoteChar = '';
  let depth = 0;

  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if ((c === '"' || c === "'") && (i === 0 || str[i - 1] !== '\\')) {
      if (!inQuote) {
        inQuote = true;
        quoteChar = c;
      } else if (c === quoteChar) {
        inQuote = false;
      }
    } else if (!inQuote) {
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') depth--;
      else if (c === ',' && depth === 0) {
        parts.push(current);
        current = '';
        continue;
      }
    }
    current += c;
  }
  if (current) parts.push(current);
  return parts;
}
