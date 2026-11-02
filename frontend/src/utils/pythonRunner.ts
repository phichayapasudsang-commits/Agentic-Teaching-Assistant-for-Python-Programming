export interface ExecutionResult {
  stdout: string;
  stderr: string;
  isSuccess: boolean;
  matchesExpected?: boolean;
}

export function runPythonCode(code: string, expectedOutput?: string): ExecutionResult {
  const lines = code.split('\n');
  const output: string[] = [];

  // Check for common real Python syntax traps
  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Check return outside function
    if (/^return\b/.test(trimmed)) {
      return {
        stdout: '',
        stderr: `Traceback (most recent call last):\n  File "main.py", line ${i + 1}\n    ${trimmed}\nSyntaxError: 'return' outside function`,
        isSuccess: false,
        matchesExpected: false,
      };
    }
  }

  // Pre-populate environment
  const scope: Record<string, any> = {
    my_list: ['madd', 'ann', 'mot'],
    items: ['apple', 'banana', 'cherry'],
    fruits: ['apple', 'banana'],
    numbers: [1, 2, 3, 4, 5],
  };

  try {
    // Process script lines with a Python-like AST interpreter
    executeLines(lines, scope, output);

    const stdoutText = output.join('\n');
    const cleanStdOut = stdoutText.trim();
    const cleanExpected = expectedOutput ? expectedOutput.trim() : '';
    const matchesExpected = cleanExpected.length > 0 && cleanStdOut === cleanExpected;

    return {
      stdout: stdoutText || '(Program exited with returncode 0 and no output)',
      stderr: '',
      isSuccess: true,
      matchesExpected,
    };
  } catch (err: any) {
    return {
      stdout: output.join('\n'),
      stderr: `Traceback (most recent call last):\n  File "main.py", line 1, in <module>\n${err.message || 'Error executing Python code'}`,
      isSuccess: false,
      matchesExpected: false,
    };
  }
}

function executeLines(
  lines: string[],
  scope: Record<string, any>,
  output: string[],
  startIdx = 0,
  baseIndent = 0
): number {
  let idx = startIdx;

  while (idx < lines.length) {
    const line = lines[idx];
    if (!line.trim() || line.trim().startsWith('#')) {
      idx++;
      continue;
    }

    const indent = line.search(/\S|$/);
    if (indent < baseIndent) {
      // Returned from block
      return idx;
    }

    const trimmed = line.trim();

    // Check for loop: for <var> in <iterable>:
    const forMatch = trimmed.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+):$/);
    if (forMatch) {
      const varName = forMatch[1];
      const iterExpr = forMatch[2];
      const iterable = evaluatePythonExpr(iterExpr, scope);

      if (!Array.isArray(iterable) && typeof iterable !== 'string') {
        throw new Error(`TypeError: '${typeof iterable}' object is not iterable`);
      }

      // Collect block lines
      const blockLines: string[] = [];
      let blockIdx = idx + 1;
      let blockIndent = -1;

      while (blockIdx < lines.length) {
        const nextLine = lines[blockIdx];
        if (!nextLine.trim() || nextLine.trim().startsWith('#')) {
          blockLines.push(nextLine);
          blockIdx++;
          continue;
        }

        const nextIndent = nextLine.search(/\S|$/);
        if (blockIndent === -1) {
          if (nextIndent <= indent) {
            throw new Error(`IndentationError: expected an indented block after 'for' statement on line ${idx + 1}`);
          }
          blockIndent = nextIndent;
        }

        if (nextIndent < blockIndent) {
          break;
        }

        blockLines.push(nextLine);
        blockIdx++;
      }

      // Execute iteration
      const iterItems = Array.isArray(iterable) ? iterable : Array.from(iterable);
      for (const item of iterItems) {
        scope[varName] = item;
        executeLines(blockLines, scope, output, 0, blockIndent);
      }

      idx = blockIdx;
      continue;
    }

    // Check print statement: print(...)
    const printMatch = trimmed.match(/^print\((.*)\)$/);
    if (printMatch) {
      const argStr = printMatch[1].trim();
      if (!argStr) {
        output.push('');
      } else {
        const val = evaluatePythonExpr(argStr, scope);
        output.push(String(val));
      }
      idx++;
      continue;
    }

    // Assignment: var = expr
    const assignMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const varName = assignMatch[1];
      const expr = assignMatch[2];
      scope[varName] = evaluatePythonExpr(expr, scope);
      idx++;
      continue;
    }

    // Standalone expression
    evaluatePythonExpr(trimmed, scope);
    idx++;
  }

  return idx;
}

