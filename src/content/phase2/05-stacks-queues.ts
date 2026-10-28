import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-stacks-queues',
  title: 'Stacks and queues',
  minutes: 16,
  summary:
    'Lists as stacks, deque as a queue, bracket matching, evaluating RPN, the monotonic stack for "next greater", and why BFS needs a queue.',
  blocks: [
    { kind: 'text', md: md`
      ## Stack: last in, first out

      A **stack** only lets you touch the top: push an item on, pop the most recent one off. A Python list makes a great stack because its **end** is cheap:

      - push: \`stack.append(x)\` - O(1)
      - pop: \`stack.pop()\` - O(1), raises IndexError if empty
      - peek: \`stack[-1]\`
      - empty check: \`if not stack:\`

      You rely on one every day: Python's call stack (lesson 7). Others: undo history, the browser's back button, matching brackets.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        stack = []
        for x in [1, 2, 3]:
            stack.append(x)
        top = stack.pop()
        stack.append(4)
        print(top, stack, stack[-1])
      `,
      options: ['3 [1, 2, 4] 4', '1 [2, 3, 4] 4', '3 [1, 2, 3, 4] 4', '3 [4, 1, 2] 2'],
      answer: 0,
      explain: "`pop()` with no argument removes the last item pushed (3). The 4 then goes on top, so the stack is [1, 2, 4] and peeking with `[-1]` shows 4 without removing it." },

    { kind: 'text', md: md`
      ## Valid parentheses

      20. Valid Parentheses: every closer must match the **most recent** unmatched opener - and "most recent" is a stack's signature.

      Push openers. On a closer, the top of the stack must be its partner. At the end, nothing may be left open.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def is_valid(s):
            pairs = {")": "(", "]": "[", "}": "{"}
            stack = []
            for ch in s:
                if ch in pairs:
                    if not stack or stack.pop() != pairs[ch]:
                        return False
                else:
                    stack.append(ch)
            return not stack

        print(is_valid("([]{})"), is_valid("([)]"),
              is_valid("(("), is_valid(""))
      `,
      options: ['True False False True', 'True True False True', 'True False True True', 'True False False False'],
      answer: 0,
      explain: "In \"([)]\" the `)` arrives while `[` is on top: wrong partner. \"((\" never closes, so the stack isn't empty at the end - that's why we return `not stack` rather than True. The empty string is trivially balanced." },
    { kind: 'mcq', q: 'In `is_valid`, you delete the `not stack or` part. What happens on `is_valid("]")`?',
      options: [
        'IndexError: pop from empty list',
        'It returns True',
        'It returns False',
        'It loops forever',
      ],
      answer: 0,
      explain: "A closer with nothing open means the stack is empty, and `pop()` on an empty list raises IndexError. `not stack or ...` short-circuits: if the stack is empty it returns False before trying to pop. Always guard pops and peeks." },

    { kind: 'text', md: md`
      ## Reverse Polish Notation

      In RPN the operator comes **after** its operands: \`3 4 +\` means 3 + 4, and \`3 4 + 2 *\` means (3 + 4) * 2. No parentheses needed - calculators and compilers love it.

      Evaluate with a stack: a number is pushed; an operator pops two values and pushes the result. The **first** pop is the **right** operand: for \`10 3 -\` you pop 3, then 10, and compute 10 - 3 (150. Evaluate Reverse Polish Notation).
    ` },
    { kind: 'mcq', q: 'What does the RPN expression `6 2 3 + -` evaluate to?',
      options: ['1', '-1', '7', '11'],
      answer: 0,
      explain: "Push 6, 2, 3. `+` pops 3 and 2 and pushes 5: the stack is [6, 5]. `-` pops b = 5, then a = 6, and computes a - b = 1. Popping into the wrong variables gives 5 - 6 = -1." },
    { kind: 'predict', lang: 'python',
      code: md`
        print(7 // 2, -7 // 2, int(-7 / 2))
      `,
      options: ['3 -4 -3', '3 -3 -3', '3 -4 -4', '3.5 -3.5 -3'],
      answer: 0,
      explain: "`//` **floors** (rounds toward minus infinity), so -3.5 becomes -4. `int()` **truncates** toward zero, giving -3. Many problems (including 150) say division truncates toward zero, so use `int(a / b)`, not `a // b`, when signs can differ." },

    { kind: 'text', md: md`
      ## Queues: first in, first out

      A **queue** serves items in arrival order: print jobs, web requests, a rate limiter's recent hits. A list makes a poor queue: \`pop(0)\` shifts every other item, O(n).

      \`collections.deque\` (double-ended queue) is O(1) at **both** ends:

      - \`q.append(x)\` and \`q.popleft()\` - enqueue and dequeue
      - \`q.appendleft(x)\` and \`q.pop()\` - the other two ends
      - \`deque(maxlen=n)\` keeps only the newest n items
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import deque
        q = deque([1, 2])
        q.append(3)
        q.appendleft(0)
        first = q.popleft()
        last = q.pop()
        print(first, last, list(q))
      `,
      options: ['0 3 [1, 2]', '1 3 [0, 2]', '0 2 [1, 3]', '3 0 [1, 2]'],
      answer: 0,
      explain: "After the appends the deque is [0, 1, 2, 3]. `popleft()` takes 0 from the front and `pop()` takes 3 from the back, leaving [1, 2]. Every one of these operations is O(1)." },

    { kind: 'text', md: md`
      ## Monotonic stack: next greater element

      For each item, find the first item to its **right** that's bigger. Brute force checks every later item: O(n^2).

      Better: keep a stack of indexes still **waiting** for an answer. Their values never increase from bottom to top (a *monotonic* stack). When a new value arrives, it's the answer for every waiting index with a smaller value - pop them - and then it starts waiting too. Each index is pushed once and popped at most once: **O(n)**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def next_greater(nums):
            ans = [-1] * len(nums)
            stack = []  # indexes waiting for an answer
            for i, x in enumerate(nums):
                while stack and nums[stack[-1]] < x:
                    ans[stack.pop()] = x
                stack.append(i)
            return ans

        print(next_greater([2, 1, 2, 4, 3]))
      `,
      options: ['[4, 2, 4, -1, -1]', '[4, 2, 4, 4, -1]', '[2, 2, 4, -1, -1]', '[4, 4, 4, -1, -1]'],
      answer: 0,
      explain: "The second 2 answers the 1 but not the first 2: `<` is strict, so an equal value isn't greater (with `<=` you'd get [2, 2, 4, -1, -1]). The 4 then answers both waiting 2s. Nothing to the right beats 4 or 3, so they keep -1." },

    { kind: 'text', md: md`
      ## When you need a queue: BFS preview

      A queue processes things **in the order you discovered them**. That's breadth-first search (BFS): visit everything 1 step away, then 2 steps, and so on - so the first time you reach a node, you've found a path with the fewest steps.

      Swap the deque for a stack and the same loop explores depth-first instead. Graphs get their own lessons in Phase 7; here's the shape:
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import deque
        graph = {"A": ["B", "C"], "B": ["D"], "C": ["D", "E"],
                 "D": [], "E": []}
        seen = {"A"}
        q = deque(["A"])
        order = []
        while q:
            node = q.popleft()
            order.append(node)
            for nxt in graph[node]:
                if nxt not in seen:
                    seen.add(nxt)
                    q.append(nxt)
        print(order)
      `,
      options: [
        "['A', 'B', 'C', 'D', 'E']",
        "['A', 'B', 'D', 'C', 'E']",
        "['A', 'C', 'E', 'D', 'B']",
        "['A', 'B', 'C', 'D', 'D', 'E']",
      ],
      answer: 0,
      explain: "Level by level: A, then its neighbours B and C, then D and E. D is reached from both B and C but visited once, because nodes are marked `seen` when they're **queued**. With a stack (`pop()` instead of `popleft()`) you'd get the deep-first order A, C, E, D, B." },

    { kind: 'exercise', id: 'p2-stacks-queues-ex', lang: 'python',
      prompt: md`
        **Evaluate an RPN expression** (practise it as 150. Evaluate Reverse Polish Notation).

        A calculator app sends expressions as lists of tokens. Write \`eval_rpn(tokens)\` returning the integer result.

        - A token is an integer (possibly negative, like \`"-3"\`) or one of \`+ - * /\`.
        - Division truncates toward zero: \`7 / -2\` is \`-3\`.
        - Assume the expression is valid. O(n) time, O(n) space.
      `,
      starter: md`
        def eval_rpn(tokens):
            stack = []
            for tok in tokens:
                pass
            return stack[-1]
      `,
      solution: md`
        def eval_rpn(tokens):
            stack = []
            for tok in tokens:
                if tok in ("+", "-", "*", "/"):
                    b = stack.pop()  # right operand first
                    a = stack.pop()
                    if tok == "+":
                        stack.append(a + b)
                    elif tok == "-":
                        stack.append(a - b)
                    elif tok == "*":
                        stack.append(a * b)
                    else:
                        stack.append(int(a / b))
                else:
                    stack.append(int(tok))
            return stack[-1]
      `,
      tests: [
        { name: 'simple expression', code: 'assert eval_rpn(["3", "4", "+", "2", "*"]) == 14' },
        { name: 'subtraction order', code: 'assert eval_rpn(["10", "3", "-"]) == 7, f"got {eval_rpn([\'10\', \'3\', \'-\'])}"' },
        { name: 'division order', code: 'assert eval_rpn(["7", "2", "/"]) == 3, f"got {eval_rpn([\'7\', \'2\', \'/\'])}"' },
        { name: 'division truncates toward zero', code: md`
          r1 = eval_rpn(["7", "-2", "/"])
          r2 = eval_rpn(["-7", "2", "/"])
          assert r1 == -3 and r2 == -3, f"got {r1} and {r2} (expected -3: truncate, don't floor)"
          assert isinstance(r1, int), "result should be an int"
        ` },
        { name: 'negative number tokens', code: 'assert eval_rpn(["-3", "4", "*"]) == -12, f"got {eval_rpn([\'-3\', \'4\', \'*\'])}"' },
        { name: 'a single number', code: md`
          assert eval_rpn(["42"]) == 42
          assert eval_rpn(["-5"]) == -5
        ` },
        { name: 'longer expression', code: 'assert eval_rpn(["5", "1", "2", "+", "4", "*", "+", "3", "-"]) == 14' },
        { name: 'deeply nested', code: md`
          tokens = ["15", "7", "1", "1", "+", "-", "/", "3", "*",
                    "2", "1", "1", "+", "+", "-"]
          assert eval_rpn(tokens) == 5, f"got {eval_rpn(tokens)}"
        ` },
      ],
      hints: [
        'Numbers wait on a stack until an operator needs them; the final answer is the one value left.',
        'For an operator, pop b (the RIGHT operand) first, then a, and push a <op> b. Test for operators with tok in ("+", "-", "*", "/") so that "-3" counts as a number.',
        'For division use int(a / b), which truncates toward zero. a // b floors: -7 // 2 is -4.',
      ] },
  ],
  cards: [
    { front: 'Python stack operations and their cost?', back: 'push `append(x)`, pop `pop()`, peek `[-1]`, empty `not stack`. All O(1) at the end of a list.' },
    { front: 'Why does bracket matching need a stack?', back: 'Each closer must match the MOST RECENT unmatched opener: last in, first out. Return `not stack` at the end.' },
    { front: 'RPN operator: which operand do you pop first?', back: 'The right one: `b = pop()`, then `a = pop()`, push `a op b`.' },
    { front: 'Why use `deque` for a queue?', back: '`popleft()` and `appendleft()` are O(1). `list.pop(0)` is O(n) because every item shifts.' },
    { front: 'Monotonic stack: what does it hold, and why is it O(n)?', back: 'Indexes still waiting for an answer, values in order. Each index is pushed once and popped at most once.' },
    { front: 'Queue vs stack when exploring a graph?', back: 'Queue (FIFO) = BFS: level by level, finds fewest-step paths. Stack (LIFO) = DFS: goes deep first.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          stack = []

          def push(x):
              low = min(x, stack[-1][1]) if stack else x
              stack.append((x, low))

          for x in [5, 3, 7, 3, 1]:
              push(x)
          stack.pop()
          stack.pop()
          print(stack[-1], [low for _, low in stack])
        `,
        options: ['(7, 3) [5, 3, 3]', '(7, 7) [5, 3, 7]', '(3, 3) [5, 3]', '(7, 1) [5, 3, 1]'],
        answer: 0,
        explain: "Each entry stores the minimum *at the time it was pushed*. After popping (1, 1) and (3, 3), the top is (7, 3): the minimum of 5, 3, 7 is still 3. That's 155. Min Stack: O(1) get-min, even after pops." },
      { kind: 'mcq', q: 'Best structures for (1) "undo the last edit" and (2) "answer support tickets in arrival order"?',
        options: ['(1) stack, (2) queue', '(1) queue, (2) stack', '(1) stack, (2) stack', '(1) queue, (2) queue'],
        answer: 0,
        explain: "Undo reverses the most recent action first: LIFO, a stack. Tickets are served oldest first: FIFO, a queue (a `deque`). Naming the access order is how you pick the structure." },
      { kind: 'predict', lang: 'python',
        code: md`
          parts = []
          for p in "/a/./b/../../c/".split("/"):
              if p == "..":
                  if parts:
                      parts.pop()
              elif p and p != ".":
                  parts.append(p)
          print("/" + "/".join(parts))
        `,
        options: ['/c', '/a/c', '/a/b/c', '/'],
        answer: 0,
        explain: "71. Simplify Path: folder names are pushed, `.` and empty pieces are skipped, and `..` pops the last folder. a and b are pushed, then both `..` pop them, then c is pushed." },
      { kind: 'predict', lang: 'python',
        code: md`
          def is_valid(s):
              pairs = {")": "(", "]": "["}
              stack = []
              for ch in s:
                  if ch in pairs:
                      if not stack or stack.pop() != pairs[ch]:
                          return False
                  else:
                      stack.append(ch)
              return True

          print(is_valid("(("), is_valid("())"), is_valid("[(])"))
        `,
        options: ['True False False', 'False False False', 'True True False', 'False False True'],
        answer: 0,
        explain: "The bug is `return True`: unclosed openers left on the stack are ignored, so \"((\" passes. \"())\" fails on the extra `)` with an empty stack, and \"[(])\" fails on a mismatched partner. The fix is `return not stack`." },
      { kind: 'mcq', q: 'Which statement about `collections.deque` is true?',
        options: [
          'Indexing `q[i]` near the middle is O(n); deque is fast only at its ends',
          'It is a faster drop-in replacement for list in every situation',
          '`popleft()` is O(n), but it uses less memory than a list',
          'It keeps its items in sorted order',
        ],
        answer: 0,
        explain: "A deque is built from linked blocks, which makes both ends O(1) but random access in the middle O(n). Lists are the opposite: O(1) indexing, O(n) at the front. Choose by access pattern." },
      { kind: 'mcq', q: '`next_greater` has a `while` inside a `for`. Its time complexity for n items is...',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(n) on average, O(n^2) in the worst case'],
        answer: 0,
        explain: "Amortised counting: each index is pushed exactly once and popped at most once, so all the while-loop iterations together total at most n. O(n) in the worst case, not just on average." },
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import deque
          recent = deque(maxlen=3)
          for x in range(1, 6):
              recent.append(x)
          print(list(recent), len(recent))
        `,
        options: ['[3, 4, 5] 3', '[1, 2, 3] 3', '[1, 2, 3, 4, 5] 5', '[5, 4, 3] 3'],
        answer: 0,
        explain: "With `maxlen`, appending to a full deque silently drops an item from the opposite end. You keep the newest 3: perfect for \"last N log lines\" or a rate limiter's recent timestamps." },
      { kind: 'fill', q: 'Type the deque method that removes and returns the FRONT item in O(1):',
        accept: ['popleft', 'popleft()', 'q.popleft()', 'deque.popleft', '.popleft()'],
        explain: "`popleft()` is the dequeue operation. `pop()` removes from the right end, like a list." },
    ],
    exercise: { kind: 'exercise', id: 'p2-stacks-queues-test', lang: 'python',
      prompt: md`
        **Days until a warmer day** (a monotonic-stack classic; the same idea as LeetCode 739, Daily Temperatures).

        A weather app shows, for each day, how many days you'd wait for a **strictly** warmer temperature, or 0 if it never comes. Write \`days_until_warmer(temps)\`.

        - \`[70, 71, 69, 72, 68, 75]\` -> \`[1, 2, 1, 2, 1, 0]\`
        - The starter is O(n^2) **and** has a bug. Fix the bug, then make it O(n) with a stack of days still waiting.
      `,
      starter: md`
        def days_until_warmer(temps):
            ans = []
            for i in range(len(temps)):
                wait = 0
                for j in range(i + 1, len(temps)):
                    if temps[j] >= temps[i]:
                        wait = j - i
                        break
                ans.append(wait)
            return ans
      `,
      solution: md`
        def days_until_warmer(temps):
            ans = [0] * len(temps)
            stack = []  # indexes of days still waiting
            for i, t in enumerate(temps):
                while stack and temps[stack[-1]] < t:
                    j = stack.pop()
                    ans[j] = i - j
                stack.append(i)
            return ans
      `,
      tests: [
        { name: 'example', code: md`
          r = days_until_warmer([70, 71, 69, 72, 68, 75])
          assert r == [1, 2, 1, 2, 1, 0], f"got {r}"
        ` },
        { name: 'empty list', code: 'assert days_until_warmer([]) == []' },
        { name: 'single day', code: 'assert days_until_warmer([50]) == [0]' },
        { name: 'only getting colder', code: 'assert days_until_warmer([5, 4, 3]) == [0, 0, 0]' },
        { name: 'only getting warmer', code: 'assert days_until_warmer([1, 2, 3]) == [1, 1, 0]' },
        { name: 'equal is not warmer', code: md`
          r = days_until_warmer([60, 60, 61])
          assert r == [2, 1, 0], f"got {r} (equal temperatures are not warmer)"
        ` },
        { name: 'negative temperatures', code: 'assert days_until_warmer([-5, -10, -3]) == [2, 1, 0]' },
        { name: 'longer mix', code: md`
          r = days_until_warmer([55, 38, 53, 81, 61, 93, 97, 32, 43, 78])
          assert r == [3, 1, 1, 2, 1, 1, 0, 1, 1, 0], f"got {r}"
        ` },
        { name: 'does not modify the input', code: md`
          data = [3, 1, 2]
          days_until_warmer(data)
          assert data == [3, 1, 2], "input was modified"
        ` },
      ],
      hints: [
        'The bug: "strictly warmer" means > not >=. For speed: keep a stack of indexes of days still waiting; their temperatures never increase from bottom to top.',
        'For each day i: while the top waiting day is colder than temps[i], pop it (call it j) and set ans[j] = i - j.',
        'Then push i. Days still on the stack at the end never got a warmer day, so start ans as [0] * len(temps).',
      ] },
  },
};

export default lesson;
