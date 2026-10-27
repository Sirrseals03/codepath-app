import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { leetcodeStats, passedProjects, portfolioHtml, skillList } from '../lib/portfolio';
import { getState, update, useStore, type PortfolioProfile } from '../lib/store';

const FIELDS: { key: keyof PortfolioProfile; label: string; placeholder: string; type?: string }[] = [
  { key: 'name', label: 'Name', placeholder: 'Jordan Smith' },
  { key: 'headline', label: 'Headline', placeholder: 'Aspiring Software Engineer · Python & Java' },
  { key: 'location', label: 'Location', placeholder: 'City, Country' },
  { key: 'email', label: 'Email', placeholder: 'you@example.com', type: 'email' },
  { key: 'github', label: 'GitHub', placeholder: 'https://github.com/you' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/you' },
];

export function Portfolio() {
  const s = useStore((st) => st);
  const prof = s.settings.profile;
  const projects = passedProjects(s);
  const lc = leetcodeStats(s);
  const skills = skillList(s);
  const frame = useRef<HTMLIFrameElement>(null);

  const setProfile = (patch: Partial<PortfolioProfile>) =>
    update((d) => void (d.settings = { ...d.settings, profile: { ...d.settings.profile, ...patch }, at: Date.now() }));

  function download() {
    const blob = new Blob([portfolioHtml(getState())], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(prof.name || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-portfolio.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function printPdf() {
    const f = frame.current;
    if (!f) return;
    f.srcdoc = portfolioHtml(getState());
    f.onload = () => f.contentWindow?.print();
  }

  return (
    <div className="page">
      <h1>Portfolio</h1>
      <p className="muted">
        Every project that passes code review is added here automatically, using the review's description and highlights.
        Download it as a website you can host (GitHub Pages works), or save it as a PDF.
      </p>
      <div className="stats">
        <div className="stat"><b>{projects.length}</b><span>projects</span></div>
        <div className="stat"><b>{lc.total}</b><span>LeetCode solved</span></div>
        <div className="stat"><b>{skills.length}</b><span>skills</span></div>
      </div>

      {projects.length === 0 ? (
        <div className="card">
          <h3>Your first project goes here</h3>
          <p className="muted">Build the Phase 0 project, push it to GitHub and pass its code review.</p>
          <Link className="btn primary" to="/projects">See projects</Link>
        </div>
      ) : (
        projects.map(({ brief, repoUrl, review }) => (
          <article key={brief.id} className="card">
            <div className="row between center-y">
              <h3>{brief.title}</h3>
              <span className="pill ok">{Math.round(review.data.score)}/100</span>
            </div>
            <p><strong>{review.data.portfolio.headline}</strong></p>
            <p className="small">{review.data.portfolio.description}</p>
            <ul className="small">{review.data.portfolio.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
            <div className="row gap small wrap">{brief.stack.map((t) => <span key={t} className="tag">{t}</span>)}</div>
            <a className="small" href={repoUrl} target="_blank" rel="noopener">{repoUrl}</a>
          </article>
        ))
      )}

      {skills.length > 0 && (
        <section className="card">
          <div className="eyebrow">Skills shown</div>
          <div className="row gap small wrap">{skills.map((t) => <span key={t} className="tag soft">{t}</span>)}</div>
        </section>
      )}

      <section className="card">
        <h2>Your details</h2>
        <p className="small muted">Shown at the top of the downloaded portfolio.</p>
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="small muted" htmlFor={`pf-${f.key}`}>{f.label}</label>
            <input
              id={`pf-${f.key}`}
              className="input"
              type={f.type ?? 'text'}
              value={prof[f.key]}
              placeholder={f.placeholder}
              autoCapitalize={f.key === 'name' || f.key === 'headline' || f.key === 'location' ? 'words' : 'off'}
              onChange={(e) => setProfile({ [f.key]: e.target.value })}
            />
          </div>
        ))}
        <label className="small muted" htmlFor="pf-about">About (2-3 sentences)</label>
        <textarea
          id="pf-about"
          className="input notes"
          rows={3}
          value={prof.about}
          placeholder="What you're building toward and what you enjoy working on."
          onChange={(e) => setProfile({ about: e.target.value })}
        />
      </section>

      <div className="row gap wrap">
        <button className="btn primary" type="button" onClick={download}>Download website (.html)</button>
        <button className="btn" type="button" onClick={printPdf}>Save as PDF</button>
      </div>
      <p className="small muted">
        On iPhone: tap <em>Save as PDF</em>, then in the print sheet tap Share → Save to Files. Or open the downloaded .html
        file and use Share → Print.
      </p>
      <iframe ref={frame} title="Portfolio print preview" className="print-frame" />
    </div>
  );
}
