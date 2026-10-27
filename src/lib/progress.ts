// Rules for what's unlocked, what's next, and LeetCode goals.
import { phases } from '../content';
import type { Lesson, Phase } from '../content/types';
import { problems, type Difficulty, type LcProblem } from '../data/leetcode150';
import { dayKey, weekKey, type State } from './store';

export const isLessonComplete = (s: State, id: string) => !!s.lessons[id];

export function phaseProgress(s: State, phase: Phase) {
  const done = phase.lessons.filter((l) => isLessonComplete(s, l.id)).length;
  return { done, total: phase.lessons.length, complete: phase.lessons.length > 0 && done === phase.lessons.length };
}

/**
 * A phase is open if it's the first one, the previous phase is finished,
 * or the learner chose to skip ahead to it.
 */
export function isPhaseUnlocked(s: State, phase: Phase): boolean {
  const i = phases.indexOf(phase);
  if (i <= 0) return true;
  if (s.unlockedPhases[phase.id]) return true;
  if (phase.lessons.some((l) => isLessonComplete(s, l.id))) return true;
  const prev = phases[i - 1];
  return phaseProgress(s, prev).complete;
}

/** Inside a phase, lessons go in order: lesson N opens when lesson N-1 is done or tested out. */
export function isLessonUnlocked(s: State, phase: Phase, lesson: Lesson): boolean {
  if (!isPhaseUnlocked(s, phase)) return false;
  const i = phase.lessons.indexOf(lesson);
  return i === 0 || isLessonComplete(s, phase.lessons[i - 1].id);
}

export function findLesson(id: string): { phase: Phase; lesson: Lesson; index: number } | null {
  for (const phase of phases) {
    const index = phase.lessons.findIndex((l) => l.id === id);
    if (index >= 0) return { phase, lesson: phase.lessons[index], index };
  }
  return null;
}

/** The next lesson to do: continue the last-touched phase, else the first unfinished unlocked lesson. */
export function nextLesson(s: State): { phase: Phase; lesson: Lesson } | null {
  const lastPhase = s.last ? findLesson(s.last.lessonId)?.phase : null;
  const order = lastPhase ? [lastPhase, ...phases.filter((p) => p !== lastPhase)] : phases;
  for (const phase of order) {
    if (!isPhaseUnlocked(s, phase)) continue;
    const lesson = phase.lessons.find((l) => !isLessonComplete(s, l.id));
    if (lesson) return { phase, lesson };
  }
  return null;
}

export const cardId = (lessonId: string, i: number) => `${lessonId}#${i}`;
export function cardById(id: string) {
  const [lessonId, i] = id.split('#');
  const found = findLesson(lessonId);
  const card = found?.lesson.cards[Number(i)];
  return card && found ? { ...card, lesson: found.lesson, phase: found.phase } : null;
}

// ---------- LeetCode ----------
export function solvedThisWeek(s: State, week = weekKey()): number {
  const slugs = new Set<string>();
  for (const e of Object.values(s.lcEvents)) {
    if (e.result === 'solved' && weekKey(new Date(e.at)) === week) slugs.add(e.slug);
  }
  return slugs.size;
}

/** Consecutive weeks (ending this week or last week) that hit the weekly goal. */
export function weeklyStreak(s: State): number {
  const goal = s.settings.weeklyLcGoal;
  let d = new Date();
  if (solvedThisWeek(s, weekKey(d)) < goal) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7);
  let n = 0;
  while (solvedThisWeek(s, weekKey(d)) >= goal) {
    n++;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7);
  }
  return n;
}

export const lcStatus = (s: State, slug: string) => s.lc[slug]?.status ?? 'todo';

/**
 * Today's problem: something marked "needs review" that's been resting at least 3 days,
 * then the coach's picks, otherwise the next unsolved problem in study-plan order. Stable for the whole day.
 */
export function pickDaily(s: State): string {
  const threeDaysAgo = Date.now() - 3 * 86400_000;
  const review = problems.find((p) => s.lc[p.slug]?.status === 'review' && s.lc[p.slug].at < threeDaysAgo);
  if (review) return review.slug;
  // The AI coach's picks come next (it chooses problems that fit current weak spots).
  const coachPick = s.coach?.data.leetcodePicks.find((slug) => !['solved', 'review'].includes(lcStatus(s, slug)));
  if (coachPick) return coachPick;
  const next = problems.find((p) => lcStatus(s, p.slug) !== 'solved');
  return (next ?? problems[0]).slug;
}
export const todayKey = () => dayKey();

export const SESSION_SHAPE: Record<Difficulty, { count: number; minutes: number }> = {
  Easy: { count: 3, minutes: 30 },
  Medium: { count: 2, minutes: 45 },
  Hard: { count: 1, minutes: 60 },
};

/** Pick unsolved problems of a difficulty, earliest in the study plan first, with a little variety. */
export function pickSession(s: State, difficulty: Difficulty): LcProblem[] {
  const { count } = SESSION_SHAPE[difficulty];
  const pool = problems.filter((p) => p.difficulty === difficulty);
  const unsolved = pool.filter((p) => lcStatus(s, p.slug) !== 'solved');
  const source = unsolved.length >= count ? unsolved : pool;
  // Take from the first few candidates so sessions follow the plan but don't always repeat.
  const window = source.slice(0, Math.max(count * 3, count));
  const picked: LcProblem[] = [];
  const bag = [...window];
  while (picked.length < count && bag.length) picked.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
  return picked.sort((a, b) => a.order - b.order);
}
