import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ProjectBrief } from '../content/types';
import { AiError, estimateCost, formatCost, useHasKey, structured } from '../lib/ai';
import type { ProjectReview } from '../lib/aiSchemas';
import { fetchRepo, type RepoSnapshot } from '../lib/github';
import { PROJECT_REVIEW_SYSTEM } from '../lib/prompts';
import { addXp, update, useStore, type ProjectRecord, type StoredProjectReview } from '../lib/store';
import { Markdown } from './Markdown';

function reviewPrompt(project: ProjectBrief, rec: ProjectRecord, snap: RepoSnapshot): string {
  const parts = [
    `# Project brief: ${project.title}`,
    project.tagline,
    project.description,
    `Expected stack: ${project.stack.join(', ')}`,
    `Milestones:\n${project.milestones.map((m) => `- ${m.title}`).join('\n')}`,
    `ACCEPTANCE CRITERIA (check each one):\n${project.acceptance.map((a, i) => `${i + 1}. ${a}`).join('\n')}`,
    `Stretch goals (bonus, not required):\n${project.stretch.map((a) => `- ${a}`).join('\n')}`,
    rec.notes ? `Learner's notes to the reviewer:\n${rec.notes}` : '',
    `# Repository: ${snap.owner}/${snap.repo} (branch ${snap.branch}, commit ${snap.commit.slice(0, 7)})`,
    `Recent commit messages, newest first (${snap.commits.length}):\n${snap.commits.map((c) => `- ${c}`).join('\n')}`,
    `File tree (${snap.tree.length} entries):\n${snap.tree.map((t) => t.path).join('\n')}`,
    snap.omitted.length ? `Files NOT included because of size limits (don't penalize what you can't see):\n${snap.omitted.join('\n')}` : '',
    `# Files\n${snap.files.map((f) => `=== ${f.path} ===\n${f.content}`).join('\n\n')}`,
  ];
  return parts.filter(Boolean).join('\n\n');
}

const SEV_ORDER = { blocker: 0, major: 1, minor: 2, nit: 3 } as const;
const ACC_ICON = { met: '✓', partial: '◐', 'not-met': '✗' } as const;

