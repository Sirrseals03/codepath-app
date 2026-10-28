// App state. Saved on the device first (localStorage); cloud sync merges it across devices.
import { useSyncExternalStore } from 'react';
import type { CoachPlan, LcReview, ProjectReview } from './aiSchemas';

const KEY = 'codepath:state:v1';

export type LessonStatus = 'done' | 'tested-out';
export type LcStatus = 'todo' | 'attempted' | 'solved' | 'review';
export type ProjectStatus = 'not-started' | 'in-progress' | 'submitted' | 'passed' | 'needs-work';

export interface LessonRecord {
  status: LessonStatus;
  at: number;
  score?: [number, number]; // first-try correct, total questions
}
export interface ExerciseRecord {
  code: string;
  passed: boolean;
  revealed?: boolean;
  at: number;
}
export interface CardRecord {
  box: number;
  due: string; // YYYY-MM-DD
  at: number;
}
export interface LcRecord {
  status: LcStatus;
  lang: 'python' | 'javascript' | 'java';
  code: string;
  tests: string;
  notes: string;
  attempts: number;
  seconds: number; // time spent
  solvedAt?: number;
  review?: { data: LcReview; at: number; model: string };
  at: number;
}
export interface LcEvent {
  id: string;
  slug: string;
  result: 'solved' | 'attempted';
  at: number;
}
export interface Session {
  id: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  slugs: string[];
  minutes: number;
  startedAt: number;
  endedAt?: number;
  debrief?: string;
  at: number;
}
export interface ProjectRecord {
  status: ProjectStatus;
  milestones: Record<string, boolean>;
  repoUrl: string;
  notes: string;
  startedAt: number;
  reviews?: StoredProjectReview[];
  at: number;
}
export interface StoredProjectReview {
  data: ProjectReview;
  at: number;
  model: string;
  commit: string;
  files: number;
}
export interface PortfolioProfile {
  name: string;
  headline: string;
  location: string;
  email: string;
  github: string;
  linkedin: string;
  about: string;
}
export interface TestOutRecord {
  passed: boolean;
  score: number; // 0-100
  at: number;
}
export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  dailyXpGoal: number;
  weeklyLcGoal: number;
  model: string;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  profile: PortfolioProfile;
  at: number;
}

export interface State {
  v: 1;
  /** Bumped by "reset progress"; when devices disagree, the newer epoch wins outright. */
  epoch: number;
  days: Record<string, number>; // date -> xp earned
  lessons: Record<string, LessonRecord>;
  lessonPos: Record<string, { step: number; correct: number; asked: number; at: number }>;
  exercises: Record<string, ExerciseRecord>;
  testOuts: Record<string, TestOutRecord>;
  unlockedPhases: Record<string, number>; // phases the learner chose to jump to
  cards: Record<string, CardRecord>;
  lc: Record<string, LcRecord>;
  lcEvents: Record<string, LcEvent>;
  sessions: Record<string, Session>;
  daily: { date: string; slug: string; at: number } | null;
  projects: Record<string, ProjectRecord>;
  last: { lessonId: string; at: number } | null;
  coach: { data: CoachPlan; at: number; model: string } | null;
  aiUsage: Record<string, { requests: number; cost: number; at: number }>; // by YYYY-MM
  settings: Settings;
}

export const defaultSettings = (): Settings => ({
  theme: 'auto',
  dailyXpGoal: 60,
  weeklyLcGoal: 3,
  model: 'claude-sonnet-5-5',
  effort: 'high',
  profile: { name: '', headline: 'Aspiring Software Engineer', location: '', email: '', github: '', linkedin: '', about: '' },
  at: 0,
});

export function freshState(): State {
  return {
    v: 1,
    epoch: 0,
    days: {},
    lessons: {},
    lessonPos: {},
    exercises: {},
    testOuts: {},
    unlockedPhases: {},
    cards: {},
    lc: {},
    lcEvents: {},
    sessions: {},
    daily: null,
    projects: {},
    last: null,
    coach: null,
    aiUsage: {},
    settings: defaultSettings(),
  };
}

