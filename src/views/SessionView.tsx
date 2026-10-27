import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bySlug } from '../data/leetcode150';
import { lcStatus } from '../lib/progress';
import { addXp, update, useStore } from '../lib/store';
import { ProblemPanel } from './Problem';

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
            Debrief: for each problem, write the pattern and the Big-O in its notes. Anything marked “review” comes back as a
            daily problem. (AI debriefs arrive with the AI update.)
          </p>
          <Link className="btn primary" to="/leetcode">Back to LeetCode</Link>
        </div>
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
