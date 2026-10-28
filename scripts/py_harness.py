"""Runs Python checks for the content validator. Reads jobs JSON on stdin, writes results JSON.

Also loaded inside Pyodide by pyodide_harness.cjs, which calls run_jobs() directly."""
import contextlib
import io
import json
import sys


def run(code, ns):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(compile(code, "<exec>", "exec"), ns)
    return buf.getvalue()


def run_jobs(jobs):
    results = []
    for job in jobs:
        if job["type"] == "predict":
            try:
                out = run(job["code"], {"__name__": "__main__"})
                results.append({"ok": True, "stdout": out})
            except Exception as e:  # noqa: BLE001
                results.append({"ok": False, "error": f"{type(e).__name__}: {e}"})
        else:  # exercise: run code then each test, report per-test pass/fail
            ns = {"__name__": "__main__"}
            try:
                run(job["code"], ns)
            except Exception as e:  # noqa: BLE001
                results.append({"ok": False, "error": f"code raised {type(e).__name__}: {e}", "tests": []})
                continue
            tests = []
            for t in job["tests"]:
                try:
                    run(t, ns)
                    tests.append(True)
                except Exception:  # noqa: BLE001
                    tests.append(False)
            results.append({"ok": True, "tests": tests})
    return results


if __name__ == "__main__":
    json.dump(run_jobs(json.load(sys.stdin)), sys.stdout)
