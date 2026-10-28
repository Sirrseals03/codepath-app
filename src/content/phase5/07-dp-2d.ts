import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p5-dp-2d',
  title: 'Dynamic programming II: grids and strings',
  minutes: 20,
  summary:
    'Two-dimensional DP: grid paths with obstacles, longest common subsequence, edit distance and 0/1 knapsack - filling the table in the right order, reconstructing the answer, and shrinking memory to one row.',
  blocks: [
    { kind: 'text', md: md`
      ## When one index isn't enough

      If describing a subproblem takes two numbers - a cell \`(r, c)\`, a position in each of two strings \`(i, j)\`, "the first i items with capacity w" - the table becomes 2-D. The recipe from 1-D DP doesn't change:

      1. **State** in words: "dp[i][j] = ...".
      2. **Recurrence**: what was the last move or choice?
      3. **Base cases** - often a row and a column for "empty".
      4. **Fill order**: every cell's dependencies must already be filled.
      5. **Answer** cell. Then ask: do you need to reconstruct the choices, and do you need the whole table?
    ` },
    { kind: 'text', md: md`
      ## Grid paths with obstacles (63. Unique Paths II)

      A robot starts top-left and moves only **right** or **down** to reach the bottom-right; cells marked \`1\` are blocked. How many different paths are there?

      State: **dp[r][c] = the number of paths from the start to (r, c)**. You arrive either from above or from the left, so dp[r][c] = dp[r-1][c] + dp[r][c-1], and 0 for a blocked cell. Filling row by row, left to right, guarantees both neighbours are done.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        grid = [[0, 0, 0, 0],
                [0, 1, 0, 0],
                [0, 0, 0, 0]]
        rows, cols = len(grid), len(grid[0])
        dp = [[0] * cols for _ in range(rows)]
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == 1:
                    continue                  # blocked: stays 0
                if r == 0 and c == 0:
                    dp[r][c] = 1
                    continue
                up = dp[r - 1][c] if r > 0 else 0
                left = dp[r][c - 1] if c > 0 else 0
                dp[r][c] = up + left
        print(dp)
      `,
      options: [
        '[[1, 1, 1, 1], [1, 0, 1, 2], [1, 1, 2, 4]]',
        '[[1, 1, 1, 1], [1, 2, 3, 4], [1, 3, 6, 10]]',
        '[[1, 1, 1, 1], [1, 0, 1, 2], [1, 1, 2, 3]]',
        '[[0, 1, 1, 1], [1, 0, 1, 2], [1, 1, 2, 4]]',
      ],
      answer: 0,
      explain:
        'The first row and column have exactly one path to each cell. The blocked cell stays 0, so (1, 2) only gets the 1 from above, and (2, 1) only the 1 from the left. Then 1 + 1 = 2 and 2 + 2 = 4. The second option is the grid without the obstacle.' },

    { kind: 'text', md: md`
      ## 64. Minimum Path Sum

      Same grid, same moves, but each cell has a cost and you want the cheapest path. Swap \`+\` for \`min\`: dp[r][c] = grid[r][c] + min(dp[r-1][c], dp[r][c-1]).

      Counting paths **adds** over the choices; optimising takes the **min** (or max) over them. The table and fill order are identical.

      > Python trap: \`dp[r - 1]\` when \`r == 0\` is \`dp[-1]\` - the *last* row - not an error. Guard the edges explicitly (or pad the table with an extra row and column).
    ` },
    { kind: 'mcq', q: 'Minimum path sum on this grid (right/down moves only). What are dp[1][1] and the final answer dp[2][2]?',
      lang: 'text',
      code: md`
        2  1  3
        4  8  1
        1  5  2
      `,
      options: ['11 and 9', '10 and 9', '11 and 10', '9 and 9'],
      answer: 0,
      explain:
        'Row 0 accumulates to 2, 3, 6; column 0 to 2, 6, 7. dp[1][1] = 8 + min(3, 6) = 11. dp[1][2] = 1 + min(6, 11) = 7, dp[2][1] = 5 + min(11, 7) = 12, and dp[2][2] = 2 + min(7, 12) = 9: the path 2-1-3-1-2 along the top and right edges.' },

    { kind: 'text', md: md`
      ## Longest common subsequence

      Given two strings, find the longest sequence of characters that appears in both **in order**, not necessarily contiguously. \`git diff\` and other diff tools are built on this idea.

      State: **dp[i][j] = the LCS length of the prefixes a[:i] and b[:j]**. Look at the last characters:

      - If \`a[i-1] == b[j-1]\`, they pair up: dp[i][j] = dp[i-1][j-1] + 1.
      - Otherwise one of them goes unused: dp[i][j] = max(dp[i-1][j], dp[i][j-1]).

      Row 0 and column 0 are 0 (an empty prefix). The table is (m + 1) x (n + 1): O(m·n) time and space.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def lcs_table(a, b):
          m, n = len(a), len(b)
          dp = [[0] * (n + 1) for _ in range(m + 1)]
          for i in range(1, m + 1):
              for j in range(1, n + 1):
                  if a[i - 1] == b[j - 1]:
                      dp[i][j] = dp[i - 1][j - 1] + 1
                  else:
                      dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
          return dp
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a, b = "CAB", "ABC"
        m, n = len(a), len(b)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if a[i - 1] == b[j - 1]:
                    dp[i][j] = dp[i - 1][j - 1] + 1
                else:
                    dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
        print(dp[1], dp[3])
      `,
      options: [
        '[0, 0, 0, 1] [0, 1, 2, 2]',
        '[0, 1, 1, 1] [0, 1, 2, 3]',
        '[0, 0, 0, 1] [0, 1, 2, 3]',
        '[0, 1, 2, 3] [0, 1, 2, 2]',
      ],
      answer: 0,
      explain:
        'Row 1 is the prefix "C": it only matches at the end of "ABC", so [0, 0, 0, 1]. The last row ends at 2: "AB" appears in order in both strings. "C" comes after "AB" in "ABC" but before it in "CAB", so it can\'t extend it - the LCS is 2, not 3.' },

    { kind: 'text', md: md`
      ## Reconstructing the answer

      The table holds lengths, not the subsequence. To recover one, **walk back** from dp[m][n], re-deciding the choice each cell made: on a match, take the character and step diagonally; otherwise step toward the larger neighbour. Collect characters in reverse, then flip. That's O(m + n) extra work - and the reason you sometimes keep the whole table even when you could compress it.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def lcs_string(a, b):
          dp = lcs_table(a, b)
          i, j, out = len(a), len(b), []
          while i > 0 and j > 0:
              if a[i - 1] == b[j - 1]:
                  out.append(a[i - 1])      # part of the LCS
                  i, j = i - 1, j - 1
              elif dp[i - 1][j] >= dp[i][j - 1]:
                  i -= 1
              else:
                  j -= 1
          return "".join(reversed(out))

      # lcs_string("stone", "longest") -> "one"
    ` },

    { kind: 'text', md: md`
      ## 72. Edit Distance

      The fewest single-character **inserts, deletes or replacements** that turn \`word1\` into \`word2\` - spell-checkers, DNA alignment, fuzzy search.

      State: **dp[i][j] = the edit distance between word1[:i] and word2[:j]**.

      - Base cases: dp[i][0] = i (delete all i characters), dp[0][j] = j (insert all j).
      - Last characters equal: dp[i][j] = dp[i-1][j-1] - no cost.
      - Otherwise 1 + the min of: dp[i-1][j] (delete), dp[i][j-1] (insert), dp[i-1][j-1] (replace).
    ` },
    { kind: 'mcq', q: 'Edit distance from "ab" (rows) to "ba" (columns). Fill in the two ?s: dp[1][1] and dp[2][2].',
      lang: 'text',
      code: md`
               ""   b   a
          ""    0   1   2
          a     1   ?   1
          b     2   1   ?
      `,
      options: ['1 and 2', '1 and 1', '0 and 2', '2 and 2'],
      answer: 0,
      explain:
        'dp[1][1] compares "a" with "b": different, so 1 + min(1, 1, 0) = 1 (one replace). dp[2][2] compares "ab" with "ba": the last letters b and a differ, so 1 + min(dp[1][2], dp[2][1], dp[1][1]) = 1 + 1 = 2. A swap is not one of the allowed operations, so it costs two edits.' },

    { kind: 'text', md: md`
      ## 0/1 knapsack

      n items with weights and values, a bag of capacity W, and each item taken **at most once**: maximise the total value. This shape hides in many problems - "can a subset sum to X?", "split into two equal halves", budget allocation.

      State: **dp[i][w] = the best value using only the first i items with capacity w**. Item i - 1 is either skipped, dp[i-1][w], or - if it fits - taken: dp[i-1][w - wt] + val. O(n·W) time.
    ` },
    { kind: 'text', md: md`
      ## Space optimisation

      Each row only reads the row above, so keep **one** row and overwrite it. For 0/1 knapsack, loop the capacity **downwards**: then \`dp[w - wt]\` still holds the previous row's value when you read it, so each item is used at most once. Loop upwards and \`dp[w - wt]\` may already include this item - unlimited reuse, which is the *unbounded* knapsack (like Coin Change).
    ` },
    { kind: 'code', lang: 'python', code: md`
      def knapsack(weights, values, cap):
          dp = [0] * (cap + 1)     # dp[w]: best value within w
          for wt, val in zip(weights, values):
              for w in range(cap, wt - 1, -1):    # downwards!
                  dp[w] = max(dp[w], dp[w - wt] + val)
          return dp[cap]

      print(knapsack([1, 3, 4], [15, 20, 30], 4))    # 35
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def best(weights, values, cap, down):
            dp = [0] * (cap + 1)
            for wt, val in zip(weights, values):
                if down:
                    ws = range(cap, wt - 1, -1)
                else:
                    ws = range(wt, cap + 1)
                for w in ws:
                    dp[w] = max(dp[w], dp[w - wt] + val)
            return dp[cap]

        print(best([2, 3], [3, 4], 6, True),
              best([2, 3], [3, 4], 6, False))
      `,
      options: ['7 9', '7 7', '9 9', '9 7'],
      answer: 0,
      explain:
        'Downwards, each item is used at most once: both items fit (weight 5) for 3 + 4 = 7. Upwards, dp[4] already contains item (2, 3) when dp[6] reads it, so the item is taken three times: 9. Same code, one loop direction - different problem.' },
    { kind: 'mcq', q: 'You only need the LCS *length* of two strings of lengths m and n. Best time and space?',
      options: [
        'O(m·n) time, O(min(m, n)) space - keep two rows',
        'O(m + n) time and space',
        'O(m·n) time, O(1) space',
        'O(2^(m+n)) time',
      ],
      answer: 0,
      explain:
        'Every cell still has to be computed: O(m·n). But each row only needs the previous row, so two rows (indexed by the shorter string) suffice. You lose the ability to walk back and reconstruct the subsequence itself.' },

    { kind: 'exercise', id: 'p5-dp-2d-ex', lang: 'python',
      prompt: md`
        **72. Edit Distance.** Write \`edit_distance(a, b)\` returning the minimum number of single-character inserts, deletes and replacements that turn \`a\` into \`b\`.

        - Either string may be empty.
        - Fill a (len(a) + 1) x (len(b) + 1) table bottom-up: O(len(a) · len(b)).

        The starter just counts mismatched positions. Run the tests to see why that isn't an edit distance.
      `,
      starter: md`
        def edit_distance(a, b):
            # Mismatched positions + the length difference
            diff = sum(x != y for x, y in zip(a, b))
            return diff + abs(len(a) - len(b))
      `,
      solution: md`
        def edit_distance(a, b):
            m, n = len(a), len(b)
            dp = [[0] * (n + 1) for _ in range(m + 1)]
            for i in range(m + 1):
                dp[i][0] = i                  # delete everything
            for j in range(n + 1):
                dp[0][j] = j                  # insert everything
            for i in range(1, m + 1):
                for j in range(1, n + 1):
                    if a[i - 1] == b[j - 1]:
                        dp[i][j] = dp[i - 1][j - 1]
                    else:
                        dp[i][j] = 1 + min(dp[i - 1][j],      # delete
                                           dp[i][j - 1],      # insert
                                           dp[i - 1][j - 1])  # replace
            return dp[m][n]
      `,
      tests: [
        { name: 'one replacement', code: 'assert edit_distance("cat", "cut") == 1' },
        { name: 'identical strings', code: 'assert edit_distance("same", "same") == 0' },
        { name: 'empty strings', code: md`
          assert edit_distance("", "abc") == 3
          assert edit_distance("abc", "") == 3
          assert edit_distance("", "") == 0
        ` },
        { name: 'delete at the front (shifts everything)', code: md`
          r = edit_distance("abc", "bc")
          assert r == 1, f"got {r}"
        ` },
        { name: 'insert in the middle', code: md`
          r = edit_distance("ac", "abc")
          assert r == 1, f"got {r}"
        ` },
        { name: 'a swap costs two edits', code: 'assert edit_distance("ab", "ba") == 2' },
        { name: 'classic examples', code: md`
          assert edit_distance("kitten", "sitting") == 3
          assert edit_distance("sunday", "saturday") == 3
          assert edit_distance("flaw", "lawn") == 2
        ` },
        { name: 'symmetric', code: md`
          for x, y in [("house", "mouse"), ("abc", "yabd"), ("", "q")]:
              assert edit_distance(x, y) == edit_distance(y, x), (x, y)
        ` },
        { name: '81-character strings stay fast', code: md`
          r = edit_distance("a" * 80 + "b", "b" + "a" * 80)
          assert r == 2, f"got {r}"
        ` },
      ],
      hints: [
        'State: dp[i][j] = edits to turn a[:i] into b[:j]. Row 0 and column 0 are the cost of inserting or deleting everything.',
        'If a[i-1] == b[j-1], the last characters cost nothing: dp[i-1][j-1]. Otherwise pay 1 plus the best of delete (dp[i-1][j]), insert (dp[i][j-1]) or replace (dp[i-1][j-1]).',
        'Fill i from 1..m and j from 1..n - each cell needs its top, left and top-left neighbours - and return dp[m][n].',
      ] },
  ],
  cards: [
    { front: 'Unique paths with obstacles: recurrence?', back: 'dp[r][c] = dp[r-1][c] + dp[r][c-1], 0 for blocked cells; dp[0][0] = 1 if open. Fill row by row.' },
    { front: 'LCS recurrence?', back: 'Match: dp[i-1][j-1] + 1. Else: max(dp[i-1][j], dp[i][j-1]). (m+1) x (n+1) table, O(m·n).' },
    { front: 'Edit distance recurrence?', back: 'Equal last chars: dp[i-1][j-1]. Else 1 + min(delete dp[i-1][j], insert dp[i][j-1], replace dp[i-1][j-1]). Base: dp[i][0] = i, dp[0][j] = j.' },
    { front: '0/1 knapsack in one row?', back: 'For each item, for w from cap down to wt: dp[w] = max(dp[w], dp[w - wt] + val). Downwards = each item once; upwards = unlimited reuse.' },
    { front: 'How do you reconstruct a DP answer?', back: 'Keep the full table and walk back from the answer cell, re-deciding which choice produced each value.' },
    { front: 'Why add an extra row and column of zeros?', back: 'Index 0 means "empty prefix", giving clean base cases and no special-casing (or negative-index bugs) at the edges.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          rows, cols = 3, 4
          row = [1] * cols
          for _ in range(rows - 1):
              for c in range(1, cols):
                  row[c] += row[c - 1]
          print(row)
        `,
        options: ['[1, 3, 6, 10]', '[1, 2, 3, 4]', '[1, 3, 6, 9]', '[3, 6, 10, 10]'],
        answer: 0,
        explain:
          'This is unique paths (no obstacles) in one row. Before the update, row[c] still holds the value from the row above; row[c - 1] has already been updated, so it is "from the left". After two passes: [1, 3, 6, 10] - and C(5, 2) = 10 paths for a 3 x 4 grid.' },
      { kind: 'predict', lang: 'python',
        code: md`
          grid = [[1, 2], [3, 4]]
          dp = [[0] * 2 for _ in range(2)]
          for r in range(2):
              for c in range(2):
                  if r == 0 and c == 0:
                      dp[r][c] = grid[r][c]
                      continue
                  up = dp[r - 1][c]          # no bounds check!
                  left = dp[r][c - 1]
                  dp[r][c] = grid[r][c] + min(up, left)
          print(dp)
        `,
        options: ['[[1, 2], [3, 6]]', '[[1, 3], [4, 7]]', 'IndexError', '[[1, 3], [4, 8]]'],
        answer: 0,
        explain:
          'No error: `dp[-1]` is the last row and `dp[r][-1]` the last column - both still 0 when read, which looks like a free path. So dp[0][1] = 2 + 0 and dp[1][0] = 3 + 0, and the answer 6 is wrong (it should be 7). Guard the edges or pad the table with infinity.' },
      { kind: 'predict', lang: 'python',
        code: md`
          weights, values, cap = [1, 3, 4], [15, 20, 30], 4
          dp = [0] * (cap + 1)
          for wt, val in zip(weights, values):
              for w in range(cap, wt - 1, -1):
                  dp[w] = max(dp[w], dp[w - wt] + val)
              print(dp)
        `,
        options: [
          '[0, 15, 15, 15, 15]\n[0, 15, 15, 20, 35]\n[0, 15, 15, 20, 35]',
          '[0, 15, 30, 45, 60]\n[0, 15, 30, 45, 60]\n[0, 15, 30, 45, 60]',
          '[0, 15, 15, 15, 15]\n[0, 15, 15, 20, 35]\n[0, 15, 15, 20, 30]',
          '[0, 15, 15, 15, 15]\n[0, 15, 15, 35, 35]\n[0, 15, 15, 35, 45]',
        ],
        answer: 0,
        explain:
          'After item 1, any capacity >= 1 holds 15. Item 2 (weight 3) gives dp[3] = 20 alone and dp[4] = 15 + 20 = 35. Item 3 (weight 4, value 30) can\'t beat 35 at capacity 4, and the max keeps the better value. The second option is what an upward loop would print.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def lcs(a, b):
              m, n = len(a), len(b)
              dp = [[0] * (n + 1) for _ in range(m + 1)]
              for i in range(1, m + 1):
                  for j in range(1, n + 1):
                      if a[i - 1] == b[j - 1]:
                          dp[i][j] = dp[i - 1][j - 1] + 1
                      else:
                          dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
              return dp[m][n]

          x, y = "ABAZDC", "BACBAD"
          k = lcs(x, y)
          print(k, len(x) + len(y) - 2 * k)
        `,
        options: ['4 4', '3 6', '4 2', '5 2'],
        answer: 0,
        explain:
          'The LCS is "ABAD" (length 4). The second number is the edit distance when only inserts and deletes are allowed: delete the 2 characters of x not in the LCS and insert the 2 of y not in it. LCS is the core of every diff tool.' },
      { kind: 'mcq', q: 'For 5. Longest Palindromic Substring, dp[i][j] = (s[i] == s[j] and dp[i+1][j-1]). In what order must you fill the table?',
        options: [
          'By increasing substring length (equivalently, i from n-1 down to 0)',
          'i from 0 upward, j from 0 upward',
          'Any order works',
          'By decreasing substring length',
        ],
        answer: 0,
        explain:
          'dp[i][j] reads dp[i+1][j-1] - a *shorter* substring that starts *later*. Filling row 0 first would read rows that aren\'t computed yet. Fill order always follows the dependencies, not the array layout.' },
      { kind: 'mcq', q: '97. Interleaving String: is s3 formed by interleaving s1 and s2 (keeping each one\'s order)? Which state works?',
        options: [
          'dp[i][j] = can s1[:i] and s2[:j] interleave to form s3[:i + j]',
          'dp[i] = can s3[:i] be formed',
          'dp[i][j][k] with k as a free third index',
          'dp[i][j] = number of characters s1 and s2 share',
        ],
        answer: 0,
        explain:
          'The third index is determined: having used i characters of s1 and j of s2, you have produced exactly s3[:i + j]. Spotting that one dimension is implied keeps the table 2-D instead of 3-D.' },
      { kind: 'mcq', q: 'You compressed the edit-distance table to two rows. What can you no longer do directly?',
        options: [
          'Recover the actual sequence of edits by walking back',
          'Compute the distance',
          'Handle empty strings',
          'Stay within O(m·n) time',
        ],
        answer: 0,
        explain:
          'The walk-back needs the cells from earlier rows, which you have overwritten. If you need both low memory and the edits themselves, there is Hirschberg\'s divide-and-conquer algorithm - but in interviews, keep the full table when asked for the edits.' },
      { kind: 'fill', q: 'Space-optimised 0/1 knapsack loops the capacity w in which direction? (one word)',
        accept: ['downwards', 'down', 'downward', 'backwards', 'backward', 'decreasing', 'descending', 'reverse'],
        explain:
          'From cap down to the item\'s weight, so dp[w - wt] still holds the previous row (without this item). Upwards turns it into the unbounded knapsack.' },
    ],
    exercise: { kind: 'exercise', id: 'p5-dp-2d-test', lang: 'python',
      prompt: md`
        **Pack the van (0/1 knapsack with reconstruction).** \`items\` is a list of \`(name, weight, value)\` with positive weights; each item can be packed at most once. Write \`pack(items, capacity)\` returning \`(best_value, names)\`:

        - \`best_value\` is the highest total value whose total weight is <= \`capacity\`.
        - \`names\` lists the chosen items' names in their original order. If several selections tie, any one is fine.

        Build the full 2-D table, then walk it back to find which items were taken. The starter is greedy by value per kg - fast, but not always optimal.
      `,
      starter: md`
        def pack(items, capacity):
            # Greedy by value per kg
            ranked = sorted(items, key=lambda t: t[2] / t[1],
                            reverse=True)
            chosen, total, left = set(), 0, capacity
            for name, wt, val in ranked:
                if wt <= left:
                    chosen.add(name)
                    total += val
                    left -= wt
            return total, [n for n, _, _ in items if n in chosen]
      `,
      solution: md`
        def pack(items, capacity):
            n = len(items)
            dp = [[0] * (capacity + 1) for _ in range(n + 1)]
            for i in range(1, n + 1):
                _, wt, val = items[i - 1]
                for w in range(capacity + 1):
                    dp[i][w] = dp[i - 1][w]                # skip it
                    if wt <= w and dp[i - 1][w - wt] + val > dp[i][w]:
                        dp[i][w] = dp[i - 1][w - wt] + val  # take it
            names, w = [], capacity
            for i in range(n, 0, -1):
                if dp[i][w] != dp[i - 1][w]:        # item i-1 taken
                    name, wt, _ = items[i - 1]
                    names.append(name)
                    w -= wt
            return dp[n][capacity], names[::-1]
      `,
      tests: [
        { name: 'small example', code: md`
          items = [("map", 1, 15), ("tent", 3, 20), ("stove", 4, 30)]
          r = pack(items, 4)
          assert r == (35, ["map", "tent"]), f"got {r}"
        ` },
        { name: 'greedy by value per kg is not optimal', code: md`
          items = [("a", 5, 10), ("b", 4, 7), ("c", 4, 7)]
          r = pack(items, 8)
          assert r == (14, ["b", "c"]), f"got {r}"
        ` },
        { name: 'nothing fits', code: md`
          assert pack([("piano", 10, 100)], 5) == (0, [])
          assert pack([("x", 1, 5)], 0) == (0, [])
        ` },
        { name: 'no items', code: 'assert pack([], 10) == (0, [])' },
        { name: 'each item at most once', code: md`
          r = pack([("gold", 2, 10)], 10)
          assert r == (10, ["gold"]), f"got {r}"
        ` },
        { name: 'names keep their original order', code: md`
          items = [("z", 2, 3), ("y", 3, 4), ("x", 4, 5), ("w", 5, 6)]
          r = pack(items, 5)
          assert r == (7, ["z", "y"]), f"got {r}"
        ` },
        { name: '30 random items match a reference answer', code: md`
          import random
          rng = random.Random(42)
          items = [(f"i{k}", rng.randint(1, 20), rng.randint(1, 50))
                   for k in range(30)]
          cap = 100
          ref = [0] * (cap + 1)
          for _, wt, val in items:
              for w in range(cap, wt - 1, -1):
                  ref[w] = max(ref[w], ref[w - wt] + val)
          best, names = pack(items, cap)
          assert best == ref[cap], f"best {best}, expected {ref[cap]}"
          info = {n: (wt, val) for n, wt, val in items}
          assert len(set(names)) == len(names), "an item was packed twice"
          order = [n for n, _, _ in items if n in set(names)]
          assert names == order, "names are not in the original order"
          assert sum(info[n][0] for n in names) <= cap, "too heavy"
          assert sum(info[n][1] for n in names) == best, "names don't add up to best"
        ` },
      ],
      hints: [
        'dp[i][w] = the best value using only the first i items with capacity w. Item i-1 is skipped (dp[i-1][w]) or, if it fits, taken (dp[i-1][w - wt] + val).',
        'Keep the full (n + 1) x (capacity + 1) table - you need it to reconstruct. dp[n][capacity] is the best value.',
        'Walk back from i = n, w = capacity: if dp[i][w] != dp[i-1][w], item i-1 was taken - record its name and subtract its weight from w. Reverse the names at the end.',
      ] },
  },
};

export default lesson;
