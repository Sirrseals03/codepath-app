import { useRef } from 'react';

const SYMBOLS = ['⇥', '(', ')', '[', ']', '{', '}', ':', '=', '"', "'", '_', '.', ',', '+', '-', '*', '/', '<', '>', '#', '!', '%', ';'];
const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
const INDENT = '    ';

interface Props {
  value: string;
  onChange: (v: string) => void;
  lang?: string;
  minRows?: number;
  ariaLabel?: string;
  /** ⌘↵ / Ctrl+Enter runs the code (keyboard users on Mac/PC). */
  onRun?: () => void;
}

/** Plain textarea editor tuned for phones: no autocorrect, a symbol bar, Tab and auto-indent. */
export function CodeEditor({ value, onChange, lang = 'python', minRows = 8, ariaLabel = 'Code editor', onRun }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function insert(text: string, caretOffset = text.length) {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart: a, selectionEnd: b } = ta;
    const next = value.slice(0, a) + text + value.slice(b);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = a + caretOffset;
    });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget;
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      insert(INDENT);
    } else if (e.key === 'Enter') {
      const a = ta.selectionStart;
      const lineStart = value.lastIndexOf('\n', a - 1) + 1;
      const line = value.slice(lineStart, a);
      const indent = line.match(/^\s*/)![0];
      const opens = lang === 'python' ? /:\s*$/.test(line) : /[{([]\s*$/.test(line);
      e.preventDefault();
      insert('\n' + indent + (opens ? INDENT : ''));
    } else if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd) {
      const a = ta.selectionStart;
      const lineStart = value.lastIndexOf('\n', a - 1) + 1;
      const before = value.slice(lineStart, a);
      if (before.length > 0 && /^ +$/.test(before) && before.length % 4 === 0) {
        e.preventDefault();
        onChange(value.slice(0, a - 4) + value.slice(a));
        requestAnimationFrame(() => (ta.selectionStart = ta.selectionEnd = a - 4));
      }
    }
  }

  function tapSymbol(sym: string) {
    if (sym === '⇥') return insert(INDENT);
    const close = PAIRS[sym];
    if (close) insert(sym + close, 1);
    else insert(sym);
  }

  const rows = Math.max(minRows, value.split('\n').length + 1);
  return (
    <div className="editor">
      <textarea
        ref={ref}
        className="editor-input"
        value={value}
        rows={rows}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <div className="symbol-bar" role="toolbar" aria-label="Insert symbol">
        {SYMBOLS.map((s) => (
          <button
            key={s}
            type="button"
            className="sym"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => tapSymbol(s)}
            aria-label={s === '⇥' ? 'Indent' : `Insert ${s}`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
