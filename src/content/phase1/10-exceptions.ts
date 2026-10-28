import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-exceptions',
  title: 'Errors and exceptions',
  minutes: 17,
  summary:
    'Read tracebacks, catch only what you can handle, raise clear errors, and design custom exceptions.',
  blocks: [
    { kind: 'text', md: md`
      An **exception** is an object Python *raises* when something goes wrong. Raising stops the current
      line and **unwinds the call stack**: each function is abandoned in turn until some \`try\` catches
      it. If nothing does, the program stops and prints a **traceback**.

      Errors aren't failures of you as a programmer - they're messages. Learning to read them fast is a core skill.
    ` },
    { kind: 'code', lang: 'text', code: md`
      Traceback (most recent call last):
        File "report.py", line 9, in <module>
          print_report(rows)
        File "report.py", line 5, in print_report
          avg = total / len(rows)
      ZeroDivisionError: division by zero
    ` },
    { kind: 'text', md: md`
      Read a traceback **bottom-up**:

      1. The last line: exception **type** and **message** - *what* happened.
      2. Just above: the exact line that failed - *where*.
      3. Further up: the chain of calls that led there. Find the first frame in **your** code.
    ` },
    { kind: 'mcq', q: 'Given the traceback above, what is the most useful conclusion?',
      options: [
        'Line 9 is wrong: `print_report` should not be called',
        '`rows` was empty when `print_report` ran, so `len(rows)` was 0',
        'Python cannot divide floats',
        '`total` is undefined',
      ],
      answer: 1,
      explain:
        'The bottom line says division by zero, on `total / len(rows)`, so `len(rows)` was 0. Line 9 is just the caller. The fix is deciding what an empty report should do (guard clause or a clear error), not deleting the call.' },
    { kind: 'text', md: md`
      ## The usual suspects
      | Exception | Typical cause |
      | --- | --- |
      | \`ValueError\` | right type, bad value: \`int("12a")\` |
      | \`TypeError\` | wrong type: \`"5" + 5\` |
      | \`KeyError\` | missing dict key: \`d["nope"]\` |
      | \`IndexError\` | list index out of range |
      | \`ZeroDivisionError\` | dividing by 0 |
      | \`AttributeError\` | \`None.strip()\`, typo in a method name |
    ` },
    { kind: 'mcq', q: 'A function returned `None` by mistake, and the next line runs `name.strip()`. Which exception do you expect?',
      options: ['TypeError', 'ValueError', 'AttributeError', 'KeyError'],
      answer: 2,
      explain:
        '`None` has no `.strip` attribute, so you get `AttributeError: \'NoneType\' object has no attribute \'strip\'`. Seeing `NoneType` in an error almost always means "something returned None that I thought returned a value" - often a missing `return`.' },
    { kind: 'text', md: md`
      ## try / except / else / finally
      - \`try\`: the code that might fail. Keep it **small**.
      - \`except SomeError\`: runs only if that type (or a subclass) was raised in \`try\`.
      - \`else\`: runs only if \`try\` raised **nothing** - the "success path".
      - \`finally\`: runs **no matter what**, even after \`return\` - for cleanup.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def parse(s):
            try:
                n = int(s)
            except ValueError:
                print("bad:", s)
                return None
            else:
                print("ok:", n)
                return n
            finally:
                print("done")

        parse("7")
        parse("x")
      `,
      options: [
        'ok: 7\nbad: x',
        'ok: 7\ndone\nbad: x\ndone',
        'ok: 7\ndone\nbad: x',
        'done\nok: 7\ndone\nbad: x',
      ],
      answer: 1,
      explain:
        'Success: `else` runs, then `finally`. Failure: `except` runs, then `finally`. `finally` runs even though both branches `return` - the return waits until cleanup is done.' },
    { kind: 'text', md: md`
      ## Catch specific exceptions only
      A bare \`except:\` (or \`except Exception: pass\`) catches **everything** - including your typos
      (\`NameError\`) and real bugs. The program keeps going with wrong data, and the bug surfaces
      somewhere far away. Catch only the exceptions you expect **and know how to handle**.
    ` },
    { kind: 'mcq', q: 'What is the real danger in this code?',
      code: md`
        try:
            total = compute_totl(rows)
        except:
            total = 0
      `,
      lang: 'python',
      options: [
        'None, it is a safe default',
        'The typo raises NameError, which is silently swallowed: total is always 0',
        'It is slower than an if-check',
        '`except:` is a syntax error in Python 3',
      ],
      answer: 1,
      explain:
        '`compute_totl` does not exist, so every run raises NameError, the bare except hides it, and every report shows 0. Write `except SomeSpecificError:` so unexpected bugs still crash loudly where you can see them.' },
    { kind: 'text', md: md`
      ## Raising clear errors
      When your function gets input it can't handle, **raise** instead of returning a weird value.
      A good message says what was expected **and** what was received.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def set_age(age):
          if not isinstance(age, int):
              raise TypeError(f"age must be an int, got {type(age).__name__}")
          if age < 0:
              raise ValueError(f"age must be >= 0, got {age}")
          return age
    ` },
    { kind: 'text', md: md`
      ## Custom exceptions
      For your own domain errors, define a class that inherits from \`Exception\`. A small hierarchy
      lets callers catch broadly (\`AppError\`) or narrowly (\`NotFoundError\`). \`except\` matches the
      class **and its subclasses**, and the first matching clause wins.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class AppError(Exception):
            pass

        class NotFoundError(AppError):
            pass

        try:
            raise NotFoundError("user 7")
        except AppError as e:
            print("app:", e)
        except NotFoundError as e:
            print("not found:", e)
      `,
      options: ['not found: user 7', 'app: user 7', 'app: user 7\nnot found: user 7', 'NotFoundError'],
      answer: 1,
      explain:
        'Clauses are checked top to bottom. `NotFoundError` is a subclass of `AppError`, so the first clause matches and the second never runs. Put specific exceptions **before** general ones.' },
    { kind: 'text', md: md`
      ## EAFP vs LBYL
      **LBYL** ("look before you leap") checks first: \`if key in d:\`. **EAFP** ("easier to ask forgiveness
      than permission") just tries and handles the failure. Python code often prefers EAFP, especially
      when the check could become false between checking and acting (files, network).
    ` },
    { kind: 'code', lang: 'python', code: md`
      config = {"host": "localhost"}  # no "port" key

      # LBYL
      if "port" in config:
          port = int(config["port"])
      else:
          port = 8080

      # EAFP
      try:
          port = int(config["port"])
      except KeyError:
          port = 8080
      print(port)
    ` },
    { kind: 'mcq', q: 'Your code checks `if path.exists():` and then opens the file. Why do experienced devs often prefer EAFP here?',
      options: [
        'Because `exists()` is deprecated',
        'The file can be deleted between the check and the open, so you must handle the error anyway',
        'Because try/except is always faster',
        'Because LBYL is not allowed by PEP 8',
      ],
      answer: 1,
      explain:
        'This is a race condition ("time of check to time of use"). Another process can change the file after your check. Trying the open and catching `FileNotFoundError` handles every case in one place. For cheap pure checks (is a number negative?) LBYL is perfectly fine.' },
    { kind: 'text', md: md`
      ## Validate at the boundaries
      Validate data where it **enters** your program (user input, files, APIs), convert it to clean
      types, and fail fast with a clear message. Then the rest of your code can trust its inputs.
    ` },
    { kind: 'fill', q: 'Write the clause header that catches a ValueError and binds it to the name `e`:',
      accept: ['except ValueError as e:', 'except ValueError as e'],
      explain: '`except ValueError as e:` gives you the exception object; `str(e)` is its message.' },
    { kind: 'exercise', id: 'py-exceptions-ex', lang: 'python',
      prompt: md`
        Build the error handling for a small inventory. Define:

        - \`InventoryError(Exception)\`, plus two subclasses \`UnknownItemError\` and \`OutOfStockError\`.
        - \`remove_stock(inventory, item, qty)\`, where \`inventory\` is a dict like \`{"apple": 5}\`:
          - \`qty\` must be a positive int, otherwise raise \`ValueError\`
          - unknown \`item\` raises \`UnknownItemError\`
          - not enough stock raises \`OutOfStockError\` with the item name in the message
          - otherwise subtract and **return** the remaining count

        Leave the inventory unchanged when an error is raised.
      `,
      starter: md`
        class InventoryError(Exception):
            pass

        # define UnknownItemError and OutOfStockError here


        def remove_stock(inventory, item, qty):
            inventory[item] -= qty
            return inventory[item]
      `,
      solution: md`
        class InventoryError(Exception):
            pass


        class UnknownItemError(InventoryError):
            pass


        class OutOfStockError(InventoryError):
            pass


        def remove_stock(inventory, item, qty):
            if not isinstance(qty, int) or qty <= 0:
                raise ValueError(f"qty must be a positive int, got {qty!r}")
            if item not in inventory:
                raise UnknownItemError(f"unknown item: {item}")
            if inventory[item] < qty:
                raise OutOfStockError(
                    f"only {inventory[item]} {item} left, wanted {qty}"
                )
            inventory[item] -= qty
            return inventory[item]
      `,
      tests: [
        { name: 'removes stock and returns what is left', code: md`
          inv = {"apple": 5}
          assert remove_stock(inv, "apple", 2) == 3
          assert inv == {"apple": 3}
        ` },
        { name: 'subclasses inherit from InventoryError', code: md`
          assert issubclass(UnknownItemError, InventoryError)
          assert issubclass(OutOfStockError, InventoryError)
        ` },
        { name: 'unknown item raises UnknownItemError', code: md`
          try:
              remove_stock({"apple": 5}, "pear", 1)
          except UnknownItemError:
              pass
          else:
              raise AssertionError("expected UnknownItemError")
        ` },
        { name: 'too few raises OutOfStockError naming the item, inventory unchanged', code: md`
          inv = {"apple": 2}
          try:
              remove_stock(inv, "apple", 3)
          except OutOfStockError as e:
              assert "apple" in str(e), "message should name the item"
          else:
              raise AssertionError("expected OutOfStockError")
          assert inv == {"apple": 2}, "inventory changed on error"
        ` },
        { name: 'zero or negative qty raises ValueError', code: md`
          for bad in (0, -1):
              try:
                  remove_stock({"apple": 5}, "apple", bad)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for {bad}")
        ` },
        { name: 'non-int qty raises ValueError', code: md`
          try:
              remove_stock({"apple": 5}, "apple", "2")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError for '2'")
        ` },
        { name: 'removing all stock is allowed', code: 'assert remove_stock({"egg": 3}, "egg", 3) == 0' },
      ],
      hints: [
        'A subclass is `class UnknownItemError(InventoryError): pass`.',
        'Do all the checks first (guard clauses that `raise`), and only change the dict once every check has passed.',
        'Order: check qty with `isinstance(qty, int)` and `qty <= 0`, then `item not in inventory`, then `inventory[item] < qty`.',
      ] },
  ],
  cards: [
    { front: 'How do you read a traceback?', back: 'Bottom-up: last line = type + message; above it = the failing line; further up = the calls that led there.' },
    { front: 'When does `else` run in try/except/else?', back: 'Only if the `try` block raised no exception.' },
    { front: 'When does `finally` run?', back: 'Always - success, exception, or `return` - so use it for cleanup.' },
    { front: 'Why avoid bare `except:`?', back: 'It swallows every error, including typos and real bugs, hiding them far from their cause.' },
    { front: 'EAFP vs LBYL?', back: 'EAFP: try it and handle the exception. LBYL: check first. Prefer EAFP when the check can go stale (files, network, shared state).' },
    { front: 'How do you define a custom exception?', back: '`class MyError(Exception): pass` - optionally under your own base class for a hierarchy.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def a():
              print("a1")
              b()
              print("a2")

          def b():
              print("b1")
              raise KeyError("k")

          try:
              a()
          except KeyError as e:
              print("caught", e)
        `,
        options: ['a1\nb1\na2\ncaught k', "a1\nb1\ncaught 'k'", 'a1\nb1\ncaught k', "a1\nb1\na2\ncaught 'k'"],
        answer: 1,
        explain:
          'The raise in `b` unwinds through `a`, so "a2" never prints. Gotcha: `str()` of a KeyError shows the key with quotes, so it prints `\'k\'`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def f():
              try:
                  return "try"
              finally:
                  print("cleanup")

          print(f())
        `,
        options: ['try\ncleanup', 'cleanup\ntry', 'cleanup', 'try'],
        answer: 1,
        explain:
          'The `return "try"` is prepared, but `finally` runs before the function actually exits, printing "cleanup". Then the caller receives "try" and prints it.' },
      { kind: 'predict', lang: 'python',
        code: md`
          try:
              try:
                  x = 1
              except ValueError:
                  print("inner")
              else:
                  int("z")
          except ValueError:
              print("outer")
        `,
        options: ['inner', 'outer', 'inner\nouter', 'nothing is printed'],
        answer: 1,
        explain:
          'The inner `except` only guards the `try` block. An error raised in `else` is not caught by its sibling `except` - it propagates to the outer handler. That is exactly why `else` exists: keep the `try` minimal.' },
      { kind: 'predict', lang: 'python',
        code: md`
          results = []
          for raw in ["3", "x", "0"]:
              try:
                  results.append(10 // int(raw))
              except ValueError:
                  results.append("bad")
              except ZeroDivisionError:
                  results.append("div0")
          print(results)
        `,
        options: ["[3, 'bad', 'div0']", "[3, 'bad', 0]", "[3.33, 'bad', 'div0']", "[3, 'bad']"],
        answer: 0,
        explain:
          '10 // 3 is 3 (floor division). "x" fails in `int()` with ValueError. "0" converts fine, then `10 // 0` raises ZeroDivisionError. Each exception type goes to its own handler and the loop continues.' },
      { kind: 'mcq', q: 'You want one handler for both `ValueError` and `TypeError`. Which is correct?',
        options: [
          '`except ValueError or TypeError:`',
          '`except (ValueError, TypeError):`',
          '`except ValueError, TypeError:`',
          '`except [ValueError, TypeError]:`',
        ],
        answer: 1,
        explain:
          'Use a tuple. `ValueError or TypeError` evaluates to just `ValueError` (the first truthy value), so TypeErrors slip through - a subtle bug that passes review.' },
      { kind: 'mcq', q: 'Which design is best for a library function that parses a price string like "12.50"?',
        options: [
          'Return -1 when the text is not a valid price',
          'Print an error and return None',
          'Raise ValueError with a message that includes the bad input',
          'Catch every exception inside and return 0.0',
        ],
        answer: 2,
        explain:
          'Sentinel values like -1 or None get silently used in later math. Raising forces the caller to decide what to do, and a message with the bad input makes debugging quick. The caller (e.g. a CLI) can catch it and show a friendly message.' },
      { kind: 'mcq', q: 'What does this print?',
        code: md`
          class AppError(Exception):
              pass

          try:
              raise ValueError("bad id")
          except AppError:
              print("app error")
          except Exception as e:
              print(type(e).__name__, e)
        `,
        lang: 'python',
        options: ['app error', 'ValueError bad id', 'Exception bad id', 'Nothing: the program crashes'],
        answer: 1,
        explain:
          'ValueError is not a subclass of AppError, so the first clause is skipped. The second matches because every built-in error inherits from Exception; `type(e).__name__` is still "ValueError".' },
    ],
    exercise: { kind: 'exercise', id: 'py-exceptions-test', lang: 'python',
      prompt: md`
        Write a config parser. Define \`ConfigError\` as a subclass of \`ValueError\`, then
        \`parse_config(text)\` that turns lines like \`port = 8080\` into a dict.

        - Ignore blank lines and lines starting with \`#\` (after stripping).
        - Strip whitespace around keys and values.
        - Values that look like ints become \`int\` (use EAFP: try \`int()\`); others stay strings.
        - Raise \`ConfigError\` mentioning the **line number** (1-based, e.g. \`"line 3"\`) when a line
          has no \`=\`, an empty key, or a key that was already defined.
      `,
      starter: md`
        def parse_config(text):
            config = {}
            for line in text.splitlines():
                key, value = line.split("=")
                config[key] = value
            return config
      `,
      solution: md`
        class ConfigError(ValueError):
            pass


        def parse_config(text):
            config = {}
            for num, raw in enumerate(text.splitlines(), start=1):
                line = raw.strip()
                if not line or line.startswith("#"):
                    continue
                if "=" not in line:
                    raise ConfigError(f"line {num}: expected key = value")
                key, value = line.split("=", 1)
                key, value = key.strip(), value.strip()
                if not key:
                    raise ConfigError(f"line {num}: empty key")
                if key in config:
                    raise ConfigError(f"line {num}: duplicate key {key!r}")
                try:
                    config[key] = int(value)
                except ValueError:
                    config[key] = value
            return config
      `,
      tests: [
        { name: 'parses keys, strips spaces, converts ints', code: md`
          cfg = parse_config("host = localhost\nport= 8080 ")
          assert cfg == {"host": "localhost", "port": 8080}, cfg
        ` },
        { name: 'skips blank lines and comments', code: md`
          cfg = parse_config("# settings\n\n   # indented comment\ndebug = yes\n")
          assert cfg == {"debug": "yes"}, cfg
        ` },
        { name: 'value may contain "="', code: md`
          cfg = parse_config("url = a=b")
          assert cfg == {"url": "a=b"}, cfg
        ` },
        { name: 'ConfigError is a ValueError', code: 'assert issubclass(ConfigError, ValueError)' },
        { name: 'missing "=" raises ConfigError with line number', code: md`
          try:
              parse_config("a = 1\n# ok\noops")
          except ConfigError as e:
              assert "line 3" in str(e), str(e)
          else:
              raise AssertionError("expected ConfigError")
        ` },
        { name: 'empty key raises ConfigError', code: md`
          try:
              parse_config(" = 5")
          except ConfigError as e:
              assert "line 1" in str(e), str(e)
          else:
              raise AssertionError("expected ConfigError")
        ` },
        { name: 'duplicate key raises ConfigError', code: md`
          try:
              parse_config("a = 1\nb = 2\na = 3")
          except ConfigError as e:
              assert "line 3" in str(e), str(e)
          else:
              raise AssertionError("expected ConfigError")
        ` },
        { name: 'empty text gives empty dict', code: 'assert parse_config("") == {}' },
        { name: 'negative numbers become ints', code: 'assert parse_config("offset = -3") == {"offset": -3}' },
      ],
      hints: [
        'Use `enumerate(text.splitlines(), start=1)` so you always know the line number for error messages.',
        'Split only on the first `=` with `line.split("=", 1)`, and check the three error cases before storing the key.',
        'For the value: `try: config[key] = int(value)` / `except ValueError: config[key] = value`.',
      ] },
  },
};

export default lesson;
