import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-numbers',
  title: 'Numbers without surprises',
  minutes: 14,
  summary: 'int vs float, the three kinds of division, negative floor division, float imprecision, conversions and precedence.',
  blocks: [
    { kind: 'text', md: md`
      ## Two kinds of number

      - **int**: whole numbers of *any* size. Python grows them as needed, so there is no overflow (unlike Java's \`int\`).
      - **float**: 64-bit binary floating point. Fast, but an **approximation** with about 15-17 significant digits.

      Mixing them gives a float: \`3 + 1.0\` is \`4.0\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      print(2 ** 100)       # huge, exact int
      print(type(3 + 1.0))  # <class 'float'>
      print(10 / 2)         # 5.0 - "/" ALWAYS gives a float
    ` },
    { kind: 'text', md: md`
      ## \`/\` vs \`//\` vs \`%\`

      - \`a / b\` true division, always a float.
      - \`a // b\` floor division: divide, then round **down** (toward negative infinity).
      - \`a % b\` remainder, defined so that \`(a // b) * b + a % b == a\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(10 / 2, 7 // 2, 7 % 2)
      `,
      options: ['5 3 1', '5.0 3 1', '5.0 3.5 1', '5 3.5 1'],
      answer: 1,
      explain: "`/` always returns a float, even when it divides evenly, so `10 / 2` is `5.0`. `//` drops the fraction (7 // 2 is 3) and `%` gives the remainder 1." },
    { kind: 'text', md: md`
      ## Negatives: where people get burned

      Floor means *down*, not *toward zero*. So \`-7 // 2\` is \`-4\` (since -3.5 floors to -4), and then \`%\` must be \`1\` to keep the identity true: \`-4 * 2 + 1 == -7\`.

      In Python, the result of \`%\` takes the **sign of the divisor**. That's handy: \`x % 7\` is always 0-6 for any int \`x\`, which is perfect for wrap-around (days of the week, circular buffers).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(-7 // 2, -7 % 2, int(-7 / 2))
      `,
      options: ['-3 -1 -3', '-4 1 -3', '-4 1 -4', '-3 1 -3'],
      answer: 1,
      explain: "`//` floors -3.5 down to -4, and `%` is 1 so that -4*2 + 1 == -7. But `int()` truncates toward zero, so `int(-3.5)` is -3. Java and C give -3 and -1 for the first two - a classic gotcha when porting code or in interviews." },
    { kind: 'code', lang: 'python', code: md`
      n = 4096
      print(n % 10)    # last digit: 6
      print(n // 10)   # drop last digit: 409
      print(n % 2 == 0)  # even? True
      day = (5 + 4) % 7  # wrap around a week: 2
    ` },

    { kind: 'text', md: md`
      ## Powers and precedence

      \`**\` is exponent. It binds tighter than unary minus and groups **right to left**:

      - \`-3 ** 2\` is \`-(3 ** 2)\`, i.e. -9
      - \`2 ** 3 ** 2\` is \`2 ** 9\`, i.e. 512

      Order, high to low: \`**\`, unary \`-\`, then \`* / // %\`, then \`+ -\`, then comparisons, then \`not\`, \`and\`, \`or\`. When in doubt, add parentheses - readers will thank you.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(2 + 3 * 4 ** 2, -3 ** 2, 2 ** 3 ** 2)
      `,
      options: ['50 9 64', '400 -9 512', '50 -9 512', '50 -9 64'],
      answer: 2,
      explain: "`4 ** 2` first (16), then `3 * 16` (48), then `+ 2` = 50. `-3 ** 2` is `-(9)` because `**` beats unary minus. `2 ** 3 ** 2` groups from the right: `2 ** 9` = 512." },

    { kind: 'text', md: md`
      ## Floats are approximations

      \`0.1\` can't be stored exactly in binary (like 1/3 in decimal), so tiny errors appear: \`0.1 + 0.2\` prints \`0.30000000000000004\`.

      - Never compare floats with \`==\`. Use \`math.isclose(a, b)\`.
      - For display, round: \`round(x, 2)\` or \`f"{x:.2f}"\`.
      - For money, store integer **cents** (or use \`decimal.Decimal\`).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import math
        x = 0.1 + 0.2
        print(x == 0.3)
        print(round(x, 2) == 0.3)
        print(math.isclose(x, 0.3))
      `,
      options: ['True\nTrue\nTrue', 'False\nTrue\nTrue', 'False\nFalse\nTrue', 'False\nTrue\nFalse'],
      answer: 1,
      explain: "`x` is 0.30000000000000004, so `==` with 0.3 is False. Rounding to 2 places gives exactly the float written as 0.3, and `isclose` compares within a relative tolerance. The bug is not that floats are \"wrong\" - it's using `==` on values that went through arithmetic." },

    { kind: 'text', md: md`
      ## Converting and rounding

      - \`int(x)\` on a float **truncates toward zero**: \`int(-3.99)\` is -3.
      - \`int("42")\` parses text (spaces around are fine), but \`int("3.5")\` raises \`ValueError\`.
      - \`round(x)\` uses **banker's rounding**: exact halves go to the even neighbour, so \`round(2.5)\` is 2. This avoids bias when summing many rounded values.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print(int(3.99), int(-3.99), round(2.5), round(3.5))
      `,
      options: ['4 -4 3 4', '3 -4 2 4', '3 -3 3 4', '3 -3 2 4'],
      answer: 3,
      explain: "`int()` chops off the fraction (toward zero) - it does not round and does not floor. `round()` sends halves to the even number: 2.5 -> 2, 3.5 -> 4." },
    { kind: 'mcq', q: 'A CSV cell holds the text "3.5". You need the whole-number part as an int. Which works?',
      options: ['int("3.5")', 'int(float("3.5"))', 'float(int("3.5"))', '"3.5" // 1'],
      answer: 1,
      explain: "`int()` only parses strings that look like whole numbers, so `int(\"3.5\")` raises ValueError. Parse to float first, then truncate: `int(float(\"3.5\"))` is 3. `\"3.5\" // 1` is a TypeError - strings don't do arithmetic." },

    { kind: 'text', md: md`
      ## Booleans are ints, and augmented assignment

      \`bool\` is a subclass of \`int\`: \`True == 1\` and \`False == 0\`. That's why \`sum()\` over a list of booleans **counts** the True ones.

      Augmented assignment is shorthand: \`x += 1\` means \`x = x + 1\`, and there's \`-=\`, \`*=\`, \`/=\`, \`//=\`, \`%=\`, \`**=\`. Since ints are immutable, this always rebinds the name to a new int.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        n = 17
        n //= 5
        n **= 2
        n += True
        print(n)
      `,
      options: ['10', '9', '10.0', 'TypeError'],
      answer: 0,
      explain: "17 // 5 is 3, squared is 9, and `True` acts as 1, so 10. It stays an int because `//`, `**` with a positive int exponent, and `+` with a bool all give ints." },

    { kind: 'exercise', id: 'py-numbers-ex', lang: 'python',
      prompt: md`
        A video platform stores durations in seconds. Write \`to_hms(total_seconds)\` that returns a tuple \`(hours, minutes, seconds)\` of ints.

        - \`to_hms(3661)\` returns \`(1, 1, 1)\`
        - Hours are not wrapped at 24: \`to_hms(90061)\` is \`(25, 1, 1)\`
        - Use \`//\` and \`%\` - no floats.
      `,
      starter: md`
        def to_hms(total_seconds):
            pass
      `,
      solution: md`
        def to_hms(total_seconds):
            hours = total_seconds // 3600
            minutes = total_seconds % 3600 // 60
            seconds = total_seconds % 60
            return (hours, minutes, seconds)
      `,
      tests: [
        { name: '3661 -> (1, 1, 1)', code: 'assert to_hms(3661) == (1, 1, 1), f"got {to_hms(3661)}"' },
        { name: 'zero', code: 'assert to_hms(0) == (0, 0, 0)' },
        { name: 'under a minute', code: 'assert to_hms(59) == (0, 0, 59)' },
        { name: 'exactly one hour', code: 'assert to_hms(3600) == (1, 0, 0)' },
        { name: 'hours not wrapped at 24', code: 'assert to_hms(90061) == (25, 1, 1), f"got {to_hms(90061)}"' },
        { name: 'returns ints, not floats', code: md`
          h, m, s = to_hms(7322)
          assert (h, m, s) == (2, 2, 2)
          assert all(type(v) is int for v in (h, m, s)), "use // not /"
        ` },
      ],
      hints: [
        'There are 3600 seconds in an hour. How many whole hours fit? What is left over?',
        'Hours: `total_seconds // 3600`. Leftover seconds after removing hours: `total_seconds % 3600`.',
        'From the leftover, minutes are `leftover // 60` and seconds are `total_seconds % 60`.',
      ] },
  ],
  cards: [
    { front: 'What is `-7 // 2` in Python, and why?', back: '-4. `//` floors (rounds toward negative infinity), it does not truncate toward zero.' },
    { front: 'What sign does `a % b` have in Python?', back: 'The sign of the divisor `b`. So `x % 7` is always 0-6.' },
    { front: 'How should you compare two floats?', back: '`math.isclose(a, b)`, never `==` after arithmetic.' },
    { front: '`int(-3.7)` vs `round(-3.7)` vs `-3.7 // 1`?', back: '-3 (truncate), -4 (nearest), -4.0 (floor, stays float).' },
    { front: 'What does `round(2.5)` return?', back: '2 - banker\'s rounding sends exact halves to the even neighbour.' },
    { front: 'Why does `sum([True, False, True])` work?', back: '`bool` is a subclass of `int`: True is 1, False is 0. It counts the Trues: 2.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          print(-17 // 5, -17 % 5)
        `,
        options: ['-3 -2', '-4 3', '-3 2', '-4 -3'],
        answer: 1,
        explain: "-17 / 5 = -3.4, which floors to -4. Then the remainder must satisfy -4*5 + r == -17, so r = 3 (positive, like the divisor)." },
      { kind: 'predict', lang: 'python',
        code: md`
          print(7 // 2.0, 7 % 2.5)
        `,
        options: ['3 2', '3.0 2.0', '3.5 2.0', '3.0 2'],
        answer: 1,
        explain: "If either operand is a float, `//` and `%` return floats too. 7 // 2.0 is 3.0 (floored, but still a float) and 7 % 2.5 is 2.0." },
      { kind: 'predict', lang: 'python',
        code: md`
          print(round(0.5), round(1.5), round(-0.5))
        `,
        options: ['1 2 -1', '0 2 0', '1 2 0', '0 1 -1'],
        answer: 1,
        explain: "Banker's rounding sends exact halves to the even integer: 0.5 -> 0, 1.5 -> 2, -0.5 -> 0." },
      { kind: 'predict', lang: 'python',
        code: md`
          print(10 - 4 - 3, 2 ** -1, 10 / 4 * 2)
        `,
        options: ['3 0.5 5.0', '9 0.5 1.25', '3 -2 5.0', '3 0.5 5'],
        answer: 0,
        explain: "`-` groups left to right: (10 - 4) - 3 = 3. A negative exponent gives a float: 0.5. `/` and `*` also go left to right: 2.5 * 2 = 5.0, a float because `/` produced one." },
      { kind: 'predict', lang: 'python',
        code: md`
          print(True + True * 3, int(True), 5 + False)
        `,
        options: ['6 1 5', '4 1 5', 'True 1 5', 'TypeError'],
        answer: 1,
        explain: "Booleans are ints: `True * 3` is 3, plus True (1) is 4. `*` still binds tighter than `+`." },
      { kind: 'mcq', q: 'You are writing a shopping cart. How should prices be stored to avoid rounding bugs in totals?',
        options: [
          'As floats, and compare totals with ==',
          'As floats, rounding only when displaying',
          'As integer cents (or decimal.Decimal)',
          'As strings, converting to float when adding',
        ],
        answer: 2,
        explain: "Integer cents add exactly. Floats accumulate tiny binary errors (e.g. 0.1 * 3 != 0.3), which turn into off-by-a-cent bugs in totals and comparisons. Rounding only at display time hides the error but doesn't fix comparisons." },
      { kind: 'fill', q: 'Write an expression that gives the last digit of a non-negative int `n`.',
        accept: ['n % 10', 'n%10', '(n % 10)'],
        explain: "`n % 10` is the remainder after dividing by 10, i.e. the ones digit. Pair it with `n // 10` to drop that digit - the standard digit-by-digit loop." },
      { kind: 'mcq', q: 'Which odd-number check is correct in Python AND stays correct if you port it to Java or JavaScript?',
        options: ['x % 2 == 1', 'x / 2 != 0', 'x % 2 != 0', 'x // 2 == 1'],
        answer: 2,
        explain: "In Python `-3 % 2` is 1, so `x % 2 == 1` happens to work here - but the habit breaks in Java/C/JS, where `-3 % 2` is -1. `x % 2 != 0` is correct everywhere, which is why interviewers like it." },
    ],
    exercise: { kind: 'exercise', id: 'py-numbers-test', lang: 'python',
      prompt: md`
        Write \`split_bill(total_cents, people)\` that splits a bill as fairly as possible and returns a list of shares in cents.

        - Shares must add up to **exactly** \`total_cents\`.
        - Shares differ by at most 1 cent; the larger shares come **first**.
        - \`split_bill(1000, 3)\` returns \`[334, 333, 333]\`.
        - Use integer arithmetic only (no floats).
      `,
      starter: md`
        def split_bill(total_cents, people):
            share = round(total_cents / people)
            return [share] * people
      `,
      solution: md`
        def split_bill(total_cents, people):
            base = total_cents // people
            extra = total_cents % people
            shares = []
            for i in range(people):
                if i < extra:
                    shares.append(base + 1)
                else:
                    shares.append(base)
            return shares
      `,
      tests: [
        { name: 'even split', code: 'assert split_bill(900, 3) == [300, 300, 300]' },
        { name: '1000 between 3', code: 'assert split_bill(1000, 3) == [334, 333, 333], f"got {split_bill(1000, 3)}"' },
        { name: 'two cents left over', code: 'assert split_bill(1001, 3) == [334, 334, 333], f"got {split_bill(1001, 3)}"' },
        { name: 'fewer cents than people', code: 'assert split_bill(1, 3) == [1, 0, 0], f"got {split_bill(1, 3)}"' },
        { name: 'zero bill', code: 'assert split_bill(0, 2) == [0, 0]' },
        { name: 'one person', code: 'assert split_bill(1234, 1) == [1234]' },
        { name: 'shares always sum to the total', code: md`
          for total in [10001, 99, 7, 123457]:
              for p in [2, 3, 7, 9]:
                  s = split_bill(total, p)
                  assert sum(s) == total, f"{total}, {p}: sum {sum(s)}"
                  assert len(s) == p
                  assert type(s[0]) is int
        ` },
      ],
      hints: [
        'Everyone gets the same base amount. How many cents are left over after that?',
        'base = total // people and leftover = total % people. The leftover is always less than people.',
        'Give one extra cent to each of the first `leftover` people: in a loop over range(people), add 1 when i < leftover.',
      ] },
  },
};

export default lesson;
