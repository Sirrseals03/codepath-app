// Remembers the latest test run per exercise so the AI tutor can see what failed.
import type { RunResult } from './runner';

const runs = new Map<string, RunResult>();
export const setLastRun = (exerciseId: string, r: RunResult) => runs.set(exerciseId, r);
export const getLastRun = (exerciseId: string) => runs.get(exerciseId);

export function describeRun(r: RunResult | undefined): string {
  if (!r) return 'Not run yet.';
  const lines: string[] = [];
  if (r.error) lines.push(`Error:\n${r.error}`);
  if (r.stdout) lines.push(`Printed output:\n${r.stdout.slice(0, 1500)}`);
  if (r.results?.length) lines.push(r.results.map((t) => `${t.pass ? 'PASS' : 'FAIL'}: ${t.name}${t.error ? ` — ${t.error}` : ''}`).join('\n'));
  return lines.join('\n\n') || 'Ran with no output.';
}
