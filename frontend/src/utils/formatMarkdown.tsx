import React from 'react';

/**
 * Lightweight inline markdown renderer for bold text, code, and bullet lists
 */
export function formatMarkdown(text?: string): React.ReactNode {
  if (!text) return null;

  // Split lines
  const lines = text.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, lIdx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lIdx} className="h-2" />;

        // Check for bullet list item
        const isBullet = trimmed.startsWith('• ') || trimmed.startsWith('- ');
        const content = isBullet ? trimmed.slice(2) : line;

        // Parse bold **text** and inline `code`
        const parts = parseInlineMarkdown(content);

        return isBullet ? (
          <div key={lIdx} className="flex items-start gap-1.5 pl-1">
            <span className="text-neutral-400 select-none">•</span>
            <span>{parts}</span>
          </div>
        ) : (
          <p key={lIdx} className="leading-relaxed">
            {parts}
          </p>
        );
      })}
    </div>
  );
}

function parseInlineMarkdown(text: string): React.ReactNode[] {
  // Regex to match **bold** or `code`
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  const tokens = text.split(regex);

  return tokens.map((tok, idx) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-neutral-900 dark:text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={idx}
          className="font-mono text-xs bg-neutral-100 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 px-1 py-0.5 rounded border border-neutral-200/60 dark:border-neutral-600 font-semibold"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return tok;
  });
}
