import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p0-debugging-method',
  title: 'Debugging like a scientist',
  minutes: 14,
  summary: 'A repeatable method for finding bugs: evidence, hypothesis, localize, test one change, generalize.',
  blocks: [
    { kind: 'text', md: md`
      ## Stop guessing
      The beginner's debugging loop is: change something, run, change something else, run...
      It feels busy but it is random search. Professionals use the **scientific method**:

      1. **Observe**: read the evidence - the error, the wrong output, the input that triggers it.
      2. **Hypothesize**: "I think \`total\` is wrong after the loop because ..."
      3. **Localize**: find the exact line where reality departs from your expectation.
      4. **Test one change**: fix one thing, rerun, confirm the hypothesis.
      5. **Generalize**: what *kind* of bug was it? Where else could it hide? Add a test.
    ` },
    { kind: 'text', md: md`
      ## Step 1: read the evidence
      Write down three things: **input**, **expected output**, **actual output**. Half of all bugs
      are solved here, because writing it down exposes a wrong assumption.
      If there is a traceback, read it bottom up (error type, then line number).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        prices = [5, 10, 20]
        total = 0
        for p in prices:
            total = total + prices[0]
        print(total)
      `,
      options: ['35', '15', '20', '5'],
      answer: 1,
      explain: 'Expected 35, actual 15: the loop adds `prices[0]` (5) three times instead of `p`. A classic **wrong variable** bug - the code runs fine, it just reads the wrong name. Comparing expected vs actual (15 = 3 x 5) points straight at it.' },
    { kind: 'text', md: md`
      ## Step 3: localize
      Make the program show you its state. Add a temporary \`print\` with a label at the point you
      suspect, or set a breakpoint in the debugger. Check the value **against your hypothesis**.

      If you don't know where to look, **binary search the code**: check the state halfway through.
      Correct there? The bug is after. Wrong? It is before. Each check halves the search space.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def apply_discount(price, pct):
            new_price = price - price * pct / 100
            print("debug:", price, pct, new_price)
            return price

        print(apply_discount(50, 10))
      `,
      options: [
        'debug: 50 10 45.0\n45.0',
        'debug: 50 10 45.0\n50',
        '45.0',
        'debug: 50 10 45\n50',
      ],
      answer: 1,
      explain: 'The debug line proves the calculation is right (45.0 - note `/` always gives a float). So the bug is after it: the function returns `price` instead of `new_price`. One labeled print turned a vague "discount is broken" into a one-line fix.' },
    { kind: 'mcq', q: 'A 64-line function returns a wrong result. You check the state at the midpoint, then the midpoint of the half that is wrong, and so on. At most how many checks until you are down to one line?',
      options: ['64', '32', '6', '1'],
      answer: 2,
      explain: '64 -> 32 -> 16 -> 8 -> 4 -> 2 -> 1 is 6 halvings. That is why binary search beats reading line by line, and it is the same idea behind `git bisect` for finding the commit that broke something.' },
    { kind: 'text', md: md`
      ## Common bug classes (learn to recognize them)
      - **Off-by-one**: \`range(1, n)\` vs \`range(n)\`, \`<\` vs \`<=\`, \`[:n-1]\` vs \`[:n]\`.
      - **Wrong variable**: \`prices[0]\` instead of \`p\`, returning the input instead of the result.
      - **Mutation / aliasing**: a function changes a list the caller still needs.
      - **Return vs print**: the function prints the answer but returns \`None\`.
      - **Missed final step**: a loop that only records its result on a "change", so the last group is lost.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def add_bonus(scores):
            for i in range(len(scores)):
                scores[i] += 5
            return scores

        original = [70, 80]
        curved = add_bonus(original)
        print(original, curved)
      `,
      options: ['[70, 80] [75, 85]', '[75, 85] [75, 85]', '[70, 80] [70, 80]', '[75, 85] [80, 90]'],
      answer: 1,
      explain: 'The list is passed by reference: `scores` and `original` are the same object, so the function changed the caller\'s data. If the caller expected the original to survive, this is a **mutation** bug. Fix: build and return a new list.' },
    { kind: 'text', md: md`
      ## Steps 4 and 5: one change, then generalize
      Change **one** thing per run, so you know what fixed it. If the fix didn't work, undo it
      before trying the next idea - stacked guesses create new bugs.

      Once fixed, ask: *what class of bug was this, and where else could it be?* Search for the same
      pattern elsewhere, and add a test for the failing input so it never comes back.
    ` },
    { kind: 'mcq', q: 'Your fix works. What is the most valuable next step?',
      options: [
        'Delete the debug prints and move on immediately',
        'Add a test with the input that failed, remove debug prints, and look for the same pattern elsewhere',
        'Rewrite the whole function to be safe',
        'Add try/except around the function so it never crashes',
      ],
      answer: 1,
      explain: 'A regression test locks in the fix, and checking for the same bug class elsewhere often finds a second bug for free. Wrapping code in try/except hides symptoms instead of fixing causes.' },
    { kind: 'exercise', id: 'p0-debugging-method-ex', lang: 'python',
      prompt: md`
        \`longest_streak(days)\` should return the length of the longest run of consecutive
        \`True\` values (e.g. days you studied). The starter is **buggy**: run the tests, read the
        evidence, form a hypothesis, then fix it.

        Hint for the method: which inputs fail, and what do they have in common?
      `,
      starter: md`
        def longest_streak(days):
            best = 0
            current = 0
            for i in range(len(days) - 1):
                if days[i]:
                    current += 1
                else:
                    best = max(best, current)
                    current = 0
            return best
      `,
      solution: md`
        def longest_streak(days):
            best = 0
            current = 0
            for day in days:
                if day:
                    current += 1
                    best = max(best, current)
                else:
                    current = 0
            return best
      `,
      tests: [
        { name: 'streak in the middle', code: 'assert longest_streak([True, True, False, True]) == 2' },
        { name: 'streak at the end', code: md`
          r = longest_streak([False, True, True, True])
          assert r == 3, f"expected 3, got {r}"
        ` },
        { name: 'all True', code: md`
          r = longest_streak([True, True, True])
          assert r == 3, f"expected 3, got {r}"
        ` },
        { name: 'single True', code: md`
          r = longest_streak([True])
          assert r == 1, f"expected 1, got {r}"
        ` },
        { name: 'empty and all False', code: md`
          assert longest_streak([]) == 0
          assert longest_streak([False, False]) == 0
        ` },
      ],
      hints: [
        'The failing tests all have a streak that runs to the very last day. What does the loop do with the last element?',
        'Two bugs: range(len(days) - 1) skips the last day (off-by-one), and best is only updated when a False arrives (missed final step).',
        'Loop over every day and update best each time current grows, not only when the streak ends.',
      ] },
  ],
  cards: [
    { front: 'The five steps of the debugging method?', back: 'Observe the evidence, hypothesize, localize, test one change, generalize (+ add a test).' },
    { front: 'What three things should you write down first?', back: 'The input, the expected output, and the actual output.' },
    { front: 'How do you binary search for a bug?', back: 'Check the state at the midpoint; if correct, the bug is later, otherwise earlier. Repeat on that half.' },
    { front: 'Name four common bug classes.', back: 'Off-by-one, wrong variable, mutation/aliasing, return vs print (also: missed final step).' },
    { front: 'Why change only one thing per run?', back: 'So you know which change had which effect; stacked guesses hide causes and add new bugs.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def count_above(nums, limit):
              count = 0
              for i in range(1, len(nums)):
                  if nums[i] > limit:
                      count += 1
              return count

          print(count_above([9, 1, 9, 5], 5))
        `,
        options: ['2', '1', '3', '0'],
        answer: 1,
        explain: 'range(1, ...) skips index 0, so the first 9 is never checked; and `>` excludes the 5. Only nums[2] = 9 counts. Two classic off-by-one forms in one function.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def total(items):
              s = 0
              for x in items:
                  s += x
              print(s)

          result = total([1, 2, 3])
          print(result * 2 if result else "missing")
        `,
        options: ['6\n12', '6\nmissing', '12', 'missing'],
        answer: 1,
        explain: 'total prints 6 but returns None, so `result` is falsy and the expression gives "missing". Seeing the right number on screen is not the same as the function returning it.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def add_item(item, basket=[]):
              basket.append(item)
              return basket

          a = add_item("apple")
          b = add_item("pear")
          print(a, b)
        `,
        options: [
          "['apple'] ['pear']",
          "['apple', 'pear'] ['apple', 'pear']",
          "['apple'] ['apple', 'pear']",
          "['pear'] ['pear']",
        ],
        answer: 1,
        explain: 'The default list is created once, when `def` runs, and shared by every call. Both calls mutate and return the same list object, so a and b are aliases. Use `basket=None` and create a new list inside.' },
      { kind: 'mcq', q: 'A report shows wrong totals only for customers with exactly one order. What is the best first step?',
        options: [
          'Rewrite the report from scratch',
          'Reproduce with a minimal input (one customer, one order), compare expected vs actual, then trace that case',
          'Add print statements to every function in the codebase',
          'Wrap the total calculation in try/except',
        ],
        answer: 1,
        explain: 'The pattern "only when there is exactly one" is strong evidence (smells like off-by-one or a loop that skips the first/last item). A minimal reproduction makes tracing fast. Prints everywhere is unfocused; try/except hides wrong values that are not even exceptions.' },
      { kind: 'mcq', q: 'Which hypothesis is most useful?',
        options: [
          '"Something is wrong with the loop."',
          '"Python is miscalculating the average."',
          '"`count` is 1 too low after the loop because `range(1, n)` skips the first item - I expect it to be 4, not 3, on input A."',
          '"The bug is probably in a library."',
        ],
        answer: 2,
        explain: 'A good hypothesis is specific and testable: it names a variable, a place, a cause and a prediction you can check with one print. Blaming Python or libraries is almost never right for beginner code.' },
      { kind: 'mcq', q: 'Code worked at last week\'s commit and is broken now, with 40 commits in between. Which approach localizes it fastest?',
        options: [
          'Read all 40 diffs carefully',
          'Binary search the commits (git bisect): test the middle commit, keep the half that contains the break',
          'Revert all 40 commits',
          'Ask in the team chat who broke it',
        ],
        answer: 1,
        explain: 'Binary search works on history too: about 6 test runs (40 -> 20 -> 10 -> 5 -> 3 -> 2 -> 1) find the exact commit. `git bisect` automates it.' },
      { kind: 'predict', lang: 'python',
        code: md`
          # Spec: return the FIRST longest word
          words = ["cat", "a", "dog"]
          longest = words[0]
          for w in words:
              if len(w) >= len(longest):
                  longest = w
          print(longest)
        `,
        options: ['cat', 'dog', 'a', 'catdog'],
        answer: 1,
        explain: 'Trace it: "cat" >= "cat" (replace with itself), "a" is shorter, then "dog" ties at 3 and `>=` replaces it. The spec wanted the first longest, "cat" - a boundary bug (`>=` vs `>`) that only shows up on ties, so test ties explicitly.' },
    ],
    exercise: { kind: 'exercise', id: 'p0-debugging-method-test', lang: 'python',
      prompt: md`
        \`top_scores(scores, n)\` should return a **new** list of the \`n\` highest scores, highest
        first, without changing \`scores\`. It must accept a list or a tuple, and \`n\` larger than
        the number of scores just returns all of them.

        The starter has **three** bugs from different classes. Find and fix them all.
      `,
      starter: md`
        def top_scores(scores, n):
            scores.sort()
            scores.reverse()
            return scores[:n - 1]
      `,
      solution: md`
        def top_scores(scores, n):
            ordered = sorted(scores, reverse=True)
            return ordered[:n]
      `,
      tests: [
        { name: 'basic', code: md`
          r = top_scores([50, 90, 70, 80], 2)
          assert r == [90, 80], f"expected [90, 80], got {r}"
        ` },
        { name: 'does not modify the input', code: md`
          data = [50, 90, 70]
          top_scores(data, 2)
          assert data == [50, 90, 70], f"input changed to {data}"
        ` },
        { name: 'n = 0 gives empty list', code: md`
          r = top_scores([3, 1, 2], 0)
          assert r == [], f"expected [], got {r}"
        ` },
        { name: 'n larger than list', code: 'assert top_scores([1, 2], 5) == [2, 1]' },
        { name: 'ties are kept', code: 'assert top_scores([7, 9, 9, 1], 3) == [9, 9, 7]' },
        { name: 'works with a tuple', code: 'assert top_scores((3, 1, 2), 2) == [3, 2]' },
      ],
      hints: [
        'Run each failing test and write down expected vs actual. Which bug class does each failure point to?',
        'Bug classes here: mutation (sort() changes the caller\'s list), off-by-one (the slice), and an assumption about the input type (tuples have no .sort()).',
        'sorted(...) returns a new list from any iterable and accepts reverse=True; then slice [:n].',
      ] },
  },
};

export default lesson;