// ---------- dates ----------
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
/** Monday of the week containing `d`, as YYYY-MM-DD. */
export function weekKey(d = new Date()): string {
  const day = (d.getDay() + 6) % 7; // Monday = 0
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - day));
}

// ---------- store core ----------
let state: State = load();
const listeners = new Set<() => void>();
const changeHooks = new Set<(s: State) => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch {
    /* storage unavailable or corrupt: start fresh */
  }
  return freshState();
}

export function normalize(s: Partial<State>): State {
  const f = freshState();
  const settings = { ...f.settings, ...(s.settings || {}) };
  settings.profile = { ...f.settings.profile, ...(s.settings?.profile || {}) };
  return { ...f, ...s, settings } as State;
}

let saveTimer: number | undefined;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* quota or private mode */
    }
  }, 200);
}
window.addEventListener('pagehide', () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
});

export const getState = () => state;

/** Apply a change. `fromSync` avoids echoing remote updates back to the cloud. */
export function update(fn: (draft: State) => void, fromSync = false) {
  const next = structuredClone(state);
  fn(next);
  state = next;
  persist();
  listeners.forEach((l) => l());
  if (!fromSync) changeHooks.forEach((h) => h(state));
}
export function replaceState(s: State, fromSync = true) {
  update((d) => Object.assign(d, s), fromSync);
}

