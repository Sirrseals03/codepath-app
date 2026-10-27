// Runs Python (Pyodide, bundled in /pyodide) off the main thread so a stuck loop can be killed.
importScripts('../pyodide/pyodide.js');

let pyodide = null;
const ready = (async () => {
  pyodide = await loadPyodide({ indexURL: new URL('../pyodide/', self.location).href });
  postMessage({ type: 'ready' });
})().catch((e) => postMessage({ type: 'fatal', error: String(e) }));

function cleanTraceback(msg) {
  // Drop Pyodide's internal frames; keep the part about the learner's code.
  const lines = String(msg).trimEnd().split('\n');
  const start = lines.findIndex((l) => l.includes('File "<exec>"'));
  if (start < 0) return lines.filter((l) => !l.includes('/lib/python') && !l.includes('_pyodide')).join('\n').trim();
  return ['Traceback (most recent call last):', ...lines.slice(start)].join('\n').trim();
}

function lastLine(msg) {
  const lines = String(msg).trimEnd().split('\n');
  return lines[lines.length - 1];
}

onmessage = async (e) => {
  const { id, mode, code, tests, stdin } = e.data;
  await ready;
  const out = [];
  pyodide.setStdout({ batched: (s) => out.push(s) });
  pyodide.setStderr({ batched: (s) => out.push(s) });
  const inputLines = (stdin || '').split('\n');
  pyodide.setStdin({ stdin: () => (inputLines.length ? inputLines.shift() : null) });
  const ns = pyodide.globals.get('dict')();
  try {
    try {
      await pyodide.runPythonAsync(code, { globals: ns });
    } catch (err) {
      postMessage({ id, ok: false, stdout: out.join('\n'), error: cleanTraceback(err.message), results: [] });
      return;
    }
    if (mode !== 'test') {
      postMessage({ id, ok: true, stdout: out.join('\n') });
      return;
    }
    const stdout = out.join('\n');
    const results = [];
    for (const t of tests) {
      try {
        await pyodide.runPythonAsync(t.code, { globals: ns });
        results.push({ name: t.name, pass: true });
      } catch (err) {
        const last = lastLine(err.message);
        results.push({ name: t.name, pass: false, error: last === 'AssertionError' ? 'Assertion failed' : last });
      }
    }
    postMessage({ id, ok: true, stdout, results });
  } finally {
    ns.destroy();
  }
};
