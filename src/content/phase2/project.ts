import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p2-project',
  title: 'Algorithms Toolkit',
  tagline: 'A tested, benchmarked Python package of the core interview patterns, with a CLI and a Big-O cheat sheet.',
  description: md`
    Build \`algokit\`, a Python package with clean implementations of every pattern from this phase:
    hashing, two pointers, sliding window, stacks and queues, binary search and recursion. Each function
    states its time and space complexity, a pytest suite hammers the edge cases, and a benchmark script
    *shows* Big-O happening on your machine.

    It doubles as your interview revision kit: when you solve a LeetCode problem in the app, the matching
    pattern lives here, tested, with a link back to the problem.

    \`\`\`text
    algorithms-toolkit/
      algokit/
        __init__.py
        hashing.py         two_sum, group_anagrams, ...
        two_pointers.py    is_palindrome, three_sum, ...
        sliding_window.py  longest_unique, min_subarray_len, ...
        stacks.py          is_valid_brackets, eval_rpn, ...
        binary_search.py   lower_bound, search_rotated, ...
        recursion.py       flatten, fib, can_split, ...
        cli.py
        __main__.py
      tests/
      benchmark.py
      README.md
      requirements-dev.txt
    \`\`\`

    \`\`\`bash
    $ python -m algokit list
    $ python -m algokit two-sum 9 2 7 11 15
    [0, 1]
    $ python -m algokit rpn 3 4 + 2 "*"
    14
    $ python benchmark.py
    \`\`\`

    > Reuse your lesson solutions as a starting point, but refactor them: type hints, docstrings,
    > input validation, and no hidden O(n) operations inside loops.
  `,
  stack: ['Python 3.11+', 'pytest', 'timeit', 'argparse', 'collections / bisect / functools', 'Git + GitHub'],
  skills: [
    'Implementing hashing, two-pointer, sliding-window, stack, binary-search and recursive patterns cleanly',
    'Stating time and space complexity and checking code against it',
    'Edge-case-driven testing with pytest (parametrize, raises)',
    'Differential testing: checking fast code against a brute-force reference on random inputs',
    'Benchmarking with timeit and reading growth ratios',
    'Building a CLI with argparse subcommands',
    'Documenting a project with a README and a complexity table',
  ],
  milestones: [
    { id: 'p2-m1', title: 'Set up the repo and package skeleton', detail: md`
      - Create a GitHub repo \`algorithms-toolkit\`, clone it, and make a virtual environment.
      - Add a \`.gitignore\` (\`.venv/\`, \`__pycache__/\`, \`.pytest_cache/\`).
      - Create the \`algokit/\` package with the empty modules shown above, a \`tests/\` folder, and a stub \`README.md\`.
      - Put \`pytest\` in \`requirements-dev.txt\` and install it.
      - Check that \`pytest\` runs (zero tests is fine) and commit: "Set up package skeleton".
    ` },
    { id: 'p2-m2', title: 'Hashing and two pointers', detail: md`
      In \`hashing.py\` and \`two_pointers.py\` implement, with type hints and a docstring that states the complexity:

      - \`two_sum\`, \`group_anagrams\`, \`count_subarrays_with_sum\`, \`longest_consecutive\`
      - \`is_palindrome\`, \`pair_sum_sorted\`, \`dedupe_sorted\` (in place, returns k), \`three_sum\`

      \`\`\`python
      def two_sum(nums: list[int], target: int) -> list[int] | None:
          """Indexes [i, j] with nums[i] + nums[j] == target.

          Time O(n), space O(n): one pass with a value -> index dict.
          """
      \`\`\`

      Test each function with \`pytest.mark.parametrize\`, so adding an edge case is one line:

      \`\`\`python
      @pytest.mark.parametrize("nums, target, expected", [
          ([2, 7, 11, 15], 9, [0, 1]),
          ([3, 3], 6, [0, 1]),         # duplicates
          ([-4, 0, 9, 4], 0, [0, 3]),  # negatives
          ([], 5, None),               # empty
          ([5], 10, None),             # single element
      ])
      def test_two_sum(nums, target, expected):
          assert two_sum(nums, target) == expected
      \`\`\`
    ` },
    { id: 'p2-m3', title: 'Sliding window and stacks', detail: md`
      In \`sliding_window.py\` and \`stacks.py\` implement:

      - \`max_window_sum(nums, k)\`, \`longest_unique_substring(s)\`, \`min_subarray_len(target, nums)\`, \`longest_k_distinct(s, k)\`
      - \`is_valid_brackets(s)\`, \`eval_rpn(tokens)\`, \`next_greater(nums)\`, \`days_until_warmer(temps)\`

      Decide what invalid input means and test it: \`max_window_sum\` with \`k > len(nums)\` or \`k <= 0\`
      should raise \`ValueError\` with a helpful message, and so should \`eval_rpn\` on a malformed expression
      such as \`["3", "+"]\` (use \`pytest.raises(ValueError, match=...)\`). Write the window invariant as a
      comment above each sliding-window loop.
    ` },
    { id: 'p2-m4', title: 'Binary search and recursion, checked against brute force', detail: md`
      In \`binary_search.py\` and \`recursion.py\` implement \`lower_bound\`, \`search_range\`, \`search_rotated\`,
      \`int_sqrt\`, \`flatten\`, \`fib\` (memoized with \`functools.cache\`) and \`can_split\`. Write the binary
      searches by hand.

      Fast code is easy to get subtly wrong, so compare it with an obviously correct slow version on hundreds of
      small random inputs. This **differential testing** is how professionals test tricky algorithms:

      \`\`\`python
      import random
      from bisect import bisect_left
      from algokit.binary_search import lower_bound

      def test_lower_bound_matches_bisect():
          rng = random.Random(42)  # seeded: reproducible
          for _ in range(500):
              size = rng.randint(0, 15)
              nums = sorted(rng.choices(range(-20, 20), k=size))
              target = rng.randint(-25, 25)
              expected = bisect_left(nums, target)
              assert lower_bound(nums, target) == expected
      \`\`\`

      Do the same for at least two more functions (e.g. \`search_rotated\` vs \`list.index\`, \`three_sum\` vs
      \`itertools.combinations\`).
    ` },
    { id: 'p2-m5', title: 'benchmark.py: watch Big-O happen', detail: md`
      Write \`benchmark.py\` using \`timeit\`. For each comparison, time both versions on **doubling** input sizes
      and print the growth ratio between rows: about 2x per doubling means O(n), about 4x means O(n^2).

      \`\`\`python
      from timeit import timeit

      def table(name, fn, sizes, number=5):
          print(f"\n{name}")
          prev = None
          for n in sizes:
              data = list(range(n))  # no duplicates: worst case
              t = timeit(lambda: fn(data), number=number) / number
              ratio = f"{t / prev:5.1f}x" if prev else "     -"
              print(f"  n={n:>7}  {t * 1000:9.3f} ms  {ratio}")
              prev = t
      \`\`\`

      Include at least three comparisons:

      - membership: \`x in list\` vs \`x in set\`
      - \`has_duplicate\`: nested loops (O(n^2)) vs a seen-set (O(n))
      - building a sequence: \`insert(0, x)\` vs \`append\` + reverse (or string \`+=\` vs \`"".join\`)

      Keep the O(n^2) sizes small enough that the whole script finishes in under a minute, and paste a sample run
      into the README with two sentences on what it shows.
    ` },
    { id: 'p2-m6', title: 'A small CLI', detail: md`
      In \`cli.py\` build an argparse parser with subcommands, and call \`main()\` from \`__main__.py\`:

      \`\`\`bash
      $ python -m algokit list
      two-sum          hashing        O(n) time, O(n) space
      longest-unique   sliding window O(n) time, O(k) space
      ...
      $ python -m algokit palindrome "Was it a car or a cat I saw?"
      True
      $ python -m algokit rpn 3 +
      error: invalid RPN expression: '+' needs two operands
      \`\`\`

      - At least four algorithm subcommands plus \`list\`. Keep the CLI thin: parse, call the library, print.
      - Catch \`ValueError\` at this layer only: print the message to stderr and exit with status 1.
      - Test it by calling \`main(["two-sum", "9", "2", "7"])\` and reading the output with pytest's \`capsys\`.
    ` },
    { id: 'p2-m7', title: 'README with a Big-O table, then publish', detail: md`
      The README is what a reviewer reads first. Include:

      - one paragraph on what the toolkit is, then setup, test, benchmark and CLI instructions;
      - a **Big-O table** with a row per function:

      | Function | Pattern | Time | Space | Practise |
      |---|---|---|---|---|
      | \`two_sum\` | complement lookup | O(n) | O(n) | [1. Two Sum](https://leetcode.com/problems/two-sum/) |
      | \`longest_unique_substring\` | variable window | O(n) | O(k) | [3. Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) |
      | \`is_valid_brackets\` | stack | O(n) | O(n) | [20. Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) |
      | \`lower_bound\` | binary search | O(log n) | O(1) | [35. Search Insert Position](https://leetcode.com/problems/search-insert-position/) |

      - your benchmark output, and what it shows;
      - format with \`black\` or \`ruff format\`, remove debug prints, review your commit history, and push.
    ` },
  ],
  acceptance: [
    'The `algokit` package contains at least 18 functions across six modules (hashing, two pointers, sliding window, stacks, binary search, recursion), each with type hints and a docstring stating its time and space complexity.',
    'Each function meets its stated complexity: no hidden O(n) work inside loops (list `in`, `pop(0)`, `insert(0, ...)`, slicing, string `+=`) where O(n) is promised, and recursive functions pass indexes instead of slices.',
    'A pytest suite of at least 40 tests passes from a fresh clone (`pip install -r requirements-dev.txt && pytest`), covering empty input, a single element, duplicates, negatives and not-found cases for every function.',
    'At least three functions are tested against a brute-force reference implementation on seeded random inputs.',
    'Invalid input (e.g. `k <= 0` for a window, a malformed RPN expression) raises `ValueError` with a message that explains the problem, and tests cover it with `pytest.raises`.',
    '`python benchmark.py` finishes in under a minute and prints timing tables over doubling input sizes for at least three comparisons, with growth ratios that match the Big-O predictions (about 2x for O(n), about 4x for O(n^2)).',
    '`python -m algokit --help` lists the subcommands; `list` prints every algorithm with its complexity; at least four algorithm subcommands work from the command line; bad input prints a helpful error to stderr and exits with status 1.',
    'The README has a Big-O table (function, pattern, time, space, LeetCode link), setup/test/benchmark/CLI instructions, and a sample benchmark run with a short interpretation.',
    'Code is formatted with black or ruff, has no leftover debug prints, and the repo has a .gitignore and a history of small, descriptive commits.',
  ],
  stretch: [
    'Add a GitHub Actions workflow that runs pytest on every push, and show its status badge in the README.',
    'Plot the benchmark results with matplotlib on log-log axes (the slope of each line reveals the exponent) and embed the image in the README.',
    'Add property-based tests with `hypothesis`, e.g. every `three_sum` triplet sums to zero, is sorted, and appears once.',
    'Keep growing it as you practise: 155. Min Stack as a class, 76. Minimum Window Substring, 162. Find Peak Element - each with tests and a README row.',
    'Package it with `pyproject.toml` and a console-script entry point so `pip install -e .` gives you an `algokit` command.',
  ],
};

export default project;
