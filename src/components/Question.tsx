import { useMemo, useState } from 'react';
import type { QuestionBlock } from '../content/types';
import { run } from '../lib/runner';
import { Code, Inline, Markdown } from './Markdown';

interface Props {
  block: QuestionBlock;
  /** learn: instant feedback + explanation. test: no feedback (graded at the end). */
  mode?: 'learn' | 'test';
  onAnswer: (correct: boolean) => void;
  /** Shuffle option order (used for test retakes). */
  shuffle?: boolean;
  /** Already answered earlier (e.g. resuming a lesson): show the answer, locked. */
  revealed?: boolean;
}

const normalize = (s: string) => s.trim().replace(/\s+/g, ' ');

export function Question({ block, mode = 'learn', onAnswer, shuffle = false, revealed = false }: Props) {
  const [picked, setPicked] = useState<number | null>(revealed && block.kind !== 'fill' ? block.answer : null);
  const [typed, setTyped] = useState(revealed && block.kind === 'fill' ? block.accept[0] : '');
  const [result, setResult] = useState<boolean | null>(revealed ? true : null);
  const [actual, setActual] = useState<string | null>(null);

  const order = useMemo(() => {
    if (block.kind === 'fill') return [];
    const idx = block.options.map((_, i) => i);
    if (shuffle) idx.sort(() => Math.random() - 0.5);
    return idx;
  }, [block, shuffle]);

  const locked = result !== null;

  function submitChoice(i: number) {
    if (locked || block.kind === 'fill') return;
    setPicked(i);
    const ok = i === block.answer;
    setResult(ok);
    onAnswer(ok);
  }
  function submitFill() {
    if (locked || block.kind !== 'fill' || !typed.trim()) return;
    const ok = block.accept.some((a) => normalize(a) === normalize(typed));
    setResult(ok);
    onAnswer(ok);
  }
  async function runIt() {
    if (block.kind !== 'predict') return;
    setActual('Running…');
    const r = await run(block.lang, block.code);
    setActual(r.ok ? r.stdout || '(no output)' : `${r.stdout}\n${r.error}`.trim());
  }

  const showFeedback = mode === 'learn' && locked;
  const title = block.kind === 'predict' ? 'Predict the output' : block.kind === 'fill' ? 'Type the answer' : 'Check yourself';

  return (
    <section className={`card question ${showFeedback ? (result ? 'is-right' : 'is-wrong') : ''}`}>
      <div className="eyebrow">{title}</div>
      {block.kind === 'predict' && (
        <>
          <p className="q">What does this print?</p>
          <Code code={block.code} lang={block.lang} />
        </>
      )}
      {block.kind === 'mcq' && (
        <>
          <Markdown text={block.q} className="q" />
          {block.code && <Code code={block.code} lang={block.lang} />}
        </>
      )}
      {block.kind === 'fill' && <Markdown text={block.q} className="q" />}

      {block.kind !== 'fill' ? (
        <div className="options">
          {order.map((i) => {
            const opt = block.options[i];
            const state =
              mode === 'test'
                ? picked === i
                  ? 'picked'
                  : ''
                : locked
                  ? i === block.answer
                    ? 'right'
                    : picked === i
                      ? 'wrong'
                      : 'dim'
                  : '';
            return (
              <button key={i} type="button" className={`option ${state}`} disabled={locked} onClick={() => submitChoice(i)}>
                {block.kind === 'predict' ? <pre className="out">{opt}</pre> : <Inline text={opt} />}
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="fill"
          onSubmit={(e) => {
            e.preventDefault();
            submitFill();
          }}
        >
          <input
            className={`input mono ${showFeedback ? (result ? 'right' : 'wrong') : ''}`}
            value={typed}
            disabled={locked}
            placeholder={block.placeholder ?? 'Type here'}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
          />
          {!locked && (
            <button className="btn" type="submit" disabled={!typed.trim()}>
              Check
            </button>
          )}
        </form>
      )}

      {showFeedback && (
        <div className="feedback">
          <strong>{result ? 'Correct.' : 'Not quite.'}</strong>
          {block.kind === 'fill' && !result && (
            <span>
              {' '}
              Answer: <code>{block.accept[0]}</code>
            </span>
          )}
          <Markdown text={block.explain} />
          {block.kind === 'predict' && (
            <div className="run-check">
              <button type="button" className="btn ghost small" onClick={runIt}>
                ▶ Run it to see
              </button>
              {actual !== null && <pre className="console">{actual}</pre>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Review of a question after a test: shows the right answer and explanation. */
export function QuestionReview({ block, correct }: { block: QuestionBlock; correct: boolean }) {
  const answer = block.kind === 'fill' ? block.accept[0] : block.options[block.answer];
  return (
    <div className={`review-item ${correct ? 'is-right' : 'is-wrong'}`}>
      <div className="eyebrow">{correct ? '✓ Correct' : '✗ Missed'}</div>
      {block.kind === 'predict' ? <Code code={block.code} lang={block.lang} /> : <Markdown text={block.q} />}
      {!correct && (
        <div className="answer-line">
          Answer: {block.kind === 'predict' ? <pre className="out">{answer}</pre> : <Inline text={answer} />}
        </div>
      )}
      <Markdown text={block.explain} />
    </div>
  );
}
