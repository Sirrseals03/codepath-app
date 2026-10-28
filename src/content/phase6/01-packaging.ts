import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-packaging',
  title: 'Packaging a Python project',
  minutes: 17,
  summary:
    'src layout, imports that work everywhere, pyproject.toml, dependencies vs dev tools, lock files, console scripts and semantic versioning.',
  blocks: [
    { kind: 'text', md: md`
      ## From scripts to a package
      A script runs from one folder on one laptop. A **package** can be installed into any
      environment - a teammate's Mac, a CI runner, a Docker image - and imported the same way
      everywhere. Professional Python projects are packages, even when they are web apps
      nobody will ever \`pip install\` from PyPI.
    ` },
    { kind: 'text', md: md`
      ## What \`import\` actually does
      \`import shop.tax\` makes Python:
      1. Look in \`sys.modules\` (a cache). If \`shop.tax\` is there, reuse it.
      2. Otherwise walk \`sys.path\` (a list of folders) in order, looking for a folder \`shop\`.
      3. Run \`shop/__init__.py\` once, then run \`shop/tax.py\` once, and cache both.

      A folder with an \`__init__.py\` is a **package**; each \`.py\` file is a **module**.
      Most "ModuleNotFoundError" bugs mean: the folder holding your package is not on \`sys.path\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import sys
        from pathlib import Path

        pkg = Path("/tmp/p6demo/src/shop")
        pkg.mkdir(parents=True, exist_ok=True)
        (pkg / "__init__.py").write_text("print('init shop')")
        (pkg / "tax.py").write_text("RATE = 0.2")
        sys.path.insert(0, "/tmp/p6demo/src")
        for name in ("shop", "shop.tax"):  # fresh re-runs
            sys.modules.pop(name, None)

        import shop.tax
        from shop import tax
        print(tax.RATE)
      `,
      options: [
        'init shop\n0.2',
        'init shop\ninit shop\n0.2',
        '0.2',
        'ModuleNotFoundError: No module named \'shop\'',
      ],
      answer: 0,
      explain:
        'Adding `/tmp/p6demo/src` to `sys.path` lets Python find the `shop` folder. A module body runs only on the *first* import; the second import is served from the `sys.modules` cache, so "init shop" prints once. That is also why module-level side effects (connecting to a DB at import time) are a bad idea.' },
    { kind: 'text', md: md`
      ## The src layout
      Most modern projects put the package one level down, in \`src/\`. Tests live outside it.
    ` },
    { kind: 'code', lang: 'text', code: md`
      taskapi/
        pyproject.toml       # one config file
        README.md
        src/
          taskapi/
            __init__.py
            main.py          # FastAPI app
            models.py
            cli.py
        tests/
          test_models.py
    ` },
    { kind: 'text', md: md`
      Why the extra folder? With the package at the repo root, \`import taskapi\` in your tests
      silently imports the *folder next to you*, not the installed package. Forget to include a
      file in the package and tests still pass - then production breaks. With \`src/\`, nothing is
      importable until you **install** the project, so tests run against what users really get.
    ` },
    { kind: 'mcq', q: 'What is the main benefit of the `src/` layout?',
      options: [
        'Python can only import packages that live in a folder called src',
        'Code is not importable until the project is installed, so tests exercise the installed package instead of whatever folder you happen to run from',
        'It makes imports faster',
        'It hides the source code from users',
      ],
      answer: 1,
      explain:
        'Python does not care about the name `src`; the point is that the folder is *not* on `sys.path` by accident. You install the project (usually in editable mode), so imports behave the same on your Mac, in CI and inside Docker.' },
    { kind: 'text', md: md`
      ## Imports that work everywhere
      - Use **absolute imports** from the package root: \`from taskapi.models import Task\`.
      - Run code as a module: \`python -m taskapi.main\`, not \`python src/taskapi/main.py\`.
        Running a file directly puts *its folder* on \`sys.path\` and breaks package imports
        ("attempted relative import with no known parent package").
      - Keep \`__init__.py\` small: a version string, maybe re-exports. No heavy work.
    ` },
    { kind: 'mcq',
      q: 'In the src layout above, how should `src/taskapi/routes.py` import the `Task` class from `models.py`?',
      options: [
        '`from models import Task`',
        '`from taskapi.models import Task`',
        '`from src.taskapi.models import Task`',
        '`sys.path.append("..")` and then `import models`',
      ],
      answer: 1,
      explain:
        'Import from the package root, exactly as users of the installed package would. `from models import Task` only works when `src/taskapi` itself happens to be on `sys.path` (running a file directly), and `src.taskapi` bakes the repo folder layout into your imports, which breaks once the package is installed.' },
    { kind: 'text', md: md`
      ## pyproject.toml
      One standard file (PEP 621) describes the project: its name, version, dependencies, how to
      build it, and settings for tools like pytest, ruff and mypy.
    ` },
    { kind: 'code', lang: 'toml', code: md`
      [build-system]
      requires = ["hatchling"]
      build-backend = "hatchling.build"

      [project]
      name = "taskapi"
      version = "0.3.1"
      description = "Task manager REST API"
      readme = "README.md"
      requires-python = ">=3.12"
      dependencies = [
          "fastapi>=0.115,<1.0",
          "uvicorn[standard]>=0.30",
          "pydantic-settings>=2.4",
      ]

      [project.optional-dependencies]
      dev = ["pytest>=8", "pytest-cov", "ruff", "mypy"]

      [project.scripts]
      taskapi = "taskapi.cli:main"

      [tool.pytest.ini_options]
      testpaths = ["tests"]
    ` },
    { kind: 'text', md: md`
      - \`[build-system]\` says which tool turns your source into an installable wheel.
      - \`dependencies\` are what the app needs **to run** - they ship to production.
      - \`dev\` extras are what developers need **to work** - test runners, linters, type checkers.
        They never belong in the production image.

      Install your project into the active venv in **editable** mode (code changes apply
      without reinstalling), with the dev extras:
    ` },
    { kind: 'code', lang: 'bash', code: md`
      python3 -m venv .venv
      source .venv/bin/activate
      pip install -e ".[dev]"   # quotes matter in zsh!
    ` },
    { kind: 'fill',
      q: 'Type the pip command that installs the current project in editable mode with its `dev` extras, safe to paste into zsh:',
      accept: [
        'pip install -e ".[dev]"',
        "pip install -e '.[dev]'",
        'pip3 install -e ".[dev]"',
        "pip3 install -e '.[dev]'",
        'python -m pip install -e ".[dev]"',
        "python -m pip install -e '.[dev]'",
        'python3 -m pip install -e ".[dev]"',
        "python3 -m pip install -e '.[dev]'",
        'pip install --editable ".[dev]"',
        "pip install --editable '.[dev]'",
        'pip install -e .\\[dev\\]',
      ],
      placeholder: 'pip install ...',
      explain:
        '`-e` (editable) links the venv to your source folder, `.` is the current project and `[dev]` selects the extra. Without quotes, zsh (the macOS shell) treats `[dev]` as a filename pattern and fails with "no matches found".' },
    { kind: 'text', md: md`
      ## Ranges, pins and lock files
      \`fastapi>=0.115,<1.0\` is a **range**: "any version in here should work". But a range
      resolves to whatever is newest *today*, including every transitive dependency
      (FastAPI pulls in Starlette, Pydantic, ...). Monday's install and Tuesday's can differ.

      A **lock file** records the exact version of *every* package, direct and transitive.
      Apps commit it and install from it everywhere: laptop, CI, Docker.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      # pip-tools: compile ranges into exact pins
      pip install pip-tools
      pip-compile -o requirements.lock pyproject.toml
      pip-compile --extra dev -o requirements-dev.lock \
        pyproject.toml
      pip install -r requirements-dev.lock

      # uv (fast, increasingly the team default)
      uv lock          # writes uv.lock
      uv sync          # makes .venv match it exactly
    ` },
    { kind: 'text', md: md`
      > Rule of thumb: **applications** pin everything with a lock file. **Libraries** (code other
      > projects install) declare ranges only, so they don't fight with their users' other packages.
      > Upgrades become a deliberate, reviewed PR (\`pip-compile --upgrade\`, \`uv lock --upgrade\`),
      > often opened by a bot like Dependabot or Renovate.
    ` },
    { kind: 'mcq',
      q: 'CI passed on Monday and fails on Tuesday with an error inside Starlette. Nobody changed any code, and pyproject.toml says `fastapi>=0.115,<1.0`. Most likely cause and fix?',
      options: [
        'GitHub Actions is flaky; re-run until it passes',
        'A new release of a transitive dependency was installed; commit a lock file and install from it in CI',
        'Pin `fastapi==0.115.0` in pyproject.toml and nothing else',
        'Delete the range so pip picks the best version',
      ],
      answer: 1,
      explain:
        'Ranges resolve to the newest matching versions at install time - including packages you never listed. A lock file pins the whole tree so every install is identical. Pinning only FastAPI still leaves Starlette and friends floating, and re-running hides the problem instead of fixing it.' },
    { kind: 'text', md: md`
      ## Virtual environments, revisited
      A venv is just a folder: \`pyvenv.cfg\` (which Python it came from), \`bin/python\` (a link to
      that Python) and its own \`site-packages\`. **Activating** only puts \`.venv/bin\` first on
      your \`PATH\`, so \`python\` and \`pip\` mean the venv's copies. You can skip activation
      and call \`.venv/bin/python\` directly - CI scripts and Dockerfiles often do.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import sys

      print(sys.prefix)        # where this Python lives
      print(sys.base_prefix)   # the Python it was made from
      print("in a venv:", sys.prefix != sys.base_prefix)
    ` },
    { kind: 'text', md: md`
      ## Console scripts
      \`[project.scripts]\` turns a function into a terminal command. \`taskapi = "taskapi.cli:main"\`
      means: on install, create an executable \`.venv/bin/taskapi\` that imports \`taskapi.cli\` and
      calls \`main()\`. Give \`main\` an optional \`argv\` so tests can call it directly.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import argparse

        def main(argv=None):
            parser = argparse.ArgumentParser(prog="taskapi")
            parser.add_argument("--port", type=int, default=8000)
            args = parser.parse_args(argv)  # None -> sys.argv
            kind = type(args.port).__name__
            print(f"port={args.port} ({kind})")
            return 0                        # exit code

        code = main(["--port", "9000"])     # how a test calls it
        print("exit code", code)
      `,
      options: [
        'port=9000 (str)\nexit code 0',
        'port=9000 (int)\nexit code 0',
        'port=8000 (int)\nexit code 0',
        'port=9000 (int)\nexit code None',
      ],
      answer: 1,
      explain:
        'Passing a list as `argv` lets a test drive the CLI without touching `sys.argv`; `type=int` converts the "9000" string. The console script wrapper passes `main()`\'s return value to `sys.exit`, so 0 means success to the shell and to CI.' },
    { kind: 'text', md: md`
      ## Semantic versioning
      Versions like \`2.4.1\` are **MAJOR.MINOR.PATCH**:
      - **PATCH** (2.4.1 -> 2.4.2): bug fixes only.
      - **MINOR** (2.4.1 -> 2.5.0): new features, backwards compatible.
      - **MAJOR** (2.4.1 -> 3.0.0): breaking changes - users may need to change their code.

      Before 1.0.0, anything may change. Pre-releases look like \`3.0.0rc1\` in Python.
      Constraints you will read daily: \`>=1.2,<2.0\` (a range), \`==1.4.*\` (any 1.4.x) and
      \`~=1.4.2\` ("compatible release": \`>=1.4.2,<1.5.0\`).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print("1.10.0" > "1.9.0")
        print((1, 10, 0) > (1, 9, 0))
      `,
      options: ['True\nTrue', 'False\nTrue', 'False\nFalse', 'True\nFalse'],
      answer: 1,
      explain:
        'Strings compare character by character: at the third character "1" < "9", so "1.10.0" counts as *smaller*. Tuples of ints compare element by element numerically: 10 > 9. To compare versions, split them into integers first.' },
    { kind: 'mcq',
      q: 'Your library is at 2.3.1. You add a new optional keyword argument (old calls still work) and fix a bug. What is the next version?',
      options: ['2.3.2', '2.4.0', '3.0.0', '2.3.1.1'],
      answer: 1,
      explain:
        'A new backwards-compatible feature bumps MINOR and resets PATCH: 2.4.0. 2.3.2 would tell users "only fixes", hiding the new feature; 3.0.0 would scare them into thinking something broke.' },
    { kind: 'exercise', id: 'p6-packaging-ex', lang: 'python',
      prompt: md`
        Your deploy script must refuse to ship if a dependency is outside its allowed range.
        Write two functions:

        **\`parse_version(text)\`** returns a tuple of three ints.
        - \`"1.2.3"\` -> \`(1, 2, 3)\`; missing parts are 0: \`"2.0"\` -> \`(2, 0, 0)\`, \`"4"\` -> \`(4, 0, 0)\`.
        - Ignore surrounding spaces. Anything else (\`"1.x"\`, \`""\`, \`"1.2.3.4"\`, \`"v1.2"\`)
          raises \`ValueError\`.

        **\`satisfies(version, constraint)\`** returns True if the version meets *every*
        comma-separated clause, e.g. \`">=1.2,<2.0"\`.
        - Operators: \`>=\`, \`<=\`, \`>\`, \`<\`, \`==\`, \`!=\`. Spaces around parts are allowed.
        - An empty constraint allows everything. An unknown operator raises \`ValueError\`.
      `,
      starter: md`
        def parse_version(text):
            return tuple(text.split("."))


        def satisfies(version, constraint):
            low, high = constraint.split(",")
            return low[2:] <= version < high[1:]
      `,
      solution: md`
        import operator

        OPS = {
            ">=": operator.ge, "<=": operator.le,
            "==": operator.eq, "!=": operator.ne,
            ">": operator.gt, "<": operator.lt,
        }


        def parse_version(text):
            parts = text.strip().split(".")
            if len(parts) > 3 or not all(p.isdigit() for p in parts):
                raise ValueError(f"invalid version: {text!r}")
            nums = [int(p) for p in parts] + [0, 0]
            return tuple(nums[:3])


        def satisfies(version, constraint):
            v = parse_version(version)
            for clause in constraint.split(","):
                clause = clause.strip()
                if not clause:
                    continue
                # two-char operators first, or ">=" looks like ">"
                for op in (">=", "<=", "==", "!=", ">", "<"):
                    if clause.startswith(op):
                        target = parse_version(clause[len(op):])
                        if not OPS[op](v, target):
                            return False
                        break
                else:
                    raise ValueError(f"bad clause: {clause!r}")
            return True
      `,
      tests: [
        { name: 'parse full and short versions', code: md`
          assert parse_version("1.2.3") == (1, 2, 3), parse_version("1.2.3")
          assert parse_version("2.0") == (2, 0, 0)
          assert parse_version(" 4 ") == (4, 0, 0)
        ` },
        { name: 'parse rejects bad input', code: md`
          for bad in ["1.x", "", "1.2.3.4", "v1.2"]:
              try:
                  parse_version(bad)
              except ValueError:
                  continue
              raise AssertionError(f"{bad!r} should raise ValueError")
        ` },
        { name: 'inside and outside a range', code: md`
          assert satisfies("1.4.0", ">=1.2,<2.0") is True
          assert satisfies("1.2", ">=1.2,<2.0") is True, "lower bound is inclusive"
          assert satisfies("2.0.0", ">=1.2,<2.0") is False, "upper bound is exclusive"
          assert satisfies("1.1.9", ">=1.2,<2.0") is False
        ` },
        { name: 'compares numbers, not strings', code: md`
          assert satisfies("1.10.0", ">1.9") is True, "1.10.0 is newer than 1.9"
          assert satisfies("1.9.0", "<1.10") is True
        ` },
        { name: '== and != with short forms', code: md`
          assert satisfies("1.2", "==1.2.0") is True
          assert satisfies("1.5.0", "!=1.5") is False
          assert satisfies("1.5.1", "!=1.5") is True
        ` },
        { name: 'spaces and empty constraint', code: md`
          assert satisfies("1.3.0", " >= 1.2 , < 2 ") is True
          assert satisfies("0.0.1", "") is True
        ` },
        { name: 'unknown operator raises', code: md`
          try:
              satisfies("1.0.0", "~>1.0")
          except ValueError:
              pass
          else:
              raise AssertionError("~>1.0 should raise ValueError")
        ` },
      ],
      hints: [
        'Turn every version into a tuple of 3 ints first; then Python compares tuples numerically for you.',
        'parse_version: strip, split on ".", check 1-3 parts that are all digits, convert, then pad with zeros (e.g. append [0, 0] and slice [:3]).',
        'satisfies: split the constraint on ",", strip each clause, and check the operator with startswith - try ">=" before ">" or the longer operator is never found. The operator module (operator.ge, ...) or a dict of lambdas maps text to a comparison.',
      ] },
  ],
  cards: [
    { front: 'Why use the src/ layout?', back: 'The package is not importable by accident from the repo root, so tests run against the installed package (`pip install -e .`).' },
    { front: 'dependencies vs dev dependencies?', back: 'dependencies: needed to run the app (ship to production). Dev: pytest, ruff, mypy... needed only to work on it.' },
    { front: 'Range vs lock file?', back: 'pyproject.toml declares ranges (`>=0.115,<1.0`); the lock file pins the exact version of every package, transitive ones included. Apps commit the lock.' },
    { front: 'What does `[project.scripts] taskapi = "taskapi.cli:main"` do?', back: 'On install, creates a `taskapi` command that imports `taskapi.cli` and calls `main()`.' },
    { front: 'SemVer: what bumps MAJOR, MINOR, PATCH?', back: 'MAJOR: breaking change. MINOR: new backwards-compatible feature. PATCH: bug fix only.' },
    { front: 'What does `~=1.4.2` allow?', back: '>=1.4.2 and <1.5.0 (compatible release). `~=1.4` means >=1.4, <2.0.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          versions = ["1.10.0", "1.9.0", "1.2.0"]
          print(sorted(versions))
          print(max(versions))
        `,
        options: [
          "['1.2.0', '1.9.0', '1.10.0']\n1.10.0",
          "['1.10.0', '1.2.0', '1.9.0']\n1.9.0",
          "['1.10.0', '1.2.0', '1.9.0']\n1.10.0",
          "['1.2.0', '1.9.0', '1.10.0']\n1.9.0",
        ],
        answer: 1,
        explain:
          'Strings sort character by character, and "1" < "2" < "9" at the third position, so "1.10.0" comes first and "1.9.0" is the max. A real "pick the newest version" bug. Sort with `key=parse_version` instead.' },
      { kind: 'predict', lang: 'python',
        code: md`
          print((2, 0) == (2, 0, 0))
          print((2, 0) < (2, 0, 0))
        `,
        options: ['True\nFalse', 'False\nFalse', 'False\nTrue', 'True\nTrue'],
        answer: 2,
        explain:
          'Tuples of different length are never equal, and a tuple that is a prefix of a longer one is *smaller*. So "2.0" vs "2.0.0" would compare wrongly unless you pad every version to the same length.' },
      { kind: 'mcq',
        q: 'You publish a small library and list `requests==2.32.3` in its `dependencies`. What problem does this cause?',
        options: [
          'None, exact pins are always best',
          'Any project that installs your library and needs a different requests version gets a resolver conflict; libraries should declare compatible ranges',
          'pip refuses to install packages with exact pins',
          'It makes the wheel larger',
        ],
        answer: 1,
        explain:
          'Your library shares one environment with the app and its other libraries. Exact pins in a library force everyone onto your choice. Apps pin (via a lock file); libraries declare ranges like `requests>=2.31,<3`.' },
      { kind: 'mcq',
        q: 'With a src layout, `pytest` fails with `ModuleNotFoundError: No module named \'taskapi\'` on a fresh clone. What is the right fix?',
        options: [
          'Move the package back to the repo root',
          'Add `sys.path.insert(0, "src")` to every test file',
          'Install the project into the venv: `pip install -e ".[dev]"`',
          'Rename `src` to `lib`',
        ],
        answer: 2,
        explain:
          'This is the src layout doing its job: nothing is importable until installed. An editable install puts the package on the venv\'s path once, for pytest, scripts and the REPL alike. Hacking `sys.path` in tests hides packaging mistakes.' },
      { kind: 'mcq',
        q: '`python src/taskapi/main.py` fails with "attempted relative import with no known parent package", but the app works in Docker. Best fix?',
        options: [
          'Replace every relative import with copy-pasted code',
          'Run it as a module of the installed package: `python -m taskapi.main`',
          'Add an empty `__init__.py` to `src/`',
          'Use Python 2',
        ],
        answer: 1,
        explain:
          'Running a file by path makes it a top-level script with no package, so `from .models import Task` has nothing to be relative to. `python -m taskapi.main` imports it as part of the `taskapi` package, the same way uvicorn and Docker do.' },
      { kind: 'mcq',
        q: 'Which version satisfies `~=1.4.2`?',
        options: ['1.4.1', '1.4.9', '1.5.0', '2.0.0'],
        answer: 1,
        explain:
          '`~=1.4.2` means ">=1.4.2 and <1.5.0": keep the same 1.4 series, accept newer patches. 1.4.1 is too old; 1.5.0 is a new minor release and excluded.' },
      { kind: 'mcq',
        q: 'Version 3.2.0 of your API client removes a deprecated function that some users still call. Correct next version?',
        options: ['3.2.1', '3.3.0', '4.0.0', '3.2.0-removed'],
        answer: 2,
        explain:
          'Removing something people use is a breaking change, so MAJOR goes up: 4.0.0. Shipping it as a patch or minor release would break users who trusted SemVer and allowed `<4.0`.' },
      { kind: 'fill',
        q: 'Type the pip command that installs exactly the packages pinned in `requirements.lock`:',
        accept: [
          'pip install -r requirements.lock',
          'pip3 install -r requirements.lock',
          'python -m pip install -r requirements.lock',
          'python3 -m pip install -r requirements.lock',
          'pip install --requirement requirements.lock',
        ],
        placeholder: 'pip ...',
        explain:
          '`-r` reads package specs from a file. A lock file is just a requirements file where every line is `name==version` (often with hashes), so the install is reproducible.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-packaging-test', lang: 'python',
      prompt: md`
        Write \`best_match(available, constraint)\` that returns the **newest** version string from
        \`available\` that satisfies \`constraint\`, or \`None\` if none does.

        - Versions are \`X\`, \`X.Y\` or \`X.Y.Z\` (missing parts are 0). Skip entries in \`available\`
          that are not plain numeric versions (e.g. \`"1.3.0rc1"\`, \`"latest"\`).
        - Clauses are comma-separated and all must hold. Support \`>=\`, \`<=\`, \`>\`, \`<\`, \`==\`, \`!=\`, plus:
          - **wildcards** with \`==\` / \`!=\`: \`==1.4.*\` matches any 1.4.x; \`!=1.4.*\` excludes them.
          - **compatible release** \`~=\`: \`~=1.4.2\` means \`>=1.4.2,<1.5.0\`; \`~=1.4\` means \`>=1.4,<2.0\`.
            \`~=\` with a single number (\`~=1\`) is invalid.
        - Invalid constraints raise \`ValueError\`. Return the version string exactly as given.
      `,
      starter: md`
        def best_match(available, constraint):
            ok = [v for v in available if v >= constraint[2:]]
            return max(ok) if ok else None
      `,
      solution: md`
        import operator

        OPS = {
            ">=": operator.ge, "<=": operator.le,
            "==": operator.eq, "!=": operator.ne,
            ">": operator.gt, "<": operator.lt,
        }


        def parse(text):
            parts = text.strip().split(".")
            if len(parts) > 3 or not all(p.isdigit() for p in parts):
                raise ValueError(f"invalid version: {text!r}")
            return tuple(([int(p) for p in parts] + [0, 0])[:3])


        def clause_ok(v, clause):
            for op in ("~=", ">=", "<=", "==", "!=", ">", "<"):
                if clause.startswith(op):
                    target = clause[len(op):].strip()
                    break
            else:
                raise ValueError(f"bad clause: {clause!r}")
            if target.endswith(".*"):
                if op not in ("==", "!="):
                    raise ValueError(f"wildcard needs == or !=: {clause!r}")
                prefix_text = target[:-2]
                n = len(prefix_text.split("."))
                prefix = parse(prefix_text)[:n]
                match = v[:n] == prefix
                return match if op == "==" else not match
            t = parse(target)
            if op == "~=":
                n = len(target.split("."))
                if n < 2:
                    raise ValueError(f"~= needs X.Y: {clause!r}")
                if n == 2:
                    upper = (t[0] + 1, 0, 0)
                else:
                    upper = (t[0], t[1] + 1, 0)
                return t <= v < upper
            return OPS[op](v, t)


        def best_match(available, constraint):
            clauses = [c.strip() for c in constraint.split(",")]
            clauses = [c for c in clauses if c]
            best, best_key = None, None
            for text in available:
                try:
                    v = parse(text)
                except ValueError:
                    continue
                if all(clause_ok(v, c) for c in clauses):
                    if best_key is None or v > best_key:
                        best, best_key = text, v
            return best
      `,
      tests: [
        { name: 'newest in a range, compared numerically', code: md`
          avail = ["1.2.0", "1.10.0", "1.9.3", "2.0.0"]
          r = best_match(avail, ">=1.2,<2.0")
          assert r == "1.10.0", r
        ` },
        { name: 'None when nothing matches', code: md`
          assert best_match(["1.0.0", "1.1.0"], ">=2") is None
          assert best_match([], ">=0") is None
        ` },
        { name: 'compatible release with three parts', code: md`
          avail = ["1.4.1", "1.4.2", "1.4.9", "1.5.0"]
          r = best_match(avail, "~=1.4.2")
          assert r == "1.4.9", r
        ` },
        { name: 'compatible release with two parts', code: md`
          avail = ["1.4.0", "1.9.9", "2.0.0", "1.3.0"]
          r = best_match(avail, "~=1.4")
          assert r == "1.9.9", r
        ` },
        { name: 'wildcards', code: md`
          avail = ["1.3.9", "1.4.0", "1.4.7", "1.5.0"]
          assert best_match(avail, "==1.4.*") == "1.4.7"
          r = best_match(["1.3.0", "1.4.5", "1.5.1", "2.0"], "!=1.4.*,<2")
          assert r == "1.5.1", r
        ` },
        { name: 'skips non-numeric versions, keeps original text', code: md`
          avail = ["1.0.0", "1.1.0rc1", "latest", "1.0.5"]
          assert best_match(avail, ">=1.0") == "1.0.5"
          assert best_match(["2.1"], ">=2") == "2.1"
        ` },
        { name: 'invalid constraints raise ValueError', code: md`
          for bad in ["~=1", "=>1.0", ">=1.x"]:
              try:
                  best_match(["1.0.0"], bad)
              except ValueError:
                  continue
              raise AssertionError(f"{bad!r} should raise ValueError")
        ` },
      ],
      hints: [
        'Split the work: parse(text) -> tuple, clause_ok(version_tuple, clause) -> bool, and best_match loops over available versions keeping the largest tuple that passes.',
        'In clause_ok, find the operator first (check "~=" and the two-character operators before ">" and "<"). Then handle the special cases: a target ending in ".*", and "~=".',
        'Wildcard: compare only the first n parts, v[:n] == prefix. Compatible release: the upper bound bumps the second-to-last given part - (X+1, 0, 0) for "~=X.Y", (X, Y+1, 0) for "~=X.Y.Z".',
      ] },
  },
};

export default lesson;
