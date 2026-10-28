import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-functional',
  title: 'Functional tools: functools, itertools, operator',
  minutes: 16,
  summary:
    'Write pure functions over immutable data, sort like a pro with key functions, and use functools and itertools - including the groupby pitfall - instead of hand-rolled loops.',
  blocks: [
    { kind: 'text', md: md`
      Python is multi-paradigm, and senior engineers borrow the best ideas from functional
      programming:

      - **Pure functions**: the result depends only on the arguments, and nothing outside changes
        (no mutation, no I/O, no global state). They're trivial to test, safe to cache and easy to reason about.
      - **Immutability**: return new values instead of changing existing ones, so data can't change
        under someone else's feet.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from dataclasses import dataclass, replace

      # impure: reads and changes state outside itself
      history = []
      def add_tax_impure(price):
          history.append(price)
          return price * 1.2

      # pure: same inputs -> same output, no side effects
      def with_tax(price, rate):
          return round(price * (1 + rate), 2)

      @dataclass(frozen=True)
      class Order:
          id: int
          status: str

      o = Order(1, "new")
      shipped = replace(o, status="shipped")   # a new object
      print(o.status, shipped.status, with_tax(10, 0.2))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def top_two(scores):
            scores.sort(reverse=True)
            return scores[:2]

        data = [3, 9, 1, 7]
        best = top_two(data)
        print(best, data)
      `,
      options: [
        '[9, 7] [3, 9, 1, 7]',
        '[9, 7] [9, 7, 3, 1]',
        '[9, 7] [1, 3, 7, 9]',
        'None [9, 7, 3, 1]',
      ],
      answer: 1,
      explain:
        '`.sort()` sorts the caller\'s list in place - a hidden side effect that reorders `data`. The pure version is `sorted(scores, reverse=True)[:2]`, which builds a new list and leaves the input alone.' },
    { kind: 'text', md: md`
      ## map and filter vs comprehensions
      \`map(f, xs)\` and \`filter(pred, xs)\` return **lazy iterators** (lesson 1 rules apply: single use).
      With a named function they read fine: \`map(str.strip, lines)\`. With a \`lambda\`, a comprehension
      is almost always clearer, and it's what most Python teams prefer.
    ` },
    { kind: 'code', lang: 'python', code: md`
      nums = [4, -1, 9, 0, -7]

      a = list(map(lambda n: n * n, filter(lambda n: n > 0, nums)))
      b = [n * n for n in nums if n > 0]     # same, clearer
      c = list(map(abs, nums))               # fine: named function
      print(a == b, c)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = map(int, ["1", "2", "3"])
        print(sum(nums), sum(nums))
      `,
      options: ['6 6', '6 0', '[1, 2, 3] 0', 'TypeError'],
      answer: 1,
      explain:
        '`map` returns a lazy, single-use iterator. The first `sum` consumes it; the second sees nothing and returns 0. Wrap it in `list(...)` if you need it twice.' },
    { kind: 'text', md: md`
      ## Sorting with key functions
      \`sorted(items, key=f)\` sorts by \`f(item)\`. Sort by several fields with a tuple key; flip a
      **numeric** field with \`-\`. The \`operator\` module has fast, readable key builders:
      \`itemgetter("age")\` for dicts and tuples, \`attrgetter("name")\` for objects.

      Python's sort is **stable**: items with equal keys keep their original order. That makes
      multi-pass sorting work - sort by the secondary key first, then by the primary.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from operator import itemgetter

      people = [
          {"name": "bo", "age": 31},
          {"name": "ana", "age": 25},
          {"name": "cy", "age": 31},
      ]
      by_age = sorted(people, key=itemgetter("age"))
      print([p["name"] for p in by_age])     # ['ana', 'bo', 'cy']

      # oldest first, ties alphabetical
      s = sorted(people, key=lambda p: (-p["age"], p["name"]))
      print([p["name"] for p in s])          # ['bo', 'cy', 'ana']
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from operator import itemgetter

        rows = [("bo", "b"), ("ana", "a"), ("cy", "b"), ("di", "a")]
        rows.sort(key=itemgetter(0), reverse=True)
        rows.sort(key=itemgetter(1))
        print([r[0] for r in rows])
      `,
      options: [
        "['ana', 'di', 'bo', 'cy']",
        "['di', 'ana', 'cy', 'bo']",
        "['ana', 'bo', 'cy', 'di']",
        "['di', 'cy', 'bo', 'ana']",
      ],
      answer: 1,
      explain:
        'The first pass orders names Z to A: di, cy, bo, ana. The second pass groups by letter, and stability keeps that Z-to-A order inside each group: a -> di, ana; b -> cy, bo. Two stable passes = primary key letter, secondary key name descending.' },
    { kind: 'text', md: md`
      ## functools
      - \`partial(f, *args, **kwargs)\`: pre-fill some arguments, get a new function.
      - \`reduce(f, items, initial)\`: fold a sequence into one value. Prefer \`sum\`, \`max\`, \`any\`,
        \`"".join\` or a plain loop when they say it more clearly.
      - \`cache\` / \`lru_cache\`: memoization (see the decorators lesson).
      - \`singledispatch\`: one function name, different implementations chosen by the **type of the
        first argument**.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import operator
      from functools import partial, reduce

      def power(base, exp):
          return base ** exp

      square = partial(power, exp=2)
      print(square(7))                               # 49
      print(reduce(operator.mul, [1, 2, 3, 4], 1))   # 24
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from functools import reduce

        def merge(acc, d):
            return {**acc, **d}

        configs = [{"a": 1}, {"b": 2}, {"a": 3}]
        print(reduce(merge, configs, {}))
        print(reduce(merge, [], {"default": True}))
      `,
      options: [
        "{'a': 1, 'b': 2}\n{'default': True}",
        "{'a': 3, 'b': 2}\n{'default': True}",
        "{'a': 3, 'b': 2}\n{}",
        "{'b': 2, 'a': 3}\nTypeError",
      ],
      answer: 1,
      explain:
        'reduce folds left to right; later dicts win, so "a" ends as 3 (keeping its first-insertion position). With an empty list, reduce returns the initial value unchanged. Without an initial value it would raise TypeError on an empty list.' },
    { kind: 'code', lang: 'python', code: md`
      from datetime import date
      from functools import singledispatch

      @singledispatch
      def describe(value):                 # fallback
          return f"unknown: {type(value).__name__}"

      @describe.register
      def _(value: date):
          return f"date {value.isoformat()}"

      @describe.register
      def _(value: list):
          return f"list of {len(value)}"

      print(describe(date(2024, 5, 1)), "|", describe([1, 2]),
            "|", describe(3.5))
    ` },
    { kind: 'mcq', q: '`describe` above gets one more implementation registered for `int`. What does `describe(True)` use?',
      options: [
        'The fallback, because bool was not registered',
        'The int implementation, because bool is a subclass of int',
        'It raises TypeError',
        'Both implementations, in order',
      ],
      answer: 1,
      explain:
        'singledispatch walks the argument type\'s MRO and picks the closest registered class. `bool` inherits from `int`, so the int version wins unless you register `bool` separately. The same rule sends `datetime` values to a `date` implementation.' },
    { kind: 'text', md: md`
      ## itertools: loops you don't have to write
      All lazy, all fast. The ones you'll use most:
    ` },
    { kind: 'code', lang: 'python', code: md`
      from itertools import (accumulate, chain, combinations,
                             islice, product)

      print(list(chain([1, 2], (3,), "ab")))  # [1, 2, 3, 'a', 'b']
      print(list(islice(range(100), 2, 8, 2)))  # [2, 4, 6]
      print(list(product("ab", [0, 1])))
      # [('a', 0), ('a', 1), ('b', 0), ('b', 1)]
      print(list(combinations([1, 2, 3], 2)))
      # [(1, 2), (1, 3), (2, 3)]
      print(list(accumulate([5, -2, 4])))     # [5, 3, 7]
    ` },
    { kind: 'text', md: md`
      ## The groupby pitfall
      \`groupby(items, key)\` groups **consecutive** items with the same key - like the Unix \`uniq\`
      command, not like SQL's GROUP BY. If equal keys aren't next to each other, you get the same key
      several times.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from itertools import groupby

        words = ["apple", "bob", "avocado", "banana"]
        for letter, group in groupby(words, key=lambda w: w[0]):
            print(letter, list(group))
      `,
      options: [
        "a ['apple', 'avocado']\nb ['bob', 'banana']",
        "a ['apple']\nb ['bob']\na ['avocado']\nb ['banana']",
        "a ['apple', 'avocado']",
        "a ['avocado']\nb ['banana']",
      ],
      answer: 1,
      explain:
        'Each time the key changes, groupby starts a new group - it never looks ahead. Sort by the **same key** first (`sorted(words, key=first_letter)`), or use a `defaultdict(list)` when you just need buckets.' },
    { kind: 'code', lang: 'python', code: md`
      from collections import defaultdict
      from itertools import groupby

      def first(w):
          return w[0]

      words = ["apple", "bob", "avocado", "banana"]
      for k, g in groupby(sorted(words, key=first), key=first):
          print(k, list(g))      # a [...2 words], b [...2 words]

      buckets = defaultdict(list)   # no sorting needed
      for w in words:
          buckets[first(w)].append(w)
      print(dict(buckets))
    ` },
    { kind: 'fill', q: 'Complete the key that sorts objects by their `.name` attribute: `sorted(users, key=____)` (using the operator module, imported as `from operator import attrgetter`)',
      accept: ['attrgetter("name")', "attrgetter('name')"],
      explain:
        '`attrgetter("name")` builds a function equivalent to `lambda u: u.name`. With several names, `attrgetter("last", "first")` returns a tuple - a ready-made multi-field key.' },
    { kind: 'exercise', id: 'p3-functional-ex', lang: 'python',
      prompt: md`
        The sales dashboard shows wrong totals, and an analyst noticed their data gets reordered.
        Fix and finish the module:

        - \`group_totals(rows, key)\`: return a dict mapping each value of \`row[key]\` to the sum of
          \`row["amount"]\`. Rows arrive in **any order**. Don't mutate \`rows\`.
        - \`rank(totals)\`: \`(name, total)\` pairs, highest total first; ties ordered by name A-Z.
        - \`running_totals(amounts)\`: a list of cumulative sums (\`[5, -2, 4]\` -> \`[5, 3, 7]\`).
        - \`by_region\`: a module-level function built with \`functools.partial\` so that
          \`by_region(rows) == group_totals(rows, key="region")\`.
      `,
      starter: md`
        from functools import partial
        from itertools import accumulate, groupby


        def group_totals(rows, key):
            totals = {}
            for k, group in groupby(rows, key=lambda r: r[key]):
                totals[k] = sum(r["amount"] for r in group)
            return totals


        def rank(totals):
            pass


        def running_totals(amounts):
            pass
      `,
      solution: md`
        from functools import partial
        from itertools import accumulate, groupby
        from operator import itemgetter


        def group_totals(rows, key):
            get_key = itemgetter(key)
            ordered = sorted(rows, key=get_key)      # new list: input untouched
            return {
                k: sum(r["amount"] for r in group)
                for k, group in groupby(ordered, key=get_key)
            }


        def rank(totals):
            return sorted(totals.items(), key=lambda kv: (-kv[1], kv[0]))


        def running_totals(amounts):
            return list(accumulate(amounts))


        by_region = partial(group_totals, key="region")
      `,
      tests: [
        { name: 'group_totals works on unsorted rows', code: md`
          ROWS = [
              {"region": "EU", "rep": "ana", "amount": 120},
              {"region": "US", "rep": "bo", "amount": 80},
              {"region": "EU", "rep": "cy", "amount": 30},
              {"region": "US", "rep": "ana", "amount": 50},
              {"region": "APAC", "rep": "bo", "amount": 70},
          ]
          got = group_totals(ROWS, "region")
          assert got == {"EU": 150, "US": 130, "APAC": 70}, got
          assert group_totals(ROWS, "rep") == {"ana": 170, "bo": 150, "cy": 30}
          assert group_totals([], "rep") == {}
        ` },
        { name: 'group_totals does not reorder the input', code: md`
          before = [r["rep"] for r in ROWS]
          group_totals(ROWS, "region")
          assert [r["rep"] for r in ROWS] == before, "rows were reordered: use sorted(), not .sort()"
        ` },
        { name: 'rank: highest first, ties by name', code: md`
          got = rank({"bo": 150, "ana": 150, "cy": 30, "di": 200})
          assert got == [("di", 200), ("ana", 150), ("bo", 150), ("cy", 30)], got
          assert rank({}) == []
        ` },
        { name: 'running_totals', code: md`
          assert running_totals([5, -2, 4]) == [5, 3, 7]
          assert running_totals([]) == []
          assert running_totals((1, 1, 1)) == [1, 2, 3], "should accept any iterable and return a list"
        ` },
        { name: 'by_region is a partial of group_totals', code: md`
          from functools import partial as _partial
          assert isinstance(by_region, _partial), "build by_region with functools.partial"
          assert by_region(ROWS) == {"EU": 150, "US": 130, "APAC": 70}
        ` },
      ],
      hints: [
        '`groupby` only merges neighbours. Sort a **copy** of the rows by the same key first: `sorted(rows, key=...)` returns a new list.',
        'For `rank`, sort `totals.items()` with a tuple key: negate the total for descending, keep the name as-is for A-Z ties.',
        '`list(accumulate(amounts))` gives running sums. `partial(group_totals, key="region")` pre-fills the key argument.',
      ] },
  ],
  cards: [
    { front: 'What makes a function pure?', back: 'Its result depends only on its arguments, and it has no side effects (no mutation of inputs/globals, no I/O). Easy to test, cache and reuse.' },
    { front: '`sorted(x)` vs `x.sort()`?', back: '`sorted` returns a new list and accepts any iterable. `.sort()` mutates the list in place and returns None.' },
    { front: 'The groupby pitfall', back: '`itertools.groupby` only groups consecutive equal keys. Sort by the same key first, or use `defaultdict(list)`.' },
    { front: 'What do `itemgetter` / `attrgetter` do?', back: 'Build key functions: `itemgetter("age")` is `lambda x: x["age"]`; `attrgetter("name")` is `lambda x: x.name`. Several names give a tuple key.' },
    { front: '`functools.partial` and `singledispatch`?', back: '`partial` pre-fills arguments to make a new function. `singledispatch` picks an implementation by the type of the first argument (following inheritance).' },
    { front: 'Is Python\'s sort stable? Why care?', back: 'Yes: equal keys keep their original order. So you can sort in passes (secondary key first, then primary), and `reverse=True` keeps ties in original order.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from itertools import groupby

          groups = {k: g for k, g in groupby("aabbb")}
          print({k: list(g) for k, g in groups.items()})
        `,
        options: [
          "{'a': ['a', 'a'], 'b': ['b', 'b', 'b']}",
          "{'a': [], 'b': []}",
          "{'a': [], 'b': ['b', 'b', 'b']}",
          "{'a': ['a', 'a'], 'b': []}",
        ],
        answer: 1,
        explain:
          'Each group is a lazy view onto the shared underlying iterator. Advancing groupby to the next key invalidates the previous group, and finishing the loop consumes the last one. Materialize each group immediately: `{k: list(g) for k, g in groupby(...)}`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from functools import lru_cache

          calls = []

          @lru_cache(maxsize=2)
          def load(key):
              calls.append(key)
              return key.upper()

          for k in ["a", "b", "a", "c", "b"]:
              load(k)
          print(calls)
        `,
        options: [
          "['a', 'b', 'c']",
          "['a', 'b', 'c', 'b']",
          "['a', 'b', 'a', 'c', 'b']",
          "['a', 'b', 'c', 'a']",
        ],
        answer: 1,
        explain:
          'With room for two: a, b are misses. "a" is a hit and becomes most recently used. "c" is a miss and evicts the least recently used, "b". So the final "b" is a miss again.' },
      { kind: 'predict', lang: 'python',
        code: md`
          words = ["bb", "a", "cc", "d"]
          print(sorted(words, key=len, reverse=True))
        `,
        options: [
          "['cc', 'bb', 'd', 'a']",
          "['bb', 'cc', 'a', 'd']",
          "['bb', 'cc', 'd', 'a']",
          "['a', 'd', 'bb', 'cc']",
        ],
        answer: 1,
        explain:
          '`reverse=True` is not "sort, then reverse the list": it keeps the sort stable, so equal-length words stay in their original order ("bb" before "cc", "a" before "d"). The first option is what `sorted(...)[::-1]` would give.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from functools import partial

          def greet(greeting, name, punct="."):
              return f"{greeting}, {name}{punct}"

          hi = partial(greet, "Hi", punct="!")
          print(hi("ana"), hi("bo", punct="?"))
        `,
        options: ['Hi, ana! Hi, bo!', 'Hi, ana! Hi, bo?', 'Hi, ana. Hi, bo?', 'TypeError'],
        answer: 1,
        explain:
          'The partial pre-fills `greeting` positionally and `punct` as a keyword default. Keywords passed at call time override the stored ones, so the second call ends with "?".' },
      { kind: 'predict', lang: 'python',
        code: md`
          from itertools import combinations, permutations, product

          print(len(list(combinations("abcd", 2))),
                len(list(permutations("abcd", 2))),
                len(list(product("ab", repeat=3))))
        `,
        options: ['6 12 8', '12 6 8', '6 12 6', '4 8 6'],
        answer: 0,
        explain:
          'combinations ignore order: C(4,2) = 6. permutations count order: 4 x 3 = 12. product with repeat=3 is every 3-character string over {a, b}: 2^3 = 8. These grow fast - always estimate the count before looping over them.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from itertools import accumulate

          print(list(accumulate([3, 1, 4, 1, 5], max)))
          print(list(accumulate([1, 2, 3], initial=100)))
        `,
        options: [
          '[3, 3, 4, 4, 5]\n[101, 103, 106]',
          '[3, 3, 4, 4, 5]\n[100, 101, 103, 106]',
          '[3, 1, 4, 1, 5]\n[100, 101, 103, 106]',
          '[5]\n[106]',
        ],
        answer: 1,
        explain:
          'accumulate applies any two-argument function cumulatively - with `max` you get the running maximum. `initial` is emitted first, so the output is one longer than the input.' },
      { kind: 'mcq', q: 'Which of these functions is pure?',
        options: [
          '`def stamp(msg): return f"{datetime.now()} {msg}"`',
          '`def add_item(cart, item): cart.append(item); return cart`',
          '`def total(prices, tax): return round(sum(prices) * (1 + tax), 2)`',
          '`def roll(): return random.randint(1, 6)`',
        ],
        answer: 2,
        explain:
          '`total` depends only on its arguments and changes nothing. The others read hidden inputs (the clock, a random generator) or mutate their argument - which is why they need injected clocks, seeded randomness or copies to be testable.' },
      { kind: 'mcq', q: 'In a code review, which version would most Python teams ask for?',
        options: [
          '`list(map(lambda u: u.email, filter(lambda u: u.active, users)))`',
          '`[u.email for u in users if u.active]`',
          '`reduce(lambda acc, u: acc + [u.email] if u.active else acc, users, [])`',
          'A `for` loop with `index` from `range(len(users))`',
        ],
        answer: 1,
        explain:
          'The comprehension says filter-then-transform in one readable line. map/filter with lambdas adds noise, reduce hides a simple collection behind an accumulator, and index-based loops are the least idiomatic option.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-functional-test', lang: 'python',
      prompt: md`
        \`json.dumps\` can't handle dates, Decimals, enums, sets or dataclasses. Write
        \`to_jsonable(value)\` with \`functools.singledispatch\` that converts a value - recursively - into
        JSON-safe data:

        | input | output |
        | --- | --- |
        | str, int, float, bool, None | unchanged |
        | date / datetime | \`.isoformat()\` string |
        | Decimal | \`str(value)\` - never a float |
        | Enum member | its \`.value\`, converted |
        | list, tuple | list of converted items |
        | set, frozenset | **sorted** list of converted items |
        | dict | dict with \`str(key)\` keys and converted values |
        | dataclass instance | dict of its fields, converted |
        | anything else | \`TypeError\` naming the type |
      `,
      starter: md`
        from functools import singledispatch


        @singledispatch
        def to_jsonable(value):
            return value
      `,
      solution: md`
        from dataclasses import fields, is_dataclass
        from datetime import date
        from decimal import Decimal
        from enum import Enum
        from functools import singledispatch


        @singledispatch
        def to_jsonable(value):
            if is_dataclass(value) and not isinstance(value, type):
                return {f.name: to_jsonable(getattr(value, f.name)) for f in fields(value)}
            raise TypeError(f"cannot convert {type(value).__name__} to JSON")


        @to_jsonable.register(str)
        @to_jsonable.register(int)
        @to_jsonable.register(float)
        @to_jsonable.register(type(None))
        def _(value):
            return value


        @to_jsonable.register
        def _(value: date):
            return value.isoformat()


        @to_jsonable.register
        def _(value: Decimal):
            return str(value)


        @to_jsonable.register
        def _(value: Enum):
            return to_jsonable(value.value)


        @to_jsonable.register(list)
        @to_jsonable.register(tuple)
        def _(value):
            return [to_jsonable(v) for v in value]


        @to_jsonable.register(set)
        @to_jsonable.register(frozenset)
        def _(value):
            return sorted(to_jsonable(v) for v in value)


        @to_jsonable.register
        def _(value: dict):
            return {str(k): to_jsonable(v) for k, v in value.items()}
      `,
      tests: [
        { name: 'primitives pass through unchanged', code: md`
          for v in ["hi", 3, 2.5, True, None]:
              assert to_jsonable(v) == v and type(to_jsonable(v)) is type(v), v
        ` },
        { name: 'dates and datetimes become ISO strings', code: md`
          from datetime import date, datetime
          assert to_jsonable(date(2024, 5, 1)) == "2024-05-01"
          assert to_jsonable(datetime(2024, 5, 1, 9, 30)) == "2024-05-01T09:30:00"
        ` },
        { name: 'Decimal becomes a string, not a float', code: md`
          from decimal import Decimal
          assert to_jsonable(Decimal("19.99")) == "19.99"
        ` },
        { name: 'enums become their (converted) value', code: md`
          from enum import Enum

          class Status(Enum):
              OPEN = "open"
              DUE = date(2024, 6, 1)

          assert to_jsonable(Status.OPEN) == "open"
          assert to_jsonable(Status.DUE) == "2024-06-01"
        ` },
        { name: 'containers are converted recursively; sets sorted', code: md`
          got = to_jsonable({1: (date(2024, 1, 2), {3, 1, 2}), "k": [Decimal("1.5")]})
          assert got == {"1": ["2024-01-02", [1, 2, 3]], "k": ["1.5"]}, got
          assert to_jsonable(frozenset({"b", "a"})) == ["a", "b"]
        ` },
        { name: 'dataclass instances become dicts', code: md`
          from dataclasses import dataclass

          @dataclass
          class Line:
              sku: str
              price: Decimal

          @dataclass
          class Order:
              id: int
              placed: date
              lines: list
              tags: set
              status: Status

          order = Order(7, date(2024, 5, 1), [Line("pen", Decimal("1.50"))], {"gift", "eu"}, Status.OPEN)
          assert to_jsonable(order) == {
              "id": 7, "placed": "2024-05-01",
              "lines": [{"sku": "pen", "price": "1.50"}],
              "tags": ["eu", "gift"], "status": "open",
          }, to_jsonable(order)
        ` },
        { name: 'unknown types raise TypeError naming the type', code: md`
          class Widget:
              pass

          for bad in [Widget(), Line]:
              try:
                  to_jsonable(bad)
              except TypeError as e:
                  assert type(bad).__name__ in str(e), f"name the type in the message: {e}"
              else:
                  raise AssertionError(f"expected TypeError for {bad!r}")
        ` },
        { name: 'the result works with json.dumps', code: md`
          import json
          text = json.dumps(to_jsonable({"when": date(2024, 1, 1), "ids": {2, 1}}))
          assert text == '{"when": "2024-01-01", "ids": [1, 2]}', text
        ` },
      ],
      hints: [
        'Make the `@singledispatch` base function the fallback: handle dataclass instances there (`dataclasses.is_dataclass(value) and not isinstance(value, type)`) and raise TypeError otherwise.',
        'Register one implementation per row of the table. You can stack registrations: `@to_jsonable.register(list)` and `@to_jsonable.register(tuple)` above the same function. `type(None)` is the class of None.',
        'Recurse by calling `to_jsonable` on every item, value or field. Registering `date` also covers `datetime` (a subclass); for sets, sort the converted items.',
      ] },
  },
};

export default lesson;
