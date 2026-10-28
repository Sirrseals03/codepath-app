import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-code-quality',
  title: 'Code quality: linters, types and reviews',
  minutes: 16,
  summary:
    'Let ruff, black and mypy catch style issues and whole classes of bugs, wire them into pre-commit and CI, and review code like a good teammate.',
  blocks: [
    { kind: 'text', md: md`
      ## Spend human attention where it matters
      Code review is expensive: a teammate's focus. Teams let tools handle everything a machine
      can check, so reviewers can think about design, correctness and naming. Three kinds of tool:
      - **Formatter** - rewrites layout (spacing, quotes, line breaks). No more style debates.
      - **Linter** - flags suspicious code: unused imports, undefined names, risky patterns.
      - **Type checker** - proves the types fit together *without running* the code.
    ` },
    { kind: 'text', md: md`
      ## ruff and black
      **black** made "one true format" normal in Python. **ruff** (written in Rust, very fast) now
      does both jobs: \`ruff format\` is black-compatible, and \`ruff check\` replaces flake8, isort,
      pyupgrade and many plugins. Configure it in pyproject.toml:
    ` },
    { kind: 'code', lang: 'toml', code: md`
      [tool.ruff]
      line-length = 88
      target-version = "py312"

      [tool.ruff.lint]
      # E/W pycodestyle, F pyflakes, I isort,
      # B bugbear, UP pyupgrade, SIM simplify
      select = ["E", "W", "F", "I", "B", "UP", "SIM"]

      [tool.mypy]
      strict = true
    ` },
    { kind: 'code', lang: 'bash', code: md`
      ruff check .            # report problems
      ruff check --fix .      # auto-fix the safe ones
      ruff format .           # rewrite files in place
      ruff format --check .   # CI: fail if not formatted
    ` },
    { kind: 'mcq',
      q: 'Which problems would `ruff check` with the rules above report here?',
      code: md`
        import os

        def add_tag(tag, tags=[]):
            tags.append(tag)
            return tags
      `,
      lang: 'python',
      options: [
        'Nothing - the code runs fine',
        'Only that `os` is unused (F401)',
        '`os` is imported but unused (F401) and a mutable default argument (B006)',
        'A syntax error',
      ],
      answer: 2,
      explain:
        'The code runs, which is exactly why a linter helps: pyflakes catches the unused import, and bugbear flags `tags=[]`, a real bug you can see in the next question. "It runs" is not the bar.' },
    { kind: 'predict', lang: 'python',
      code: md`
        def add_tag(tag, tags=[]):
            tags.append(tag)
            return tags

        print(add_tag("a"))
        print(add_tag("b"))
      `,
      options: ["['a']\n['b']", "['a']\n['a', 'b']", "['a', 'b']\n['a', 'b']", "['a']\n['a']"],
      answer: 1,
      explain:
        'The default list is created **once**, when `def` runs, and every call without `tags` shares it. The second call appends to the same list. Fix: `tags=None`, then `if tags is None: tags = []` inside.' },
    { kind: 'text', md: md`
      ## Type checking with mypy
      Type hints are **not enforced at runtime** - Python stores them and moves on. A static checker
      such as **mypy** (or pyright) reads your code and reports mismatches before anything runs.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def double(x: int) -> int:
            return x * 2

        print(double("ab"))
      `,
      options: ['TypeError: expected int', 'abab', '0', 'None'],
      answer: 1,
      explain:
        'Annotations are just metadata. At runtime `"ab" * 2` is valid string repetition, so the bug passes silently. mypy would report: Argument 1 to "double" has incompatible type "str"; expected "int".' },
    { kind: 'code', lang: 'text', code: md`
      $ mypy src
      src/taskapi/service.py:31: error: Item "None" of
        "Task | None" has no attribute "title"  [union-attr]
      Found 1 error in 1 file (checked 9 source files)
    ` },
    { kind: 'mcq',
      q: 'That mypy error points at `return repo.get(task_id).title`, where `repo.get` returns `Task | None`. Why is this one of the most valuable things mypy catches?',
      options: [
        'It makes the code run faster',
        'It forces you to handle the "not found" case that tests often forget, which would otherwise crash in production with AttributeError',
        'Because None is deprecated',
        'It is a style issue only',
      ],
      answer: 1,
      explain:
        'Happy-path tests always find the task, so the None path never runs. mypy reasons about *every* path, so it insists you check `if task is None: raise NotFound(...)` first. In a strict codebase, mypy runs in CI next to the tests.' },
    { kind: 'text', md: md`
      ## pre-commit hooks
      **pre-commit** runs checks automatically every time you \`git commit\`, only on the files you
      changed, and blocks the commit if they fail. Fast feedback on your machine; CI stays green.
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      # .pre-commit-config.yaml
      repos:
        - repo: https://github.com/astral-sh/ruff-pre-commit
          rev: v0.6.9   # bump: pre-commit autoupdate
          hooks:
            - id: ruff
              args: [--fix]
            - id: ruff-format
        - repo: https://github.com/pre-commit/pre-commit-hooks
          rev: v4.6.0
          hooks:
            - id: end-of-file-fixer
            - id: trailing-whitespace
    ` },
    { kind: 'code', lang: 'bash', code: md`
      pip install pre-commit
      pre-commit install           # adds the git hook
      pre-commit run --all-files   # check everything once
    ` },
    { kind: 'fill',
      q: 'After adding `.pre-commit-config.yaml`, type the command that installs the git hook so checks run on every commit:',
      accept: ['pre-commit install', 'python -m pre_commit install', 'python3 -m pre_commit install'],
      placeholder: 'pre-commit ...',
      explain:
        '`pre-commit install` writes `.git/hooks/pre-commit`. Each teammate runs it once per clone (hooks are not cloned). Hooks can be skipped with `git commit --no-verify`, so CI must run the same checks - pre-commit is a convenience, CI is the guarantee.' },
    { kind: 'text', md: md`
      ## What reviewers look for
      With style automated, a good review asks:
      1. **Correctness** - does it do what the ticket says? Edge cases, error handling?
      2. **Tests** - would they fail if the code were wrong?
      3. **Readability** - names, function size, comments that explain *why*.
      4. **Design** - right place, no duplication, scope not creeping.
      5. **Security and operations** - input validation, secrets, logging, migrations.
    ` },
    { kind: 'text', md: md`
      ## Review etiquette
      - **Authors:** keep PRs small (a few hundred lines), explain *why* in the description,
        review your own diff first, and answer every comment.
      - **Reviewers:** comment on the code, not the person; ask questions ("What happens if...?");
        explain the impact; label optional remarks \`nit:\`; approve when it is better, not perfect.
    ` },
    { kind: 'mcq',
      q: 'Which review comment is most helpful?',
      options: [
        '"This is wrong."',
        '"Why would anyone write it like this?"',
        '"This loads every task into memory to find one user\'s tasks; with 50k rows that will be slow. Could we filter in SQL with `WHERE owner_id = ?`"',
        '"LGTM" on a 3,000-line PR after one minute',
      ],
      answer: 2,
      explain:
        'Good comments are specific (what), explain impact (why it matters) and suggest a direction (how), in a neutral tone. "This is wrong" gives the author nothing to act on, and a rubber-stamp LGTM is not a review.' },
    { kind: 'text', md: md`
      ## Conventional commits
      A shared commit format makes history scannable and lets tools generate changelogs and
      version bumps: \`type(scope): description\`.
      - \`feat(api): add task search\` - a feature, **minor** bump
      - \`fix: reject empty titles\` - a bug fix, **patch** bump
      - \`feat!: drop v1 endpoints\` or a \`BREAKING CHANGE:\` footer - **major** bump
      - also \`docs\`, \`test\`, \`refactor\`, \`ci\`, \`chore\`, \`perf\` (no release by themselves)
    ` },
    { kind: 'mcq',
      q: 'You added a `?status=done` filter to the task list endpoint. Which commit message fits Conventional Commits and signals the right version bump?',
      options: [
        '`Added filter`',
        '`fix(api): add status filter to task list`',
        '`feat(api): add status filter to task list`',
        '`feat(api)!: add status filter to task list`',
      ],
      answer: 2,
      explain:
        'A new, backwards-compatible capability is a `feat` (minor bump). `fix` would hide a feature as a patch, and `!` would claim a breaking change. Use the imperative mood ("add", not "added") and a scope if your team uses them.' },
    { kind: 'text', md: md`
      ## Keep functions small
      Small functions with good names are easier to read, test and review. Use **guard clauses**
      to exit early instead of nesting, and **extract** each idea into a named helper.
      ruff's \`C901\` rule can flag functions whose complexity grows too high.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def order_total(order):
          if not order or not order["items"]:
              return 0                       # guard clause
          total = subtotal(order["items"])
          return round(apply_coupon(total, order.get("coupon")), 2)

      def subtotal(items):
          return sum(i["price"] * i["qty"] for i in items)

      def apply_coupon(total, coupon):
          return total * 0.9 if coupon == "SAVE10" else total

      print(order_total({"items": [{"price": 5, "qty": 3}],
                         "coupon": "SAVE10"}))
    ` },
    { kind: 'exercise', id: 'p6-code-quality-ex', lang: 'python',
      prompt: md`
        Build a tiny linter. Write \`lint(source, max_len=88)\` that returns a list of
        \`Finding(line, code, message)\` (already defined in the starter), sorted by line, then code.
        Lines are separated by \`"\n"\` and numbered from 1.

        | code | when | message |
        |---|---|---|
        | E501 | a line is longer than \`max_len\` | \`Line too long (93 > 88)\` |
        | W291 | a line with code ends in spaces/tabs | \`Trailing whitespace\` |
        | W293 | a line is only spaces/tabs (not empty) | \`Blank line contains whitespace\` |
        | W292 | non-empty file not ending in \`"\n"\` (report on the last line) | \`No newline at end of file\` |

        A final \`"\n"\` ends the last line; it does not start a new one. An empty file has no findings.
      `,
      starter: md`
        from typing import NamedTuple


        class Finding(NamedTuple):
            line: int
            code: str
            message: str


        def lint(source, max_len=88):
            findings = []
            for n, line in enumerate(source.split("\n")):
                if len(line) >= max_len:
                    findings.append(Finding(n, "E501", "Line too long"))
            return findings
      `,
      solution: md`
        from typing import NamedTuple


        class Finding(NamedTuple):
            line: int
            code: str
            message: str


        def lint(source, max_len=88):
            if not source:
                return []
            lines = source.split("\n")
            if source.endswith("\n"):
                lines = lines[:-1]   # final newline ends the last line
            findings = []
            for n, line in enumerate(lines, start=1):
                if len(line) > max_len:
                    msg = f"Line too long ({len(line)} > {max_len})"
                    findings.append(Finding(n, "E501", msg))
                if line != line.rstrip(" \t"):
                    if line.strip(" \t"):
                        findings.append(Finding(n, "W291", "Trailing whitespace"))
                    else:
                        findings.append(
                            Finding(n, "W293", "Blank line contains whitespace"))
            if not source.endswith("\n"):
                findings.append(
                    Finding(len(lines), "W292", "No newline at end of file"))
            return sorted(findings)
      `,
      tests: [
        { name: 'clean file has no findings', code: md`
          assert lint("x = 1\nprint(x)\n") == [], lint("x = 1\nprint(x)\n")
          assert lint("") == [], "empty file: no findings"
        ` },
        { name: 'E501 with lengths in the message', code: md`
          src = "a = 1\nb = '" + "x" * 90 + "'\n"
          r = lint(src)
          assert r == [Finding(2, "E501", "Line too long (96 > 88)")], r
          assert lint("y" * 88 + "\n") == [], "exactly max_len is allowed"
          assert lint("abcdef\n", max_len=5) == [(1, "E501", "Line too long (6 > 5)")]
        ` },
        { name: 'W291 trailing spaces and tabs', code: md`
          r = lint("x = 1  \ny = 2\t\nz = 3\n")
          assert r == [(1, "W291", "Trailing whitespace"),
                       (2, "W291", "Trailing whitespace")], r
        ` },
        { name: 'W293 whitespace-only line; empty lines are fine', code: md`
          r = lint("x = 1\n   \n\ny = 2\n")
          assert r == [(2, "W293", "Blank line contains whitespace")], r
        ` },
        { name: 'W292 on the last line', code: md`
          r = lint("x = 1\ny = 2")
          assert r == [(2, "W292", "No newline at end of file")], r
          assert lint("x = 1\n\n") == [], "a blank last line is not W292"
        ` },
        { name: 'several findings, sorted', code: md`
          src = "short\n" + "y" * 90 + "   \nend"
          r = lint(src)
          assert r == [
              (2, "E501", "Line too long (93 > 88)"),
              (2, "W291", "Trailing whitespace"),
              (3, "W292", "No newline at end of file"),
          ], r
          assert r[0].line == 2 and r[0].code == "E501", "return Finding objects"
        ` },
      ],
      hints: [
        'Split on "\\n". If the source ends with "\\n", the last element is an empty string that is not a real line - drop it.',
        'Use enumerate(lines, start=1). Compare `line` with `line.rstrip(" \\t")` to detect trailing whitespace; `line.strip(" \\t")` being empty tells W293 from W291.',
        'Check W292 once, after the loop, using len(lines) as the line number. Return sorted(findings) - NamedTuples sort by line, then code.',
      ] },
  ],
  cards: [
    { front: 'Formatter vs linter vs type checker?', back: 'Formatter rewrites layout (ruff format/black). Linter flags suspicious code (ruff check). Type checker verifies types statically (mypy).' },
    { front: 'Are Python type hints enforced at runtime?', back: 'No. They are metadata; a static checker like mypy enforces them before the code runs.' },
    { front: 'pre-commit vs CI?', back: 'pre-commit gives fast local feedback but can be skipped (--no-verify). CI runs the same checks and is the guarantee.' },
    { front: 'Conventional commit types and bumps?', back: '`feat:` minor, `fix:` patch, `!` or `BREAKING CHANGE:` major. docs/test/refactor/ci/chore: no release.' },
    { front: 'Anatomy of a helpful review comment?', back: 'What (specific), why (impact), how (a suggestion), in a neutral tone. Prefix optional ones with `nit:`.' },
    { front: 'Mutable default argument bug?', back: 'The default is created once at `def` time and shared by every call. Use `None` and create the object inside.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def add(item, bucket=None):
              bucket = bucket or []
              bucket.append(item)
              return bucket

          shared = []
          add(1, shared)
          print(shared)
        `,
        options: ['[1]', '[]', 'None', '[[1]]'],
        answer: 1,
        explain:
          'An empty list is falsy, so `bucket or []` replaces the caller\'s list with a brand-new one and the append is lost. No linter flags it. The correct idiom is `if bucket is None: bucket = []`, which only replaces a real None.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def f(x: int) -> str:
              return x

          print(f(5), f.__annotations__)
        `,
        options: [
          "TypeError: f() should return str",
          "5 {'x': <class 'int'>, 'return': <class 'str'>}",
          "'5' {'x': <class 'int'>, 'return': <class 'str'>}",
          "5 {}",
        ],
        answer: 1,
        explain:
          'Python records the annotations in `__annotations__` and does nothing else: the int 5 comes back unchanged. Only a type checker (or a library like pydantic that reads annotations on purpose) acts on them.' },
      { kind: 'mcq',
        q: 'mypy (default settings) reports no errors, yet `def helper(x): return x.titel` has an obvious typo. Why?',
        options: [
          'mypy cannot read attribute names',
          'By default mypy does not check the body of functions without annotations; enable `strict = true` (or `check_untyped_defs`) and annotate',
          'Typos are a linter\'s job only',
          'mypy only checks files named test_*.py',
        ],
        answer: 1,
        explain:
          'Unannotated functions are treated as "dynamically typed" and skipped, so mypy can be adopted gradually. That also means a codebase without hints gets almost no checking. `strict` turns on `disallow_untyped_defs`, so every function needs hints.' },
      { kind: 'mcq',
        q: 'A teammate commits with `git commit --no-verify` and pushes unformatted code. What stops it reaching main?',
        options: [
          'Nothing; pre-commit hooks are the only protection',
          'CI runs `ruff format --check .`, `ruff check .` and mypy on the PR, and branch protection requires those checks to pass before merging',
          'GitHub reformats code automatically',
          'Reviewers must spot formatting by eye',
        ],
        answer: 1,
        explain:
          'Local hooks are optional by design. The enforced gate is CI plus a branch rule that requires green checks - the next lessons set that up.' },
      { kind: 'mcq',
        q: 'Which version bump does `feat(api)!: remove v1 endpoints` signal under Conventional Commits + SemVer?',
        options: ['Patch', 'Minor', 'Major', 'None, it is a feat'],
        answer: 2,
        explain:
          'The `!` marks a breaking change, which overrides the type: MAJOR. Without the `!`, `feat` would be a minor bump.' },
      { kind: 'mcq',
        q: 'Your PR adds a feature (200 lines) and also reformats 40 unrelated files (1,800 lines). Best practice?',
        options: [
          'Keep it in one PR so reviewers see everything at once',
          'Split it: a separate formatting-only PR first, then the small feature PR',
          'Ask reviewers to skip the formatting files',
          'Disable the formatter for the feature files',
        ],
        answer: 1,
        explain:
          'Mechanical changes bury real changes. A formatting-only PR is easy to approve, and the feature PR stays small enough for a careful review. Teams often add such commits to `.git-blame-ignore-revs` too.' },
      { kind: 'fill',
        q: 'Type the ruff command that lints the current directory AND applies automatic fixes:',
        accept: ['ruff check --fix .', 'ruff check . --fix', 'ruff check --fix', 'python -m ruff check --fix .', 'python3 -m ruff check --fix .'],
        placeholder: 'ruff ...',
        explain:
          '`ruff check` lints, and `--fix` applies the fixes ruff marks as safe (e.g. removing unused imports, sorting imports). Formatting is the separate `ruff format` command.' },
      { kind: 'mcq',
        q: 'Why does CI run `ruff format --check .` instead of `ruff format .`?',
        options: [
          'It is faster',
          '`--check` reports files that would change and exits non-zero, failing the build; formatting in CI would change files on a throwaway runner and hide the problem',
          'CI runners cannot write files',
          'They are identical',
        ],
        answer: 1,
        explain:
          'CI should *verify*, not fix. A failed check tells the author to run `ruff format .` locally (or install pre-commit) and push the formatted code, so what is in Git is what was reviewed.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-code-quality-test', lang: 'python',
      prompt: md`
        Extend the linter with suppressions and a report, like real tools.

        **\`lint(source, max_len=88, ignore=())\`** - same rules as the lesson (E501, W291, W293, W292,
        sorted by line then code), plus:
        - codes in \`ignore\` are never reported;
        - a line containing \`# noqa\` suppresses **all** findings on that line;
        - \`# noqa: E501\` or \`# noqa: E501, W291\` (comma-separated, spaces optional) suppresses only
          the listed codes on that line. W292 belongs to the last line.

        **\`report(findings, path)\`** returns one string: a line \`path:LINE: CODE MESSAGE\` per finding,
        then a summary line - \`Found 1 error.\`, \`Found 3 errors.\` or, with none, \`All checks passed!\`.
        Lines are joined with \`"\n"\`.
      `,
      starter: md`
        from typing import NamedTuple


        class Finding(NamedTuple):
            line: int
            code: str
            message: str


        def lint(source, max_len=88, ignore=()):
            findings = []
            for n, line in enumerate(source.split("\n"), start=1):
                if len(line) > max_len and "# noqa" not in line:
                    msg = f"Line too long ({len(line)} > {max_len})"
                    findings.append(Finding(n, "E501", msg))
            return findings


        def report(findings, path):
            return f"Found {len(findings)} errors."
      `,
      solution: md`
        import re
        from typing import NamedTuple


        class Finding(NamedTuple):
            line: int
            code: str
            message: str


        NOQA = re.compile(r"# noqa(?::\s*([A-Z]+\d+(?:\s*,\s*[A-Z]+\d+)*))?")


        def raw_findings(lines, source, max_len):
            out = []
            for n, line in enumerate(lines, start=1):
                if len(line) > max_len:
                    msg = f"Line too long ({len(line)} > {max_len})"
                    out.append(Finding(n, "E501", msg))
                if line != line.rstrip(" \t"):
                    if line.strip(" \t"):
                        out.append(Finding(n, "W291", "Trailing whitespace"))
                    else:
                        out.append(Finding(n, "W293", "Blank line contains whitespace"))
            if not source.endswith("\n"):
                out.append(Finding(len(lines), "W292", "No newline at end of file"))
            return out


        def suppressed(finding, line):
            m = NOQA.search(line)
            if not m:
                return False
            if m.group(1) is None:
                return True   # blanket noqa
            codes = {c.strip() for c in m.group(1).split(",")}
            return finding.code in codes


        def lint(source, max_len=88, ignore=()):
            if not source:
                return []
            lines = source.split("\n")
            if source.endswith("\n"):
                lines = lines[:-1]
            keep = [
                f for f in raw_findings(lines, source, max_len)
                if f.code not in ignore and not suppressed(f, lines[f.line - 1])
            ]
            return sorted(keep)


        def report(findings, path):
            out = [f"{path}:{f.line}: {f.code} {f.message}" for f in findings]
            n = len(findings)
            if n == 0:
                out.append("All checks passed!")
            else:
                out.append(f"Found {n} error{'s' if n != 1 else ''}.")
            return "\n".join(out)
      `,
      tests: [
        { name: 'lesson rules still apply', code: md`
          r = lint("x = 1  \n   \n" + "y" * 90 + "\nend")
          assert r == [
              (1, "W291", "Trailing whitespace"),
              (2, "W293", "Blank line contains whitespace"),
              (3, "E501", "Line too long (90 > 88)"),
              (4, "W292", "No newline at end of file"),
          ], r
        ` },
        { name: 'ignore drops codes everywhere', code: md`
          src = "y" * 95 + "  \n" + "z" * 100 + "\n"
          r = lint(src, ignore={"E501"})
          assert r == [(1, "W291", "Trailing whitespace")], r
        ` },
        { name: 'blanket noqa only affects its own line', code: md`
          long = "x = '" + "a" * 90 + "'"
          src = long + "  # noqa  \n" + long + "\n"
          r = lint(src)
          assert r == [(2, "E501", "Line too long (96 > 88)")], r
        ` },
        { name: 'noqa with codes suppresses only those codes', code: md`
          line = "y = '" + "b" * 90 + "'  # noqa: E501  "
          r = lint(line + "\n")
          assert r == [(1, "W291", "Trailing whitespace")], r
          r = lint("y = '" + "b" * 90 + "'  # noqa:E501,W291  \n")
          assert r == [], r
          r = lint("y = '" + "b" * 90 + "'  # noqa: W291, E501  \n")
          assert r == [], r
        ` },
        { name: 'noqa on the last line covers W292', code: md`
          assert lint("x = 1\ny = 2  # noqa: W292") == []
          r = lint("x = 1  # noqa\ny = 2")
          assert r == [(2, "W292", "No newline at end of file")], r
        ` },
        { name: 'report formats findings and a summary', code: md`
          fs = [Finding(2, "E501", "Line too long (96 > 88)"),
                Finding(5, "W291", "Trailing whitespace")]
          expected = ("app.py:2: E501 Line too long (96 > 88)\n"
                      "app.py:5: W291 Trailing whitespace\n"
                      "Found 2 errors.")
          assert report(fs, "app.py") == expected, report(fs, "app.py")
          one = report(fs[:1], "a.py")
          assert one.endswith("\nFound 1 error."), one
          assert report([], "a.py") == "All checks passed!", report([], "a.py")
        ` },
      ],
      hints: [
        'Reuse the lesson linter to produce raw findings, then filter them: drop a finding if its code is in `ignore` or the line it points at suppresses it.',
        'A regex such as `# noqa(?::\\s*([A-Z]+\\d+(?:\\s*,\\s*[A-Z]+\\d+)*))?` finds the comment; group 1 is None for a blanket noqa, otherwise split it on "," and strip each code.',
        'For report, build a list of formatted lines, append the summary (watch the singular "error"), and join with "\\n".',
      ] },
  },
};

export default lesson;
