import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ring } from '../components/Ring';
import { categories, problems, type Difficulty } from '../data/leetcode150';
import { lcStatus, pickSession, SESSION_SHAPE, solvedThisWeek, weeklyStreak } from '../lib/progress';
import { uid, update, useStore, type LcStatus } from '../lib/store';

const STATUS_ICON: Record<LcStatus, string> = { todo: '○', attempted: '◐', solved: '●', review: '↻' };

export function LeetCode() {
  const s = useStore((st) => st);
  const nav = useNavigate();
  const [filter, setFilter] = useState<'all' | LcStatus>('all');
  const [diff, setDiff] = useState<'all' | Difficulty>('all');
  const [q, setQ] = useState('');

  const solved = problems.filter((p) => lcStatus(s, p.slug) === 'solved' || lcStatus(s, p.slug) === 'review');
  const byDiff = (d: Difficulty) => solved.filter((p) => p.difficulty === d).length;
  const totalDiff = (d: Difficulty) => problems.filter((p) => p.difficulty === d).length;
  const week = solvedThisWeek(s);
  const goal = s.settings.weeklyLcGoal;
  const active = Object.values(s.sessions).find((x) => !x.endedAt);
  const past = Object.values(s.sessions)
    .filter((x) => x.endedAt)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, 5);

  const shown = useMemo(
    () =>
      problems.filter((p) => {
        const st = lcStatus(s, p.slug);
        if (filter !== 'all' && st !== filter) return false;
        if (diff !== 'all' && p.difficulty !== diff) return false;
        if (q && !`${p.num} ${p.title}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [s, filter, diff, q],
  );

  function startSession(d: Difficulty) {
    const picked = pickSession(s, d);
    const id = uid();
    update((draft) => {
      draft.sessions[id] = {
        id,
        difficulty: d,
        slugs: picked.map((p) => p.slug),
        minutes: SESSION_SHAPE[d].minutes,
        startedAt: Date.now(),
        at: Date.now(),
      };
    });
    nav(`/leetcode/session/${id}`);
  }

  return (
    <div className="page">
      <h1>LeetCode</h1>
      <p className="muted">
        The Top Interview 150. Read each problem on LeetCode, solve it here or there, and track it. Goal: {goal} a week.
      </p>

      <div className="grid-2">
        <section className="card row gap center-y">
          <Ring value={week} max={goal} label={`${week}/${goal}`} />
          <div>
            <div className="eyebrow">This week</div>
            <h3>{week >= goal ? 'Goal hit 🎉' : `${goal - week} to go`}</h3>
            <p className="small muted">{weeklyStreak(s)} week streak</p>
          </div>
        </section>
        <section className="card">
          <div className="eyebrow">Top 150 progress</div>
          <h3>{solved.length} / {problems.length} solved</h3>
          <div className="row gap small">
            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
              <span key={d} className={`diff ${d}`}>{d} {byDiff(d)}/{totalDiff(d)}</span>
            ))}
          </div>
          <div className="bar thin"><span style={{ width: `${(solved.length / problems.length) * 100}%` }} /></div>
        </section>
      </div>

      <section className="card">
        <div className="eyebrow">Practice session</div>
        {active ? (
          <div className="row between center-y">
            <span>{active.difficulty} session in progress</span>
            <Link className="btn primary" to={`/leetcode/session/${active.id}`}>Resume</Link>
          </div>
        ) : (
          <div className="session-buttons">
            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
              <button key={d} type="button" className={`btn session ${d}`} onClick={() => startSession(d)}>
                <b>{d}</b>
                <span>{SESSION_SHAPE[d].count} problem{SESSION_SHAPE[d].count > 1 ? 's' : ''} · {SESSION_SHAPE[d].minutes} min</span>
              </button>
            ))}
          </div>
        )}
        {past.length > 0 && (
          <ul className="past-sessions small muted">
            {past.map((x) => {
              const done = x.slugs.filter((sl) => ['solved', 'review'].includes(lcStatus(s, sl))).length;
              return (
                <li key={x.id}>
                  <Link to={`/leetcode/session/${x.id}`}>
                    {new Date(x.startedAt).toLocaleDateString()} · {x.difficulty} · {done}/{x.slugs.length} solved
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="filters">
        <input className="input" placeholder="Search problems" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips">
          {(['all', 'todo', 'attempted', 'solved', 'review'] as const).map((f) => (
            <button key={f} type="button" className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>
              {f === 'review' ? 'needs review' : f}
            </button>
          ))}
        </div>
        <div className="chips">
          {(['all', 'Easy', 'Medium', 'Hard'] as const).map((d) => (
            <button key={d} type="button" className={`chip ${diff === d ? 'on' : ''}`} onClick={() => setDiff(d)}>
              {d}
            </button>
          ))}
        </div>
      </div>

      {categories.map((cat) => {
        const items = shown.filter((p) => p.category === cat);
        if (!items.length) return null;
        const catDone = problems.filter((p) => p.category === cat && ['solved', 'review'].includes(lcStatus(s, p.slug))).length;
        const catTotal = problems.filter((p) => p.category === cat).length;
        return (
          <section key={cat} className="lc-group">
            <h3 className="row between">
              <span>{cat}</span>
              <span className="small muted">{catDone}/{catTotal}</span>
            </h3>
            <ul className="lc-list">
              {items.map((p) => {
                const st = lcStatus(s, p.slug);
                return (
                  <li key={p.slug}>
                    <Link to={`/leetcode/p/${p.slug}`} className={`lc-row st-${st}`}>
                      <span className="lc-status" title={st}>{STATUS_ICON[st]}</span>
                      <span className="grow">{p.num}. {p.title}</span>
                      <span className={`diff ${p.difficulty}`}>{p.difficulty}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
