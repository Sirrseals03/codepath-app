import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-loops',
  title: 'Loops you can trust',
  minutes: 16,
  summary: 'for and while loops, range off-by-ones, the accumulate pattern, break/continue/for-else, enumerate, nested loops and tracing by hand.',
  blocks: [
    { kind: 'text', md: md`
      ## for: one assignment per item

      \`for x in items:\` takes each item of an iterable (list, string, range, dict, file...) in turn and **binds the name \`x\` to it** - an ordinary assignment, once per iteration. Rebinding \`x\` inside the body does nothing to the list. And after the loop, \`x\` still refers to the last item.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [1, 2, 3]
        for n in nums:
            n = n * 10
        print(nums, n)
      `,
      options: ['[10, 20, 30] 30', '[1, 2, 3] 30', '[1, 2, 3] 3', 'NameError'],
      answer: 1,
      explain: "`n = n * 10` rebinds the loop name to a new int; the list still holds the original objects. To change the list you'd assign into it (`nums[i] = ...`) or build a new one. The loop variable outlives the loop, holding its last value (30)." },

    { kind: 'text', md: md`
      ## range(start, stop, step)

      Like slicing, \`stop\` is **excluded**. \`range(n)\` gives \`0 .. n-1\` - exactly \`n\` numbers, which matches list indices. A negative step counts down, and if the step points away from \`stop\`, the range is simply empty (no error).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(list(range(3)))
        print(list(range(2, 10, 3)))
        print(list(range(5, 0, -2)))
        print(list(range(5, 0)))
      `,
      options: [
        '[0, 1, 2]\n[2, 5, 8]\n[5, 3, 1]\n[]',
        '[0, 1, 2, 3]\n[2, 5, 8]\n[5, 3, 1]\n[]',
        '[0, 1, 2]\n[2, 5, 8, 11]\n[5, 3, 1, -1]\n[5, 4, 3, 2, 1]',
        '[0, 1, 2]\n[2, 5, 8]\n[5, 3, 1]\n[5, 4, 3, 2, 1]',
      ],
      answer: 0,
      explain: "Each range stops before reaching `stop`. Counting down with step -2 from 5 gives 5, 3, 1 (0 is excluded). `range(5, 0)` uses the default step +1, which can never get from 5 to 0, so it's empty." },

    { kind: 'text', md: md`
      ## The accumulate pattern

      Most loops build up a result: a sum, a count, a max, a list. The shape is always:

      1. **Initialise** the accumulator *before* the loop.
      2. **Update** it inside the loop.
      3. **Use** it after the loop.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        prices = [4, 10, 6]
        for p in prices:
            total = 0
            total += p
        print(total)
      `,
      options: ['20', '6', '0', 'NameError'],
      answer: 1,
      explain: "`total = 0` is inside the loop, so it resets on every iteration and only the last price survives. Move the initialisation above the `for` line. This bug is easy to spot once you trace a loop by hand." },

    { kind: 'text', md: md`
      ## while: loop until a condition fails

      Use \`while\` when you don't know the number of iterations up front (retry until success, process until a value shrinks). The condition is checked **before** every iteration, and something in the body **must** move toward making it false - otherwise you've written an infinite loop.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        n = 100
        steps = 0
        while n > 1:
            n //= 3
            steps += 1
        print(n, steps)
      `,
      options: ['1 4', '0 5', '1 5', '3 3'],
      answer: 0,
      explain: "100 -> 33 -> 11 -> 3 -> 1: four steps. Then `1 > 1` is False and the loop stops. Repeatedly dividing is O(log n) - you'll meet that again in binary search." },

    { kind: 'text', md: md`
      ## break, continue, and for-else

      - \`break\` leaves the (innermost) loop immediately.
      - \`continue\` skips the rest of this iteration and moves to the next item.
      - A loop's \`else:\` block runs only if the loop finished **without** \`break\`. Read it as "no break". It's handy for searches: "if we never found it...".
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        for n in [3, 7, 10, 12]:
            if n % 2 == 1:
                continue
            if n > 11:
                break
            print(n)
        else:
            print("done")
      `,
      options: ['10\ndone', '10', '3\n7\n10', '10\n12\ndone'],
      answer: 1,
      explain: "3 and 7 are odd, so `continue` skips them. 10 prints. 12 triggers `break`, and because the loop was broken, the `else` block does not run." },

    { kind: 'text', md: md`
      ## enumerate and nested loops

      Need the index too? Use \`for i, item in enumerate(items):\` instead of \`for i in range(len(items))\`. It's clearer and works on any iterable. \`enumerate(items, start=1)\` numbers from 1.

      In nested loops, the inner loop runs **completely** for each outer iteration, and \`break\` only exits the loop it's in.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        for i in range(3):
            for j in range(3):
                if j == i:
                    break
                print(i, j)
      `,
      options: ['1 0\n2 0\n2 1', '0 0\n1 0\n2 0', '1 0\n2 0', '0 1\n0 2\n1 2'],
      answer: 0,
      explain: "When i is 0 the inner loop breaks immediately. When i is 1 it prints `1 0` then breaks at j == 1. When i is 2 it prints `2 0`, `2 1`. Each `break` ends only the inner loop; the outer loop carries on." },

    { kind: 'text', md: md`
      ## Don't change a list while looping over it

      A \`for\` loop over a list walks an internal index: 0, 1, 2... Removing an item shifts everything after it left by one, so the next item slides into the slot you just visited - and gets **skipped**.

      Fix: build a new list (\`kept = []\`, append what you keep), or loop over a copy: \`for x in items[:]:\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [1, 2, 2, 3, 4]
        for n in nums:
            if n % 2 == 0:
                nums.remove(n)
        print(nums)
      `,
      options: ['[1, 3]', '[1, 2, 3]', '[1, 3, 4]', 'RuntimeError'],
      answer: 1,
      explain: "At index 1 the loop removes the first 2. The second 2 shifts into index 1, but the loop moves on to index 2 (now 3), so that 2 is never checked. Python raises no error for lists - the bug is silent, which is what makes it dangerous." },

    { kind: 'text', md: md`
      ## Trace it by hand

      When a loop surprises you, make a table: one row per iteration, one column per variable, filled in *after* each line runs. For \`total = 0; for i in range(1, 4): total += i * i\`:

      | i | total |
      | --- | --- |
      | start | 0 |
      | 1 | 1 |
      | 2 | 5 |
      | 3 | 14 |

      Interviewers often ask you to do exactly this out loud.
    ` },
    { kind: 'fill', q: 'Trace it: what is `total` after this loop?\n\n```python\ntotal = 0\nfor i in range(1, 5):\n    if i % 2 == 0:\n        total += i\n    else:\n        total -= 1\n```',
      accept: ['4'],
      explain: "i=1: odd, total -1. i=2: +2 -> 1. i=3: odd -> 0. i=4: +4 -> 4. `range(1, 5)` stops at 4." },

    { kind: 'exercise', id: 'py-loops-ex', lang: 'python',
      prompt: md`
        A banking app shows a warning on the first day an account would go overdrawn. Write \`first_overdraft(balance, transactions)\`:

        - \`balance\` is the starting balance; \`transactions\` is a list of daily amounts (deposits positive, withdrawals negative).
        - Return the **index** of the first transaction after which the balance is **below 0**, or \`-1\` if it never happens.
        - A balance of exactly 0 is fine.

        Use \`enumerate\` and stop as soon as you know the answer.
      `,
      starter: md`
        def first_overdraft(balance, transactions):
            for i in range(len(transactions)):
                balance = transactions[i]
                if balance < 0:
                    return i
            return -1
      `,
      solution: md`
        def first_overdraft(balance, transactions):
            for i, amount in enumerate(transactions):
                balance += amount
                if balance < 0:
                    return i
            return -1
      `,
      tests: [
        { name: 'goes negative on day 2', code: 'assert first_overdraft(100, [-30, -50, -40, 200]) == 2, f"got {first_overdraft(100, [-30, -50, -40, 200])}"' },
        { name: 'never negative', code: 'assert first_overdraft(10, [5, -15, 20]) == -1' },
        { name: 'no transactions', code: 'assert first_overdraft(0, []) == -1' },
        { name: 'exactly zero is fine', code: 'assert first_overdraft(50, [-50, 0, 10]) == -1' },
        { name: 'negative on the very first day', code: 'assert first_overdraft(5, [-6, 100]) == 0' },
        { name: 'first overdraft, not a later one', code: 'assert first_overdraft(0, [10, -20, 30, -50]) == 1' },
        { name: 'a big deposit after a big withdrawal', code: 'assert first_overdraft(100, [-60, 50, -80]) == -1, "100-60+50-80 = 10"' },
      ],
      hints: [
        'This is the accumulate pattern: keep a running balance and check it after each transaction.',
        'Use `for i, amount in enumerate(transactions):` and add (not assign) each amount to the balance.',
        'Return `i` the moment the balance drops below 0; if the loop finishes, return -1.',
      ] },
  ],
  cards: [
    { front: 'What does `list(range(5, 0, -2))` give?', back: '`[5, 3, 1]` - stop is excluded, even when counting down.' },
    { front: 'The accumulate pattern?', back: 'Initialise the accumulator before the loop, update it inside, use it after.' },
    { front: 'When does a loop\'s `else:` block run?', back: 'Only when the loop finished without hitting `break` ("no break").' },
    { front: 'Why is removing items from a list inside `for x in lst` a bug?', back: 'Items shift left after the removal, so the next item is skipped. Build a new list or loop over a copy.' },
    { front: 'Idiomatic way to get index and item?', back: '`for i, item in enumerate(items):`' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          for n in [4, 8, 10]:
              if n % 3 == 0:
                  break
          else:
              print("no multiple of 3")
          print(n)
        `,
        options: ['no multiple of 3\n10', '10', 'no multiple of 3', 'no multiple of 3\nNameError'],
        answer: 0,
        explain: "No item is divisible by 3, so the loop never breaks and the `else` runs. The loop name `n` keeps its last value, 10, after the loop." },
      { kind: 'predict', lang: 'python',
        code: md`
          i = 0
          total = 0
          while i < 5:
              i += 1
              if i == 3:
                  continue
              total += i
          print(total)
        `,
        options: ['12', '15', '7', '10'],
        answer: 0,
        explain: "`i` takes the values 1-5 inside the body. 3 is skipped by `continue`, so total = 1 + 2 + 4 + 5 = 12. Incrementing before `continue` is what keeps this loop from hanging." },
      { kind: 'predict', lang: 'python',
        code: md`
          print(len(range(1, 10, 2)), list(range(10, 1, -3)))
        `,
        options: ['5 [10, 7, 4]', '4 [10, 7, 4, 1]', '5 [10, 7, 4, 1]', '9 [10, 7, 4]'],
        answer: 0,
        explain: "`range(1, 10, 2)` is 1, 3, 5, 7, 9: five numbers. Counting down by 3 from 10 gives 10, 7, 4; the next value, 1, is not greater than the stop (1), so it's excluded." },
      { kind: 'predict', lang: 'python',
        code: md`
          words = ["a", "bb", "", "", "cc"]
          for w in words:
              if w == "":
                  words.remove(w)
          print(words)
        `,
        options: ["['a', 'bb', 'cc']", "['a', 'bb', '', 'cc']", "['a', 'bb', '', '', 'cc']", 'RuntimeError'],
        answer: 1,
        explain: "Removing the first empty string at index 2 shifts the second one into index 2, and the loop moves on to index 3 (`cc`). One empty string survives. Use `words = [w for w in words if w]` or a new list instead." },
      { kind: 'predict', lang: 'python',
        code: md`
          for i, ch in enumerate("abc", start=1):
              print(i * ch, end=" ")
        `,
        options: ['a bb ccc', ' a bb', '0 1 2', 'a b c'],
        answer: 0,
        explain: "`enumerate` yields `(1, 'a')`, `(2, 'b')`, `(3, 'c')`, and `int * str` repeats the string." },
      { kind: 'mcq', q: 'Starting from `n = 10`, which loop never terminates?',
        options: ['while n > 0: n -= 3', 'while n != 0: n -= 3', 'while n != 0: n //= 2', 'while n > 1: n = n // 2'],
        answer: 1,
        explain: "10, 7, 4, 1, -2... jumps over 0, so `n != 0` stays true forever. Prefer `>`/`<` conditions over `!=` when stepping by more than 1. Halving does reach 0 (10, 5, 2, 1, 0)." },
      { kind: 'fill', q: 'Trace it: what is `x` after the loop?\n\n```python\nx = 1\nfor _ in range(4):\n    x = x * 2 + 1\n```',
        accept: ['31'],
        explain: "1 -> 3 -> 7 -> 15 -> 31. `range(4)` runs the body exactly 4 times; `_` is the convention for a loop variable you don't use." },
      { kind: 'mcq', q: 'Inside a nested loop, a `break` in the inner loop...',
        options: [
          'exits both loops',
          'exits only the inner loop; the outer loop continues with its next item',
          'skips to the next inner iteration',
          'is a SyntaxError',
        ],
        answer: 1,
        explain: "`break` only affects the innermost loop around it. To stop both, use a flag, put the loops in a function and `return`, or restructure." },
    ],
    exercise: { kind: 'exercise', id: 'py-loops-test', lang: 'python',
      prompt: md`
        Interview classic (LeetCode 121): given a list of daily stock \`prices\`, return the **maximum profit** from buying on one day and selling on a **later** day. If no profit is possible, return \`0\`.

        - \`max_profit([7, 1, 5, 3, 6, 4])\` returns \`5\` (buy at 1, sell at 6).
        - Must be **one pass** over the list - no nested loops.
      `,
      starter: md`
        def max_profit(prices):
            return max(prices) - min(prices)
      `,
      solution: md`
        def max_profit(prices):
            best = 0
            lowest = None
            for p in prices:
                if lowest is None or p < lowest:
                    lowest = p
                elif p - lowest > best:
                    best = p - lowest
            return best
      `,
      tests: [
        { name: 'example', code: 'assert max_profit([7, 1, 5, 3, 6, 4]) == 5' },
        { name: 'falling prices -> 0', code: 'assert max_profit([7, 6, 4, 3, 1]) == 0, "you cannot sell before you buy"' },
        { name: 'max after min only', code: 'assert max_profit([9, 2, 4, 1, 3]) == 2, f"got {max_profit([9, 2, 4, 1, 3])}"' },
        { name: 'empty list', code: 'assert max_profit([]) == 0' },
        { name: 'one price', code: 'assert max_profit([5]) == 0' },
        { name: 'new low then bigger gain', code: 'assert max_profit([3, 8, 1, 9]) == 8' },
        { name: 'one pass on a large input', code: md`
          big = list(range(100000, 0, -1)) + [200000]
          assert max_profit(big) == 199999
        ` },
      ],
      hints: [
        'For each day, the best sale today uses the lowest price seen on any EARLIER day.',
        'Keep two accumulators while you loop: the lowest price so far and the best profit so far.',
        'For each price: if it is a new low, update the low; otherwise compare `price - lowest` with the best profit.',
      ] },
  },
};

export default lesson;
