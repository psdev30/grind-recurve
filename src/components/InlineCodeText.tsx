import React from 'react';

interface InlineCodeTextProps {
  text: string;
  className?: string;
}

/**
 * Renders text with inline code support.
 * Text wrapped in backticks (`code`) will be rendered as inline code.
 */
export const InlineCodeText = ({ text, className }: InlineCodeTextProps) => {
  if (!text) return null;
  
  // Split by backtick-wrapped code segments
  const parts = text.split(/(`[^`]+`)/g);
  
  return (
    <span className={className}>
      {parts.map((part, index) => {
        // Check if this part is wrapped in backticks
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          const code = part.slice(1, -1);
          return (
            <code
              key={index}
              className="bg-primary/20 text-primary px-1.5 py-0.5 rounded text-[0.9em] font-mono"
            >
              {code}
            </code>
          );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
};

/**
 * Renders multiline text with inline code support.
 * Preserves line breaks and renders backtick-wrapped text as inline code.
 */
export const MultilineCodeText = ({ text, className }: InlineCodeTextProps) => {
  if (!text) return null;
  
  const lines = text.split('\n');
  
  return (
    <div className={className}>
      {lines.map((line, lineIndex) => (
        <React.Fragment key={lineIndex}>
          <InlineCodeText text={line} />
          {lineIndex < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </div>
  );
};
