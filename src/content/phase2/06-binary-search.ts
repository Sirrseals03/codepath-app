import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-binary-search',
  title: 'Binary search',
  minutes: 18,
  summary:
    'An invariant-based template that avoids off-by-one bugs, the bisect module, first/last occurrence, rotated arrays, and binary search on the answer.',
  blocks: [
    { kind: 'text', md: md`
      ## Halve the search space

      To find a word in a paper dictionary you don't read every page: you open the middle, see whether your word comes before or after, and throw half away. That's binary search: **O(log n)**, about 30 steps for a billion items.

      What it really needs isn't "a sorted list" but a **monotonic yes/no question**: false, false, ..., false, true, true, ..., true. Sorted data gives you one ("is \`nums[i] >= target\`?"), and you'll meet others.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def guesses(n, secret):
            lo, hi, count = 1, n, 0
            while lo <= hi:
                mid = (lo + hi) // 2
                count += 1
                if mid == secret:
                    return count
                if mid < secret:
                    lo = mid + 1
                else:
                    hi = mid - 1

        print(guesses(100, 50), guesses(100, 1),
              guesses(1000, 1000))
      `,
      options: ['1 6 10', '1 50 1000', '1 7 10', '2 6 11'],
      answer: 0,
      explain: "50 is the very first middle. Finding 1 halves 1..100 down through 50, 25, 12, 6, 3, 1: 6 guesses. Even 1000 in 1..1000 takes only 10, because 2^10 = 1024. Ten times more numbers costs about 3 more guesses: that's O(log n)." },

    { kind: 'text', md: md`
      ## The template: an invariant, not a guess

      Off-by-one bugs make binary search famous. The cure is to state what your pointers **mean**, and keep it true.

      The most useful form finds the **first index where a condition is true** (the "lower bound"), with a half-open range \`[lo, hi)\`:

      - Invariant: everything before \`lo\` is too small (< target); everything from \`hi\` on is big enough (>= target).
      - If \`nums[mid] >= target\`, mid might be the answer, so keep it: \`hi = mid\`. Otherwise mid is too small: \`lo = mid + 1\`.
      - When \`lo == hi\`, the unknown region is empty: \`lo\` is the boundary.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def lower_bound(nums, target):
            lo, hi = 0, len(nums)
            while lo < hi:
                mid = (lo + hi) // 2
                if nums[mid] >= target:
                    hi = mid       # mid might be the answer
                else:
                    lo = mid + 1   # mid is too small
            return lo

        nums = [1, 3, 3, 5, 8]
        print([lower_bound(nums, t) for t in (3, 4, 0, 9)])
      `,
      options: ['[1, 3, 0, 5]', '[2, 3, 0, 5]', '[1, 2, 0, 4]', '[1, 3, -1, -1]'],
      answer: 0,
      explain: "It returns where the target is, or where it *would be inserted*: the first 3 is at 1, 4 belongs at 3, 0 at the front, and 9 past the end at 5. That's 35. Search Insert Position exactly. Starting with `hi = len(nums)` (not len - 1) is what allows the answer 'after everything'." },

    { kind: 'text', md: md`
      ## Off-by-one traps

      Each update must match the loop condition and what \`hi\` means:

      - Half-open \`[lo, hi)\`: \`hi\` starts at \`len(nums)\`, loop \`while lo < hi\`, shrink with \`hi = mid\`.
      - Closed \`[lo, hi]\`: \`hi\` starts at \`len(nums) - 1\`, loop \`while lo <= hi\`, shrink with \`hi = mid - 1\`. Good for "find this exact value".
      - Every branch must **shrink** the range. \`(lo + hi) // 2\` rounds down, so \`lo = mid\` can get stuck when \`hi == lo + 1\`.

      (Python ints never overflow; in Java write \`lo + (hi - lo) / 2\`.)
    ` },
    { kind: 'mcq', q: 'Which single change can make `lower_bound` loop forever?',
      options: [
        'Changing `lo = mid + 1` to `lo = mid`',
        'Changing `hi = mid` to `hi = mid - 1`',
        'Starting with `hi = len(nums) - 1`',
        'Using `>` instead of `>=`',
      ],
      answer: 0,
      explain: "With lo = 3 and hi = 4, mid = 3; if nums[3] is too small, `lo = mid` leaves lo at 3 forever. The other changes cause wrong answers, not hangs: `hi = mid - 1` can skip the answer, `len(nums) - 1` can't return 'past the end', and `>` turns it into an upper bound." },

    { kind: 'text', md: md`
      ## The bisect module

      Python ships binary search in \`bisect\` (written in C):

      - \`bisect_left(a, x)\`: first index with \`a[i] >= x\` - exactly \`lower_bound\`.
      - \`bisect_right(a, x)\`: first index with \`a[i] > x\`, just past any copies of x.
      - \`insort(a, x)\`: inserts keeping \`a\` sorted. The search is O(log n), but the insert shifts items: O(n).

      In interviews, write it by hand unless told otherwise - then mention bisect.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from bisect import bisect_left, bisect_right
        a = [1, 2, 2, 2, 5, 7]
        print(bisect_left(a, 2), bisect_right(a, 2))
        print(bisect_right(a, 2) - bisect_left(a, 2))
        print(bisect_left(a, 6), bisect_left(a, 99))
      `,
      options: ['1 4\n3\n5 6', '1 3\n2\n5 6', '1 4\n3\n4 5', '2 4\n2\n5 -1'],
      answer: 0,
      explain: "The 2s occupy indexes 1-3, so left = 1 and right = 4 (one past the last 2); their difference is the count, 3, in O(log n). 6 would go between 5 and 7 (index 5), and 99 at the very end, len(a) = 6. bisect never returns -1." },

    { kind: 'text', md: md`
      ## First and last occurrence

      34. Find First and Last Position of Element in Sorted Array takes two O(log n) searches:

      - first = \`bisect_left(a, x)\`, valid only if it's inside the list and \`a[first] == x\`
      - last = \`bisect_right(a, x) - 1\`

      By hand, "last" is "the first index with a value **greater** than x, minus 1": the same template with \`>\` instead of \`>=\`.
    ` },
    { kind: 'fill', q: 'Using `bisect_right`, type an expression for the LAST index of `x` in sorted list `a` (assume x is present):',
      accept: ['bisect_right(a, x) - 1', 'bisect_right(a,x)-1', 'bisect_right(a, x)-1', 'bisect.bisect_right(a, x) - 1', 'bisect.bisect_right(a,x)-1'],
      explain: "bisect_right lands just past the last copy of x, so step back one. If x might be absent, check that `a[i] == x` (and that i >= 0) before trusting it." },

    { kind: 'text', md: md`
      ## Rotated sorted arrays

      A sorted list rotated at an unknown point, like \`[4, 5, 6, 7, 0, 1, 2]\`, isn't sorted any more - but it's two sorted runs. 153. Find Minimum in Rotated Sorted Array compares \`nums[mid]\` with \`nums[hi]\`:

      - \`nums[mid] > nums[hi]\`: the drop (and the minimum) is to the **right** of mid: \`lo = mid + 1\`.
      - otherwise mid..hi is sorted, so the minimum is mid or to its left: \`hi = mid\`.

      33. Search in Rotated Sorted Array uses the same insight: one half of any range is always sorted, so check whether the target lies inside that half.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def find_min(nums):
            lo, hi = 0, len(nums) - 1
            while lo < hi:
                mid = (lo + hi) // 2
                if nums[mid] > nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid
                print(lo, hi)
            return nums[lo]

        print(find_min([30, 40, 50, 60, 10, 20]))
      `,
      options: ['3 5\n3 4\n4 4\n10', '3 5\n4 5\n4 4\n10', '3 5\n3 4\n10', '2 5\n3 4\n4 4\n10'],
      answer: 0,
      explain: "mid=2: 50 > 20, so the drop is right of mid (lo=3). mid=4: 10 <= 20, so 10..20 is sorted and the min is at 4 or left (hi=4). mid=3: 60 > 10 (lo=4). lo == hi == 4: the minimum, 10. Three steps for six items." },

    { kind: 'text', md: md`
      ## Binary search on the answer

      Sometimes you don't search a list at all - you search a **range of possible answers**. If you can check "is x good enough?" and the answer flips only once as x grows (no, no, ..., yes, yes), binary search finds the boundary in O(log range) checks.

      69. Sqrt(x): find the largest r with \`r * r <= n\`. Once r is too big, every larger r is too. The same shape solves "smallest ship capacity", "slowest eating speed" or "fewest servers" that still meets a deadline.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def int_sqrt(n):
            lo, hi = 0, n
            while lo < hi:
                mid = (lo + hi + 1) // 2  # round UP
                if mid * mid <= n:
                    lo = mid       # mid works; maybe bigger does
                else:
                    hi = mid - 1   # mid is too big
            return lo

        print(int_sqrt(0), int_sqrt(1), int_sqrt(15),
              int_sqrt(16), int_sqrt(1_000_000))
      `,
      options: ['0 1 3 4 1000', '0 1 4 4 1000', '0 0 3 4 1000', '0 1 3 4 999'],
      answer: 0,
      explain: "This finds the LAST r where `r * r <= n`: 3 * 3 = 9 <= 15 but 4 * 4 = 16 > 15, so 3. 16 is a perfect square, so 4. A million takes about 20 checks instead of a thousand." },
    { kind: 'mcq', q: 'Why does `int_sqrt` use `(lo + hi + 1) // 2` instead of `(lo + hi) // 2`?',
      options: [
        'With `lo = mid`, rounding down could pick mid == lo when hi == lo + 1, and the range would never shrink',
        'To make the square root more accurate',
        'Because square roots always round up',
        'It makes no difference; both work',
      ],
      answer: 0,
      explain: "With lo = 3, hi = 4 and rounding down, mid = 3; if 3 works, `lo = mid` changes nothing: infinite loop. Rounding up picks 4, which either works (lo = 4) or doesn't (hi = 3); both shrink. Rule: if a branch sets `lo = mid`, round mid up." },

    { kind: 'exercise', id: 'p2-binary-search-ex', lang: 'python',
      prompt: md`
        **First and last position** (practise it as 34. Find First and Last Position of Element in Sorted Array).

        An event log is sorted by timestamp, and many events can share a timestamp. Write \`search_range(nums, target)\` returning \`[first, last]\`: the first and last index where \`target\` appears in the sorted list, or \`[-1, -1]\` if it doesn't.

        - O(log n): two binary searches. Write them yourself (no \`bisect\`) - that's what an interviewer wants to see.
      `,
      starter: md`
        def search_range(nums, target):
            # binary search 1: first index with nums[i] >= target
            # binary search 2: first index with nums[i] > target
            return [-1, -1]
      `,
      solution: md`
        def search_range(nums, target):
            def first_index(pred):
                lo, hi = 0, len(nums)
                while lo < hi:
                    mid = (lo + hi) // 2
                    if pred(nums[mid]):
                        hi = mid
                    else:
                        lo = mid + 1
                return lo

            start = first_index(lambda v: v >= target)
            if start == len(nums) or nums[start] != target:
                return [-1, -1]
            end = first_index(lambda v: v > target) - 1
            return [start, end]
      `,
      tests: [
        { name: 'run of copies in the middle', code: 'assert search_range([1, 2, 4, 4, 4, 6], 4) == [2, 4], f"got {search_range([1, 2, 4, 4, 4, 6], 4)}"' },
        { name: 'missing value between others', code: 'assert search_range([1, 2, 4, 4, 6], 3) == [-1, -1], f"got {search_range([1, 2, 4, 4, 6], 3)}"' },
        { name: 'empty list', code: 'assert search_range([], 1) == [-1, -1]' },
        { name: 'single element', code: md`
          assert search_range([9], 9) == [0, 0]
          assert search_range([9], 1) == [-1, -1]
        ` },
        { name: 'every element matches', code: 'assert search_range([2, 2, 2, 2], 2) == [0, 3], f"got {search_range([2, 2, 2, 2], 2)}"' },
        { name: 'target outside the range', code: md`
          assert search_range([3, 4, 5], 1) == [-1, -1]
          assert search_range([3, 4, 5], 9) == [-1, -1], f"got {search_range([3, 4, 5], 9)}"
        ` },
        { name: 'matches at both ends', code: md`
          assert search_range([1, 1, 2, 3, 3], 1) == [0, 1]
          assert search_range([1, 1, 2, 3, 3], 3) == [3, 4], f"got {search_range([1, 1, 2, 3, 3], 3)}"
        ` },
        { name: 'negatives', code: 'assert search_range([-5, -5, -2, 0], -5) == [0, 1]' },
        { name: 'single occurrence', code: 'assert search_range(list(range(0, 100, 2)), 42) == [21, 21]' },
      ],
      hints: [
        'Two searches with the same template: the first index where nums[i] >= target, and the first index where nums[i] > target.',
        'Template: lo, hi = 0, len(nums); while lo < hi: mid = (lo + hi) // 2; if condition(nums[mid]): hi = mid; else: lo = mid + 1. Return lo.',
        'If the first search returns len(nums) or lands on a different value, the target is absent. Otherwise last = (second result) - 1.',
      ] },
  ],
  cards: [
    { front: 'What does binary search actually need?', back: 'A monotonic yes/no question over the search space (false...false, true...true). Sorted data is the common case. O(log n).' },
    { front: 'The lower-bound template?', back: '`lo, hi = 0, len(a)`; `while lo < hi`: `mid = (lo + hi) // 2`; if `a[mid] >= x`: `hi = mid` else `lo = mid + 1`. Return lo.' },
    { front: '`bisect_left` vs `bisect_right`?', back: 'left: first index with a[i] >= x. right: first index with a[i] > x. Count of x = right - left.' },
    { front: 'First and last index of x in a sorted list?', back: 'first = bisect_left(a, x) (check it is in range and a[first] == x); last = bisect_right(a, x) - 1.' },
    { front: 'Rotated sorted array: key fact?', back: 'Any range has at least one sorted half. For the minimum: if a[mid] > a[hi], lo = mid + 1, else hi = mid.' },
    { front: 'Binary search on the answer?', back: 'Search a range of candidate answers with a monotonic check "is x good enough?". If a branch sets lo = mid, use mid = (lo + hi + 1) // 2.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def search(nums, t):
              lo, hi = 0, len(nums) - 1
              while lo < hi:
                  mid = (lo + hi) // 2
                  if nums[mid] == t:
                      return mid
                  if nums[mid] < t:
                      lo = mid + 1
                  else:
                      hi = mid - 1
              return -1

          print(search([1, 3, 5], 5), search([1, 3, 5], 3),
                search([7], 7))
        `,
        options: ['-1 1 -1', '2 1 0', '-1 1 0', '2 1 -1'],
        answer: 0,
        explain: "This mixes a closed range (`hi = len - 1`, `hi = mid - 1`) with the half-open condition `lo < hi`. When lo == hi there's still one unchecked candidate, but the loop stops - so the last remaining element is never examined. Closed range needs `while lo <= hi`." },
      { kind: 'predict', lang: 'python',
        code: md`
          from bisect import bisect_left
          a = [9, 7, 5, 3]
          print(bisect_left(a, 5))
        `,
        options: ['0', '2', '1', 'ValueError'],
        answer: 0,
        explain: "bisect assumes **ascending** order and never checks. On descending data the comparisons point the wrong way and you get garbage (0), with no error. Sort ascending, or search with `key=` (Python 3.10+) on negated values." },
      { kind: 'predict', lang: 'python',
        code: md`
          from bisect import bisect_left, bisect_right
          a = [1, 2, 2, 4, 5, 5, 9]
          print(bisect_right(a, 5) - bisect_left(a, 2),
                bisect_right(a, 8) - bisect_left(a, 6))
        `,
        options: ['5 0', '4 0', '5 1', '6 0'],
        answer: 0,
        explain: "Values in [2, 5] occupy indexes 1 through 5: bisect_right(a, 5) = 6 minus bisect_left(a, 2) = 1 gives 5. No values lie in [6, 8], so both searches land on index 6: 0. Counting values in a range is two O(log n) searches." },
      { kind: 'mcq', q: 'What must be true to "binary search on the answer"?',
        options: [
          'The check "is x good enough?" flips only once as x grows (no...no, yes...yes)',
          'The input list must be sorted',
          'The answer must be a power of two',
          'The check must run in O(1)',
        ],
        answer: 0,
        explain: "Monotonicity is the whole requirement: it lets you discard half of the candidates after each check. The input itself needn't be sorted (Sqrt(x) has no list), and the check can cost O(n), giving O(n log range) overall." },
      { kind: 'predict', lang: 'python',
        code: md`
          def find_peak(nums):
              lo, hi = 0, len(nums) - 1
              while lo < hi:
                  mid = (lo + hi) // 2
                  if nums[mid] < nums[mid + 1]:
                      lo = mid + 1
                  else:
                      hi = mid
              return lo

          print(find_peak([1, 2, 3, 1]), find_peak([5, 4, 3]),
                find_peak([1, 3, 2, 4, 1]))
        `,
        options: ['2 0 3', '2 0 1', '3 0 3', '2 2 3'],
        answer: 0,
        explain: "162. Find Peak Element: if the slope at mid goes up, a peak must exist to the right (lo = mid + 1); otherwise mid or something to its left is a peak (hi = mid). In [1, 3, 2, 4, 1] both 1 and 3 are peaks; this search finds 3. No sorting needed - just a local monotonic rule." },
      { kind: 'mcq', q: 'You must answer m membership queries against an unsorted list of n numbers. Sort once, then binary search each query. Total time?',
        options: ['O(n log n + m log n)', 'O(m * n)', 'O(log n)', 'O(n + m)'],
        answer: 0,
        explain: "Sorting costs O(n log n) once; each query is O(log n). For many queries that beats m linear scans (O(m * n)). A set would give O(n + m) on average - but sorting also supports range and nearest-value queries, which a set can't." },
      { kind: 'mcq', q: '74. Search a 2D Matrix: rows are sorted and each row starts after the previous one ends. You binary search over indexes 0..rows*cols-1. Index `mid` is which cell?',
        options: ['(mid // cols, mid % cols)', '(mid % cols, mid // cols)', '(mid // rows, mid % rows)', '(mid // cols, mid // rows)'],
        answer: 0,
        explain: "Reading row by row, each row holds `cols` items: the row is how many full rows fit before mid (mid // cols), and the column is what's left over (mid % cols). Treating the matrix as one virtual sorted list keeps a single O(log(rows * cols)) search." },
      { kind: 'fill', q: 'In the "last index where the check is true" template the update is `lo = mid`. Type the mid formula that avoids an infinite loop:',
        accept: ['(lo + hi + 1) // 2', '(lo+hi+1)//2', '(lo + hi + 1)//2', 'lo + (hi - lo + 1) // 2', 'lo+(hi-lo+1)//2', '(hi + lo + 1) // 2'],
        explain: "Rounding up guarantees mid > lo whenever lo < hi, so `lo = mid` always makes progress, and `hi = mid - 1` does too." },
    ],
    exercise: { kind: 'exercise', id: 'p2-binary-search-test', lang: 'python',
      prompt: md`
        **Search a rotated sorted list** (practise it as 33. Search in Rotated Sorted Array).

        A sorted list of **distinct** ints was rotated at an unknown point, e.g. \`[40, 50, 60, 70, 10, 20, 30]\`. Write \`search_rotated(nums, target)\` returning the index of \`target\`, or \`-1\`.

        - O(log n). The starter is a plain binary search: correct on sorted input, wrong once rotated.
      `,
      starter: md`
        def search_rotated(nums, target):
            lo, hi = 0, len(nums) - 1
            while lo <= hi:
                mid = (lo + hi) // 2
                if nums[mid] == target:
                    return mid
                if nums[mid] < target:
                    lo = mid + 1
                else:
                    hi = mid - 1
            return -1
      `,
      solution: md`
        def search_rotated(nums, target):
            lo, hi = 0, len(nums) - 1
            while lo <= hi:
                mid = (lo + hi) // 2
                if nums[mid] == target:
                    return mid
                if nums[lo] <= nums[mid]:  # left half sorted
                    if nums[lo] <= target < nums[mid]:
                        hi = mid - 1
                    else:
                        lo = mid + 1
                else:  # right half sorted
                    if nums[mid] < target <= nums[hi]:
                        lo = mid + 1
                    else:
                        hi = mid - 1
            return -1
      `,
      tests: [
        { name: 'example targets', code: md`
          data = [40, 50, 60, 70, 10, 20, 30]
          assert search_rotated(data, 20) == 5, f"got {search_rotated(data, 20)}"
          assert search_rotated(data, 50) == 1, f"got {search_rotated(data, 50)}"
          assert search_rotated(data, 35) == -1
        ` },
        { name: 'not rotated at all', code: 'assert search_rotated([1, 2, 3, 4, 5], 4) == 3' },
        { name: 'empty list', code: 'assert search_rotated([], 3) == -1' },
        { name: 'single element', code: md`
          assert search_rotated([7], 7) == 0
          assert search_rotated([7], 3) == -1
        ` },
        { name: 'two elements, rotated', code: md`
          assert search_rotated([3, 1], 1) == 1, f"got {search_rotated([3, 1], 1)}"
          assert search_rotated([3, 1], 3) == 0
        ` },
        { name: 'rotated by one', code: md`
          assert search_rotated([5, 1, 2, 3, 4], 5) == 0
          assert search_rotated([5, 1, 2, 3, 4], 4) == 4, f"got {search_rotated([5, 1, 2, 3, 4], 4)}"
        ` },
        { name: 'negatives', code: 'assert search_rotated([0, 3, -9, -4, -1], -4) == 3, f"got {search_rotated([0, 3, -9, -4, -1], -4)}"' },
        { name: 'every rotation, every value', code: md`
          base = list(range(10, 20))
          for r in range(len(base)):
              rot = base[r:] + base[:r]
              for i, x in enumerate(rot):
                  got = search_rotated(rot, x)
                  assert got == i, f"{rot}, target {x}: got {got}"
              assert search_rotated(rot, 99) == -1
              assert search_rotated(rot, 5) == -1
        ` },
      ],
      hints: [
        'At any mid, at least one of nums[lo..mid] and nums[mid..hi] is sorted. Compare nums[lo] with nums[mid] to tell which.',
        'If the left half is sorted and nums[lo] <= target < nums[mid], the target can only be on the left (hi = mid - 1); otherwise go right.',
        'Mirror it when the right half is sorted: if nums[mid] < target <= nums[hi], go right, else go left. Use the closed template: while lo <= hi.',
      ] },
  },
};

export default lesson;
