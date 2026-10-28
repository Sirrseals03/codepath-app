import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p7-patterns',
  title: 'Pattern recognition',
  minutes: 16,
  summary:
    'Read the clues in a prompt and its constraints, map them to the right pattern, and use a checklist when nothing jumps out.',
  blocks: [
    { kind: 'text', md: md`
      ## Recognise, don't reinvent
      Strong candidates rarely solve a problem from scratch - they **recognise** it. Most interview
      problems are a twist on about 15 patterns you already met in the DSA phase. This lesson is the
      bridge from the *words in the prompt* to the right tool, fast.

      Clues come from two places: the **constraints** (how big is n?) and the **wording**
      (sorted? contiguous? all? fewest?).
    ` },
    { kind: 'text', md: md`
      ## Constraints set the target
      Assume roughly 10^7-10^8 simple steps per second:

      | n up to | Target | Typical tools |
      |---|---|---|
      | ~20 | O(2^n), O(n!) | backtracking |
      | ~1,000 | O(n²) | nested loops, 2D DP |
      | ~10^5+ | O(n log n), O(n) | sort, hashing, window, heap |
      | 10^9+ | O(log n) | binary search, math |
    ` },
    { kind: 'mcq', q: 'n <= 15. "Return every way to split the list into two groups with equal sums." Which pattern?',
      options: [
        'Sliding window',
        'Backtracking - tiny n and "every way" means exploring all choices',
        'Binary search',
        'Monotonic stack',
      ],
      answer: 1,
      explain:
        '"Every way" asks you to enumerate, and n <= 15 tells you 2^15 = 32,768 branches is affordable. A sliding window only works on contiguous ranges, and there is nothing sorted to binary search.' },
    { kind: 'text', md: md`
      ## Clue -> pattern
      | Clue | Reach for |
      |---|---|
      | Sorted input, pair with a target | Two pointers |
      | Sorted / "smallest x such that" | Binary search |
      | Contiguous, longest/shortest | Sliding window |
      | Subarray sum, negatives allowed | Prefix sums + dict |
      | Seen before, counts, O(n) unsorted | Hash map / set |
      | k largest, top k, merge k lists | Heap |
      | Next greater / smaller | Monotonic stack |
      | All combinations / subsets | Backtracking |
      | Fewest steps, unweighted | BFS |
      | Islands, dependencies | DFS, topological sort |
      | Count ways, min cost, repeats | Dynamic programming |
      | Meetings, ranges | Sort by start, sweep |
    ` },
    { kind: 'mcq', q: '"For each day\'s temperature, how many days until a warmer one?" Which pattern?',
      options: ['Heap', 'Monotonic stack', 'BFS', 'Prefix sums'],
      answer: 1,
      explain:
        '"Next warmer" is a next-greater-element problem. Keep a stack of days still waiting for a warmer day; each new day pops every cooler day it resolves. Every index is pushed and popped once, so O(n).' },
    { kind: 'text', md: md`
      ## Sorted input: order for free
      Sorted data lets two pointers walk inward from both ends, and lets binary search throw away
      half the range each step. Python's \`bisect\` module is binary search in the standard library.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from bisect import bisect_left, bisect_right

        scores = [10, 20, 20, 20, 35, 50]
        lo = bisect_left(scores, 20)
        hi = bisect_right(scores, 20)
        print(lo, hi, hi - lo)
        print(bisect_left(scores, 30))
      `,
      options: ['1 4 3\n4', '1 3 2\n4', '1 4 3\n5', '0 4 4\n4'],
      answer: 0,
      explain:
        '`bisect_left` gives the first position where 20 could go (before the existing 20s): 1. `bisect_right` gives the position after the last 20: 4. The difference counts copies in O(log n). 30 is not present, so you get its insertion point, between 20 and 35: index 4.' },
    { kind: 'text', md: md`
      ## Contiguous: window or prefix sums?
      "Contiguous subarray" points to both. The deciding question: **does growing the window always
      make it "more"?** With only non-negative numbers, a bigger window has a bigger sum, so a sliding
      window can grow and shrink safely.

      Negatives break that. Use **prefix sums** instead: \`sum(nums[i:j]) == prefix[j] - prefix[i]\`,
      and a dict of earlier prefixes finds matches in one pass.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def count_sum_k(nums, k):
            seen = {0: 1}  # prefix sum -> times seen
            total = count = 0
            for x in nums:
                total += x
                count += seen.get(total - k, 0)
                seen[total] = seen.get(total, 0) + 1
            return count

        print(count_sum_k([1, -1, 1, 1], 2))
      `,
      options: ['1', '2', '3', '0'],
      answer: 1,
      explain:
        'Two subarrays sum to 2: the last two items [1, 1], and the whole list (1 - 1 + 1 + 1). When the running total hits 2, the dict has seen prefix 0 twice (at the start and after the -1), so it counts both at once. A sliding window would miss one, because the -1 breaks "bigger window, bigger sum".' },
    { kind: 'text', md: md`
      ## The other big clues
      - **"k largest / top k / k closest"** -> a heap of size k: O(n log k).
      - **"next greater / previous smaller"** -> monotonic stack, O(n).
      - **"fewest steps / moves"** with equal-cost moves -> BFS, which explores level by level.
      - **"all combinations / permutations / subsets"** -> backtracking: choose, explore, un-choose.
      - **"how many ways / min cost / is it possible"** where brute force solves the same
        sub-problem again and again -> DP: memoize, then maybe tabulate.
    ` },
    { kind: 'mcq', q: '"Find the fewest moves for a knight to reach a target square." Which traversal?',
      options: [
        'DFS - follow one path as deep as possible first',
        'BFS - every move costs the same, so level order finds the fewest moves first',
        'A heap of size k',
        'Two pointers',
      ],
      answer: 1,
      explain:
        'DFS finds *a* path, not necessarily the shortest, unless you explore everything. BFS visits all squares 1 move away, then all 2 moves away, and so on - the first time it reaches the target is the minimum.' },
    { kind: 'predict', lang: 'python',
      code: md`
        def next_greater(nums):
            result = [-1] * len(nums)
            stack = []  # indices still waiting
            for i, x in enumerate(nums):
                while stack and nums[stack[-1]] < x:
                    result[stack.pop()] = x
                stack.append(i)
            return result

        print(next_greater([2, 1, 3, 2, 4]))
      `,
      options: ['[3, 3, 4, 4, -1]', '[3, 3, 4, 4, 4]', '[1, 3, 2, 4, -1]', '[3, 2, 4, 4, -1]'],
      answer: 0,
      explain:
        'The 3 resolves both waiting indices (values 1 and 2), and the 4 resolves the next 2 and the 3. The last 4 never finds anything bigger, so it keeps -1. The stack holds values in decreasing order - that is what "monotonic" means.' },
    { kind: 'text', md: md`
      ## A checklist when nothing jumps out
      1. **Constraints** -> target Big-O.
      2. **Input shape**: array, string, intervals, tree, graph, grid? Sorted?
      3. **Output**: one value, a count, min/max, *all* solutions, the k-th?
      4. **Keywords**: contiguous, top k, next greater, all, fewest, ways.
      5. **Brute force**, then ask *what work repeats?* Repeated lookups -> hash map. Repeated
         range sums -> prefix sums. Repeated sub-problems -> memo/DP. Re-scanning for a max -> heap
         or monotonic stack.

      > Say the checklist out loud: "n is 10^5, so n log n or better; unsorted; they want a count..."
      > That *is* the problem-solving signal interviewers score.
    ` },
    { kind: 'text', md: md`
      ## Worked example: product of the others
      *"Return a list where item i is the product of every number except nums[i]. O(n), no division."*
      (LeetCode 238. Product of Array Except Self.)

      Clues: "no division" + O(n) + each answer combines **everything left** of i with **everything
      right** of i. Repeated work in the brute force: re-multiplying the same prefixes. Pattern:
      a **prefix pass** and a **suffix pass**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def product_except_self(nums):
            out = [1] * len(nums)
            left = 1
            for i in range(len(nums)):
                out[i] = left       # product before i
                left *= nums[i]
            right = 1
            for i in range(len(nums) - 1, -1, -1):
                out[i] *= right     # times product after i
                right *= nums[i]
            return out

        print(product_except_self([2, 3, 4]))
      `,
      options: ['[12, 8, 6]', '[24, 24, 24]', '[1, 2, 6]', '[6, 8, 12]'],
      answer: 0,
      explain:
        'After the left pass, `out` is [1, 2, 6] (products before each index). The right pass multiplies by the products after: [1*12, 2*4, 6*1] = [12, 8, 6]. No division, so a 0 in the input needs no special case.' },
    { kind: 'fill', q: 'Clue: "shortest path in an unweighted grid". Which traversal? (three-letter abbreviation)',
      accept: ['BFS', 'bfs', 'breadth-first search', 'Breadth-first search', 'Breadth-First Search', 'breadth first search', 'Breadth first search'],
      explain:
        'BFS explores in rings of equal distance, so the first time it reaches a cell is via a shortest path. With weighted edges you would need Dijkstra (a heap) instead.' },
    { kind: 'exercise', id: 'p7-patterns-ex', lang: 'python',
      prompt: md`
        Apply the checklist. Write \`longest_run(nums)\`: return the length of the longest set of
        **consecutive integers** that all appear in \`nums\`. Order doesn't matter, and duplicates
        count once. It must run in O(n) on average - **no sorting**.
        (LeetCode 128. Longest Consecutive Sequence.)

        - \`longest_run([100, 4, 200, 1, 3, 2])\` -> \`4\` (1, 2, 3, 4)
        - \`longest_run([])\` -> \`0\`

        Start with a comment: which clues, which pattern?
      `,
      starter: md`
        def longest_run(nums):
            # Clues:
            # Pattern:
            pass
      `,
      solution: md`
        def longest_run(nums):
            # Clues: unsorted, O(n), "is x + 1 present?"
            # Pattern: hash set; only count from run starts.
            values = set(nums)
            best = 0
            for x in values:
                if x - 1 in values:
                    continue  # not the first value of a run
                length = 1
                while x + length in values:
                    length += 1
                best = max(best, length)
            return best
      `,
      tests: [
        { name: 'example: 1, 2, 3, 4 gives 4', code: 'assert longest_run([100, 4, 200, 1, 3, 2]) == 4' },
        { name: 'empty list gives 0', code: 'assert longest_run([]) == 0' },
        { name: 'single value gives 1', code: 'assert longest_run([7]) == 1' },
        { name: 'duplicates count once', code: md`
          got = longest_run([1, 2, 2, 3])
          assert got == 3, f"got {got}"
        ` },
        { name: 'negatives and zero', code: 'assert longest_run([-3, -1, -2, 5, 0]) == 4' },
        { name: 'no neighbours at all', code: 'assert longest_run([10, 30, 20]) == 1' },
        { name: 'two runs: picks the longer one', code: 'assert longest_run([50, 4, 51, 5, 52, 6, 53]) == 4' },
        { name: 'long run given in reverse order', code: 'assert longest_run(list(range(1000, 0, -1)) + [5000]) == 1000' },
        { name: 'does not modify the input', code: md`
          data = [3, 1, 2]
          longest_run(data)
          assert data == [3, 1, 2], f"input changed to {data}"
        ` },
      ],
      hints: [
        'Clues: unsorted, O(n), and the core question "is x + 1 present?". Which structure answers membership in O(1) on average?',
        'Put everything in a set. Counting upward from EVERY number repeats work: a run of length L gets recounted L times, which is O(n²) on one long run.',
        'Only start counting from x when `x - 1` is NOT in the set - then x is the first value of its run. Walk x + 1, x + 2, ... while present, and keep the best length.',
      ] },
  ],
  cards: [
    { front: 'Clue: sorted array, find a pair with a target sum', back: 'Two pointers from both ends (or binary search for each item).' },
    { front: 'Clue: contiguous subarray - window or prefix sums?', back: 'All non-negative: sliding window. Negatives allowed: prefix sums + a dict of earlier prefixes.' },
    { front: 'Clue: top k / k largest', back: 'A heap of size k: O(n log k). The heap top is the k-th largest.' },
    { front: 'Clue: next greater / previous smaller', back: 'Monotonic stack: each index pushed and popped once, O(n).' },
    { front: 'Fewest steps vs all combinations vs count ways?', back: 'Fewest steps (unweighted): BFS. All combinations: backtracking. Count ways / min cost with repeated sub-problems: DP.' },
    { front: 'What do n <= 20 and n <= 10^5 suggest?', back: 'n <= 20: exponential is fine (backtracking, subsets). n <= 10^5: O(n log n) or O(n).' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Positive integers and a target: "find the minimal length of a contiguous subarray whose sum is at least target." Best fit?',
        options: [
          'Sliding window - all positive, so growing the window only increases the sum',
          'Prefix sums + dict is required',
          'Backtracking over all subarrays',
          'A heap of size k',
        ],
        answer: 0,
        explain:
          'This is LeetCode 209. Minimum Size Subarray Sum. Positivity makes the window monotonic: extend the right end until the sum is big enough, then shrink from the left while it still is. O(n). Prefix sums also work but need extra care; backtracking is exponential.' },
      { kind: 'mcq', q: 'Integers CAN be negative: "count subarrays whose sum is exactly k". Best fit?',
        options: [
          'Sliding window',
          'Prefix sums + a dict counting earlier prefix sums',
          'Binary search on the answer',
          'BFS',
        ],
        answer: 1,
        explain:
          'With negatives, shrinking the window can increase the sum, so the window logic breaks. Prefix sums turn "sum(i..j) == k" into "seen a prefix equal to total - k", answered by a dict in O(1).' },
      { kind: 'mcq', q: '"A sorted array was rotated at an unknown pivot. Find a target in O(log n)." Which pattern?',
        options: [
          'Linear scan',
          'Modified binary search - one half is always sorted, so you can tell which half to keep',
          'Hash set',
          'Monotonic stack',
        ],
        answer: 1,
        explain:
          'O(log n) plus "sorted" is a loud binary-search clue (LeetCode 33. Search in Rotated Sorted Array). At each step one half is properly sorted; check whether the target lies in it to decide which half to throw away.' },
      { kind: 'mcq', q: '"Given course prerequisite pairs, can you finish every course?" Which pattern?',
        options: [
          'Two pointers',
          'Graph cycle detection / topological sort',
          'Sliding window',
          'Heap of size k',
        ],
        answer: 1,
        explain:
          'Prerequisites are directed edges; you can finish everything exactly when there is no cycle (LeetCode 207. Course Schedule). Use Kahn\'s algorithm (BFS on in-degrees) or DFS with visiting/visited states.' },
      { kind: 'mcq', q: '"How many distinct ways can you climb n stairs taking 1 or 2 steps at a time?" Which pattern?',
        options: [
          'Dynamic programming - ways(n) = ways(n - 1) + ways(n - 2)',
          'Backtracking that lists every path, then counts them',
          'Binary search',
          'Monotonic stack',
        ],
        answer: 0,
        explain:
          '"How many ways" plus sub-problems that repeat (ways(3) is needed by ways(4) and ways(5)) means DP (LeetCode 70. Climbing Stairs). Listing every path is exponential when you only need the count.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def longest_unique(s):
              last = {}
              start = best = 0
              for i, ch in enumerate(s):
                  if ch in last and last[ch] >= start:
                      start = last[ch] + 1
                  last[ch] = i
                  best = max(best, i - start + 1)
              return best

          print(longest_unique("abba"))
          print(longest_unique("pwwkew"))
        `,
        options: ['2\n3', '3\n3', '2\n4', '4\n3'],
        answer: 0,
        explain:
          'In "abba", the second b moves start to 2. The final a was last seen at 0, which is before start, so the guard `last[ch] >= start` stops the window from jumping backwards - without it, start would become 1 and you would wrongly count "bba" as 3. "pwwkew" peaks at "wke" = 3.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import heapq

          heap = []
          for x in [5, 1, 9, 3, 7, 9]:
              heapq.heappush(heap, x)
              if len(heap) > 3:
                  heapq.heappop(heap)
          print(sorted(heap, reverse=True))
          print(heap[0])
        `,
        options: ['[9, 9, 7]\n7', '[9, 7, 5]\n5', '[1, 3, 5]\n1', '[9, 9, 7]\n9'],
        answer: 0,
        explain:
          'A min-heap capped at size k keeps the k LARGEST items: each pop throws away the smallest. Duplicates are kept (9 twice). The top, `heap[0]`, is the k-th largest - 7 here. Cost: O(n log k).' },
      { kind: 'mcq', q: 'Your brute force recomputes `sum(nums[i:j])` for every pair (i, j). What removes the repeated work?',
        options: [
          'Sorting nums first',
          'Prefix sums: build them once, then each range sum is one subtraction',
          'A monotonic stack',
          'Recursion',
        ],
        answer: 1,
        explain:
          'Repeated range sums are the prefix-sum trigger: O(n) to build, O(1) per query. Sorting would destroy the order that defines a subarray.' },
    ],
    exercise: { kind: 'exercise', id: 'p7-patterns-test', lang: 'python',
      prompt: md`
        Contiguous + "smallest" + "contains all" -> variable sliding window with counts.

        Write \`min_window(s, t)\`: return the shortest substring of \`s\` containing every character
        of \`t\` **including duplicates** (\`t = "aab"\` needs two a's). Case-sensitive. Return \`""\` if
        there is none or \`t\` is empty. If several are equally short, return the **leftmost**.
        Aim for O(len(s) + len(t)). (LeetCode 76. Minimum Window Substring.)
      `,
      starter: md`
        def min_window(s, t):
            return ""
      `,
      solution: md`
        from collections import Counter

        def min_window(s, t):
            if not t:
                return ""
            need = Counter(t)
            missing = len(t)
            best_start, best_len = 0, len(s) + 1
            left = 0
            for right, ch in enumerate(s):
                if need[ch] > 0:
                    missing -= 1
                need[ch] -= 1
                while missing == 0:  # window is valid
                    if right - left + 1 < best_len:
                        best_start = left
                        best_len = right - left + 1
                    need[s[left]] += 1
                    if need[s[left]] > 0:
                        missing += 1
                    left += 1
            if best_len > len(s):
                return ""
            return s[best_start:best_start + best_len]
      `,
      tests: [
        { name: 'classic example', code: 'assert min_window("ADOBECODEBANC", "ABC") == "BANC"' },
        { name: 'duplicates in t must all be covered', code: md`
          assert min_window("aa", "aa") == "aa"
          assert min_window("a", "aa") == ""
          got = min_window("abaacb", "aab")
          assert got == "aba", f"got {got!r}"
        ` },
        { name: 'no window exists', code: 'assert min_window("xyz", "a") == ""' },
        { name: 'whole string is the answer', code: 'assert min_window("abc", "cba") == "abc"' },
        { name: 'ties return the leftmost window', code: md`
          got = min_window("baxab", "ab")
          assert got == "ba", f"got {got!r}"
        ` },
        { name: 'case-sensitive', code: 'assert min_window("aA", "A") == "A"' },
        { name: 'empty s or empty t', code: md`
          assert min_window("", "a") == ""
          assert min_window("abc", "") == ""
        ` },
        { name: 'longer text', code: md`
          got = min_window("this is a test string", "tist")
          assert got == "t stri", f"got {got!r}"
        ` },
      ],
      hints: [
        'Track what the window still needs: `need = Counter(t)` and `missing = len(t)`. Grow the window one character at a time with `right`.',
        'When adding `s[right]`: if `need[ch] > 0` it was useful, so `missing -= 1`; always `need[ch] -= 1` (extra copies go negative). When `missing == 0` the window covers t.',
        'While the window is valid: record it if strictly shorter than the best (that keeps the leftmost), then give `s[left]` back with `need[...] += 1`, increment `missing` if it became needed (> 0), and move `left` forward.',
      ] },
  },
};

export default lesson;
