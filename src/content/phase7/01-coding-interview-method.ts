import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p7-interview-method',
  title: 'The coding interview method',
  minutes: 17,
  summary:
    'Know what interviewers actually score, run a repeatable 7-step framework out loud, use hints well, and manage 45 minutes.',
  blocks: [
    { kind: 'text', md: md`
      ## What a coding interview really is
      A typical round is 45 minutes: a few minutes of intros, one medium problem (sometimes two
      easier ones), and 5 minutes for your questions. You type in a shared editor - often one that
      **can't run your code** - while an engineer watches and takes notes.

      Those notes feed a written rubric. At most companies it has four areas:

      | Area | What they look for |
      |---|---|
      | Problem solving | Clarifies, compares approaches, analyses Big-O |
      | Communication | Explains thinking, listens, uses hints |
      | Coding | Correct, readable code with good names |
      | Testing | Traces examples, finds own bugs, edge cases |
    ` },
    { kind: 'text', md: md`
      > Honest truth: a correct, reasonably efficient solution still matters most. But interviewers
      > can only score what they can *see*. Two candidates with identical code often get different
      > results - the one whose reasoning was visible gets the "hire".
    ` },
    { kind: 'mcq', q: 'Two candidates both finish with working O(n) code. Who most likely scores higher?',
      options: [
        'A: coded silently and quickly, then said "done"',
        'B: asked two clarifying questions, explained a brute force, took one hint, then traced a test and fixed a bug they found',
        'They score the same - only the final code is graded',
        'A, because needing a hint is an automatic fail',
      ],
      answer: 1,
      explain:
        'Final code is one of four rubric areas. B produced evidence for all four: problem solving, communication, coding and testing. A hint used well costs little; it is a normal part of the format. A left the interviewer with almost nothing to write down.' },
    { kind: 'text', md: md`
      ## The framework
      Use the same 7 steps every time, so nerves don't decide what you do next:

      1. **Clarify** the problem and constraints.
      2. **Examples**: work 2-3 small cases by hand, including an edge case.
      3. **Brute force** + its Big-O - say it, even if it's slow.
      4. **Optimise**: find the repeated work and remove it.
      5. **Code** the agreed approach.
      6. **Test by hand**: trace an example, then the edge cases.
      7. **Complexity**: state final time and space.

      Let's run it on a warm-up: *"Given a list of meetings \`[start, end]\`, return True if any two overlap."*
    ` },
    { kind: 'text', md: md`
      ### 1. Clarify
      Ask about anything that changes the answer:
      - Is the input sorted? *(No.)*
      - Do \`[1, 3]\` and \`[3, 5]\` overlap? *(No - one ends as the next starts.)*
      - How many meetings? *(Up to 100,000.)* Empty list? *(Return False.)*

      > Size sets the target. With 100,000 items, checking every pair is ~5 billion comparisons -
      > too slow. Aim for O(n log n) or better.
    ` },
    { kind: 'mcq', q: 'For "merge all overlapping intervals", which clarifying question changes your code the most?',
      options: [
        'Which programming language do you prefer?',
        'Should touching intervals like [1, 2] and [2, 3] be merged?',
        'Is this a real production problem?',
        'Am I allowed to use a for loop?',
      ],
      answer: 1,
      explain:
        'Touching intervals decide between `<=` and `<` in your overlap check - exactly where off-by-one bugs live. The language is usually your choice, and the other questions spend time without changing the solution.' },
    { kind: 'text', md: md`
      ### 2-4. Examples, brute force, optimise
      Examples: \`[[1, 3], [3, 5]] -> False\`, \`[[1, 4], [2, 3]] -> True\`, \`[] -> False\`.

      Brute force: compare every pair, O(n²). Say it, then look for wasted work: most pairs can't
      possibly overlap. **Sorted by start time, any overlap must show up between neighbours** - so
      sort, then one pass: O(n log n).

      > You usually don't *code* the brute force. Stating it proves you can always produce
      > something, and gives you a baseline to beat.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def has_conflict(meetings):
          ordered = sorted(meetings)  # by start, then end
          for i in range(1, len(ordered)):
              prev_end = ordered[i - 1][1]
              if ordered[i][0] < prev_end:
                  return True
          return False

      print(has_conflict([[1, 4], [2, 3]]))
      print(has_conflict([]))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def has_conflict(meetings):
            ordered = sorted(meetings)
            for i in range(1, len(ordered)):
                if ordered[i][0] < ordered[i - 1][1]:
                    return True
            return False

        print(has_conflict([[3, 5], [1, 3]]))
        print(has_conflict([[5, 6], [1, 4], [2, 3]]))
      `,
      options: ['False\nTrue', 'True\nTrue', 'False\nFalse', 'True\nFalse'],
      answer: 0,
      explain:
        'The first sorts to [[1, 3], [3, 5]]: is 3 < 3? No - touching is not overlapping, exactly as clarified. The second sorts to [[1, 4], [2, 3], [5, 6]]: 2 < 4, so True. "Only check neighbours" is only safe because of the sort: after sorting by start, any overlap must appear between two adjacent meetings.' },
    { kind: 'text', md: md`
      ## Think out loud
      Narrate **decisions**, not keystrokes. "I'm sorting first so overlaps become neighbours" beats
      "now I'm typing a for loop".

      - "Let me restate the problem to check I've got it..."
      - "Brute force is O(n²). I think we can do better, because..."
      - "I'll assume the input fits in memory - is that OK?"
      - "Can I take 30 seconds to think quietly?" - totally fine, as long as you *say* it.
    ` },
    { kind: 'mcq', q: "You've been typing in silence for three minutes and the interviewer looks unsure. Best move?",
      options: [
        'Keep going - talking slows you down',
        'Pause, say in one sentence what the code does so far and what comes next, then continue',
        'Delete everything and start over',
        'Ask the interviewer to look away while you code',
      ],
      answer: 1,
      explain:
        'A one-sentence checkpoint lets the interviewer follow you (and correct you early if you are heading the wrong way). Silence forces them to guess, and a confused interviewer cannot give you credit for good reasoning.' },
    { kind: 'text', md: md`
      ## Hints and getting stuck
      Hints are part of the format, not a fail. What's scored is how you **use** one: repeat it back,
      connect it to the problem, and run with it.

      When stuck, follow a routine instead of panicking:
      - Solve a small example **by hand** and notice what your brain does.
      - Run through the toolbox: hash map? sort? two pointers? heap? (next lesson)
      - Simplify: solve it for sorted input, or for k = 1, then generalise.
      - No better idea ~15 minutes in? Say so and **code the brute force**. Working slow code beats
        unfinished clever code.
    ` },
    { kind: 'mcq', q: 'The interviewer asks: "What if the input were sorted?" What are they most likely doing?',
      options: [
        'Changing the problem to make it harder',
        'Giving a hint: sorting (or a sorted-input technique) is probably the key',
        'Checking whether you know what "sorted" means',
        'Signalling that you have already failed',
      ],
      answer: 1,
      explain:
        'Interviewers rarely ask idle questions mid-problem. "What if it were sorted?" usually means "consider sorting it, or a technique that needs sorted data like two pointers or binary search". Say "Good point - if I sort first, then..." and build on it.' },
    { kind: 'text', md: md`
      ## Test by hand, then state complexity
      Before saying "done", **trace** your code on a small example, line by line, writing variable
      values in a comment. Then check edges: empty, one item, duplicates, all equal, negatives, and
      the boundary you clarified.

      Finding your own bug here is a **positive** signal. Letting the interviewer find it is not.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def group_runs(nums):
            runs, cur = [], [nums[0]]
            for x in nums[1:]:
                if x == cur[-1] + 1:
                    cur.append(x)
                else:
                    runs.append(cur)
                    cur = [x]
            return runs

        print(group_runs([1, 2, 3, 7, 8]))
      `,
      options: ['[[1, 2, 3], [7, 8]]', '[[1, 2, 3]]', '[[1, 2, 3, 7, 8]]', '[[7, 8]]'],
      answer: 1,
      explain:
        'A run is only appended when a *new* run starts, so the last run [7, 8] is still sitting in `cur` when the loop ends. "Forgot to flush the final group" is one of the most common interview bugs, and a one-example trace catches it. (Also: `nums[0]` crashes on an empty list - another edge to check.)' },
    { kind: 'text', md: md`
      ## Managing 45 minutes
      | Minutes | Do |
      |---|---|
      | 0-5 | Intros (have a 30-second version ready) |
      | 5-10 | Clarify + examples |
      | 10-15 | Brute force, optimise, agree on approach |
      | 15-35 | Code |
      | 35-40 | Test by hand, fix, state complexity |
      | 40-45 | Your questions for them |

      Get a nod **before** coding: "Does that approach sound good, or should I aim for better?"
      It stops you spending 20 minutes on the wrong idea.
    ` },
    { kind: 'fill', q: 'You sort n intervals, then do one pass over them. What is the overall time complexity in Big-O?',
      accept: ['O(n log n)', 'O(nlogn)', 'O(n logn)', 'O(n log(n))', 'O(N log N)', 'O(n * log n)', 'O(n*log n)', 'O(n*logn)', 'n log n', 'nlogn'],
      placeholder: 'O(...)',
      explain:
        'Sorting is O(n log n), the pass is O(n), and the larger term wins: O(n log n + n) = O(n log n). Say both parts out loud, then the total - that is the "complexity" step of the framework.' },
    { kind: 'exercise', id: 'p7-interview-method-ex', lang: 'python',
      prompt: md`
        Run the framework on a classic (a close cousin of LeetCode 56. Merge Intervals).

        Write \`merge_intervals(intervals)\`: given \`[start, end]\` pairs (start <= end) in any order,
        return a **new** list where all overlapping intervals are merged, sorted by start.

        Answers to your clarifying questions:
        - Touching intervals merge: \`[1, 3]\` and \`[3, 5]\` become \`[1, 5]\`.
        - Return lists \`[start, end]\`. Empty input returns \`[]\`.
        - **Don't modify** the input list or the lists inside it.

        First write your brute force and better idea (with Big-O) as comments. The tests also
        compare you against a slow reference on 200 random inputs.
      `,
      starter: md`
        def merge_intervals(intervals):
            # Brute force + Big-O:
            # Better idea + Big-O:
            return intervals
      `,
      solution: md`
        def merge_intervals(intervals):
            # Brute force: keep merging any overlapping pair
            # until nothing changes - O(n^2) or worse.
            # Better: sort by start, one pass - O(n log n).
            merged = []
            for start, end in sorted(intervals):
                if merged and start <= merged[-1][1]:
                    merged[-1][1] = max(merged[-1][1], end)
                else:
                    merged.append([start, end])  # a new list
            return merged
      `,
      tests: [
        { name: 'merges an overlapping pair', code: 'assert merge_intervals([[1, 3], [2, 6], [8, 10]]) == [[1, 6], [8, 10]]' },
        { name: 'handles unsorted input', code: 'assert merge_intervals([[8, 10], [1, 3], [2, 6]]) == [[1, 6], [8, 10]]' },
        { name: 'touching intervals merge', code: 'assert merge_intervals([[3, 5], [1, 3]]) == [[1, 5]]' },
        { name: 'nested intervals do not shrink the end', code: md`
          got = merge_intervals([[1, 10], [2, 3], [4, 5]])
          assert got == [[1, 10]], f"got {got} - use max() for the end"
        ` },
        { name: 'empty and single interval', code: md`
          assert merge_intervals([]) == []
          assert merge_intervals([[4, 7]]) == [[4, 7]]
        ` },
        { name: 'a chain collapses into one', code: 'assert merge_intervals([[1, 2], [2, 3], [3, 4], [4, 5]]) == [[1, 5]]' },
        { name: 'negatives and zero-length intervals', code: 'assert merge_intervals([[-5, -1], [0, 0], [-2, 0]]) == [[-5, 0]]' },
        { name: 'separate intervals stay separate', code: 'assert merge_intervals([[7, 8], [1, 2], [4, 5]]) == [[1, 2], [4, 5], [7, 8]]' },
        { name: 'does not modify the input', code: md`
          data = [[2, 6], [1, 3], [8, 9]]
          snapshot = [list(p) for p in data]
          merge_intervals(data)
          assert data == snapshot, f"input changed to {data}"
        ` },
        { name: 'matches a slow reference on 200 random inputs', code: md`
          import random

          def _slow(ivs):
              res = [list(p) for p in ivs]
              changed = True
              while changed:
                  changed = False
                  for i in range(len(res)):
                      for j in range(i + 1, len(res)):
                          a, b = res[i], res[j]
                          if a[0] <= b[1] and b[0] <= a[1]:
                              res[i] = [min(a[0], b[0]), max(a[1], b[1])]
                              res.pop(j)
                              changed = True
                              break
                      if changed:
                          break
              return sorted(res)

          rng = random.Random(7)
          for _ in range(200):
              ivs = []
              for _ in range(rng.randint(0, 8)):
                  s = rng.randint(0, 20)
                  ivs.append([s, s + rng.randint(0, 5)])
              expected = _slow(ivs)
              got = merge_intervals(ivs)
              assert got == expected, f"{ivs} -> {got}, expected {expected}"
        ` },
      ],
      hints: [
        'From the clarify step: touching counts as overlapping, so your comparison is `<=`. Which ordering puts overlapping intervals next to each other?',
        'Sort by start with `sorted(intervals)` (a new list). Walk through it keeping a `merged` list, comparing each interval with `merged[-1]`.',
        'If `start <= merged[-1][1]`, extend the end with `max(...)` so a nested interval cannot shrink it. Otherwise append a NEW list `[start, end]` - appending the original inner list lets later merges change the input.',
      ] },
  ],
  cards: [
    { front: 'The four areas of a typical coding-interview rubric?', back: 'Problem solving, communication, coding quality, and testing/verification.' },
    { front: 'The 7-step framework?', back: 'Clarify, examples, brute force + Big-O, optimise, code, test by hand, state complexity.' },
    { front: 'Why say the brute force out loud?', back: 'It proves you can always solve it, gives a baseline Big-O to beat, and shows the repeated work to optimise.' },
    { front: 'No optimal idea 15 minutes in?', back: 'Say so and code the brute force cleanly - working code beats unfinished clever code. Keep thinking about improvements out loud.' },
    { front: 'How do you use a hint well?', back: 'Repeat it back, connect it to the problem ("so if I sort first..."), and act on it. Hints are normal, not a fail.' },
    { front: 'n up to 10^5: which complexities fit?', back: 'O(n log n) or O(n). O(n²) is about 10^10 operations - too slow.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'The constraints say n <= 100,000. What should you aim for?',
        options: [
          'O(n²) - check every pair',
          'O(n log n) or O(n) - e.g. sort-then-scan or hashing',
          'O(2^n) - try every subset',
          'Anything; constraints are decoration',
        ],
        answer: 1,
        explain:
          'Constraints are a hint about the intended solution. 10^5 squared is 10^10 steps - far too slow - while n log n is about 1.7 million. Subsets are hopeless beyond ~20 items.' },
      { kind: 'predict', lang: 'python',
        code: md`
          data = [[1, 3], [2, 6]]
          merged = [data[0]]
          merged[-1][1] = max(merged[-1][1], data[1][1])
          print(merged)
          print(data)
        `,
        options: [
          '[[1, 6]]\n[[1, 3], [2, 6]]',
          '[[1, 6]]\n[[1, 6], [2, 6]]',
          '[[1, 3]]\n[[1, 3], [2, 6]]',
          '[[1, 6], [2, 6]]\n[[1, 6], [2, 6]]',
        ],
        answer: 1,
        explain:
          '`merged = [data[0]]` stores a reference to the same inner list, so updating the end through `merged` also changes `data`. In an interview, append a copy (`[start, end]`) - and say why.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def max_gap(nums):
              nums = sorted(nums)
              best = 0
              for i in range(len(nums) - 1):
                  best = max(best, nums[i + 1] - nums[i])
              return best

          print(max_gap([9, 1, 5]))
          print(max_gap([7]))
          print(max_gap([]))
        `,
        options: ['4\n0\n0', '8\n0\n0', '4\n0\nIndexError', '4\nIndexError\nIndexError'],
        answer: 0,
        explain:
          'Sorted: [1, 5, 9], gaps 4 and 4. For [7], `range(0)` is empty; for [], `range(-1)` is also empty - no error, just 0. Tracing edge cases (instead of guessing) is how you know your code is safe.' },
      { kind: 'mcq', q: 'You finish coding at minute 37. The interviewer says nothing. Best next move?',
        options: [
          'Say "I think it works" and wait',
          'Trace one normal example line by line, then check empty / one item / the boundary, then state time and space',
          'Start writing a completely different solution',
          'Ask how you are doing so far',
        ],
        answer: 1,
        explain:
          'Unprompted testing is exactly what the "testing" rubric area rewards, and catching your own bug looks great. Silence after "done" leaves that whole area blank.' },
      { kind: 'mcq', q: 'For merge intervals with arbitrary integers, the interviewer asks "Can you beat O(n log n)?" Best answer?',
        options: [
          '"No." and stop',
          '"Sorting dominates, and in general we need the intervals in order, so I don\'t think so - unless the values are small integers, where bucketing by value could give O(n + range). Is that the case here?"',
          'Claim an O(n) solution and hope they do not check',
          '"Yes, with a hash set" without explaining how',
        ],
        answer: 1,
        explain:
          'Sometimes the honest answer is "probably not, and here is why". Reasoning about what dominates the cost, and asking about a constraint that could change it, shows real problem-solving. Bluffing is easy to spot.' },
      { kind: 'mcq', q: 'Which is the WORST way to handle being stuck?',
        options: [
          'Work a small example by hand, out loud',
          'Say "A hash map or sorting might help - let me see which removes the repeated work"',
          'Go silent for eight minutes hoping for inspiration',
          'Propose the brute force and start coding it',
        ],
        answer: 2,
        explain:
          'Long silence gives the interviewer nothing to score and no chance to help. Every other option keeps you visibly solving the problem.' },
      { kind: 'fill', q: 'Big-O time for comparing every pair of n items?',
        accept: ['O(n^2)', 'O(n²)', 'O(n**2)', 'O(n*n)', 'O(N^2)', 'O(n ^ 2)', 'n^2', 'n²'],
        placeholder: 'O(...)',
        explain: 'There are n(n-1)/2 pairs, which grows like n². Saying "the brute force is O(n²), so for n = 10^5 that is too slow" connects Big-O to the constraints.' },
      { kind: 'mcq', q: 'Extra space of the merge solution (`sorted()` copy plus the output list)?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        answer: 2,
        explain:
          '`sorted()` builds a new list of n items and the output can hold n intervals: O(n). Adding "O(1) extra if we may sort in place and do not count the output" shows nuance interviewers like.' },
    ],
    exercise: { kind: 'exercise', id: 'p7-interview-method-test', lang: 'python',
      prompt: md`
        A scheduling feature: everyone's busy blocks for one day come as one list of \`[start, end]\`
        minutes - any order, overlapping, possibly reaching outside the working day.

        Write \`free_slots(busy, day_start, day_end, min_length)\`: return the free \`[start, end]\` gaps
        inside \`[day_start, day_end]\`, sorted, keeping only gaps with \`end - start >= min_length\`
        (\`min_length >= 1\`).

        - Busy blocks that touch leave no gap between them.
        - Parts of busy blocks outside the day are ignored.
        - Don't modify the input.
      `,
      starter: md`
        def free_slots(busy, day_start, day_end, min_length):
            return []
      `,
      solution: md`
        def free_slots(busy, day_start, day_end, min_length):
            free = []
            cursor = day_start  # earliest time not known busy
            for start, end in sorted(busy):
                start = max(start, day_start)
                end = min(end, day_end)
                if start >= end:
                    continue  # outside the day
                if start - cursor >= min_length:
                    free.append([cursor, start])
                cursor = max(cursor, end)
            if day_end - cursor >= min_length:
                free.append([cursor, day_end])
            return free
      `,
      tests: [
        { name: 'gaps around two meetings', code: md`
          got = free_slots([[540, 600], [660, 720]], 480, 1020, 30)
          assert got == [[480, 540], [600, 660], [720, 1020]], got
        ` },
        { name: 'unsorted, overlapping blocks from several people', code: md`
          got = free_slots([[600, 700], [540, 620], [650, 660]], 540, 720, 1)
          assert got == [[700, 720]], got
        ` },
        { name: 'touching blocks leave no gap', code: 'assert free_slots([[540, 600], [600, 660]], 540, 660, 1) == []' },
        { name: 'drops gaps shorter than min_length, keeps exact ones', code: md`
          got = free_slots([[540, 600], [610, 700]], 540, 730, 30)
          assert got == [[700, 730]], got
        ` },
        { name: 'clips blocks that stick out of the day', code: md`
          got = free_slots([[400, 560], [1000, 1200]], 480, 1020, 1)
          assert got == [[560, 1000]], got
        ` },
        { name: 'ignores blocks entirely outside the day', code: md`
          got = free_slots([[0, 100], [2000, 2100]], 480, 1020, 1)
          assert got == [[480, 1020]], got
        ` },
        { name: 'no busy blocks and fully busy day', code: md`
          assert free_slots([], 480, 1020, 60) == [[480, 1020]]
          assert free_slots([[0, 2000]], 480, 1020, 1) == []
        ` },
        { name: 'a nested block does not move the cursor back', code: md`
          got = free_slots([[540, 700], [560, 580]], 540, 720, 1)
          assert got == [[700, 720]], f"got {got} - keep the cursor at max(cursor, end)"
        ` },
        { name: 'does not modify the input', code: md`
          data = [[600, 700], [540, 620]]
          free_slots(data, 540, 720, 1)
          assert data == [[600, 700], [540, 620]], data
        ` },
      ],
      hints: [
        'This is merge intervals in disguise: sort the busy blocks and sweep left to right with a "cursor" = the earliest minute not yet known to be busy.',
        'For each block, first clip it to the day with max/min and skip it if nothing is left. If its start is at least `min_length` after the cursor, record `[cursor, start]`. Then `cursor = max(cursor, end)`.',
        'After the loop, check the final gap from the cursor to `day_end` - the same "flush the last group" bug from the lesson.',
      ] },
  },
};

export default lesson;
