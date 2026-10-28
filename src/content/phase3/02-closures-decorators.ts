import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-decorators',
  title: 'Closures and decorators',
  minutes: 18,
  summary:
    'Treat functions as values, understand closures and the late-binding trap, and write production decorators: timing, retry, caching and access checks.',
  blocks: [
    { kind: 'text', md: md`
      In Python, functions are **first-class objects**: you can assign them to names, store them in
      dicts, pass them as arguments and return them from other functions.

      You already rely on this with \`sorted(..., key=len)\`. Decorators, callbacks, strategies and
      dependency injection are all built on the same idea.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def shout(text):
          return text.upper() + "!"

      speak = shout                  # no (): just another name
      handlers = {"loud": shout, "quiet": str.lower}

      print(speak("hi"))                  # HI!
      print(handlers["quiet"]("HeLLo"))   # hello
      print(shout.__name__)               # shout
    ` },
    { kind: 'mcq', q: 'A button API expects a callback: `button.on_click(save)`. A teammate writes `button.on_click(save())`. What gets registered?',
      options: [
        'The `save` function, same as before',
        'Whatever `save()` returned when that line ran (probably None) - and `save` already ran once, too early',
        'A copy of `save`',
        'A lambda that calls `save` later',
      ],
      answer: 1,
      explain:
        'The parentheses call the function immediately and pass its **return value**. To pass the function itself, leave them off. This distinction is the foundation of callbacks, `key=` functions and decorators.' },
    { kind: 'text', md: md`
      ## Closures
      A function defined inside another function can use the outer function's variables - even after
      the outer function has returned. The inner function plus the variables it remembers is a
      **closure**. This gives you "function factories": functions that build configured functions.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def make_multiplier(factor):
          def multiply(x):
              return x * factor     # factor comes from outside
          return multiply

      double = make_multiplier(2)
      triple = make_multiplier(3)
      print(double(5), triple(5))   # 10 15
    ` },
    { kind: 'text', md: md`
      Reading an outer variable just works. To **rebind** it (\`count += 1\`), declare it \`nonlocal\`;
      otherwise Python treats \`count\` as a new local variable of the inner function.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def make_counter():
            count = 0
            def inc():
                nonlocal count
                count += 1
                return count
            return inc

        a = make_counter()
        b = make_counter()
        a()
        a()
        print(a(), b())
      `,
      options: ['3 3', '3 1', '1 1', 'UnboundLocalError'],
      answer: 1,
      explain:
        'Each call to `make_counter()` creates a new `count` variable, so `a` and `b` have independent state. `a` was called three times in total, `b` once. A closure is a lightweight alternative to a class with one method.' },
    { kind: 'text', md: md`
      ## Late binding: closures capture variables, not values
      A closure does not copy the value when it is created. It looks the variable up **when it runs**.
      Usually that's what you want. In a loop it's a classic trap.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        funcs = []
        for i in range(3):
            funcs.append(lambda: i)

        print([f() for f in funcs])
      `,
      options: ['[0, 1, 2]', '[2, 2, 2]', '[3, 3, 3]', '[0, 0, 0]'],
      answer: 1,
      explain:
        'All three lambdas refer to the **same** variable `i`, and by the time they run the loop has finished with `i == 2`. (Not 3: `range(3)` stops at 2.) Each lambda is "return whatever i is now", not "return the i from back then".' },
    { kind: 'text', md: md`
      Two standard fixes: a default argument (evaluated once, when the function is **defined**), or a
      factory function, which gives each closure its own scope.
    ` },
    { kind: 'code', lang: 'python', code: md`
      funcs = []
      for i in range(3):
          funcs.append(lambda i=i: i)    # default captured now
      print([f() for f in funcs])        # [0, 1, 2]

      def make_getter(value):            # new scope per call
          return lambda: value
      getters = [make_getter(i) for i in range(3)]
      print([g() for g in getters])      # [0, 1, 2]
    ` },
    { kind: 'text', md: md`
      ## Decorators
      A **decorator** is a function that takes a function and returns a replacement - usually a
      wrapper that adds behavior before and after the original call.

      \`@log_calls\` above a \`def\` is pure syntax sugar for \`add = log_calls(add)\`, run once, right
      after the function is defined.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def log_calls(func):
          def wrapper(*args, **kwargs):
              print(f"calling {func.__name__}{args}")
              result = func(*args, **kwargs)
              print(f"{func.__name__} returned {result}")
              return result
          return wrapper

      @log_calls
      def add(a, b):
          return a + b

      add(2, 3)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def register(func):
            print("registering", func.__name__)
            return func

        @register
        def hello():
            print("hello!")

        print("start")
        hello()
      `,
      options: [
        'start\nregistering hello\nhello!',
        'registering hello\nstart\nhello!',
        'start\nhello!',
        'registering hello\nstart\nregistering hello\nhello!',
      ],
      answer: 1,
      explain:
        'The decorator runs once, at definition time (`hello = register(hello)`), before "start". It returns the original function unchanged, so calling `hello()` later does not re-run `register`. Web frameworks use exactly this to register routes at import time.' },
    { kind: 'text', md: md`
      ## functools.wraps: keep the function's identity
      The wrapper **replaces** the original, so by default \`__name__\`, \`__doc__\` and the signature
      shown by tools become the wrapper's. That breaks logs, error reports, \`help()\` and frameworks
      that inspect functions. Always decorate your wrapper with \`@functools.wraps(func)\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import functools

        def plain(func):
            def wrapper(*args):
                return func(*args)
            return wrapper

        def careful(func):
            @functools.wraps(func)
            def wrapper(*args):
                return func(*args)
            return wrapper

        @plain
        def load(): pass

        @careful
        def save(): pass

        print(load.__name__, save.__name__)
      `,
      options: ['load save', 'wrapper save', 'wrapper wrapper', 'load wrapper'],
      answer: 1,
      explain:
        'Without `wraps`, the name `load` now points at the inner `wrapper` function, and it reports itself as "wrapper". `functools.wraps` copies `__name__`, `__doc__`, `__module__` and more onto the wrapper (and sets `__wrapped__`).' },
    { kind: 'text', md: md`
      ## Stacking decorators
      Decorators apply **bottom-up** (the one closest to \`def\` wraps first), so the top one ends up
      outermost. At call time, the outermost wrapper runs first.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def bold(func):
            def wrapper():
                return "<b>" + func() + "</b>"
            return wrapper

        def italic(func):
            def wrapper():
                return "<i>" + func() + "</i>"
            return wrapper

        @bold
        @italic
        def greet():
            return "hi"

        print(greet())
      `,
      options: ['<i><b>hi</b></i>', '<b><i>hi</i></b>', '<b>hi</b><i>hi</i>', '<b><i>hi</b></i>'],
      answer: 1,
      explain:
        'The stack means `greet = bold(italic(greet))`. Calling it runs bold\'s wrapper, which calls italic\'s wrapper, which calls the original. Order matters in real code too: put `@login_required` outside `@cache` or you might serve one user\'s cached page to another.' },
    { kind: 'text', md: md`
      ## Decorators with arguments
      \`@require_role("admin")\` needs **three** layers: a factory that takes the arguments and
      returns a decorator, which takes the function and returns a wrapper. It desugars to
      \`delete_account = require_role("admin")(delete_account)\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import functools

      class PermissionDenied(Exception):
          pass

      def require_role(role):                 # 1. factory
          def decorator(func):                # 2. decorator
              @functools.wraps(func)
              def wrapper(user, *args, **kwargs):   # 3. wrapper
                  if role not in user["roles"]:
                      raise PermissionDenied(f"needs {role}")
                  return func(user, *args, **kwargs)
              return wrapper
          return decorator

      @require_role("admin")
      def delete_account(user, account_id):
          return f"deleted {account_id}"

      print(delete_account({"roles": ["admin"]}, 42))
    ` },
    { kind: 'mcq', q: 'A teammate writes `@require_role` (no parentheses, no argument) above `delete_account`. What happens?',
      options: [
        'It works and defaults to no role check',
        'Python raises a SyntaxError at the decorator line',
        '`require_role` receives the function as `role`, so `delete_account` becomes the inner `decorator`; calling it with two arguments raises TypeError',
        'The role check runs, but on every role',
      ],
      answer: 2,
      explain:
        '`@require_role` means `delete_account = require_role(delete_account)`: the function lands in the `role` parameter and you get back `decorator`, which takes one argument. Mixing up "decorator" and "decorator factory" is the most common decorator bug - the parentheses matter.' },
    { kind: 'text', md: md`
      ## Decorators in real code bases
      - **Timing / metrics**: measure every call to a slow function and report it.
      - **Retry** with backoff around flaky network calls.
      - **Caching**: \`@functools.cache\` and \`@functools.lru_cache(maxsize=1024)\` memoize results.
      - **Access checks**: \`@login_required\`, \`@require_role("admin")\`.
      - **Registration**: \`@app.get("/users")\` in FastAPI, \`@pytest.fixture\`.

      Build them with injected dependencies (clock, sleep, reporter) so they're testable.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import functools
      import time

      def timed(clock=time.perf_counter, report=print):
          def decorator(func):
              @functools.wraps(func)
              def wrapper(*args, **kwargs):
                  start = clock()
                  try:
                      return func(*args, **kwargs)
                  finally:      # report even if func raises
                      took = clock() - start
                      report(f"{func.__name__}: {took:.3f}s")
              return wrapper
          return decorator

      fake = iter([0.0, 0.25]).__next__    # a fake clock
      @timed(clock=fake)
      def build_report():
          return "done"

      print(build_report())   # build_report: 0.250s / done
    ` },
    { kind: 'text', md: md`
      \`@functools.cache\` stores results keyed by the arguments, so repeat calls become dict lookups.
      Use it only for **pure** functions (same arguments, same result), and the arguments must be
      hashable. \`lru_cache(maxsize=...)\` caps memory by evicting the least recently used entries.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import functools

      calls = 0

      @functools.cache
      def fib(n):
          global calls
          calls += 1
          return n if n < 2 else fib(n - 1) + fib(n - 2)

      print(fib(30), calls)   # 832040 31 (not 1.6 million calls)
    ` },
    { kind: 'fill', q: 'Fill in what `@timer` above `def f(): ...` is shorthand for: `f = ____`',
      accept: ['timer(f)', 'f = timer(f)'],
      explain:
        'A decorator line just calls the decorator with the function and rebinds the name to whatever it returns. With arguments, `@timer(unit="ms")` is `f = timer(unit="ms")(f)`.' },
    { kind: 'exercise', id: 'p3-decorators-ex', lang: 'python',
      prompt: md`
        Payments calls a flaky API. Write a decorator factory
        \`retry(times, exceptions=(Exception,), delay=1.0, sleep=time.sleep)\`:

        - Call the function up to \`times\` attempts in total, passing all arguments through and
          returning its result.
        - If it raises one of \`exceptions\`, call \`sleep(wait)\` and try again. Waits double each time:
          \`delay\`, \`2 * delay\`, \`4 * delay\`... Every **call** starts again from \`delay\`.
        - After the last failed attempt, re-raise the error (no sleep after the final failure).
        - Any other exception propagates immediately, with no retry.
        - Keep the function's \`__name__\` and \`__doc__\`.
        - \`times < 1\` raises \`ValueError\` as soon as \`retry(...)\` is called.

        The \`sleep\` parameter is **dependency injection**: tests pass a fake so nobody waits.
      `,
      starter: md`
        import functools
        import time


        def retry(times, exceptions=(Exception,), delay=1.0, sleep=time.sleep):
            def decorator(func):
                def wrapper(*args, **kwargs):
                    return func(*args, **kwargs)
                return wrapper
            return decorator
      `,
      solution: md`
        import functools
        import time


        def retry(times, exceptions=(Exception,), delay=1.0, sleep=time.sleep):
            if times < 1:
                raise ValueError(f"times must be >= 1, got {times}")

            def decorator(func):
                @functools.wraps(func)
                def wrapper(*args, **kwargs):
                    wait = delay
                    for attempt in range(1, times + 1):
                        try:
                            return func(*args, **kwargs)
                        except exceptions:
                            if attempt == times:
                                raise
                            sleep(wait)
                            wait *= 2
                return wrapper
            return decorator
      `,
      tests: [
        { name: 'first success returns immediately, no sleeping', code: md`
          sleeps = []
          calls = []

          @retry(times=3, sleep=sleeps.append)
          def add(a, b=0):
              calls.append(1)
              return a + b

          assert add(2, b=3) == 5
          assert len(calls) == 1 and sleeps == []
        ` },
        { name: 'retries with exponential backoff, then succeeds', code: md`
          sleeps = []
          attempts = []

          @retry(times=4, delay=0.5, sleep=sleeps.append)
          def flaky():
              attempts.append(1)
              if len(attempts) < 3:
                  raise ConnectionError("try again")
              return "ok"

          assert flaky() == "ok"
          assert len(attempts) == 3, f"expected 3 attempts, got {len(attempts)}"
          assert sleeps == [0.5, 1.0], f"expected waits [0.5, 1.0], got {sleeps}"
        ` },
        { name: 'gives up after `times` attempts and re-raises', code: md`
          sleeps = []
          attempts = []

          @retry(times=3, sleep=sleeps.append)
          def always_down():
              attempts.append(1)
              raise TimeoutError(f"attempt {len(attempts)}")

          try:
              always_down()
          except TimeoutError as e:
              assert str(e) == "attempt 3", f"re-raise the last error, got {e}"
          else:
              raise AssertionError("expected TimeoutError")
          assert len(attempts) == 3
          assert sleeps == [1.0, 2.0], f"no sleep after the last failure; got {sleeps}"
        ` },
        { name: 'other exceptions are not retried', code: md`
          sleeps = []
          attempts = []

          @retry(times=5, exceptions=(ConnectionError,), sleep=sleeps.append)
          def buggy():
              attempts.append(1)
              raise KeyError("a bug, not a blip")

          try:
              buggy()
          except KeyError:
              pass
          else:
              raise AssertionError("KeyError should propagate")
          assert len(attempts) == 1 and sleeps == []
        ` },
        { name: 'keeps __name__ and __doc__', code: md`
          @retry(times=2, sleep=lambda s: None)
          def fetch_user():
              """Fetch a user from the API."""

          assert fetch_user.__name__ == "fetch_user", fetch_user.__name__
          assert fetch_user.__doc__ == "Fetch a user from the API."
        ` },
        { name: 'each call gets fresh attempts and backoff', code: md`
          sleeps = []
          state = {"fail": 1}

          @retry(times=2, sleep=sleeps.append)
          def sometimes():
              if state["fail"]:
                  state["fail"] -= 1
                  raise ConnectionError
              return "ok"

          assert sometimes() == "ok"
          state["fail"] = 1
          assert sometimes() == "ok", "second call should get its own attempts"
          assert sleeps == [1.0, 1.0], f"backoff should restart per call: {sleeps}"
        ` },
        { name: 'times < 1 is rejected immediately', code: md`
          try:
              retry(times=0)
          except ValueError:
              pass
          else:
              raise AssertionError("retry(times=0) should raise ValueError")
        ` },
      ],
      hints: [
        'Three layers: `retry(...)` validates and returns `decorator`; `decorator(func)` returns `wrapper`; `wrapper(*args, **kwargs)` does the loop. Put `@functools.wraps(func)` on the wrapper.',
        'Inside `wrapper`, loop `for attempt in range(1, times + 1)` with `try: return func(*args, **kwargs)` and `except exceptions:` (a tuple works there).',
        'Keep `wait = delay` as a local inside `wrapper` so each call restarts. In the except: if it was the last attempt, bare `raise`; otherwise `sleep(wait)` then `wait *= 2`.',
      ] },
  ],
  cards: [
    { front: 'What is a closure?', back: 'An inner function plus the outer variables it remembers. It can read them after the outer function has returned.' },
    { front: 'Why does `[lambda: i for i in range(3)]` return 2, 2, 2?', back: 'Late binding: closures look up `i` when called, and all share one variable. Fix with `lambda i=i: i` or a factory function.' },
    { front: 'When do you need `nonlocal`?', back: 'To rebind (assign to) a variable from an enclosing function. Reading it needs nothing.' },
    { front: 'What does `@deco` above `def f` mean? And `@deco(x)`?', back: '`f = deco(f)`, run once at definition time. With arguments: `f = deco(x)(f)` - a factory returning the real decorator.' },
    { front: 'Why use `functools.wraps` in every decorator?', back: 'It copies the original `__name__`, `__doc__` etc. onto the wrapper (and sets `__wrapped__`), so logs, help() and frameworks see the real function.' },
    { front: 'Order of stacked decorators?', back: 'Applied bottom-up (closest to def first), so the top decorator is outermost and runs first at call time.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          fs = [lambda x, i=i: x + i for i in range(3)]
          gs = [lambda x: x + i for i in range(3)]
          print(fs[0](10), gs[0](10))
        `,
        options: ['10 10', '10 12', '12 12', 'NameError'],
        answer: 1,
        explain:
          '`fs` captured each `i` as a default value at definition time, so `fs[0]` adds 0. `gs` closes over the comprehension\'s single `i`, which ends at 2 - so every `gs` function adds 2. Comprehensions have their own scope, but late binding still applies inside it.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def make():
              count = 0
              def inc():
                  count += 1
                  return count
              return inc

          try:
              make()()
          except Exception as e:
              print(type(e).__name__)
        `,
        options: ['NameError', 'UnboundLocalError', '1', 'SyntaxError'],
        answer: 1,
        explain:
          'Because `inc` assigns to `count`, Python compiles `count` as a local of `inc`. `count += 1` then reads that local before it has a value: UnboundLocalError. `nonlocal count` fixes it.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def tag(name):
              print("make", name)
              def deco(func):
                  print("apply", name)
                  def wrapper():
                      print("call", name)
                      return func()
                  return wrapper
              return deco

          @tag("A")
          @tag("B")
          def f():
              print("body")

          f()
        `,
        options: [
          'make B\napply B\nmake A\napply A\ncall A\ncall B\nbody',
          'make A\nmake B\napply B\napply A\ncall A\ncall B\nbody',
          'make A\nmake B\napply A\napply B\ncall A\ncall B\nbody',
          'make A\nmake B\napply B\napply A\ncall B\ncall A\nbody',
        ],
        answer: 1,
        explain:
          'The decorator **expressions** `tag("A")` and `tag("B")` are evaluated top to bottom first. Then the decorators are applied bottom-up: B wraps `f`, A wraps the result. At call time the outermost wrapper (A) runs first.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import functools

          @functools.cache
          def total(items):
              return sum(items)

          print(total((1, 2)))
          try:
              print(total([1, 2]))
          except TypeError:
              print("TypeError")
        `,
        options: ['3\n3', '3\nTypeError', 'TypeError\nTypeError', '3'],
        answer: 1,
        explain:
          'The cache uses the arguments as a dict key, so they must be hashable. A tuple works; a list raises `TypeError: unhashable type`. Convert to a tuple (or frozenset) before calling a cached function.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import functools

          def count_calls(func):
              @functools.wraps(func)
              def wrapper(*args):
                  wrapper.calls += 1
                  return func(*args)
              wrapper.calls = 0
              return wrapper

          @count_calls
          def a(): pass

          @count_calls
          def b(): pass

          a()
          a()
          b()
          print(a.calls, b.calls)
        `,
        options: ['3 3', '2 1', '3 0', 'AttributeError'],
        answer: 1,
        explain:
          'Each decoration runs `count_calls` again, creating a brand-new `wrapper` function object with its own `calls` attribute. Functions are objects, so attaching state to them works.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import functools

          def double_result(func):
              @functools.wraps(func)
              def wrapper(x):
                  return func(x) * 2
              return wrapper

          @double_result
          def inc(x):
              return x + 1

          print(inc(1), inc.__wrapped__(1))
        `,
        options: ['4 4', '4 2', '2 2', 'AttributeError'],
        answer: 1,
        explain:
          '`functools.wraps` stores the original function as `__wrapped__`. Calling it bypasses the decorator - handy in unit tests that want to test the core logic without retries, caching or auth.' },
      { kind: 'mcq', q: 'Why is `@functools.cache` a poor fit for `def get_price(product_id): return db.fetch_price(product_id)`?',
        options: [
          'It only works on recursive functions',
          'Prices change, but the cache keeps the first answer forever (stale data), and it grows without limit',
          'Integers cannot be cache keys',
          'It makes the function run twice',
        ],
        answer: 1,
        explain:
          '`cache` assumes a pure function. A database read is not: the answer changes over time. Use a cache with expiry (TTL) or explicit invalidation, and bound its size.' },
      { kind: 'fill', q: 'With arguments, `@retry(3)` above `def fetch` is shorthand for `fetch = ____`',
        accept: ['retry(3)(fetch)', 'fetch = retry(3)(fetch)'],
        explain:
          '`retry(3)` runs first and returns the real decorator, which is then called with `fetch`. That is why decorators with arguments need the extra factory layer.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-decorators-test', lang: 'python',
      prompt: md`
        \`functools.cache\` never expires. Write \`ttl_cache(seconds, clock=time.monotonic)\`, a decorator
        factory that caches results for a limited time:

        - Results are cached per combination of positional **and** keyword arguments.
        - A cached entry is fresh while \`clock() - stored_at < seconds\`; once that age is reached,
          the function is called again and the new result is cached.
        - If the function raises, nothing is cached (the next call tries again).
        - Unhashable arguments raise \`TypeError\`.
        - The wrapper has a \`cache_clear()\` method, and keeps \`__name__\`/\`__doc__\`.

        \`clock\` is injected so tests control time without waiting.
      `,
      starter: md`
        import functools
        import time


        def ttl_cache(seconds, clock=time.monotonic):
            def decorator(func):
                return func
            return decorator
      `,
      solution: md`
        import functools
        import time


        def ttl_cache(seconds, clock=time.monotonic):
            def decorator(func):
                cache = {}

                @functools.wraps(func)
                def wrapper(*args, **kwargs):
                    key = (args, tuple(sorted(kwargs.items())))
                    now = clock()
                    if key in cache:
                        value, stored_at = cache[key]
                        if now - stored_at < seconds:
                            return value
                    value = func(*args, **kwargs)
                    cache[key] = (value, now)
                    return value

                wrapper.cache_clear = cache.clear
                return wrapper
            return decorator
      `,
      tests: [
        { name: 'caches per positional and keyword arguments', code: md`
          class FakeClock:
              def __init__(self):
                  self.now = 0.0

              def __call__(self):
                  return self.now

          clock = FakeClock()
          calls = []

          @ttl_cache(seconds=10, clock=clock)
          def price(sku, currency="USD"):
              calls.append(sku)
              return f"{sku}-{currency}-{len(calls)}"

          assert price("A") == "A-USD-1"
          assert price("A") == "A-USD-1", "second call should be cached"
          assert price("B") == "B-USD-2"
          assert price("A", currency="EUR") == "A-EUR-3"
          assert len(calls) == 3
        ` },
        { name: 'entries expire after `seconds`', code: md`
          clock = FakeClock()
          calls = []

          @ttl_cache(seconds=10, clock=clock)
          def rate(code):
              calls.append(code)
              return len(calls)

          assert rate("EUR") == 1
          clock.now = 9.9
          assert rate("EUR") == 1, "still fresh at 9.9s"
          clock.now = 10.0
          assert rate("EUR") == 2, "expired at exactly 10s: recompute"
          clock.now = 15.0
          assert rate("EUR") == 2, "the new result should be cached again"
        ` },
        { name: 'exceptions are not cached', code: md`
          clock = FakeClock()
          attempts = []

          @ttl_cache(seconds=60, clock=clock)
          def load(key):
              attempts.append(key)
              if len(attempts) == 1:
                  raise ConnectionError("blip")
              return key.upper()

          try:
              load("a")
          except ConnectionError:
              pass
          else:
              raise AssertionError("the first call should raise")
          assert load("a") == "A"
          assert load("a") == "A"
          assert len(attempts) == 2
        ` },
        { name: 'cache_clear() forgets everything', code: md`
          clock = FakeClock()
          calls = []

          @ttl_cache(seconds=60, clock=clock)
          def f(x):
              calls.append(x)
              return x * 2

          f(1)
          f(1)
          f.cache_clear()
          f(1)
          assert len(calls) == 2, calls
        ` },
        { name: 'unhashable arguments raise TypeError', code: md`
          @ttl_cache(seconds=5, clock=FakeClock())
          def total(items):
              return sum(items)

          try:
              total([1, 2])
          except TypeError:
              pass
          else:
              raise AssertionError("expected TypeError for a list argument")
        ` },
        { name: 'keeps __name__ and __doc__', code: md`
          @ttl_cache(seconds=5, clock=FakeClock())
          def exchange_rate(code):
              """Look up today's rate."""
              return 1.0

          assert exchange_rate.__name__ == "exchange_rate"
          assert exchange_rate.__doc__ == "Look up today's rate."
        ` },
      ],
      hints: [
        'Keep a dict inside `decorator` (one cache per decorated function), mapping a key to `(value, stored_at)`.',
        'Build a hashable key from both kinds of arguments: `(args, tuple(sorted(kwargs.items())))`. Using it as a dict key raises TypeError for unhashable values automatically.',
        'Only store into the cache after `func` returns successfully. Attach `wrapper.cache_clear = cache.clear` before returning the wrapper.',
      ] },
  },
};

export default lesson;
