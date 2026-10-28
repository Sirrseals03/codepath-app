import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-big-o',
  title: 'Big-O in practice',
  minutes: 17,
  summary:
    'Count work as input grows, drop constants, measure space, know what Python operations really cost, and state complexity like an interviewer expects.',
  blocks: [
    { kind: 'text', md: md`
      ## Count work, not seconds

      Almost every interview solution ends with: *"What's the time and space complexity?"* Seconds depend on the machine, so instead we count **basic steps** (a comparison, an assignment, a dict lookup) as a function of the input size **n**.

      **Big-O** describes how that count *grows* as n grows. It answers one question: "if the input doubles, what happens to the work?"
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def single(n):
            steps = 0
            for i in range(n):
                steps += 1
            return steps

        def nested(n):
            steps = 0
            for i in range(n):
                for j in range(n):
                    steps += 1
            return steps

        print(single(10), single(20))
        print(nested(10), nested(20))
      `,
      options: ['10 20\n100 400', '10 20\n100 200', '10 20\n20 40', '10 40\n100 400'],
      answer: 0,
      explain: "Doubling n doubles the single loop's work: that's **O(n)**, linear. The nested loop does n * n steps, so doubling n makes it **four** times bigger: **O(n^2)**, quadratic. The inner loop doesn't add n, it *multiplies* by n." },

    { kind: 'text', md: md`
      ## The growth rates you'll meet

      | Big-O | Name | Typical example | n = 1,000,000 |
      |---|---|---|---|
      | O(1) | constant | \`d[key]\`, \`lst[i]\` | 1 |
      | O(log n) | logarithmic | binary search | ~20 |
      | O(n) | linear | one loop over the input | 1,000,000 |
      | O(n log n) | linearithmic | \`sorted(lst)\` | ~20,000,000 |
      | O(n^2) | quadratic | check every pair | 10^12 |
      | O(2^n) | exponential | try every subset | hopeless |

      Python does very roughly 10-50 million simple steps per second, so O(n log n) on a million items is about a second, and O(n^2) is many hours.

      **log n** is how many times you can halve n before reaching 1. Doubling n adds just *one* step.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def halvings(n):
            steps = 0
            while n > 1:
                n //= 2
                steps += 1
            return steps

        print(halvings(8), halvings(1024), halvings(1_000_000))
      `,
      options: ['3 10 19', '4 11 20', '3 10 500000', '8 1024 1000000'],
      answer: 0,
      explain: "8 -> 4 -> 2 -> 1 is 3 halvings, and 1024 = 2^10 takes 10. A million needs only 19 (2^20 is just over a million). Any loop that cuts the problem in half each step is **O(log n)** - that's why binary search is so fast." },

    { kind: 'text', md: md`
      ## Drop constants and smaller terms

      Big-O keeps only the fastest-growing term and ignores constant factors:

      - \`3n + 5\` steps -> **O(n)**
      - \`n^2 + 10n\` steps -> **O(n^2)**
      - two loops one *after* another: O(n) + O(n) = **O(n)**
      - a loop *inside* a loop: multiply, O(n) x O(n) = **O(n^2)**

      Why? For large n the biggest term swamps the rest, and constant factors depend on the machine and language, not on the algorithm.
    ` },
    { kind: 'mcq', q: "What's the time complexity of `f`, where n = len(nums)?",
      code: md`
        def f(nums):
            total = 0
            for x in nums:
                total += x
            for x in nums:
                for y in nums[:3]:
                    total += x * y
            return total
      `,
      lang: 'python',
      options: ['O(1)', 'O(n)', 'O(n log n)', 'O(n^2)'],
      answer: 1,
      explain: "A nested loop is only O(n^2) if the inner loop grows with n. Here `nums[:3]` has at most 3 items, so the inner loop is constant work: n + 3n = 4n steps, which is **O(n)**. Always ask *how many times* each loop runs, don't just count indentation levels." },

    { kind: 'text', md: md`
      ## One letter per input, worst case by default

      If a function takes two lists, give each its own size: \`a\` has n items and \`b\` has m. A loop over \`a\` inside a loop over \`b\` is **O(n * m)**, not O(n^2) - they may be wildly different sizes.

      Big-O usually means the **worst case**. \`x in lst\` might find \`x\` at index 0, but we still quote O(n) because it *can* scan everything.
    ` },
    { kind: 'mcq', q: '`a` has n items and `b` (a list) has m items. Time complexity?',
      code: md`
        def common(a, b):
            out = []
            for x in a:
                if x in b:
                    out.append(x)
            return out
      `,
      lang: 'python',
      options: ['O(n)', 'O(n + m)', 'O(n * m)', 'O(n^2 * m)'],
      answer: 2,
      explain: "`x in b` on a **list** is a hidden loop that scans up to m items, and it runs n times: O(n * m). Fix: build `b_set = set(b)` once (O(m)), then each check is O(1) on average, giving **O(n + m)**." },

    { kind: 'text', md: md`
      ## Space complexity

      Space complexity is the **extra memory** your algorithm allocates as n grows, not counting the input itself:

      - a few variables -> **O(1)**
      - a new list, set or dict that can grow to n items -> **O(n)**
      - recursion: every active call holds a stack frame (lesson 7)

      Many fast solutions **trade space for time**: a set of seen values costs O(n) memory but turns O(n) scans into O(1) lookups.
    ` },
    { kind: 'mcq', q: 'Which way of reversing `nums` uses only O(1) extra space?',
      options: [
        'return nums[::-1]',
        'return sorted(nums, reverse=True)',
        'return list(reversed(nums))',
        'Swap nums[i] and nums[-1 - i] for i in range(len(nums) // 2)',
      ],
      answer: 3,
      explain: "Swapping in place needs only an index and a temporary: O(1) extra space. The others all build a brand-new list of n items: O(n) space. (`reversed()` alone is a lazy O(1) iterator, but `list()` copies everything out of it. And `sorted(..., reverse=True)` sorts, it doesn't reverse.)" },

    { kind: 'text', md: md`
      ## What Python operations really cost

      | Operation | Cost |
      |---|---|
      | \`lst[i]\`, \`len(lst)\`, \`lst.append(x)\`, \`lst.pop()\` | O(1) |
      | \`x in lst\`, \`lst.index(x)\`, \`lst.remove(x)\` | O(n) |
      | \`lst.insert(0, x)\`, \`lst.pop(0)\` | O(n) |
      | \`lst[a:b]\` (slicing copies) | O(b - a) |
      | \`x in s\`, \`d[k]\`, \`d[k] = v\` (set, dict) | O(1) average |
      | \`sorted(lst)\`, \`lst.sort()\` | O(n log n) |
      | \`min\`, \`max\`, \`sum\`, \`lst.count(x)\` | O(n) |

      A list is one contiguous block of slots. Changing the **front** shifts every other item along by one; the **end** is cheap. (\`append\` is "amortised" O(1): occasionally the list grows its block, but averaged over many appends it's constant.)
    ` },
    { kind: 'mcq', q: "What's the time complexity of `build(n)`?",
      code: md`
        def build(n):
            out = []
            for i in range(n):
                out.insert(0, i)
            return out
      `,
      lang: 'python',
      options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(1) per insert, so O(n)'],
      answer: 2,
      explain: "Each `insert(0, ...)` shifts every item already in the list: 0 + 1 + 2 + ... + (n - 1) = about n^2 / 2 moves, so **O(n^2)**. It's the classic trap of reading one line as one step. Fix: `append` then reverse once at the end, or use `collections.deque` and `appendleft` (O(1))." },

    { kind: 'text', md: md`
      ## Hidden loops in innocent lines

      - \`lst[a:b]\`, \`lst[:]\` and \`lst + other\` all **copy**. A slice inside a loop is a loop inside a loop.
      - \`s += piece\` on a **string**: strings are immutable, so Python builds a new string and copies the old one into it. Done n times, that's O(n^2) in the worst case.

      CPython sometimes optimizes string \`+=\` in place, but that's an implementation detail you can't rely on. The professional habit: collect pieces in a list, then \`"".join(parts)\` once - O(total length).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        s = "hi"
        t = s
        s += "!"
        nums = [1]
        alias = nums
        nums += [2]
        print(s, t)
        print(nums, alias)
      `,
      options: [
        'hi! hi\n[1, 2] [1, 2]',
        'hi! hi!\n[1, 2] [1, 2]',
        'hi! hi\n[1, 2] [1]',
        'hi! hi!\n[1, 2] [1]',
      ],
      answer: 0,
      explain: "A string can't change, so `s += \"!\"` creates a **new** string and rebinds `s`; `t` still names the old one. A list *is* mutable: `nums += [2]` extends the same list object in place, so `alias` sees it too. That difference is exactly why string `+=` in a loop can cost O(n) per step." },

    { kind: 'text', md: md`
      ## Measure it yourself

      Big-O predicts growth; \`timeit\` lets you see it. Run this and watch the list column grow with n while the set column stays flat. Searching for \`-1\` (not present) forces the list's worst case: a full scan.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from timeit import timeit

      for n in [1_000, 10_000, 100_000]:
          data = list(range(n))
          lookup = set(data)
          t_list = timeit(lambda: -1 in data, number=100)
          t_set = timeit(lambda: -1 in lookup, number=100)
          print(f"n={n:>7}: list {t_list * 1000:7.2f} ms"
                f"  set {t_set * 1000:5.3f} ms")
    ` },

    { kind: 'text', md: md`
      ## Sorting sets a floor

      Python's sort (Timsort) is **O(n log n)** time and uses up to O(n) extra memory. \`sorted(x)\` returns a new list; \`lst.sort()\` sorts in place and returns \`None\`.

      If your solution sorts, the whole thing is at least O(n log n), however fast the rest is. That's often fine - but when a hash-based O(n) approach exists, an interviewer may ask for it.
    ` },
    { kind: 'mcq', q: 'Time and space complexity of `has_dup`?',
      code: md`
        def has_dup(nums):
            nums = sorted(nums)
            for i in range(1, len(nums)):
                if nums[i] == nums[i - 1]:
                    return True
            return False
      `,
      lang: 'python',
      options: [
        'O(n) time, O(1) space',
        'O(n log n) time, O(n) space',
        'O(n^2) time, O(1) space',
        'O(n log n) time, O(1) space',
      ],
      answer: 1,
      explain: "The sort dominates: O(n log n), and the loop after it is only O(n). `sorted()` builds a new list, so space is O(n). The alternative, a seen-set, is O(n) time and O(n) space: faster, same memory. Saying both options out loud is a strong interview move." },

    { kind: 'text', md: md`
      ## Saying it in an interview

      > "Let n be the length of \`nums\`. Time is O(n): one pass, and each set lookup and insert is O(1) on average. Space is O(n) for the set, in the worst case when every value is distinct. The brute force was O(n^2) time with O(1) space, so we're trading memory for speed."

      The checklist: **define n** (and m), give **time and space**, **justify** with the dominant step, note **average vs worst case** for hashing, and compare to the brute force.

      Practise on 219. Contains Duplicate II and 1. Two Sum in the LeetCode tab - both rest on the idea in the exercise below.
    ` },

    { kind: 'exercise', id: 'p2-big-o-ex', lang: 'python',
      prompt: md`
        A teammate wrote this to find the **first value that shows up a second time** (the repeat that completes earliest, scanning left to right):

        \`\`\`python
        def first_repeat(items):
            for j in range(len(items)):
                if items[j] in items[:j]:
                    return items[j]
            return None
        \`\`\`

        It works, but it's O(n^2): for each of n positions the slice copies up to n items and \`in\` scans them. Write an **O(n)** version of \`first_repeat(items)\`.

        - \`[3, 1, 4, 1, 3]\` -> \`1\` (1 repeats at index 3, before 3 repeats at index 4)
        - No repeat -> \`None\`. Items are hashable (ints, strings, ...).
        - Add a comment stating the time and space complexity.
      `,
      starter: md`
        def first_repeat(items):
            # Time: O(?)  Space: O(?)
            pass
      `,
      solution: md`
        def first_repeat(items):
            # Time O(n): one pass, O(1) average set operations.
            # Space O(n): the set may hold every item.
            seen = set()
            for x in items:
                if x in seen:
                    return x
                seen.add(x)
            return None
      `,
      tests: [
        { name: 'the repeat that completes first wins', code: 'assert first_repeat([3, 1, 4, 1, 3]) == 1, f"got {first_repeat([3, 1, 4, 1, 3])}"' },
        { name: 'no repeat returns None', code: 'assert first_repeat([1, 2, 3]) is None' },
        { name: 'empty and single item', code: md`
          assert first_repeat([]) is None
          assert first_repeat([7]) is None
        ` },
        { name: 'value first seen at index 0', code: 'assert first_repeat([5, 0, 5]) == 5, f"got {first_repeat([5, 0, 5])}"' },
        { name: 'falsy values still count', code: md`
          r = first_repeat([0, 0])
          assert r == 0 and r is not None, f"got {r}"
        ` },
        { name: 'strings and negatives', code: md`
          assert first_repeat(["b", "a", "b"]) == "b"
          assert first_repeat([-1, 2, -1]) == -1
        ` },
        { name: 'adjacent duplicates', code: 'assert first_repeat([2, 2, 3, 3]) == 2' },
        { name: 'does not modify the input', code: md`
          data = [4, 1, 4]
          first_repeat(data)
          assert data == [4, 1, 4], "input was modified"
        ` },
      ],
      hints: [
        'The slow part is asking "have I seen this before?" by scanning. Which structure answers that in O(1)?',
        'Walk the items once, keeping a set of everything you have already passed.',
        'For each x: if x is already in the set, return x; otherwise add it. After the loop, return None.',
      ] },
  ],
  cards: [
    { front: 'What does Big-O describe?', back: 'How work (or memory) grows as input size n grows: the dominant term, ignoring constant factors. Usually the worst case.' },
    { front: 'Give an example of O(1), O(log n), O(n), O(n log n), O(n^2).', back: 'Dict lookup; binary search; one loop; sorting; checking every pair with a nested loop.' },
    { front: 'Cost of `x in list` vs `x in set`?', back: 'List: O(n) scan. Set: O(1) average (hash lookup).' },
    { front: 'Why are `lst.insert(0, x)` and `lst.pop(0)` O(n)?', back: 'A list is a contiguous array: every other item shifts one slot. Use `collections.deque` for O(1) at both ends.' },
    { front: 'Why avoid `s += piece` on strings in a loop?', back: 'Strings are immutable, so each `+=` may copy the whole string: O(n^2) total. Collect pieces in a list and `"".join(parts)` once.' },
    { front: 'How do you state complexity in an interview?', back: 'Define n (and m), give time AND space, justify with the dominant step, note average vs worst case, compare with the brute force.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def pairs(n):
              steps = 0
              for i in range(n):
                  for j in range(i + 1, n):
                      steps += 1
              return steps

          print(pairs(6), pairs(12))
        `,
        options: ['15 66', '36 144', '15 30', '21 78'],
        answer: 0,
        explain: "The inner loop runs n-1, n-2, ..., 0 times: n(n-1)/2 in total, so 15 and 66. It's half of n^2, but halving is a constant factor: still **O(n^2)** - doubling n roughly quadrupled the work. (21 and 78 would be `range(i, n)`: an off-by-one.)" },
      { kind: 'mcq', q: 'Time complexity of `f(n)`?',
        code: md`
          def f(n):
              total = 0
              size = 1
              while size < n:
                  for _ in range(size):
                      total += 1
                  size *= 2
              return total
        `,
        lang: 'python',
        options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)'],
        answer: 1,
        explain: "The outer loop runs log n times, but the inner loops are 1, 2, 4, 8, ... long, and that sum is less than 2n. Total: **O(n)**. Multiplying outer x inner only works when every inner loop is the same length - here they're not." },
      { kind: 'mcq', q: 'And this one?',
        code: md`
          def g(n):
              total = 0
              i = 1
              while i < n:
                  for _ in range(n):
                      total += 1
                  i *= 2
              return total
        `,
        lang: 'python',
        options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(n^2)'],
        answer: 2,
        explain: "Now every inner loop is a full n steps, and the doubling outer loop runs about log n times: n * log n = **O(n log n)**. Compare with the previous question: same outer loop, very different total." },
      { kind: 'mcq', q: 'Which loop is O(n^2) overall for a list of n items?',
        options: [
          'for x in nums: seen.add(x)   # seen is a set',
          'while stack: stack.pop()',
          'while queue: queue.pop(0)',
          'nums.sort(); nums.reverse()',
        ],
        answer: 2,
        explain: "`pop(0)` shifts every remaining item, so n pops cost n + (n-1) + ... = O(n^2). Popping from the end is O(1), set adds are O(1) on average, and sort + reverse is O(n log n) + O(n). For a FIFO queue use `collections.deque.popleft()`." },
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [1, 2, 3]
          part = nums[:2]
          part[0] = 99
          alias = nums
          alias[2] = 0
          print(nums, part)
        `,
        options: ['[1, 2, 0] [99, 2]', '[99, 2, 0] [99, 2]', '[1, 2, 3] [99, 2]', '[99, 2, 3] [99, 2]'],
        answer: 0,
        explain: "A slice is a **copy** (which is why it costs O(k) time and space), so changing `part` doesn't touch `nums`. Plain assignment copies nothing: `alias` is the same list, so `alias[2] = 0` changes `nums`." },
      { kind: 'mcq', q: 'Time complexity of `total(nums)` for a list of n numbers?',
        code: md`
          def total(nums):
              if not nums:
                  return 0
              return nums[0] + total(nums[1:])
        `,
        lang: 'python',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)'],
        answer: 2,
        explain: "There are n calls, but each one slices `nums[1:]`, copying up to n items: n + (n-1) + ... = **O(n^2)**. Passing an index (`total(nums, i + 1)`) instead of a slice makes it O(n). Slicing in recursion is a very common hidden cost." },
      { kind: 'mcq', q: 'Which answer would an interviewer rate highest?',
        options: [
          '"It\'s O(n), so it\'s fast."',
          '"Time is O(2n + 3)."',
          '"Let n = len(nums). Time O(n): one pass with O(1) average dict operations. Space O(n) for the dict in the worst case."',
          '"It uses a dict, so it\'s O(1)."',
        ],
        answer: 2,
        explain: "It defines n, gives both time and space, and justifies them. `O(2n + 3)` should be simplified to O(n), and using a dict doesn't make the whole algorithm O(1): only each lookup is." },
      { kind: 'fill', q: 'You collect string pieces in a list named `parts`. Type the expression that combines them into one string in O(total length):',
        accept: ['"".join(parts)', "''.join(parts)"],
        explain: "`join` measures all the pieces, allocates the final string once and copies each piece once. Repeated `+=` can copy the growing string on every step." },
    ],
    exercise: { kind: 'exercise', id: 'p2-big-o-test', lang: 'python',
      prompt: md`
        **Longest run of consecutive integers** (practise it as 128. Longest Consecutive Sequence).

        Write \`longest_run(nums)\`: given an **unsorted** list of ints, return the length of the longest group of values that form a run \`x, x+1, x+2, ...\`. The values can be anywhere in the list, and duplicates count once.

        - \`[10, 4, 20, 1, 3, 2]\` -> \`4\` (1, 2, 3, 4)
        - The starter below sorts (O(n log n)) and has two bugs. Find them, then aim for **O(n)** with a set.
      `,
      starter: md`
        def longest_run(nums):
            nums = sorted(nums)
            best = cur = 1
            for i in range(1, len(nums)):
                if nums[i] == nums[i - 1] + 1:
                    cur += 1
                else:
                    cur = 1
                best = max(best, cur)
            return best
      `,
      solution: md`
        def longest_run(nums):
            values = set(nums)
            best = 0
            for x in values:
                if x - 1 in values:
                    continue  # not the start of a run
                length = 1
                while x + length in values:
                    length += 1
                best = max(best, length)
            return best
      `,
      tests: [
        { name: 'example', code: 'assert longest_run([10, 4, 20, 1, 3, 2]) == 4, f"got {longest_run([10, 4, 20, 1, 3, 2])}"' },
        { name: 'empty list is 0', code: 'assert longest_run([]) == 0, f"got {longest_run([])}"' },
        { name: 'single value', code: 'assert longest_run([5]) == 1' },
        { name: 'duplicates count once', code: 'assert longest_run([1, 2, 2, 3]) == 3, f"got {longest_run([1, 2, 2, 3])}"' },
        { name: 'all the same value', code: 'assert longest_run([7, 7, 7]) == 1' },
        { name: 'negatives', code: 'assert longest_run([-2, -1, 0, 5, 6]) == 3, f"got {longest_run([-2, -1, 0, 5, 6])}"' },
        { name: 'two runs, longer one wins', code: 'assert longest_run([10, 11, 12, 1, 2, 3, 4, 50]) == 4' },
        { name: 'scrambled full run', code: 'assert longest_run([9, 1, 4, 7, 3, 2, 8, 5, 6, 0]) == 10' },
        { name: 'reverse order', code: 'assert longest_run(list(range(50, 0, -1))) == 50' },
      ],
      hints: [
        'Bugs first: what should an empty list return? And what happens to the run when the same value appears twice in a row?',
        'For O(n): put the values in a set so "is x + 1 present?" is O(1). Only start counting at the beginning of a run - x is a start if x - 1 is NOT in the set.',
        'From each start, walk x + 1, x + 2, ... while present. Each value is walked at most once across all starts, so the total work is O(n).',
      ] },
  },
};

export default lesson;
