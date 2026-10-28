import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AiError, estimateCost, formatCost, useHasKey, structured } from '../lib/ai';
import { itemDone, itemLink, progressSnapshot, sanitizePlan } from '../lib/coach';
import { COACH_SYSTEM } from '../lib/prompts';
import { getState, update, useStore } from '../lib/store';
import { Markdown } from './Markdown';

const KIND_LABEL = { lesson: 'Lesson', 'redo-lesson': 'Redo', flashcards: 'Review', leetcode: 'LeetCode', project: 'Project' } as const;

/** The AI coach: a 7-day plan built from the learner's real progress. */
export function CoachCard() {
  const keyReady = useHasKey();
  const s = useStore((st) => st);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const plan = s.coach;
  const ageDays = plan ? Math.floor((Date.now() - plan.at) / 86400_000) : 0;

  async function makePlan() {
    setBusy(true);
    setError('');
    try {
      const { data } = await structured({
        system: COACH_SYSTEM,
        prompt: `Here is my progress. Make my plan for the next 7 days.\n\n${progressSnapshot(getState())}`,
        kind: 'coach',
        maxTokens: 16000,
      });
      const clean = sanitizePlan(data);
      update((d) => void (d.coach = { data: clean, at: Date.now(), model: d.settings.model }));
    } catch (e) {
      setError(e instanceof AiError ? e.message : String(e));
    }
    setBusy(false);
  }

  const est = formatCost(estimateCost(progressSnapshot(s).length + 3000, 2500, s.settings.model));

  if (!plan) {
    return (
      <section className="card ai-card">
        <div className="eyebrow">✦ Your coach</div>
        <h3>Get a plan that adapts to you</h3>
        <p className="small muted">
          Claude looks at your scores, tests, flashcards and LeetCode history, finds your weak spots and plans your next 7
          days, including which problems to tackle.
        </p>
        {keyReady ? (
          <div className="row gap center-y">
            <button type="button" className="btn primary" disabled={busy} onClick={makePlan}>
              {busy ? 'Planning…' : 'Plan my week'}
            </button>
            <span className="small muted">≈ {est}</span>
          </div>
        ) : (
          <Link className="btn" to="/profile">Add API key to enable</Link>
        )}
        {error && <p className="small warn-text">{error}</p>}
      </section>
    );
  }

  const { data } = plan;
  const done = data.items.filter((i) => itemDone(s, i.kind, i.ref, plan.at)).length;
  return (
    <section className="card ai-card">
      <div className="row between center-y">
        <div className="eyebrow">✦ Your week · {done}/{data.items.length} done</div>
        <span className="small muted">{ageDays === 0 ? 'today' : `${ageDays}d ago`}</span>
      </div>
      <h3>{data.headline}</h3>
      <Markdown text={data.message} className="small" />
      <ol className="plan">
        {data.items.map((i, k) => {
          const isDone = itemDone(s, i.kind, i.ref, plan.at);
          return (
            <li key={k} className={isDone ? 'done' : ''}>
              <Link to={itemLink(i.kind, i.ref)} className="plan-item">
                <span className="tag">{KIND_LABEL[i.kind]}</span>
                <span className="grow">
                  <span className="plan-title">{isDone ? '✓ ' : ''}{i.title}</span>
                  <span className="small muted">{i.why} · ~{i.minutes} min</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      {data.focusAreas.length > 0 && (
        <details>
          <summary className="small">Focus areas ({data.focusAreas.length})</summary>
          <ul className="small">
            {data.focusAreas.map((f) => (
              <li key={f.topic}>
                <strong>{f.topic}</strong>: {f.why} <em>→ {f.action}</em>
              </li>
            ))}
          </ul>
          {data.strengths.length > 0 && <p className="small"><strong>Going well:</strong> {data.strengths.join(' · ')}</p>}
        </details>
      )}
      {keyReady && (
        <div className="row gap center-y">
          <button type="button" className={`btn ${ageDays >= 7 ? 'primary' : 'ghost'} small`} disabled={busy} onClick={makePlan}>
            {busy ? 'Planning…' : ageDays >= 7 ? 'Plan next week' : 'Re-plan'}
          </button>
          <span className="small muted">≈ {est}</span>
        </div>
      )}
      {error && <p className="small warn-text">{error}</p>}
    </section>
  );
}
