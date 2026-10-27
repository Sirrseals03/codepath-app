import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-functions',
  title: 'Functions that do one job well',
  minutes: 16,
  summary:
    'Define and call functions, return (not print) results, use defaults and keywords safely, and understand scope.',
  blocks: [
    { kind: 'text', md: md`
      A function is a named, reusable piece of logic. \`def\` does two things: it builds a
      **function object** and binds a name to it. The body does **not** run yet.

      The body runs only when you **call** the function with parentheses.
      **Parameters** are the names in the \`def\` line; **arguments** are the values you pass in a call.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def greet(name):          # name is a parameter
          return f"Hi, {name}!"

      message = greet("Ada")    # "Ada" is an argument
      print(message)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def shout():
            print("inside")

        print("before")
        shout()
        print("after")
      `,
      options: ['inside\nbefore\ninside\nafter', 'before\ninside\nafter', 'before\nafter'],
      answer: 1,
      explain:
        '`def` only creates the function; nothing inside runs at definition time. The body runs once, at the call `shout()`, between "before" and "after".' },
    { kind: 'text', md: md`
      ## return vs print
      \`print\` shows text to a **human**. \`return\` hands a value back to the **calling code**,
      which can store it, test it, or pass it on.

      A function with no \`return\` (or a bare \`return\`) gives back \`None\`. This is the most common
      beginner bug in code review: a function that prints its answer instead of returning it.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def add(a, b):
            print(a + b)

        total = add(2, 3)
        print(total)
      `,
      options: ['5\n5', '5\nNone', 'None', '5'],
      answer: 1,
      explain:
        '`add` prints 5 as a side effect, then falls off the end and returns `None`. So `total` is `None`. The tempting "5\\n5" assumes printing is the same as returning - it is not.' },
    { kind: 'text', md: md`
      \`return\` also **ends the function immediately**. That makes *guard clauses* possible:
      handle the odd case first and leave early, so the main logic isn't buried in nested \`if\`s.

      To return several values, return a **tuple** and unpack it at the call site.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def min_max(nums):
          if not nums:              # guard clause
              return None, None
          return min(nums), max(nums)

      low, high = min_max([4, 9, 1])
      print(low, high)              # 1 9
    ` },
    { kind: 'mcq', q: 'What does `return a, b` actually return?',
      options: ['Two separate values, like two return statements', 'A single tuple `(a, b)`', 'A list `[a, b]`', 'Only `a`; `b` is ignored'],
      answer: 1,
      explain:
        'The comma builds a tuple, so the function returns one object: `(a, b)`. Unpacking (`x, y = f()`) splits it back into names. Python functions always return exactly one object.' },
    { kind: 'text', md: md`
      ## Defaults and keyword arguments
      A **default** makes a parameter optional. **Keyword arguments** name the parameter at the call
      site, so order doesn't matter and the call explains itself.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def price_with_tax(amount, rate=0.08, round_to=2):
          return round(amount * (1 + rate), round_to)

      print(price_with_tax(10))             # 10.8
      print(price_with_tax(10, rate=0.2))   # 12.0
      print(price_with_tax(round_to=0, amount=99))
    ` },
    { kind: 'text', md: md`
      ## The mutable default trap
      A default value is evaluated **once**, when \`def\` runs, and that same object is reused on
      every call. With an immutable default (\`0\`, \`"x"\`, \`None\`) that's harmless. With a list or
      dict, every call shares and mutates **one** object.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def add_tag(tag, tags=[]):
            tags.append(tag)
            return tags

        print(add_tag("a"))
        print(add_tag("b"))
      `,
      options: ["['a']\n['b']", "['a']\n['a', 'b']", "['a', 'b']\n['a', 'b']"],
      answer: 1,
      explain:
        'The `[]` was created once at definition time. The first call appends "a" to it; the second call gets the very same list and appends "b". Most people expect a fresh list each call - that is the trap.' },
    { kind: 'text', md: md`
      The professional fix is the **None sentinel**: default to \`None\` and create the fresh object
      inside the function, where it runs on every call.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def add_tag(tag, tags=None):
          if tags is None:
              tags = []          # new list on every call
          tags.append(tag)
          return tags

      print(add_tag("a"))   # ['a']
      print(add_tag("b"))   # ['b']
    ` },
    { kind: 'text', md: md`
      ## Scope: where names live
      Assigning to a name inside a function creates a **local** variable that exists only during that
      call. Python looks names up in order **LEGB**: Local, Enclosing function, Global (module), Built-in.

      Reading a global inside a function works. *Assigning* to it makes a new local instead.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        x = "global"

        def f():
            x = "local"
            return x

        print(f())
        print(x)
      `,
      options: ['local\nlocal', 'local\nglobal', 'global\nglobal'],
      answer: 1,
      explain:
        'The assignment inside `f` creates a separate local `x`; the global `x` is untouched. Assigning in a function never changes a global unless you declare `global x` - which you should almost never do.' },
    { kind: 'mcq', q: 'What happens when this runs?',
      code: md`
        count = 0

        def bump():
            count = count + 1

        bump()
      `,
      lang: 'python',
      options: ['`count` becomes 1', '`count` stays 0, no error', '`UnboundLocalError`', '`NameError: count is not defined`'],
      answer: 2,
      explain:
        'Because `count` is assigned inside `bump`, Python treats it as local for the whole function. The right side reads that local before it has a value, so you get `UnboundLocalError`. The clean fix is not `global` - it is to pass the value in and return the new one: `count = bump(count)`.' },
    { kind: 'text', md: md`
      ## Functions are values
      A function is an object like any other. You can store it in a variable, put it in a list, or pass
      it to another function. You already do this with \`sorted(words, key=len)\`: you hand \`len\` over
      **without calling it**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def double(n):
            return n * 2

        def apply_twice(f, x):
            return f(f(x))

        print(apply_twice(double, 3))
        g = double
        print(g is double)
      `,
      options: ['6\nTrue', '12\nTrue', '12\nFalse', '6\nFalse'],
      answer: 1,
      explain:
        '`apply_twice` calls `double(double(3))` = `double(6)` = 12. `g = double` binds another name to the same function object (no call, no copy), so `g is double` is True.' },
    { kind: 'text', md: md`
      ## Docstrings and type hints
      A **docstring** (the string right under \`def\`) says what the function does; editors and
      \`help()\` show it. **Type hints** document expected types and let tools like mypy and your
      editor catch mistakes. Python itself does **not** enforce them at runtime.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def average(scores: list[float]) -> float:
          """Return the mean of scores, or 0.0 if empty."""
          if not scores:
              return 0.0
          return sum(scores) / len(scores)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def double(n: int) -> int:
            return n * 2

        print(double("ab"))
      `,
      options: ['TypeError', 'abab', '0', 'None'],
      answer: 1,
      explain:
        'Hints are documentation for humans and tools, not runtime checks. `"ab" * 2` is valid string repetition, so it prints `abab`. A type checker like mypy would flag this call before you ever run it.' },
    { kind: 'text', md: md`
      ## One job per function
      Reviewers look for functions that do **one** thing, named with a verb: \`load_orders\`,
      \`calculate_total\`, \`format_receipt\`. Keep calculation separate from printing and I/O:
      pure functions (input in, value out) are easy to test and reuse.

      > If you need "and" to describe a function ("parses the file **and** prints a report"), split it.
    ` },
    { kind: 'fill', q: 'Which keyword sends a value back to the caller (as opposed to showing it on screen)?',
      accept: ['return'],
      explain: '`return` hands a value to the calling code. `print` only writes text to the screen and the function still returns `None`.' },
    { kind: 'exercise', id: 'py-functions-ex', lang: 'python',
      prompt: md`
        You're building a tiny scoreboard. Write \`record(name, score, board=None)\` that:

        - adds \`score\` to the list of scores for \`name\` in the dict \`board\`
        - creates a **new** empty board when none is passed (avoid the mutable default trap!)
        - **returns** the board (don't print)

        \`record("ana", 5)\` returns \`{"ana": [5]}\`. Two calls without a board must not share data.
      `,
      starter: md`
        def record(name, score, board={}):
            pass
      `,
      solution: md`
        def record(name, score, board=None):
            """Append score under name in board and return the board."""
            if board is None:
                board = {}
            board.setdefault(name, []).append(score)
            return board
      `,
      tests: [
        { name: 'record("ana", 5) returns {"ana": [5]}', code: 'assert record("ana", 5) == {"ana": [5]}' },
        { name: 'calls without a board do not share state', code: md`
          first = record("bo", 1)
          second = record("cy", 2)
          assert second == {"cy": [2]}, f"boards are shared: {second}"
          assert first == {"bo": [1]}
        ` },
        { name: 'adds to an existing board and returns the same dict', code: md`
          b = {"ana": [3]}
          out = record("ana", 4, b)
          assert out is b, "should return the board that was passed in"
          assert b == {"ana": [3, 4]}
        ` },
        { name: 'multiple names on one board', code: md`
          b = record("x", 1)
          record("y", 2, b)
          record("x", 3, b)
          assert b == {"x": [1, 3], "y": [2]}
        ` },
        { name: 'works with keyword arguments', code: 'assert record(score=7, name="z") == {"z": [7]}' },
      ],
      hints: [
        'The default `{}` is created once and shared by every call. Which value is safe to use as a default instead?',
        'Default `board` to `None`, then inside the function: if board is None, make a fresh dict.',
        'If the name is new, start an empty list for it before appending (`board.setdefault(name, [])` does both). Finish with `return board`.',
      ] },
  ],
  cards: [
    { front: 'What does a function return if it has no `return` statement?', back: '`None`. Printing inside it does not change that.' },
    { front: 'When is a default argument value evaluated?', back: 'Once, when `def` runs. A mutable default (list/dict) is shared across calls - use `None` and create it inside.' },
    { front: 'Parameter vs argument?', back: 'Parameter: the name in the `def` line. Argument: the actual value passed in a call.' },
    { front: 'What does LEGB stand for?', back: 'The name lookup order: Local, Enclosing, Global, Built-in.' },
    { front: 'Are type hints enforced at runtime?', back: 'No. They document intent and let tools (mypy, editors) catch mistakes before running.' },
    { front: 'How do you return two values?', back: '`return a, b` returns one tuple; unpack it with `x, y = f()`.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def log(msg, history=[]):
              history.append(msg)
              return len(history)

          print(log("a"))
          print(log("b", []))
          print(log("c"))
        `,
        options: ['1\n1\n1', '1\n2\n3', '1\n1\n2', '1\n2\n2'],
        answer: 2,
        explain:
          'Call 1 uses the shared default list (length 1). Call 2 passes its own new list (length 1) and leaves the default alone. Call 3 is back on the shared default, which already holds "a", so length 2.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def find(items, target):
              for i in range(len(items)):
                  if items[i] == target:
                      return i
                  else:
                      return -1

          print(find([4, 5, 6], 6))
        `,
        options: ['2', '-1', 'None', '0'],
        answer: 1,
        explain:
          'The `else: return -1` is inside the loop, so the function returns on the very first item (4 != 6). The "not found" return belongs after the loop, once every item has been checked.' },
      { kind: 'predict', lang: 'python',
        code: md`
          rate = 10

          def price(x, r=rate):
              return x * r

          rate = 20
          print(price(2))
        `,
        options: ['40', '20', 'NameError', '30'],
        answer: 1,
        explain:
          'The default `r=rate` was evaluated when `def` ran, capturing 10. Rebinding `rate` later does not change the stored default, so `price(2)` is 2 * 10 = 20.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def inc(n):
              return n + 1

          def sq(n):
              return n * n

          x = 2
          for op in [inc, sq, inc]:
              x = op(x)
          print(x)
        `,
        options: ['10', '9', '5', '16'],
        answer: 0,
        explain: 'The list holds function objects. Applied in order: inc(2)=3, sq(3)=9, inc(9)=10.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def f(a, b=2, c=3):
              print(a, b, c)

          f(1, c=5)
          f(c=0, a=9)
        `,
        options: ['1 5 3\n9 2 0', '1 2 5\n9 2 0', '1 2 5\n0 2 9', 'TypeError'],
        answer: 1,
        explain:
          'Keyword arguments match by name, not position. `f(1, c=5)` gives a=1, b keeps its default 2, c=5. In the second call order does not matter: a=9, c=0, b=2.' },
      { kind: 'mcq', q: 'A teammate writes this. What is the best review comment?',
        code: md`
          total = 0

          def add_order(amount):
              global total
              total += amount
              print("Total:", total)
        `,
        lang: 'python',
        options: [
          'Looks fine - `global` is the standard way to share state',
          'Pass the running total in and return the new total; print at the call site',
          'Rename `total` to `TOTAL` so it is a constant',
          'Wrap the body in try/except',
        ],
        answer: 1,
        explain:
          'Hidden global state and printing inside a calculation make the function hard to test and reuse. A pure version - `def add_order(total, amount): return total + amount` - is predictable and testable. `TOTAL` would be wrong: it changes, so it is not a constant.' },
      { kind: 'fill', q: 'Write the condition (just the expression) you use to check whether a parameter was left at its `None` default, e.g. for `items`:',
        accept: ['items is None', 'if items is None:', 'if items is None'],
        explain: 'Use `is None` (identity), not `== None` and not `not items` - an empty list passed on purpose is falsy but is not None.' },
    ],
    exercise: { kind: 'exercise', id: 'py-functions-test', lang: 'python',
      prompt: md`
        Write \`checkout(items, tax_rate=0.08, discount=None)\` for a small shop.

        - \`items\` is a list of \`(price, qty)\` tuples.
        - \`discount\` is optional: a **function** that takes the subtotal and returns the discount amount.
        - Return a tuple \`(subtotal, discount_amount, total)\` where
          \`total = (subtotal - discount_amount) * (1 + tax_rate)\`.
        - The discounted amount never goes below 0 (a big discount can't make the total negative).
        - Round all three numbers to 2 decimals. Return, don't print.
      `,
      starter: md`
        def checkout(items, tax_rate=0.08, discount=None):
            pass
      `,
      solution: md`
        def checkout(items, tax_rate=0.08, discount=None):
            subtotal = sum(price * qty for price, qty in items)
            off = discount(subtotal) if discount is not None else 0
            off = min(off, subtotal)
            total = (subtotal - off) * (1 + tax_rate)
            return round(subtotal, 2), round(off, 2), round(total, 2)
      `,
      tests: [
        { name: 'basic order with default tax', code: 'assert checkout([(10, 2), (5, 1)]) == (25, 0, 27.0)' },
        { name: 'empty cart', code: 'assert checkout([]) == (0, 0, 0)' },
        { name: 'tax_rate as keyword', code: 'assert checkout([(100, 1)], tax_rate=0) == (100, 0, 100)' },
        { name: 'discount function is applied', code: md`
          def ten_percent(sub):
              return sub * 0.10
          assert checkout([(50, 2)], discount=ten_percent) == (100, 10.0, 97.2)
        ` },
        { name: 'discount never makes total negative', code: md`
          def huge(sub):
              return 1000
          result = checkout([(20, 1)], discount=huge)
          assert result == (20, 20, 0), result
        ` },
        { name: 'rounds to 2 decimals', code: md`
          sub, off, total = checkout([(0.1, 3)], tax_rate=0.07)
          assert (sub, off, total) == (0.3, 0, 0.32), (sub, off, total)
        ` },
        { name: 'returns a tuple (not None)', code: 'assert isinstance(checkout([(1, 1)]), tuple)' },
      ],
      hints: [
        'Break it into steps: subtotal, discount amount, total. Each is one line.',
        'Subtotal is a sum of price * qty over the tuples. The discount is `discount(subtotal)` only when a function was passed.',
        'Cap the discount with `min(off, subtotal)` before computing the total, then return a tuple of three rounded numbers.',
      ] },
  },
};

export default lesson;
