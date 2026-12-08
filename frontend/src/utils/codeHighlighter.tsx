import React from 'react';

export type TokenType =
  | 'comment'
  | 'string'
  | 'keyword'
  | 'builtin'
  | 'function'
  | 'decorator'
  | 'number'
  | 'operator'
  | 'variable'
  | 'punctuation'
  | 'text';

export interface CodeToken {
  type: TokenType;
  value: string;
}

const KEYWORDS = new Set([
  'def', 'class', 'return', 'yield', 'for', 'while', 'in', 'if', 'elif', 'else',
  'match', 'case', 'try', 'except', 'finally', 'as', 'raise', 'import', 'from',
  'async', 'await', 'pass', 'break', 'continue', 'with', 'lambda', 'and', 'or', 'not', 'is', 'None', 'True', 'False'
]);

const BUILTINS = new Set([
  'print', 'range', 'len', 'enumerate', 'zip', 'sum', 'map', 'filter',
  'int', 'str', 'float', 'bool', 'list', 'dict', 'set', 'tuple', 'self',
  'super', 'type', 'open', 'min', 'max', 'abs', 'all', 'any', 'input'
]);

/**
 * Tokenize a line of Python code into syntax-colored segments.
 */
export function tokenizePythonLine(line: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;

  while (i < line.length) {
    // 1. Comments
    if (line[i] === '#') {
      tokens.push({ type: 'comment', value: line.slice(i) });
      break;
    }

    // 2. Strings (single or double quotes)
    if (line[i] === '"' || line[i] === "'") {
      const quote = line[i];
      let j = i + 1;
      let escaped = false;
      while (j < line.length) {
        if (!escaped && line[j] === quote) {
          j++;
          break;
        }
        if (line[j] === '\\') {
          escaped = !escaped;
        } else {
          escaped = false;
        }
        j++;
      }
      tokens.push({ type: 'string', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // 3. Decorator (@functools.wraps, @property)
    if (line[i] === '@') {
      const match = line.slice(i).match(/^@[a-zA-Z_][a-zA-Z0-9_.]*/);
      if (match) {
        tokens.push({ type: 'decorator', value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // 4. Numbers
    if (/\d/.test(line[i])) {
      const match = line.slice(i).match(/^\d+(?:\.\d+)?/);
      if (match) {
        tokens.push({ type: 'number', value: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // 5. Identifiers (keywords, built-ins, function calls, variables)
    if (/[a-zA-Z_]/.test(line[i])) {
      const match = line.slice(i).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
      if (match) {
        const word = match[0];
        const nextChar = line.slice(i + word.length).trim()[0];

        if (KEYWORDS.has(word)) {
          tokens.push({ type: 'keyword', value: word });
        } else if (BUILTINS.has(word)) {
          tokens.push({ type: 'builtin', value: word });
        } else if (nextChar === '(') {
          tokens.push({ type: 'function', value: word });
        } else {
          tokens.push({ type: 'variable', value: word });
        }
        i += word.length;
        continue;
      }
    }

    // 6. Operators
    const opMatch = line.slice(i).match(/^(==|!=|<=|>=|\+=|-=|\*=|\/=|->|\*\*|[+\-*/%<>=])/);
    if (opMatch) {
      tokens.push({ type: 'operator', value: opMatch[0] });
      i += opMatch[0].length;
      continue;
    }

    // 7. Punctuation / Delimiters
    if (/[()[\]{},;:]/.test(line[i])) {
      tokens.push({ type: 'punctuation', value: line[i] });
      i++;
      continue;
    }

    // 8. Whitespace & other text
    const wsMatch = line.slice(i).match(/^\s+/);
    if (wsMatch) {
      tokens.push({ type: 'text', value: wsMatch[0] });
      i += wsMatch[0].length;
    } else {
      tokens.push({ type: 'text', value: line[i] });
      i++;
    }
  }

  return tokens;
}

/**
 * Returns Tailwind class names for a given Python token type.
 */
export function getTokenStyle(type: TokenType, isForcedDark?: boolean): string {
  if (isForcedDark === true) {
    switch (type) {
      case 'comment': return 'text-neutral-500 italic';
      case 'string': return 'text-amber-400 font-medium';
      case 'keyword': return 'text-purple-400 font-bold';
      case 'builtin': return 'text-emerald-400 font-semibold';
      case 'function': return 'text-sky-400 font-semibold';
      case 'decorator': return 'text-yellow-300 font-medium';
      case 'number': return 'text-cyan-300 font-bold';
      case 'operator': return 'text-rose-400 font-semibold';
      case 'punctuation': return 'text-neutral-400';
      case 'variable': return 'text-neutral-200';
      default: return 'text-neutral-200';
    }
  }

  // Adaptive with dark mode variants
  switch (type) {
    case 'comment': return 'text-neutral-400 dark:text-neutral-500 italic font-normal';
    case 'string': return 'text-amber-600 dark:text-amber-400 font-medium';
    case 'keyword': return 'text-purple-600 dark:text-purple-400 font-bold';
    case 'builtin': return 'text-emerald-600 dark:text-emerald-400 font-semibold';
    case 'function': return 'text-blue-600 dark:text-sky-400 font-semibold';
    case 'decorator': return 'text-yellow-600 dark:text-yellow-300 font-medium';
    case 'number': return 'text-cyan-600 dark:text-cyan-300 font-bold';
    case 'operator': return 'text-rose-600 dark:text-rose-400 font-semibold';
    case 'punctuation': return 'text-neutral-600 dark:text-neutral-400 font-medium';
    case 'variable': return 'text-neutral-900 dark:text-neutral-200 font-medium';
    default: return 'text-neutral-900 dark:text-neutral-200';
  }
}

interface CodeHighlightProps {
  code: string;
  showLineNumbers?: boolean;
  filename?: string;
  isDark?: boolean;
  className?: string;
}

/**
 * Full syntax highlighted code viewer component with legend and line numbers.
 */
export const CodeHighlight: React.FC<CodeHighlightProps> = ({
  code,
  showLineNumbers = false,
  filename,
  isDark = false,
  className = '',
}) => {
  const lines = code.split('\n');

  return (
    <div
      className={`rounded-xl border font-mono text-xs overflow-hidden ${
        isDark
          ? 'bg-[#111827] border-neutral-800 text-neutral-100'
          : 'bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 text-neutral-900'
      } ${className}`}
    >
      {filename && (
        <div
          className={`px-3 py-2 border-b flex items-center justify-between text-[11px] ${
            isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-400' : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-500'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80 inline-block" />
            <span className="ml-2 font-mono font-medium">{filename}</span>
          </div>
          <span className="font-mono text-[10px] text-neutral-400">Python 3.12</span>
        </div>
      )}

      <pre className="p-3.5 leading-relaxed overflow-x-auto select-all m-0">
        <code>
          {lines.map((line, lIdx) => {
            const tokens = tokenizePythonLine(line);
            return (
              <div key={lIdx} className="table-row">
                {showLineNumbers && (
                  <span
                    className={`table-cell pr-4 select-none text-right font-mono text-[11px] w-6 ${
                      isDark ? 'text-neutral-600' : 'text-neutral-400'
                    }`}
                  >
                    {lIdx + 1}
                  </span>
                )}
                <span className="table-cell">
                  {tokens.length > 0 ? (
                    tokens.map((token, tIdx) => (
                      <span key={tIdx} className={getTokenStyle(token.type, isDark)}>
                        {token.value}
                      </span>
                    ))
                  ) : (
                    '\u00A0'
                  )}
                </span>
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
};
