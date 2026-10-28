/**
 * Checks every lesson: structure, and that code answers are actually correct.
 *   - predict blocks: runs the code, the marked option must equal the real output (and no other option may).
 *   - exercises: the solution must pass every test; the starter must fail at least one.
 * Python checks run twice: in the local python3 and in Pyodide (the browser Python the app uses).
 * JavaScript checks use node:vm.
 */
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Block, ExerciseBlock, Lesson, Phase, PredictBlock, QuestionBlock } from '../src/content/types.ts';

// Usage: tsx scripts/validate-content.ts            -> all phases
//        tsx scripts/validate-content.ts a.ts b.ts  -> only these lesson files (default export = Lesson)
//        add --no-pyodide to skip the (slower) browser-Python pass
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
let phases: Phase[];
if (files.length) {
  const lessons: Lesson[] = [];
  for (const f of files) lessons.push((await import(pathToFileURL(path.resolve(f)).href)).default);
  phases = [{ id: 'selected', num: -1, title: 'selected files', goal: '', lessons }];
} else {
  phases = (await import('../src/content/index.ts')).phases;
}

const errors: string[] = [];
const warn: string[] = [];
const err = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

type Job =
  | { type: 'predict'; where: string; block: PredictBlock }
  | { type: 'runs'; where: string; code: string }
  | { type: 'exercise'; where: string; block: ExerciseBlock; code: string; expect: 'pass' | 'fail-some' };

const pyJobs: Job[] = [];
const jsJobs: Job[] = [];
const ids = new Set<string>();

function checkQuestion(where: string, b: QuestionBlock) {
  if (b.kind === 'fill') {
    if (!b.accept.length) err(where, 'fill has no accepted answers');
    if (!b.explain) err(where, 'missing explain');
    return;
  }
  if (b.options.length < 2 || b.options.length > 5) err(where, `needs 2-5 options, has ${b.options.length}`);
  if (b.answer < 0 || b.answer >= b.options.length) err(where, `answer index ${b.answer} out of range`);
  if (new Set(b.options).size !== b.options.length) err(where, 'duplicate options');
  if (!b.explain) err(where, 'missing explain');
  if (b.kind === 'predict') (b.lang === 'python' ? pyJobs : jsJobs).push({ type: 'predict', where, block: b });
}

function checkExercise(where: string, b: ExerciseBlock) {
  if (ids.has(b.id)) err(where, `duplicate exercise id ${b.id}`);
  ids.add(b.id);
  if (!b.tests.length) err(where, 'exercise has no tests');
  if (!b.hints.length) err(where, 'exercise has no hints');
  const q = b.lang === 'python' ? pyJobs : jsJobs;
  q.push({ type: 'exercise', where: where + ' [solution]', block: b, code: b.solution, expect: 'pass' });
  q.push({ type: 'exercise', where: where + ' [starter]', block: b, code: b.starter, expect: 'fail-some' });
}

function checkBlock(where: string, b: Block) {
  if (b.kind === 'text') {
    if (!b.md.trim()) err(where, 'empty text');
  } else if (b.kind === 'code') {
    if (!b.code.trim()) err(where, 'empty code');
    // Examples with a Run button must actually run in browser Python.
    if (b.lang === 'python' && b.run !== false) pyJobs.push({ type: 'runs', where, code: b.code });
  } else if (b.kind === 'exercise') checkExercise(where, b);
  else checkQuestion(where, b);
}

for (const phase of phases) {
  for (const lesson of phase.lessons) {
    const L = `${phase.id}/${lesson.id}`;
    if (ids.has(lesson.id)) err(L, 'duplicate lesson id');
    ids.add(lesson.id);
    if (lesson.minutes < 5 || lesson.minutes > 20) err(L, `minutes ${lesson.minutes} not in 5-20`);
    const last = lesson.blocks[lesson.blocks.length - 1];
    if (last?.kind !== 'exercise') err(L, 'lesson must end with a coding exercise');
    const qCount = lesson.blocks.filter((b) => ['predict', 'mcq', 'fill'].includes(b.kind)).length;
    if (qCount < 3) err(L, `only ${qCount} checkpoint questions (need >= 3)`);
    if (lesson.cards.length < 3) err(L, 'needs >= 3 flashcards');
    lesson.blocks.forEach((b, i) => checkBlock(`${L} block ${i} (${b.kind})`, b));
    if (lesson.test.questions.length < 6) err(L, 'test-out needs >= 6 questions');
    lesson.test.questions.forEach((b, i) => checkQuestion(`${L} test q${i}`, b));
    checkExercise(`${L} test exercise`, lesson.test.exercise);
  }
  if (phase.project) {
    const p = phase.project;
    if (!p.milestones.length || !p.acceptance.length) err(phase.id, 'project needs milestones and acceptance criteria');
  }
}

