/**
 * NotesEditor.tsx
 *
 * Provides two exports used throughout the app for rich-text note content:
 *
 *   NotesEditor  — A full TipTap editor with a minimal toolbar. Used in ProblemCard's
 *                  "Scratch Notes" and "Notes for this attempt" fields. Produces and
 *                  consumes HTML strings so that formatting (bold, lists, code blocks,
 *                  headings, dividers) is preserved when stored in Supabase and when
 *                  re-displayed in the review history.
 *
 *   NotesDisplay — A read-only renderer for the HTML strings stored in notesHistory.
 *                  Uses dangerouslySetInnerHTML because the content is authored by the
 *                  user themselves in the same session (no XSS risk from third-party
 *                  sources). Includes a plain-text fallback for older entries that were
 *                  stored as raw strings before the TipTap editor was introduced.
 *
 * TipTap is a headless rich-text editor built on ProseMirror. The StarterKit extension
 * bundle provides the most common formatting nodes (paragraph, bold, italic, headings,
 * lists, code, code blocks, horizontal rules). Two additional extensions are added:
 *   - Placeholder: shows ghost text when the editor is empty.
 *   - Typography: auto-converts ASCII punctuation to typographic equivalents (e.g. "--" → "—").
 */

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Typography from '@tiptap/extension-typography';
import { Bold, Italic, List, ListOrdered, Code, Heading2, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Props for NotesEditor.
 *
 * @prop value       - The current HTML string value (controlled by parent state).
 * @prop onChange    - Called with the new HTML string on every editor change.
 * @prop placeholder - Ghost text displayed inside the empty editor.
 * @prop className   - Optional extra classes for the outer container.
 * @prop readOnly    - When true, the editor is rendered without the toolbar and
 *                    is not editable. Useful if NotesEditor is ever used purely
 *                    for display (currently the app uses NotesDisplay instead).
 */
interface NotesEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

/**
 * ToolbarButton
 *
 * A small reusable button used exclusively inside the NotesEditor toolbar.
 * Key design decision: it uses `onMouseDown` with `e.preventDefault()` instead
 * of `onClick`. This is intentional — if we used `onClick`, the editor would
 * lose focus before the click handler ran, causing TipTap to lose its selection
 * state and format commands like toggleBold() to silently no-op. Using
 * `onMouseDown` + `preventDefault()` keeps focus inside the editor so the
 * command always applies to the active selection.
 *
 * @prop onClick   - The formatting command to run (e.g. toggle bold).
 * @prop active    - Whether the format is currently active at the cursor;
 *                   used to visually highlight the button when pressed.
 * @prop title     - Tooltip text (shown on hover).
 * @prop children  - The icon node to render inside the button.
 */
const ToolbarButton = ({
  onClick,
  active,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onMouseDown={(e) => {
      // Prevent the editor from losing focus when the toolbar button is clicked.
      // Without this, TipTap would lose the active selection and formatting
      // commands would have no text to act on.
      e.preventDefault();
      onClick();
    }}
    title={title}
    className={cn(
      'p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors',
      // Highlight the button when the corresponding format is active at the caret
      active && 'bg-secondary text-foreground',
    )}
  >
    {children}
  </button>
);

/**
 * NotesEditor
 *
 * A controlled rich-text editor. The parent manages the HTML string in its own
 * state; this component is purely presentational — it initialises TipTap with
 * `content: value` and calls `onChange(editor.getHTML())` on every update.
 *
 * Note on controlled vs uncontrolled:
 *   TipTap's useEditor hook does not re-sync its internal document when `content`
 *   changes after initialisation (it would cause jarring resets). This is why the
 *   parent uses the `key` prop to remount the editor after a review is submitted
 *   (see ProblemCard — timerKey / notesKey pattern).
 */
export const NotesEditor = ({ value, onChange, placeholder, className, readOnly }: NotesEditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Override default code block styling with explicit Tailwind classes
        codeBlock: {
          HTMLAttributes: { class: 'bg-background rounded p-3 font-mono text-sm' },
        },
        // Restrict headings to H2 and H3; H1 would be too large for note content
        heading: { levels: [2, 3] },
      }),
      Placeholder.configure({
        placeholder: placeholder || 'Write your notes...',
      }),
      // Automatically converts ASCII punctuation to typographic characters:
      // straight quotes → curly quotes, -- → em-dash, ... → ellipsis, etc.
      Typography,
    ],
    // The initial document content. TipTap accepts an empty string gracefully.
    content: value || '',
    // When readOnly is true, ProseMirror's editable flag is false so the user
    // cannot type or interact with the content.
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      // Serialise the ProseMirror document to an HTML string and propagate upward
      onChange(editor.getHTML());
    },
  });

  // useEditor is asynchronous — on the first render it returns null while TipTap
  // bootstraps the ProseMirror view. Return null to avoid rendering an empty shell.
  if (!editor) return null;

  return (
    <div className={cn('rounded-lg bg-secondary border-0 overflow-hidden', className)}>
      {/* Toolbar — hidden in readOnly mode since the editor is not interactive */}
      {!readOnly && (
        <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border/50 flex-wrap">
          {/* Inline text formatting */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            active={editor.isActive('bold')}
            title="Bold (⌘B)"
          >
            <Bold className="w-3.5 h-3.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            active={editor.isActive('italic')}
            title="Italic (⌘I)"
          >
            <Italic className="w-3.5 h-3.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            active={editor.isActive('heading', { level: 2 })}
            title="Heading"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </ToolbarButton>

          {/* Visual separator between formatting groups */}
          <div className="w-px h-4 bg-border/50 mx-0.5" />

          {/* List types */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            active={editor.isActive('bulletList')}
            title="Bullet list"
          >
            <List className="w-3.5 h-3.5" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            active={editor.isActive('orderedList')}
            title="Numbered list"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </ToolbarButton>

          <div className="w-px h-4 bg-border/50 mx-0.5" />

          {/* Code formatting — inline code vs full code block */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleCode().run()}
            active={editor.isActive('code')}
            title="Inline code"
          >
            <Code className="w-3.5 h-3.5" />
          </ToolbarButton>
          {/* Code block uses a text label instead of an icon to distinguish it visually */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            active={editor.isActive('codeBlock')}
            title="Code block"
          >
            <span className="text-xs font-mono font-bold">{ }</span>
          </ToolbarButton>

          <div className="w-px h-4 bg-border/50 mx-0.5" />

          {/* Horizontal rule — useful for visually separating sections of long notes */}
          <ToolbarButton
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            title="Divider"
          >
            <Minus className="w-3.5 h-3.5" />
          </ToolbarButton>
        </div>
      )}

      {/*
        EditorContent renders the ProseMirror contenteditable div.
        The long list of Tailwind arbitrary selectors ([&_.ProseMirror]:...)
        targets the inner ProseMirror DOM nodes that are generated by TipTap
        and cannot be styled with standard Tailwind classes. Key rules:
          - min-h-[100px]: ensures a comfortable minimum click target area
          - outline-none: removes the browser's default focus ring (styled by the card)
          - The placeholder rules inject the ghost text via a CSS ::before pseudo-element
            using the data-placeholder attribute that TipTap sets on empty paragraphs.
          - Code and pre rules style inline code and code blocks consistently with
            the rest of the app's design system.
      */}
      <EditorContent
        editor={editor}
        className={cn(
          'prose prose-sm dark:prose-invert max-w-none',
          '[&_.ProseMirror]:min-h-[100px] [&_.ProseMirror]:p-3 [&_.ProseMirror]:outline-none',
          // Placeholder pseudo-element — TipTap sets data-placeholder on the first empty <p>
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:text-muted-foreground',
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none',
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left',
          // height:0 prevents the float from expanding the editor's height
          '[&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0',
          // Inline <code> styling
          '[&_.ProseMirror_code]:bg-background [&_.ProseMirror_code]:rounded [&_.ProseMirror_code]:px-1 [&_.ProseMirror_code]:py-0.5 [&_.ProseMirror_code]:font-mono [&_.ProseMirror_code]:text-xs',
          // Code block <pre> container styling
          '[&_.ProseMirror_pre]:bg-background [&_.ProseMirror_pre]:rounded [&_.ProseMirror_pre]:p-3',
        )}
      />
    </div>
  );
};

/**
 * NotesDisplay
 *
 * A read-only renderer for HTML strings stored in the review history.
 *
 * Why dangerouslySetInnerHTML?
 *   The content is TipTap-generated HTML authored by the signed-in user in the
 *   same browser session. It is never sourced from third parties or other users,
 *   so the XSS risk is negligible. Using a second TipTap editor in read-only mode
 *   would add unnecessary overhead for what is purely a display concern.
 *
 * Plain-text fallback:
 *   Earlier versions of the app stored notes as plain strings. The `isHtml` check
 *   detects those legacy entries and wraps them in a <p> tag with line breaks
 *   preserved so they render legibly alongside newer HTML-formatted notes.
 *
 * @prop html      - The HTML string to render, or a legacy plain-text string.
 * @prop className - Optional extra classes for the container div.
 */
export const NotesDisplay = ({ html, className }: { html: string; className?: string }) => {
  // Render nothing when there is no content — avoids an empty container
  if (!html) return null;

  // Detect whether the stored value is HTML (starts with a tag) or legacy plain text.
  // If plain text, convert newlines to <br> tags before wrapping in a paragraph.
  const isHtml = html.trim().startsWith('<');
  const content = isHtml ? html : `<p>${html.replace(/\n/g, '<br>')}</p>`;

  return (
    <div
      className={cn(
        // prose classes apply Tailwind Typography styles (headings, lists, etc.)
        // dark:prose-invert flips colours for dark-mode backgrounds
        'prose prose-sm dark:prose-invert max-w-none',
        // Override code styling to use the secondary background colour (not the primary one
        // used in the editor) so read-only code snippets look slightly distinct
        '[&_code]:bg-secondary [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs',
        '[&_pre]:bg-secondary [&_pre]:rounded [&_pre]:p-3',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
};
