import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { bySlug, leetcodeUrl } from '../data/leetcode150';
import { lcStatus, nextLesson, pickDaily, solvedThisWeek, todayKey, weeklyStreak } from '../lib/progress';
import { dueCards, streak, totalXp, update, useStore, xpToday } from '../lib/store';
import { CoachCard } from '../components/CoachCard';
import { InstallCard } from '../components/InstallCard';
import { Ring } from '../components/Ring';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function Today() {
  const s = useStore((st) => st);

  // Fix today's LeetCode problem once per day.
  useEffect(() => {
    if (s.daily?.date !== todayKey()) update((d) => void (d.daily = { date: todayKey(), slug: pickDaily(d), at: Date.now() }));
  }, [s.daily?.date]);

  const next = nextLesson(s);
  const due = dueCards(s).length;
  const week = solvedThisWeek(s);
  const goal = s.settings.weeklyLcGoal;
  const daily = s.daily ? bySlug.get(s.daily.slug) : null;
  const dailyStatus = daily ? lcStatus(s, daily.slug) : 'todo';
  const xp = xpToday(s);

  return (
    <div className="page">
      <h1>{greeting()}</h1>
      <div className="stats">
        <div className="stat"><b>🔥 {streak(s)}</b><span>day streak</span></div>
        <div className="stat"><b>{xp}/{s.settings.dailyXpGoal}</b><span>XP today</span></div>
        <div className="stat"><b>{totalXp(s)}</b><span>total XP</span></div>
      </div>

      <CoachCard />

      <div className="grid-2">
        <section className="card">
          <div className="eyebrow">Daily LeetCode</div>
          {daily ? (
            <>
              <h3>
                <Link to={`/leetcode/p/${daily.slug}`}>{daily.num}. {daily.title}</Link>
              </h3>
              <div className="row gap small">
                <span className={`diff ${daily.difficulty}`}>{daily.difficulty}</span>
                <span className="muted">{daily.category}</span>
                {dailyStatus === 'solved' && <span className="pill ok">Solved</span>}
              </div>
              <div className="row gap">
                <Link className="btn primary" to={`/leetcode/p/${daily.slug}`}>Solve</Link>
                <a className="btn ghost" href={leetcodeUrl(daily.slug)} target="_blank" rel="noopener">Open on LeetCode ↗</a>
              </div>
            </>
          ) : (
            <p className="muted">Loading…</p>
          )}
        </section>

        <section className="card row gap center-y">
          <Ring value={week} max={goal} label={`${week}/${goal}`} />
          <div>
            <div className="eyebrow">This week</div>
            <h3>{week >= goal ? 'Weekly goal hit' : `${goal - week} more to hit your goal`}</h3>
            <p className="small muted">{weeklyStreak(s)} week streak · goal: {goal} problems a week</p>
            <Link to="/leetcode" className="small">Start a session →</Link>
          </div>
        </section>

        <section className="card">
          <div className="eyebrow">Continue learning</div>
          {next ? (
            <>
              <h3>{next.lesson.title}</h3>
              <p className="small muted">Phase {next.phase.num}: {next.phase.title} · ~{next.lesson.minutes} min</p>
              <Link className="btn primary" to={`/lesson/${next.lesson.id}`}>
                {s.lessonPos[next.lesson.id] ? 'Resume' : 'Start'}
              </Link>
            </>
          ) : (
            <p className="muted">You're through every available lesson. New phases are on the way.</p>
          )}
        </section>

        <section className="card">
          <div className="eyebrow">Flashcards</div>
          <h3>{due ? `${due} due for review` : 'All caught up'}</h3>
          <p className="small muted">A couple of minutes of recall keeps what you learned.</p>
          {due > 0 && <Link className="btn" to="/review">Review now</Link>}
        </section>
      </div>

      <InstallCard dismissible />
    </div>
  );
}
