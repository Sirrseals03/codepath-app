import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-recursion',
  title: 'Recursion',
  minutes: 18,
  summary:
    'Base case plus a smaller subproblem, tracing the call stack, recursion trees and their cost, memoization with functools.cache, the recursion limit, and when to use a loop instead.',
  blocks: [
    { kind: 'text', md: md`
      ## A function that calls itself

      Recursion solves a problem by solving a **smaller version of the same problem**. Every recursive function has two parts:

      - a **base case**: an input small enough to answer directly, with no recursive call;
      - a **recursive case**: shrink the input, call yourself, and combine the result.

      The trick is a *leap of faith*: while writing the recursive case, assume the call on the smaller input already works, and only ask "how do I use its answer?"
    ` },
    { kind: 'code', lang: 'python', code: md`
      def total(nums, i=0):
          if i == len(nums):     # base case: nothing left
              return 0
          # recursive case: this item + total of the rest
          return nums[i] + total(nums, i + 1)

      print(total([4, 5, 6]))  # 15
    ` },
    { kind: 'text', md: md`
      ## The call stack

      Each call gets its own **frame**: a private copy of its parameters and local variables. Calling a function pauses the caller until the callee returns, and the paused frames wait on the **call stack** - last in, first out, like lesson 5.

      So code **before** the recursive call runs on the way down, and code **after** it runs on the way back up, in reverse order.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def show(n):
            if n == 0:
                return
            print("in", n)
            show(n - 1)
            print("out", n)

        show(3)
      `,
      options: [
        'in 3\nin 2\nin 1\nout 1\nout 2\nout 3',
        'in 3\nout 3\nin 2\nout 2\nin 1\nout 1',
        'in 3\nin 2\nin 1\nout 3\nout 2\nout 1',
        'in 3\nin 2\nin 1\nin 0\nout 0\nout 1\nout 2\nout 3',
      ],
      answer: 0,
      explain: "show(3) prints `in 3`, then pauses inside `show(2)`, which pauses inside `show(1)`, and so on. show(0) returns immediately (base case, prints nothing). Then the paused frames resume newest-first: out 1, out 2, out 3. Each frame remembers its own `n`." },

    { kind: 'text', md: md`
      ## Tracing return values

      To trace a recursive function, write each call and what it returns. Nothing is combined until the base case answers; then results flow back up the stack:

      \`\`\`text
      fact(3) = 3 * fact(2)
                    fact(2) = 2 * fact(1)
                                  fact(1) = 1   <- base
                    fact(2) = 2 * 1 = 2
      fact(3) = 3 * 2 = 6
      \`\`\`
    ` },
    { kind: 'mcq', q: 'What happens when this runs?',
      code: md`
        def power(base, exp):
            return base * power(base, exp - 1)

        power(2, 3)
      `,
      lang: 'python',
      options: [
        'RecursionError: with no base case, exp goes 3, 2, 1, 0, -1, ... until the depth limit',
        'It returns 8',
        'It returns 0',
        'It runs forever, like `while True`',
      ],
      answer: 0,
      explain: "Nothing ever stops the calls, and each one adds a frame. Python refuses to let the stack grow without limit and raises `RecursionError: maximum recursion depth exceeded`. Fix: add `if exp == 0: return 1` - and make sure every path reaches it." },

    { kind: 'text', md: md`
      ## The recursion limit

      CPython caps the call stack depth (about 1000 frames by default; see \`sys.getrecursionlimit()\`) and raises \`RecursionError\` beyond it. Python also has **no tail-call optimization**: even \`return f(n - 1)\` uses one frame per call.

      You *can* raise the cap with \`sys.setrecursionlimit\`, but that only postpones the crash. If depth grows with n (walking a 100,000-item list), use a loop. Depth of log n (binary search, balanced trees) is no problem.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def depth(n):
            if n == 0:
                return 0
            return 1 + depth(n - 1)

        print(depth(200))
        try:
            depth(100_000)
        except RecursionError:
            print("RecursionError")
      `,
      options: ['200\nRecursionError', '200\n100000', '200', 'RecursionError\nRecursionError'],
      answer: 0,
      explain: "200 frames is well within the limit. 100,000 nested calls would need 100,000 frames on the stack at once, so Python stops it. A `for` loop counting to 100,000 uses one frame - recursion depth, not work, is what hits the limit." },

    { kind: 'text', md: md`
      ## Recursion trees and their cost

      When a call makes **two or more** recursive calls, the calls branch into a tree. Naive Fibonacci, \`fib(n) = fib(n - 1) + fib(n - 2)\`:

      \`\`\`text
                    fib(4)
                 /          \
             fib(3)         fib(2)
            /     \        /     \
        fib(2)   fib(1) fib(1)  fib(0)
        /    \
      fib(1) fib(0)
      \`\`\`

      Cost = (number of calls) x (work per call). The tree roughly doubles at each level: **O(2^n)** time. Space is the tree's **depth**, O(n), because only one root-to-leaf path is on the stack at a time.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        calls = 0

        def fib(n):
            global calls
            calls += 1
            if n < 2:
                return n
            return fib(n - 1) + fib(n - 2)

        print(fib(5), calls)
        calls = 0
        print(fib(10), calls)
      `,
      options: ['5 15\n55 177', '5 5\n55 10', '5 6\n55 11', '5 15\n55 30'],
      answer: 0,
      explain: "Calls(n) = 1 + Calls(n-1) + Calls(n-2): 15 for n = 5 but 177 for n = 10. Doubling n multiplied the work by about 12 - exponential growth. fib(40) would need over 300 million calls." },
    { kind: 'mcq', q: 'Naive recursive `fib(n)`: time and space complexity?',
      options: ['O(2^n) time, O(n) space', 'O(2^n) time, O(2^n) space', 'O(n) time, O(n) space', 'O(n^2) time, O(1) space'],
      answer: 0,
      explain: "Time counts every node in the tree (exponential). Space counts only frames alive *at the same time*: one path from the root down, at most n deep. Separating 'total calls' from 'max depth' is the key skill for analysing recursion." },

    { kind: 'text', md: md`
      ## Memoization: never solve the same subproblem twice

      The tree keeps recomputing the same calls: fib(2) appears three times inside fib(5). **Memoization** caches each result the first time it's computed. \`functools.cache\` does it with one decorator; the arguments become dict keys, so they must be hashable.

      Now each distinct n runs once: **O(n)** time, O(n) space. This is top-down dynamic programming, which Phase 7 builds on (70. Climbing Stairs, 198. House Robber, 322. Coin Change).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from functools import cache
        calls = 0

        @cache
        def fib(n):
            global calls
            calls += 1
            if n < 2:
                return n
            return fib(n - 1) + fib(n - 2)

        print(fib(10), calls)
        print(fib(10), calls)
      `,
      options: ['55 11\n55 11', '55 11\n55 22', '55 177\n55 177', '55 10\n55 10'],
      answer: 0,
      explain: "With the cache, the body runs once per distinct n: 0 through 10 is 11 runs. The second `fib(10)` is answered straight from the cache, so the body (and `calls += 1`) doesn't run at all. From 177 calls down to 11." },

    { kind: 'text', md: md`
      ## Recursion vs iteration

      Anything recursive can be rewritten as a loop with an explicit stack - that's all the call stack is. Choose by shape:

      - **Recursion** fits naturally recursive data and searches: trees, nested lists or JSON, divide and conquer, backtracking - where depth stays modest.
      - **Loops** fit long linear walks: depth n means a RecursionError around n = 1000, and every call has overhead.

      And don't slice in recursive calls: \`nums[1:]\` copies O(n) items every time. Pass an index instead.
    ` },
    { kind: 'mcq', q: 'Which task is the most natural fit for recursion?',
      options: [
        'Summing a list of a million numbers',
        'Totalling every number in a structure like [1, [2, [3, 4]], 5], nested to unknown depth',
        'Reading the lines of a log file',
        'Counting the characters in a string',
      ],
      answer: 1,
      explain: "A nested list is made of smaller nested lists: the data itself is recursive, so the code mirrors it (an int is the base case). The others are flat, linear walks: a loop is simpler, and recursion a million deep would crash." },
    { kind: 'predict', lang: 'python',
      code: md`
        def nested_sum(item):
            if isinstance(item, int):
                return item  # base case: a plain number
            return sum(nested_sum(x) for x in item)

        print(nested_sum([1, [2, [3, 4]], [], 5]))
        print(nested_sum(7), nested_sum([[[]]]))
      `,
      options: ['15\n7 0', '6\n7 0', '15\n7 None', '15\n7 1'],
      answer: 0,
      explain: "Each list is the sum of its parts, at any depth: 1 + (2 + (3 + 4)) + 0 + 5 = 15. A bare int is the base case, so `nested_sum(7)` is 7. Empty lists sum to 0 because `sum()` of nothing is 0 - no special case needed." },

    { kind: 'exercise', id: 'p2-recursion-ex', lang: 'python',
      prompt: md`
        **Flatten nested data.** An API returns tags as lists nested to unknown depth, like \`["a", ["b", ["c"]], [], "d"]\`.

        Write \`flatten(items)\` returning a **new** flat list of all the non-list values, in left-to-right order.

        - Only lists nest. Strings, numbers, \`None\` and so on are values: don't split strings into characters.
        - Don't modify the input.
        - Use recursion: flattening a list means flattening each of its items and joining the results.
      `,
      starter: md`
        def flatten(items):
            out = []
            for x in items:
                out.append(x)
            return out
      `,
      solution: md`
        def flatten(items):
            out = []
            for x in items:
                if isinstance(x, list):
                    out.extend(flatten(x))  # recursive case
                else:
                    out.append(x)  # base case: a value
            return out
      `,
      tests: [
        { name: 'example', code: md`
          r = flatten(["a", ["b", ["c"]], [], "d"])
          assert r == ["a", "b", "c", "d"], f"got {r}"
        ` },
        { name: 'already flat', code: 'assert flatten([1, 2, 3]) == [1, 2, 3]' },
        { name: 'empty list', code: 'assert flatten([]) == []' },
        { name: 'only empty lists', code: 'assert flatten([[], [[]], [[], []]]) == [], f"got {flatten([[], [[]], [[], []]])}"' },
        { name: 'deep nesting', code: 'assert flatten([[[[[[1]]]]], 2]) == [1, 2], f"got {flatten([[[[[[1]]]]], 2])}"' },
        { name: 'strings stay whole', code: md`
          r = flatten(["hello", ["world"]])
          assert r == ["hello", "world"], f"got {r}"
        ` },
        { name: 'falsy and mixed values are kept', code: md`
          r = flatten([0, None, False, [1.5, [""]]])
          assert r == [0, None, False, 1.5, ""], f"got {r}"
        ` },
        { name: 'does not modify the input', code: md`
          data = [1, [2, [3]]]
          flatten(data)
          assert data == [1, [2, [3]]], f"input was modified: {data}"
        ` },
        { name: 'returns a new list', code: md`
          data = [1, 2]
          r = flatten(data)
          assert r == [1, 2] and r is not data, "return a new list, not the input"
        ` },
      ],
      hints: [
        'Base case: an item that is not a list is a value, so it goes straight into the output.',
        'Recursive case: for an item that IS a list, trust flatten(item) to return its values already flat, and add them all with out.extend(...).',
        'Test with isinstance(x, list). Checking "is it iterable?" would also catch strings and split them into characters.',
      ] },
  ],
  cards: [
    { front: 'The two parts of every recursive function?', back: 'A base case answered directly, and a recursive case that shrinks the input, calls itself, and combines the result.' },
    { front: 'What is a stack frame?', back: "One call's private parameters and local variables. Frames pile onto the call stack and come off in reverse order as calls return." },
    { front: 'How do you find the cost of a recursive algorithm?', back: 'Time = number of calls x work per call (draw the recursion tree). Space = maximum depth of the stack (+ anything allocated).' },
    { front: 'Naive fib(n): time and space? With @cache?', back: 'Naive: O(2^n) time, O(n) space. With @cache: O(n) time and O(n) space - each n is computed once.' },
    { front: "Python's recursion limit?", back: 'About 1000 frames by default (`sys.getrecursionlimit()`); deeper raises RecursionError. No tail-call optimization, so use loops when depth grows with n.' },
    { front: 'When to prefer recursion over a loop?', back: 'Naturally recursive shapes (trees, nested data, divide and conquer, backtracking) with modest depth. Loops for long linear walks.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def walk(n):
              if n == 0:
                  return
              walk(n - 1)
              print(n, end=" ")
              walk(n - 1)

          walk(3)
          print()
        `,
        options: ['1 2 1 3 1 2 1', '3 2 1 1 2 1 1', '1 1 2 1 1 2 3', '1 2 3'],
        answer: 0,
        explain: "Each call prints its own n *between* its two sub-walks (an in-order traversal). walk(2) prints 1 2 1, so walk(3) prints [1 2 1] 3 [1 2 1]. Printing before both calls gives 3 2 1 1 2 1 1; printing after both gives 1 1 2 1 1 2 3." },
      { kind: 'mcq', q: 'How many calls does `walk(n)` make, in Big-O?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)'],
        answer: 3,
        explain: "Each call makes two calls on n - 1, so the tree doubles at every level: 1 + 2 + 4 + ... + 2^n = 2^(n+1) - 1 calls. Two recursive calls that each shrink n by only 1 is the signature of exponential time." },
      { kind: 'predict', lang: 'python',
        code: md`
          def evens_down(n):
              if n == 0:
                  return [0]
              return [n] + evens_down(n - 2)

          print(evens_down(4))
          try:
              print(evens_down(3))
          except RecursionError:
              print("RecursionError")
        `,
        options: ['[4, 2, 0]\nRecursionError', '[4, 2, 0]\n[3, 1]', '[4, 2, 0]\n[3, 1, -1]', 'RecursionError\nRecursionError'],
        answer: 0,
        explain: "From 3 the calls go 3, 1, -1, -3, ... and never hit `n == 0`. A base case must catch every path: `if n <= 0` would fix it. When the step is bigger than 1, check that you can't jump over the base case." },
      { kind: 'mcq', q: 'A recursive binary search on n sorted items: what is its space complexity?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        answer: 1,
        explain: "Each call halves the range, so at most about log n frames are on the stack at once: O(log n) space. The loop version is O(1) space. (If it sliced the list on each call instead of passing lo/hi, it would also copy O(n) items.)" },
      { kind: 'predict', lang: 'python',
        code: md`
          from functools import cache

          @cache
          def total(nums):
              return sum(nums)

          print(total((1, 2, 3)))
          try:
              total([1, 2, 3])
          except TypeError:
              print("TypeError")
        `,
        options: ['6\nTypeError', '6\n6', 'TypeError\nTypeError', '6'],
        answer: 0,
        explain: "`cache` stores results in a dict keyed by the arguments, so they must be hashable. A tuple works; a list raises `TypeError: unhashable type: 'list'`. Memoize on indexes or tuples, not lists." },
      { kind: 'mcq', q: 'You rewrite a recursive tree walk as a loop because trees can be 100,000 deep. What replaces the call stack?',
        options: [
          'An explicit list used as a stack (append / pop)',
          'A dict of visited nodes',
          'A global depth counter',
          'Nothing: a plain for loop handles any recursion',
        ],
        answer: 0,
        explain: "The call stack just remembers pending work in LIFO order. A list you `append` to and `pop` from does the same job on the heap, with no depth limit. That's how iterative DFS works." },
      { kind: 'predict', lang: 'python',
        code: md`
          calls = 0

          def power(x, n):
              global calls
              calls += 1
              if n == 0:
                  return 1
              half = power(x, n // 2)
              return half * half * (x if n % 2 else 1)

          print(power(2, 10), calls)
        `,
        options: ['1024 5', '1024 10', '1024 11', '1024 4'],
        answer: 0,
        explain: "n goes 10, 5, 2, 1, 0: five calls, because each halves n and the result `half` is reused instead of calling twice. That's O(log n) - the trick behind 50. Pow(x, n). Calling `power(x, n // 2)` twice would bring back a full tree, O(n)." },
      { kind: 'fill', q: 'Type the decorator (with its @) that memoizes a function, after `from functools import cache`:',
        accept: ['@cache', '@functools.cache', '@lru_cache(maxsize=None)', '@lru_cache(None)', '@functools.lru_cache(maxsize=None)'],
        explain: "`@cache` (Python 3.9+) is an unbounded memo. `@lru_cache(maxsize=None)` is the older equivalent; a bounded `lru_cache(maxsize=128)` evicts old entries." },
    ],
    exercise: { kind: 'exercise', id: 'p2-recursion-test', lang: 'python',
      prompt: md`
        **Can the text be split into words?** (practise it as 139. Word Break).

        A search box receives text typed without spaces. Write \`can_split(s, words)\` returning True if \`s\` can be cut into a sequence of words from the list \`words\`. Words may be reused; the empty string counts as splittable.

        - \`can_split("icecreamcone", ["ice", "cream", "cone", "icecream"])\` -> True
        - The starter is greedy: it grabs the first word that fits and never reconsiders. Replace it with recursion on the start index, **memoized** with \`functools.cache\` so each position is solved once.
      `,
      starter: md`
        def can_split(s, words):
            i = 0
            while i < len(s):
                for w in words:
                    if w and s.startswith(w, i):
                        i += len(w)
                        break
                else:
                    return False
            return True
      `,
      solution: md`
        from functools import cache

        def can_split(s, words):
            vocab = [w for w in set(words) if w]

            @cache
            def ok(i):  # can s[i:] be split into words?
                if i == len(s):
                    return True
                for w in vocab:
                    if s.startswith(w, i) and ok(i + len(w)):
                        return True
                return False

            return ok(0)
      `,
      tests: [
        { name: 'example', code: 'assert can_split("icecreamcone", ["ice", "cream", "cone", "icecream"]) is True' },
        { name: 'needs to reconsider a choice', code: md`
          assert can_split("pineapple", ["pine", "pineapple"]) is True, "taking 'pine' first is a dead end"
          assert can_split("goalkeeper", ["go", "goal", "keeper"]) is True
        ` },
        { name: 'words can be reused', code: 'assert can_split("abab", ["ab"]) is True' },
        { name: 'leftover characters make it impossible', code: 'assert can_split("carpetsx", ["car", "pet", "carpet", "s"]) is False' },
        { name: 'empty string is splittable', code: 'assert can_split("", ["a"]) is True' },
        { name: 'no words at all', code: 'assert can_split("a", []) is False' },
        { name: 'single-letter words', code: 'assert can_split("aaaa", ["a"]) is True' },
        { name: 'many overlapping options, no solution', code: 'assert can_split("a" * 12 + "b", ["a", "aa", "aaa"]) is False' },
        { name: 'case-sensitive', code: 'assert can_split("ApplePie", ["apple", "pie"]) is False' },
      ],
      hints: [
        'Define ok(i) = "can the suffix starting at index i be split?". Base case: ok(len(s)) is True - nothing is left.',
        'Recursive case: for each word w that matches at position i (s.startswith(w, i)), if ok(i + len(w)) is True, return True. If none work, return False.',
        'Decorate the inner function with @cache so each index is solved once. Without it, the same suffix is re-solved exponentially many times.',
      ] },
  },
};

export default lesson;
