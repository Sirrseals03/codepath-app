import { Link, useParams } from 'react-router-dom';
import { Markdown } from '../components/Markdown';
import { phases } from '../content';
import type { ProjectBrief } from '../content/types';
import { update, useStore, type ProjectRecord } from '../lib/store';

const allProjects = phases.flatMap((p) => (p.project ? [{ phase: p, project: p.project }] : []));

const blank = (): ProjectRecord => ({ status: 'not-started', milestones: {}, repoUrl: '', notes: '', startedAt: Date.now(), at: Date.now() });

function patch(id: string, fn: (r: ProjectRecord) => void) {
  update((d) => {
    const r = d.projects[id] ?? blank();
    fn(r);
    r.at = Date.now();
    d.projects[id] = r;
  });
}

const STATUS_LABEL: Record<ProjectRecord['status'], string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  submitted: 'Submitted for review',
  passed: 'Passed',
  'needs-work': 'Needs work',
};

export function Projects() {
  const s = useStore((st) => st);
  const upcoming = phases.filter((p) => !p.project && p.num > 0);
  return (
    <div className="page">
      <h1>Projects</h1>
      <p className="muted">
        Portfolio projects you build on your PC and push to GitHub. Each one ends with a code review against professional
        standards, and passed projects go straight into your portfolio.
      </p>
      <div className="list">
        {allProjects.map(({ phase, project }) => {
          const rec = s.projects[project.id];
          const done = project.milestones.filter((m) => rec?.milestones[m.id]).length;
          return (
            <Link key={project.id} to={`/projects/${project.id}`} className="card">
              <div className="eyebrow">Phase {phase.num} · {phase.title}</div>
              <h3>{project.title}</h3>
              <p className="small muted">{project.tagline}</p>
              <div className="row gap small wrap">
                {project.stack.map((t) => <span key={t} className="tag">{t}</span>)}
              </div>
              <div className="bar thin"><span style={{ width: `${(done / project.milestones.length) * 100}%` }} /></div>
              <div className="small muted">{STATUS_LABEL[rec?.status ?? 'not-started']} · {done}/{project.milestones.length} milestones</div>
            </Link>
          );
        })}
        {upcoming.map((p) => (
          <div key={p.id} className="card locked">
            <div className="eyebrow">Phase {p.num} · {p.title}</div>
            <h3>Project coming with this phase</h3>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectView() {
  const { projectId } = useParams();
  const found = allProjects.find((x) => x.project.id === projectId);
  const rec = useStore((s) => (projectId ? s.projects[projectId] : undefined)) ?? blank();
  if (!found) return <div className="page"><p>Project not found.</p></div>;
  const { phase, project } = found as { phase: (typeof phases)[number]; project: ProjectBrief };
  const done = project.milestones.filter((m) => rec.milestones[m.id]).length;
  const validRepo = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(rec.repoUrl.trim());

  return (
    <div className="page">
      <Link to="/projects" className="back">← Projects</Link>
      <div className="eyebrow">Phase {phase.num} project · best on PC</div>
      <h1>{project.title}</h1>
      <p className="muted">{project.tagline}</p>
      <div className="row gap small wrap">
        {project.stack.map((t) => <span key={t} className="tag">{t}</span>)}
      </div>

      <section className="card">
        <Markdown text={project.description} />
        <div className="eyebrow">Skills you'll show</div>
        <div className="row gap small wrap">{project.skills.map((t) => <span key={t} className="tag soft">{t}</span>)}</div>
      </section>

      <section className="card">
        <div className="row between">
          <h2>Milestones</h2>
          <span className="small muted">{done}/{project.milestones.length}</span>
        </div>
        <div className="bar thin"><span style={{ width: `${(done / project.milestones.length) * 100}%` }} /></div>
        <ol className="milestones">
          {project.milestones.map((m) => (
            <li key={m.id} className={rec.milestones[m.id] ? 'done' : ''}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!rec.milestones[m.id]}
                  onChange={(e) =>
                    patch(project.id, (r) => {
                      r.milestones[m.id] = e.target.checked;
                      if (r.status === 'not-started') r.status = 'in-progress';
                    })
                  }
                />
                <strong>{m.title}</strong>
              </label>
              <Markdown text={m.detail} className="small" />
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2>Acceptance criteria</h2>
        <p className="small muted">The review checks these. Treat them like a ticket at work.</p>
        <ul>{project.acceptance.map((a) => <li key={a}><Markdown text={a} /></li>)}</ul>
        <h3>Stretch goals</h3>
        <ul>{project.stretch.map((a) => <li key={a}><Markdown text={a} /></li>)}</ul>
      </section>

      <section className="card">
        <h2>Submit</h2>
        <label className="small muted" htmlFor="repo">GitHub repository URL</label>
        <input
          id="repo"
          className="input mono"
          placeholder="https://github.com/you/expense-tracker"
          value={rec.repoUrl}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(e) => patch(project.id, (r) => void (r.repoUrl = e.target.value))}
        />
        {rec.repoUrl && !validRepo && <p className="small warn-text">That doesn't look like a GitHub repo URL.</p>}
        <label className="small muted" htmlFor="pnotes">Notes for yourself / the reviewer</label>
        <textarea
          id="pnotes"
          className="input notes"
          rows={3}
          value={rec.notes}
          onChange={(e) => patch(project.id, (r) => void (r.notes = e.target.value))}
        />
        <button className="btn primary" type="button" disabled>
          Request code review
        </button>
        <p className="small muted">
          AI code review (correctness, tests, readability, design, error handling, security, repo hygiene) switches on with
          the AI update. Your milestones and repo link are saved and synced in the meantime.
        </p>
      </section>
    </div>
  );
}
