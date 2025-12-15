import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
}

export const CodeEditor = ({ value, onChange, placeholder, className, readOnly }: CodeEditorProps) => {
  return (
    <Textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      className={cn(
        'font-mono text-sm bg-secondary border-0 resize-none min-h-[200px]',
        'whitespace-pre overflow-x-auto',
        className
      )}
      style={{ 
        tabSize: 4,
        fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
      }}
    />
  );
};
