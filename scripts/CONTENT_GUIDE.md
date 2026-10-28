# Writing CodePath lessons

Learner: knows some programming basics, wants a general software-engineer job. Uses an iPhone
for short lessons (5-20 min) and a PC for projects. Content must be accurate, practical and
industry-relevant: teach what real teams do, and why.

## Teaching approach (follow it)
- Build an accurate mental model of what the machine actually does ("notional machine").
  Explain the *why* behind each rule, not just syntax. Name the transferable pattern
  ("accumulate-in-a-loop", "counting with a dict", ...).
- Predict before run: use `predict` blocks right after a concept so the learner commits to an answer.
- Interleave: concept -> example -> checkpoint question -> next concept ... Never more than ~2 text
  blocks in a row without a question. Each lesson has at least 3 checkpoint questions
  (predict / mcq / fill) spread through it, not bunched at the end.
- Target common misconceptions (aliasing, return vs print, off-by-one, mutability, scope, `=` vs `==`,
  integer division, etc.) as wrong options and in `explain` text. `explain` says why the right
  answer is right AND why the tempting wrong one is wrong.
- Phone-first: short paragraphs (1-3 sentences), small code snippets (<= 15 lines), no wide lines
  (keep code lines < 60 chars where possible).
- Every lesson ENDS with an `exercise` block (writing a function that tests check). A good final
  exercise uses the lesson's concept in a realistic mini-task; a "twist" (changed requirement)
  can be a second exercise or part of the test-out.
- Tone: warm, direct, encouraging, not cheesy. No emoji in body text.

## Format
Each lesson is a TypeScript file with a default export of type `Lesson`
(see `src/content/types.ts` — read it first). Use the `md` tag from `../md` for every multi-line
string (markdown, code, starter, solution, tests). It keeps backslashes as written and strips
common indentation, so you can indent naturally.

Inside an md`...` template: write a literal backtick as \` and a literal ${ as \${.

```ts
import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-lists',               // globally unique, kebab-case, prefix p0- / py-
  title: 'Lists and aliasing',
  minutes: 12,                   // honest estimate, 5-20
  summary: 'Store sequences, mutate them safely, and avoid the aliasing trap.',
  blocks: [
    { kind: 'text', md: md`
      A list holds items in order. The variable doesn't *contain* the list - it **refers** to one list object.
    ` },
    { kind: 'code', lang: 'python', code: md`
      a = [1, 2]
      b = a
      b.append(3)
      print(a)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = [1, 2]
        b = a
        b.append(3)
        print(a)
      `,
      options: ['[1, 2]', '[1, 2, 3]', 'Error'],
      answer: 1,
      explain: '`b = a` copies the reference, not the list. Both names point at one list, so appending through `b` is visible through `a`.' },
    { kind: 'mcq', q: 'Which line makes an independent copy?', options: ['b = a', 'b = a[:]', 'b == a'], answer: 1, explain: '...' },
    { kind: 'fill', q: 'Type the git command that shows changed files:', accept: ['git status'], explain: '...' },
    { kind: 'exercise', id: 'py-lists-ex', lang: 'python',
      prompt: md`
        Write \`dedupe(items)\` that returns a **new** list with duplicates removed,
        keeping the first occurrence order. Don't modify the input.
      `,
      starter: md`
        def dedupe(items):
            pass
      `,
      solution: md`
        def dedupe(items):
            seen = set()
            out = []
            for x in items:
                if x not in seen:
                    seen.add(x)
                    out.append(x)
            return out
      `,
      tests: [
        { name: 'removes duplicates in order', code: 'assert dedupe([3, 1, 3, 2, 1]) == [3, 1, 2]' },
        { name: 'empty list', code: 'assert dedupe([]) == []' },
        { name: 'does not modify input', code: md`
          data = [1, 1]
          dedupe(data)
          assert data == [1, 1], "input was modified"
        ` },
      ],
      hints: [
        'You need to remember which values you have already seen. Which structure answers "have I seen x?" quickly?',
        'Loop over items; keep a set of seen values and an output list.',
        'Only append x to the output if it is not in the seen set yet - then add it to the set.',
      ] },
  ],
  cards: [
    { front: 'What does `b = a` do when `a` is a list?', back: 'Makes `b` refer to the same list object (no copy).' },
  ],
  test: { questions: [ /* >= 6 predict/mcq/fill, harder than the lesson */ ], exercise: { /* harder exercise */ } },
};

