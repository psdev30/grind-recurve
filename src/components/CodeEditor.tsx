/**
 * CodeEditor.tsx
 *
 * A syntax-highlighted code editor based on CodeMirror 6 (via @uiw/react-codemirror).
 * Used in ProblemCard's "My Code" tab so the user can store and view their reference
 * solution with a full IDE-like editing experience.
 *
 * Features:
 *   - Python syntax highlighting (the primary language for NeetCode problems).
 *   - VS Code-style themes (vscodeLight / vscodeDark) that auto-switch when the
 *     app's theme changes, without requiring a page reload.
 *   - Line numbers, code folding, active-line highlighting, and auto-indentation.
 *   - Tab size of 4 to match Python convention.
 *   - Line wrapping so long lines don't overflow the card container.
 *   - Optional read-only mode (for future use, e.g. displaying saved code without
 *     allowing edits).
 *
 * Theme synchronisation:
 *   The app applies a "light" or "dark" (or "midnight") class to <html>. CodeMirror
 *   uses its own internal theming system, so we need to manually keep them in sync.
 *   A MutationObserver watches the <html> element's class attribute and updates the
 *   `colorScheme` state whenever it changes. This triggers a re-render with the
 *   correct CodeMirror theme without any flash or delay.
 */

import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { vscodeDark, vscodeLight } from '@uiw/codemirror-theme-vscode';
import { EditorView } from '@codemirror/view';
import { useEffect, useState } from 'react';

/**
 * Props for CodeEditor.
 *
 * @prop value       - The current code string (controlled by parent state).
 * @prop onChange    - Called with the full updated code string on every edit.
 * @prop placeholder - Ghost text shown when the editor is empty. Injected via
 *                     a CodeMirror theme extension that targets `.cm-content:empty::before`.
 * @prop className   - Tailwind classes for the outer wrapper (e.g. min-h-[300px]).
 *                     Note: CodeMirror renders directly — className is accepted in
 *                     the interface for future use but is not currently forwarded to
 *                     the CodeMirror component (it manages its own DOM sizing).
 * @prop readOnly    - When true, the editor is non-interactive. Useful for displaying
 *                     saved code snapshots.
 */
interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

/**
 * getTheme
 *
 * Reads the current colour scheme by inspecting the class list on <html>.
 * The ThemeToggle component sets either a "light" or no-light class; the absence
 * of "light" is treated as dark (covering both the "dark" and "midnight" themes,
 * which both have dark backgrounds and suit the vscodeDark theme).
 *
 * Returns 'light' or 'dark' — the two values CodeMirror theme selection depends on.
 */
const getTheme = () => {
  const cls = document.documentElement.classList;
  return cls.contains('light') ? 'light' : 'dark';
};

/**
 * CodeEditor
 *
 * Wraps @uiw/react-codemirror with automatic theme synchronisation and a
 * consistent set of editor features suitable for algorithm practice.
 */
export const CodeEditor = ({ value, onChange, placeholder, readOnly }: CodeEditorProps) => {
  /**
   * colorScheme drives which CodeMirror theme is active.
   * Initialised eagerly with getTheme() so the editor never flashes with the
   * wrong theme on first render (as opposed to initialising to a default and
   * correcting in a useEffect).
   */
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(getTheme);

  /**
   * MutationObserver effect — watches for class changes on <html>.
   *
   * When the user switches themes via ThemeToggle, the hook sets a class on
   * document.documentElement. The observer fires, re-reads the theme, and updates
   * colorScheme, which causes CodeMirror to re-render with the correct VS Code theme.
   *
   * { attributeFilter: ['class'] } restricts the observer to class attribute
   * mutations only — this avoids unnecessary callbacks for other attribute changes
   * (e.g. lang, data-* attributes).
   *
   * The observer is disconnected in the cleanup function to prevent memory leaks.
   */
  useEffect(() => {
    const observer = new MutationObserver(() => setColorScheme(getTheme()));
    observer.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={[
        // Python syntax highlighting — covers keywords, strings, comments, operators
        python(),
        // Wrap long lines rather than showing a horizontal scrollbar inside the card
        EditorView.lineWrapping,
        // Inject placeholder text via a CSS ::before pseudo-element on the empty content div.
        // This avoids the overhead of a separate placeholder extension and works well
        // for a single static placeholder string.
        ...(placeholder
          ? [EditorView.theme({ '.cm-content:empty::before': { content: `"${placeholder}"`, color: 'var(--muted-foreground)', pointerEvents: 'none' } })]
          : []),
      ]}
      // Switch between VS Code light and dark themes based on the app's current theme.
      // vscodeDark is also used for the "midnight" theme since both have dark backgrounds.
      theme={colorScheme === 'light' ? vscodeLight : vscodeDark}
      readOnly={readOnly}
      basicSetup={{
        lineNumbers: true,          // Show line numbers in the gutter
        foldGutter: true,           // Allow code folding on blocks (classes, functions)
        highlightActiveLine: true,  // Highlight the line where the caret sits
        autocompletion: true,       // Basic keyword/identifier autocompletion
        indentOnInput: true,        // Auto-indent on newline (respects Python indentation)
        tabSize: 4,                 // PEP 8 standard — 4 spaces per indent level
      }}
      // Inline style applied to the CodeMirror root element.
      // borderRadius and overflow:hidden clip the editor within the card's rounded corners.
      style={{ fontSize: '13px', borderRadius: '0.5rem', overflow: 'hidden' }}
    />
  );
};
