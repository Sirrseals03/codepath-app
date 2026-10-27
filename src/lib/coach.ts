// Builds the progress snapshot the AI coach plans from, and checks its answer against real ids.
import { phases } from '../content';
import { problems } from '../data/leetcode150';
import type { CoachPlan } from './aiSchemas';
import { cardById, isLessonUnlocked, lcStatus, solvedThisWeek } from './progress';
import { addDays, dayKey, dueCards, streak, weekKey, type State } from './store';

export function progressSnapshot(s: State): string {
  const out: string[] = [];
  const today = dayKey();
  out.push(`Today: ${today}. Day streak: ${streak(s)}. Daily XP goal: ${s.settings.dailyXpGoal}.`);
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today, -13 + i)).map((d) => `${d.slice(5)}:${s.days[d] ?? 0}`);
  out.push(`XP per day, last 14 days: ${last14.join(' ')}`);

  out.push('\n## Lessons (id | title | status | first-try score | notes)');
  for (const p of phases) {
    if (!p.lessons.length) {
      out.push(`Phase ${p.num} ${p.title}: not written yet (topics: ${p.outline?.join(', ')})`);
      continue;
    }
    out.push(`Phase ${p.num} ${p.title}${p.project ? ` (project id: ${p.project.id})` : ''}:`);
    for (const l of p.lessons) {
      const rec = s.lessons[l.id];
      const pos = s.lessonPos[l.id];
      const t = s.testOuts[l.id];
      const exIds = l.blocks.filter((b) => b.kind === 'exercise').map((b) => (b as { id: string }).id);
      const revealed = exIds.some((id) => s.exercises[id]?.revealed);
      const status = rec
        ? rec.status
        : pos
          ? 'in progress'
          : isLessonUnlocked(s, p, l)
            ? 'next up'
            : 'locked';
      const score = rec?.score ? `${rec.score[0]}/${rec.score[1]}` : '-';
      const notes = [
        t ? `test-out ${t.passed ? 'passed' : 'failed'} (${t.score}%)` : '',
        revealed ? 'revealed exercise solution' : '',
      ]
        .filter(Boolean)
        .join(', ');
      out.push(`- ${l.id} | ${l.title} | ${status} | ${score}${notes ? ` | ${notes}` : ''}`);
    }
  }

  const due = dueCards(s);
  const weak = Object.entries(s.cards)
    .filter(([, c]) => c.box === 0)
    .map(([id]) => cardById(id)?.lesson.title)
    .filter(Boolean);
  out.push(`\n## Flashcards: ${Object.keys(s.cards).length} total, ${due.length} due today, ${weak.length} in the "struggling" box${weak.length ? ` (from: ${[...new Set(weak)].join(', ')})` : ''}.`);

  out.push(`\n## LeetCode: weekly goal ${s.settings.weeklyLcGoal}.`);
  const weeks = [0, 7, 14, 21].map((n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return `${weekKey(d)}: ${solvedThisWeek(s, weekKey(d))}`;
  });
  out.push(`Solved per week (week starting): ${weeks.join(', ')}`);
  out.push('Problems (slug | difficulty | category | status | minutes spent):');
  for (const p of problems) {
    const r = s.lc[p.slug];
    out.push(`- ${p.slug} | ${p.difficulty} | ${p.category} | ${lcStatus(s, p.slug)}${r?.seconds ? ` | ${Math.round(r.seconds / 60)}` : ''}${r?.review ? ` | AI verdict: ${r.review.data.verdict}` : ''}`);
  }

  out.push('\n## Projects (id | title | status | milestones):');
  for (const p of phases) {
    if (!p.project) continue;
    const r = s.projects[p.project.id];
    const done = p.project.milestones.filter((m) => r?.milestones[m.id]).length;
    const last = r?.reviews?.[0];
    out.push(`- ${p.project.id} | ${p.project.title} | ${r?.status ?? 'not-started'} | ${done}/${p.project.milestones.length}${last ? ` | last review: ${last.data.verdict} ${last.data.score}/100` : ''}`);
  }

  if (s.coach) out.push(`\nPrevious plan (${new Date(s.coach.at).toLocaleDateString()}): "${s.coach.data.headline}"`);
  return out.join('\n');
}

const lessonIds = new Set(phases.flatMap((p) => p.lessons.map((l) => l.id)));
const projectIds = new Set(phases.flatMap((p) => (p.project ? [p.project.id] : [])));
const slugs = new Set(problems.map((p) => p.slug));

/** Drop anything that points at an id that doesn't exist. */
export function sanitizePlan(plan: CoachPlan): CoachPlan {
  return {
    ...plan,
    items: plan.items.filter((i) => {
      if (i.kind === 'lesson' || i.kind === 'redo-lesson') return lessonIds.has(i.ref);
      if (i.kind === 'leetcode') return slugs.has(i.ref);
      if (i.kind === 'project') return projectIds.has(i.ref);
      return true;
    }),
    leetcodePicks: plan.leetcodePicks.filter((x) => slugs.has(x)),
  };
}

export function itemLink(kind: CoachPlan['items'][number]['kind'], ref: string): string {
  if (kind === 'lesson' || kind === 'redo-lesson') return `/lesson/${ref}`;
  if (kind === 'leetcode') return `/leetcode/p/${ref}`;
  if (kind === 'project') return `/projects/${ref}`;
  return '/review';
}

export function itemDone(s: State, kind: CoachPlan['items'][number]['kind'], ref: string, planAt: number): boolean {
  if (kind === 'lesson') return !!s.lessons[ref];
  if (kind === 'redo-lesson') return (s.lessons[ref]?.at ?? 0) > planAt;
  if (kind === 'leetcode') return ['solved', 'review'].includes(lcStatus(s, ref)) && (s.lc[ref]?.at ?? 0) > planAt;
  if (kind === 'project') return s.projects[ref]?.status === 'passed';
  return false;
}
