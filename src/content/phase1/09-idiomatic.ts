import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-idiomatic',
  title: 'Pythonic code reviewers expect',
  minutes: 17,
  summary:
    'Comprehensions, generators, zip/enumerate, any/all, sorting with keys, unpacking and PEP 8 - and when not to be clever.',
  blocks: [
    { kind: 'text', md: md`
      "Pythonic" code says **what** you want, not how to shuffle indexes to get it. It's not about
      being clever - it's about code a teammate can read in one pass.

      Most of these idioms replace a loop pattern you already know with a shorter, clearer form.
    ` },
    { kind: 'text', md: md`
      ## List comprehensions
      A comprehension is the **accumulate-in-a-loop** pattern written as one expression:
      \`[expression for item in iterable if condition]\`. Read it as "give me *expression* for each
      *item* (that passes *condition*)".
    ` },
    { kind: 'code', lang: 'python', code: md`
      # loop version
      evens_sq = []
      for n in range(6):
          if n % 2 == 0:
              evens_sq.append(n * n)

      # comprehension: same result
      evens_sq = [n * n for n in range(6) if n % 2 == 0]
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        words = ["Hi", "there", "", "you"]
        print([w.upper() for w in words if w])
      `,
      options: ["['HI', 'THERE', '', 'YOU']", "['HI', 'THERE', 'YOU']", "['Hi', 'there', 'you']", 'HI THERE YOU'],
      answer: 1,
      explain:
        '`if w` filters out the empty string (it is falsy), and `w.upper()` transforms the rest. The result is always a new list, shown with its repr.' },
    { kind: 'text', md: md`
      Same syntax with braces builds a **dict** (\`{key: value for ...}\`) or a **set**
      (\`{value for ...}\`). A dict comprehension is great for "build a lookup table".
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        words = ["hi", "hey", "hi"]
        lengths = {w: len(w) for w in words}
        print(lengths)
        print(sorted({len(w) for w in words}))
      `,
      options: [
        "{'hi': 2, 'hey': 3, 'hi': 2}\n[2, 2, 3]",
        "{'hi': 2, 'hey': 3}\n[2, 3]",
        "{'hi': 2, 'hey': 3}\n[2, 2, 3]",
      ],
      answer: 1,
      explain:
        'Dict keys are unique, so the second "hi" just overwrites the same key. The set comprehension also drops the duplicate 2. (We sort the set before printing because set order is not something to rely on.)' },
    { kind: 'text', md: md`
      ## When NOT to use one
      - **Side effects**: \`[print(x) for x in xs]\` builds a useless list of \`None\`s. Use a \`for\` loop.
      - **Deep nesting** or long conditions: if it doesn't fit on ~1-2 lines, a loop with good names reads better.
      - You need \`try/except\`, \`break\`, or several statements per item.
    ` },
    { kind: 'mcq', q: 'Which of these would a reviewer most likely ask you to rewrite as a plain loop?',
      options: [
        '`names = [u.name for u in users]`',
        '`[send_email(u) for u in users]`',
        '`ids = {u.id for u in users}`',
        '`by_id = {u.id: u for u in users}`',
      ],
      answer: 1,
      explain:
        'Comprehensions are for building a value. `send_email` is called for its side effect, and the list of return values is thrown away - a `for` loop states the intent honestly. The other three build a list, set, or dict you will use.' },
    { kind: 'text', md: md`
      ## Generator expressions
      Swap the brackets for parentheses and you get a **generator**: it produces items one at a time,
      on demand, without building a list. Perfect for feeding \`sum\`, \`max\`, \`any\`...

      \`total = sum(x * x for x in nums)\` - no extra parentheses needed inside a call.
      A generator is **one-shot**: once consumed, it's empty.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        squares = (n * n for n in [1, 2, 3])
        print(sum(squares))
        print(sum(squares))
      `,
      options: ['14\n14', '14\n0', '14\nError', '6\n6'],
      answer: 1,
      explain:
        'The first `sum` pulls every value out of the generator. The second finds it exhausted and sums nothing: 0. If you need the values twice, build a list instead.' },
    { kind: 'text', md: md`
      ## enumerate and zip
      Instead of \`for i in range(len(items))\`, use \`enumerate(items)\` to get index **and** item.
      Use \`zip(a, b)\` to walk two sequences side by side. \`zip\` stops at the **shortest** input.
    ` },
    { kind: 'code', lang: 'python', code: md`
      tasks = ["write tests", "fix bug"]
      for num, task in enumerate(tasks, start=1):
          print(f"{num}. {task}")

      names = ["ann", "bo"]
      scores = [91, 78]
      report = dict(zip(names, scores))  # {'ann': 91, 'bo': 78}
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        names = ["ann", "bo", "cy"]
        ages = [31, 25]
        for name, age in zip(names, ages):
            print(name, age)
      `,
      options: ['ann 31\nbo 25\ncy None', 'ann 31\nbo 25', 'IndexError', 'ann 31\nbo 25\ncy'],
      answer: 1,
      explain:
        '`zip` stops silently when the shorter input runs out, so "cy" is dropped. That silence can hide bugs; in Python 3.10+ `zip(a, b, strict=True)` raises an error on a length mismatch.' },
    { kind: 'text', md: md`
      ## any and all
      \`any(...)\` is True if at least one item is truthy; \`all(...)\` if every item is. Both
      **short-circuit**: they stop as soon as the answer is known. Pair them with a generator:
      \`any(n < 0 for n in nums)\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(any(n < 0 for n in [3, -1, 2]))
        print(all([]), any([]))
      `,
      options: ['True\nFalse False', 'True\nTrue False', 'False\nTrue True', 'True\nFalse True'],
      answer: 1,
      explain:
        '-1 is negative, so `any` is True. For an empty input, `all` is True ("no item failed") and `any` is False ("no item passed"). Remember the empty case when using `all` for validation.' },
    { kind: 'text', md: md`
      ## Sorting with key, min and max
      \`sorted(xs)\` returns a **new** list; \`xs.sort()\` sorts in place and returns \`None\`.
      Pass \`key=\` a function that computes what to compare, and \`reverse=True\` for descending.
      \`min\` and \`max\` take \`key=\` too. A **lambda** is a small, unnamed one-expression function.

      For multi-level sorts, return a tuple: \`key=lambda p: (-p["score"], p["name"])\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        words = ["kiwi", "Fig", "apple", "date"]
        print(sorted(words))
        print(sorted(words, key=str.lower))
        print(max(words, key=len))
      `,
      options: [
        "['apple', 'date', 'Fig', 'kiwi']\n['apple', 'date', 'Fig', 'kiwi']\napple",
        "['Fig', 'apple', 'date', 'kiwi']\n['apple', 'date', 'Fig', 'kiwi']\napple",
        "['Fig', 'apple', 'date', 'kiwi']\n['apple', 'date', 'Fig', 'kiwi']\nkiwi",
      ],
      answer: 1,
      explain:
        'Plain string sorting compares character codes, and uppercase letters come before lowercase, so "Fig" sorts first. `key=str.lower` compares lowercased copies (the output keeps the original words). `max(..., key=len)` returns the longest word, "apple".' },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [3, 1, 2]
        result = nums.sort()
        print(result, nums)
      `,
      options: ['[1, 2, 3] [1, 2, 3]', 'None [1, 2, 3]', '[1, 2, 3] [3, 1, 2]', 'None [3, 1, 2]'],
      answer: 1,
      explain:
        '`list.sort()` mutates the list and returns `None` (a Python convention for in-place methods). Use `sorted(nums)` when you want a new sorted list as a value.' },
    { kind: 'text', md: md`
      ## Unpacking
      Unpack sequences straight into names. A starred name collects "the rest" into a list.
      Use \`_\` for values you don't need, and swap without a temp variable: \`a, b = b, a\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        first, *middle, last = [1, 2, 3, 4, 5]
        print(middle)
        head, *tail = [7]
        print(head, tail)
      `,
      options: ['[2, 3, 4]\n7 []', '(2, 3, 4)\n7 None', '[2, 3, 4]\n7 [7]', '2\n7 []'],
      answer: 0,
      explain:
        'The starred name always gets a **list**, possibly empty. With one item, `head` takes it and `tail` is `[]`.' },
    { kind: 'text', md: md`
      ## PEP 8: the shared style guide
      - \`snake_case\` for functions and variables, \`PascalCase\` for classes, \`UPPER_CASE\` for constants.
      - 4-space indents, lines around 79-99 chars, spaces around \`=\` in assignments but not in \`f(x=1)\`.
      - \`if items:\` instead of \`if len(items) > 0:\`; \`x is None\`, never \`x == None\`; no \`== True\`.

      > Teams don't argue about this by hand - formatters like **black** or **ruff format** apply it automatically.
    ` },
    { kind: 'mcq', q: 'Which line follows PEP 8 and common idioms?',
      options: [
        '`if len(cart) > 0 and isPaid == True:`',
        '`if cart and is_paid:`',
        '`if cart != [] and is_paid is True:`',
        '`If Cart and IsPaid:`',
      ],
      answer: 1,
      explain:
        'Empty containers are falsy, so `if cart` says "if the cart has anything". Booleans are tested directly, and names use snake_case. Comparing to `True` or `[]` is noise reviewers flag.' },
    { kind: 'fill', q: 'Which built-in gives you both the index and the item while looping? (just its name)',
      accept: ['enumerate', 'enumerate()'],
      explain: '`for i, item in enumerate(items):` replaces `for i in range(len(items))`. Use `start=1` for human-friendly numbering.' },
    { kind: 'exercise', id: 'py-idiomatic-ex', lang: 'python',
      prompt: md`
        Write \`top_customers(orders, n)\`. \`orders\` is a list of \`(name, amount)\` tuples (a customer can
        appear many times). Return a list of the \`n\` customer **names** with the highest total spend.

        - Highest total first; ties broken alphabetically by name.
        - If there are fewer than \`n\` customers, return them all.
        - Aim for idiomatic code: unpacking, a key function, a comprehension.
      `,
      starter: md`
        def top_customers(orders, n):
            pass
      `,
      solution: md`
        def top_customers(orders, n):
            totals = {}
            for name, amount in orders:
                totals[name] = totals.get(name, 0) + amount
            ranked = sorted(totals.items(), key=lambda kv: (-kv[1], kv[0]))
            return [name for name, _ in ranked[:n]]
      `,
      tests: [
        { name: 'sums repeat customers', code: md`
          orders = [("ann", 30), ("bo", 50), ("ann", 25)]
          assert top_customers(orders, 1) == ["ann"]
        ` },
        { name: 'highest first', code: md`
          orders = [("a", 5), ("b", 20), ("c", 10)]
          assert top_customers(orders, 3) == ["b", "c", "a"]
        ` },
        { name: 'ties broken alphabetically', code: md`
          orders = [("zed", 10), ("amy", 10), ("kai", 4)]
          assert top_customers(orders, 2) == ["amy", "zed"]
        ` },
        { name: 'n larger than number of customers', code: 'assert top_customers([("x", 1)], 5) == ["x"]' },
        { name: 'no orders', code: 'assert top_customers([], 3) == []' },
        { name: 'n = 0', code: 'assert top_customers([("x", 1)], 0) == []' },
      ],
      hints: [
        'Two steps: total per customer (counting with a dict), then rank the totals.',
        'Sort `totals.items()` with a key that returns a tuple: the negative total first (for descending), then the name.',
        'Slice the sorted pairs with `[:n]` and keep only the names with a comprehension.',
      ] },
  ],
  cards: [
    { front: 'Comprehension shape?', back: '`[expr for x in items if cond]` - also `{k: v for ...}` (dict) and `{v for ...}` (set).' },
    { front: 'List comprehension vs generator expression?', back: '`[...]` builds the whole list now; `(...)` yields items lazily, one pass only.' },
    { front: '`all([])` and `any([])`?', back: '`all([])` is True, `any([])` is False.' },
    { front: '`sorted(xs)` vs `xs.sort()`?', back: '`sorted` returns a new list; `.sort()` sorts in place and returns `None`.' },
    { front: 'How do you sort by score descending, then name?', back: '`sorted(items, key=lambda p: (-p.score, p.name))`' },
    { front: 'What does `zip` do with inputs of different lengths?', back: 'Stops at the shortest. Use `strict=True` to raise on mismatch.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          g = (n for n in range(5))
          print(3 in g)
          print(list(g))
        `,
        options: ['True\n[0, 1, 2, 3, 4]', 'True\n[4]', 'True\n[]', 'True\n[3, 4]'],
        answer: 1,
        explain:
          '`3 in g` consumes the generator up to and including 3 to find it. What is left is only 4. Generators are one-way streams: anything you read is gone.' },
      { kind: 'predict', lang: 'python',
        code: md`
          words = ["a", "bb", "c"]
          print({len(w): w for w in words})
        `,
        options: ["{1: 'a', 2: 'bb'}", "{1: 'c', 2: 'bb'}", "{1: ['a', 'c'], 2: ['bb']}", "{1: 'a', 2: 'bb', 1: 'c'}"],
        answer: 1,
        explain:
          'Both "a" and "c" have key 1. Later assignments to the same key overwrite earlier ones, so "c" wins. Dict keys keep their first-insertion position, which is why 1 still comes first.' },
      { kind: 'predict', lang: 'python',
        code: md`
          pairs = [("b", 2), ("a", 2), ("c", 1)]
          print(sorted(pairs, key=lambda p: p[1]))
        `,
        options: [
          "[('c', 1), ('a', 2), ('b', 2)]",
          "[('c', 1), ('b', 2), ('a', 2)]",
          "[('b', 2), ('a', 2), ('c', 1)]",
        ],
        answer: 1,
        explain:
          'Python sorting is **stable**: items with equal keys keep their original order. Only the number is compared, so ("b", 2) stays ahead of ("a", 2). To break ties by name, use a tuple key.' },
      { kind: 'predict', lang: 'python',
        code: md`
          rows = [[1, 2], [3], []]
          print([x * 10 for row in rows for x in row])
          print(["even" if n % 2 == 0 else "odd" for n in range(3)])
        `,
        options: [
          "[10, 20, 30]\n['even', 'odd', 'even']",
          "[[10, 20], [30], []]\n['even', 'odd', 'even']",
          "[10, 20, 30]\n['odd', 'even', 'odd']",
        ],
        answer: 0,
        explain:
          'Multiple `for` clauses read left to right like nested loops, producing a flat list. A conditional *expression* (`a if cond else b`) goes before the `for`; a filter `if` goes after it.' },
      { kind: 'predict', lang: 'python',
        code: md`
          print(dict(zip("abc", range(5))))
          print(max([], default=0), min([4, 2], key=lambda n: -n))
        `,
        options: [
          "{'a': 0, 'b': 1, 'c': 2}\n0 4",
          "{'a': 0, 'b': 1, 'c': 2}\n0 2",
          "{'a': 0, 'b': 1, 'c': 2, 3: None, 4: None}\n0 4",
        ],
        answer: 0,
        explain:
          '`zip` stops after "c". `max` of an empty sequence would raise ValueError, but `default=0` covers it. `min` with key `-n` picks the item whose negative is smallest, i.e. the largest number, 4.' },
      { kind: 'mcq', q: 'Which version is the most idiomatic way to check that every order has a positive quantity?',
        options: [
          '`ok = len([o for o in orders if o.qty > 0]) == len(orders)`',
          '`ok = all(o.qty > 0 for o in orders)`',
          '`ok = True` then a for loop that sets `ok = False` and never breaks',
          '`ok = not any([o.qty <= 0 for o in orders]) == True`',
        ],
        answer: 1,
        explain:
          '`all` with a generator states the intent directly and short-circuits at the first failure. The first option builds a throwaway list and walks everything; the last builds a list and adds a pointless `== True`.' },
      { kind: 'mcq', q: 'PEP 8 discourages `square = lambda x: x * x`. Why?',
        options: [
          'Lambdas are slower than def functions',
          'If it needs a name, use `def`: you get a real name in tracebacks and room for a docstring',
          'Lambdas cannot take arguments',
          'Lambdas are deprecated in Python 3',
        ],
        answer: 1,
        explain:
          'A lambda assigned to a name is just a worse `def`: tracebacks show `<lambda>` and you cannot add a docstring. Lambdas shine inline, e.g. as a `key=` argument.' },
    ],
    exercise: { kind: 'exercise', id: 'py-idiomatic-test', lang: 'python',
      prompt: md`
        Write \`grade_report(students)\`. \`students\` is a dict mapping a name to a list of scores.
        Return a list of strings like \`"1. Ana: 91.5"\`:

        - one line per student **who has at least one score** (skip empty lists)
        - average rounded to 1 decimal
        - ordered by average (highest first), ties by name A-Z
        - numbered from 1
      `,
      starter: md`
        def grade_report(students):
            lines = []
            for i in range(len(students)):
                pass
            return lines
      `,
      solution: md`
        def grade_report(students):
            averages = {
                name: round(sum(scores) / len(scores), 1)
                for name, scores in students.items()
                if scores
            }
            ranked = sorted(averages.items(), key=lambda kv: (-kv[1], kv[0]))
            return [
                f"{i}. {name}: {avg}"
                for i, (name, avg) in enumerate(ranked, start=1)
            ]
      `,
      tests: [
        { name: 'orders by average', code: md`
          out = grade_report({"bo": [70, 80], "ana": [90, 93]})
          assert out == ["1. ana: 91.5", "2. bo: 75.0"], out
        ` },
        { name: 'skips students with no scores', code: md`
          out = grade_report({"x": [], "y": [50]})
          assert out == ["1. y: 50.0"], out
        ` },
        { name: 'ties broken by name', code: md`
          out = grade_report({"zoe": [80], "amy": [80], "max": [99]})
          assert out == ["1. max: 99.0", "2. amy: 80.0", "3. zoe: 80.0"], out
        ` },
        { name: 'rounds to one decimal', code: md`
          out = grade_report({"kim": [1, 2, 2]})
          assert out == ["1. kim: 1.7"], out
        ` },
        { name: 'empty input', code: 'assert grade_report({}) == []' },
      ],
      hints: [
        'Build name -> average first (skipping empty lists), then sort, then format.',
        'A dict comprehension with an `if scores` filter computes the averages. Sort `items()` with a tuple key `(-avg, name)`.',
        'Use `enumerate(ranked, start=1)` and unpack `(name, avg)` inside it to build each formatted line.',
      ] },
  },
};

export default lesson;