function evaluatePythonExpr(expr: string, scope: Record<string, any>): any {
  expr = expr.trim();

  // Strings
  if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
    return expr.slice(1, -1);
  }

  // Numbers
  if (/^-?\d+$/.test(expr)) {
    return parseInt(expr, 10);
  }
  if (/^-?\d+\.\d+$/.test(expr)) {
    return parseFloat(expr);
  }

  // Booleans / None
  if (expr === 'True') return true;
  if (expr === 'False') return false;
  if (expr === 'None') return null;

  // Simple list literal: [1, 2, "a"]
  if (expr.startsWith('[') && expr.endsWith(']') && !expr.includes(' for ')) {
    const inner = expr.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map(item => evaluatePythonExpr(item.trim(), scope));
  }

  // List comprehension: [x * 2 for x in numbers if x % 2 == 0]
  const compMatch = expr.match(/^\[(.+?)\s+for\s+([a-zA-Z_]\w*)\s+in\s+(.+?)(?:\s+if\s+(.+))?\]$/);
  if (compMatch) {
    const transformExpr = compMatch[1].trim();
    const iterVar = compMatch[2].trim();
    const sourceExpr = compMatch[3].trim();
    const ifCond = compMatch[4] ? compMatch[4].trim() : null;

    const sourceList = evaluatePythonExpr(sourceExpr, scope);
    if (!Array.isArray(sourceList)) {
      throw new Error(`TypeError: '${typeof sourceList}' object is not iterable in list comprehension`);
    }

    const result: any[] = [];
    for (const val of sourceList) {
      const subScope = { ...scope, [iterVar]: val };
      if (ifCond) {
        const passes = evaluatePythonExpr(ifCond, subScope);
        if (!passes) continue;
      }
      result.push(evaluatePythonExpr(transformExpr, subScope));
    }
    return result;
  }

  // range(...)
  const rangeMatch = expr.match(/^range\((.+)\)$/);
  if (rangeMatch) {
    const args = rangeMatch[1].split(',').map(a => evaluatePythonExpr(a.trim(), scope));
    let start = 0;
    let stop = 0;
    let step = 1;
    if (args.length === 1) {
      stop = args[0];
    } else if (args.length === 2) {
      start = args[0];
      stop = args[1];
    } else if (args.length >= 3) {
      start = args[0];
      stop = args[1];
      step = args[2];
    }
    const res: number[] = [];
    if (step > 0) {
      for (let i = start; i < stop; i += step) res.push(i);
    } else if (step < 0) {
      for (let i = start; i > stop; i += step) res.push(i);
    }
    return res;
  }

  // len(...)
  const lenMatch = expr.match(/^len\((.+)\)$/);
  if (lenMatch) {
    const target = evaluatePythonExpr(lenMatch[1], scope);
    return target?.length ?? 0;
  }

  // Variable lookup
  if (Object.prototype.hasOwnProperty.call(scope, expr)) {
    return scope[expr];
  }

  // Binary operations (e.g. string concatenation or math or modulo)
  // Check +
  if (expr.includes('+')) {
    const parts = splitTopLevel(expr, '+');
    if (parts.length > 1) {
      const left = evaluatePythonExpr(parts[0], scope);
      const right = evaluatePythonExpr(parts.slice(1).join('+'), scope);
      if (typeof left === 'string' || typeof right === 'string') {
        return String(left) + String(right);
      }
      return Number(left) + Number(right);
    }
  }

  // Check % (modulo)
  if (expr.includes('%')) {
    const parts = splitTopLevel(expr, '%');
    if (parts.length === 2) {
      const left = evaluatePythonExpr(parts[0], scope);
      const right = evaluatePythonExpr(parts[1], scope);
      return Number(left) % Number(right);
    }
  }

  // Check == (equality)
  if (expr.includes('==')) {
    const parts = splitTopLevel(expr, '==');
    if (parts.length === 2) {
      const left = evaluatePythonExpr(parts[0], scope);
      const right = evaluatePythonExpr(parts[1], scope);
      return left === right;
    }
  }

  // Check * (multiplication)
  if (expr.includes('*')) {
    const parts = splitTopLevel(expr, '*');
    if (parts.length === 2) {
      const left = evaluatePythonExpr(parts[0], scope);
      const right = evaluatePythonExpr(parts[1], scope);
      return Number(left) * Number(right);
    }
  }

  // Check >
  if (expr.includes('>')) {
    const parts = splitTopLevel(expr, '>');
    if (parts.length === 2) {
      const left = evaluatePythonExpr(parts[0], scope);
      const right = evaluatePythonExpr(parts[1], scope);
      return Number(left) > Number(right);
    }
  }

  throw new Error(`NameError: name '${expr}' is not defined`);
}

function splitTopLevel(str: string, delimiter: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inQuote = '';
  let start = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (inQuote) {
      if (char === inQuote && str[i - 1] !== '\\') inQuote = '';
    } else if (char === '"' || char === "'") {
      inQuote = char;
    } else if (char === '(' || char === '[' || char === '{') {
      depth++;
    } else if (char === ')' || char === ']' || char === '}') {
      depth--;
    } else if (depth === 0 && str.startsWith(delimiter, i)) {
      parts.push(str.substring(start, i).trim());
      start = i + delimiter.length;
      i += delimiter.length - 1;
    }
  }

  parts.push(str.substring(start).trim());
  return parts.filter(p => p.length > 0);
}
