import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-iterators-generators',
  title: 'Iterators and generators',
  minutes: 17,
  summary:
    'See what `for` really does, write lazy generators, chain them into memory-light pipelines, and avoid the single-use exhaustion bug.',
  blocks: [
    { kind: 'text', md: md`
      A \`for\` loop works on lists, strings, dicts, files, \`range\` and your own objects. That isn't
      special-casing per type: they all speak one small protocol, the **iterator protocol**.

      Once you see it, generators, lazy pipelines and a whole family of "my loop printed nothing"
      bugs suddenly make sense.
    ` },
    { kind: 'text', md: md`
      ## Iterable vs iterator
      - An **iterable** can hand out an iterator: it has \`__iter__\`. Lists, dicts, strings, files.
      - An **iterator** produces values one at a time: \`__next__\` returns the next value, or raises
        \`StopIteration\` when it is done. Its own \`__iter__\` returns **itself**.

      \`iter(x)\` calls \`x.__iter__()\` and \`next(it)\` calls \`it.__next__()\`. A list is iterable but
      not an iterator: it can hand out any number of independent iterators.
    ` },
    { kind: 'code', lang: 'python', code: md`
      colors = ["red", "green"]
      it = iter(colors)          # a fresh list_iterator
      print(next(it))            # red
      print(next(it))            # green
      print(next(it, "done"))    # default instead of StopIteration
    ` },
    { kind: 'mcq', q: 'Which of these is an **iterator** (so `next()` works on it directly)?',
      options: ['`[1, 2, 3]`', '`range(3)`', '`iter("abc")`', '`{"a": 1}`'],
      answer: 2,
      explain:
        'Lists, dicts and even `range` are iterables, not iterators: `next(range(3))` raises TypeError. They hand out a fresh iterator whenever `iter()` is called, which is why you can loop over them again and again. `iter("abc")` returns a str_iterator that remembers its position.' },
    { kind: 'text', md: md`
      ## What \`for\` really does
      \`for color in colors:\` is roughly this \`while\` loop. \`for\` calls \`iter()\` **once**, then \`next()\`
      until \`StopIteration\`, which it swallows quietly.

      Remember that last part: running out is not an error. An empty or used-up iterator just gives
      you a loop body that never runs.
    ` },
    { kind: 'code', lang: 'python', code: md`
      colors = ["red", "green"]
      it = iter(colors)
      while True:
          try:
              color = next(it)
          except StopIteration:
              break
          print(color)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [1, 2, 3]
        it = iter(nums)
        next(it)
        for n in it:
            print(n)
      `,
      options: ['1\n2\n3', '2\n3', '3', 'StopIteration'],
      answer: 1,
      explain:
        '`for` calls `iter(it)`, and an iterator returns itself from `__iter__`, so the loop continues from where `it` already was. The first `next(it)` consumed 1. Looping over `nums` directly would start fresh, because a list hands out a new iterator each time.' },
    { kind: 'text', md: md`
      ## Writing an iterator by hand
      You can implement the protocol yourself. It works, but notice the ceremony: state lives in
      attributes, and you must raise \`StopIteration\` at the right moment.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class Countdown:
          def __init__(self, start):
              self.current = start

          def __iter__(self):
              return self

          def __next__(self):
              if self.current <= 0:
                  raise StopIteration
              self.current -= 1
              return self.current + 1

      print(list(Countdown(3)))   # [3, 2, 1]
    ` },
    { kind: 'text', md: md`
      ## Generators: the shortcut
      A function containing \`yield\` is a **generator function**. Calling it does **not** run the body:
      it returns a **generator object**, which is an iterator.

      Each \`next()\` runs the body until the next \`yield\`, hands that value out, and **pauses** with
      every local variable intact. When the function returns, the generator raises \`StopIteration\`
      for you. To stop early, just \`return\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def countdown(n):
          while n > 0:
              yield n          # pause here, hand out n
              n -= 1           # resume here on the next next()

      print(list(countdown(3)))   # [3, 2, 1]
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def gen():
            print("start")
            yield 1
            print("middle")
            yield 2
            print("end")

        g = gen()
        print("created")
        print(next(g))
        print(next(g))
      `,
      options: [
        'start\ncreated\n1\nmiddle\n2',
        'created\nstart\n1\nmiddle\n2',
        'created\nstart\n1\nmiddle\n2\nend',
        'created\n1\n2',
      ],
      answer: 1,
      explain:
        'Calling `gen()` runs nothing, so "created" prints first. Each `next()` runs up to the next `yield` and pauses. "end" never prints: nobody asked for a third value, so the generator is still paused after `yield 2`.' },
    { kind: 'text', md: md`
      ## Laziness: values on demand
      A list holds every item in memory at once. A generator holds only its paused state and computes
      the next value when asked. **Generator expressions** are the comprehension-style shorthand:
      round brackets instead of square ones.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import sys

      squares_list = [n * n for n in range(100_000)]
      squares_gen = (n * n for n in range(100_000))
      print(sys.getsizeof(squares_list))   # ~800,000 bytes
      print(sys.getsizeof(squares_gen))    # ~200 bytes
      print(sum(n * n for n in range(100_000)))  # no list built
    ` },
    { kind: 'text', md: md`
      Laziness is why you can stream a 20 GB log file (\`for line in f:\` - files are lazy iterators
      too), and even loop over **infinite** sequences, as long as something stops asking.
      \`itertools.islice\` takes the first n items of any iterator.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from itertools import islice

      def invoice_ids(prefix):
          n = 1
          while True:              # infinite, and that's fine
              yield f"{prefix}-{n:04d}"
              n += 1

      print(list(islice(invoice_ids("INV"), 3)))
      # ['INV-0001', 'INV-0002', 'INV-0003']
    ` },
    { kind: 'mcq', q: 'You need the total length of every line in a 30 GB log file. Which is the best choice?',
      options: [
        '`sum([len(line) for line in f])`',
        '`sum(len(line) for line in f)`',
        '`lines = f.readlines()` then loop over `lines`',
        '`sum(map(len, list(f)))`',
      ],
      answer: 1,
      explain:
        'The generator expression streams one line at a time, so memory stays flat. The square-bracket version, `readlines()` and `list(f)` all build a 30 GB list first and will likely run out of memory. Same result, very different machine behavior.' },
    { kind: 'text', md: md`
      ## The single-use trap
      An iterator remembers its position and there is no rewind. Once a generator is exhausted, every
      later loop over it sees **nothing** - no error, just emptiness. This is one of the most common
      silent bugs in Python data code.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def evens(nums):
            for n in nums:
                if n % 2 == 0:
                    yield n

        result = evens([1, 2, 3, 4])
        print(sum(result))
        print(len(list(result)))
      `,
      options: ['6\n2', '6\n0', '6\nTypeError', '0\n0'],
      answer: 1,
      explain:
        '`sum()` pulled every value out of the generator. The second pass finds it already exhausted, so `list(result)` is `[]` and its length 0. No exception warns you - that is what makes this bug sneaky.' },
    { kind: 'text', md: md`
      Two fixes. If you truly need several passes and the data fits in memory, **materialize** once
      with \`list(...)\`. Or make a reusable iterable: a class whose \`__iter__\` is itself a generator
      function, so every \`for\` gets a **fresh** generator.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class Evens:
          def __init__(self, nums):
              self.nums = nums

          def __iter__(self):          # a generator function
              for n in self.nums:
                  if n % 2 == 0:
                      yield n

      e = Evens([1, 2, 3, 4])
      print(sum(e), list(e))   # 6 [2, 4] - each pass is fresh
    ` },
    { kind: 'text', md: md`
      ## Generator pipelines
      Generators compose like Unix pipes: each stage takes an iterable and yields transformed items.
      Nothing runs until the last stage is pulled. Then items flow through **one at a time**, so
      memory stays flat however big the input is.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def non_blank(lines):
          for line in lines:
              if line.strip():
                  yield line.rstrip("\n")

      def parse(lines):
          for line in lines:
              level, _, msg = line.partition(" ")
              yield level, msg

      raw = ["INFO up\n", "\n", "ERROR disk full\n"]
      for level, msg in parse(non_blank(raw)):
          print(level, "->", msg)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def source():
            for x in [1, 2]:
                print("read", x)
                yield x

        def double(xs):
            for x in xs:
                print("double", x)
                yield x * 2

        for y in double(source()):
            print("got", y)
      `,
      options: [
        'read 1\nread 2\ndouble 1\ndouble 2\ngot 2\ngot 4',
        'read 1\ndouble 1\ngot 2\nread 2\ndouble 2\ngot 4',
        'got 2\ngot 4',
        'read 1\ndouble 1\nread 2\ndouble 2\ngot 2\ngot 4',
      ],
      answer: 1,
      explain:
        'Each value travels the whole pipeline before the next one is read. The loop asks `double` for a value, `double` asks `source`, and so on. The first option is the eager, list-based mental model - which is exactly what generators avoid.' },
    { kind: 'text', md: md`
      ## yield from
      \`yield from iterable\` hands out every item of another iterable - shorthand for
      \`for x in iterable: yield x\`. It shines in recursion, and it also passes along the inner
      generator's \`return\` value.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def flatten(items):
          for item in items:
              if isinstance(item, list):
                  yield from flatten(item)   # delegate
              else:
                  yield item

      print(list(flatten([1, [2, [3, 4]], 5])))  # [1, 2, 3, 4, 5]
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def inner():
            yield 1
            yield 2
            return "done"

        def outer():
            result = yield from inner()
            yield result

        print(list(outer()))
      `,
      options: ["[1, 2]", "[1, 2, 'done']", "[[1, 2], 'done']", "['done']"],
      answer: 1,
      explain:
        "`yield from` passes 1 and 2 straight through. When `inner` returns, its return value becomes the value of the `yield from` expression, and `outer` yields it. A plain `return` value is normally invisible to a `for` loop - it rides on the StopIteration." },
    { kind: 'fill', q: 'Which exception does `next(it)` raise when the iterator has no more items (and no default was given)?',
      accept: ['StopIteration'],
      explain:
        '`StopIteration` is the "I am done" signal of the iterator protocol. `for` loops, `list()`, `sum()` and friends catch it for you; calling `next()` yourself means you handle it (or pass a default: `next(it, None)`).' },
    { kind: 'exercise', id: 'p3-iterators-generators-ex', lang: 'python',
      prompt: md`
        Your team's log tool fell over on a 4 GB file: the starter works on small inputs but builds a
        full list at every stage. Rewrite each stage as a **generator** so the pipeline is lazy.

        - \`parse(lines)\`: lines look like \`2024-05-01 12:00:02 ERROR db: connection lost\`. Yield
          tuples like \`("ERROR", "db", "connection lost")\`: level uppercased, the \`:\` removed from the
          source. Skip blank lines and lines that don't split into 5 parts with a source ending in \`:\`.
        - \`by_level(records, level)\`: yield only records with that level.
        - \`take(records, n)\`: yield at most \`n\` records and **never pull more input than it needs**.

        Nothing should be read until someone iterates over the final stage.
      `,
      starter: md`
        def parse(lines):
            out = []
            for line in lines:
                parts = line.strip().split(maxsplit=4)
                if len(parts) == 5 and parts[3].endswith(":"):
                    _date, _time, level, source, msg = parts
                    out.append((level.upper(), source[:-1], msg))
            return out


        def by_level(records, level):
            return [r for r in records if r[0] == level]


        def take(records, n):
            return list(records)[:n]
      `,
      solution: md`
        def parse(lines):
            for line in lines:
                parts = line.strip().split(maxsplit=4)
                if len(parts) == 5 and parts[3].endswith(":"):
                    _date, _time, level, source, msg = parts
                    yield level.upper(), source[:-1], msg


        def by_level(records, level):
            for record in records:
                if record[0] == level:
                    yield record


        def take(records, n):
            if n <= 0:
                return
            for i, record in enumerate(records, start=1):
                yield record
                if i == n:
                    return
      `,
      tests: [
        { name: 'parse yields clean tuples and skips bad lines', code: md`
          SAMPLE = [
              "2024-05-01 12:00:01 INFO web: started\n",
              "2024-05-01 12:00:02 ERROR db: connection lost\n",
              "\n",
              "corrupted line\n",
              "2024-05-01 12:00:03 warn web: slow response\n",
              "2024-05-01 12:00:04 ERROR web: timeout after 30s\n",
          ]
          got = list(parse(SAMPLE))
          assert got == [
              ("INFO", "web", "started"),
              ("ERROR", "db", "connection lost"),
              ("WARN", "web", "slow response"),
              ("ERROR", "web", "timeout after 30s"),
          ], got
        ` },
        { name: 'full pipeline gives the right records', code: md`
          recs = list(take(by_level(parse(SAMPLE), "ERROR"), 5))
          assert recs == [
              ("ERROR", "db", "connection lost"),
              ("ERROR", "web", "timeout after 30s"),
          ], recs
        ` },
        { name: 'every stage returns a generator', code: md`
          import types
          for stage in (parse([]), by_level([], "INFO"), take([], 1)):
              assert isinstance(stage, types.GeneratorType), (
                  f"expected a generator, got {type(stage).__name__}")
        ` },
        { name: 'nothing is read before iteration starts', code: md`
          pulled = []

          def source():
              for line in SAMPLE:
                  pulled.append(line)
                  yield line

          pipe = take(by_level(parse(source()), "ERROR"), 1)
          assert pulled == [], "work happened before anyone iterated"
          assert next(pipe) == ("ERROR", "db", "connection lost")
        ` },
        { name: 'take stops pulling once it has n items', code: md`
          pulled = []

          def source():
              for line in SAMPLE:
                  pulled.append(line)
                  yield line

          got = list(take(by_level(parse(source()), "ERROR"), 1))
          assert len(got) == 1
          assert len(pulled) == 2, f"read {len(pulled)} lines, needed only 2"
        ` },
        { name: 'take(..., 0) yields nothing and reads nothing', code: md`
          pulled = []

          def source():
              for line in SAMPLE:
                  pulled.append(line)
                  yield line

          assert list(take(parse(source()), 0)) == []
          assert pulled == [], "take(..., 0) should not pull any input"
        ` },
      ],
      hints: [
        'Replace "build a list and return it" with "yield each item as you find it". A function that contains `yield` returns a generator automatically.',
        '`by_level` becomes a loop with an `if` and a `yield`. For `take`, count as you yield.',
        'In `take`, check the count right after yielding the n-th record and `return` immediately - looping again would pull one extra item from the input. Handle `n <= 0` before the loop.',
      ] },
  ],
  cards: [
    { front: 'Iterable vs iterator?', back: 'Iterable: has `__iter__`, can hand out iterators (list, dict, file). Iterator: has `__next__` (raises StopIteration when done) and `__iter__` returning itself.' },
    { front: 'What does `for x in obj:` do under the hood?', back: 'Calls `iter(obj)` once, then `next()` repeatedly until StopIteration, which it catches silently.' },
    { front: 'What happens when you call a generator function?', back: 'Nothing runs yet. You get a generator object; each `next()` runs the body to the next `yield` and pauses there.' },
    { front: 'Why do generators save memory?', back: 'They produce one value at a time on demand instead of building the whole collection, so memory stays flat for huge or infinite inputs.' },
    { front: 'The generator exhaustion bug', back: 'A generator can be consumed once; later loops silently see nothing. Fix: `list(...)` it once, or use a class whose `__iter__` is a generator.' },
    { front: 'What does `yield from it` do?', back: 'Yields every item of `it` (like `for x in it: yield x`) and evaluates to the inner generator\'s return value.' },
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
          '`in` on an iterator consumes items until it finds a match: 0, 1, 2, 3 are gone once it returns True. Only 4 is left for `list(g)`. Membership tests on generators are destructive.' },
      { kind: 'predict', lang: 'python',
        code: md`
          it = iter([1, 2, 3, 4, 5, 6])
          print(list(zip(it, it)))
        `,
        options: [
          '[(1, 1), (2, 2), (3, 3), (4, 4), (5, 5), (6, 6)]',
          '[(1, 2), (3, 4), (5, 6)]',
          '[(1, 2), (2, 3), (3, 4), (4, 5), (5, 6)]',
          '[]',
        ],
        answer: 1,
        explain:
          'Both arguments are the **same** iterator object. Each pair takes one `next()` from the first argument and one from the second - consecutive items. It is a known idiom for chunking into pairs.' },
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [1, 2, 3]
          g = (n * 10 for n in nums)
          nums.append(4)
          nums = [0]
          print(list(g))
        `,
        options: ['[10, 20, 30]', '[10, 20, 30, 40]', '[0]', '[]'],
        answer: 1,
        explain:
          'A generator expression grabs an iterator over the list object immediately, but reads items lazily. `append` mutates that same list, so 4 shows up. Rebinding the name `nums` to a new list afterwards has no effect on the iterator already held.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def g():
              yield 1
              return 2
              yield 3

          print(list(g()))
        `,
        options: ['[1, 2]', '[1]', '[1, 2, 3]', '[1, 3]'],
        answer: 1,
        explain:
          '`return` inside a generator ends it; the returned value is attached to StopIteration, which `list()` swallows. The code after `return` never runs. Only `yield from` (or catching StopIteration yourself) can see that 2.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Countdown:
              def __init__(self, n):
                  self.n = n

              def __iter__(self):
                  return self

              def __next__(self):
                  if self.n == 0:
                      raise StopIteration
                  self.n -= 1
                  return self.n + 1

          c = Countdown(2)
          print(list(c), list(c))
        `,
        options: ['[2, 1] [2, 1]', '[2, 1] []', '[1, 0] []', '[2, 1, 0] []'],
        answer: 1,
        explain:
          'Because `__iter__` returns `self`, `Countdown` is an iterator, not a reusable iterable: the second `list()` resumes from the exhausted state. Making `__iter__` a generator function would give a fresh pass each time.' },
      { kind: 'mcq', q: 'A teammate reports that `save()` sometimes receives an empty list even though `rows` is non-empty. Why?',
        code: md`
          def load_ids(rows):
              return (r["id"] for r in rows)

          ids = load_ids(rows)
          if any(i < 0 for i in ids):
              raise ValueError("negative id")
          save(list(ids))
        `,
        lang: 'python',
        options: [
          '`any()` raises StopIteration when nothing matches',
          '`any()` consumed the generator while checking, so `list(ids)` gets whatever is left (nothing, if no id is negative)',
          '`load_ids` returns None because it has no `yield`',
          'Dict lookups inside a generator expression are not allowed',
        ],
        answer: 1,
        explain:
          '`ids` is a generator. When no id is negative, `any()` reads every item to be sure, leaving nothing for `list(ids)`. Fix: `ids = list(load_ids(rows))` once, then validate and save the list.' },
      { kind: 'mcq', q: 'Since Python 3.7, what happens if code inside a generator function lets a `StopIteration` escape (for example an unguarded `next(other)`)?',
        options: [
          'The generator ends quietly, as if it returned',
          'It is converted into a RuntimeError',
          'The StopIteration propagates to the caller unchanged',
          'Python retries the `next()` call',
        ],
        answer: 1,
        explain:
          'PEP 479 turns a StopIteration leaking out of a generator body into RuntimeError, because silently ending the generator hid real bugs. To end a generator, use `return`; when calling `next()` inside one, pass a default or catch StopIteration.' },
      { kind: 'mcq', q: 'Which design lets callers loop over the same `Report` object many times, each pass starting fresh?',
        options: [
          '`__iter__` returns `self` and `__next__` walks the rows',
          '`__iter__` is a generator function that yields the rows',
          'A module-level generator `rows = (r for r in data)` that the class exposes',
          '`__next__` alone, without `__iter__`',
        ],
        answer: 1,
        explain:
          'Every `for` calls `iter(report)`; if `__iter__` is a generator function, each call creates a new generator with its own position. Returning `self` (or exposing one shared generator) gives single-use behavior.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-iterators-generators-test', lang: 'python',
      prompt: md`
        Write two lazy tools that work on **any** iterable, including infinite generators.

        **\`batched(iterable, size)\`** yields lists of up to \`size\` items:
        \`batched([1, 2, 3, 4, 5], 2)\` gives \`[1, 2]\`, \`[3, 4]\`, \`[5]\`.
        - It must never pull more items than the current batch needs.
        - \`size < 1\` raises \`ValueError\` **at call time** - before anyone iterates. (Careful: code in a
          generator function doesn't run until the first \`next()\`.)

        **\`interleave(*iterables)\`** yields round-robin: one item from each iterable in turn, skipping
        the ones that have run out. \`interleave([1, 2, 3], "ab")\` gives \`1, "a", 2, "b", 3\`.
      `,
      starter: md`
        def batched(iterable, size):
            pass


        def interleave(*iterables):
            pass
      `,
      solution: md`
        from itertools import islice


        def batched(iterable, size):
            if size < 1:
                raise ValueError(f"size must be >= 1, got {size}")
            return _batches(iter(iterable), size)


        def _batches(it, size):
            while True:
                batch = list(islice(it, size))
                if not batch:
                    return
                yield batch


        def interleave(*iterables):
            active = [iter(it) for it in iterables]
            while active:
                still_going = []
                for it in active:
                    try:
                        item = next(it)
                    except StopIteration:
                        continue
                    still_going.append(it)
                    yield item
                active = still_going
      `,
      tests: [
        { name: 'batched splits with a short last batch', code: md`
          assert list(batched([1, 2, 3, 4, 5], 2)) == [[1, 2], [3, 4], [5]]
          assert list(batched("abcd", 2)) == [["a", "b"], ["c", "d"]]
          assert list(batched([], 3)) == []
        ` },
        { name: 'batched works on an infinite generator', code: md`
          from itertools import count, islice
          assert list(islice(batched(count(), 3), 2)) == [[0, 1, 2], [3, 4, 5]]
        ` },
        { name: 'batched raises ValueError at call time', code: md`
          try:
              batched([1, 2], 0)
          except ValueError:
              pass
          else:
              raise AssertionError("batched(..., 0) must raise before iteration starts")
        ` },
        { name: 'batched pulls only what each batch needs', code: md`
          pulled = []

          def source():
              for i in range(10):
                  pulled.append(i)
                  yield i

          b = batched(source(), 3)
          assert pulled == [], "work happened before iteration"
          assert next(b) == [0, 1, 2]
          assert pulled == [0, 1, 2], f"pulled too much: {pulled}"
        ` },
        { name: 'interleave alternates and skips exhausted inputs', code: md`
          assert list(interleave([1, 2, 3], "ab")) == [1, "a", 2, "b", 3]
          assert list(interleave([], [1], [2, 3])) == [1, 2, 3]
          assert list(interleave()) == []
        ` },
        { name: 'interleave is lazy (works with an infinite input)', code: md`
          from itertools import count, islice
          got = list(islice(interleave(count(), "ab"), 6))
          assert got == [0, "a", 1, "b", 2, 3], got
        ` },
      ],
      hints: [
        'For the call-time check, split `batched` in two: a normal function that validates and then returns a generator built by a helper.',
        '`itertools.islice(it, size)` takes up to `size` items from an iterator without over-reading; an empty batch means the input is finished.',
        'For `interleave`, keep a list of live iterators. Each round, call `next()` on each, keep the ones that did not raise StopIteration, and stop when none are left.',
      ] },
  },
};

export default lesson;
