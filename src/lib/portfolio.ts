// Builds the downloadable portfolio: one self-contained HTML file you can host anywhere or print to PDF.
import { phases } from '../content';
import type { ProjectBrief } from '../content/types';
import { problems, type Difficulty } from '../data/leetcode150';
import { escapeHtml as esc } from './markdown';
import { lcStatus, phaseProgress } from './progress';
import type { State, StoredProjectReview } from './store';

export interface PortfolioProject {
  brief: ProjectBrief;
  repoUrl: string;
  review: StoredProjectReview;
}

export function passedProjects(s: State): PortfolioProject[] {
  return phases.flatMap((p) => {
    if (!p.project) return [];
    const rec = s.projects[p.project.id];
    const review = rec?.reviews?.find((r) => r.data.verdict === 'pass');
    return rec?.status === 'passed' && review ? [{ brief: p.project, repoUrl: rec.repoUrl, review }] : [];
  });
}

export function leetcodeStats(s: State) {
  const solved = problems.filter((p) => ['solved', 'review'].includes(lcStatus(s, p.slug)));
  const by = (d: Difficulty) => solved.filter((p) => p.difficulty === d).length;
  const patterns = [...new Set(solved.map((p) => p.category))];
  return { total: solved.length, easy: by('Easy'), medium: by('Medium'), hard: by('Hard'), patterns };
}

export function skillList(s: State): string[] {
  const skills = new Set<string>();
  for (const p of passedProjects(s)) {
    p.brief.stack.forEach((x) => skills.add(x));
    p.brief.skills.forEach((x) => skills.add(x));
  }
  for (const p of phases) if (p.lessons.length && phaseProgress(s, p).complete) skills.add(p.title.replace(/,.*$/, ''));
  if (leetcodeStats(s).total >= 10) skills.add('Data structures & algorithms');
  return [...skills];
}

const link = (href: string, label: string) =>
  href ? `<a href="${esc(href.startsWith('http') || href.startsWith('mailto:') ? href : `https://${href}`)}">${esc(label)}</a>` : '';

export function portfolioHtml(s: State): string {
  const prof = s.settings.profile;
  const projects = passedProjects(s);
  const lc = leetcodeStats(s);
  const skills = skillList(s);
  const name = prof.name || 'Your Name';
  const contact = [
    prof.email ? link(`mailto:${prof.email}`, prof.email) : '',
    prof.github ? link(prof.github, 'GitHub') : '',
    prof.linkedin ? link(prof.linkedin, 'LinkedIn') : '',
    prof.location ? esc(prof.location) : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const projectHtml = projects
    .map(
      ({ brief, repoUrl, review }) => `
    <article class="project">
      <h3>${esc(brief.title)}</h3>
      <p class="headline">${esc(review.data.portfolio.headline)}</p>
      <p>${esc(review.data.portfolio.description)}</p>
      <ul>${review.data.portfolio.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      <div class="tags">${brief.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <p class="links">${link(repoUrl, 'View the code →')}<span class="score">Code review: ${Math.round(review.data.score)}/100</span></p>
    </article>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)} — Portfolio</title>
<meta name="description" content="${esc(prof.headline)}">
<style>
  :root { --text:#161a26; --muted:#5f6678; --accent:#4f46e5; --bg:#fff; --soft:#f3f4f8; --border:#e2e5ee; }
  @media (prefers-color-scheme: dark) { :root { --text:#e8eaf1; --muted:#9aa1b4; --accent:#8b85ff; --bg:#0d1017; --soft:#161a24; --border:#2a3040; } }
  * { box-sizing: border-box; }
  body { margin:0; font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; color:var(--text); background:var(--bg); }
  main { max-width: 860px; margin: 0 auto; padding: 48px 20px; }
  h1 { font-size: 2.4rem; margin: 0; letter-spacing: -0.02em; }
  h2 { margin: 48px 0 16px; font-size: 1.3rem; border-bottom: 2px solid var(--accent); display: inline-block; padding-bottom: 4px; }
  h3 { margin: 0 0 4px; }
  a { color: var(--accent); }
  .role { font-size: 1.2rem; color: var(--muted); margin: 4px 0 8px; }
  .contact { color: var(--muted); }
  .project { border: 1px solid var(--border); border-radius: 14px; padding: 20px; margin-bottom: 16px; background: var(--soft); break-inside: avoid; }
  .headline { font-weight: 600; margin: 0 0 8px; }
  .tags span, .skills span { display: inline-block; font-size: .8rem; padding: 2px 10px; border-radius: 999px; background: var(--bg); border: 1px solid var(--border); margin: 0 6px 6px 0; }
  .links { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin: 8px 0 0; }
  .score { color: var(--muted); font-size: .9rem; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .stat { background: var(--soft); border: 1px solid var(--border); border-radius: 12px; padding: 14px; text-align: center; }
  .stat b { display: block; font-size: 1.6rem; }
  .stat span { color: var(--muted); font-size: .85rem; }
  footer { margin-top: 56px; color: var(--muted); font-size: .85rem; }
  @media (max-width: 600px) { .stats { grid-template-columns: repeat(2, 1fr); } h1 { font-size: 1.9rem; } }
  @media print { main { padding: 0; } h2 { margin-top: 24px; } a { color: inherit; } }
</style>
</head>
<body>
<main>
  <header>
    <h1>${esc(name)}</h1>
    <p class="role">${esc(prof.headline)}</p>
    ${contact ? `<p class="contact">${contact}</p>` : ''}
  </header>
  ${prof.about ? `<section><h2>About</h2><p>${esc(prof.about)}</p></section>` : ''}
  <section>
    <h2>Projects</h2>
    ${projectHtml || '<p class="contact">Projects will appear here as they pass code review.</p>'}
  </section>
  <section>
    <h2>Problem solving</h2>
    <div class="stats">
      <div class="stat"><b>${lc.total}</b><span>LeetCode Top 150 solved</span></div>
      <div class="stat"><b>${lc.easy}</b><span>Easy</span></div>
      <div class="stat"><b>${lc.medium}</b><span>Medium</span></div>
      <div class="stat"><b>${lc.hard}</b><span>Hard</span></div>
    </div>
    ${lc.patterns.length ? `<p class="contact">Patterns practised: ${lc.patterns.map(esc).join(', ')}</p>` : ''}
  </section>
  ${skills.length ? `<section><h2>Skills</h2><div class="skills">${skills.map((x) => `<span>${esc(x)}</span>`).join('')}</div></section>` : ''}
  <footer>Updated ${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</footer>
</main>
</body>
</html>`;
}