export function ProjectReviewView({ review }: { review: ProjectReview }) {
  const findings = [...review.findings].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  return (
    <div className="ai-review">
      <div className={`verdict ${review.verdict === 'pass' ? 'pass' : 'fail'}`}>
        <b>{review.verdict === 'pass' ? 'Passed' : 'Needs work'}</b>
        <span>{Math.round(review.score)}/100</span>
      </div>
      <Markdown text={review.summary} />
      <div className="cat-grid">
        {review.categories.map((c) => (
          <div key={c.name} className="cat">
            <div className="row between small"><span>{c.name}</span><b>{c.score}/10</b></div>
            <div className="bar thin"><span style={{ width: `${c.score * 10}%` }} /></div>
            <div className="small muted">{c.notes}</div>
          </div>
        ))}
      </div>
      <div className="eyebrow">Acceptance criteria</div>
      <ul className="acceptance">
        {review.acceptance.map((a, i) => (
          <li key={i} className={`acc-${a.status}`}>
            <span className="acc-icon">{ACC_ICON[a.status]}</span>
            <span>
              <Markdown text={a.criterion} className="small" />
              <span className="small muted">{a.evidence}</span>
            </span>
          </li>
        ))}
      </ul>
      {findings.length > 0 && (
        <>
          <div className="eyebrow">Findings ({findings.length})</div>
          <ul className="findings">
            {findings.map((f, i) => (
              <li key={i} className={`sev-${f.severity}`}>
                <div>
                  <span className="sev">{f.severity}</span> <strong>{f.title}</strong>
                  <span className="small muted"> · {f.category}{f.file ? ` · ${f.file}` : ''}</span>
                </div>
                <Markdown text={f.detail} className="small" />
                <div className="small muted"><em>Why it matters:</em> {f.why}</div>
              </li>
            ))}
          </ul>
        </>
      )}
      {review.strengths.length > 0 && (
        <>
          <div className="eyebrow">Strengths</div>
          <ul className="small">{review.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
      {review.nextSteps.length > 0 && (
        <>
          <div className="eyebrow">Fix next</div>
          <ol className="small">{review.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol>
        </>
      )}
    </div>
  );
}

/** Fetch the repo, show the cost, run the review, store the result. */
export function ProjectReviewPanel({ project, rec, onPatch }: { project: ProjectBrief; rec: ProjectRecord; onPatch: (fn: (r: ProjectRecord) => void) => void }) {
  const keyReady = useHasKey();
  const model = useStore((s) => s.settings.model);
  const [snap, setSnap] = useState<RepoSnapshot | null>(null);
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showOld, setShowOld] = useState(false);
  const latest = rec.reviews?.[0];

  async function load() {
    setBusy(true);
    setError('');
    setSnap(null);
    try {
      setSnap(await fetchRepo(rec.repoUrl, setProgress));
    } catch (e) {
      setError((e as Error).message);
    }
    setProgress('');
    setBusy(false);
  }

  async function review() {
    if (!snap) return;
    setBusy(true);
    setError('');
    setProgress('Claude is reviewing your code — this can take a minute or two…');
    try {
      const { data } = await structured({
        system: PROJECT_REVIEW_SYSTEM,
        prompt: reviewPrompt(project, rec, snap),
        kind: 'project',
        maxTokens: 32000,
      });
      // A blocker always means "needs work", whatever the overall impression.
      const verdict: ProjectReview['verdict'] = data.findings.some((f) => f.severity === 'blocker') ? 'needs-work' : data.verdict;
      const stored: StoredProjectReview = { data: { ...data, verdict }, at: Date.now(), model, commit: snap.commit, files: snap.files.length };
      const firstPass = verdict === 'pass' && rec.status !== 'passed';
      onPatch((r) => {
        r.reviews = [stored, ...(r.reviews ?? [])].slice(0, 5);
        r.status = verdict === 'pass' ? 'passed' : 'needs-work';
      });
      if (firstPass) update((d) => addXp(d, 100));
      setSnap(null);
    } catch (e) {
      setError(e instanceof AiError ? e.message : String(e));
    }
    setProgress('');
    setBusy(false);
  }

  const unchanged = latest && snap && latest.commit === snap.commit;

  return (
    <section className="card ai-card">
      <h2>✦ Code review</h2>
      {latest && (
        <>
          <p className="small muted">
            Reviewed {new Date(latest.at).toLocaleString()} · commit {latest.commit.slice(0, 7)} · {latest.files} files
          </p>
          <ProjectReviewView review={latest.data} />
          {latest.data.verdict === 'pass' && (
            <p className="small">
              Added to your <Link to="/portfolio">portfolio</Link>.
            </p>
          )}
        </>
      )}

      {!keyReady ? (
        <p className="small muted">
          <Link to="/profile">Add your Claude API key</Link> to get a professional code review of this project.
        </p>
      ) : (
        <>
          <p className="small muted">
            Push your work to GitHub, then review it. Claude checks correctness, tests, readability, design, error
            handling, security, performance and repo hygiene against industry standards, and every acceptance criterion.
          </p>
          {!snap ? (
            <button type="button" className="btn primary" disabled={busy || !rec.repoUrl} onClick={load}>
              {busy ? 'Loading…' : latest ? 'Review my latest push' : 'Load my repo for review'}
            </button>
          ) : (
            <div className="card notice">
              <p className="small">
                <strong>{snap.owner}/{snap.repo}</strong> @ {snap.commit.slice(0, 7)} — {snap.files.length} files (
                {Math.round(snap.chars / 1000)}k characters)
                {snap.omitted.length ? `, ${snap.omitted.length} skipped for size` : ''}.
              </p>
              {unchanged && <p className="small warn-text">This is the same commit as your last review. Push your fixes first?</p>}
              <div className="row gap center-y wrap">
                <button type="button" className="btn primary" disabled={busy} onClick={review}>
                  {busy ? 'Reviewing…' : 'Start review'}
                </button>
                <span className="small muted">≈ {formatCost(estimateCost(snap.chars + 8000, 6000, model))}</span>
                <button type="button" className="btn ghost small" disabled={busy} onClick={() => setSnap(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          {!rec.repoUrl && <p className="small muted">Add your repository URL above first.</p>}
        </>
      )}
      {progress && <p className="small muted thinking">{progress}</p>}
      {error && <p className="small warn-text">{error}</p>}

      {(rec.reviews?.length ?? 0) > 1 && (
        <details open={showOld} onToggle={(e) => setShowOld((e.target as HTMLDetailsElement).open)}>
          <summary className="small">Earlier reviews</summary>
          <ul className="small">
            {rec.reviews!.slice(1).map((r) => (
              <li key={r.at}>
                {new Date(r.at).toLocaleDateString()} — {r.data.verdict === 'pass' ? 'passed' : 'needs work'}, {Math.round(r.data.score)}/100 (
                {r.commit.slice(0, 7)})
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
