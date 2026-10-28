import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-sliding-window',
  title: 'Sliding window',
  minutes: 17,
  summary:
    'Fixed-size windows, variable windows that grow and shrink, the window invariant, longest substring without repeats, and shortest subarray reaching a target.',
  blocks: [
    { kind: 'text', md: md`
      ## A window over the data

      A **window** is a contiguous stretch \`nums[left:right + 1]\` of a list (or a substring). Many problems ask for the best window: the biggest total over 7 days, the longest substring with some property, the shortest stretch reaching a target.

      Brute force tries every window: O(n^2) windows, sometimes with O(n) work each. A **sliding window** reuses the previous window's answer: when the window moves, add what enters and remove what leaves.
    ` },
    { kind: 'text', md: md`
      ## Fixed size: slide one step at a time

      For a window of exactly k items, compute the first window's sum once. Then, for each new \`right\`, add \`nums[right]\` and subtract \`nums[right - k]\` - the item that just fell out of the back.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [2, 1, 5, 1, 3, 2]
        k = 3
        window = sum(nums[:k])
        sums = [window]
        for right in range(k, len(nums)):
            window += nums[right] - nums[right - k]
            sums.append(window)
        print(sums, max(sums))
      `,
      options: ['[8, 7, 9, 6] 9', '[8, 7, 9] 9', '[8, 7, 9, 6, 2] 9', '[8, 6, 9, 6] 9'],
      answer: 0,
      explain: "Windows: [2,1,5]=8, [1,5,1]=7, [5,1,3]=9, [1,3,2]=6. A list of n items has n - k + 1 windows of size k (here 4). Each slide is O(1) work, so the whole scan is O(n)." },
    { kind: 'mcq', q: 'Instead of sliding, you compute `sum(nums[i:i + k])` for every window start i. Time complexity?',
      options: ['O(n)', 'O(n * k)', 'O(k)', 'O(n log k)'],
      answer: 1,
      explain: "There are n - k + 1 windows and each slice-and-sum is O(k): O(n * k). With k around n/2 that's O(n^2). Sliding does O(1) per step, O(n) total, whatever k is." },

    { kind: 'text', md: md`
      ## Variable size and the invariant

      Some problems don't fix the size: "longest substring with no repeated characters", "shortest subarray with sum at least target". The window grows and shrinks:

      - move \`right\` forward one step every iteration (grow);
      - while the window breaks the rule, move \`left\` forward (shrink);
      - the window is valid again: update the answer.

      The rule is the **invariant**: a property you promise is true of the window whenever you update the answer, such as "\`s[left:right + 1]\` has no repeated characters".
    ` },
    { kind: 'code', lang: 'text', code: md`
      left = 0
      for right in range(len(s)):
          add s[right] to the window state
          while the window breaks the invariant:
              remove s[left] from the window state
              left += 1
          update the answer using left..right
    ` },
    { kind: 'fill', q: 'Type the length of the window from index `left` to index `right`, both inclusive:',
      accept: ['right - left + 1', 'right-left+1', '(right - left + 1)', 'right + 1 - left', 'right+1-left'],
      explain: "Inclusive on both ends means one more than the difference: left = right gives a window of 1, not 0. This off-by-one is the most common sliding-window bug." },

    { kind: 'text', md: md`
      ## Longest substring without repeats

      3. Longest Substring Without Repeating Characters. Window state: a **set** of the characters inside the window. Invariant: no character appears twice.

      When \`s[right]\` is already in the set, shrink from the left until the old copy is gone, then add the new one and measure.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def longest_unique(s):
            seen = set()
            left = best = 0
            for right, ch in enumerate(s):
                while ch in seen:
                    seen.remove(s[left])
                    left += 1
                seen.add(ch)
                best = max(best, right - left + 1)
            return best

        print(longest_unique("abcabcbb"), longest_unique("bbbb"),
              longest_unique("pwwkew"), longest_unique(""))
      `,
      options: ['3 1 3 0', '3 1 4 0', '3 4 3 0', '3 1 3 1'],
      answer: 0,
      explain: "\"abc\" is the longest unique run in the first. \"bbbb\" never gets past 1. In \"pwwkew\" the best is \"wke\" (3): \"pwke\" isn't contiguous. The empty string never enters the loop, so best stays 0." },
    { kind: 'mcq', q: '`longest_unique` has a `while` inside a `for`. What is its time complexity for a string of length n?',
      options: [
        'O(n^2): the while loop can run n times for each character',
        'O(n): each character is added to the set once and removed at most once',
        'O(n log n): the window halves each time',
        'O(1) per character, but O(n^2) overall',
      ],
      answer: 1,
      explain: "Count work per *element*, not per loop: `left` only moves forward, so across the whole run the while loop executes at most n times in total. That's at most 2n set operations: O(n). Same argument as two pointers - it's really two pointers with state between them." },

    { kind: 'text', md: md`
      ## Shortest window with sum >= target

      209. Minimum Size Subarray Sum, with **positive** numbers. Now the answer comes from *valid* windows, so flip it: **while** the sum is >= target, record the length, then shrink from the left to try a shorter one.

      Positive numbers make this correct: growing a window never lowers its sum, and shrinking never raises it.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def min_len(target, nums):
            best = float("inf")
            left = total = 0
            for right, x in enumerate(nums):
                total += x
                while total >= target:
                    best = min(best, right - left + 1)
                    total -= nums[left]
                    left += 1
            return 0 if best == float("inf") else best

        print(min_len(8, [3, 1, 2, 5, 1, 4]), min_len(5, [1, 5, 5]),
              min_len(10, [2, 2, 2]))
      `,
      options: ['3 1 0', '4 1 0', '3 2 0', '3 1 inf'],
      answer: 0,
      explain: "[3,1,2,5] first reaches 8 (length 4); shrinking finds [1,2,5] (length 3), and nothing shorter ever reaches 8. A single 5 is enough in the second. In the third the sum never reaches 10, so `inf` becomes the agreed 'not found' value 0." },
    { kind: 'mcq', q: 'Why does `min_len` break if `nums` can contain negative numbers?',
      options: [
        'Shrinking may RAISE the sum (by dropping a negative), so the window size no longer moves the sum in one direction',
        'A running total cannot hold negative values',
        'float("inf") does not compare with negative numbers',
        'It still works; negatives just make it slower',
      ],
      answer: 0,
      explain: "The template relies on monotonicity: grow -> sum up, shrink -> sum down. With negatives, a shorter valid window can hide past an 'invalid' one, and the scan silently misses it. For exact-sum questions with negatives, use prefix sums + a hash map (lesson 2)." },

    { kind: 'text', md: md`
      ## Spotting a window problem

      Clues: **contiguous** subarray or substring, plus **longest / shortest / at most k / exactly k**. Then decide:

      - Fixed or variable size?
      - What's the window state: a running sum, a set, a dict of counts?
      - What's the invariant, and do you update the answer **after** shrinking (longest valid) or **while** shrinking (shortest valid)?

      Saying the invariant out loud in an interview shows you know *why* the code works. Practise 3, 209, then the boss level: 76. Minimum Window Substring.
    ` },

    { kind: 'exercise', id: 'p2-sliding-window-ex', lang: 'python',
      prompt: md`
        **Longest stretch with at most k distinct values.**

        An analytics dashboard stores a user's page visits as a string of page codes, one letter per visit. Write \`longest_k_distinct(s, k)\` returning the length of the longest contiguous stretch containing **at most k distinct** characters.

        - \`("abaccc", 2)\` -> \`4\` (\`"accc"\`)
        - k can be 0, and k can be larger than the number of distinct characters.
        - O(n): a variable window with a dict counting the characters inside it.
      `,
      starter: md`
        def longest_k_distinct(s, k):
            best = 0
            # grow right; shrink left while too many distinct
            return best
      `,
      solution: md`
        def longest_k_distinct(s, k):
            counts = {}
            left = best = 0
            for right, ch in enumerate(s):
                counts[ch] = counts.get(ch, 0) + 1
                while len(counts) > k:
                    out = s[left]
                    counts[out] -= 1
                    if counts[out] == 0:
                        del counts[out]
                    left += 1
                best = max(best, right - left + 1)
            return best
      `,
      tests: [
        { name: 'example', code: 'assert longest_k_distinct("abaccc", 2) == 4, f"got {longest_k_distinct(\'abaccc\', 2)}"' },
        { name: 'long alternating stretch', code: 'assert longest_k_distinct("cbebebe", 2) == 6, f"got {longest_k_distinct(\'cbebebe\', 2)}"' },
        { name: 'empty string', code: 'assert longest_k_distinct("", 2) == 0' },
        { name: 'k = 0 allows nothing', code: 'assert longest_k_distinct("abc", 0) == 0, f"got {longest_k_distinct(\'abc\', 0)}"' },
        { name: 'k larger than distinct count', code: 'assert longest_k_distinct("abc", 5) == 3' },
        { name: 'k = 1 finds the longest run', code: md`
          assert longest_k_distinct("aaaa", 1) == 4
          assert longest_k_distinct("abaccc", 1) == 3
          assert longest_k_distinct("aabbcc", 1) == 2
        ` },
        { name: 'repeating pattern', code: 'assert longest_k_distinct("abcabcabc", 2) == 2, f"got {longest_k_distinct(\'abcabcabc\', 2)}"' },
        { name: 'single character', code: 'assert longest_k_distinct("a", 1) == 1' },
      ],
      hints: [
        'Window state: a dict counting each character inside the window. len(counts) is the number of distinct characters in it.',
        'Each step, add s[right]. While len(counts) > k: decrement counts[s[left]], delete the key when it reaches 0, and move left forward.',
        'After the while loop the window is valid again: best = max(best, right - left + 1).',
      ] },
  ],
  cards: [
    { front: 'When is a sliding window the right tool?', back: 'A contiguous subarray/substring + longest/shortest/at most k, where growing and shrinking change the window state predictably (e.g. positive numbers for sums).' },
    { front: 'Fixed-size window update?', back: '`window += nums[right] - nums[right - k]`: add what enters, remove what leaves. O(n) total.' },
    { front: 'The variable window template?', back: 'For each right: add s[right]; while invalid: remove s[left], left += 1; then update the answer. Each index enters and leaves once: O(n).' },
    { front: 'What is a window invariant?', back: 'The property guaranteed true whenever you update the answer, e.g. "s[left..right] has no repeated characters".' },
    { front: 'Longest valid vs shortest valid: where do you update the answer?', back: 'Longest: after shrinking back to valid. Shortest: inside the shrink loop, while the window is still valid.' },
    { front: 'Why does "sum >= target" sliding fail with negatives?', back: 'Shrinking can raise the sum and growing can lower it, so the window loses its monotonic behaviour. Use prefix sums + a hash map.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          s, k = "beautiful", 3
          vowels = set("aeiou")
          count = sum(ch in vowels for ch in s[:k])
          best = count
          for r in range(k, len(s)):
              count += (s[r] in vowels) - (s[r - k] in vowels)
              best = max(best, count)
          print(count, best)
        `,
        options: ['1 3', '3 3', '1 2', '2 3'],
        answer: 0,
        explain: "True and False act as 1 and 0, so `(entering) - (leaving)` adjusts the count in O(1). \"eau\" has 3 vowels (the best); the loop ends on \"ful\", which has 1. `count` is the *last* window, `best` the maximum." },
      { kind: 'mcq', q: 'Which of these is NOT a sliding-window problem?',
        options: [
          'Longest substring with at most 2 distinct characters',
          'Largest total over any 7 consecutive days',
          'Longest increasing subsequence (items need not be adjacent)',
          'Shortest run of positive numbers with sum >= 100',
        ],
        answer: 2,
        explain: "A *subsequence* can skip items, so it isn't a contiguous window; that one needs dynamic programming (300. Longest Increasing Subsequence). The rest are contiguous with longest/largest/shortest goals." },
      { kind: 'predict', lang: 'python',
        code: md`
          def buggy(s):
              seen = set()
              left = best = 0
              for right, ch in enumerate(s):
                  if ch in seen:
                      seen.remove(s[left])
                      left += 1
                  seen.add(ch)
                  best = max(best, right - left + 1)
              return best

          print(buggy("abba"))
        `,
        options: ['3', '2', '4', '1'],
        answer: 0,
        explain: "With `if`, only ONE character leaves per step. At the second 'b' it removes 'a' (not the old 'b'), so the window \"bb\" is wrongly treated as valid and 'a' looks unseen next. It reports 3 for \"bba\", but the right answer is 2. Shrink with `while` until the invariant holds again." },
      { kind: 'mcq', q: 'In this faster variant, why `max(left, last[ch] + 1)` instead of just `last[ch] + 1`?',
        code: md`
          def longest_unique(s):
              last = {}
              left = best = 0
              for right, ch in enumerate(s):
                  if ch in last:
                      left = max(left, last[ch] + 1)
                  last[ch] = right
                  best = max(best, right - left + 1)
              return best
        `,
        lang: 'python',
        options: [
          'last[ch] can point to a position before left (already outside the window); without max, left could jump backwards',
          'To avoid an IndexError',
          'It is needed only for the empty string',
          'It is not needed; left = last[ch] + 1 is always correct',
        ],
        answer: 0,
        explain: "In \"abba\", at the final 'a' last['a'] = 0, but left is already 2 (because of the 'b's). Jumping back to 1 would put the repeated \"bb\" back in the window. The left edge must never move backwards - that's part of the invariant." },
      { kind: 'predict', lang: 'python',
        code: md`
          def min_len(target, nums):
              best = float("inf")
              left = total = 0
              for right, x in enumerate(nums):
                  total += x
                  while total >= target:
                      best = min(best, right - left + 1)
                      total -= nums[left]
                      left += 1
              return 0 if best == float("inf") else best

          print(min_len(15, [1, 2, 3, 4, 5]), min_len(5, [5]),
                min_len(100, []))
        `,
        options: ['5 1 0', '4 1 0', '5 0 0', '5 1 inf'],
        answer: 0,
        explain: "15 needs the whole list (length 5). A single element equal to the target counts (>=), giving 1. An empty list never updates best, so the 'not found' value 0 comes back. Edge cases like these are what interviewers test first." },
      { kind: 'mcq', q: '`longest_k_distinct(s, k)` with a dict of counts: time and space?',
        options: [
          'O(n) time, O(k) space',
          'O(n * k) time, O(1) space',
          'O(n^2) time, O(n) space',
          'O(n log n) time, O(k) space',
        ],
        answer: 0,
        explain: "Each character enters and leaves the window once: O(n). The dict never holds more than k + 1 keys, since we shrink as soon as it reaches k + 1: O(k) space." },
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import Counter
          s, p = "cbaebabacd", "abc"
          need = Counter(p)
          win = Counter(s[:3])
          hits = [0] if win == need else []
          for r in range(3, len(s)):
              win[s[r]] += 1
              win[s[r - 3]] -= 1
              if win == need:
                  hits.append(r - 2)
          print(hits)
        `,
        options: ['[0, 6]', '[0]', '[0, 6, 7]', '[]'],
        answer: 0,
        explain: "A fixed window of len(p) slides along, keeping letter counts; equal counts mean an anagram starts at r - 2. \"cba\" at 0 and \"bac\" at 6 match. Decrementing leaves keys with count 0 behind, and since Python 3.10 Counter equality treats those as missing." },
      { kind: 'fill', q: 'How many windows of size k fit in a list of length n (k <= n)? Type an expression in n and k:',
        accept: ['n - k + 1', 'n-k+1', 'n + 1 - k', 'n+1-k', '(n - k + 1)'],
        explain: "The window can start at 0, 1, ..., n - k: that's n - k + 1 starts. With n = 6 and k = 3 there are 4 windows." },
    ],
    exercise: { kind: 'exercise', id: 'p2-sliding-window-test', lang: 'python',
      prompt: md`
        **Smallest window containing all required characters** (practise it as 76. Minimum Window Substring).

        Write \`min_window(s, t)\` returning the shortest substring of \`s\` that contains every character of \`t\`, **including repeats** (if \`t\` has two 'a's, the window needs at least two).

        - If several shortest windows exist, return the leftmost one.
        - If there is none, or \`t\` is empty, return \`""\`. Matching is case-sensitive.
        - Target O(len(s) + len(t)): a variable window plus a Counter of what's still needed.
      `,
      starter: md`
        from collections import Counter

        def min_window(s, t):
            need = Counter(t)
            # grow right until the window covers t, then shrink left
            return ""
      `,
      solution: md`
        from collections import Counter

        def min_window(s, t):
            if not t:
                return ""
            need = Counter(t)
            missing = len(t)  # required chars still lacking
            left = 0
            best_len, best_start = float("inf"), 0
            for right, ch in enumerate(s):
                if need[ch] > 0:
                    missing -= 1
                need[ch] -= 1  # negative means surplus
                while missing == 0:
                    if right - left + 1 < best_len:
                        best_len = right - left + 1
                        best_start = left
                    need[s[left]] += 1
                    if need[s[left]] > 0:
                        missing += 1
                    left += 1
            if best_len == float("inf"):
                return ""
            return s[best_start:best_start + best_len]
      `,
      tests: [
        { name: 'example', code: 'assert min_window("xaybzcab", "abc") == "cab", f"got {min_window(\'xaybzcab\', \'abc\')!r}"' },
        { name: 'repeated characters in t', code: 'assert min_window("abcab", "aab") == "abca", f"got {min_window(\'abcab\', \'aab\')!r}"' },
        { name: 'no window exists', code: md`
          assert min_window("abc", "d") == ""
          assert min_window("a", "aa") == ""
        ` },
        { name: 'empty inputs', code: md`
          assert min_window("abc", "") == ""
          assert min_window("", "a") == ""
        ` },
        { name: 'exact match', code: 'assert min_window("a", "a") == "a"' },
        { name: 'case-sensitive', code: 'assert min_window("aA", "A") == "A", f"got {min_window(\'aA\', \'A\')!r}"' },
        { name: 'ties go to the leftmost window', code: md`
          assert min_window("abba", "ab") == "ab", f"got {min_window('abba', 'ab')!r}"
          assert min_window("bdab", "abd") == "bda", f"got {min_window('bdab', 'abd')!r}"
        ` },
        { name: 'window in the middle', code: 'assert min_window("zzzabczzz", "cba") == "abc"' },
      ],
      hints: [
        'Keep a Counter `need` of characters still required and an int `missing` = how many required characters (with repeats) the window still lacks.',
        'Grow right: if need[ch] > 0 the new char was useful, so missing -= 1. Always do need[ch] -= 1 (a negative count means surplus).',
        'While missing == 0 the window is valid: record it if it is shorter than the best, then give back s[left] (need[s[left]] += 1; if that makes it > 0, missing += 1) and move left.',
      ] },
  },
};

export default lesson;