export default lesson;
```

## Rules the validator enforces (run it!)
`cd /home/user/codepath && npx tsx scripts/validate-content.ts src/content/phaseN/your-file.ts ...`
- minutes 5-20; >= 3 checkpoint questions; last block is an exercise; >= 3 flashcards.
- `predict`: the code is RUN; `options[answer]` must equal the real stdout exactly (lines joined with
  "\n", trailing spaces ignored) and no other option may equal it.
- exercises: the `solution` must pass every test; the `starter` must fail at least one.
- test-out (`test`): >= 6 questions + 1 exercise. Make it noticeably harder than the lesson: edge cases,
  combining ideas, trickier predict-the-output, debugging. Pass mark is 80%.
- unique ids for lessons and exercises.

## Python specifics
- Runs in the browser on Pyodide (Python 3.12) and is validated with local Python 3.13: stick to
  standard library, deterministic output. NEVER print a set of strings or iterate one for output
  (string hash order changes run to run); sort first. Seed `random` if used. No `input()`.
- Files: only under `/tmp/` (e.g. `/tmp/notes.txt`), clean up isn't required.
- Tests are Python code run after the learner's code in the same namespace; use `assert` with a
  helpful message where the failure isn't obvious. Test edge cases (empty, one item, negatives...).
- Exercise ids: `<lesson-id>-ex` for the lesson exercise and `<lesson-id>-test` for the test-out one.
- `fill` answers compare case-sensitively after collapsing whitespace; list every reasonable
  accepted variant (e.g. ['git switch -c feature', 'git checkout -b feature']).

## Markdown supported in `md` text
`## heading`, `### heading`, paragraphs, `- bullets`, `1. numbered`, `inline code`, **bold**, *italic*,
`> tip` (rendered as a callout), fenced code with a language (```python), and simple | tables |.

## Project briefs (`project.ts`, default export `ProjectBrief`)
Portfolio-ready, built on the learner's PC, pushed to GitHub. Realistic scope for the phase.
5-7 milestones (each a concrete, checkable step with markdown detail), 6-10 acceptance criteria
written like a professional spec (including tests, README, clean commits), 3-5 stretch goals.

## Python runs in the browser (Pyodide 3.12) — what works
Everything a learner can Run (code blocks, predict blocks, exercises, tests) must work in Pyodide:
- OK: the whole pure-Python standard library you'd expect — collections, heapq, bisect, itertools,
  functools, dataclasses, typing (incl. Protocol, TypedDict, Generic), enum, abc, contextlib, json, re,
  datetime, math, statistics, random (seeded), hashlib, hmac, secrets, base64, uuid, string, textwrap,
  logging (to a StringIO or stdout), unittest.mock, io, pathlib under /tmp, time.perf_counter.
  hashlib works for hash functions (sha256, md5, blake2...) but **not** `hashlib.pbkdf2_hmac` or
  `hashlib.scrypt`; `sqlite3` is not available either.
- The validator runs every check twice: in CPython and in Pyodide itself (tagged "[browser Python]"),
  so anything browser Python can't do is caught before it ships.
- NOT OK in runnable code: threading/multiprocessing/subprocess, sockets or real network calls
  (urllib/requests/http.client), `asyncio.run(...)` (simple `async def` + `await` inside a function the
  learner never runs is fine to *show*), `input()`, `time.sleep` (use injected clocks/fakes instead),
  zoneinfo, third-party packages (fastapi, pydantic, requests, pytest, numpy...).
- To *show* code that needs those (FastAPI apps, pytest files, Dockerfiles, YAML, shell commands), use a
  code block with `run: false`, e.g. `{ kind: 'code', lang: 'python', run: false, code: md\`...\` }`.
  Available display languages: python, bash, toml, yaml, dockerfile, json, html, ini, text.
- Design exercises around **dependency injection**: pass in fake clocks, fake HTTP functions, fake
  repositories, so the logic is testable in the browser — that is also how professionals test.
- Keep exercise test suites fast (well under a second total); no huge loops.
