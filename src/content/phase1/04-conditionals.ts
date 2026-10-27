import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-conditionals',
  title: 'Conditionals and truthiness',
  minutes: 14,
  summary: 'How if/elif chains really choose a branch, comparison chaining, truthiness, what and/or actually return, and guard clauses.',
  blocks: [
    { kind: 'text', md: md`
      ## if / elif / else: first match wins

      Python tests the conditions **top to bottom** and runs the block of the **first** one that's true. Every later \`elif\` and \`else\` is skipped, even if it would also be true. So at most one branch of a chain runs, and order matters: put the most specific check first.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        score = 85
        if score >= 60:
            grade = "D"
        elif score >= 80:
            grade = "B"
        elif score >= 90:
            grade = "A"
        else:
            grade = "F"
        print(grade)
      `,
      options: ['B', 'D', 'A', 'DB'],
      answer: 1,
      explain: "85 >= 60 is already true, so `grade = \"D\"` runs and the rest of the chain is skipped. Checking thresholds from lowest to highest is a real bug pattern - order them from highest (`>= 90`) down." },
    { kind: 'text', md: md`
      Two separate \`if\` statements are **independent**: each is checked. An \`elif\` only gets a chance if everything above it **in its own chain** was false.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        n = 15
        if n % 3 == 0:
            print("Fizz")
        elif n % 5 == 0:
            print("Buzz")
        if n % 5 == 0:
            print("five")
      `,
      options: ['Fizz', 'Fizz\nBuzz\nfive', 'Fizz\nfive', 'Buzz\nfive'],
      answer: 2,
      explain: "The first chain prints `Fizz` and skips its `elif`. The second `if` starts a new chain, so it is checked on its own and prints `five`." },

    { kind: 'text', md: md`
      ## Comparison chaining

      \`0 < x < 10\` means \`0 < x and x < 10\` (with \`x\` evaluated once). It reads like maths and is the idiomatic range check. Any comparisons chain this way, including \`==\`: \`a == b == c\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        x = 5
        print(0 < x < 10, 10 > x > 7, 1 == 1.0 == True)
      `,
      options: ['True False True', 'True True True', 'True False False', 'True True False'],
      answer: 0,
      explain: "`10 > x > 7` is `10 > 5 and 5 > 7`, which is False. `1 == 1.0 == True` is `1 == 1.0 and 1.0 == True`; both hold because True equals 1." },
    { kind: 'mcq', q: 'This condition is True even when `color` is "green". Why?',
      code: md`
        if color == "red" or "blue":
            print("warm")
      `,
      lang: 'python',
      options: [
        'Strings are compared case-insensitively',
        'It parses as (color == "red") or ("blue"), and a non-empty string is truthy',
        '`or` checks whether color equals either string',
        'It is a syntax error in Python 3',
      ],
      answer: 1,
      explain: "`or` doesn't distribute over `==`. The right side is just the string \"blue\", which is truthy, so the whole condition is always true. Write `color == \"red\" or color == \"blue\"`, or better: `color in (\"red\", \"blue\")`." },

    { kind: 'text', md: md`
      ## Truthiness

      \`if\` doesn't need a bool; it asks the object whether it's "truthy". These are **falsy**:

      - \`False\`, \`None\`
      - zero: \`0\`, \`0.0\`
      - empty containers: \`""\`, \`[]\`, \`{}\`, \`()\`, \`set()\`, \`range(0)\`

      Everything else is truthy - including \`"0"\`, \`" "\`, \`"False"\` and \`[0]\`. Idiom: \`if items:\` means "if the list is not empty".
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        for v in [0, "0", [], [0], None, " "]:
            print(bool(v), end=" ")
      `,
      options: [
        'False False False False False False',
        'False True False True False True',
        'False True False False False False',
        'False False False True False True',
      ],
      answer: 1,
      explain: "`\"0\"` and `\" \"` are non-empty strings, so they're truthy. `[0]` is a list with one item, so it's truthy too - truthiness looks at emptiness, not at the contents." },

    { kind: 'text', md: md`
      ## \`and\` / \`or\` short-circuit and return an operand

      - \`a or b\`: if \`a\` is truthy, return **a** (b is never evaluated); otherwise return **b**.
      - \`a and b\`: if \`a\` is falsy, return **a**; otherwise return **b**.
      - \`not x\` always returns a real bool.

      Two everyday uses: defaults (\`name = given or "anonymous"\`) and guards (\`if items and items[0] > 0:\` never indexes an empty list).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(0 or "default")
        print("" and "x")
        print([] or [] or "last")
        print(3 and 7)
        print(not "")
      `,
      options: [
        'default\n\nlast\n7\nTrue',
        'True\nFalse\nTrue\nTrue\nTrue',
        'default\nx\nlast\n3\nTrue',
        'default\n\n[]\n7\nTrue',
      ],
      answer: 0,
      explain: "`and`/`or` return one of their operands, not necessarily a bool. `\"\" and \"x\"` stops at the falsy `\"\"` and returns it (an empty line). `or` returns the first truthy value, or the last value if none are truthy. `3 and 7`: 3 is truthy, so it returns 7." },
    { kind: 'text', md: md`
      Careful with \`or\` for defaults: \`timeout = given or 30\` also replaces a deliberate \`0\`. When 0 or "" are valid, check \`None\` explicitly: \`timeout = 30 if given is None else given\`.
    ` },

    { kind: 'text', md: md`
      ## Guard clauses and the conditional expression

      Handle the bad or special cases first and \`return\` early. The main logic then sits at the left margin instead of three levels deep.

      For choosing between **two values**, use the conditional expression: \`value_if_true if cond else value_if_false\`. Don't nest them - use \`if\` statements instead.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def shipping(total, country):
          if total <= 0:
              return 0           # guard: nothing to ship
          if country != "US":
              return 25          # guard: flat international
          return 0 if total >= 50 else 5
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def label(n):
            if n < 0:
                return "negative"
            if n == 0:
                return "zero"
            return "even" if n % 2 == 0 else "odd"

        print(label(-4), label(0), label(7))
      `,
      options: ['negative zero odd', 'negative even odd', 'even zero odd', 'negative zero even'],
      answer: 0,
      explain: "`return` exits the function immediately, so -4 never reaches the even/odd check (no `elif` needed). 0 is caught by the second guard before `0 % 2 == 0` could call it even." },

    { kind: 'exercise', id: 'py-conditionals-ex', lang: 'python',
      prompt: md`
        A cinema asks you to code its pricing. Write \`ticket_price(age, is_student, day)\` returning the price in dollars (an int), or \`None\` for an invalid age:

        - \`age < 0\` -> \`None\`
        - under 3 -> \`0\` (free)
        - under 12, or 65 and over -> \`6\`
        - everyone else -> \`12\`, but students pay \`9\`
        - On \`"tue"\`, every ticket that isn't free is \`2\` cheaper.

        \`day\` is a lowercase 3-letter string like \`"mon"\`. Use guard clauses and comparison chaining.
      `,
      starter: md`
        def ticket_price(age, is_student, day):
            if age < 12:
                return 6
            elif age < 3:
                return 0
            return 12
      `,
      solution: md`
        def ticket_price(age, is_student, day):
            if age < 0:
                return None
            if age < 3:
                return 0
            if age < 12 or age >= 65:
                price = 6
            elif is_student:
                price = 9
            else:
                price = 12
            if day == "tue":
                price -= 2
            return price
      `,
      tests: [
        { name: 'adult', code: 'assert ticket_price(30, False, "mon") == 12' },
        { name: 'toddler is free (even on Tuesday)', code: md`
          assert ticket_price(2, False, "mon") == 0
          assert ticket_price(0, False, "tue") == 0, "free tickets stay free"
        ` },
        { name: 'age boundaries 3, 11, 12, 64, 65', code: md`
          got = [ticket_price(a, False, "fri") for a in (3, 11, 12, 64, 65)]
          assert got == [6, 6, 12, 12, 6], f"got {got}"
        ` },
        { name: 'student discount', code: 'assert ticket_price(20, True, "sat") == 9' },
        { name: 'senior student pays senior price', code: 'assert ticket_price(70, True, "sat") == 6' },
        { name: 'Tuesday discount', code: md`
          assert ticket_price(30, False, "tue") == 10
          assert ticket_price(20, True, "tue") == 7
          assert ticket_price(8, False, "tue") == 4
        ` },
        { name: 'negative age is invalid', code: 'assert ticket_price(-1, False, "mon") is None' },
      ],
      hints: [
        'Start with the cases that end the decision immediately: invalid age, then free tickets. Return right away.',
        'Order matters: the "under 3" check must come before "under 12". Seniors get 6 even if they are students.',
        'Compute a `price` with if/elif/else, then apply the Tuesday discount once at the end before returning.',
      ] },
  ],
  cards: [
    { front: 'In an if/elif chain, how many branches can run?', back: 'At most one: the first whose condition is true. The rest are skipped.' },
    { front: 'List the falsy values.', back: '`False`, `None`, `0`, `0.0`, and empty containers: `""`, `[]`, `{}`, `()`, `set()`, `range(0)`.' },
    { front: 'What does `a or b` return?', back: '`a` if `a` is truthy (b is not evaluated), otherwise `b`. Not necessarily a bool.' },
    { front: 'What does `0 < x < 10` mean?', back: '`0 < x and x < 10`, with `x` evaluated once.' },
    { front: 'Why is `if x == 1 or 2:` a bug?', back: 'It means `(x == 1) or 2`, and `2` is truthy, so it is always true. Use `x in (1, 2)`.' },
    { front: 'What is a guard clause?', back: 'An early `if ...: return` that handles a special/invalid case up front, keeping the main logic unnested.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          print(1 < 2 == True, (1 < 2) == True)
        `,
        options: ['True True', 'False True', 'True False', 'False False'],
        answer: 1,
        explain: "Chaining applies to `==` too: `1 < 2 == True` means `1 < 2 and 2 == True`. True equals 1, not 2, so it's False. With parentheses, `(1 < 2)` is True and `True == True` holds." },
      { kind: 'predict', lang: 'python',
        code: md`
          name = ""
          count = 0
          print(name or "anon", count or 10, None and 1 / 0)
        `,
        options: ['anon 10 None', 'anon 0 None', ' 10 None', 'ZeroDivisionError'],
        answer: 0,
        explain: "Both `\"\"` and `0` are falsy, so `or` falls through to the default (that's why `or` defaults are risky when 0 is valid). `None and ...` stops at the falsy `None` and returns it - `1 / 0` is never evaluated." },
      { kind: 'predict', lang: 'python',
        code: md`
          print([] == False, not [], bool("False"))
        `,
        options: ['True True False', 'False True True', 'True True True', 'False False True'],
        answer: 1,
        explain: "Being falsy is not the same as being equal to False: `[] == False` compares a list with a bool and is False. `not []` is True because `[]` is falsy. `\"False\"` is a non-empty string, so it's truthy." },
      { kind: 'predict', lang: 'python',
        code: md`
          items = []
          if items and items[0] > 0:
              print("positive first")
          elif not items:
              print("empty")
          else:
              print("other")
        `,
        options: ['positive first', 'empty', 'other', 'IndexError'],
        answer: 1,
        explain: "`items` is falsy, so `and` short-circuits and `items[0]` is never evaluated (no IndexError). Then `not items` is True." },
      { kind: 'mcq', q: 'A year is a leap year if divisible by 4, except centuries, which must be divisible by 400. Which condition is correct?',
        options: [
          'y % 4 == 0 or y % 100 != 0 and y % 400 == 0',
          'y % 4 == 0 and y % 100 != 0 or y % 400 == 0',
          'y % 400 == 0 and y % 4 == 0',
          'y % 4 == 0 and (y % 100 != 0 and y % 400 == 0)',
        ],
        answer: 1,
        explain: "`and` binds tighter than `or`, so the correct one reads `(div by 4 and not a century) or div by 400`: 2024 yes, 1900 no, 2000 yes. The first option groups as `y % 4 == 0 or (...)`, so it calls 1900 a leap year. Add parentheses to make intent obvious." },
      { kind: 'predict', lang: 'python',
        code: md`
          x = 5
          print("big" if x > 3 else "small", "!" * (x > 3))
        `,
        options: ['big !', 'big True', 'big 1', 'big !!!!!'],
        answer: 0,
        explain: "The conditional expression picks `\"big\"`. `x > 3` is True, which acts as the int 1, so `\"!\" * True` is `\"!\"`." },
      { kind: 'fill', q: 'Write a chained comparison that is True when `age` is at least 13 and under 20.',
        accept: ['13 <= age < 20', '13<=age<20', '20 > age >= 13', '20>age>=13', '13 <= age <= 19', '13<=age<=19'],
        explain: "`13 <= age < 20` reads like the maths and evaluates `age` once." },
      { kind: 'mcq', q: 'A config value `retries` may legitimately be 0. Which line sets a default of 3 only when it is missing (None)?',
        options: [
          'retries = retries or 3',
          'retries = 3 if retries is None else retries',
          'retries = retries and 3',
          'retries = 3 if not retries else retries',
        ],
        answer: 1,
        explain: "Both `retries or 3` and `if not retries` treat 0 as missing and silently change it to 3. Checking `is None` replaces only the truly missing value." },
    ],
    exercise: { kind: 'exercise', id: 'py-conditionals-test', lang: 'python',
      prompt: md`
        Write \`classify_triangle(a, b, c)\` that returns one of \`"invalid"\`, \`"equilateral"\`, \`"isosceles"\` or \`"scalene"\`.

        - Any side \`<= 0\` -> \`"invalid"\`.
        - The sides must satisfy the triangle inequality: each pair must add up to **more than** the third. Flat "triangles" (e.g. 1, 2, 3) are \`"invalid"\`.
        - Sides can be given in any order and may be floats.
      `,
      starter: md`
        def classify_triangle(a, b, c):
            if a == b == c:
                return "equilateral"
            elif a == b or b == c:
                return "isosceles"
            return "scalene"
      `,
      solution: md`
        def classify_triangle(a, b, c):
            if a <= 0 or b <= 0 or c <= 0:
                return "invalid"
            if a + b <= c or a + c <= b or b + c <= a:
                return "invalid"
            if a == b == c:
                return "equilateral"
            if a == b or b == c or a == c:
                return "isosceles"
            return "scalene"
      `,
      tests: [
        { name: 'equilateral', code: 'assert classify_triangle(3, 3, 3) == "equilateral"' },
        { name: 'isosceles in any position', code: md`
          for sides in [(5, 5, 8), (5, 8, 5), (8, 5, 5)]:
              got = classify_triangle(*sides)
              assert got == "isosceles", f"{sides}: got {got}"
        ` },
        { name: 'scalene', code: 'assert classify_triangle(3, 4, 5) == "scalene"' },
        { name: 'zero or negative side', code: md`
          assert classify_triangle(0, 0, 0) == "invalid", "0,0,0"
          assert classify_triangle(3, -4, 5) == "invalid", "negative"
        ` },
        { name: 'flat triangle is invalid', code: md`
          assert classify_triangle(1, 2, 3) == "invalid", "1,2,3"
          assert classify_triangle(3, 1, 2) == "invalid", "3,1,2"
        ` },
        { name: 'impossible isosceles', code: 'assert classify_triangle(1, 1, 5) == "invalid"' },
        { name: 'floats', code: 'assert classify_triangle(2.5, 2.5, 4.0) == "isosceles"' },
      ],
      hints: [
        'Reject invalid input first with guard clauses; only then classify.',
        'Check all three pairs: a + b > c, a + c > b and b + c > a. If any fails (<=), return "invalid".',
        'For isosceles, compare all three pairs of sides, not just neighbours: a == b or b == c or a == c.',
      ] },
  },
};

export default lesson;
