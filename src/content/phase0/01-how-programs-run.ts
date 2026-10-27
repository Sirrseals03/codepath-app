import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p0-how-programs-run',
  title: 'How programs actually run',
  minutes: 12,
  summary: 'Trace code like the machine does, predict before you run, and read an error message calmly.',
  blocks: [
    { kind: 'text', md: md`
      ## The machine is a very literal reader
      When you run \`python3 app.py\`, Python reads the file **top to bottom** and executes one
      statement at a time. It never skips ahead, never guesses what you meant, and never goes back
      unless a loop or a function call sends it there.

      At every moment the program has a **state**: the names that exist and the values they refer to.
      Each line either reads the state, changes it, or produces output.
    ` },
    { kind: 'code', lang: 'python', code: md`
      score = 10          # state: score -> 10
      bonus = score       # bonus -> 10 (the value, right now)
      score = score + 5   # score -> 15; bonus is still 10
      print(score, bonus)
    ` },
    { kind: 'text', md: md`
      The key habit: read \`=\` as **"make this name refer to the value on the right"**, computed *now*.
      \`bonus = score\` does not link the two names forever. It just copies the current number.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        x = 3
        y = x * 2
        x = 10
        y = y + x
        print(x, y)
      `,
      options: ['10 26', '10 16', '3 16', '10 20'],
      answer: 1,
      explain: 'Trace it: x=3, y=6, x=10, then y = 6 + 10 = 16. Changing x to 10 does not recompute y = x * 2 (that would give 26) - each line runs once, with the values that exist at that moment.' },
    { kind: 'text', md: md`
      ## Functions run when called, not when defined
      A \`def\` statement only **creates** the function and stores it under a name.
      The body runs later, each time something calls it with \`()\`.
      When the call finishes, execution jumps back to where it was called from.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def greet(name):
            print("hi " + name)

        print("start")
        greet("Ana")
        greet("Bo")
        print("end")
      `,
      options: [
        'hi name\nstart\nhi Ana\nhi Bo\nend',
        'start\nhi Ana\nhi Bo\nend',
        'start\nend\nhi Ana\nhi Bo',
        'hi Ana\nhi Bo\nstart\nend',
      ],
      answer: 1,
      explain: 'The def line just stores the function; nothing prints there. Then the file continues top to bottom: "start", two calls (each jumps into the body and back), then "end".' },
    { kind: 'text', md: md`
      ## Predict, then run
      In this app you will often be asked *"what does this print?"* before you can run code.
      That is on purpose: committing to a prediction and then checking it is the fastest way to
      fix a wrong mental model. A surprise is information, not failure.

      > Make it a habit on your PC too: before you press Run, say out loud what you expect. When the output differs, find the exact line where your mental trace and the machine split.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def double(n):
            n * 2

        result = double(4)
        print(result)
      `,
      options: ['8', 'None', '4', 'n * 2'],
      answer: 1,
      explain: 'The body computes n * 2 and then throws it away. A function without a `return` gives back `None`. The machine does exactly what is written, not what you meant - you meant `return n * 2`.' },
    { kind: 'text', md: md`
      ## Reading an error message
      When something goes wrong, Python stops and prints a **traceback**. Beginners read it top
      down and panic. Professionals read it **bottom up**:

      1. **Last line**: the error *type* and a message, e.g. \`ZeroDivisionError: division by zero\`.
      2. **Just above it**: the file, the **line number**, and the line of code that failed.
      3. Higher lines: the chain of calls that led there (outermost call at the top).
    ` },
    { kind: 'code', lang: 'text', code: md`
      Traceback (most recent call last):
        File "stats.py", line 7, in <module>
          print(average([]))
        File "stats.py", line 3, in average
          return sum(nums) / len(nums)
      ZeroDivisionError: division by zero
    ` },
    { kind: 'mcq', q: 'In the traceback above, where did the crash actually happen?',
      options: [
        'stats.py line 7, the print call',
        'stats.py line 3, inside average',
        'The first line, "Traceback (most recent call last)"',
        'Somewhere unknown - the traceback does not say',
      ],
      answer: 1,
      explain: 'The frame closest to the bottom is where the error was raised: line 3, inside `average`. Line 7 is just where `average` was called from. "Most recent call last" means the deepest call is listed last.' },
    { kind: 'fill', q: 'Running `int("abc")` ends with `____: invalid literal for int() with base 10: \'abc\'`. Type the error type:',
      accept: ['ValueError'],
      placeholder: 'ErrorType',
      explain: 'The right type (str) but a bad value for the conversion is a `ValueError`. A `TypeError` would mean the wrong kind of object altogether, like `len(5)`.' },
    { kind: 'text', md: md`
      ## The loop for fixing anything
      Read the last line, jump to the line number, trace the state by hand right before that line,
      and ask: *what value did the machine actually have here?* Then change one thing and rerun.
    ` },
    { kind: 'exercise', id: 'p0-how-programs-run-ex', lang: 'python',
      prompt: md`
        This \`average(nums)\` has three problems: it overwrites the total instead of adding,
        it prints instead of returning, and it crashes on an empty list.

        Fix it so it **returns** the mean of \`nums\`, and returns \`0.0\` for an empty list.
      `,
      starter: md`
        def average(nums):
            total = 0
            for n in nums:
                total = n
            print(total / len(nums))
      `,
      solution: md`
        def average(nums):
            if not nums:
                return 0.0
            total = 0
            for n in nums:
                total = total + n
            return total / len(nums)
      `,
      tests: [
        { name: 'average([2, 4, 6]) returns 4', code: 'assert average([2, 4, 6]) == 4, f"got {average([2, 4, 6])!r}"' },
        { name: 'single item', code: 'assert average([5]) == 5' },
        { name: 'negatives', code: 'assert average([-3, 3, 6]) == 2' },
        { name: 'empty list returns 0.0', code: 'assert average([]) == 0.0' },
      ],
      hints: [
        'Trace the loop by hand for [2, 4, 6]: what is total after each step? It should grow.',
        'total = n replaces the value; you want to add n to what is already there.',
        'Replace print(...) with return ..., and check for an empty list before dividing.',
      ] },
  ],
  cards: [
    { front: 'In what order does Python execute a file?', back: 'Top to bottom, one statement at a time; loops and function calls are the only things that jump around.' },
    { front: 'What does `b = a` do with a number in `a`?', back: 'Makes `b` refer to the current value of `a`. Later changes to `a` do not update `b`.' },
    { front: 'When does the body of a function run?', back: 'Only when the function is called with `()`. `def` just creates and names it.' },
    { front: 'What does a function with no `return` give back?', back: '`None`.' },
    { front: 'How do you read a traceback?', back: 'Bottom up: last line = error type + message; the frame just above = file and line where it happened; higher frames = how you got there.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          total = 0
          for i in range(1, 4):
              total = total + i
              i = 100
          print(total, i)
        `,
        options: ['6 100', '6 3', '303 100', '106 100'],
        answer: 0,
        explain: 'Reassigning i inside the body does not affect the next iteration: range hands out 1, 2, 3 regardless. total = 1+2+3 = 6. After the loop, i keeps its last assignment, 100.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def f(x):
              print("in f", x)
              return x + 1

          a = f(1)
          b = f(a) + f(0)
          print(a, b)
        `,
        options: [
          'in f 1\nin f 2\nin f 0\n2 4',
          'in f 1\nin f 2\nin f 0\n2 3',
          '2 4',
          'in f 1\nin f 0\nin f 2\n2 4',
        ],
        answer: 0,
        explain: 'f(1) prints and returns 2. Then f(a) runs first (prints "in f 2", returns 3), then f(0) (prints "in f 0", returns 1). b = 3 + 1 = 4. Python evaluates left to right.' },
      { kind: 'mcq', q: 'What happens when this file runs?',
        lang: 'python',
        code: md`
          print(square(3))

          def square(n):
              return n * n
        `,
        options: [
          'It prints 9',
          'NameError: name \'square\' is not defined',
          'SyntaxError before anything runs',
          'It prints None',
        ],
        answer: 1,
        explain: 'Top to bottom: line 1 runs before the def line has created `square`, so the name does not exist yet. Python does not scan ahead for function definitions at run time.' },
      { kind: 'mcq', q: 'Which line of this traceback should you look at first?',
        lang: 'text',
        code: md`
          Traceback (most recent call last):
            File "app.py", line 12, in <module>
              main()
            File "app.py", line 9, in main
              show(load())
            File "app.py", line 4, in show
              print(data["name"])
          KeyError: 'name'
        `,
        options: [
          'File "app.py", line 12 - where main() is called',
          'KeyError: \'name\' and then line 4 in show',
          'File "app.py", line 9 - in main',
          'The first line, because it is listed first',
        ],
        answer: 1,
        explain: 'Start at the bottom: a dict lookup for the key "name" failed, at line 4 inside show. The frames above (lines 9 and 12) tell you how the program got there - useful later, but not where it broke.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def show(n):
              print(n * 2)

          x = show(5)
          print(x)
        `,
        options: ['10\n10', '10\nNone', 'None', '10'],
        answer: 1,
        explain: 'show prints 10 (output) but returns nothing, so x is None and the second print shows None. Printing is not returning.' },
      { kind: 'fill', q: 'Running `len(5)` raises an error. Type its error type:',
        accept: ['TypeError'],
        placeholder: 'ErrorType',
        explain: 'An int has no length at all - the wrong *kind* of object is a `TypeError`. `ValueError` is for the right type with a bad value, like `int("abc")`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          count = 0
          def bump():
              print("bump")
          bump
          bump()
          count = count + 1
          print(count)
        `,
        options: ['bump\nbump\n1', 'bump\n1', '1', 'bump\n2'],
        answer: 1,
        explain: 'The bare line `bump` just looks up the function and does nothing with it - no parentheses, no call. Only `bump()` runs the body. count goes from 0 to 1.' },
    ],
    exercise: { kind: 'exercise', id: 'p0-how-programs-run-test', lang: 'python',
      prompt: md`
        Write \`parse_traceback(text)\` that takes a Python traceback as a string and returns a
        tuple \`(error_type, message, line)\`:

        - \`error_type\` and \`message\` come from the **last non-empty line**, split at the first \`": "\`.
          If there is no \`": "\` (e.g. \`KeyboardInterrupt\`), the message is \`""\`.
        - \`line\` is the line number (int) from the **last** \`File "...", line N\` entry,
          or \`None\` if there is none.
      `,
      starter: md`
        def parse_traceback(text):
            lines = text.split("\n")
            last = lines[-1]
            error_type, message = last.split(": ")
            return (error_type, message, None)
      `,
      solution: md`
        def parse_traceback(text):
            lines = [l for l in text.split("\n") if l.strip()]
            last = lines[-1].strip()
            if ": " in last:
                error_type, message = last.split(": ", 1)
            else:
                error_type, message = last, ""
            line = None
            for l in lines:
                s = l.strip()
                if s.startswith("File ") and ", line " in s:
                    rest = s.split(", line ", 1)[1]
                    line = int(rest.split(",")[0])
            return (error_type, message, line)
      `,
      tests: [
        { name: 'nested calls: uses the last frame', code: md`
          tb = """Traceback (most recent call last):
            File "app.py", line 12, in <module>
              main()
            File "app.py", line 4, in main
              print(1 / 0)
          ZeroDivisionError: division by zero
          """
          got = parse_traceback(tb)
          assert got == ("ZeroDivisionError", "division by zero", 4), got
        ` },
        { name: 'message containing ": " is kept whole', code: md`
          tb = 'Traceback (most recent call last):\n  File "x.py", line 3, in <module>\nValueError: bad: value'
          got = parse_traceback(tb)
          assert got == ("ValueError", "bad: value", 3), got
        ` },
        { name: 'no message', code: md`
          tb = 'Traceback (most recent call last):\n  File "loop.py", line 20, in <module>\nKeyboardInterrupt\n\n'
          got = parse_traceback(tb)
          assert got == ("KeyboardInterrupt", "", 20), got
        ` },
        { name: 'no File line', code: md`
          got = parse_traceback("NameError: name 'x' is not defined")
          assert got == ("NameError", "name 'x' is not defined", None), got
        ` },
      ],
      hints: [
        'Drop empty lines first so trailing newlines do not fool you about which line is last.',
        'str.split(": ", 1) splits only at the first separator, keeping the rest of the message intact.',
        'Loop over all lines and keep overwriting `line` whenever a stripped line starts with "File " - the last one wins.',
      ] },
  },
};

export default lesson;
