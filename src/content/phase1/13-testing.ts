import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-testing',
  title: 'Testing your code',
  minutes: 17,
  summary:
    'Write pytest-style tests with plain asserts, pick cases that catch real bugs, test errors, and use the red-green-refactor loop.',
  blocks: [
    { kind: 'text', md: md`
      Teams test so they can **change code without fear**. A test suite is a safety net: it catches
      regressions (old bugs coming back), documents how code should behave, and runs automatically on
      every pull request in CI. "Has tests" is one of the first things a reviewer - or interviewer - checks.
    ` },
    { kind: 'text', md: md`
      ## assert: the building block
      \`assert condition, "message"\` does nothing if the condition is truthy, and raises
      \`AssertionError("message")\` if not. A test is just code that asserts what should be true.

      > Use \`assert\` in tests, not to validate user input: Python run with \`-O\` strips asserts out.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def check(x):
            try:
                assert x > 0, f"expected positive, got {x}"
                print("pass")
            except AssertionError as e:
                print("fail:", e)

        check(3)
        check(-2)
      `,
      options: [
        'pass\nfail: expected positive, got -2',
        'pass\nfail: AssertionError',
        'pass\npass',
        'pass\nfail:',
      ],
      answer: 0,
      explain:
        'For 3 the assert passes silently. For -2 it raises AssertionError carrying your message - that message is what you will read in the test report, so make it say what went wrong.' },
    { kind: 'text', md: md`
      ## pytest style
      **pytest** is the de facto standard test runner. Put tests in files named \`test_*.py\`, write
      functions named \`test_*\`, and use plain \`assert\`. Run \`pytest\` and it finds and runs them all,
      showing the actual values when an assert fails.
    ` },
    { kind: 'code', lang: 'python', code: md`
      # test_slugify.py
      def slugify(title):
          return "-".join(title.lower().split())

      def test_spaces_become_dashes():
          assert slugify("Hello World") == "hello-world"

      def test_extra_spaces_collapse():
          assert slugify("  a   b ") == "a-b"

      def test_empty_title():
          assert slugify("") == ""
    ` },
    { kind: 'code', lang: 'bash', code: md`
      $ pytest -q
      ...                                  [100%]
      3 passed in 0.01s
    ` },
    { kind: 'mcq', q: 'In a file `test_cart.py`, which function will pytest run as a test?',
      options: ['`def cart_total_test():`', '`def check_total_empty_cart():`', '`def test_total_empty_cart():`', '`def Test_total():`'],
      answer: 2,
      explain:
        'pytest collects functions whose names start with `test` (lowercase). The name should also describe the behavior, so a failure report reads like a sentence: "total empty cart" failed.' },
    { kind: 'text', md: md`
      ## Arrange, Act, Assert
      Structure every test in three short steps: **arrange** the inputs, **act** by calling the code once,
      **assert** on the result. One behavior per test, so a failure points at one thing.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def apply_discount(price, percent):
          return round(price * (1 - percent / 100), 2)

      def test_discount_reduces_price():
          price, percent = 80.0, 25        # arrange
          result = apply_discount(price, percent)   # act
          assert result == 60.0            # assert
    ` },
    { kind: 'text', md: md`
      ## Choosing cases that find bugs
      - **Happy path**: a normal, typical input.
      - **Edge cases**: empty, one item, zero, negative, duplicates, very large, unicode, and the
        **boundaries** - test exactly at a limit and one step either side, where off-by-one bugs live.
      - **Error cases**: invalid input should raise the right exception.
    ` },
    { kind: 'mcq', q: '`can_vote(age)` should return True for 18 and older. Which inputs best test the boundary?',
      options: ['5, 50, 100', '17, 18, 19', '18 only', '-1, 0'],
      answer: 1,
      explain:
        'Bugs like `>` instead of `>=` only show up right at the edge. 17, 18 and 19 pin the boundary down from both sides. 5, 50 and 100 would pass with either operator.' },
    { kind: 'predict', lang: 'python',
      code: md`
        def add(a, b):
            return a - b    # bug!

        checks = {
            "zeros": add(0, 0) == 0,
            "two_three": add(2, 3) == 5,
            "doubles": add(4, 4) == 8,
        }
        for name, ok in checks.items():
            print(name, "ok" if ok else "FAIL")
      `,
      options: [
        'zeros FAIL\ntwo_three FAIL\ndoubles FAIL',
        'zeros ok\ntwo_three FAIL\ndoubles FAIL',
        'zeros ok\ntwo_three ok\ndoubles ok',
        'zeros ok\ntwo_three FAIL\ndoubles ok',
      ],
      answer: 1,
      explain:
        '0 - 0 is 0, so the "zeros" check passes despite the bug. Weak inputs can make broken code look right. Pick inputs where a wrong implementation gives a different answer.' },
    { kind: 'text', md: md`
      ## Testing that errors are raised
      In pytest you write:

      \`\`\`python
      import pytest

      def test_negative_withdraw_rejected():
          with pytest.raises(ValueError, match="positive"):
              withdraw(10, -5)
      \`\`\`

      Without pytest (as in our exercises), use try/except/**else** - the \`else\` is what fails the test
      when nothing was raised.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def withdraw(balance, amount):
          if amount <= 0:
              raise ValueError("amount must be positive")
          return balance - amount

      def test_negative_withdraw_rejected():
          try:
              withdraw(10, -5)
          except ValueError:
              pass                       # expected
          else:
              raise AssertionError("no ValueError raised")

      test_negative_withdraw_rejected()
      print("test passed")
    ` },
    { kind: 'mcq', q: 'What is wrong with this test?',
      code: md`
        def test_overdraw_rejected():
            try:
                withdraw(10, 50)
            except ValueError:
                pass
      `,
      lang: 'python',
      options: [
        'Nothing; it checks that ValueError is raised',
        'It also passes when no exception is raised at all, so it can never fail',
        'It should catch Exception instead',
        'Tests cannot contain try/except',
      ],
      answer: 1,
      explain:
        'If `withdraw` forgets the check and returns -40, nothing is raised, the `except` is skipped, and the test passes. Add `else: raise AssertionError(...)` (or use `pytest.raises`) so a missing exception fails the test.' },
    { kind: 'text', md: md`
      ## Test-first: red, green, refactor
      1. **Red**: write a test for the next small behavior. Run it and watch it fail - proof the test works.
      2. **Green**: write the simplest code that makes it pass.
      3. **Refactor**: clean up, with the tests guarding you.

      A failing test is a **feedback loop**, not a judgment: its message tells you exactly what to fix next.
    ` },
    { kind: 'fill', q: 'pytest collects functions whose names start with which prefix?',
      accept: ['test_', 'test'],
      explain: 'Use `test_` plus a description of the behavior, e.g. `test_empty_cart_total_is_zero`. Files follow the same rule: `test_*.py`.' },
    { kind: 'exercise', id: 'py-testing-ex', lang: 'python',
      prompt: md`
        Test-first practice: the tests are already written - make them pass.

        Write \`normalize_phone(raw)\` for US numbers. It returns \`"(555) 123-4567"\` format.

        - Ignore spaces, dashes, dots and parentheses.
        - Accept an optional country code: a leading \`+1\`, or 11 digits starting with \`1\`.
        - Any other \`+\` country code, wrong digit count, or letters -> raise \`ValueError\`.

        Read the test names below - they are your spec. Run, read the first failure, fix, repeat.
      `,
      starter: md`
        def normalize_phone(raw):
            return raw
      `,
      solution: md`
        def normalize_phone(raw):
            digits = raw.strip()
            for ch in " -.()":
                digits = digits.replace(ch, "")
            if digits.startswith("+1"):
                digits = digits[2:]
            elif digits.startswith("+"):
                raise ValueError(f"unsupported country code: {raw!r}")
            elif len(digits) == 11 and digits.startswith("1"):
                digits = digits[1:]
            if len(digits) != 10 or not all(c in "0123456789" for c in digits):
                raise ValueError(f"not a valid US phone number: {raw!r}")
            return f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
      `,
      tests: [
        { name: 'plain 10 digits', code: 'assert normalize_phone("5551234567") == "(555) 123-4567"' },
        { name: 'ignores dashes, dots, spaces, parens', code: md`
          for raw in ["555-123-4567", "555.123.4567", "(555) 123 4567", " 555 1234567 "]:
              got = normalize_phone(raw)
              assert got == "(555) 123-4567", f"{raw!r} -> {got!r}"
        ` },
        { name: 'strips +1 country code', code: 'assert normalize_phone("+1 555 123 4567") == "(555) 123-4567"' },
        { name: 'strips leading 1 on 11 digits', code: 'assert normalize_phone("1-555-123-4567") == "(555) 123-4567"' },
        { name: 'too few digits raises ValueError', code: md`
          try:
              normalize_phone("555-1234")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'too many digits raises ValueError', code: md`
          try:
              normalize_phone("+1 555 123 45678")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'other country code raises ValueError', code: md`
          try:
              normalize_phone("+44 20 7946 0958")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'letters raise ValueError', code: md`
          try:
              normalize_phone("555-CALL-NOW")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'empty string raises ValueError', code: md`
          try:
              normalize_phone("")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
      ],
      hints: [
        'Work test by test: first strip out the formatting characters, then handle country codes, then validate, then format.',
        'Remove characters with `.replace(ch, "")` in a loop over " -.()". Then check `startswith("+1")`, other "+", and the 11-digits-starting-with-1 case.',
        'Validate last: exactly 10 characters, all of them digits. Then slice: `digits[:3]`, `digits[3:6]`, `digits[6:]`.',
      ] },
  ],
  cards: [
    { front: 'What does `assert cond, msg` do?', back: 'Nothing if cond is truthy; otherwise raises `AssertionError(msg)`.' },
    { front: 'Arrange-Act-Assert?', back: 'Set up inputs, call the code once, check the result. One behavior per test.' },
    { front: 'Three kinds of test cases?', back: 'Happy path, edge cases (empty, one, boundaries, negatives...), and error cases.' },
    { front: 'How do you test an exception without pytest?', back: 'try: call / except TheError: pass / else: raise AssertionError("not raised").' },
    { front: 'TDD loop?', back: 'Red (failing test), green (simplest passing code), refactor (clean up under test).' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          x = -5
          try:
              assert (x > 0, "x must be positive")
              print("no error")
          except AssertionError:
              print("caught")
        `,
        options: ['caught', 'no error', 'SyntaxError', 'caught\nno error'],
        answer: 1,
        explain:
          'The parentheses make one non-empty **tuple**, which is always truthy, so the assert can never fail. Python even warns "assertion is always true". Write `assert x > 0, "x must be positive"` without parentheses.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import math

          print(0.1 + 0.2 == 0.3)
          print(math.isclose(0.1 + 0.2, 0.3))
        `,
        options: ['True\nTrue', 'False\nTrue', 'False\nFalse', 'True\nFalse'],
        answer: 1,
        explain:
          'Floats are binary approximations; 0.1 + 0.2 is 0.30000000000000004. Tests on float results should use `math.isclose` (or `pytest.approx`), or round to a fixed number of places.' },
      { kind: 'mcq', q: '`average(nums)` has two tests: `[1, 2, 3] -> 2` and `[10] -> 10`. Which missing case is most likely to expose a crash?',
        options: ['`[4, 5, 6] -> 5`', '`[]` (empty list)', '`[100] -> 100`', '`[2, 2] -> 2`'],
        answer: 1,
        explain:
          'An empty list makes `sum(nums) / len(nums)` divide by zero. The other options are more happy-path cases the existing tests already cover. Ask "what is the emptiest, smallest, weirdest valid input?"' },
      { kind: 'mcq', q: '`clamp(n, low, high)` is tested with `clamp(5, 0, 10) == 5` and `clamp(-3, 0, 10) == 0`. Which test is still missing?',
        options: [
          '`clamp(6, 0, 10) == 6`',
          'A value above `high`, e.g. `clamp(15, 0, 10) == 10`',
          '`clamp(5, 0, 10) == 5` again with different variable names',
          'A test that prints the result',
        ],
        answer: 1,
        explain:
          'The tests cover "inside" and "below", but not "above" - the upper bound could be completely broken. Cover every branch of the behavior; then add exact boundaries (`clamp(10, 0, 10)`).' },
      { kind: 'mcq', q: 'A test passes on your machine but fails randomly in CI. It calls `random.choice` and checks `date.today()`. What is the best fix?',
        options: [
          'Re-run CI until it passes',
          'Delete the test',
          'Make the inputs deterministic: seed or inject the random source and pass the date in as a parameter',
          'Wrap the assert in try/except',
        ],
        answer: 2,
        explain:
          'This is a flaky test caused by hidden inputs (randomness, the clock). Designing functions to receive these as parameters makes them testable with fixed values - a good design pressure tests put on code.' },
      { kind: 'mcq', q: 'In TDD, why do you run a new test and watch it FAIL before writing the code?',
        options: [
          'It is a tradition with no practical purpose',
          'To prove the test can actually detect the missing behavior - a test that never fails protects nothing',
          'Because pytest requires one failure first',
          'To make the code run faster',
        ],
        answer: 1,
        explain:
          'If the test passes before the feature exists, it is testing the wrong thing (like the try/except test without `else`). Seeing red first confirms the test is wired up correctly.' },
      { kind: 'mcq', q: 'Which test name is most useful when it shows up as FAILED in a CI report?',
        options: ['`test_1`', '`test_cart`', '`test_total_applies_discount_before_tax`', '`test_it_works`'],
        answer: 2,
        explain:
          'A good name states the behavior, so the report alone tells you what broke. The others force you to open the file to find out.' },
    ],
    exercise: { kind: 'exercise', id: 'py-testing-test', lang: 'python',
      prompt: md`
        Now **you** write the tests. Write \`check_is_leap(is_leap)\`: it receives some implementation of
        \`is_leap(year)\` and must use \`assert\` to verify it, raising \`AssertionError\` if it is wrong.

        The rule: a year is a leap year if divisible by 4, **except** years divisible by 100, which are
        leap years only if divisible by 400.

        Our tests run your checker against a correct version (must not raise) and several realistic
        buggy versions (each must raise \`AssertionError\`). Choose your cases carefully!
      `,
      starter: md`
        def check_is_leap(is_leap):
            assert is_leap(2024)
      `,
      solution: md`
        def check_is_leap(is_leap):
            cases = {
                2024: True,   # divisible by 4
                2023: False,  # not divisible by 4
                1900: False,  # divisible by 100, not 400
                2000: True,   # divisible by 400
                2100: False,
                2400: True,
            }
            for year, expected in cases.items():
                got = is_leap(year)
                assert got == expected, f"is_leap({year}) gave {got}, expected {expected}"
      `,
      tests: [
        { name: 'accepts a correct implementation', code: md`
          def good(y):
              return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)
          check_is_leap(good)
        ` },
        { name: 'catches "every 4th year" bug (ignores the 100 rule)', code: md`
          def bad(y):
              return y % 4 == 0
          try:
              check_is_leap(bad)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checker did not catch this bug")
        ` },
        { name: 'catches "forgot the 400 rule" bug', code: md`
          def bad(y):
              return y % 4 == 0 and y % 100 != 0
          try:
              check_is_leap(bad)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checker did not catch this bug")
        ` },
        { name: 'catches "forgot the divisible-by-4 check" bug', code: md`
          def bad(y):
              return y % 400 == 0 or y % 100 != 0
          try:
              check_is_leap(bad)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checker did not catch this bug")
        ` },
        { name: 'catches "always False" bug', code: md`
          def bad(y):
              return False
          try:
              check_is_leap(bad)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checker did not catch this bug")
        ` },
        { name: 'catches a hard-coded 2000 special case bug', code: md`
          def bad(y):
              return y == 2000 or (y % 4 == 0 and y % 100 != 0)
          try:
              check_is_leap(bad)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checker did not catch this bug")
        ` },
      ],
      hints: [
        'Think about which kinds of years exercise each part of the rule: ordinary years, every-4th years, centuries, and 400-year centuries.',
        'You need at least: a normal leap year (2024), a non-leap year (2023), a century that is not a leap year (1900), and one that is (2000). One known-answer special case is not enough - add a second 400-year (2400).',
        'Loop over a dict of `{year: expected}` and `assert is_leap(year) == expected, f"..."` for each.',
      ] },
  },
};

export default lesson;
