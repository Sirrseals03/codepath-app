import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AskClaude } from '../components/AskClaude';
import { CodeEditor } from '../components/CodeEditor';
import { LcAiReview } from '../components/LcAiReview';
import { problemContext } from '../lib/lcContext';
import { setLastRun } from '../lib/lastRun';
import { bySlug, leetcodeUrl } from '../data/leetcode150';
import { run, type RunResult } from '../lib/runner';
import { addXp, getState, uid, update, useStore, type LcRecord, type LcStatus } from '../lib/store';

const STARTERS: Record<LcRecord['lang'], string> = {
  python: '# Paste the function signature from LeetCode, then solve it.\n\ndef solve():\n    pass\n',
  javascript: '// Paste the function signature from LeetCode, then solve it.\n\nfunction solve() {\n}\n',
  java: '// Paste the class from LeetCode, then solve it.\n// Java runs on LeetCode or your computer; save your solution here.\n\nclass Solution {\n}\n',
};
const TEST_HINT: Record<LcRecord['lang'], string> = {
  python: 'print(solve())  # try the examples and your own edge cases',
  javascript: 'console.log(solve())  // try the examples and your own edge cases',
  java: '',
};

function blankRecord(): LcRecord {
  return { status: 'todo', lang: 'python', code: STARTERS.python, tests: '', notes: '', attempts: 0, seconds: 0, at: Date.now() };
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function patch(slug: string, fn: (r: LcRecord) => void) {
  update((d) => {
    const r = d.lc[slug] ?? blankRecord();
    fn(r);
    r.at = Date.now();
    d.lc[slug] = r;
  });
}

/** Mark a result, log it for the weekly goal, give XP the first time it's solved. */
function setStatus(slug: string, status: LcStatus) {
  const wasSolved = !!getState().lc[slug]?.solvedAt;
  update((d) => {
    const r = d.lc[slug] ?? blankRecord();
    r.status = status;
    r.at = Date.now();
    if (status === 'attempted') r.attempts += 1;
    if (status === 'solved' || status === 'review') {
      r.solvedAt = r.solvedAt ?? Date.now();
      const id = uid();
      d.lcEvents[id] = { id, slug, result: 'solved', at: Date.now() };
      if (!wasSolved) addXp(d, 25);
    } else if (status === 'attempted') {
      const id = uid();
      d.lcEvents[id] = { id, slug, result: 'attempted', at: Date.now() };
      addXp(d, 5);
    }
    d.lc[slug] = r;
  });
}

export function ProblemPanel({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const p = bySlug.get(slug)!;
  const rec = useStore((s) => s.lc[slug]) ?? blankRecord();
  const [timing, setTiming] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const tick = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!timing) return;
    tick.current = window.setInterval(() => patch(slug, (r) => void (r.seconds += 1)), 1000);
    return () => clearInterval(tick.current);
  }, [timing, slug]);

  async function runCode() {
    if (rec.lang === 'java') return;
    setRunning(true);
    const r = await run(rec.lang, `${rec.code}\n\n${rec.tests}`);
    setResult(r);
    setLastRun(`lc:${slug}`, r);
    setRunning(false);
  }

  return (
    <div className="problem">
      <header>
        <h2>{p.num}. {p.title}</h2>
        <div className="row gap small wrap">
          <span className={`diff ${p.difficulty}`}>{p.difficulty}</span>
          <span className="muted">Pattern: {p.category}</span>
        </div>
        <div className="row gap wrap">
          <a className="btn primary" href={leetcodeUrl(slug)} target="_blank" rel="noopener">Read problem on LeetCode ↗</a>
          <button type="button" className={`btn ${timing ? 'danger' : 'ghost'}`} onClick={() => setTiming(!timing)}>
            {timing ? `⏸ ${fmt(rec.seconds)}` : `⏱ ${rec.seconds ? fmt(rec.seconds) : 'Start timer'}`}
          </button>
        </div>
      </header>

      {!compact && (
        <aside className="tip">
          Before coding: restate the problem, work one example by hand, and say the brute force and its Big-O. Then improve
          it. Stuck for 20+ minutes? Mark it <em>attempted</em>, read one hint on LeetCode, and come back tomorrow.
        </aside>
      )}

      <div className="row gap center-y">
        <label className="small muted" htmlFor={`lang-${slug}`}>Language</label>
        <select
          id={`lang-${slug}`}
          className="input select"
          value={rec.lang}
          onChange={(e) => {
            const lang = e.target.value as LcRecord['lang'];
            patch(slug, (r) => {
              if (!r.code.trim() || r.code === STARTERS[r.lang]) r.code = STARTERS[lang];
              r.lang = lang;
            });
            setResult(null);
          }}
        >
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
          <option value="java">Java</option>
        </select>
      </div>

      <CodeEditor
        value={rec.code}
        lang={rec.lang}
        minRows={10}
        onRun={() => !running && runCode()}
        onChange={(v) => patch(slug, (r) => void (r.code = v))}
      />

      {rec.lang !== 'java' ? (
        <>
          <label className="small muted">Your test calls (run after your code)</label>
          <CodeEditor
            value={rec.tests}
            lang={rec.lang}
            minRows={3}
            ariaLabel="Test calls"
            onRun={() => !running && runCode()}
            onChange={(v) => patch(slug, (r) => void (r.tests = v))}
          />
          {!rec.tests && <div className="small muted mono">e.g. {TEST_HINT[rec.lang]}</div>}
          <button type="button" className="btn" onClick={runCode} disabled={running}>
            {running ? 'Running…' : '▶ Run'} <span className="kbd-hint">⌘↵</span>
          </button>
          {result && (
            <>
              {result.stdout && <pre className="console">{result.stdout}</pre>}
              {result.error && <pre className="console error">{result.error}</pre>}
              {!result.stdout && !result.error && <pre className="console">(no output)</pre>}
            </>
          )}
        </>
      ) : (
        <p className="small muted">Java can't run on the phone. Run it with LeetCode's Run/Submit or on your Mac (<code>java Solution.java</code>), then save your final solution here.</p>
      )}

      <label className="small muted" htmlFor={`notes-${slug}`}>Notes: approach, Big-O, what tripped you up</label>
      <textarea
        id={`notes-${slug}`}
        className="input notes"
        rows={4}
        value={rec.notes}
        placeholder="e.g. Hash map of value → index. One pass, O(n) time, O(n) space. Forgot the duplicate case at first."
        onChange={(e) => patch(slug, (r) => void (r.notes = e.target.value))}
      />

      <div className="eyebrow">How did it go?</div>
      <div className="status-buttons">
        <button type="button" className={`btn ${rec.status === 'solved' ? 'ok' : ''}`} onClick={() => setStatus(slug, 'solved')}>
          ✓ Solved on my own
        </button>
        <button type="button" className={`btn ${rec.status === 'review' ? 'warn' : ''}`} onClick={() => setStatus(slug, 'review')}>
          ↻ Solved with help (review later)
        </button>
        <button type="button" className={`btn ${rec.status === 'attempted' ? 'on' : ''}`} onClick={() => setStatus(slug, 'attempted')}>
          ◐ Attempted, not solved
        </button>
      </div>
      <p className="small muted">“Review later” brings the problem back as a daily pick in a few days — re-solving from scratch is how patterns stick.</p>

      <LcAiReview slug={slug} />

      <AskClaude
        title="Ask Claude about this problem"
        getContext={() => problemContext(slug)}
        actions={[
          { label: 'Give me a hint', prompt: "I'm stuck. Give me just the next hint — no code." },
          { label: 'Which pattern fits?', prompt: 'Which pattern applies here and why? Explain the idea without solving it for me.' },
          { label: 'Help me debug', prompt: 'My code gives wrong results or errors. Help me find the bug myself.' },
          { label: "What's my Big-O?", prompt: "What's the time and space complexity of my current code? Walk me through how to work it out." },
          { label: 'Mock interviewer', prompt: "Act as an interviewer for this problem. Ask me to explain my approach and push on edge cases, one question at a time." },
        ]}
      />
    </div>
  );
}

export function ProblemView() {
  const { slug = '' } = useParams();
  if (!bySlug.has(slug)) return <div className="page"><p>Problem not found.</p><Link to="/leetcode">Back</Link></div>;
  return (
    <div className="page">
      <Link to="/leetcode" className="back">← LeetCode</Link>
      <ProblemPanel slug={slug} />
    </div>
  );
}
