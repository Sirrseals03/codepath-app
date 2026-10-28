import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-pytest',
  title: 'pytest like a professional',
  minutes: 18,
  summary:
    'Fixtures and scopes, parametrize, exceptions, tmp_path, monkeypatch, mocks, coverage, the test pyramid and how to kill flaky tests.',
  blocks: [
    { kind: 'text', md: md`
      ## Beyond plain asserts
      You know the basics: \`test_*\` functions and \`assert\`. On a team, a test suite has
      hundreds of tests that share setup, run in CI on every push, and must be **fast and
      deterministic**. pytest's power features exist for exactly that.

      ## Fixtures
      A **fixture** is a function that builds something a test needs. A test asks for it by
      naming it as a parameter, and pytest calls the fixture and passes the result in.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import pytest
      from taskapi.repo import InMemoryRepo

      @pytest.fixture
      def repo():
          return InMemoryRepo()

      def test_add_assigns_id(repo):
          task = repo.add("write tests")
          assert task.id == 1

      def test_starts_empty(repo):
          assert repo.list() == []   # fresh repo per test
    ` },
    { kind: 'text', md: md`
      ## yield fixtures and scope
      Code before \`yield\` is **setup**, code after it is **teardown** - and pytest runs the
      teardown even if the test fails. \`scope\` controls how often a fixture is rebuilt:
      \`"function"\` (default, every test), \`"module"\`, or \`"session"\` (once per run).
      Put shared fixtures in \`tests/conftest.py\`; pytest finds them automatically.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      # tests/conftest.py
      @pytest.fixture(scope="session")
      def engine():                  # slow: build once
          eng = create_engine(TEST_DB_URL)
          yield eng
          eng.dispose()

      @pytest.fixture
      def db(engine):                # fast: per test
          conn = engine.connect()
          tx = conn.begin()
          yield conn
          tx.rollback()              # every test starts clean
          conn.close()
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        # Roughly what pytest does with a yield fixture
        def db_fixture():
            print("setup")
            yield {"users": []}
            print("teardown")

        gen = db_fixture()
        db = next(gen)              # run up to yield
        print("test sees", db)
        next(gen, None)             # resume after test
      `,
      options: [
        "setup\nteardown\ntest sees {'users': []}",
        "setup\ntest sees {'users': []}\nteardown",
        "test sees {'users': []}",
        "setup\ntest sees {'users': []}",
      ],
      answer: 1,
      explain:
        'A generator pauses at `yield`. `next(gen)` runs the setup and hands over the yielded value; the test runs; the second `next` resumes after `yield`, running teardown. That pause-and-resume is the whole trick behind yield fixtures.' },
    { kind: 'mcq',
      q: 'A `scope="session"` fixture returns a list, and several tests append to it. Each test passes alone, but some fail when the whole suite runs. Why?',
      options: [
        'Session fixtures are slower',
        'All tests share one list object for the whole run, so state leaks from test to test; mutable state should use function scope',
        'pytest runs session fixtures in a random order',
        'Lists cannot be returned from fixtures',
      ],
      answer: 1,
      explain:
        'Session scope means "build once, share everywhere" - the same aliasing you know from `b = a`. Use wide scopes only for expensive, read-only things (an engine, a loaded config) and give each test fresh mutable state.' },
    { kind: 'text', md: md`
      ## parametrize: one test, many cases
      Instead of copy-pasting a test or looping inside one (which stops at the first failure),
      \`@pytest.mark.parametrize\` generates a separate test per case. Each is reported on its own.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      @pytest.mark.parametrize(
          ("raw", "expected"),
          [
              ("Hello World", "hello-world"),
              ("  a   b ", "a-b"),
              ("", ""),
          ],
      )
      def test_slugify(raw, expected):
          assert slugify(raw) == expected
    ` },
    { kind: 'code', lang: 'bash', code: md`
      $ pytest -v -k slugify
      test_text.py::test_slugify[Hello World-hello-world] PASSED
      test_text.py::test_slugify[  a   b -a-b] PASSED
      test_text.py::test_slugify[-] PASSED
    ` },
    { kind: 'fill',
      q: 'Type the pytest command that runs only the tests whose names contain `login`:',
      accept: [
        'pytest -k login',
        'pytest -k "login"',
        "pytest -k 'login'",
        'python -m pytest -k login',
        'python3 -m pytest -k login',
        'python -m pytest -k "login"',
        'python3 -m pytest -k "login"',
      ],
      placeholder: 'pytest ...',
      explain:
        '`-k` selects tests by a name expression (`-k "login and not slow"` works too). Handy in the inner loop; CI still runs everything.' },
    { kind: 'text', md: md`
      ## Exceptions, files and the environment
      - \`pytest.raises\` asserts that a block raises; \`match=\` checks the message (a regex).
      - \`tmp_path\` gives each test its own empty \`pathlib.Path\` folder - no stray files.
      - \`monkeypatch\` changes env vars or attributes for one test and undoes it afterwards.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def test_rejects_negative_amount():
          with pytest.raises(ValueError, match="positive"):
              withdraw(account, -5)

      def test_export_writes_json(tmp_path):
          out = tmp_path / "tasks.json"
          export_tasks([Task("a")], out)
          assert json.loads(out.read_text())[0]["title"] == "a"

      def test_debug_from_env(monkeypatch):
          monkeypatch.setenv("DEBUG", "true")
          assert load_settings().debug is True
    ` },
    { kind: 'mcq',
      q: 'Which test correctly fails if `withdraw(acc, -5)` does NOT raise?',
      code: md`
        # A
        def test_a():
            try:
                withdraw(acc, -5)
            except ValueError:
                pass

        # B
        def test_b():
            with pytest.raises(ValueError):
                withdraw(acc, -5)
      `,
      lang: 'python',
      options: ['A only', 'B only', 'Both', 'Neither'],
      answer: 1,
      explain:
        'In A, if no exception happens the try block finishes, nothing is asserted, and the test passes - a test that can never fail. `pytest.raises` fails the test with "DID NOT RAISE" when the block completes normally.' },
    { kind: 'text', md: md`
      ## Mocks: fake collaborators that record calls
      To test code that sends email or calls an API, replace the collaborator with a
      \`unittest.mock.Mock\`. A Mock accepts any call, returns what you configure, and
      **records** every call so you can assert on it afterwards.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from unittest.mock import Mock

        send = Mock(return_value=True)
        ok = send("ana@example.com", subject="Hi")
        print(ok)
        print(send.call_count)
        print(send.call_args)
      `,
      options: [
        "True\n1\ncall('ana@example.com', subject='Hi')",
        "None\n1\ncall('ana@example.com', subject='Hi')",
        "True\n0\nNone",
        "True\n1\n('ana@example.com', 'Hi')",
      ],
      answer: 0,
      explain:
        'Calling a Mock returns its `return_value` (True here) and records the call, positional and keyword arguments separately. In tests you usually write `send.assert_called_once_with("ana@example.com", subject="Hi")`.' },
    { kind: 'text', md: md`
      \`side_effect\` makes a mock raise an exception, or return a different value per call -
      perfect for testing retries and error handling without a real flaky network.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from unittest.mock import Mock

        fetch = Mock(side_effect=[TimeoutError("slow"), {"ok": True}])

        def get_with_retry(fn):
            try:
                return fn()
            except TimeoutError:
                return fn()

        print(get_with_retry(fetch))
        print(fetch.call_count)
      `,
      options: [
        "TimeoutError: slow",
        "{'ok': True}\n1",
        "{'ok': True}\n2",
        "None\n2",
      ],
      answer: 2,
      explain:
        'With a list, each call takes the next item: an exception instance is raised, any other value is returned. The first call raises TimeoutError, the retry returns the dict, so the mock was called twice.' },
    { kind: 'text', md: md`
      ## patch: replace a name where it is *looked up*
      When code imports a function directly, \`patch\` swaps the name **in the module that uses it**.
      > Prefer **dependency injection** to patching: pass the mailer, clock or HTTP client in as a
      > parameter, and tests just pass a fake. \`patch\` is for code you cannot change.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      # src/taskapi/notify.py
      from taskapi.email import send_email

      def welcome(user):
          send_email(user.email, "Welcome!")

      # tests/test_notify.py
      from unittest.mock import patch

      def test_welcome_sends_email():
          with patch("taskapi.notify.send_email") as fake:
              welcome(User(email="a@b.io"))
          fake.assert_called_once_with("a@b.io", "Welcome!")
    ` },
    { kind: 'mcq',
      q: 'Why patch `"taskapi.notify.send_email"` and not `"taskapi.email.send_email"`?',
      options: [
        'They are the same thing; either works',
        '`from taskapi.email import send_email` copied a reference into notify\'s namespace; `welcome` looks the name up there, so that is the name to replace',
        'patch only works on the first module that imports a function',
        'taskapi.email is not importable in tests',
      ],
      answer: 1,
      explain:
        '`from x import y` binds a *new name* `y` in the importing module pointing at the same function. Patching `taskapi.email.send_email` rebinds the original module\'s name, but notify still holds its own reference to the real function - so real emails would go out.' },
    { kind: 'code', lang: 'python', code: md`
      # Plain Mocks accept ANY call. create_autospec
      # builds a fake that enforces the real signature.
      from unittest.mock import Mock, create_autospec

      def charge(amount_cents, currency):
          ...

      loose = Mock()
      loose(10)               # wrong call, no complaint!

      strict = create_autospec(charge)
      try:
          strict(10)
      except TypeError as e:
          print("caught:", e)
    ` },
    { kind: 'text', md: md`
      ## Coverage: what ran, not what was checked
      \`pytest --cov\` (the pytest-cov plugin) records which lines executed during the tests.
      CI can fail the build below a threshold. Add \`--cov-branch\` to also check that both sides of
      every \`if\` ran. Coverage measures *execution*, not *verification*: a test with no assert still
      "covers" every line it runs. Treat it as a floor and read the "Missing" column for untested code.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      $ pytest --cov=taskapi --cov-report=term-missing \
          --cov-fail-under=85
      Name                     Stmts  Miss  Cover  Missing
      ----------------------------------------------------
      src/taskapi/models.py       24     0   100%
      src/taskapi/service.py      41     6    85%  52-57
      ----------------------------------------------------
      TOTAL                       65     6    91%
      Required test coverage of 85% reached.
    ` },
    { kind: 'text', md: md`
      ## The test pyramid and flaky tests
      - **Many unit tests** (milliseconds, no I/O, pinpoint failures).
      - **Some integration tests** (real DB, FastAPI \`TestClient\`, a few seconds).
      - **Few end-to-end tests** (whole system, slow, most fragile).

      A **flaky** test passes and fails without code changes. Usual causes: the real clock,
      unseeded randomness, shared state between tests, real network calls, \`sleep()\` timing,
      and set ordering. Fix the cause: inject a clock, seed or inject randomness, give each test
      fresh state, fake the network, sort before comparing.
    ` },
    { kind: 'mcq',
      q: '`test_weekend_discount` checks `price_for(item, datetime.now())` and fails every Saturday and Sunday. Best fix?',
      options: [
        'Mark it `@pytest.mark.skip` on weekends',
        'Pass a fixed date into the code under test (inject the clock) and write one test for a weekday and one for a weekend',
        'Retry the test up to 3 times',
        'Delete the test',
      ],
      answer: 1,
      explain:
        'The test depends on hidden input: today\'s date. Making time a parameter (or an injected `clock` function) makes it deterministic and lets you test both branches on purpose. Retries and skips only hide the problem.' },
    { kind: 'exercise', id: 'p6-pytest-ex', lang: 'python',
      prompt: md`
        The tests for this exercise use \`unittest.mock.Mock\` as the mailer - so write code that
        is **easy to test**: everything it depends on comes in as a parameter.

        Write \`send_reminders(tasks, today, mailer)\`:
        - \`tasks\` is a list of dicts with \`id\`, \`title\`, \`owner\`, \`due\` (a \`date\`) and \`done\`.
        - A task is **overdue** if it is not done and \`due\` is *before* \`today\` (due today is fine).
        - For each overdue task, in order, call
          \`mailer.send(to=owner, subject="Overdue: <title>")\` - keyword arguments, exactly.
        - If \`send\` raises \`ConnectionError\`, skip that task and keep going.
          Any other exception should propagate.
        - Return the list of ids that were successfully emailed.
        - Use the \`today\` you are given - never the real clock.
      `,
      starter: md`
        from datetime import date


        def send_reminders(tasks, today, mailer):
            sent = []
            for task in tasks:
                if task["due"] < date.today():
                    mailer.send(task["owner"], "Overdue: " + task["title"])
                    sent.append(task["id"])
            return sent
      `,
      solution: md`
        def send_reminders(tasks, today, mailer):
            sent = []
            for task in tasks:
                if task["done"] or task["due"] >= today:
                    continue
                try:
                    mailer.send(
                        to=task["owner"],
                        subject=f"Overdue: {task['title']}",
                    )
                except ConnectionError:
                    continue
                sent.append(task["id"])
            return sent
      `,
      tests: [
        { name: 'only open, overdue tasks get an email', code: md`
          from datetime import date
          from unittest.mock import Mock

          def make(i, due, done=False, owner="ana@x.io"):
              return {"id": i, "title": f"Task {i}", "owner": owner,
                      "due": date.fromisoformat(due), "done": done}

          tasks = [make(1, "2026-03-01"), make(2, "2026-03-10"),
                   make(3, "2026-02-01", done=True), make(4, "2026-03-20")]
          mailer = Mock()
          r = send_reminders(tasks, date(2026, 3, 10), mailer)
          assert r == [1], r
          mailer.send.assert_called_once_with(to="ana@x.io", subject="Overdue: Task 1")
        ` },
        { name: 'one call per overdue task, in order', code: md`
          from unittest.mock import call
          tasks = [make(5, "2026-01-01", owner="bo@x.io"), make(6, "2026-01-02")]
          mailer = Mock()
          r = send_reminders(tasks, date(2026, 2, 1), mailer)
          assert r == [5, 6], r
          assert mailer.send.call_args_list == [
              call(to="bo@x.io", subject="Overdue: Task 5"),
              call(to="ana@x.io", subject="Overdue: Task 6"),
          ], mailer.send.call_args_list
        ` },
        { name: 'uses the injected date, not the real clock', code: md`
          tasks = [make(7, "2025-06-01")]
          mailer = Mock()
          assert send_reminders(tasks, date(2000, 1, 1), mailer) == []
          assert not mailer.send.called, "nothing is overdue in the year 2000"
          assert send_reminders(tasks, date(2099, 1, 1), mailer) == [7]
        ` },
        { name: 'ConnectionError is skipped, others still sent', code: md`
          tasks = [make(8, "2026-01-01"), make(9, "2026-01-01")]
          mailer = Mock()
          mailer.send.side_effect = [ConnectionError("smtp down"), None]
          r = send_reminders(tasks, date(2026, 2, 1), mailer)
          assert r == [9], r
          assert mailer.send.call_count == 2
        ` },
        { name: 'other errors propagate', code: md`
          mailer = Mock()
          mailer.send.side_effect = ValueError("bad address")
          try:
              send_reminders([make(10, "2026-01-01")], date(2026, 2, 1), mailer)
          except ValueError:
              pass
          else:
              raise AssertionError("ValueError should propagate")
        ` },
        { name: 'no tasks, no emails', code: md`
          mailer = Mock()
          assert send_reminders([], date(2026, 1, 1), mailer) == []
          assert mailer.send.call_count == 0
        ` },
      ],
      hints: [
        'Skip a task early with `continue` when it is done or not overdue: `task["due"] >= today` means not overdue yet.',
        'Call `mailer.send(to=..., subject=...)` inside try/except ConnectionError; only append the id after the call succeeded.',
        'Delete the `date.today()` call entirely - the whole point is that `today` is a parameter the test controls.',
      ] },
  ],
  cards: [
    { front: 'What runs before and after `yield` in a pytest fixture?', back: 'Before: setup. After: teardown, which runs even if the test fails.' },
    { front: 'Fixture scopes and when to use wide ones?', back: 'function (default), class, module, session. Wide scopes only for expensive, read-only resources; mutable state per test.' },
    { front: 'Why `@pytest.mark.parametrize` instead of a loop in one test?', back: 'Each case becomes its own test: all cases run and each failure is reported separately.' },
    { front: 'Where do you patch a function imported with `from x import f`?', back: 'Where it is looked up: `patch("user_module.f")`, the module that uses it.' },
    { front: 'What does 100% coverage prove?', back: 'Every line ran during tests. Not that results were checked, nor that edge cases were tried.' },
    { front: 'Top causes of flaky tests?', back: 'Real clock, unseeded randomness, shared state/test order, real network, sleep timing, set ordering.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from unittest.mock import Mock

          repo = Mock()
          repo.get.return_value = {"id": 1}
          print(repo.get(99))
          print(repo.save.called)
        `,
        options: [
          "{'id': 1}\nFalse",
          "None\nFalse",
          "{'id': 1}\nTrue",
          "AttributeError: save",
        ],
        answer: 0,
        explain:
          'Attributes of a Mock are themselves Mocks, created on first access, so `repo.get` and `repo.save` both exist. `repo.get` returns its configured value regardless of the argument; `repo.save` was never called. This auto-creation is why typos in mocks go unnoticed - one reason to use autospec.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from unittest.mock import Mock

          m = Mock(side_effect=[1, 2])
          print(m(), m())
          try:
              m()
          except StopIteration:
              print("exhausted")
        `,
        options: ['1 2\nexhausted', '1 2\n2', '1 2\nNone', '[1, 2] [1, 2]\n[1, 2]'],
        answer: 0,
        explain:
          'A list `side_effect` is consumed one item per call. A third call has nothing left, and the mock raises StopIteration. If your code calls a collaborator more often than you expected, this is the error you will see.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def fixture():
              print("open")
              yield "conn"
              print("close")

          gen = fixture()
          conn = next(gen)
          try:
              raise AssertionError("test failed")
          except AssertionError:
              print("FAILED")
          finally:
              next(gen, None)
        `,
        options: ['open\nFAILED', 'open\nFAILED\nclose', 'open\nclose\nFAILED', 'FAILED\nclose'],
        answer: 1,
        explain:
          'Like pytest, the driver resumes the generator in a `finally`, so teardown ("close") runs even though the test failed. That is why yield fixtures are the right place to close connections and delete temp data.' },
      { kind: 'mcq',
        q: '`billing.py` does `from stripe_client import charge`. A test uses `patch("stripe_client.charge")`, yet the real API is still called. Why?',
        options: [
          'patch does not work with functions',
          'billing.py holds its own reference named `charge`; the test must patch `billing.charge`',
          'The test needs `autospec=True`',
          'Mocks cannot replace network code',
        ],
        answer: 1,
        explain:
          'Patching replaces one name in one namespace. `billing` looked up `charge` once at import time and keeps it. Patch "where it is used": `patch("billing.charge")`. Even better, inject the client so no patching is needed.' },
      { kind: 'mcq',
        q: 'Every test calls this with a VIP user. Line coverage is 100%. Which pytest-cov option would reveal the untested case?',
        code: md`
          def final_price(user, price):
              if user.is_vip:
                  price = price * 0.9
              return price
        `,
        lang: 'python',
        options: [
          '`--cov-fail-under=100`',
          '`--cov-branch` (branch coverage)',
          '`-k vip`',
          '`--maxfail=1`',
        ],
        answer: 1,
        explain:
          'With VIPs only, every line runs, so line coverage is 100% - but the path where the `if` is false (skip straight to `return`) never ran. Branch coverage tracks both outcomes of each decision and reports that partial branch. A higher line threshold changes nothing here.' },
      { kind: 'mcq',
        q: 'Tests pass in file order but fail when a plugin shuffles them (pytest-randomly). What is the most likely cause?',
        options: [
          'pytest-randomly is buggy',
          'A test depends on state left behind by an earlier test (a module-level list, a shared DB row, a global setting)',
          'Tests must always run alphabetically',
          'The machine is too slow',
        ],
        answer: 1,
        explain:
          'Order dependence is hidden shared state. Each test must set up what it needs (fixtures with function scope, transaction rollback, `monkeypatch` for globals). Random order is a cheap way to find these bugs early.' },
      { kind: 'mcq',
        q: 'Your suite has 400 browser end-to-end tests that take 40 minutes and fail randomly once a day. What do experienced teams do?',
        options: [
          'Add more end-to-end tests to cover the flakiness',
          'Push most checks down to fast unit and integration tests, keep a few end-to-end tests for critical user journeys',
          'Run the suite only before releases',
          'Retry each failing test 5 times automatically and move on',
        ],
        answer: 1,
        explain:
          'That is an inverted pyramid ("ice-cream cone"). Business rules belong in unit tests (milliseconds, precise failures); E2E tests should only prove the pieces are wired together on the paths users depend on.' },
      { kind: 'fill',
        q: 'Type the pytest command that stops at the first failing test:',
        accept: [
          'pytest -x',
          'pytest --exitfirst',
          'python -m pytest -x',
          'python3 -m pytest -x',
          'pytest --maxfail=1',
          'pytest --maxfail 1',
        ],
        placeholder: 'pytest ...',
        explain:
          '`-x` (`--exitfirst`) stops right away, so you can fix one thing at a time; `--maxfail=1` does the same. `pytest --lf` then re-runs only the last failures.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-pytest-test', lang: 'python',
      prompt: md`
        Network calls fail. Write \`call_with_retry(fn, sleep, retries=3, base_delay=0.5,
        retry_on=(ConnectionError, TimeoutError))\`. The tests use mocks for \`fn\` and \`sleep\`.

        - Call \`fn()\` and return its result as soon as it succeeds.
        - If it raises one of \`retry_on\` and retries are left, call \`sleep(delay)\` and try again.
          Delays double: \`base_delay\`, \`2 * base_delay\`, \`4 * base_delay\`, ...
        - \`retries\` counts retries *after* the first attempt (\`retries=3\` means up to 4 calls).
        - When the last attempt fails, re-raise **that same exception** (no sleep after it).
        - Any other exception propagates immediately, with no retry and no sleep.
        - \`retries < 0\` raises \`ValueError\` (without calling \`fn\`).
      `,
      starter: md`
        def call_with_retry(fn, sleep, retries=3, base_delay=0.5,
                            retry_on=(ConnectionError, TimeoutError)):
            for attempt in range(retries):
                try:
                    return fn()
                except Exception:
                    sleep(base_delay)
      `,
      solution: md`
        def call_with_retry(fn, sleep, retries=3, base_delay=0.5,
                            retry_on=(ConnectionError, TimeoutError)):
            if retries < 0:
                raise ValueError("retries must be >= 0")
            delay = base_delay
            for attempt in range(retries + 1):
                try:
                    return fn()
                except retry_on:
                    if attempt == retries:
                        raise
                    sleep(delay)
                    delay *= 2
      `,
      tests: [
        { name: 'returns at once on success, no sleep', code: md`
          from unittest.mock import Mock, call
          fn, sleep = Mock(return_value=42), Mock()
          assert call_with_retry(fn, sleep) == 42
          assert fn.call_count == 1 and not sleep.called
        ` },
        { name: 'retries with doubling delays', code: md`
          fn = Mock(side_effect=[ConnectionError(), TimeoutError(), "ok"])
          sleep = Mock()
          assert call_with_retry(fn, sleep) == "ok"
          assert sleep.call_args_list == [call(0.5), call(1.0)], sleep.call_args_list
        ` },
        { name: 'gives up after retries and re-raises the last error', code: md`
          last = TimeoutError("attempt 4")
          fn = Mock(side_effect=[TimeoutError(), TimeoutError(), TimeoutError(), last])
          sleep = Mock()
          try:
              call_with_retry(fn, sleep, retries=3, base_delay=1)
          except TimeoutError as e:
              assert e is last, "re-raise the original exception object"
          else:
              raise AssertionError("should raise after the last attempt")
          assert fn.call_count == 4, fn.call_count
          assert sleep.call_args_list == [call(1), call(2), call(4)], sleep.call_args_list
        ` },
        { name: 'non-retryable errors propagate immediately', code: md`
          fn, sleep = Mock(side_effect=KeyError("bug")), Mock()
          try:
              call_with_retry(fn, sleep)
          except KeyError:
              pass
          else:
              raise AssertionError("KeyError should propagate")
          assert fn.call_count == 1 and not sleep.called
        ` },
        { name: 'retries=0 means a single attempt', code: md`
          fn, sleep = Mock(side_effect=ConnectionError("down")), Mock()
          try:
              call_with_retry(fn, sleep, retries=0)
          except ConnectionError:
              pass
          else:
              raise AssertionError("should raise")
          assert fn.call_count == 1 and not sleep.called
        ` },
        { name: 'custom retry_on and invalid retries', code: md`
          fn = Mock(side_effect=[ValueError(), "fine"])
          sleep = Mock()
          r = call_with_retry(fn, sleep, retry_on=(ValueError,), base_delay=0.1)
          assert r == "fine" and sleep.call_args_list == [call(0.1)]
          fn = Mock()
          try:
              call_with_retry(fn, Mock(), retries=-1)
          except ValueError:
              assert not fn.called, "validate before calling fn"
          else:
              raise AssertionError("retries=-1 should raise ValueError")
        ` },
      ],
      hints: [
        'Loop over attempts 0..retries (that is retries + 1 attempts). Return inside the try on success.',
        '`except retry_on:` works with a tuple of exception classes; other exceptions are simply not caught, so they propagate on their own.',
        'Inside the except: if this was the last attempt, a bare `raise` re-raises the same exception object; otherwise sleep(delay) and double delay.',
      ] },
  },
};

export default lesson;
