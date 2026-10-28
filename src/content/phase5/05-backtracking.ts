import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p5-backtracking',
  title: 'Backtracking',
  minutes: 17,
  summary:
    'The choose / explore / un-choose template behind subsets, permutations, combination sum and generate parentheses - plus pruning, and how to count the search space before you code.',
  blocks: [
    { kind: 'text', md: md`
      ## Build one choice at a time

      Some problems want **every** valid arrangement: all subsets, all orderings, every way to hit a target. Backtracking builds a candidate one choice at a time, and as soon as a partial candidate can't lead anywhere, it **backs up** and tries the next choice.

      Picture a **decision tree**: each level is one decision, each leaf a complete candidate. Backtracking is a DFS over that tree - a tree that never exists in memory. Only the current path does.
    ` },
    { kind: 'text', md: md`
      ## The template

      Nearly every backtracking solution has this skeleton. After the recursive call returns, you **undo** the choice so \`path\` is exactly as it was - ready for the next sibling.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def backtrack(path, choices):
          if is_complete(path):
              results.append(path[:])   # copy! path keeps changing
              return
          for choice in choices:
              if not is_valid(path, choice):
                  continue              # prune this branch
              path.append(choice)       # choose
              backtrack(path, choices)  # explore
              path.pop()                # un-choose
    ` },
    { kind: 'fill', q: 'The three steps of the backtracking loop body: choose, explore, ______.',
      accept: ['un-choose', 'unchoose', 'un choose', 'undo', 'Un-choose', 'Unchoose', 'Undo', 'backtrack', 'Backtrack'],
      explain:
        'Un-choose (undo) restores the shared state - here `path.pop()` - so the next choice starts from a clean slate. Forget it and choices leak into sibling branches.' },
    { kind: 'predict', lang: 'python',
      code: md`
        results = []
        path = []

        def go(i):
            if i == 2:
                results.append(path)      # no copy
                return
            for x in "ab":
                path.append(x)
                go(i + 1)
                path.pop()

        go(0)
        print(len(results), results[0])
      `,
      options: ["4 ['a', 'a']", '4 []', "2 ['a', 'b']", "4 [['a', 'a']]"],
      answer: 1,
      explain:
        'All four entries are the *same* list object - the one `path` names - and every append is undone by a pop, so at the end it is empty. Append a snapshot, `path[:]` (or `list(path)`), when you record a result.' },

    { kind: 'text', md: md`
      ## Subsets

      For each element you either take it or skip it: n binary decisions, so **2^n** subsets.

      A neat way to generate them: every call records the current path as a subset, then tries adding each element **after** the last one used (a \`start\` index). That way you produce \`[1, 2]\` but never \`[2, 1]\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def subsets(nums):
            out, path = [], []

            def go(start):
                out.append(path[:])      # every node is a subset
                for i in range(start, len(nums)):
                    path.append(nums[i])
                    go(i + 1)            # only later elements
                    path.pop()

            go(0)
            return out

        print(subsets([1, 2, 3]))
      `,
      options: [
        '[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]',
        '[[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]',
        '[[1, 2, 3], [1, 2], [1, 3], [1], [2, 3], [2], [3], []]',
        '[[], [1], [1, 2], [1, 2, 3], [2], [2, 3], [3]]',
      ],
      answer: 0,
      explain:
        'Depth-first: from [] it dives to [1], [1, 2], [1, 2, 3], backs up to [1] and tries 3 next: [1, 3]. Only then does it return to [] and start from 2. The size-ordered list is what a BFS would give; the last option forgets [1, 3].' },

    { kind: 'text', md: md`
      ## Permutations (46)

      Now order matters and every element is used exactly once: n choices for the first slot, n - 1 for the next... so **n!** leaves. Instead of a start index, track which elements are already **used**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def permutations(nums):
            out, path = [], []
            used = [False] * len(nums)

            def go():
                if len(path) == len(nums):
                    out.append(path[:])
                    return
                for i, x in enumerate(nums):
                    if used[i]:
                        continue
                    used[i] = True      # choose
                    path.append(x)
                    go()                # explore
                    path.pop()          # un-choose
                    used[i] = False

            go()
            return out

        p = permutations([1, 2, 3])
        print(len(p), p[3])
      `,
      options: ['6 [2, 3, 1]', '6 [2, 1, 3]', '9 [2, 3, 1]', '3 [2, 3, 1]'],
      answer: 0,
      explain:
        'The loop tries elements in order at every level, so the permutations come out in lexicographic order: [1,2,3], [1,3,2], [2,1,3], [2,3,1], ... Index 3 is [2, 3, 1]. There are 3! = 6, not 3² = 9: each element is used once.' },
    { kind: 'mcq', q: 'Count before you code: how many complete candidates do "all subsets" and "all permutations" of 10 distinct items produce?',
      options: ['1,024 and 3,628,800', '100 and 1,000', '1,024 and 1,024', '20 and 100'],
      answer: 0,
      explain:
        '2^10 = 1,024 subsets and 10! = 3,628,800 permutations. Each result also costs O(n) to copy, so the totals are O(n·2^n) and O(n·n!). Rough limits for Python: subsets up to n ≈ 20, permutations up to n ≈ 10. Counting first tells you whether brute force is even an option.' },

    { kind: 'text', md: md`
      ## Pruning: cut dead branches early

      The tree is exponential, so the biggest win is never entering a branch that can't succeed. **39. Combination Sum**: find every combination of candidates (each may repeat) that adds up to a target.

      - Pass **remaining** (target minus the sum so far) down instead of re-adding the path.
      - **Sort** the candidates. Once \`candidate > remaining\`, every later candidate is bigger too: \`break\`, don't just \`continue\`.
      - Reusing a number? Recurse with the **same** index \`i\` (use \`i + 1\` to forbid reuse). Never go back to earlier indices, or \`[2, 3]\` and \`[3, 2]\` both appear.
    ` },
    { kind: 'mcq', q: 'Candidates [3, 4, 6, 8] (sorted), target 10. After choosing 3, 3 (remaining 4, start index 0), which candidates get a recursive call at that node?',
      options: ['Only 3 and 4 - at 6 the loop breaks', 'All four', 'Only 3', '4, 6 and 8'],
      answer: 0,
      explain:
        'The start index is still 0 because 3 may be reused. 3 <= 4 and 4 <= 4 are explored (4 completes [3, 3, 4]); 6 > 4 triggers `break`, so 6 and 8 are never tried. Without sorting, you could only `continue`, testing every candidate at every node.' },

    { kind: 'text', md: md`
      ## Generate parentheses (22)

      Build strings of n pairs one character at a time. Instead of generating all 2^(2n) strings and filtering, only make choices that can still lead somewhere valid:

      - Add \`(\` while fewer than n have been opened.
      - Add \`)\` only while closes < opens - otherwise there's nothing to close.

      Now every leaf is valid. The count is the n-th Catalan number (1, 2, 5, 14, 42...), far below 2^(2n).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def gen_parens(n):
            out = []

            def go(s, opens, closes):
                if len(s) == 2 * n:
                    out.append(s)
                    return
                if opens < n:
                    go(s + "(", opens + 1, closes)
                if closes < opens:
                    go(s + ")", opens, closes + 1)

            go("", 0, 0)
            return out

        print(gen_parens(3))
      `,
      options: [
        "['((()))', '(()())', '(())()', '()(())', '()()()']",
        "['()()()', '()(())', '(())()', '(()())', '((()))']",
        "['((()))', '(()())', '(())()', '()()()']",
        "['((()))', '(()())', '(())()', '()(())', '()()()', '())(()']",
      ],
      answer: 0,
      explain:
        '"(" is tried before ")", so the deepest nesting comes first. The pruning rules make invalid strings like "())(()" impossible. Notice there is no un-choose step: strings are immutable, so `s + "("` builds a new string and each call keeps its own `s`.' },
    { kind: 'text', md: md`
      ## Counting the search space

      | Problem | Leaves | Typical cost |
      |---|---|---|
      | Subsets of n | 2^n | O(n · 2^n) |
      | Permutations of n | n! | O(n · n!) |
      | k-combinations of n (77) | C(n, k) | O(k · C(n, k)) |
      | Parentheses, n pairs | Catalan(n) ≈ 4^n | O(n · 4^n / n^1.5) |

      In an interview, say this out loud before coding. It shows you know the solution is exponential by nature - the output itself is that big - and that pruning is about the constant, not the class.
    ` },

    { kind: 'exercise', id: 'p5-backtracking-ex', lang: 'python',
      prompt: md`
        **39. Combination Sum.** \`candidates\` holds distinct positive ints and \`target\` is a positive int. Write \`combination_sum(candidates, target)\` returning every combination of candidates that adds up to \`target\`; each number may be used any number of times.

        - Each combination must be in non-decreasing order, with no duplicate combinations (\`[3, 3, 4]\`, never also \`[4, 3, 3]\`). The outer list can be in any order - the tests sort it.
        - Don't modify \`candidates\`.
        - Sort a copy and prune with \`break\`.
      `,
      starter: md`
        def combination_sum(candidates, target):
            # Only finds single-number combinations so far
            out = []
            for c in candidates:
                if target % c == 0:
                    out.append([c] * (target // c))
            return out
      `,
      solution: md`
        def combination_sum(candidates, target):
            cands = sorted(candidates)
            out, path = [], []

            def go(start, remaining):
                if remaining == 0:
                    out.append(path[:])
                    return
                for i in range(start, len(cands)):
                    c = cands[i]
                    if c > remaining:
                        break               # the rest are bigger
                    path.append(c)
                    go(i, remaining - c)    # i, not i + 1: reuse ok
                    path.pop()

            go(0, target)
            return out
      `,
      tests: [
        { name: 'small example', code: md`
          r = sorted(combination_sum([3, 4, 6, 8], 10))
          assert r == [[3, 3, 4], [4, 6]], f"got {r}"
        ` },
        { name: 'numbers can repeat many times', code: md`
          r = sorted(combination_sum([2, 5, 7], 14))
          expected = [[2] * 7, [2, 2, 5, 5], [2, 5, 7], [7, 7]]
          assert r == expected, f"got {r}"
        ` },
        { name: 'no combination', code: 'assert combination_sum([4], 2) == []' },
        { name: 'single candidate', code: md`
          assert combination_sum([1], 2) == [[1, 1]]
          assert combination_sum([3], 10) == []
        ` },
        { name: 'unsorted input, combos still non-decreasing', code: md`
          r = sorted(combination_sum([8, 3, 6, 4], 10))
          assert r == [[3, 3, 4], [4, 6]], f"got {r}"
        ` },
        { name: 'every combo valid, none repeated', code: md`
          r = combination_sum([2, 3, 5], 10)
          assert all(c == sorted(c) for c in r), "combos must be non-decreasing"
          assert all(sum(c) == 10 for c in r), "a combo has the wrong sum"
          assert len({tuple(c) for c in r}) == len(r), "duplicate combos"
          assert len(r) == 4, f"expected 4 combos, got {len(r)}"
        ` },
        { name: 'does not modify candidates', code: md`
          cands = [5, 3, 2]
          combination_sum(cands, 8)
          assert cands == [5, 3, 2]
        ` },
        { name: 'bigger target stays fast', code: md`
          r = combination_sum([2, 3, 5, 7, 11], 40)
          assert len(r) == 148, f"expected 148 combos, got {len(r)}"
        ` },
      ],
      hints: [
        'Decision tree: at each step choose the next number to add. To avoid both [2, 3] and [3, 2], only choose from the current index onward.',
        'Sort a copy of the candidates and pass `remaining` down. If the current candidate is bigger than `remaining`, so is every later one - break.',
        'Recurse with the same index `i` (reuse allowed). When `remaining == 0`, append a copy `path[:]`. Pop after the recursive call returns.',
      ] },
  ],
  cards: [
    { front: 'The backtracking template?', back: 'Choose (append), explore (recurse), un-choose (pop). Record a copy of the path at complete states; prune invalid choices early.' },
    { front: 'Why `results.append(path[:])`?', back: '`path` is one list mutated throughout. Without a copy every result is the same object - empty by the end.' },
    { front: 'Search space: subsets / permutations of n?', back: '2^n / n!. With O(n) copying per result: O(n·2^n) / O(n·n!).' },
    { front: 'Avoid duplicate combinations like [2, 3] and [3, 2]?', back: 'Only choose from a start index onward. Recurse with `i` to allow reuse, `i + 1` to forbid it.' },
    { front: 'What is pruning? Two examples.', back: 'Skipping branches that can\'t succeed: `break` when a sorted candidate exceeds the remaining target; only add ")" while closes < opens.' },
    { front: 'Permutations: how do you know what is left to choose?', back: 'A `used` array (or set), marked on choose and cleared on un-choose.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def perms(s):
              if len(s) <= 1:
                  return [s]
              out = []
              for i, ch in enumerate(s):
                  for rest in perms(s[:i] + s[i + 1:]):
                      out.append(ch + rest)
              return out

          r = perms("aab")
          print(len(r), len(set(r)), sorted(set(r)))
        `,
        options: [
          "6 3 ['aab', 'aba', 'baa']",
          "3 3 ['aab', 'aba', 'baa']",
          "6 6 ['aab', 'aab', 'aba', 'aba', 'baa', 'baa']",
          "6 2 ['aab', 'baa']",
        ],
        answer: 0,
        explain:
          'The algorithm treats the two a\'s as different positions, so it still produces 3! = 6 strings, but only 3!/2! = 3 are distinct. To avoid generating duplicates at all, sort the input and skip a choice equal to the previous one at the same level.' },
      { kind: 'predict', lang: 'python',
        code: md`
          out, path = [], []

          def go(start, nums):
              out.append(path[:])
              for i in range(start, len(nums)):
                  path.append(nums[i])
                  go(i + 1, nums)
                  # forgot path.pop()

          go(0, [1, 2])
          print(out)
        `,
        options: [
          '[[], [1], [1, 2], [1, 2, 2]]',
          '[[], [1], [1, 2], [2]]',
          '[[], [1], [2], [1, 2]]',
          '[[], [1], [1, 2]]',
        ],
        answer: 0,
        explain:
          'Without the pop, choices leak into sibling branches. After exploring [1] and [1, 2], the loop at the top level tries 2 next - but path still holds [1, 2], so it becomes [1, 2, 2] instead of [2].' },
      { kind: 'predict', lang: 'python',
        code: md`
          def combos(cands, target, reuse):
              out, path = [], []

              def go(start, rem):
                  if rem == 0:
                      out.append(path[:])
                      return
                  for i in range(start, len(cands)):
                      if cands[i] > rem:
                          break
                      path.append(cands[i])
                      go(i if reuse else i + 1, rem - cands[i])
                      path.pop()

              go(0, target)
              return out

          print(combos([1, 2, 3], 4, True))
          print(combos([1, 2, 3], 4, False))
        `,
        options: [
          '[[1, 1, 1, 1], [1, 1, 2], [1, 3], [2, 2]]\n[[1, 3]]',
          '[[1, 1, 1, 1], [1, 1, 2], [1, 3], [2, 2]]\n[[1, 3], [2, 2]]',
          '[[1, 1, 1, 1], [1, 1, 2], [1, 2, 1], [1, 3], [2, 2]]\n[[1, 3]]',
          '[[1, 3], [2, 2]]\n[[1, 3]]',
        ],
        answer: 0,
        explain:
          'With reuse, recursing on `i` lets 1 and 2 repeat. With `i + 1`, each number is used at most once, so [2, 2] is impossible and only [1, 3] remains. The start index also prevents reordered duplicates like [1, 2, 1].' },
      { kind: 'mcq', q: 'For 52. N-Queens II (count placements of n non-attacking queens, one per row), which check makes the backtracking fast?',
        options: [
          'Keep sets of used columns and both diagonals (r - c and r + c); skip any attacked square in O(1)',
          'Place all n queens, then check every pair',
          'Sort the rows first',
          'Memoise on the row number alone',
        ],
        answer: 0,
        explain:
          'Squares on the same "\\" diagonal share r - c; on the same "/" diagonal they share r + c. Three sets give an O(1) attack test, pruning a branch the moment a queen is attacked. Checking only complete boards explores n^n placements.' },
      { kind: 'mcq', q: 'What is the time to generate and store all subsets of n items?',
        options: ['O(n · 2^n)', 'O(2^n)', 'O(n!)', 'O(n²)'],
        answer: 0,
        explain:
          'There are 2^n subsets and copying one costs up to O(n) (n/2 on average). The output alone has about n · 2^(n-1) numbers, so nothing can beat O(n · 2^n).' },
      { kind: 'mcq', q: '17. Letter Combinations of a Phone Number with input "23" (3 letters per digit). How many results, and how deep does the recursion go?',
        options: ['9 results, depth 2', '6 results, depth 3', '9 results, depth 9', '8 results, depth 2'],
        answer: 0,
        explain:
          'One decision level per digit (depth 2), 3 choices at each: 3 × 3 = 9 leaves. In general 3^d to 4^d results for d digits.' },
      { kind: 'mcq', q: 'Why do many solutions share one `path` list with append/pop instead of calling `go(path + [x])`?',
        options: [
          'Both are correct; the shared list avoids allocating a new list at every call, at the price of needing the un-choose step',
          '`path + [x]` mutates the caller\'s list',
          'Only the shared list gives correct results',
          'It shrinks the search space',
        ],
        answer: 0,
        explain:
          '`path + [x]` builds a fresh list (an O(n) copy per call) and needs no undo, since nothing is shared. Append/pop reuses one list for O(depth) memory. Same results, same search tree - a style and constant-factor choice.' },
      { kind: 'fill', q: 'In the generate-parentheses code, a ")" is allowed only while `closes < ____`. Type the variable name.',
        accept: ['opens'],
        explain:
          'You can only close a bracket that was opened. Allowing ")" while closes < n instead would generate invalid strings such as "())(()".' },
    ],
    exercise: { kind: 'exercise', id: 'p5-backtracking-test', lang: 'python',
      prompt: md`
        **79. Word Search.** \`board\` is a grid (list of lists) of single letters. Write \`exist(board, word)\` returning True if \`word\` can be traced through adjacent cells (up, down, left, right), using each cell at most once in that path.

        - \`word\` is non-empty.
        - The board must be **unchanged** when your function returns (tests check). If you mark cells as visited, restore them: choose / explore / un-choose.
      `,
      starter: md`
        def exist(board, word):
            # your code here
            return False
      `,
      solution: md`
        def exist(board, word):
            if not board or not board[0]:
                return False
            rows, cols = len(board), len(board[0])

            def go(r, c, k):
                if k == len(word):
                    return True
                if not (0 <= r < rows and 0 <= c < cols):
                    return False
                if board[r][c] != word[k]:
                    return False
                saved = board[r][c]
                board[r][c] = "#"                   # choose
                found = (go(r + 1, c, k + 1) or go(r - 1, c, k + 1)
                         or go(r, c + 1, k + 1) or go(r, c - 1, k + 1))
                board[r][c] = saved                 # un-choose
                return found

            return any(go(r, c, 0)
                       for r in range(rows) for c in range(cols))
      `,
      tests: [
        { name: 'finds words, including ones that turn corners', code: md`
          b = [list("CATS"), list("OXEN"), list("DOGE")]
          assert exist(b, "CAT") is True
          assert exist(b, "COD") is True
          assert exist(b, "TEN") is True
          assert exist(b, "CATSNEG") is True
        ` },
        { name: 'cannot reuse a cell', code: md`
          b = [list("CATS"), list("OXEN"), list("DOGE")]
          assert exist(b, "EXE") is False
          assert exist(b, "CATAC") is False
        ` },
        { name: 'single cell board', code: md`
          assert exist([["a"]], "a") is True
          assert exist([["a"]], "b") is False
          assert exist([["a"]], "aa") is False
        ` },
        { name: 'no diagonal moves', code: 'assert exist([list("ab"), list("cd")], "ad") is False' },
        { name: 'backtracks out of a dead end', code: md`
          b = [list("CAA"), list("AAA"), list("BCD")]
          assert exist(b, "AAB") is True
        ` },
        { name: 'word longer than the board', code: 'assert exist([list("ab")], "abab") is False' },
        { name: 'board is restored afterwards', code: md`
          b = [list("CATS"), list("OXEN"), list("DOGE")]
          before = [row[:] for row in b]
          exist(b, "CATSNEG")
          exist(b, "EXE")
          assert b == before, "board was left modified"
        ` },
        { name: 'many dead ends stay fast', code: md`
          b = [["a"] * 4 for _ in range(4)]
          assert exist(b, "aaaaaab") is False
          assert b == [["a"] * 4 for _ in range(4)]
        ` },
      ],
      hints: [
        'Try every cell as a starting point. From a cell, DFS to its neighbours, matching the word one letter at a time.',
        'A cell can\'t be reused within one path: mark it (for example overwrite it with "#") before exploring, and put the letter back afterwards.',
        'Write `go(r, c, k)`: True if k == len(word); False if out of bounds or `board[r][c] != word[k]`; otherwise mark, try the four neighbours with k + 1, restore, and return what you found.',
      ] },
  },
};

export default lesson;
