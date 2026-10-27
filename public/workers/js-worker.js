// Runs JavaScript in an isolated worker and captures console output.
const fmt = (v) => {
  if (typeof v === 'string') return v;
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (typeof v === 'function') return `[Function: ${v.name || 'anonymous'}]`;
  if (v === undefined) return 'undefined';
  try {
    if (v instanceof Map) return `Map(${v.size}) ${JSON.stringify([...v])}`;
    if (v instanceof Set) return `Set(${v.size}) ${JSON.stringify([...v])}`;
    return JSON.stringify(v, null, 0) ?? String(v);
  } catch {
    return String(v);
  }
};

// Track timers so output from setTimeout callbacks is captured before we report.
let pending = 0;
let idle = null;
const realSetTimeout = self.setTimeout.bind(self);
const realClearTimeout = self.clearTimeout.bind(self);
const live = new Set();
self.setTimeout = (fn, ms, ...args) => {
  pending++;
  const t = realSetTimeout(() => {
    live.delete(t);
    pending--;
    try {
      fn(...args);
    } finally {
      if (pending === 0 && idle) idle();
    }
  }, ms);
  live.add(t);
  return t;
};
self.clearTimeout = (t) => {
  if (live.delete(t)) {
    pending--;
    if (pending === 0 && idle) idle();
  }
  realClearTimeout(t);
};
self.setInterval = () => {
  throw new Error('setInterval is disabled here - use setTimeout instead');
};

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

async function exec(code, out) {
  const log = (...args) => out.push(args.map(fmt).join(' '));
  self.console = { log, info: log, warn: log, error: log, table: log };
  const assert = (cond, msg) => {
    if (!cond) throw new Error('Assertion failed' + (msg ? ': ' + msg : ''));
  };
  await new AsyncFunction('assert', '"use strict";\n' + code)(assert);
  // Wait for timers the code started (the page kills this worker after a timeout).
  if (pending > 0) await new Promise((r) => (idle = r));
  await new Promise((r) => realSetTimeout(r, 0));
}

const errText = (err) => `${err?.name || 'Error'}: ${err?.message ?? err}`;

onmessage = async (e) => {
  const { id, mode, code, tests } = e.data;
  const out = [];
  try {
    await exec(code, out);
  } catch (err) {
    postMessage({ id, ok: false, stdout: out.join('\n'), error: errText(err), results: [] });
    return;
  }
  if (mode !== 'test') {
    postMessage({ id, ok: true, stdout: out.join('\n') });
    return;
  }
  const results = [];
  for (const t of tests) {
    try {
      await exec(code + '\n;\n' + t.code, []);
      results.push({ name: t.name, pass: true });
    } catch (err) {
      results.push({ name: t.name, pass: false, error: errText(err) });
    }
  }
  postMessage({ id, ok: true, stdout: out.join('\n'), results });
};
