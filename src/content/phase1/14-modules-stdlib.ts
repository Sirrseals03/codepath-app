import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-modules-stdlib',
  title: 'Modules and the standard library',
  minutes: 18,
  summary:
    'Split code into modules, use the __main__ guard, and reach for the standard library (collections, datetime, itertools, math, random) before writing your own.',
  blocks: [
    { kind: 'text', md: md`
      A **module** is just a \`.py\` file. \`import storage\` finds \`storage.py\`, **runs it once**, caches
      the resulting module object (in \`sys.modules\`), and binds the name \`storage\` to it. Importing it
      again anywhere reuses the cache - the file doesn't run twice.

      A **package** is a folder of modules (usually with an \`__init__.py\`).
    ` },
    { kind: 'code', lang: 'python', code: md`
      import math                    # use as math.sqrt(...)
      from math import sqrt, pi      # bring in specific names
      import datetime as dt          # alias a long name
      from collections import Counter

      print(math.floor(2.7), sqrt(16), round(pi, 2))
      print(dt.date(2024, 1, 31), Counter("aab")["a"])
    ` },
    { kind: 'mcq', q: 'Why do style guides discourage `from utils import *`?',
      options: [
        'It is slower to run',
        'It dumps unknown names into your namespace, can silently overwrite existing ones, and hides where names come from',
        'It only works in the REPL',
        'It imports the module twice',
      ],
      answer: 1,
      explain:
        'Readers (and tools) cannot tell where `parse` came from, and a later star import can silently replace a name you already had. Explicit imports document dependencies.' },
    { kind: 'text', md: md`
      ## Your own modules
      In a project, split by responsibility: \`storage.py\` (files/JSON), \`logic.py\` (rules),
      \`cli.py\` (user interface). Then \`from storage import load_expenses\`.

      > Never name your file after a library module (\`random.py\`, \`json.py\`): your file shadows the real one.
    ` },
    { kind: 'mcq', q: 'You create `json.py` in your project folder to experiment. Another file in the same folder does `import json` and calls `json.loads(...)`. What happens?',
      options: [
        'It works; Python always prefers the standard library',
        'Python imports your `json.py` instead, so `json.loads` is probably an AttributeError',
        'Python merges both modules',
        'A SyntaxError is raised',
      ],
      answer: 1,
      explain:
        'The script\'s own folder comes first on the import path, so your file wins. The error ("module \'json\' has no attribute \'loads\'") is confusing until you know this. Rename the file.' },
    { kind: 'text', md: md`
      ## The __main__ guard
      Every module has a \`__name__\`. When you **run** a file directly, it is \`"__main__"\`; when it's
      **imported**, it's the module's name. So code under \`if __name__ == "__main__":\` runs only when
      the file is the program - not when tests or other modules import its functions.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def main():
            print("running main")

        print("name is", __name__)

        if __name__ == "__main__":
            main()
      `,
      options: ['name is main\nrunning main', 'name is __main__\nrunning main', 'name is __main__', 'running main'],
      answer: 1,
      explain:
        'This code is run directly, so `__name__` is "__main__" and the guard calls `main()`. If another file imported it, `__name__` would be the module name and `main()` would not run.' },
    { kind: 'text', md: md`
      ## collections: better containers
      - \`Counter\`: counting with a dict, done for you. \`most_common(n)\`; missing keys count as 0.
      - \`defaultdict(list)\`: missing keys get a fresh default - perfect for **grouping**.
      - \`deque\`: fast appends/pops at both ends; \`maxlen\` keeps only the last N.
      - \`namedtuple\`: a lightweight immutable record with named fields.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import Counter

        words = "the cat and the hat and the bat".split()
        c = Counter(words)
        print(c.most_common(2))
        print(c["dog"])
      `,
      options: [
        "[('the', 3), ('and', 2)]\n0",
        "[('the', 3), ('and', 2)]\nKeyError",
        "{'the': 3, 'and': 2}\n0",
        "[('the', 3), ('cat', 1)]\n0",
      ],
      answer: 0,
      explain:
        '`most_common(2)` returns (item, count) pairs, highest first. Unlike a plain dict, a Counter returns 0 for a missing key instead of raising KeyError.' },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import defaultdict

        groups = defaultdict(list)
        for name in ["ann", "bob", "amy"]:
            groups[name[0]].append(name)
        print(dict(groups))
        print(groups["z"], len(groups))
      `,
      options: [
        "{'a': ['ann', 'amy'], 'b': ['bob']}\n[] 2",
        "{'a': ['ann', 'amy'], 'b': ['bob']}\n[] 3",
        "{'a': ['ann', 'amy'], 'b': ['bob']}\nKeyError",
      ],
      answer: 1,
      explain:
        'Grouping works without any "if key not in" checks. The trap: merely *reading* `groups["z"]` creates that key with an empty list, so the length becomes 3. Use `"z" in groups` or `.get()` to check without creating.' },
    { kind: 'code', lang: 'python', code: md`
      from collections import deque, namedtuple

      recent = deque(maxlen=3)        # keeps the last 3 only
      for page in ["home", "about", "blog", "contact"]:
          recent.append(page)
      print(list(recent))   # ['about', 'blog', 'contact']

      Point = namedtuple("Point", ["x", "y"])
      p = Point(3, 4)
      print(p.x, p[1], p)   # 3 4 Point(x=3, y=4)
    ` },
    { kind: 'text', md: md`
      ## datetime: never hand-roll date math
      Months have different lengths, leap years exist, and time zones are worse. Use \`date\` for calendar
      days, \`datetime\` for moments, and \`timedelta\` for durations. \`date.fromisoformat("2024-03-15")\`
      parses the standard format; \`d.isoformat()\` turns it back into text.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from datetime import date, timedelta

        d = date(2024, 2, 27)
        print(d + timedelta(days=3))
        print((date(2024, 3, 1) - d).days)
      `,
      options: ['2024-02-30\n2', '2024-03-01\n3', '2024-03-02\n2', '2024-03-01\n2'],
      answer: 1,
      explain:
        '2024 is a leap year, so after Feb 27 come Feb 28, Feb 29, then Mar 1. Subtracting two dates gives a `timedelta`, and `.days` is 3. Date objects handle all of this; string or integer tricks get it wrong.' },
    { kind: 'text', md: md`
      ## itertools, math, random
      - \`itertools\`: \`chain\` (join iterables), \`combinations\`, \`product\`, \`groupby\` (needs sorted input), \`islice\`.
      - \`math\`: \`sqrt\`, \`ceil\`, \`floor\`, \`isclose\`, \`pi\`.
      - \`random\`: \`choice\`, \`shuffle\`, \`randint\`. Call \`random.seed(n)\` to make runs **reproducible** (tests,
        simulations). For passwords and tokens use the \`secrets\` module instead.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import random
        from itertools import combinations

        print(list(combinations("abc", 2)))
        random.seed(42)
        a = [random.randint(1, 100) for _ in range(3)]
        random.seed(42)
        b = [random.randint(1, 100) for _ in range(3)]
        print(a == b)
      `,
      options: [
        "[('a', 'b'), ('a', 'c'), ('b', 'c')]\nTrue",
        "[('a', 'b'), ('a', 'c'), ('b', 'c')]\nFalse",
        "[('a', 'b'), ('b', 'a'), ('a', 'c'), ('c', 'a'), ('b', 'c'), ('c', 'b')]\nTrue",
      ],
      answer: 0,
      explain:
        'Combinations ignore order, so ("b", "a") is not listed separately (that would be `permutations`). `random` is a pseudo-random generator: the same seed replays the same sequence, which is what makes randomized code testable.' },
    { kind: 'text', md: md`
      ## Third-party packages
      **PyPI** hosts hundreds of thousands of packages (\`requests\`, \`pytest\`, \`pandas\`). Install them
      with \`pip\` inside a **virtual environment** so each project has its own versions, and record
      them (\`requirements.txt\` or \`pyproject.toml\`) so teammates can reproduce your setup.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      python -m venv .venv
      source .venv/bin/activate      # Windows: .venv\Scripts\activate
      pip install pytest
      pip freeze > requirements.txt
    ` },
    { kind: 'mcq', q: 'You need to count word frequencies in a script. A teammate suggests adding a third-party package for it. What is the better call?',
      options: [
        'Add the package; more dependencies means less code',
        'Use `collections.Counter` from the standard library',
        'Write a custom counting class from scratch',
        'Copy the package source into your repo',
      ],
      answer: 1,
      explain:
        'Every dependency is code you must install, update, and trust. Python is "batteries included": check the stdlib docs (docs.python.org) first, and add a package when it clearly earns its place (e.g. `requests` for HTTP).' },
    { kind: 'fill', q: 'Type the command that creates a virtual environment in a folder named `.venv`:',
      accept: ['python -m venv .venv', 'python3 -m venv .venv', 'py -m venv .venv'],
      explain: '`python -m venv .venv` creates an isolated environment. Activate it, then `pip install` only affects this project. Add `.venv/` to `.gitignore`.' },
    { kind: 'exercise', id: 'py-modules-stdlib-ex', lang: 'python',
      prompt: md`
        Expenses are tuples \`(iso_date, category, amount)\`, e.g. \`("2024-01-15", "food", 12.5)\`.
        Write two functions using the standard library:

        - \`monthly_totals(expenses)\`: return \`{"2024-01": {"food": 12.5, ...}, ...}\` - totals per
          category per month, rounded to 2 decimals. Parse dates with \`date.fromisoformat\` so an invalid
          date raises \`ValueError\`.
        - \`top_categories(expenses, n=2)\`: return the \`n\` biggest categories overall as
          \`(category, total)\` pairs, largest first, totals rounded to 2 decimals.
      `,
      starter: md`
        from collections import Counter, defaultdict
        from datetime import date


        def monthly_totals(expenses):
            return {}


        def top_categories(expenses, n=2):
            return []
      `,
      solution: md`
        from collections import Counter, defaultdict
        from datetime import date


        def monthly_totals(expenses):
            months = defaultdict(lambda: defaultdict(float))
            for day, category, amount in expenses:
                month = date.fromisoformat(day).strftime("%Y-%m")
                months[month][category] += amount
            return {
                month: {cat: round(total, 2) for cat, total in cats.items()}
                for month, cats in months.items()
            }


        def top_categories(expenses, n=2):
            totals = Counter()
            for _, category, amount in expenses:
                totals[category] += amount
            return [(cat, round(total, 2)) for cat, total in totals.most_common(n)]
      `,
      tests: [
        { name: 'groups by month and category', code: md`
          data = [
              ("2024-01-03", "food", 10.0),
              ("2024-01-20", "food", 2.5),
              ("2024-01-05", "rent", 900),
              ("2024-02-01", "food", 7),
          ]
          out = monthly_totals(data)
          expected = {
              "2024-01": {"food": 12.5, "rent": 900},
              "2024-02": {"food": 7},
          }
          assert out == expected, out
        ` },
        { name: 'rounds totals to 2 decimals', code: md`
          out = monthly_totals([("2024-03-01", "fun", 0.1), ("2024-03-02", "fun", 0.2)])
          assert out == {"2024-03": {"fun": 0.3}}, out
        ` },
        { name: 'no expenses', code: md`
          assert monthly_totals([]) == {}
          assert top_categories([]) == []
        ` },
        { name: 'invalid date raises ValueError', code: md`
          try:
              monthly_totals([("2024-02-30", "food", 1)])
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError for Feb 30")
        ` },
        { name: 'top categories, largest first', code: md`
          data = [("2024-01-01", "food", 30), ("2024-02-01", "travel", 100),
                  ("2024-02-02", "food", 40), ("2024-02-03", "books", 15)]
          assert top_categories(data) == [("travel", 100), ("food", 70)]
          assert top_categories(data, n=3)[-1] == ("books", 15)
        ` },
        { name: 'n larger than number of categories', code: md`
          assert top_categories([("2024-01-01", "x", 1.005)], n=5) == [("x", 1.0)]
        ` },
      ],
      hints: [
        'Grouping two levels deep is a job for `defaultdict`. Counting totals overall is a job for `Counter`.',
        '`date.fromisoformat(day).strftime("%Y-%m")` gives the month key and validates the date at the same time.',
        'A nested default: `defaultdict(lambda: defaultdict(float))`. Convert to plain dicts with rounded values in a dict comprehension at the end. For the top list, `Counter.most_common(n)`.',
      ] },
  ],
  cards: [
    { front: 'What happens the first time you `import` a module?', back: 'Python runs the file once, caches the module in `sys.modules`, and binds the name. Later imports reuse it.' },
    { front: 'What is `__name__` when a file is run directly?', back: '`"__main__"`. When imported, it is the module name - hence the `if __name__ == "__main__":` guard.' },
    { front: 'Counter vs defaultdict?', back: 'Counter counts (missing = 0, `most_common`). defaultdict(factory) creates a default for any missing key - great for grouping.' },
    { front: 'How do you do date arithmetic?', back: 'With `date`/`datetime` and `timedelta`: `d + timedelta(days=7)`, `(d2 - d1).days`.' },
    { front: 'Why `random.seed(42)`?', back: 'Makes the pseudo-random sequence reproducible (tests, demos). Use `secrets` for security tokens.' },
    { front: 'Why use a virtual environment?', back: 'Each project gets its own isolated package versions; record them in requirements.txt or pyproject.toml.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          import sys

          with open("/tmp/cp_hello_mod.py", "w", encoding="utf-8") as f:
              f.write('print("loading", __name__)\nX = 1\n')

          sys.path.insert(0, "/tmp")
          import cp_hello_mod
          import cp_hello_mod
          print(cp_hello_mod.X)
        `,
        options: [
          'loading __main__\nloading __main__\n1',
          'loading cp_hello_mod\n1',
          'loading cp_hello_mod\nloading cp_hello_mod\n1',
          'loading __main__\n1',
        ],
        answer: 1,
        explain:
          'The module body runs only on the first import; the second import finds it cached in `sys.modules`. Inside an imported module, `__name__` is its module name, not "__main__".' },
      { kind: 'predict', lang: 'python',
        code: md`
          from itertools import groupby

          data = ["a", "b", "a", "a"]
          print([k for k, _ in groupby(data)])
          print([(k, len(list(g))) for k, g in groupby(sorted(data))])
        `,
        options: [
          "['a', 'b']\n[('a', 3), ('b', 1)]",
          "['a', 'b', 'a']\n[('a', 3), ('b', 1)]",
          "['a', 'b', 'a', 'a']\n[('a', 3), ('b', 1)]",
        ],
        answer: 1,
        explain:
          '`groupby` groups **consecutive** equal items only, so unsorted data gives "a" twice. Sort first (by the same key) to get one group per value - or use Counter if you only need counts.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import math

          print(math.floor(-2.5), math.ceil(-2.5), int(-2.5))
          print(round(2.5), round(3.5))
        `,
        options: ['-3 -2 -2\n2 4', '-2 -2 -2\n3 4', '-3 -2 -3\n3 4', '-3 -3 -2\n2 4'],
        answer: 0,
        explain:
          '`floor` goes down (-3), `ceil` goes up (-2), and `int()` truncates toward zero (-2). `round` uses banker\'s rounding: halves go to the nearest **even** number, so 2.5 -> 2 and 3.5 -> 4.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import Counter, namedtuple

          print(Counter("aab") + Counter("abc"))
          Pair = namedtuple("Pair", "left right")
          p = Pair(1, 2)
          print(p.left + p[1], p)
        `,
        options: [
          "Counter({'a': 3, 'b': 2, 'c': 1})\n3 Pair(left=1, right=2)",
          "Counter({'a': 2, 'b': 1, 'c': 1})\n3 Pair(left=1, right=2)",
          "Counter({'a': 3, 'b': 2, 'c': 1})\n3 (1, 2)",
        ],
        answer: 0,
        explain:
          'Adding Counters adds counts key by key. A namedtuple supports both attribute access and indexing, and its repr shows field names.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from datetime import date, timedelta

          start = date(2023, 1, 31)
          print(start + timedelta(days=30))
          print(date(2024, 12, 25).isoformat() > "2024-03-01")
        `,
        options: ['2023-02-31\nTrue', '2023-03-02\nTrue', '2023-02-28\nFalse', '2023-03-03\nTrue'],
        answer: 1,
        explain:
          'Jan 31 + 30 days skips February (28 days in 2023) and lands on Mar 2. ISO date strings ("YYYY-MM-DD") sort correctly as text, which is one reason that format is the standard for storage.' },
      { kind: 'mcq', q: 'Which module should generate a password-reset token?',
        options: ['`random`, seeded with the current time', '`random` without a seed', '`secrets`', '`itertools`'],
        answer: 2,
        explain:
          '`random` is predictable by design (that is what makes seeding useful). `secrets` uses the operating system\'s cryptographically secure source, e.g. `secrets.token_urlsafe(32)`.' },
      { kind: 'fill', q: 'Type the line that starts the "only when run directly" guard:',
        accept: ['if __name__ == "__main__":', "if __name__ == '__main__':", 'if __name__ == "__main__"', "if __name__ == '__main__'"],
        explain: 'Put the program\'s entry point (usually `main()`) under it, so importing the file in tests does not run the program.' },
    ],
    exercise: { kind: 'exercise', id: 'py-modules-stdlib-test', lang: 'python',
      prompt: md`
        A habit tracker stores the days you practiced as ISO strings. Write \`longest_streak(days)\` that
        returns the length of the longest run of **consecutive calendar days**.

        - Input may be unsorted and contain duplicates.
        - Streaks can cross month and year boundaries (and leap days).
        - Empty input -> 0. Invalid dates raise \`ValueError\`.

        Use \`date\` and \`timedelta\` - no string tricks.
      `,
      starter: md`
        from datetime import date, timedelta


        def longest_streak(days):
            return len(days)
      `,
      solution: md`
        from datetime import date, timedelta


        def longest_streak(days):
            dates = sorted({date.fromisoformat(d) for d in days})
            best = 0
            run = 0
            prev = None
            for d in dates:
                if prev is not None and d - prev == timedelta(days=1):
                    run += 1
                else:
                    run = 1
                best = max(best, run)
                prev = d
            return best
      `,
      tests: [
        { name: 'empty list', code: 'assert longest_streak([]) == 0' },
        { name: 'single day', code: 'assert longest_streak(["2024-05-01"]) == 1' },
        { name: 'finds the longest of several runs', code: md`
          days = ["2024-05-01", "2024-05-02", "2024-05-04", "2024-05-05", "2024-05-06"]
          assert longest_streak(days) == 3
        ` },
        { name: 'unsorted with duplicates', code: md`
          days = ["2024-05-03", "2024-05-01", "2024-05-02", "2024-05-02"]
          assert longest_streak(days) == 3
        ` },
        { name: 'crosses a year boundary', code: md`
          assert longest_streak(["2023-12-30", "2023-12-31", "2024-01-01"]) == 3
        ` },
        { name: 'leap day counts', code: md`
          assert longest_streak(["2024-02-28", "2024-02-29", "2024-03-01"]) == 3
          assert longest_streak(["2023-02-28", "2023-03-01"]) == 2
        ` },
        { name: 'same day-of-month in different months is not a streak', code: md`
          assert longest_streak(["2024-01-05", "2024-02-06"]) == 1
        ` },
        { name: 'invalid date raises ValueError', code: md`
          try:
              longest_streak(["2023-02-29"])
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
      ],
      hints: [
        'Turn the strings into a sorted list of unique `date` objects first; then it is a single pass.',
        'A set comprehension with `date.fromisoformat` removes duplicates; `sorted(...)` orders them.',
        'Walk the dates keeping the current run length: if `d - prev == timedelta(days=1)` extend the run, otherwise reset it to 1. Track the best.',
      ] },
  },
};

export default lesson;
