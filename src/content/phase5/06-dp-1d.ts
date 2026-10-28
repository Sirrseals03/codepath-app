import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p5-dp-1d',
  title: 'Dynamic programming I',
  minutes: 19,
  summary:
    'Recognise DP (optimal substructure + overlapping subproblems), define the state in words, then solve top-down with memoisation or bottom-up with a table: climbing stairs, house robber, coin change and longest increasing subsequence.',
  blocks: [
    { kind: 'text', md: md`
      ## Recursion that remembers

      Dynamic programming is recursion plus a memory. It applies when a problem has:

      - **Optimal substructure**: the best answer is built from the best answers to smaller versions of the same problem.
      - **Overlapping subproblems**: plain recursion solves the *same* smaller problems again and again.

      Backtracking explores every path. DP notices that many paths pass through the same **states**, and solves each state **once**.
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

        print(fib(10), calls)
      `,
      options: ['55 177', '55 11', '55 55', '89 177'],
      answer: 0,
      explain:
        'There are only 11 distinct states (fib(0) to fib(10)), but the plain recursion makes 177 calls - fib(2) alone is recomputed 34 times. The call count grows like 1.6^n: fib(40) needs over 300 million calls. Cache each result and it\'s about 2n calls.' },

    { kind: 'text', md: md`
      ## Step 1: define the state in words

      Before any code, finish the sentence "**dp[i] = ...**" precisely. For **70. Climbing Stairs** (reach step n taking 1 or 2 steps at a time - how many distinct ways?):

      > dp[i] = the number of distinct ways to reach step i.

      Then the **recurrence** - ask what the *last move* was. You reach step i from i - 1 (a 1-step) or from i - 2 (a 2-step), so dp[i] = dp[i - 1] + dp[i - 2]. Then the **base cases**: dp[0] = 1 (one way: do nothing) and dp[1] = 1. Last, the **answer**: dp[n].
    ` },
    { kind: 'text', md: md`
      ## Top-down vs bottom-up

      - **Top-down (memoisation)**: write the recursion, cache each result. \`@functools.cache\` does it in one line. Natural to write and computes only the states you need - but deep recursion can hit Python's ~1000-frame limit.
      - **Bottom-up (tabulation)**: fill an array from the base cases upward, in an order where everything a cell needs is already filled. No recursion, and easy to shrink to a few variables.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from functools import cache

      @cache
      def ways_td(i):
          if i <= 1:
              return 1
          return ways_td(i - 1) + ways_td(i - 2)

      def ways_bu(n):
          dp = [1] * (n + 1)          # dp[0] = dp[1] = 1
          for i in range(2, n + 1):
              dp[i] = dp[i - 1] + dp[i - 2]
          return dp[n]

      print(ways_td(5), ways_bu(5), ways_bu(1))    # 8 8 1
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        # Variant: you may climb 1, 2 or 3 steps at a time.
        n = 6
        dp = [0] * (n + 1)
        dp[0] = 1
        for i in range(1, n + 1):
            for step in (1, 2, 3):
                if i - step >= 0:
                    dp[i] += dp[i - step]
        print(dp)
      `,
      options: [
        '[1, 1, 2, 4, 7, 13, 24]',
        '[1, 1, 2, 3, 5, 8, 13]',
        '[0, 1, 2, 4, 7, 13, 24]',
        '[1, 2, 4, 7, 13, 24, 44]',
      ],
      answer: 0,
      explain:
        'Same state, one more possible last move: dp[i] = dp[i-1] + dp[i-2] + dp[i-3]. So dp[3] = 2 + 1 + 1 = 4, dp[4] = 4 + 2 + 1 = 7, and so on. The Fibonacci row is the 1-or-2 version. Changing the rules only changed the recurrence, not the method.' },
    { kind: 'mcq', q: 'Which of these is NOT a natural fit for DP?',
      options: [
        'Counting the ways to climb n stairs',
        'Fewest coins that make an amount',
        'Finding the maximum of an unsorted list',
        'Longest increasing subsequence',
      ],
      answer: 2,
      explain:
        'Finding a maximum has no overlapping subproblems: one pass looks at each element once and is already optimal. The others revisit the same states (the same step, the same remaining amount, the same "ends at i") from many different paths - the signature of DP.' },

    { kind: 'text', md: md`
      ## 198. House Robber

      Houses in a row hold \`nums[i]\` cash; you can't rob two **adjacent** houses. What's the most you can take?

      State: **dp[i] = the most you can rob from the first i houses**. For house i - 1 (0-indexed), either skip it - dp[i - 1] - or rob it, which rules out its neighbour - dp[i - 2] + nums[i - 1]:

      \`dp[i] = max(dp[i - 1], dp[i - 2] + nums[i - 1])\`
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [3, 8, 4, 2, 7]
        dp = [0] * (len(nums) + 1)
        dp[1] = nums[0]
        for i in range(2, len(nums) + 1):
            dp[i] = max(dp[i - 1], dp[i - 2] + nums[i - 1])
        print(dp)
      `,
      options: [
        '[0, 3, 8, 8, 10, 15]',
        '[0, 3, 8, 7, 10, 14]',
        '[0, 3, 11, 15, 17, 24]',
        '[3, 8, 8, 10, 15, 15]',
      ],
      answer: 0,
      explain:
        'dp[3] = max(8, 3 + 4) = 8: skipping the house worth 4 beats robbing it - the second option forgets the `max` and always robs. The third ignores the no-neighbours rule. The final 15 is 8 + 7. Greedy "take the biggest house" happens to work here, but it fails on [3, 4, 3].' },
    { kind: 'text', md: md`
      Each state only looks back two steps, so two variables are enough: **O(n) time, O(1) space**. Update them together with tuple assignment, so the old values are used on the right-hand side.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def rob(nums):
          prev2, prev1 = 0, 0        # dp[i - 2], dp[i - 1]
          for x in nums:
              prev2, prev1 = prev1, max(prev1, prev2 + x)
          return prev1

      print(rob([3, 8, 4, 2, 7]), rob([3, 4, 3]), rob([]))
    ` },

    { kind: 'text', md: md`
      ## 322. Coin Change: min over choices

      Fewest coins (unlimited supply of each value) that make \`amount\`, or -1 if impossible.

      State: **dp[a] = the fewest coins that make amount a**. The last coin is some c, leaving a - c: dp[a] = 1 + min(dp[a - c]) over coins c <= a. Base: dp[0] = 0. Start every other cell at infinity so "impossible" never wins a \`min\`.

      Greedy (always take the biggest coin) is wrong in general. DP tries every possible last coin. Cost: O(amount × number of coins).
    ` },
    { kind: 'code', lang: 'text', code: md`
      coins = [1, 3, 4]

      a      0  1  2  3  4  5  6
      dp[a]  0  1  2  1  1  2  ?
    ` },
    { kind: 'mcq', q: 'Fill in dp[6] using dp[6] = 1 + min(dp[6 - c]) over the coins [1, 3, 4].',
      options: ['2', '3', '1', '6'],
      answer: 0,
      explain:
        'dp[6] = 1 + min(dp[5], dp[3], dp[2]) = 1 + min(2, 1, 2) = 2: two 3s. Greedy grabs 4 first and is left with 1 + 1: three coins. That single example is why coin change is a DP problem.' },

    { kind: 'text', md: md`
      ## 300. Longest Increasing Subsequence

      A subsequence keeps the order but may skip elements. Find the length of the longest **strictly** increasing one.

      State: **dp[i] = the length of the longest increasing subsequence that ends exactly at index i**. "Ends at i" is the key move: it pins down the last value, so you know what can extend it.

      dp[i] = 1 + max(dp[j] for j < i with nums[j] < nums[i]) - or 1 if there's no such j. The answer is \`max(dp)\`, not \`dp[-1]\`: the best subsequence can end anywhere. O(n²).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [5, 8, 3, 7, 9, 1, 10, 6]
        dp = [1] * len(nums)
        for i in range(len(nums)):
            for j in range(i):
                if nums[j] < nums[i]:
                    dp[i] = max(dp[i], dp[j] + 1)
        print(dp, max(dp))
      `,
      options: [
        '[1, 2, 1, 2, 3, 1, 4, 2] 4',
        '[1, 2, 1, 2, 3, 1, 4, 2] 2',
        '[1, 2, 2, 3, 4, 4, 5, 5] 5',
        '[1, 2, 1, 3, 4, 1, 5, 3] 5',
      ],
      answer: 0,
      explain:
        '3 is smaller than everything before it, so it starts fresh: dp = 1. 7 can only extend 5 or 3 (not 8): dp = 2. 9 extends 5 -> 8: dp = 3, and 10 extends that to 4 (5, 8, 9, 10). 6 only extends a length-1 run. The answer is max(dp) = 4, not dp[-1] = 2. (Faster: O(n log n) with `bisect` - see the test-out.)' },
    { kind: 'mcq', q: 'Which statement about top-down memoisation vs a bottom-up table is true?',
      options: [
        'Both solve each state once, so the Big-O is the same; bottom-up avoids recursion limits and is easier to shrink in memory',
        'Top-down is always asymptotically faster',
        'Bottom-up computes fewer states than top-down',
        'Memoisation turns O(n) work into O(log n)',
      ],
      answer: 0,
      explain:
        'Same states, same transitions, same Big-O. If anything it is top-down that can compute *fewer* states (only those reachable from the question), while bottom-up fills the whole table. Bottom-up wins on recursion depth and on space tricks like keeping two variables.' },

    { kind: 'exercise', id: 'p5-dp-1d-ex', lang: 'python',
      prompt: md`
        **322. Coin Change.** Write \`coin_change(coins, amount)\` returning the fewest coins (unlimited supply of each value) that add up to \`amount\`, or -1 if it can't be done.

        - \`amount == 0\` needs 0 coins.
        - Coins are distinct positive ints, in any order. Don't modify \`coins\`.
        - Bottom-up: O(amount × len(coins)).

        The starter is the greedy approach. Run the tests to see where it breaks, then replace it.
      `,
      starter: md`
        def coin_change(coins, amount):
            # Greedy: take the biggest coin that fits. Right?
            count = 0
            for c in sorted(coins, reverse=True):
                count += amount // c
                amount %= c
            return count if amount == 0 else -1
      `,
      solution: md`
        def coin_change(coins, amount):
            INF = float("inf")
            dp = [0] + [INF] * amount     # dp[a] = fewest coins for a
            for a in range(1, amount + 1):
                for c in coins:
                    if c <= a and dp[a - c] + 1 < dp[a]:
                        dp[a] = dp[a - c] + 1
            return dp[amount] if dp[amount] != INF else -1
      `,
      tests: [
        { name: 'everyday coins', code: 'assert coin_change([1, 5, 10, 25], 63) == 6' },
        { name: 'impossible amount', code: 'assert coin_change([4], 6) == -1' },
        { name: 'zero amount needs zero coins', code: md`
          assert coin_change([1], 0) == 0
          assert coin_change([5], 0) == 0
        ` },
        { name: 'greedy uses too many coins', code: md`
          r = coin_change([1, 3, 4], 6)
          assert r == 2, f"3 + 3 is 2 coins, got {r}"
          r = coin_change([9, 6, 5, 1], 11)
          assert r == 2, f"6 + 5 is 2 coins, got {r}"
        ` },
        { name: 'greedy gets stuck but a solution exists', code: md`
          r = coin_change([5, 2], 6)
          assert r == 3, f"2 + 2 + 2 is 3 coins, got {r}"
        ` },
        { name: 'single coin type', code: md`
          assert coin_change([3], 9) == 3
          assert coin_change([3], 10) == -1
        ` },
        { name: 'unsorted coins, larger amount', code: md`
          r = coin_change([13, 7, 29], 1000)
          assert r == 36, f"got {r}"
        ` },
        { name: 'does not modify coins', code: md`
          coins = [5, 1, 2]
          coin_change(coins, 12)
          assert coins == [5, 1, 2]
        ` },
      ],
      hints: [
        'State: dp[a] = the fewest coins that make amount a. What is dp[0]?',
        'The last coin used is some c. So dp[a] = 1 + min(dp[a - c]) over every coin c <= a. Fill a = 1, 2, ..., amount in order so dp[a - c] is always ready.',
        'Start every dp[a] (a > 0) at `float("inf")` so impossible amounts never win a min. At the end, return -1 if dp[amount] is still infinity.',
      ] },
  ],
  cards: [
    { front: 'Two signs that a problem is DP?', back: 'Optimal substructure (best answer from best sub-answers) and overlapping subproblems (the same subproblems recur).' },
    { front: 'The first step of any DP?', back: 'Define the state in words: "dp[i] = ...". Then the recurrence (what was the last choice?), base cases, fill order, and which cell is the answer.' },
    { front: 'Top-down vs bottom-up?', back: 'Top-down: recursion + memo (@cache), computes only needed states, can hit the recursion limit. Bottom-up: a loop fills a table from the base cases; easy to compress.' },
    { front: 'House Robber recurrence?', back: 'dp[i] = max(dp[i-1], dp[i-2] + nums[i-1]): skip the house or rob it. O(1) space with two variables.' },
    { front: 'Coin Change recurrence?', back: 'dp[a] = 1 + min(dp[a - c]) over coins c <= a; dp[0] = 0; infinity means impossible. O(amount × coins).' },
    { front: 'LIS state and answer?', back: 'dp[i] = LIS length ending at i = 1 + max(dp[j]) over j < i with nums[j] < nums[i]. Answer: max(dp). O(n²); O(n log n) with bisect.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from functools import cache

          calls = 0

          @cache
          def ways(n):
              global calls
              calls += 1
              if n <= 1:
                  return 1
              return ways(n - 1) + ways(n - 2)

          print(ways(30), calls)
          ways(31)
          print(calls)
        `,
        options: ['1346269 31\n32', '1346269 31\n63', '1346269 2692537\n32', '832040 31\n32'],
        answer: 0,
        explain:
          'With the cache, each n from 0 to 30 runs its body exactly once: 31 calls. `ways(31)` runs once more, and its two sub-calls are cache hits that don\'t execute the body. Without the cache, ways(30) alone would make millions of calls.' },
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [5, 1, 1, 5]
          a = b = 0              # a = dp[i-2], b = dp[i-1]
          for x in nums:
              a = b
              b = max(b, a + x)
          print(b)
        `,
        options: ['12', '10', '6', '11'],
        answer: 0,
        explain:
          '`a = b` overwrites dp[i-2] before it is used, so `a + x` is really dp[i-1] + x - robbing adjacent houses. It adds up every house: 12. The correct answer is 10 (5 + 5). Use `a, b = b, max(b, a + x)` so the right side is evaluated with the old values.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from bisect import bisect_left

          tails = []
          for x in [3, 10, 2, 1, 20, 4, 6]:
              i = bisect_left(tails, x)
              if i == len(tails):
                  tails.append(x)
              else:
                  tails[i] = x
          print(tails, len(tails))
        `,
        options: ['[1, 4, 6] 3', '[3, 10, 20] 3', '[1, 4, 6, 20] 4', '[2, 4, 6] 3'],
        answer: 0,
        explain:
          '`tails[k]` is the smallest possible last value of an increasing subsequence of length k + 1. Each number either extends the longest one or lowers a tail: 3, 10 -> 2, 10 -> 1, 10 -> 1, 10, 20 -> 1, 4, 20 -> 1, 4, 6. Its length is the LIS length (3), in O(n log n). The tails list itself need not be a real subsequence.' },
      { kind: 'mcq', q: 'House Robber on a CIRCULAR street (the first and last houses are neighbours). Which reduction works?',
        options: [
          'Run the linear version on nums[1:] and on nums[:-1], and take the max',
          'Run the linear version once and subtract the smallest house',
          'Run it on nums[::2]',
          'Rob every other house greedily',
        ],
        answer: 0,
        explain:
          'The first and last house can\'t both be robbed, so either the first is excluded or the last is. Each case is the ordinary linear problem. Reducing a new problem to one you know is the most useful DP skill.' },
      { kind: 'mcq', q: 'Counting the *number of ways* to make an amount (order doesn\'t matter) uses `for c in coins:` outside and `for a in range(c, amount + 1):` inside, with `ways[a] += ways[a - c]`. What happens if you swap the loops?',
        options: [
          'It counts ordered sequences, so 1 + 2 and 2 + 1 are counted separately',
          'Nothing changes',
          'It counts fewer ways',
          'It raises an IndexError',
        ],
        answer: 0,
        explain:
          'Coins-outside processes one coin type at a time, so each combination is built in one canonical order. Amounts-outside lets any coin be the "last" one at every amount, counting every permutation - like the climbing-stairs variant. Loop order changes *what* is counted.' },
      { kind: 'mcq', q: 'Coin Change is O(amount × coins). Why is it a problem if the amount is 10^12?',
        options: [
          'The table needs 10^12 cells - far too much time and memory. The DP is polynomial in the amount\'s value, not in its number of digits',
          'Nothing; it is linear time',
          'The recursion gets too deep',
          'Floats overflow at 10^12',
        ],
        answer: 0,
        explain:
          'This is called pseudo-polynomial: the input "10^12" is only 13 digits, but the table has 10^12 entries. Knapsack-style DPs share this limit; for huge amounts you need number theory or search instead.' },
      { kind: 'mcq', q: 'Which state definition makes 139. Word Break (can `s` be split into dictionary words?) a clean 1-D DP?',
        options: [
          'dp[i] = True if the prefix s[:i] can be split into dictionary words',
          'dp[i] = the number of words in s[:i]',
          'dp[i] = True if s[i] alone is a word',
          'dp[i] = the longest word ending at i',
        ],
        answer: 0,
        explain:
          'With dp[i] about the prefix, the recurrence asks for the last word: dp[i] is True if some j < i has dp[j] True and s[j:i] in the dictionary. dp[0] (the empty prefix) is True, and the answer is dp[len(s)].' },
      { kind: 'fill', q: 'For LIS with dp[i] = "longest increasing subsequence ending at i", what do you return? (an expression)',
        accept: ['max(dp)'],
        explain:
          'The best subsequence can end at any index, so take the maximum over all of them. `dp[-1]` is only the best one ending at the last element - wrong for [1, 2, 3, 0].' },
    ],
    exercise: { kind: 'exercise', id: 'p5-dp-1d-test', lang: 'python',
      prompt: md`
        **139. Word Break.** Write \`word_break(s, words)\`: True if the non-empty string \`s\` can be split into a sequence of one or more dictionary words from \`words\` (each word may be used many times), otherwise False.

        - Greedy "take the longest word that fits" is wrong - the starter shows it.
        - One test uses a 41-character string with no valid split that makes plain recursion explode (the run would stop after 10 s). Use a bottom-up table or memoisation.
      `,
      starter: md`
        def word_break(s, words):
            # Greedy: always take the longest word that fits. Right?
            i = 0
            while i < len(s):
                for j in range(len(s), i, -1):
                    if s[i:j] in words:
                        i = j
                        break
                else:
                    return False
            return True
      `,
      solution: md`
        def word_break(s, words):
            word_set = set(words)
            longest = max(map(len, word_set), default=0)
            dp = [False] * (len(s) + 1)   # dp[i]: s[:i] splits
            dp[0] = True                  # the empty prefix
            for i in range(1, len(s) + 1):
                for j in range(max(0, i - longest), i):
                    if dp[j] and s[j:i] in word_set:
                        dp[i] = True
                        break
            return dp[len(s)]
      `,
      tests: [
        { name: 'two words', code: 'assert word_break("applepie", ["apple", "pie"]) is True' },
        { name: 'words can repeat', code: 'assert word_break("catcatdog", ["cat", "dog"]) is True' },
        { name: 'greedy longest-first fails here', code: 'assert word_break("abcd", ["ab", "abc", "cd"]) is True' },
        { name: 'leftover characters', code: 'assert word_break("dogcatx", ["dog", "cat"]) is False' },
        { name: 'needs every character covered', code: md`
          assert word_break("cars", ["car", "ca", "rs"]) is True
          assert word_break("carsx", ["car", "ca", "rs"]) is False
        ` },
        { name: 'single character and empty dictionary', code: md`
          assert word_break("a", ["a"]) is True
          assert word_break("a", []) is False
        ` },
        { name: 'long string with no split (needs DP)', code: md`
          words = ["a", "aa", "aaa", "aaaa", "aaaaa"]
          assert word_break("a" * 40 + "b", words) is False
          assert word_break("a" * 40, words) is True
        ` },
      ],
      hints: [
        'State: dp[i] = True if the first i characters can be split into words. dp[0] is True (nothing to split).',
        'dp[i] is True if there is some j < i with dp[j] True and s[j:i] in the dictionary - "the last word is s[j:i]".',
        'Put the words in a set for O(1) lookups, fill dp from i = 1 to len(s), and return dp[len(s)]. You can limit j to the last `max word length` positions.',
      ] },
  },
};

export default lesson;