export function onLocalChange(fn: (s: State) => void) {
  changeHooks.add(fn);
  return () => changeHooks.delete(fn);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

// ---------- XP & streak ----------
export const totalXp = (s: State) => Object.values(s.days).reduce((a, b) => a + b, 0);
export const xpToday = (s: State) => s.days[dayKey()] || 0;

export function addXp(d: State, n: number) {
  const t = dayKey();
  d.days[t] = (d.days[t] || 0) + n;
}

export function streak(s: State): number {
  let d = dayKey();
  if (!s.days[d]) d = addDays(d, -1); // today isn't lost until it's over
  let n = 0;
  while (s.days[d]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

// ---------- flashcards (Leitner boxes) ----------
const INTERVALS = [0, 1, 3, 7, 16, 35, 80];

export function addCards(d: State, ids: string[]) {
  for (const id of ids) if (!d.cards[id]) d.cards[id] = { box: 0, due: dayKey(), at: Date.now() };
}
export function dueCards(s: State): string[] {
  const t = dayKey();
  return Object.entries(s.cards)
    .filter(([, c]) => c.due <= t)
    .map(([id]) => id);
}
export function gradeCard(d: State, id: string, grade: 0 | 1 | 2) {
  const c = d.cards[id] || { box: 0 };
  const box = grade === 0 ? 0 : Math.min(INTERVALS.length - 1, c.box + grade);
  d.cards[id] = { box, due: addDays(dayKey(), grade === 0 ? 0 : INTERVALS[box]), at: Date.now() };
}

// ---------- merge (for sync across devices) ----------
type Stamped = { at: number };
function mergeRecords<T extends Stamped>(a: Record<string, T>, b: Record<string, T>): Record<string, T> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || (v?.at ?? 0) > (out[k]?.at ?? 0)) out[k] = v;
  return out;
}
const newer = <T extends Stamped | null>(a: T, b: T): T => ((b?.at ?? 0) > (a?.at ?? 0) ? b : a);

/** Combine progress from two devices without losing work from either. */
export function merge(a: State, b: State): State {
  if ((a.epoch ?? 0) !== (b.epoch ?? 0)) return (a.epoch ?? 0) > (b.epoch ?? 0) ? a : b;
  const days = { ...a.days };
  for (const [k, v] of Object.entries(b.days)) days[k] = Math.max(days[k] || 0, v);
  const lessons = mergeRecords(a.lessons, b.lessons);
  const unlockedPhases = { ...a.unlockedPhases };
  for (const [k, v] of Object.entries(b.unlockedPhases)) unlockedPhases[k] = Math.max(unlockedPhases[k] || 0, v);
  return {
    v: 1,
    epoch: a.epoch ?? 0,
    days,
    lessons,
    lessonPos: mergeRecords(a.lessonPos, b.lessonPos),
    exercises: mergeRecords(a.exercises, b.exercises),
    testOuts: mergeRecords(a.testOuts, b.testOuts),
    unlockedPhases,
    cards: mergeRecords(a.cards, b.cards),
    lc: mergeRecords(a.lc, b.lc),
    lcEvents: { ...a.lcEvents, ...b.lcEvents },
    sessions: mergeRecords(a.sessions, b.sessions),
    daily: newer(a.daily, b.daily),
    projects: mergeRecords(a.projects, b.projects),
    last: newer(a.last, b.last),
    coach: newer(a.coach, b.coach),
    aiUsage: mergeRecords(a.aiUsage, b.aiUsage),
    settings: newer(a.settings, b.settings),
  };
}

// ---------- backup ----------
export function exportBackup(): string {
  return JSON.stringify({ app: 'codepath', v: 1, exportedAt: new Date().toISOString(), state }, null, 2);
}
export function importBackup(text: string) {
  const data = JSON.parse(text);
  if (data?.app !== 'codepath' || !data.state) throw new Error('This is not a CodePath backup file.');
  replaceState(merge(state, normalize(data.state)), false);
}
export function resetAll() {
  replaceState({ ...freshState(), epoch: Date.now() }, false);
}

/** JSON with sorted keys, so two equal states always serialize the same way. */
export function stableStringify(v: unknown): string {
  return JSON.stringify(v, (_k, val) =>
    val && typeof val === 'object' && !Array.isArray(val)
      ? Object.fromEntries(Object.entries(val).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : val,
  );
}

// ---------- account secrets (Claude API key, GitHub token) ----------
// Kept out of the synced progress state (and out of backups). When signed in, sync.ts copies them
// to the user's own Firestore document, so they're set up once and work on every device.
export type SecretName = 'anthropicKey' | 'githubToken';
const SECRET_STORAGE: Record<SecretName, string> = {
  anthropicKey: 'codepath:anthropic-key',
  githubToken: 'codepath:github-token',
};
type SecretListener = (name: SecretName, fromSync: boolean) => void;
const secretListeners = new Set<SecretListener>();

export function getSecret(name: SecretName): string {
  try {
    return localStorage.getItem(SECRET_STORAGE[name]) || '';
  } catch {
    return '';
  }
}

/** When this device last changed the secret (a pre-existing value counts as very old). */
export function secretAt(name: SecretName): number {
  try {
    const at = Number(localStorage.getItem(SECRET_STORAGE[name] + ':at'));
    return at || (getSecret(name) ? 1 : 0);
  } catch {
    return 0;
  }
}

export function setSecret(name: SecretName, value: string, opts: { at?: number; fromSync?: boolean } = {}) {
  try {
    if (value) localStorage.setItem(SECRET_STORAGE[name], value);
    else localStorage.removeItem(SECRET_STORAGE[name]);
    localStorage.setItem(SECRET_STORAGE[name] + ':at', String(opts.at ?? Date.now()));
  } catch {
    /* storage unavailable */
  }
  secretListeners.forEach((l) => l(name, !!opts.fromSync));
}

export function onSecretChange(fn: SecretListener) {
  secretListeners.add(fn);
  return () => secretListeners.delete(fn);
}

/** Re-renders when a secret changes (typed here or arriving from another device). */
export function useSecret(name: SecretName): string {
  return useSyncExternalStore(
    (l) => onSecretChange(() => l()),
    () => getSecret(name),
  );
}

export const getApiKey = () => getSecret('anthropicKey');
export const setApiKey = (k: string) => setSecret('anthropicKey', k);
export const getGithubToken = () => getSecret('githubToken');
export const setGithubToken = (k: string) => setSecret('githubToken', k);

const SYNC_SECRETS = 'codepath:sync-secrets';
/** Whether this device copies its secrets to the signed-in account (on by default). */
export function secretSyncEnabled(): boolean {
  try {
    return localStorage.getItem(SYNC_SECRETS) !== '0';
  } catch {
    return true;
  }
}
export function setSecretSyncEnabled(on: boolean) {
  try {
    localStorage.setItem(SYNC_SECRETS, on ? '1' : '0');
  } catch {
    /* ignore */
  }
  secretListeners.forEach((l) => l('anthropicKey', false));
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
