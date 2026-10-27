import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-variables',
  title: 'Names, objects and assignment',
  minutes: 13,
  summary: 'The real mental model behind Python variables: names bind to objects, rebinding vs mutation, is vs ==, and None.',
  blocks: [
    { kind: 'text', md: md`
      ## Names point at objects

      The "variable is a box" picture breaks down fast in Python. A better model: every value is an **object** living in memory, and a variable is a **name tag** tied to one object.

      Assignment \`name = expression\` does two steps, in this order:

      1. Evaluate the right side, producing an object.
      2. Bind the name on the left to that object.
    ` },
    { kind: 'code', lang: 'python', code: md`
      x = 10      # name x -> int object 10
      y = x       # name y -> the SAME object
      x = 20      # x now -> a new object 20
      print(x, y)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        x = 10
        y = x
        x = 20
        print(x, y)
      `,
      options: ['20 20', '20 10', '10 10'],
      answer: 1,
      explain: "`y = x` ties `y` to the object `x` currently refers to (10). `x = 20` then moves only the `x` tag to a new object. Rebinding one name never changes another name - there is no link between `x` and `y`, only between each name and an object." },

    { kind: 'text', md: md`
      ## Rebinding vs mutation

      There are two very different things that look like "changing a variable":

      - **Rebinding**: \`x = ...\` moves the name to a different object. Other names are untouched.
      - **Mutation**: \`x.append(...)\`, \`x[0] = ...\` change the object itself. Every name tied to that object sees the change.

      Ints, floats, strings, tuples and None are **immutable** - they have no mutating operations, so you can only rebind. Lists, dicts and sets are **mutable**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = [1, 2]
        b = a
        a.append(3)
        c = [9]
        d = c
        c = c + [10]
        print(b, d)
      `,
      options: ['[1, 2] [9]', '[1, 2, 3] [9, 10]', '[1, 2, 3] [9]', '[1, 2] [9, 10]'],
      answer: 2,
      explain: "`a.append(3)` mutates the one list that both `a` and `b` refer to, so `b` shows `[1, 2, 3]`. But `c + [10]` builds a brand-new list and `c = ...` rebinds `c` to it; `d` still refers to the original `[9]`. Ask yourself every time: is this line changing the object, or moving a name?" },

    { kind: 'text', md: md`
      ## Dynamic typing: objects have types, names don't

      A name can be re-tied to an object of any type. The **object** carries the type, and \`type(obj)\` tells you what it is. Errors about types happen at run time, when an operation gets an object it can't handle.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        x = 5
        print(type(x))
        x = "5"
        print(type(x))
        x = x * 2
        print(x)
      `,
      options: [
        "<class 'int'>\n<class 'str'>\n10",
        "<class 'int'>\n<class 'str'>\n55",
        "<class 'int'>\n<class 'int'>\n10",
        "<class 'int'>\n<class 'str'>\nTypeError",
      ],
      answer: 1,
      explain: "After `x = \"5\"`, the name `x` refers to a string, so `type(x)` is `str`. `str * int` is repetition, not arithmetic: `\"5\" * 2` is `\"55\"`. Python decides what `*` means from the type of the object at that moment, not from what the name held earlier." },

    { kind: 'text', md: md`
      ## \`x = x + 1\` is an instruction, not an equation

      Read it as: "take the object \`x\` refers to *now*, add 1, then re-tie \`x\` to the result". Code runs top to bottom, and a line uses the values that exist **when it runs**. Python is not a spreadsheet: nothing recalculates later.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        count = 3
        total = count * 2
        count = count + 1
        print(count, total)
      `,
      options: ['4 8', '4 6', '3 6', '4 7'],
      answer: 1,
      explain: "`total = count * 2` ran when `count` was 3, so `total` is bound to 6 and stays 6. Changing `count` afterwards does not reach back and update `total`. Picking 8 is the spreadsheet misconception." },

    { kind: 'text', md: md`
      ## Multiple assignment and swapping

      \`a, b = b, a\` swaps two values in one line. It works because the **whole right side is evaluated first** (into a tuple \`(b, a)\`), and only then are the names bound, left to right.

      The two-line version is a classic bug:
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = 1
        b = 2
        a = b
        b = a
        print(a, b)
      `,
      options: ['2 1', '1 2', '2 2', '1 1'],
      answer: 2,
      explain: "After `a = b`, both names refer to 2 and the 1 is lost (nothing refers to it). `b = a` then just binds `b` to 2 again. Use `a, b = b, a` - the right side is built as a tuple before any name moves." },
    { kind: 'code', lang: 'python', code: md`
      a, b = 1, 2
      a, b = b, a          # swap: a=2, b=1
      name, age = "Ana", 31  # unpacking
      x = y = 0            # both names -> same object 0
    ` },

    { kind: 'text', md: md`
      ## \`is\` vs \`==\`

      - \`a == b\` asks: do these objects have **equal values**?
      - \`a is b\` asks: are these the **same object**? (same identity, same \`id()\`)

      Two separate lists with the same contents are equal but not identical.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = [1, 2, 3]
        b = [1, 2, 3]
        c = a
        print(a == b, a is b, a is c)
      `,
      options: ['True True True', 'True False True', 'False False True', 'True False False'],
      answer: 1,
      explain: "`a` and `b` were built separately: equal values, two objects, so `==` is True and `is` is False. `c = a` binds `c` to the very same object, so `a is c` is True." },
    { kind: 'text', md: md`
      Don't use \`is\` to compare numbers or strings. CPython caches small ints (-5 to 256) and some strings, so \`x is 5\` may *seem* to work, then fail for \`1000\` or a string built at run time. That's an implementation detail, and Python even warns: \`SyntaxWarning: "is" with a literal\`.

      > Rule: use \`==\` for values. Use \`is\` only for singletons, which in practice means \`is None\` / \`is not None\`.
    ` },

    { kind: 'text', md: md`
      ## None: the "no value" object

      \`None\` is a single object meaning "nothing here yet" or "no result". A function that has no \`return\` (like \`print\`) returns \`None\`. A common pattern: start a variable at \`None\` and fill it in when you find something.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        result = print("hi")
        print(result)
        print(result is None)
      `,
      options: ['hi\nhi\nFalse', 'hi\nNone\nTrue', 'None\nTrue', 'hi\nNone\nFalse'],
      answer: 1,
      explain: "`print` displays `hi` as a side effect, but its return value is `None`. That's the root of the classic return-vs-print bug: printing a value is not the same as giving it back to the caller." },
    { kind: 'mcq', q: 'You want to run code only when `match` has been set to something. Which check is correct and idiomatic?',
      options: ['if match == None:', 'if match is not None:', 'if match:', 'if match is not "None":'],
      answer: 1,
      explain: "`is not None` checks exactly what you mean. `if match:` looks similar but is also False for `0`, `\"\"` and `[]` - real values that would be silently skipped. `== None` works but is unidiomatic (and can be fooled by custom `__eq__`), and `\"None\"` is just a string." },

    { kind: 'exercise', id: 'py-variables-ex', lang: 'python',
      prompt: md`
        Fibonacci is a classic warm-up interview question: \`0, 1, 1, 2, 3, 5, 8, ...\` where each number is the sum of the previous two.

        Write \`fib(n)\` that returns the n-th Fibonacci number (\`fib(0) == 0\`, \`fib(1) == 1\`). Use a loop and **two variables updated with one multiple assignment** - no list, no recursion.
      `,
      starter: md`
        def fib(n):
            a, b = 0, 1
            # loop n times, updating a and b
            pass
      `,
      solution: md`
        def fib(n):
            a, b = 0, 1
            for _ in range(n):
                a, b = b, a + b
            return a
      `,
      tests: [
        { name: 'fib(0) == 0', code: 'assert fib(0) == 0' },
        { name: 'fib(1) == 1', code: 'assert fib(1) == 1' },
        { name: 'fib(2) == 1', code: 'assert fib(2) == 1' },
        { name: 'fib(10) == 55', code: 'assert fib(10) == 55, f"got {fib(10)}"' },
        { name: 'big n works (ints never overflow)', code: 'assert fib(90) == 2880067194370816120' },
      ],
      hints: [
        'At each step the pair (a, b) moves one position along the sequence: the new a is the old b, the new b is the old a + old b.',
        'If you write `a = b` then `b = a + b`, the second line sees the NEW a. Update both at once.',
        'Inside `for _ in range(n):` write `a, b = b, a + b`. After n steps, `a` holds fib(n).',
      ] },
  ],
  cards: [
    { front: 'What does `y = x` do in Python?', back: 'Binds the name `y` to the same object `x` refers to. No copy is made.' },
    { front: 'Rebinding vs mutation?', back: 'Rebinding (`x = ...`) moves one name to another object. Mutation (`x.append(...)`) changes the object, visible through every name tied to it.' },
    { front: '`is` vs `==`?', back: '`==` compares values; `is` compares identity (same object). Use `is` only for `None`.' },
    { front: 'Why does `a, b = b, a` swap correctly?', back: 'The whole right side is evaluated into a tuple first, then unpacked into the names.' },
    { front: 'What does a function with no `return` give back?', back: '`None`. So `x = print(1)` makes `x` None.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          a = [1, 2]
          b = a
          a += [3]
          print(b)
        `,
        options: ['[1, 2]', '[1, 2, 3]', '[1, 2, 3, 3]', 'TypeError'],
        answer: 1,
        explain: "Surprise: for a list, `a += [3]` mutates the list in place (like `extend`), it does not build a new one. So `b`, which refers to the same list, sees `[1, 2, 3]`. Compare `a = a + [3]`, which creates a new list and would leave `b` as `[1, 2]`." },
      { kind: 'predict', lang: 'python',
        code: md`
          a = b = []
          a.append(1)
          b = b + [2]
          print(a, b)
        `,
        options: ['[1] [1, 2]', '[1, 2] [1, 2]', '[1] [2]', '[] [2]'],
        answer: 0,
        explain: "`a = b = []` ties both names to ONE list. `a.append(1)` mutates it, so both see `[1]`. Then `b + [2]` builds a new list `[1, 2]` and only `b` is rebound to it; `a` keeps the old list." },
      { kind: 'predict', lang: 'python',
        code: md`
          x, y, z = 1, 2, 3
          x, y = y, z
          z = x + y
          print(x, y, z)
        `,
        options: ['2 3 5', '2 3 3', '3 3 6', '2 2 4'],
        answer: 0,
        explain: "The right side `(y, z)` is `(2, 3)` before any binding, so `x=2, y=3`. Then `z = x + y` uses the new values: 5." },
      { kind: 'predict', lang: 'python',
        code: md`
          s = "hi"
          t = s
          s = s.upper()
          print(s, t)
        `,
        options: ['HI HI', 'HI hi', 'hi hi', 'hi HI'],
        answer: 1,
        explain: "Strings are immutable: `upper()` returns a new string and `s = ...` rebinds `s`. `t` still refers to the original `\"hi\"`." },
      { kind: 'mcq', q: 'A teammate wrote `if status_code is 404:` and it passed their tests. Why should you still change it?',
        options: [
          'It always raises an error at run time',
          '`is` checks identity; equal ints are not guaranteed to be the same object, so it can silently be False',
          '`is` is slower than `==` but otherwise identical',
          'Ints cannot be compared with `is` at all',
        ],
        answer: 1,
        explain: "It may work today because CPython caches small ints, but that's an implementation detail (and Python emits a SyntaxWarning for `is` with a literal). Values must be compared with `==`." },
      { kind: 'mcq', q: 'Which statement about Python typing is correct?',
        options: [
          'A variable is declared with a type and can only hold that type',
          'Objects have types; names can be rebound to objects of any type',
          '`x = 5` creates a box of type int that later values are converted into',
          'Python checks all types before the program starts running',
        ],
        answer: 1,
        explain: "Python is dynamically typed: the type lives on the object, and type errors show up at run time when an operation meets an unsupported object." },
      { kind: 'fill', q: 'Complete the idiomatic check for "no result was found": `if result ___ None:`', accept: ['is'], explain: "`None` is a singleton, so identity (`is`) is exactly right and can't be fooled by a custom `__eq__`." },
      { kind: 'predict', lang: 'python',
        code: md`
          total = 0
          price = 5
          total = total + price
          price = 10
          total = total + price
          print(total)
        `,
        options: ['15', '20', '10', '5'],
        answer: 0,
        explain: "Each line uses values as they are when it runs: 0 + 5 = 5, then 5 + 10 = 15. The first addition is not redone with the new price." },
    ],
    exercise: { kind: 'exercise', id: 'py-variables-test', lang: 'python',
      prompt: md`
        A sensor gives you a list of temperature readings. Write \`extremes(readings)\` that returns a tuple \`(lowest, highest)\` **without using \`min\` or \`max\`**.

        - If the list is empty, return \`(None, None)\`.
        - Readings can be negative or zero.
        - Don't modify the input list.
      `,
      starter: md`
        def extremes(readings):
            lo = 0
            hi = 0
            for r in readings:
                if r < lo:
                    lo = r
                if r > hi:
                    hi = r
            return (lo, hi)
      `,
      solution: md`
        def extremes(readings):
            lo = None
            hi = None
            for r in readings:
                if lo is None or r < lo:
                    lo = r
                if hi is None or r > hi:
                    hi = r
            return (lo, hi)
      `,
      tests: [
        { name: 'mixed readings', code: 'assert extremes([3, -1, 7, 2]) == (-1, 7)' },
        { name: 'empty list gives (None, None)', code: 'assert extremes([]) == (None, None)' },
        { name: 'all negative', code: 'assert extremes([-5, -2, -9]) == (-9, -2), f"got {extremes([-5, -2, -9])}"' },
        { name: 'all positive', code: 'assert extremes([4, 8, 6]) == (4, 8), f"got {extremes([4, 8, 6])}"' },
        { name: 'zero is a real reading', code: 'assert extremes([3, 0, 5]) == (0, 5), f"got {extremes([3, 0, 5])} - careful with truthiness checks"' },
        { name: 'single reading', code: 'assert extremes([7]) == (7, 7)' },
        { name: 'input unchanged', code: md`
          data = [2, 1]
          extremes(data)
          assert data == [2, 1], "input was modified"
        ` },
      ],
      hints: [
        'Starting at 0 is wrong when every reading is above (or below) zero. What value means "I have not seen anything yet"?',
        'Start `lo` and `hi` at `None`. On each reading, take it if nothing has been seen yet OR it beats the current value.',
        'Use `if lo is None or r < lo:` - not `if not lo`, which also treats a real reading of 0 as "nothing".',
      ] },
  },
};

export default lesson;
