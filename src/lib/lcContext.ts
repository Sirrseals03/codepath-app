// Text description of a LeetCode attempt, shared by the tutor chat, solution review and session debrief.
import { bySlug, leetcodeUrl } from '../data/leetcode150';
import { describeRun, getLastRun } from './lastRun';
import { getState, type LcRecord } from './store';

const LANG_NAME = { python: 'Python', javascript: 'JavaScript', java: 'Java' } as const;

/** Everything about the learner's attempt, as text for Claude. */
export function problemContext(slug: string): string {
  const p = bySlug.get(slug)!;
  const r: Partial<LcRecord> = getState().lc[slug] ?? {};
  const mins = Math.round((r.seconds ?? 0) / 60);
  return [
    `LeetCode ${p.num}. ${p.title} (${p.difficulty}) — study-plan category: ${p.category}. ${leetcodeUrl(slug)}`,
    `Status: ${r.status ?? 'todo'}; attempts: ${r.attempts ?? 0}; time spent: ${mins} min.`,
    r.notes ? `My notes:\n${r.notes}` : '',
    `My code (${LANG_NAME[r.lang ?? 'python']}):\n\`\`\`${r.lang ?? 'python'}\n${r.code ?? '(none yet)'}\n\`\`\``,
    r.tests ? `My test calls:\n\`\`\`\n${r.tests}\n\`\`\`` : '',
    `Last run:\n${describeRun(getLastRun(`lc:${slug}`))}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
