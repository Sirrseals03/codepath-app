import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-testing-apis',
  title: 'Testing APIs: fixtures, clients and mocks',
  minutes: 17,
  summary:
    'Test a backend the way professional teams do: unit vs integration vs end-to-end, pytest fixtures, FastAPI\'s TestClient, fakes and mocks, and error paths.',
  blocks: [
    { kind: 'text', md: md`
      An API is a promise to its clients: "send this, get that". Tests are how you keep the promise while
      you refactor, add features and upgrade libraries. Good backend suites mix three levels:

      | Level | What runs | Speed | Example |
      | --- | --- | --- | --- |
      | Unit | one function or class; collaborators faked | ms | \`TodoService\` with an in-memory repo |
      | Integration | several real parts together | ~10-100 ms | TestClient -> routes -> service -> temp JSON file |
      | End-to-end | the deployed system, over the network | seconds | a script hitting staging with real HTTP |

      Write **many** unit tests, a **solid layer** of integration tests, and **a few** end-to-end checks. Lower
      levels are fast and precise; higher levels catch wiring mistakes but are slower and flakier.
    ` },
    { kind: 'mcq', q: 'A test uses TestClient to `POST /tasks`, which runs routing, validation, the service and a JSON-file repository in a temp folder. Which level is it?',
      options: ['Unit test', 'Integration test', 'End-to-end test', 'Not a real test, because no server is running'],
      answer: 1,
      explain:
        'Several real layers run together, in-process, without a network or deployment: integration. It would be end-to-end if it hit a deployed server over HTTP. "No server running" is the point of TestClient, not a flaw.' },
    { kind: 'text', md: md`
      ## pytest fixtures
      A **fixture** is a function that prepares something a test needs. Tests ask for it by naming it as a
      parameter, and pytest builds a **fresh** one for each test. Code after \`yield\` is **teardown** - it runs
      even if the test fails. Shared fixtures go in \`tests/conftest.py\`, and pytest's built-in
      \`tmp_path\` gives each test its own temporary folder.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      # tests/conftest.py
      import pytest
      from fastapi.testclient import TestClient
      from app.main import create_app

      @pytest.fixture
      def client(tmp_path):
          app = create_app(data_file=tmp_path / "db.json")
          with TestClient(app) as c:     # runs startup/shutdown
              yield c

      @pytest.fixture
      def auth_headers(client):
          client.post("/auth/register",
                      json={"email": "ada@x.io", "password": "s3cret-pw"})
          r = client.post("/auth/login",
                          json={"email": "ada@x.io", "password": "s3cret-pw"})
          return {"Authorization": f"Bearer {r.json()['access_token']}"}
    ` },
    { kind: 'text', md: md`
      **TestClient** calls your app **in-process** with the same interface as the \`httpx\`/\`requests\`
      libraries - no server, no port. You get \`resp.status_code\`, \`resp.json()\` and \`resp.headers\`.
      Test the happy path **and** the error paths:
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      # tests/test_tasks.py
      def test_create_task_returns_201(client, auth_headers):
          r = client.post("/tasks", json={"title": "Write tests"},
                          headers=auth_headers)
          assert r.status_code == 201
          assert r.json()["title"] == "Write tests"

      def test_create_task_requires_auth(client):
          r = client.post("/tasks", json={"title": "x"})
          assert r.status_code == 401

      def test_missing_title_is_422_and_nothing_saved(client, auth_headers):
          r = client.post("/tasks", json={}, headers=auth_headers)
          assert r.status_code == 422
          assert r.json()["detail"][0]["loc"] == ["body", "title"]
          assert client.get("/tasks", headers=auth_headers).json()["total"] == 0
    ` },
    { kind: 'mcq', q: 'In the `client` fixture, what does putting `yield c` inside `with TestClient(app) as c:` buy you?',
      options: [
        'It makes the test run faster',
        'The test receives the client, and after the test finishes - pass or fail - the `with` block exits and runs cleanup',
        'It shares one client across all tests in the session',
        'Nothing: `return c` would behave the same',
      ],
      answer: 1,
      explain:
        'pytest runs the fixture up to `yield`, runs the test, then resumes the fixture for teardown. With `return`, the `with` block would exit before the test even starts. Sharing across tests needs `scope="session"`, which is not the default.' },
    { kind: 'text', md: md`
      ## Test doubles
      A **test double** stands in for a real collaborator (database, email, payment API):

      - **Stub**: returns canned answers (\`find_by_email\` always returns None).
      - **Fake**: a working lightweight implementation (an in-memory repository).
      - **Mock / spy**: records how it was called, so you can assert on the interaction ("an email was sent to ada").

      Prefer fakes and asserting on **outcomes**. Use mocks for side effects at the edges of your system -
      emails, payments, other services - where the call itself *is* the behavior.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from unittest.mock import Mock

      mailer = Mock()
      mailer.send.return_value = True      # stub an answer

      ok = mailer.send("ada@x.io", "Welcome!")
      print(ok, mailer.send.call_count)
      mailer.send.assert_called_once_with("ada@x.io", "Welcome!")
      print(mailer.send.call_args)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from unittest.mock import Mock

        mailer = Mock()
        mailer.sned("ada@x.io", "Welcome!")   # typo!
        print(mailer.send.called, mailer.sned.called)
      `,
      options: ['False True', 'AttributeError', 'True True', 'False False'],
      answer: 0,
      explain:
        'A plain `Mock` invents any attribute you touch, so the typo "works" - and a test asserting that something was *not* sent would pass for the wrong reason. Use `create_autospec(Mailer)` or `Mock(spec=Mailer)` so unknown attributes raise.' },
    { kind: 'code', lang: 'python', code: md`
      from unittest.mock import create_autospec

      class Mailer:
          def send(self, to, subject):
              ...

      mailer = create_autospec(Mailer, instance=True)
      mailer.send("ada@x.io", "Hi")          # OK: matches signature
      for bad_call in (lambda: mailer.sned("x", "y"),
                       lambda: mailer.send("only-one-arg")):
          try:
              bad_call()
          except (AttributeError, TypeError) as e:
              print(type(e).__name__)
    ` },
    { kind: 'text', md: md`
      ## side_effect: failures on demand
      Error paths are where bugs hide, and real failures (timeouts, declined cards) are hard to trigger. Set
      \`side_effect\` to an exception to raise it, to a list to return or raise items one call at a time, or
      to a function to compute the result.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from unittest.mock import Mock

        fetch = Mock(side_effect=[TimeoutError(), {"id": 1}])
        for attempt in range(2):
            try:
                print(fetch())
            except TimeoutError:
                print("timeout")
        print(fetch.call_count)
      `,
      options: ["timeout\n{'id': 1}\n2", "{'id': 1}\n{'id': 1}\n2", "timeout\ntimeout\n2", "timeout\n{'id': 1}\n1"],
      answer: 0,
      explain:
        'With a list, each call consumes the next item: exceptions are raised, other values returned. Raised calls still count, so `call_count` is 2. This is exactly how you test retry logic without a flaky network.' },
    { kind: 'text', md: md`
      ## Arranging test data
      - **Arrange-Act-Assert**: set up, do one thing, check the result. One behavior per test.
      - Use **factories** with defaults, so each test only states what matters to it.
      - Every test builds its **own** state. Tests that share mutable data pass alone and fail together.
      - For error paths, assert the **status**, the **error body**, and that **nothing changed**.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import itertools

      _ids = itertools.count(1)

      def make_task(**overrides):
          task = {"id": next(_ids), "title": "Task",
                  "done": False, "owner": "ada"}
          task.update(overrides)
          return task

      overdue = make_task(due="2020-01-01")   # says what matters
      print(overdue)
    ` },
    { kind: 'mcq', q: '`test_a` appends to a module-level `TASKS = []`; `test_b` asserts `len(TASKS) == 0`. `test_b` passes alone but fails in the full run. Best fix?',
      options: [
        'Rename the tests so `test_b` runs first',
        'Give each test fresh state through a fixture instead of shared module-level data',
        'Add `time.sleep(1)` between tests',
        'Delete `test_b`',
      ],
      answer: 1,
      explain:
        'Tests must not depend on order. Relying on run order hides the problem until someone adds a test or runs them in parallel. A fixture that creates a new list or repo per test makes each test independent.' },
    { kind: 'text', md: md`
      ## Design for testability
      Code that creates its own collaborators - \`datetime.now()\`, \`SmtpMailer()\`, \`open("db.json")\` - is
      hard to test. **Inject** them instead: pass the clock, repository and mailer in. Production wires up the
      real ones (FastAPI's \`Depends\`); tests pass fakes and mocks. Same code, fully controllable.
    ` },
    { kind: 'fill', q: 'Type the decorator line that turns a function into a pytest fixture:',
      accept: ['@pytest.fixture', '@pytest.fixture()', '@fixture'],
      explain: '`@pytest.fixture` (after `import pytest`). Any test that names the function as a parameter receives its return or yield value.' },
    { kind: 'exercise', id: 'p4-testing-apis-ex', lang: 'python',
      prompt: md`
        The starter's \`SignupService\` reads the real clock and can't be tested properly. Rewrite it as
        \`SignupService(repo, mailer, clock)\` with an \`unsent\` list attribute (starts empty) and
        \`signup(email)\`:

        1. Normalize: \`email.strip().lower()\`. If it has no \`@\`, raise \`ValueError\` (touch nothing else).
        2. If \`repo.find_by_email(email)\` is not \`None\`, raise \`ConflictError\` (save nothing, send nothing).
        3. Save with \`repo.add({"email": email, "created_at": clock()})\` - it returns the saved user.
        4. Then send \`mailer.send(email, "Welcome!")\` (exactly those two positional arguments).
           If it raises \`MailerError\`, signup still succeeds: append the email to \`self.unsent\`.
           Other exceptions propagate.
        5. Return the saved user.

        The tests use \`unittest.mock\` to check every interaction - read them after you pass!
      `,
      starter: md`
        from datetime import datetime


        class ConflictError(Exception):
            pass


        class MailerError(Exception):
            pass


        class SignupService:
            def __init__(self, repo, mailer):
                self.repo = repo
                self.mailer = mailer

            def signup(self, email):
                user = {"email": email,
                        "created_at": datetime.now().timestamp()}
                saved = self.repo.add(user)
                self.mailer.send(email, "Welcome!")
                return saved
      `,
      solution: md`
        class ConflictError(Exception):
            pass


        class MailerError(Exception):
            pass


        class SignupService:
            def __init__(self, repo, mailer, clock):
                self.repo = repo
                self.mailer = mailer
                self.clock = clock
                self.unsent = []

            def signup(self, email):
                email = email.strip().lower()
                if "@" not in email:
                    raise ValueError(f"invalid email: {email!r}")
                if self.repo.find_by_email(email) is not None:
                    raise ConflictError("email already registered")
                saved = self.repo.add({"email": email, "created_at": self.clock()})
                try:
                    self.mailer.send(email, "Welcome!")
                except MailerError:
                    self.unsent.append(email)
                return saved
      `,
      tests: [
        { name: 'returns the saved user, with the injected time', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          repo.find_by_email.return_value = None
          repo.add.side_effect = lambda u: {**u, "id": 1}
          svc = SignupService(repo, mailer, lambda: 1700000000.0)
          user = svc.signup("ada@x.io")
          assert user == {"email": "ada@x.io", "created_at": 1700000000.0, "id": 1}, user
          assert svc.unsent == []
        ` },
        { name: 'normalizes the email before lookup and save', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          repo.find_by_email.return_value = None
          svc = SignupService(repo, mailer, lambda: 5.0)
          svc.signup("  Ada@X.io ")
          repo.find_by_email.assert_called_once_with("ada@x.io")
          repo.add.assert_called_once_with({"email": "ada@x.io", "created_at": 5.0})
        ` },
        { name: 'sends exactly one welcome email', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          repo.find_by_email.return_value = None
          SignupService(repo, mailer, lambda: 0).signup("ada@x.io")
          mailer.send.assert_called_once_with("ada@x.io", "Welcome!")
        ` },
        { name: 'duplicate email: ConflictError, nothing saved or sent', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          repo.find_by_email.return_value = {"email": "ada@x.io", "id": 1}
          svc = SignupService(repo, mailer, lambda: 0)
          try:
              svc.signup("ada@x.io")
          except ConflictError:
              pass
          else:
              raise AssertionError("expected ConflictError")
          repo.add.assert_not_called()
          mailer.send.assert_not_called()
        ` },
        { name: 'invalid email: ValueError before touching the repo', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          try:
              SignupService(repo, mailer, lambda: 0).signup("not-an-email")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
          repo.find_by_email.assert_not_called()
          repo.add.assert_not_called()
        ` },
        { name: 'mailer failure does not fail the signup', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          repo.find_by_email.return_value = None
          repo.add.side_effect = lambda u: {**u, "id": 9}
          mailer.send.side_effect = MailerError("smtp down")
          svc = SignupService(repo, mailer, lambda: 0)
          assert svc.signup("ada@x.io")["id"] == 9
          assert svc.unsent == ["ada@x.io"], svc.unsent
        ` },
        { name: 'unexpected mailer errors propagate', code: md`
          from unittest.mock import Mock
          repo, mailer = Mock(), Mock()
          repo.find_by_email.return_value = None
          mailer.send.side_effect = RuntimeError("bug")
          try:
              SignupService(repo, mailer, lambda: 0).signup("ada@x.io")
          except RuntimeError:
              pass
          else:
              raise AssertionError("RuntimeError must not be swallowed")
        ` },
        { name: 'saves the user before sending the email', code: md`
          from unittest.mock import Mock
          parent = Mock()
          parent.repo.find_by_email.return_value = None
          svc = SignupService(parent.repo, parent.mailer, lambda: 0)
          svc.signup("ada@x.io")
          order = [c[0] for c in parent.mock_calls]
          assert order == ["repo.find_by_email", "repo.add", "mailer.send"], order
        ` },
        { name: 'matches the real interfaces (autospec)', code: md`
          from unittest.mock import create_autospec
          class Repo:
              def find_by_email(self, email): ...
              def add(self, user): ...
          class Mailer:
              def send(self, to, subject): ...
          repo = create_autospec(Repo, instance=True)
          mailer = create_autospec(Mailer, instance=True)
          repo.find_by_email.return_value = None
          repo.add.return_value = {"id": 3}
          assert SignupService(repo, mailer, lambda: 0).signup("a@b.io") == {"id": 3}
        ` },
      ],
      hints: [
        'Store the injected `clock` and call `self.clock()` instead of `datetime.now()`. Initialise `self.unsent = []` in `__init__`.',
        'Follow the steps in order and return early by raising: validate, then `find_by_email(...) is not None`, then `repo.add(...)`, then send. Compare with `is not None` - a found user could be any object.',
        'Wrap only the send in `try: ... except MailerError: self.unsent.append(email)` so other exceptions still propagate, and return the value `repo.add` gave you.',
      ] },
  ],
  cards: [
    { front: 'Unit vs integration vs end-to-end?', back: 'Unit: one piece, collaborators faked (ms). Integration: real parts together, e.g. TestClient through all layers. E2E: deployed system over the network (slow, few).' },
    { front: 'What is a pytest fixture?', back: 'A function decorated with @pytest.fixture that builds test inputs; tests request it by parameter name. Code after `yield` is teardown.' },
    { front: 'Stub vs fake vs mock?', back: 'Stub: canned answers. Fake: working lightweight implementation (in-memory repo). Mock: records calls so you can assert on interactions.' },
    { front: 'Why use create_autospec / spec=?', back: 'A plain Mock accepts any attribute or arguments, so typos pass silently. Autospec mocks match the real interface and raise on mistakes.' },
    { front: 'What can Mock(side_effect=...) be?', back: 'An exception (raised), a list (one item per call: raise exceptions, return values), or a function (computes the result).' },
    { front: 'What should an error-path API test assert?', back: 'The status code, the error body (e.g. which field), and that no state changed.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from unittest.mock import Mock

          repo = Mock()
          user = repo.get(1)          # forgot to set return_value
          print(user is None, bool(user))
        `,
        options: ['True False', 'False True', 'False False', 'AttributeError'],
        answer: 1,
        explain:
          'An unconfigured Mock returns another Mock, which is truthy and not None. So `if user is None: raise NotFound` never fires, and a "404 test" can pass while testing nothing. Always set `return_value` for the path you are testing.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from unittest.mock import Mock, call

          m = Mock()
          m(1)
          m(2)
          m.assert_called_with(2)
          print("ok", m.call_args_list == [call(1), call(2)])
        `,
        options: ['AssertionError', 'ok True', 'ok False', 'ok [call(1), call(2)]'],
        answer: 1,
        explain:
          '`assert_called_with` only checks the **last** call, so it passes. To check that something happened exactly once, use `assert_called_once_with`; to check the full history, compare `call_args_list`.' },
      { kind: 'mcq', q: '`app/billing.py` does `from datetime import datetime` and calls `datetime.now()`. Which patch target freezes time for its tests?',
        options: [
          '`patch("datetime.datetime")`',
          '`patch("app.billing.datetime")`',
          '`patch("datetime.now")`',
          '`patch("app.datetime.now")`',
        ],
        answer: 1,
        explain:
          '"Patch where it is looked up, not where it is defined." The `from` import copied the name into `app.billing`, so that module-level name is what the code uses. Better still: inject a clock and skip patching entirely.' },
      { kind: 'mcq', q: 'A test asserts `repo.save.assert_called_once_with({"id": 1, "title": "x", "done": False, "v": 1})`. A harmless refactor adds an `updated_at` field and the test breaks. What is the lesson?',
        options: [
          'Never refactor code that has tests',
          'The test is over-specified: prefer a fake repo and assert on observable outcomes (e.g. `service.get(1)["title"] == "x"`)',
          'Use `assert_called_with` instead',
          'Mocks should be avoided entirely',
        ],
        answer: 1,
        explain:
          'Mocks couple tests to *how* code works. Asserting outcomes through a fake survives refactors and still catches real bugs. Keep interaction assertions for true side effects (emails, payments), where the call is the behavior.' },
      { kind: 'mcq', q: 'A `client` fixture uses `scope="session"` with an in-memory database that tests write to. What goes wrong?',
        options: [
          'Nothing - it is just faster',
          'State leaks between tests, so results depend on test order',
          'pytest refuses to run session-scoped fixtures',
          'Each test gets a new database anyway',
        ],
        answer: 1,
        explain:
          'A session fixture is created once and shared by every test. Fine for expensive read-only resources; wrong for mutable data unless you reset it per test (e.g. a function-scoped fixture that clears tables).' },
      { kind: 'mcq', q: 'What is the most valuable integration test for `POST /tasks` with a missing title?',
        options: [
          'Assert the response status is not 200',
          'Assert status 422, that the error points at the `title` field, and that `GET /tasks` still shows no tasks',
          'Assert the service method was called once',
          'Assert the response took less than 100 ms',
        ],
        answer: 1,
        explain:
          '"Not 200" also passes on a 500 crash. A precise status plus error location checks the contract clients rely on, and checking that nothing was saved catches half-applied writes.' },
      { kind: 'fill', q: 'Type the pytest command that runs only tests whose names contain "auth":',
        accept: ['pytest -k auth', 'pytest -k "auth"', "pytest -k 'auth'", 'python -m pytest -k auth', 'pytest -q -k auth'],
        explain: '`pytest -k auth` selects tests by a name expression (`-k "auth and not slow"` works too). Add `-x` to stop at the first failure.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-testing-apis-test', lang: 'python',
      prompt: md`
        Flip roles: **you write the tests**, and they must catch bugs. The starter has a correct \`OrderService\`.
        Its contract:

        - \`place_order(user_id, amount_cents)\`: amount <= 0 raises \`ValueError\` **without charging**.
        - Otherwise \`payments.charge(user_id, amount_cents)\` is called **exactly once**, with those arguments.
        - It saves \`{"user_id", "amount_cents", "charge_id": <what charge returned>, "created_at": clock()}\`
          with \`repo.add(order)\` and returns what \`repo.add\` returns.
        - If \`charge\` raises \`PaymentDeclined\`, that exception propagates and **nothing is saved**.

        Write \`run_checks(service_cls)\`: build \`service_cls(repo, payments, clock)\` with mocks and a fake clock,
        and raise \`AssertionError\` (plain \`assert\` or mock \`assert_*\` methods) if the service breaks the contract.
        The hidden tests run it on the correct class (must pass) and on seven buggy versions (must fail).
      `,
      starter: md`
        from unittest.mock import Mock


        class PaymentDeclined(Exception):
            pass


        class OrderService:
            def __init__(self, repo, payments, clock):
                self.repo = repo
                self.payments = payments
                self.clock = clock

            def place_order(self, user_id, amount_cents):
                if amount_cents <= 0:
                    raise ValueError("amount must be positive")
                charge_id = self.payments.charge(user_id, amount_cents)
                order = {"user_id": user_id, "amount_cents": amount_cents,
                         "charge_id": charge_id, "created_at": self.clock()}
                return self.repo.add(order)


        def run_checks(service_cls):
            svc = service_cls(Mock(), Mock(), lambda: 0)
            svc.place_order(1, 500)
      `,
      solution: md`
        from unittest.mock import Mock


        class PaymentDeclined(Exception):
            pass


        class OrderService:
            def __init__(self, repo, payments, clock):
                self.repo = repo
                self.payments = payments
                self.clock = clock

            def place_order(self, user_id, amount_cents):
                if amount_cents <= 0:
                    raise ValueError("amount must be positive")
                charge_id = self.payments.charge(user_id, amount_cents)
                order = {"user_id": user_id, "amount_cents": amount_cents,
                         "charge_id": charge_id, "created_at": self.clock()}
                return self.repo.add(order)


        def make(service_cls):
            repo, payments = Mock(), Mock()
            payments.charge.return_value = "ch_1"
            repo.add.return_value = {"id": 99}
            return service_cls(repo, payments, lambda: 1234.0), repo, payments


        def run_checks(service_cls):
            # happy path
            svc, repo, payments = make(service_cls)
            result = svc.place_order(7, 2500)
            payments.charge.assert_called_once_with(7, 2500)
            repo.add.assert_called_once_with({
                "user_id": 7, "amount_cents": 2500,
                "charge_id": "ch_1", "created_at": 1234.0})
            assert result == {"id": 99}, result

            # declined payment: propagate, save nothing
            svc, repo, payments = make(service_cls)
            payments.charge.side_effect = PaymentDeclined("card declined")
            try:
                svc.place_order(7, 2500)
            except PaymentDeclined:
                pass
            else:
                raise AssertionError("PaymentDeclined was swallowed")
            repo.add.assert_not_called()

            # invalid amounts: ValueError, no charge
            for bad in (0, -100):
                svc, repo, payments = make(service_cls)
                try:
                    svc.place_order(7, bad)
                except ValueError:
                    pass
                else:
                    raise AssertionError(f"no ValueError for amount {bad}")
                payments.charge.assert_not_called()
                repo.add.assert_not_called()
      `,
      tests: [
        { name: 'the correct service passes your checks', code: md`
          run_checks(OrderService)
        ` },
        { name: 'catches a double charge', code: md`
          class DoubleCharge(OrderService):
              def place_order(self, user_id, amount_cents):
                  if amount_cents > 0:
                      self.payments.charge(user_id, amount_cents)
                  return super().place_order(user_id, amount_cents)
          try:
              run_checks(DoubleCharge)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed a customer being charged twice")
        ` },
        { name: 'catches saving an order when the payment was declined', code: md`
          class SavesOnDecline(OrderService):
              def place_order(self, user_id, amount_cents):
                  try:
                      return super().place_order(user_id, amount_cents)
                  except PaymentDeclined:
                      return self.repo.add({"user_id": user_id, "amount_cents": amount_cents,
                                            "charge_id": None, "created_at": self.clock()})
          try:
              run_checks(SavesOnDecline)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed an unpaid order being saved")
        ` },
        { name: 'catches missing amount validation', code: md`
          class NoValidation(OrderService):
              def place_order(self, user_id, amount_cents):
                  charge_id = self.payments.charge(user_id, amount_cents)
                  return self.repo.add({"user_id": user_id, "amount_cents": amount_cents,
                                        "charge_id": charge_id, "created_at": self.clock()})
          try:
              run_checks(NoValidation)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed charging a 0 or negative amount")
        ` },
        { name: 'catches validation that runs after charging', code: md`
          class ChargesFirst(OrderService):
              def place_order(self, user_id, amount_cents):
                  charge_id = self.payments.charge(user_id, amount_cents)
                  if amount_cents <= 0:
                      raise ValueError("amount must be positive")
                  return self.repo.add({"user_id": user_id, "amount_cents": amount_cents,
                                        "charge_id": charge_id, "created_at": self.clock()})
          try:
              run_checks(ChargesFirst)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed a charge before validation")
        ` },
        { name: 'catches use of the real clock', code: md`
          import time
          class RealClock(OrderService):
              def place_order(self, user_id, amount_cents):
                  self.clock = time.time
                  return super().place_order(user_id, amount_cents)
          try:
              run_checks(RealClock)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed created_at ignoring the injected clock")
        ` },
        { name: 'catches charging dollars instead of cents', code: md`
          class ChargesDollars(OrderService):
              def place_order(self, user_id, amount_cents):
                  if amount_cents <= 0:
                      raise ValueError("amount must be positive")
                  charge_id = self.payments.charge(user_id, amount_cents / 100)
                  return self.repo.add({"user_id": user_id, "amount_cents": amount_cents,
                                        "charge_id": charge_id, "created_at": self.clock()})
          try:
              run_checks(ChargesDollars)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed the wrong charge amount")
        ` },
        { name: 'catches a lost charge id', code: md`
          class ForgetsChargeId(OrderService):
              def place_order(self, user_id, amount_cents):
                  if amount_cents <= 0:
                      raise ValueError("amount must be positive")
                  self.payments.charge(user_id, amount_cents)
                  return self.repo.add({"user_id": user_id, "amount_cents": amount_cents,
                                        "charge_id": None, "created_at": self.clock()})
          try:
              run_checks(ForgetsChargeId)
          except AssertionError:
              pass
          else:
              raise AssertionError("your checks missed the order losing its charge id")
        ` },
      ],
      hints: [
        'Write a small `make(service_cls)` helper that returns a fresh service plus its `repo` and `payments` mocks, with `payments.charge.return_value` and `repo.add.return_value` set to distinctive values and a fake clock like `lambda: 1234.0`. Use a fresh one per scenario.',
        'Happy path: call `place_order(7, 2500)`, then `payments.charge.assert_called_once_with(7, 2500)` and `repo.add.assert_called_once_with({...the exact order dict...})`, and check the return value.',
        'Decline: set `payments.charge.side_effect = PaymentDeclined(...)`, expect the exception (try/except/else), then `repo.add.assert_not_called()`. Bad amounts (0 and a negative): expect ValueError and `payments.charge.assert_not_called()`.',
      ] },
  },
};

export default lesson;
