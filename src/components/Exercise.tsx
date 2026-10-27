import { useEffect, useState } from 'react';
import type { ExerciseBlock } from '../content/types';
import { setLastRun } from '../lib/lastRun';
import { runTests, warm, type RunResult } from '../lib/runner';
import { update, useStore } from '../lib/store';
import { CodeEditor } from './CodeEditor';
import { Code, Markdown } from './Markdown';

interface Props {
  block: ExerciseBlock;
  onPass: (firstTime: boolean) => void;
  /** Hide hints and the solution (used in "I know this" tests). */
  strict?: boolean;
  title?: string;
}

const REVEAL_AFTER = 3; // failed runs before the solution can be shown

export function Exercise({ block, onPass, strict = false, title = 'Your turn' }: Props) {
  const saved = useStore((s) => s.exercises[block.id]);
  // Tests always start from the starter code so a retake is a real retake.
  const [code, setCode] = useState(strict ? block.starter : (saved?.code ?? block.starter));
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [fails, setFails] = useState(0);
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    warm(block.lang);
  }, [block.lang]);

  function save(next: string) {
    setCode(next);
    update((d) => {
      const prev = d.exercises[block.id];
      d.exercises[block.id] = { passed: prev?.passed ?? false, revealed: prev?.revealed, code: next, at: Date.now() };
    });
  }

  async function check() {
    setRunning(true);
    const r = await runTests(block.lang, code, block.tests);
    setRunning(false);
    setResult(r);
    setLastRun(block.id, r);
    const passed = r.ok && !!r.results?.length && r.results.every((t) => t.pass);
    if (passed) {
      const first = !saved?.passed;
      update((d) => {
        d.exercises[block.id] = { ...(d.exercises[block.id] ?? { code }), code, passed: true, at: Date.now() };
      });
      onPass(first);
    } else {
      setFails((f) => f + 1);
    }
  }

  function reveal() {
    setShowSolution(true);
    update((d) => {
      d.exercises[block.id] = { ...(d.exercises[block.id] ?? { code, passed: false }), revealed: true, at: Date.now() };
    });
  }

  const passedAll = result?.ok && result.results?.every((t) => t.pass);

  return (
    <section className="card exercise">
      <div className="eyebrow">{title} · {block.lang === 'python' ? 'Python' : 'JavaScript'}</div>
      <Markdown text={block.prompt} />
      <CodeEditor value={code} onChange={save} lang={block.lang} onRun={() => !running && check()} />
      <div className="row gap">
        <button className="btn primary" type="button" onClick={check} disabled={running}>
          {running ? 'Running…' : '▶ Run tests'}
        </button>
        <span className="kbd-hint small muted center-y">⌘↵</span>
        <button className="btn ghost" type="button" onClick={() => save(block.starter)} disabled={running}>
          Reset
        </button>
      </div>

      {result && (
        <div className="results">
          {result.stdout && <pre className="console">{result.stdout}</pre>}
          {result.error && <pre className="console error">{result.error}</pre>}
          {result.results && result.results.length > 0 && (
            <ul className="tests">
              {result.results.map((t) => (
                <li key={t.name} className={t.pass ? 'pass' : 'fail'}>
                  <span>{t.pass ? '✓' : '✗'}</span> {t.name}
                  {!t.pass && t.error && <div className="test-error">{t.error}</div>}
                </li>
              ))}
            </ul>
          )}
          {passedAll && <p className="success">All tests pass. Nice work.</p>}
        </div>
      )}

      {!strict && (
        <div className="hints">
          {block.hints.slice(0, hints).map((h, i) => (
            <div key={i} className="hint">
              <span className="eyebrow">Hint {i + 1}</span>
              <Markdown text={h} />
            </div>
          ))}
          <div className="row gap">
            {hints < block.hints.length && !passedAll && (
              <button className="btn ghost small" type="button" onClick={() => setHints(hints + 1)}>
                {hints === 0 ? 'Stuck? Get a hint' : 'Next hint'}
              </button>
            )}
            {!showSolution && !passedAll && fails >= REVEAL_AFTER && (
              <button className="btn ghost small" type="button" onClick={reveal}>
                Show solution
              </button>
            )}
          </div>
          {showSolution && (
            <div className="solution">
              <p className="muted">
                Read it line by line, then close it and write it yourself from memory. Recognising code isn't the same
                as being able to write it.
              </p>
              <Code code={block.solution} lang={block.lang} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
