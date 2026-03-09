/**
 * InlineCodeText.tsx
 *
 * Two small utility components for rendering plain strings that may contain
 * inline code segments marked with backticks (e.g. "Use `hashmap` for O(1) lookup").
 * These are NOT rich-text editors — they parse a raw string and render it as JSX,
 * similar to a very small subset of Markdown.
 *
 * InlineCodeText   — Renders a single line of text, turning `backtick-wrapped`
 *                    segments into styled <code> elements.
 *
 * MultilineCodeText — Renders multi-line text by splitting on '\n', rendering each
 *                     line through InlineCodeText, and inserting <br> tags between
 *                     lines to preserve vertical structure.
 *
 * These components are used wherever the app displays static or stored plain-text
 * strings that might include code references, such as problem descriptions or
 * data imported from an older schema before the TipTap editor was introduced.
 *
 * Used in: ProblemCard (MultilineCodeText for legacy content display).
 */

import React from 'react';

/**
 * Shared prop interface for both components.
 *
 * @prop text      - The raw string to render (may contain `backtick` segments).
 * @prop className - Optional Tailwind classes for the outer container element.
 */
interface InlineCodeTextProps {
  text: string;
  className?: string;
}

/**
 * InlineCodeText
 *
 * Parses a single-line string and renders backtick-wrapped substrings as styled
 * <code> elements. Non-code segments are rendered as plain text fragments.
 *
 * Parsing strategy:
 *   text.split(/(`[^`]+`)/) splits the string into an array where:
 *     - Even-indexed elements are plain text segments.
 *     - Odd-indexed elements are the backtick-wrapped matches (including the backticks).
 *   Each element is then examined: if it starts and ends with a backtick and has
 *   length > 2, the backticks are stripped and the inner text is wrapped in a <code>.
 *
 * Example: "Use `hashmap` for O(1)"
 *   → parts: ["Use ", "`hashmap`", " for O(1)"]
 *   → rendered: "Use " + <code>hashmap</code> + " for O(1)"
 *
 * Returns null when text is empty/falsy to avoid rendering an empty <span>.
 */
export const InlineCodeText = ({ text, className }: InlineCodeTextProps) => {
  if (!text) return null;

  // Regex captures backtick-delimited segments as separate array elements.
  // The capturing group ensures the matched segments are included in the output array
  // (without it, String.prototype.split discards the matched separators).
  const parts = text.split(/(`[^`]+`)/g);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        // Identify a code segment: starts with `, ends with `, and has content inside
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          // Strip the surrounding backticks to get the raw code text
          const code = part.slice(1, -1);
          return (
            // Style: translucent primary-colour background with monospace font —
            // consistent with the code styling used in TipTap's rendered HTML
            <code
              key={index}
              className="bg-primary/20 text-primary px-1.5 py-0.5 rounded text-[0.9em] font-mono"
            >
              {code}
            </code>
          );
        }
        // Plain text segment — use React.Fragment to avoid adding extra DOM nodes
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
};

/**
 * MultilineCodeText
 *
 * Extends InlineCodeText to handle text with literal newline characters.
 * Each line is rendered through InlineCodeText (so backtick code spans still work),
 * and adjacent lines are separated by <br> elements.
 *
 * The final line does NOT get a trailing <br> (guarded by `lineIndex < lines.length - 1`)
 * to avoid adding extra whitespace at the bottom of the rendered block.
 *
 * Returns null when text is empty/falsy.
 */
export const MultilineCodeText = ({ text, className }: InlineCodeTextProps) => {
  if (!text) return null;

  // Split on literal newline characters — does not handle \r\n (Windows line endings)
  // but that edge case is unlikely given the content is user-typed in a browser.
  const lines = text.split('\n');

  return (
    <div className={className}>
      {lines.map((line, lineIndex) => (
        // React.Fragment with key avoids adding wrapper elements between the
        // InlineCodeText span and the <br>, keeping the output DOM minimal
        <React.Fragment key={lineIndex}>
          <InlineCodeText text={line} />
          {/* Insert a line break after every line except the last one */}
          {lineIndex < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </div>
  );
};