const norm = (s: string) => s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();

function judge(job: Job, res: { ok: boolean; stdout?: string; error?: string; tests?: boolean[] }) {
  if (job.type === 'runs') {
    if (!res.ok) err(job.where, `runnable example raised ${res.error} (fix it, or mark the block run: false)`);
    return;
  }
  if (job.type === 'predict') {
    if (!res.ok) return err(job.where, `code raised: ${res.error}`);
    const actual = norm(res.stdout!);
    const marked = norm(job.block.options[job.block.answer]);
    if (actual !== marked) err(job.where, `marked answer ${JSON.stringify(marked)} but real output is ${JSON.stringify(actual)}`);
    job.block.options.forEach((o, i) => {
      if (i !== job.block.answer && norm(o) === actual) err(job.where, `option ${i} also equals the real output`);
    });
    return;
  }
  if (!res.ok) {
    if (job.expect === 'pass') err(job.where, res.error!);
    return;
  }
  const t = res.tests!;
  if (job.expect === 'pass') {
    t.forEach((ok, i) => !ok && err(job.where, `fails test "${job.block.tests[i].name}"`));
  } else if (t.every(Boolean)) {
    err(job.where, 'starter code already passes every test');
  }
}

// --- Python ---
if (pyJobs.length) {
  const payload = pyJobs.map((j) =>
    j.type === 'predict'
      ? { type: 'predict', code: j.block.code }
      : j.type === 'runs'
        ? { type: 'predict', code: j.code }
        : { type: 'exercise', code: j.code, tests: j.block.tests.map((t) => t.code) },
  );
  const p = spawnSync('python3', ['-I', 'scripts/py_harness.py'], { input: JSON.stringify(payload), encoding: 'utf8', timeout: 120_000 });
  if (p.status !== 0) {
    console.error(p.stderr);
    process.exit(2);
  }
  const results = JSON.parse(p.stdout);
  pyJobs.forEach((j, i) => judge(j, results[i]));

  // Same checks inside Pyodide, the Python the app actually runs in the browser.
  // Catches anything browser Python lacks (e.g. hashlib.pbkdf2_hmac, sqlite3, threads).
  if (!process.argv.includes('--no-pyodide')) {
    const b = spawnSync('node', ['scripts/pyodide_harness.cjs'], {
      input: JSON.stringify(payload),
      encoding: 'utf8',
      timeout: 600_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    if (b.status !== 0) {
      console.error(b.stderr);
      process.exit(2);
    }
    const browser = JSON.parse(b.stdout);
    pyJobs.forEach((j, i) => judge({ ...j, where: `${j.where} [browser Python]` } as Job, browser[i]));
  }
}

// --- JavaScript ---
function runJs(code: string, ctx: vm.Context) {
  vm.runInContext(code, ctx, { timeout: 2000 });
}
for (const j of jsJobs) {
  const out: string[] = [];
  const fmt = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));
  const ctx = vm.createContext({
    console: { log: (...a: unknown[]) => out.push(a.map(fmt).join(' ')) },
    assert: (c: unknown, m?: string) => {
      if (!c) throw new Error('Assertion failed: ' + (m ?? ''));
    },
  });
  if (j.type === 'predict') {
    try {
      runJs(j.block.code, ctx);
      judge(j, { ok: true, stdout: out.join('\n') });
    } catch (e) {
      judge(j, { ok: false, error: String(e) });
    }
  } else {
    try {
      runJs(j.code, ctx);
    } catch (e) {
      judge(j, { ok: false, error: String(e) });
      continue;
    }
    const tests = j.block.tests.map((t) => {
      try {
        runJs(t.code, ctx);
        return true;
      } catch {
        return false;
      }
    });
    judge(j, { ok: true, tests });
  }
}

const lessonCount = phases.reduce((n, p) => n + p.lessons.length, 0);
console.log(`Checked ${phases.length} phases, ${lessonCount} lessons, ${pyJobs.length} Python + ${jsJobs.length} JS code checks.`);
warn.forEach((w) => console.warn('warn:', w));
if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  errors.forEach((e) => console.error(' - ' + e));
  process.exit(1);
}
console.log('All content checks passed.');
