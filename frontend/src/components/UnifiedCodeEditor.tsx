import React, { useRef, useId } from 'react';
import { tokenizePythonLine, getTokenStyle } from '../utils/codeHighlighter.tsx';

interface UnifiedCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  fontSize?: number;
  showLineNumbers?: boolean;
  isDark?: boolean;
  className?: string;
  placeholder?: string;
}

/**
 * Unified Code Editor with real-time Python syntax highlighting while editing.
 * Combines an editable input layer with synchronized syntax-colored token rendering,
 * eliminating the need to toggle between edit and view modes.
 */
export const UnifiedCodeEditor: React.FC<UnifiedCodeEditorProps> = ({
  value,
  onChange,
  fontSize = 11,
  showLineNumbers = true,
  isDark,
  className = '',
  placeholder = 'Write your Python code here...',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const editorId = useId();

  // Line height proportionally calculated to match font size (11px -> 17px)
  const lineHeight = Math.max(16, Math.round(fontSize * 1.55));
  const lines = value.split('\n');

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const val = target.value;
      const updated = val.substring(0, start) + '    ' + val.substring(end);
      onChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  return (
    <div
      className={`relative w-full h-full flex flex-row overflow-hidden font-mono select-none ${
        isDark === true
          ? 'bg-neutral-900 text-neutral-100'
          : 'bg-white dark:bg-[#0d0e12] text-neutral-900 dark:text-neutral-100'
      } ${className}`}
      style={{ minHeight: '120px' }}
    >
      {/* Optional Line Numbers Column */}
      {showLineNumbers && (
        <div
          ref={lineNumbersRef}
          aria-hidden="true"
          className={`select-none py-2 pl-2 pr-1.5 text-right font-mono overflow-hidden shrink-0 border-r ${
            isDark === true
              ? 'bg-neutral-900/90 border-neutral-800 text-neutral-600'
              : 'bg-neutral-50/70 dark:bg-[#121316] border-neutral-200/80 dark:border-[#27272a] text-neutral-400 dark:text-neutral-500'
          }`}
          style={{
            fontSize: `${fontSize}px`,
            width: lines.length > 99 ? '36px' : '30px',
          }}
        >
          {lines.map((_, idx) => (
            <div
              key={idx}
              style={{ height: `${lineHeight}px`, lineHeight: `${lineHeight}px`, fontSize: `${fontSize}px` }}
              className="text-[11px]"
            >
              {idx + 1}
            </div>
          ))}
        </div>
      )}

      {/* Editor Surface: Highlighted Pre underneath Transparent Textarea */}
      <div className="relative flex-1 h-full overflow-hidden">
        {/* Background Syntax Highlight Layer */}
        <pre
          ref={preRef}
          aria-hidden="true"
          className="absolute inset-0 m-0 py-2 px-3 overflow-hidden font-mono whitespace-pre pointer-events-none select-none box-border"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: `${lineHeight}px`,
            fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            tabSize: 4,
          }}
        >
          <code>
            {lines.map((line, lIdx) => {
              const tokens = tokenizePythonLine(line);
              return (
                <div
                  key={lIdx}
                  style={{ height: `${lineHeight}px`, lineHeight: `${lineHeight}px` }}
                  className="whitespace-pre overflow-visible"
                >
                  {tokens.length > 0 ? (
                    tokens.map((tok, tIdx) => (
                      <span key={tIdx} className={getTokenStyle(tok.type, isDark)}>
                        {tok.value}
                      </span>
                    ))
                  ) : (
                    '\u00A0'
                  )}
                </div>
              );
            })}
          </code>
        </pre>

        {/* Foreground Interactive Textarea */}
        <textarea
          ref={textareaRef}
          id={editorId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          spellCheck="false"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className={`absolute inset-0 w-full h-full m-0 py-2 px-3 font-mono whitespace-pre overflow-auto bg-transparent border-0 outline-none resize-none box-border text-transparent selection:bg-blue-500/25 ${
            isDark === true
              ? 'caret-white selection:text-transparent'
              : 'caret-neutral-900 dark:caret-white selection:text-transparent'
          }`}
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: `${lineHeight}px`,
            fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            tabSize: 4,
          }}
        />
      </div>
    </div>
  );
};
