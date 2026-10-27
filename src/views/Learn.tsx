import { Link, useNavigate, useParams } from 'react-router-dom';
import { phases } from '../content';
import { isLessonComplete, isLessonUnlocked, isPhaseUnlocked, phaseProgress } from '../lib/progress';
import { update, useStore } from '../lib/store';

export function Learn() {
  const s = useStore((st) => st);
  return (
    <div className="page">
      <h1>Learn</h1>
      <p className="muted">
        Short lessons with questions and coding along the way. Skip ahead to any phase if you like, but each phase starts at
        lesson 1. Already know a lesson? Use <strong>I know this</strong> and pass a harder test to move on.
      </p>
      <div className="list">
        {phases.map((p) => {
          const { done, total } = phaseProgress(s, p);
          const open = isPhaseUnlocked(s, p);
          const ready = p.lessons.length > 0;
          return (
            <Link key={p.id} to={`/learn/${p.id}`} className={`card phase-card ${open ? '' : 'locked'}`}>
              <div className="phase-num">{p.num}</div>
              <div className="grow">
                <div className="row between">
                  <h3>{p.title}</h3>
                  {!ready ? <span className="pill">Coming soon</span> : !open ? <span className="pill">🔒</span> : null}
                </div>
                <p className="muted small">{p.goal}</p>
                {ready && (
                  <>
                    <div className="bar thin"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
                    <div className="small muted">{done}/{total} lessons{p.project ? ' · project' : ''}</div>
                  </>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function PhaseView() {
  const { phaseId } = useParams();
  const nav = useNavigate();
  const s = useStore((st) => st);
  const phase = phases.find((p) => p.id === phaseId);
  if (!phase) return <div className="page"><p>Phase not found.</p></div>;
  const open = isPhaseUnlocked(s, phase);
  const { done, total } = phaseProgress(s, phase);

  function skipHere() {
    if (!phase) return;
    if (!confirm(`Jump to Phase ${phase.num}: ${phase.title}? You'll start at lesson 1 of this phase. Earlier phases stay open to finish later.`)) return;
    update((d) => void (d.unlockedPhases[phase.id] = Date.now()));
    if (phase.lessons[0]) nav(`/lesson/${phase.lessons[0].id}`);
  }

  return (
    <div className="page">
      <Link to="/learn" className="back">← All phases</Link>
      <div className="eyebrow">Phase {phase.num}</div>
      <h1>{phase.title}</h1>
      <p className="muted">{phase.goal}</p>

      {phase.lessons.length === 0 ? (
        <div className="card">
          <h3>Being written</h3>
          <p className="muted">These lessons are on the way. Here's what this phase covers:</p>
          <ul>{phase.outline?.map((o) => <li key={o}>{o}</li>)}</ul>
          <p className="muted small">LeetCode practice is open any time in the LeetCode tab.</p>
        </div>
      ) : (
        <>
          {!open && (
            <div className="card notice">
              <p>
                This phase opens when you finish the previous one, or you can skip ahead now. You'll still go through every
                lesson here in order (or prove you know each one with a test).
              </p>
              <button className="btn primary" type="button" onClick={skipHere}>
                Skip to this phase
              </button>
            </div>
          )}
          <div className="small muted">{done}/{total} complete</div>
          <ol className="lesson-list">
            {phase.lessons.map((l, i) => {
              const complete = isLessonComplete(s, l.id);
              const unlocked = isLessonUnlocked(s, phase, l);
              const status = s.lessons[l.id]?.status;
              const inProgress = !complete && s.lessonPos[l.id];
              return (
                <li key={l.id}>
                  <Link
                    to={unlocked ? `/lesson/${l.id}` : '#'}
                    className={`lesson-row ${complete ? 'done' : ''} ${unlocked ? '' : 'locked'}`}
                    onClick={(e) => !unlocked && e.preventDefault()}
                  >
                    <span className="lesson-dot">{complete ? '✓' : unlocked ? i + 1 : '🔒'}</span>
                    <span className="grow">
                      <span className="lesson-title">{l.title}</span>
                      <span className="small muted">
                        ~{l.minutes} min{status === 'tested-out' ? ' · tested out' : ''}{inProgress ? ' · in progress' : ''}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {phase.project && (
            <Link to={`/projects/${phase.project.id}`} className="card project-teaser">
              <div className="eyebrow">Phase project · best on your Mac</div>
              <h3>{phase.project.title}</h3>
              <p className="muted small">{phase.project.tagline}</p>
            </Link>
          )}
        </>
      )}
    </div>
  );
}
