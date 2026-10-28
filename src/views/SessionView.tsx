import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Markdown } from '../components/Markdown';
import { bySlug } from '../data/leetcode150';
import { AiError, useHasKey, streamText } from '../lib/ai';
import { problemContext } from '../lib/lcContext';
import { lcStatus } from '../lib/progress';
import { TUTOR_SYSTEM } from '../lib/prompts';
import { addXp, update, useStore, type Session } from '../lib/store';
import { ProblemPanel } from './Problem';

/** Interview-style debrief of a whole timed session, streamed and saved on the session. */
function Debrief({ session }: { session: Session }) {
  const keyReady = useHasKey();
  const [text, setText] = useState(session.debrief ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const used = Math.round(((session.endedAt ?? Date.now()) - session.startedAt) / 60000);

  async function go() {
    setBusy(true);
    setError('');
    setText('');
    const problems = session.slugs.map((s, i) => `### Problem ${i + 1}\n${problemContext(s)}`).join('\n\n');
    try {
      const { text: out } = await streamText({
        system: TUTOR_SYSTEM,
        messages: [
          {
            role: 'user',
            content: `CONTEXT: I just finished a timed ${session.difficulty} LeetCode practice session (${session.minutes} min planned, ${used} min used).\n\n${problems}\n\nMY MESSAGE:\nGive me an interview-style debrief of this session: for each problem, how close I was, the key idea I should take away, and the Big-O of my code vs the best approach (describe better approaches in words, don't write full solutions). Then 2-3 concrete things to practise next, and how my pacing went. Use short headings.`,
          },
        ],
        onText: setText,
      });
      update((d) => {
        const x = d.sessions[session.id];
        if (x) {
          x.debrief = out;
          x.at = Date.now();
        }
      });
    } catch (e) {
      setError(e instanceof AiError ? e.message : String(e));
    }
    setBusy(false);
  }

  return (
    <section className="card ai-card">
      <div className="eyebrow">✦ AI debrief</div>
      {text && <Markdown text={text} />}
      {busy && !text && <p className="muted small thinking">Thinking…</p>}
      {!keyReady ? (
        <p className="small muted"><Link to="/profile">Add your Claude API key</Link> for an interview-style debrief of this session.</p>
      ) : (
        !busy && (
          <button type="button" className="btn" onClick={go}>
            {text ? 'Redo debrief' : 'Debrief this session'}
          </button>
        )
      )}
      {error && <p className="small warn-text">{error}</p>}
    </section>
  );
}

function clock(ms: number) {
  const neg = ms < 0;
  const t = Math.abs(Math.round(ms / 1000));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${neg ? '+' : ''}${m}:${String(s).padStart(2, '0')}`;
}

/** Timed practice: a fixed set of problems against the clock, then a debrief. */
export function SessionView() {
  const { id = '' } = useParams();
  const session = useStore((s) => s.sessions[id]);
  const st = useStore((s) => s);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (session?.endedAt) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [session?.endedAt]);

  if (!session) return <div className="page"><p>Session not found.</p><Link to="/leetcode">Back</Link></div>;

  const end = session.startedAt + session.minutes * 60_000;
  const remaining = end - now;
  const solvedSlugs = session.slugs.filter((s) => ['solved', 'review'].includes(lcStatus(st, s)));
  const finished = !!session.endedAt;

  function finish() {
    update((d) => {
      const x = d.sessions[id];
      x.endedAt = Date.now();
      x.at = Date.now();
      addXp(d, 10 * solvedSlugs.length + 10);
    });
  }

  if (finished) {
    const used = Math.round((session.endedAt! - session.startedAt) / 60000);
    return (
      <div className="page">
        <Link to="/leetcode" className="back">← LeetCode</Link>
        <h1>{session.difficulty} session — done</h1>
        <div className="card">
          <h3>{solvedSlugs.length}/{session.slugs.length} solved in {used} min</h3>
          <ul>
            {session.slugs.map((s) => {
              const p = bySlug.get(s)!;
              return (
                <li key={s}>
                  <Link to={`/leetcode/p/${s}`}>{p.num}. {p.title}</Link> — {lcStatus(st, s)}
                </li>
              );
            })}
          </ul>
          <p className="muted small">
            For each problem, write the pattern and the Big-O in its notes. Anything marked “review” comes back as a daily
            problem.
          </p>
          <Link className="btn primary" to="/leetcode">Back to LeetCode</Link>
        </div>
        <Debrief session={session} />
      </div>
    );
  }

  return (
    <div className="page">
      <Link to="/leetcode" className="back">← LeetCode</Link>
      <div className="session-head">
        <div>
          <div className="eyebrow">{session.difficulty} session</div>
          <div className={`timer ${remaining < 0 ? 'over' : remaining < 5 * 60_000 ? 'low' : ''}`}>{clock(remaining)}</div>
        </div>
        <button className="btn" type="button" onClick={finish}>End session</button>
      </div>
      {remaining < 0 && <p className="small muted">Time's up — in an interview you'd wrap up now. Finish your thought, then end the session.</p>}
      <div className="tabs">
        {session.slugs.map((s, i) => {
          const p = bySlug.get(s)!;
          const done = solvedSlugs.includes(s);
          return (
            <button key={s} type="button" className={`tab ${tab === i ? 'on' : ''}`} onClick={() => setTab(i)}>
              {done ? '✓ ' : ''}{p.num}
            </button>
          );
        })}
      </div>
      <ProblemPanel key={session.slugs[tab]} slug={session.slugs[tab]} compact />
    </div>
  );
}
