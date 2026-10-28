import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-context-managers',
  title: 'Context managers',
  minutes: 16,
  summary:
    'Know exactly what `with` guarantees, write context managers as classes and with @contextmanager, juggle many with ExitStack, and decide when to suppress errors.',
  blocks: [
    { kind: 'text', md: md`
      Some things must always be undone: close the file, release the lock, roll back the transaction,
      restore the setting you changed for a test. "Always" means even when an exception flies through.

      \`try\`/\`finally\` can do it, but it's easy to forget. A **context manager** packages the setup
      and the cleanup into one object, and \`with\` guarantees the cleanup runs.
    ` },
    { kind: 'code', lang: 'python', code: md`
      # by hand: correct, but you must remember every time
      f = open("/tmp/notes.txt", "w")
      try:
          f.write("hello\n")
      finally:
          f.close()

      # same guarantee, nothing to forget
      with open("/tmp/notes.txt", "w") as f:
          f.write("hello\n")
      print(f.closed)   # True
    ` },
    { kind: 'text', md: md`
      ## The protocol
      \`with EXPR as name:\` does this:
      1. Evaluate \`EXPR\` to get the manager, and call its \`__enter__()\`.
      2. Bind the **return value of \`__enter__\`** to \`name\`.
      3. Run the block.
      4. **Always** call \`__exit__(exc_type, exc, tb)\`: three \`None\`s on a normal exit, or the
         exception's details if the block raised (also on \`return\`, \`break\` and \`continue\`).
      5. If \`__exit__\` returns a truthy value, the exception is **swallowed**. Otherwise it continues.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class Transaction:
          """Apply changes to a dict all-or-nothing."""
          def __init__(self, data):
              self.data = data

          def __enter__(self):
              self.snapshot = dict(self.data)
              return self.data

          def __exit__(self, exc_type, exc, tb):
              if exc_type is not None:            # failed: roll back
                  self.data.clear()
                  self.data.update(self.snapshot)
              return False                        # never swallow

      balances = {"ana": 100, "bo": 0}
      try:
          with Transaction(balances) as b:
              b["ana"] -= 50
              raise RuntimeError("network down")  # before bo gets it
      except RuntimeError:
          pass
      print(balances)   # {'ana': 100, 'bo': 0}
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Noisy:
            def __enter__(self):
                print("enter")
                return "value"

            def __exit__(self, exc_type, exc, tb):
                name = exc_type.__name__ if exc_type else None
                print("exit", name)
                return False

        try:
            with Noisy() as v:
                print("body", v)
                1 / 0
                print("unreachable")
        except ZeroDivisionError:
            print("caught")
      `,
      options: [
        'enter\nbody value\nexit ZeroDivisionError\ncaught',
        'enter\nbody value\ncaught\nexit ZeroDivisionError',
        'enter\nbody value\ncaught',
        'enter\nbody value\nexit None\ncaught',
      ],
      answer: 0,
      explain:
        'The exception stops the block, then `__exit__` runs **with** the exception details, before anything outside sees it. Returning False lets it continue to the `except`. Cleanup first, then propagation - that is the whole guarantee.' },
    { kind: 'mcq', q: 'In `with open("notes.txt") as f:`, what gets bound to `f`?',
      options: [
        'Always the manager object that `open()` returned',
        'Whatever `__enter__()` returns (a file\'s `__enter__` happens to return the file itself)',
        'The return value of `__exit__`',
        'True if the file opened successfully',
      ],
      answer: 1,
      explain:
        '`as` binds the result of `__enter__`, not the manager. For files they are the same object, but `Transaction` above returns the dict, and `@contextmanager` functions return whatever they `yield`. A manager can even return None.' },
    { kind: 'text', md: md`
      ## Suppressing vs propagating
      Returning \`True\` from \`__exit__\` swallows the exception: the program continues after the
      \`with\` block as if nothing happened. That is almost never what a general-purpose manager
      should do - silent failures are the hardest bugs to find.

      When you **do** want to ignore one specific, expected error, say so with
      \`contextlib.suppress(FileNotFoundError)\`: narrow, explicit, readable.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Swallow:
            def __enter__(self):
                return self

            def __exit__(self, exc_type, exc, tb):
                return True

        def risky():
            with Swallow():
                raise ValueError("boom")
                return "inside"
            return "after with"

        print(risky())
      `,
      options: ['inside', 'after with', 'ValueError: boom', 'None'],
      answer: 1,
      explain:
        'The block stops at the raise, so `return "inside"` never runs. `__exit__` returns True, which swallows the ValueError, and execution continues after the `with` statement. Imagine this hiding a failed database write.' },
    { kind: 'text', md: md`
      ## @contextmanager: a generator does the work
      Writing a class is verbose. \`contextlib.contextmanager\` turns a generator into a context
      manager: code before \`yield\` is the setup, the yielded value is what \`as\` receives, and code
      after \`yield\` is the cleanup.

      If the block raises, the exception is **re-raised inside your generator, at the \`yield\`**. So
      cleanup must sit in a \`finally\`, or it is skipped.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from contextlib import contextmanager

      @contextmanager
      def temporary_attr(obj, name, value):
          old = getattr(obj, name)
          setattr(obj, name, value)
          try:
              yield obj               # the with-block runs here
          finally:
              setattr(obj, name, old) # runs even on errors

      class Settings:
          debug = False

      with temporary_attr(Settings, "debug", True):
          print(Settings.debug)   # True
      print(Settings.debug)       # False
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from contextlib import contextmanager

        state = {"mode": "normal"}

        @contextmanager
        def maintenance():
            state["mode"] = "maintenance"
            yield
            state["mode"] = "normal"

        try:
            with maintenance():
                raise KeyError("x")
        except KeyError:
            pass
        print(state["mode"])
      `,
      options: ['normal', 'maintenance', 'KeyError', 'None'],
      answer: 1,
      explain:
        'The KeyError is thrown into the generator at `yield`. With no try/finally there, the generator dies on the spot and the restoring line never runs - the app is stuck in maintenance mode. Always wrap the `yield` in try/finally.' },
    { kind: 'text', md: md`
      ## Where you'll meet them
      - **Files and sockets**: \`with open(...)\` closes them.
      - **Locks**: \`with lock:\` acquires and always releases, so one crash can't deadlock the app.
      - **Database transactions**: commit on success, roll back on error.
      - **Tests**: \`with pytest.raises(ValueError):\`, \`with mock.patch("app.send_email"):\`.
      - **Temporary state**: a different working directory, env var, setting or decimal precision.
      - **Timing**: measure how long a block takes.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import sqlite3
      import threading

      lock = threading.Lock()
      with lock:                  # acquire ... always release
          counter += 1

      conn = sqlite3.connect("app.db")
      with conn:                  # commit, or rollback on error
          conn.execute("UPDATE accounts SET balance = 0")
    ` },
    { kind: 'text', md: md`
      ## ExitStack: a dynamic number of managers
      Need to open N files, where N is only known at runtime? \`contextlib.ExitStack\` collects managers
      (\`enter_context\`) and plain cleanup callbacks (\`callback\`), then unwinds them all when the block
      ends - in **reverse** order, like nested \`with\` statements.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from contextlib import ExitStack

      paths = ["/tmp/a.txt", "/tmp/b.txt", "/tmp/c.txt"]
      with ExitStack() as stack:
          files = [stack.enter_context(open(p, "w"))
                   for p in paths]
          for f in files:
              f.write("hello\n")
      # every file is closed here - even if one open() failed
      print(all(f.closed for f in files))   # True
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from contextlib import ExitStack

        with ExitStack() as stack:
            for name in ["a", "b", "c"]:
                stack.callback(print, "closing", name)
            print("working")
      `,
      options: [
        'working\nclosing a\nclosing b\nclosing c',
        'working\nclosing c\nclosing b\nclosing a',
        'closing a\nclosing b\nclosing c\nworking',
        'closing c\nclosing b\nclosing a\nworking',
      ],
      answer: 1,
      explain:
        '`callback` only registers the cleanup; nothing runs until the block ends. Then cleanups run last-in, first-out, exactly like nested `with` blocks: the thing set up last is torn down first (it may depend on the earlier ones).' },
    { kind: 'fill', q: 'Complete the line that ignores only a missing file: `with contextlib.____(FileNotFoundError):`',
      accept: ['suppress'],
      explain:
        '`contextlib.suppress(*exceptions)` swallows just the listed exception types and lets everything else propagate. It is the explicit, narrow alternative to `try: ... except FileNotFoundError: pass`.' },
    { kind: 'exercise', id: 'p3-context-managers-ex', lang: 'python',
      prompt: md`
        Build a timing tool for slow code paths, twice - once as a class, once with \`@contextmanager\`.

        **\`Timer(clock=time.perf_counter, on_exit=None)\`**, a class-based context manager:
        - \`with Timer() as t:\` binds the Timer itself.
        - \`t.elapsed\` is \`None\` until a block finishes; then it is \`end - start\` from \`clock()\`.
        - It is recorded even if the block raises - and the exception must **propagate**.
        - If \`on_exit\` is given, call \`on_exit(elapsed)\` when the block ends.
        - One Timer can be reused for several blocks.

        **\`timed(label, clock, log)\`** with \`@contextmanager\`: when the block ends (even with an
        error, which must propagate), append \`f"{label}: {elapsed:.3f}s"\` to the \`log\` list.

        Tests inject fake clocks like \`iter([10.0, 12.5]).__next__\`: each call returns the next number.
      `,
      starter: md`
        import time
        from contextlib import contextmanager


        class Timer:
            def __init__(self, clock=time.perf_counter, on_exit=None):
                self.clock = clock


        @contextmanager
        def timed(label, clock, log):
            yield
      `,
      solution: md`
        import time
        from contextlib import contextmanager


        class Timer:
            def __init__(self, clock=time.perf_counter, on_exit=None):
                self.clock = clock
                self.on_exit = on_exit
                self.elapsed = None

            def __enter__(self):
                self._start = self.clock()
                return self

            def __exit__(self, exc_type, exc, tb):
                self.elapsed = self.clock() - self._start
                if self.on_exit is not None:
                    self.on_exit(self.elapsed)
                return False


        @contextmanager
        def timed(label, clock, log):
            start = clock()
            try:
                yield
            finally:
                log.append(f"{label}: {clock() - start:.3f}s")
      `,
      tests: [
        { name: 'records elapsed time from the injected clock', code: md`
          with Timer(clock=iter([100.0, 102.5]).__next__) as t:
              pass
          assert t.elapsed == 2.5, t.elapsed
        ` },
        { name: '`as` gives the Timer; elapsed is None until the end', code: md`
          timer = Timer(clock=iter([0.0, 1.0]).__next__)
          assert timer.elapsed is None
          with timer as t:
              assert t is timer, "__enter__ should return the Timer itself"
              assert t.elapsed is None, "elapsed is set when the block ends"
          assert timer.elapsed == 1.0
        ` },
        { name: 'exceptions propagate and elapsed is still set', code: md`
          t = Timer(clock=iter([5.0, 5.75]).__next__)
          try:
              with t:
                  raise KeyError("boom")
          except KeyError:
              pass
          else:
              raise AssertionError("Timer must not swallow exceptions")
          assert t.elapsed == 0.75, t.elapsed
        ` },
        { name: 'on_exit receives the elapsed time', code: md`
          seen = []
          with Timer(clock=iter([1.0, 4.0]).__next__, on_exit=seen.append):
              pass
          assert seen == [3.0], seen
        ` },
        { name: 'a Timer can be reused', code: md`
          t = Timer(clock=iter([0.0, 1.0, 10.0, 10.5]).__next__)
          with t:
              pass
          with t:
              pass
          assert t.elapsed == 0.5, t.elapsed
        ` },
        { name: 'timed() logs a line, even when the block fails', code: md`
          log = []
          with timed("load", iter([0.0, 0.1234]).__next__, log):
              pass
          assert log == ["load: 0.123s"], log
          try:
              with timed("save", iter([1.0, 3.0]).__next__, log):
                  raise OSError("disk full")
          except OSError:
              pass
          else:
              raise AssertionError("timed must re-raise the error")
          assert log[-1] == "save: 2.000s", log
        ` },
      ],
      hints: [
        'The class needs `__enter__` (read the clock, return `self`) and `__exit__(self, exc_type, exc, tb)` (read the clock again, store `elapsed`).',
        'Return `False` (or nothing) from `__exit__` so exceptions keep propagating. Call `on_exit` only when it is not None.',
        'In `timed`, read the clock before `yield`, and put the log line in a `finally:` around the `yield` so it runs on errors too.',
      ] },
  ],
  cards: [
    { front: 'What does `with` guarantee?', back: '`__exit__` runs however the block ends: normally, via return/break/continue, or with an exception.' },
    { front: 'What does `as name` bind?', back: 'The return value of `__enter__()` - not necessarily the manager itself.' },
    { front: 'How does `__exit__` suppress an exception?', back: 'By returning a truthy value. Return False/None to let it propagate (the right default).' },
    { front: 'The @contextmanager pitfall', back: 'Errors from the block are raised at the `yield`. Without try/finally around the yield, the cleanup code is skipped.' },
    { front: 'When do you use ExitStack?', back: 'When the number of context managers or cleanups is dynamic. It unwinds them all in reverse (LIFO) order.' },
    { front: 'Narrow way to ignore one expected error?', back: '`with contextlib.suppress(FileNotFoundError):` - the rest of the block is skipped, other errors still propagate.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          class M:
              def __enter__(self):
                  return self

              def __exit__(self, *args):
                  print("cleanup")

          try:
              with M():
                  raise ValueError
          except ValueError:
              print("propagated")
        `,
        options: ['cleanup', 'cleanup\npropagated', 'propagated\ncleanup', 'propagated'],
        answer: 1,
        explain:
          '`__exit__` has no return statement, so it returns None, which is falsy: the exception propagates after the cleanup. Only a truthy return suppresses.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class M:
              def __enter__(self):
                  print("in")

              def __exit__(self, *args):
                  print("out")

          def f():
              with M():
                  return "result"

          print(f())
        `,
        options: ['in\nresult\nout', 'in\nout\nresult', 'in\nresult', 'result\nin\nout'],
        answer: 1,
        explain:
          '`return` leaves the block, which triggers `__exit__` before the function actually hands back its value. So "out" prints before the caller prints "result".' },
      { kind: 'predict', lang: 'python',
        code: md`
          from contextlib import contextmanager

          @contextmanager
          def guard():
              try:
                  yield
              except ValueError:
                  print("handled")

          with guard():
              raise ValueError("x")
          print("next")
        `,
        options: ['handled', 'handled\nnext', 'next', 'ValueError: x'],
        answer: 1,
        explain:
          'The ValueError is raised inside the generator at `yield`. Catching it there without re-raising is the @contextmanager way of suppressing (like `__exit__` returning True), so execution continues after the `with`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from contextlib import contextmanager

          @contextmanager
          def tag(name):
              print("open", name)
              yield
              print("close", name)

          with tag("a"), tag("b"):
              print("body")
        `,
        options: [
          'open a\nopen b\nbody\nclose a\nclose b',
          'open a\nopen b\nbody\nclose b\nclose a',
          'open a\nclose a\nopen b\nclose b\nbody',
          'open b\nopen a\nbody\nclose a\nclose b',
        ],
        answer: 1,
        explain:
          'Several managers in one `with` behave like nested blocks: entered left to right, exited in reverse. Tearing down in reverse order is what you want when `b` depends on `a`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from contextlib import suppress

          with suppress(KeyError):
              d = {}
              print("a")
              d["missing"]
              print("b")
          print("c")
        `,
        options: ['a\nb\nc', 'a\nc', 'a', 'a\nKeyError'],
        answer: 1,
        explain:
          '`suppress` does not resume the block after the error - nothing can. The rest of the block ("b") is skipped, the KeyError is swallowed by `__exit__`, and execution continues after the `with`.' },
      { kind: 'mcq', q: 'What happens if `__enter__` itself raises an exception?',
        options: [
          '`__exit__` is called with that exception',
          '`__exit__` is not called: the block never started, and the exception propagates from the `with` line',
          'The block runs anyway with `as` bound to None',
          'Python retries `__enter__` once',
        ],
        answer: 1,
        explain:
          'Only a successfully entered manager gets `__exit__`. So `__enter__` must clean up after itself if it fails half-way - one more reason to let `ExitStack` or `@contextmanager` with try/finally handle multi-step setup.' },
      { kind: 'mcq', q: 'After `with open(path) as f: data = f.read()`, a later line calls `f.read()` again. What happens?',
        options: [
          'Returns the same data again',
          'Returns an empty string',
          'Raises ValueError: I/O operation on closed file',
          'NameError: f is not defined',
        ],
        answer: 2,
        explain:
          '`with` does not create a new scope, so the name `f` still exists - but the file was closed when the block ended. Do all the reading inside the block, or keep the data you read.' },
      { kind: 'mcq', q: 'When is it right for a context manager to swallow exceptions (return True from `__exit__`)?',
        options: [
          'Always - it keeps the program running',
          'Whenever the cleanup succeeded',
          'Only when handling that specific exception is the manager\'s explicit job, like `suppress` or a test helper that records an expected error',
          'Never - Python forbids it',
        ],
        answer: 2,
        explain:
          'A general-purpose manager (files, locks, timers, transactions) should clean up and let errors propagate. Swallowing is a deliberate feature of managers designed for it, and the caller should be able to see that from the name.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-context-managers-test', lang: 'python',
      prompt: md`
        Tests often need to change settings temporarily. Write \`patched(obj, **attrs)\` as a context
        manager (\`@contextmanager\` or a class):

        - On entry, set every attribute in \`attrs\` on \`obj\`; \`as\` receives \`obj\`.
        - On exit - normal or exception - restore every attribute to its old value. Attributes that
          **didn't exist** before must be **deleted**.
        - Exceptions from the block propagate.
        - If setting one of the attributes fails (e.g. a read-only property raises AttributeError),
          undo the ones already set, then let the error propagate. The block must not run.
        - Nested \`patched\` calls on the same attribute restore correctly.
      `,
      starter: md`
        from contextlib import contextmanager


        @contextmanager
        def patched(obj, **attrs):
            for name, value in attrs.items():
                setattr(obj, name, value)
            yield obj
      `,
      solution: md`
        from contextlib import contextmanager

        _MISSING = object()


        @contextmanager
        def patched(obj, **attrs):
            saved = []
            try:
                for name, value in attrs.items():
                    old = getattr(obj, name, _MISSING)
                    setattr(obj, name, value)
                    saved.append((name, old))
                yield obj
            finally:
                for name, old in reversed(saved):
                    if old is _MISSING:
                        delattr(obj, name)
                    else:
                        setattr(obj, name, old)
      `,
      tests: [
        { name: 'sets attributes and restores them afterwards', code: md`
          class Config:
              def __init__(self):
                  self.debug = False
                  self.retries = 3

          cfg = Config()
          with patched(cfg, debug=True, retries=0) as c:
              assert c is cfg, "as should receive the object"
              assert cfg.debug is True and cfg.retries == 0
          assert cfg.debug is False and cfg.retries == 3
        ` },
        { name: 'restores on error and lets the error propagate', code: md`
          cfg = Config()
          try:
              with patched(cfg, debug=True):
                  raise RuntimeError("test failed")
          except RuntimeError:
              pass
          else:
              raise AssertionError("errors must propagate")
          assert cfg.debug is False, "debug was not restored after an error"
        ` },
        { name: 'attributes that did not exist are deleted', code: md`
          cfg = Config()
          with patched(cfg, region="eu"):
              assert cfg.region == "eu"
          assert not hasattr(cfg, "region"), "patched left a new attribute behind"
        ` },
        { name: 'nested patches restore in the right order', code: md`
          cfg = Config()
          with patched(cfg, retries=1):
              with patched(cfg, retries=2):
                  assert cfg.retries == 2
              assert cfg.retries == 1
          assert cfg.retries == 3
        ` },
        { name: 'a failing setattr undoes earlier changes; block never runs', code: md`
          class Locked:
              def __init__(self):
                  self.mode = "normal"

              @property
              def version(self):
                  return 1

          obj = Locked()
          try:
              with patched(obj, mode="test", version=2):
                  raise AssertionError("the block must not run")
          except AttributeError:
              pass
          assert obj.mode == "normal", "mode must be restored when a later setattr fails"
        ` },
      ],
      hints: [
        'Before setting each attribute, remember its old value with `getattr(obj, name, SENTINEL)`, where SENTINEL is a unique `object()` meaning "did not exist".',
        'Put both the setting loop and the `yield` inside one `try:`, and do the restoring in `finally:` - then a failure while setting is cleaned up too.',
        'Only restore what you actually set (keep a list as you go), in reverse order. Use `delattr` for the ones that were missing.',
      ] },
  },
};

export default lesson;
