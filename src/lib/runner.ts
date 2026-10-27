// Runs learner code on the device: Python via Pyodide, JavaScript in a sandboxed worker.
import type { ExerciseTest, RunLang } from '../content/types';

export interface TestResult {
  name: string;
  pass: boolean;
  error?: string;
}
export interface RunResult {
  ok: boolean;
  stdout: string;
  error?: string;
  timedOut?: boolean;
  results?: TestResult[];
}

const TIMEOUT_MS: Record<RunLang, number> = { python: 10_000, javascript: 4_000 };
const base = import.meta.env.BASE_URL;

type Pending = { resolve: (r: RunResult) => void; timer?: number };

class WorkerHost {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private pending = new Map<number, Pending>();
  private nextId = 1;
  private lang: RunLang;
  private url: string;
  private needsReady: boolean;

  constructor(lang: RunLang, url: string, needsReady: boolean) {
    this.lang = lang;
    this.url = url;
    this.needsReady = needsReady;
  }

  /** Start the worker early (Python takes a few seconds to load the first time). */
  warm(): Promise<void> {
    if (this.ready) return this.ready;
    const w = new Worker(this.url);
    this.worker = w;
    this.ready = new Promise((resolve, reject) => {
      if (!this.needsReady) resolve();
      w.addEventListener('message', (e: MessageEvent) => {
        const d = e.data;
        if (d.type === 'ready') return resolve();
        if (d.type === 'fatal') return reject(new Error(d.error));
        const p = this.pending.get(d.id);
        if (!p) return;
        clearTimeout(p.timer);
        this.pending.delete(d.id);
        p.resolve({ ok: d.ok, stdout: d.stdout ?? '', error: d.error, results: d.results });
      });
      w.addEventListener('error', (e) => reject(new Error(e.message || 'Worker failed to start')));
    });
    this.ready.catch(() => this.reset());
    return this.ready;
  }

  private reset() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }

  async exec(mode: 'run' | 'test', code: string, tests: ExerciseTest[] = [], stdin = ''): Promise<RunResult> {
    try {
      await this.warm();
    } catch (e) {
      return { ok: false, stdout: '', error: `Could not start ${this.lang}: ${(e as Error).message}` };
    }
    const id = this.nextId++;
    return new Promise((resolve) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id);
        this.reset(); // the only way to stop an infinite loop
        resolve({
          ok: false,
          stdout: '',
          timedOut: true,
          error: `Stopped after ${TIMEOUT_MS[this.lang] / 1000}s. Is there an infinite loop?`,
        });
      }, TIMEOUT_MS[this.lang]);
      this.pending.set(id, { resolve, timer });
      this.worker!.postMessage({ id, mode, code, tests, stdin });
    });
  }
}

const hosts: Record<RunLang, WorkerHost> = {
  python: new WorkerHost('python', `${base}workers/py-worker.js`, true),
  javascript: new WorkerHost('javascript', `${base}workers/js-worker.js`, false),
};

export const warm = (lang: RunLang) => hosts[lang].warm().catch(() => {});
export const run = (lang: RunLang, code: string, stdin?: string) => hosts[lang].exec('run', code, [], stdin);
export const runTests = (lang: RunLang, code: string, tests: ExerciseTest[]) => hosts[lang].exec('test', code, tests);

export const isRunnable = (lang: string): lang is RunLang => lang === 'python' || lang === 'javascript';
