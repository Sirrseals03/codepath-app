import { Link } from 'react-router-dom';
import { phases } from '../content';
import { problems } from '../data/leetcode150';
import { lcStatus } from '../lib/progress';
import { useStore } from '../lib/store';

export function Portfolio() {
  const s = useStore((st) => st);
  const passed = phases.flatMap((p) => (p.project && s.projects[p.project.id]?.status === 'passed' ? [p.project] : []));
  const solved = problems.filter((p) => ['solved', 'review'].includes(lcStatus(s, p.slug))).length;
  const lessons = Object.keys(s.lessons).length;

  return (
    <div className="page">
      <h1>Portfolio</h1>
      <p className="muted">
        Every project that passes review lands here automatically, with its stack, skills and review highlights. You'll be
        able to download it as a ready-to-host website or a PDF.
      </p>
      <div className="stats">
        <div className="stat"><b>{passed.length}</b><span>projects</span></div>
        <div className="stat"><b>{solved}</b><span>LeetCode solved</span></div>
        <div className="stat"><b>{lessons}</b><span>lessons done</span></div>
      </div>
      {passed.length === 0 ? (
        <div className="card">
          <h3>Your first project goes here</h3>
          <p className="muted">Start with the Phase 0 project: your developer profile and first repo.</p>
          <Link className="btn primary" to="/projects">See projects</Link>
        </div>
      ) : (
        passed.map((p) => (
          <div key={p.id} className="card">
            <h3>{p.title}</h3>
            <p className="muted">{p.tagline}</p>
            <a href={s.projects[p.id].repoUrl} target="_blank" rel="noopener">{s.projects[p.id].repoUrl}</a>
          </div>
        ))
      )}
      <button className="btn" type="button" disabled>Download portfolio (coming with project reviews)</button>
    </div>
  );
}
