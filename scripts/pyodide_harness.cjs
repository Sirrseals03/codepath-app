// Runs the same checks as py_harness.py inside Pyodide — the exact Python the app uses in the
// browser — so lessons can't rely on anything browser Python lacks. Reads jobs JSON on stdin.
const fs = require('node:fs');
const path = require('node:path');

require(path.join(__dirname, '../public/pyodide/pyodide.js'));

(async () => {
  const input = fs.readFileSync(0, 'utf8');
  const py = await globalThis.loadPyodide({ indexURL: path.join(__dirname, '../public/pyodide/') + '/' });
  // Load the harness as a module (not __main__) so its stdin-reading entry point doesn't run.
  const ns = py.toPy({ __name__: 'py_harness', __jobs_json: input });
  py.runPython(fs.readFileSync(path.join(__dirname, 'py_harness.py'), 'utf8'), { globals: ns });
  const out = py.runPython('json.dumps(run_jobs(json.loads(__jobs_json)))', { globals: ns });
  process.stdout.write(out);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
