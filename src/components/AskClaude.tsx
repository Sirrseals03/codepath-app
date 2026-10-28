import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AiError, formatCost, useHasKey, streamText, type ChatMessage } from '../lib/ai';
import { TUTOR_SYSTEM } from '../lib/prompts';
import { Markdown } from './Markdown';

export interface QuickAction {
  label: string;
  prompt: string;
}

interface Props {
  /** Called at send time so the latest code / results are included. */
  getContext: () => string;
  actions: QuickAction[];
  title?: string;
}

/** Floating "Ask Claude" button + chat sheet, aware of what's on screen. */
export function AskClaude({ getContext, actions, title = 'Ask Claude' }: Props) {
  const keyReady = useHasKey();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [shown, setShown] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cost, setCost] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [shown, open]);

  async function send(question: string) {
    if (!question.trim() || busy) return;
    setError('');
    const content = `CONTEXT (what's on my screen right now):\n${getContext()}\n\nMY MESSAGE:\n${question.trim()}`;
    const nextHistory: ChatMessage[] = [...history, { role: 'user', content }];
    setHistory(nextHistory);
    setShown((s) => [...s, { role: 'user', text: question.trim() }, { role: 'assistant', text: '' }]);
    setDraft('');
    setBusy(true);
    abort.current = new AbortController();
    try {
      const { text, cost: c } = await streamText({
        system: TUTOR_SYSTEM,
        messages: nextHistory,
        signal: abort.current.signal,
        onText: (t) => setShown((s) => [...s.slice(0, -1), { role: 'assistant', text: t }]),
      });
      setHistory((h) => [...h, { role: 'assistant', content: text }]);
      setShown((s) => [...s.slice(0, -1), { role: 'assistant', text }]);
      setCost((x) => x + c);
    } catch (e) {
      const msg = e instanceof AiError ? e.message : String(e);
      setError(msg);
      // Drop the unanswered turn so the conversation stays valid (user/assistant alternating).
      setHistory((h) => h.slice(0, -1));
      setShown((s) => s.slice(0, -2));
      setDraft(question);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    abort.current?.abort();
    setHistory([]);
    setShown([]);
    setError('');
  }

  return (
    <>
      <button type="button" className="ask-fab" onClick={() => setOpen(true)} aria-label="Ask Claude">
        ✦ Ask Claude
      </button>
      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <strong>✦ {title}</strong>
              <div className="row gap center-y">
                {cost > 0 && <span className="small muted">{formatCost(cost)}</span>}
                {shown.length > 0 && (
                  <button type="button" className="btn ghost small" onClick={reset}>
                    New chat
                  </button>
                )}
                <button type="button" className="btn ghost small" onClick={() => setOpen(false)} aria-label="Close">
                  ✕
                </button>
              </div>
            </div>

            {!keyReady ? (
              <div className="sheet-body">
                <p>Claude can explain concepts, give step-by-step hints and help you debug — without just handing you answers.</p>
                <p className="muted small">Add your Anthropic API key once on this device to switch it on.</p>
                <Link className="btn primary" to="/profile" onClick={() => setOpen(false)}>
                  Add API key
                </Link>
              </div>
            ) : (
              <>
                <div className="sheet-body chat">
                  {shown.length === 0 && (
                    <p className="muted small">
                      Ask anything about what's on screen. Claude sees the lesson or problem and your current code, and
                      will guide you rather than give the answer away.
                    </p>
                  )}
                  {shown.map((m, i) =>
                    m.role === 'user' ? (
                      <div key={i} className="bubble user">{m.text}</div>
                    ) : (
                      <div key={i} className="bubble assistant">
                        {m.text ? <Markdown text={m.text} /> : <span className="muted small thinking">Thinking…</span>}
                      </div>
                    ),
                  )}
                  {error && <p className="small warn-text">{error}</p>}
                  <div ref={endRef} />
                </div>
                <div className="chips quick">
                  {actions.map((a) => (
                    <button key={a.label} type="button" className="chip" disabled={busy} onClick={() => send(a.prompt)}>
                      {a.label}
                    </button>
                  ))}
                </div>
                <form
                  className="chat-input"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(draft);
                  }}
                >
                  <textarea
                    className="input"
                    rows={2}
                    value={draft}
                    placeholder="Ask a question…"
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        send(draft);
                      }
                    }}
                  />
                  {busy ? (
                    <button type="button" className="btn" onClick={() => abort.current?.abort()}>
                      Stop
                    </button>
                  ) : (
                    <button type="submit" className="btn primary" disabled={!draft.trim()}>
                      Send
                    </button>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
