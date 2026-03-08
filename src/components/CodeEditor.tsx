import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { vscodeDark, vscodeLight } from '@uiw/codemirror-theme-vscode';
import { EditorView } from '@codemirror/view';
import { useEffect, useState } from 'react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

const getTheme = () => {
  const cls = document.documentElement.classList;
  return cls.contains('light') ? 'light' : 'dark';
};

export const CodeEditor = ({ value, onChange, placeholder, readOnly }: CodeEditorProps) => {
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(getTheme);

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
        python(),
        EditorView.lineWrapping,
        ...(placeholder
          ? [EditorView.theme({ '.cm-content:empty::before': { content: `"${placeholder}"`, color: 'var(--muted-foreground)', pointerEvents: 'none' } })]
          : []),
      ]}
      theme={colorScheme === 'light' ? vscodeLight : vscodeDark}
      readOnly={readOnly}
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: true,
        autocompletion: true,
        indentOnInput: true,
        tabSize: 4,
      }}
      style={{ fontSize: '13px', borderRadius: '0.5rem', overflow: 'hidden' }}
    />
  );
};
