import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-solid-patterns',
  title: 'SOLID and design patterns',
  minutes: 18,
  summary:
    'Use SOLID, dependency injection and a few proven patterns (Strategy, Factory, Observer, Repository) to turn tangled code into small, testable pieces - and know when a pattern is overkill.',
  blocks: [
    { kind: 'text', md: md`
      Design principles exist for one reason: code that is **easy to change and easy to test**.
      SOLID is five principles from object-oriented design; design patterns are named, reusable
      solutions to recurring problems.

      In Python many patterns shrink to a function or a dict. The vocabulary still matters: "inject a
      repository" or "make it a strategy" is how engineers talk in design reviews.
    ` },
    { kind: 'text', md: md`
      ## S - Single Responsibility
      A unit of code should have **one reason to change**. This function has four: the file format,
      the business rule, the alerting channel and the report format. It also can't be tested without
      a real file, a mail server and today's date.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def process_orders(path):
          with open(path) as f:                   # I/O
              orders = json.load(f)
          total = 0
          for o in orders:                        # business rule
              if o["status"] == "paid":
                  total += o["amount"]
                  if o["amount"] > 1000:          # side effect
                      smtplib.SMTP("mail").sendmail(
                          "shop", "boss", f"Big order {o['id']}")
          print(f"{datetime.date.today()}: {total}")  # clock + output
    ` },
    { kind: 'mcq', q: 'You want a unit test proving "orders over 1000 trigger an alert". What makes the original `process_orders` hard to test?',
      options: [
        'It is too short to need a test',
        'The rule is buried between real file reading, a real mail server and printing with today\'s date - the test would need all of them',
        'It uses a `for` loop',
        'Functions that print cannot be tested in Python',
      ],
      answer: 1,
      explain:
        'Tangled responsibilities mean tangled tests: to check one rule you would need a JSON file on disk, an SMTP server (or heavy mocking), and output that changes every day. Separating the rule from the I/O fixes all three at once.' },
    { kind: 'text', md: md`
      Refactor: pull the rules out into **pure functions** (data in, data out), and pass the outside
      world in as parameters. Reading the file and creating the real mail sender move to \`main()\`, the
      one place that wires real objects together (the **composition root**).
    ` },
    { kind: 'code', lang: 'python', code: md`
      from datetime import date

      def paid_total(orders):                       # pure
          return sum(o["amount"] for o in orders
                     if o["status"] == "paid")

      def big_orders(orders, threshold=1000):       # pure
          return [o for o in orders if o["status"] == "paid"
                  and o["amount"] > threshold]

      def process_orders(orders, alert, today):     # thin glue
          for o in big_orders(orders):
              alert(f"Big order {o['id']}")
          return f"{today()}: {paid_total(orders)}"

      orders = [{"id": 1, "status": "paid", "amount": 1500},
                {"id": 2, "status": "refunded", "amount": 80}]
      alerts = []
      print(process_orders(orders, alerts.append,
                           lambda: date(2024, 5, 1)))
      print(alerts)       # ['Big order 1']
    ` },
    { kind: 'mcq', q: 'After the refactor, which piece needs the least setup to unit test?',
      options: [
        '`main()`, because it runs everything',
        '`paid_total(orders)`: pass a list, assert on the number - no files, network or clock',
        'The SMTP sender',
        'They are all equally easy',
      ],
      answer: 1,
      explain:
        'A pure function needs only input data and an expected output. That is why good designs push logic into pure functions and keep I/O at the edges: most tests become one-liners, and the few edge pieces get a handful of integration tests.' },
    { kind: 'text', md: md`
      ## O - Open/Closed, and the Strategy pattern
      Code should be **open for extension, closed for modification**: adding a new discount, export
      format or payment provider should mean adding code, not editing a growing \`if/elif\` chain.

      The **Strategy** pattern does this: pass the varying behavior in. In Python a strategy is often
      just a function, and a dict of them doubles as a simple **Factory** (pick by name).
    ` },
    { kind: 'code', lang: 'python', code: md`
      from collections.abc import Callable

      PricingRule = Callable[[float], float]

      def no_discount(total: float) -> float:
          return total

      def black_friday(total: float) -> float:
          return total * 0.7

      def checkout(total: float, rule: PricingRule) -> float:
          return round(rule(total), 2)

      print(checkout(100, black_friday))   # 70.0
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        RULES = {
            "none": lambda t: t,
            "half": lambda t: t / 2,
            "minus10": lambda t: max(t - 10, 0),
        }

        def make_rule(name):
            try:
                return RULES[name]
            except KeyError:
                raise ValueError(f"unknown rule {name!r}") from None

        print(make_rule("minus10")(4), make_rule("half")(9))
      `,
      options: ['-6 4.5', '0 4.5', '0 4', '4 4.5'],
      answer: 1,
      explain:
        '`make_rule` is a tiny factory: it returns a strategy chosen by name. `max(4 - 10, 0)` clamps to 0, and `/` always produces a float (4.5). Adding a rule means adding one dict entry - `checkout` never changes.' },
    { kind: 'text', md: md`
      ## L - Liskov Substitution
      A subclass must work **anywhere its parent is expected**: no surprise exceptions, no stricter
      inputs, no weaker guarantees. If callers must check \`isinstance\` before using a subclass, the
      hierarchy is lying about an "is-a" relationship.
    ` },
    { kind: 'mcq', q: 'What is the design problem here?',
      code: md`
        class Bird:
            def fly(self):
                return "flying"

        class Penguin(Bird):
            def fly(self):
                raise NotImplementedError("penguins can't fly")
      `,
      lang: 'python',
      options: [
        'Nothing - overriding methods is what inheritance is for',
        'It violates Liskov substitution: code that works for any Bird breaks for a Penguin. Model flying as a separate capability instead',
        'Penguin should call `super().fly()`',
        'NotImplementedError should be ValueError',
      ],
      answer: 1,
      explain:
        'Every `for b in birds: b.fly()` loop now crashes on penguins. The fix is in the model: not every bird flies, so "can fly" belongs in a narrower interface (e.g. a `Flyer` protocol), not in the base class.' },
    { kind: 'text', md: md`
      ## I - Interface Segregation, D - Dependency Inversion
      **I**: prefer small, focused interfaces. A function that only reads books should depend on a
      one-method \`BookReader\` protocol, not on a 12-method \`Database\` class - then a test fake needs
      one method.

      **D**: high-level policy (business rules) should depend on **abstractions**, and concrete details
      (Postgres, SMTP, the system clock) are passed in. Passing collaborators in through the
      constructor is called **dependency injection**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from datetime import date

        class ReminderService:
            def __init__(self, loans, notify, today):
                self.loans = loans
                self.notify = notify
                self.today = today

            def send_overdue(self):
                late = [ln for ln in self.loans
                        if ln["due"] < self.today()]
                for loan in late:
                    self.notify(loan["who"], "overdue")
                return len(late)

        sent = []
        loans = [{"who": "ana", "due": date(2024, 5, 1)},
                 {"who": "bo", "due": date(2024, 5, 10)}]
        svc = ReminderService(loans, lambda who, m: sent.append(who),
                              lambda: date(2024, 5, 10))
        print(svc.send_overdue(), sent)
      `,
      options: ["2 ['ana', 'bo']", "1 ['ana']", '0 []', "1 ['bo']"],
      answer: 1,
      explain:
        'Bo\'s book is due *today*, which is not overdue (`<`, not `<=`). Because the clock and the notifier are injected, this boundary case is a deterministic two-line test - no waiting for a real date, no real emails.' },
    { kind: 'text', md: md`
      ## Repository: hide the storage
      A **repository** gives business code a collection-like interface (\`add\`, \`get\`, \`list\`) and
      hides how data is stored: SQL, a JSON file, an HTTP API. Production injects the real one; tests
      inject an in-memory one. Swapping storage later touches one class.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from typing import Protocol

      class BookRepo(Protocol):
          def get(self, isbn: str) -> dict | None: ...
          def add(self, book: dict) -> None: ...

      class InMemoryBookRepo:            # fits BookRepo structurally
          def __init__(self) -> None:
              self._books: dict[str, dict] = {}

          def get(self, isbn: str) -> dict | None:
              return self._books.get(isbn)

          def add(self, book: dict) -> None:
              self._books[book["isbn"]] = dict(book)   # store a copy
    ` },
    { kind: 'text', md: md`
      ## Factory and Observer
      **Factory**: one place decides which concrete class to build - a function like
      \`make_notifier("sms")\`, a dict lookup, or a classmethod alternative constructor such as
      \`Book.from_dict(data)\` or \`date.fromisoformat("2024-05-01")\`.

      **Observer**: a subject keeps a list of subscribers and notifies them when something happens,
      without knowing who they are (the event bus from the type hints lesson). New reactions to "order
      placed" - email, analytics, stock update - are added by subscribing, not by editing checkout.
    ` },
    { kind: 'mcq', q: 'At startup, the app reads `PAYMENT_PROVIDER=stripe` from config and must build the matching client class. Which pattern fits best?',
      options: ['Observer', 'Factory', 'Repository', 'Singleton'],
      answer: 1,
      explain:
        'Choosing and constructing a concrete class from a name or config is the Factory\'s job. The rest of the code receives an object that satisfies a `PaymentClient` protocol and never sees the if/dict lookup.' },
    { kind: 'text', md: md`
      ## When patterns are overkill
      Every abstraction is something a reader must jump through. A one-method class is usually a
      function; an interface with exactly one implementation and no test fake is ceremony.

      Rule of thumb: introduce the abstraction when the **second** implementation appears - and a test
      fake counts as one. Until then, YAGNI ("you aren't gonna need it").
    ` },
    { kind: 'mcq', q: 'A teammate proposes `AbstractGreetingStrategyFactory` with two subclasses for a function that formats one greeting string. What is the best review comment?',
      options: [
        'Approve - more patterns means more professional code',
        'Suggest a plain function for now; add an abstraction when a real second variant or a test need appears',
        'Ask for a Singleton too, so there is only one factory',
        'Ask to move it into a separate microservice',
      ],
      answer: 1,
      explain:
        'Patterns are tools for specific pressures (varying behavior, swappable storage, decoupled reactions). Without that pressure they add indirection and nothing else. Simple code that is easy to change beats speculative flexibility.' },
    { kind: 'fill', q: 'In SOLID, what does the D stand for? (two words)',
      accept: ['Dependency Inversion', 'dependency inversion', 'Dependency inversion', 'Dependency Inversion Principle', 'dependency inversion principle'],
      explain:
        'Dependency Inversion: high-level policy depends on abstractions, and concrete details are plugged in from outside. Dependency injection is the everyday technique that achieves it.' },
    { kind: 'exercise', id: 'p3-solid-patterns-ex', lang: 'python',
      prompt: md`
        The starter's \`legacy_register\` mixes validation, a global dict, \`print\`-as-email and
        \`datetime.now()\`, so nothing can be tested. Refactor it into testable pieces:

        **\`InMemoryUserRepo\`** (a repository): \`add(user)\`, \`get(email)\` (a \`User\` or None),
        \`all()\` (users in insertion order). Each repo has its own storage.

        **\`SignupService(repo, send_email, clock)\`**, with injected dependencies:
        - \`register(email, name)\` normalizes the email (strip + lowercase). No \`@\` in the email or a
          blank name -> \`ValueError\`. Already registered -> \`DuplicateUser\`. Otherwise it saves
          \`User(email, name, joined=clock())\`, **then** calls \`send_email(email, f"Welcome, {name}!")\`,
          and returns the user. Failed registrations save nothing and send nothing.
        - \`recent(days)\`: users who joined at or after \`clock() - timedelta(days=days)\`, newest first.
      `,
      starter: md`
        from dataclasses import dataclass
        from datetime import datetime, timedelta

        # --- legacy code, for reference only -------------------------
        USERS = {}

        def legacy_register(email, name):
            email = email.strip().lower()
            if "@" not in email:
                print("bad email")
                return None
            if email in USERS:
                print("duplicate!")
                return None
            USERS[email] = {"name": name, "joined": datetime.now()}
            print(f"SMTP -> {email}: Welcome, {name}!")
            return USERS[email]
        # ---------------------------------------------------------------


        @dataclass(frozen=True)
        class User:
            email: str
            name: str
            joined: datetime


        class DuplicateUser(Exception):
            pass


        class InMemoryUserRepo:
            pass


        class SignupService:
            pass
      `,
      solution: md`
        from dataclasses import dataclass
        from datetime import datetime, timedelta


        @dataclass(frozen=True)
        class User:
            email: str
            name: str
            joined: datetime


        class DuplicateUser(Exception):
            pass


        class InMemoryUserRepo:
            def __init__(self):
                self._users = {}

            def add(self, user):
                self._users[user.email] = user

            def get(self, email):
                return self._users.get(email)

            def all(self):
                return list(self._users.values())


        class SignupService:
            def __init__(self, repo, send_email, clock):
                self._repo = repo
                self._send_email = send_email
                self._clock = clock

            def register(self, email, name):
                email = email.strip().lower()
                name = name.strip()
                if "@" not in email or not name:
                    raise ValueError("a valid email and a name are required")
                if self._repo.get(email) is not None:
                    raise DuplicateUser(email)
                user = User(email, name, self._clock())
                self._repo.add(user)
                self._send_email(email, f"Welcome, {name}!")
                return user

            def recent(self, days):
                cutoff = self._clock() - timedelta(days=days)
                users = [u for u in self._repo.all() if u.joined >= cutoff]
                return sorted(users, key=lambda u: u.joined, reverse=True)
      `,
      tests: [
        { name: 'register saves a normalized user, then sends a welcome', code: md`
          class FakeClock:
              def __init__(self, now):
                  self.now = now

              def __call__(self):
                  return self.now

          repo = InMemoryUserRepo()
          sent = []
          clock = FakeClock(datetime(2024, 5, 10, 9, 0))
          svc = SignupService(repo, lambda to, subject: sent.append((to, subject)), clock)
          user = svc.register("  Ana@Example.COM ", "Ana")
          assert user == User("ana@example.com", "Ana", datetime(2024, 5, 10, 9, 0)), user
          assert repo.get("ana@example.com") == user
          assert sent == [("ana@example.com", "Welcome, Ana!")], sent
        ` },
        { name: 'invalid input raises ValueError with no side effects', code: md`
          repo = InMemoryUserRepo()
          sent = []
          svc = SignupService(repo, lambda to, s: sent.append(to), FakeClock(datetime(2024, 1, 1)))
          for email, name in [("not-an-email", "Bo"), ("bo@x.io", "   ")]:
              try:
                  svc.register(email, name)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for {email!r}, {name!r}")
          assert repo.all() == [] and sent == [], "failed registrations must not save or email"
        ` },
        { name: 'duplicate email (any case) raises DuplicateUser', code: md`
          repo = InMemoryUserRepo()
          sent = []
          svc = SignupService(repo, lambda to, s: sent.append(to), FakeClock(datetime(2024, 1, 1)))
          svc.register("cy@x.io", "Cy")
          try:
              svc.register("CY@x.io", "Cy again")
          except DuplicateUser:
              pass
          else:
              raise AssertionError("expected DuplicateUser")
          assert len(repo.all()) == 1 and sent == ["cy@x.io"]
        ` },
        { name: 'repository basics, and repos do not share data', code: md`
          r1, r2 = InMemoryUserRepo(), InMemoryUserRepo()
          u1 = User("a@x.io", "A", datetime(2024, 1, 1))
          u2 = User("b@x.io", "B", datetime(2024, 1, 2))
          r1.add(u1)
          r1.add(u2)
          assert r1.get("a@x.io") == u1 and r1.get("zz@x.io") is None
          assert r1.all() == [u1, u2]
          assert r2.all() == [], "storage must be per repo, not global"
        ` },
        { name: 'recent(days): newest first, boundary included', code: md`
          clock = FakeClock(datetime(2024, 5, 1, 12, 0))
          svc = SignupService(InMemoryUserRepo(), lambda to, s: None, clock)
          svc.register("old@x.io", "Old")
          clock.now = datetime(2024, 5, 8, 12, 0)
          svc.register("mid@x.io", "Mid")
          clock.now = datetime(2024, 5, 10, 8, 0)
          svc.register("new@x.io", "New")
          clock.now = datetime(2024, 5, 15, 12, 0)
          names = [u.name for u in svc.recent(7)]
          assert names == ["New", "Mid"], f"exactly 7 days ago counts: {names}"
          assert [u.name for u in svc.recent(30)] == ["New", "Mid", "Old"]
          assert svc.recent(1) == []
        ` },
        { name: 'the user is saved before the email is sent', code: md`
          repo = InMemoryUserRepo()
          seen = []

          def send(to, subject):
              seen.append(repo.get(to) is not None)

          SignupService(repo, send, FakeClock(datetime(2024, 1, 1))).register("z@z.io", "Z")
          assert seen == [True], "save the user first, then email"
        ` },
      ],
      hints: [
        'Start with the repo: a dict keyed by email, created in `__init__`. `all()` returns `list(self._users.values())` (dicts keep insertion order).',
        '`SignupService.__init__` just stores the three collaborators. `register` follows the legacy steps, but raises exceptions instead of printing, uses `self._clock()` instead of `datetime.now()`, and calls `self._send_email` instead of printing.',
        'For `recent`, compute `cutoff = self._clock() - timedelta(days=days)`, keep users with `joined >= cutoff`, and `sorted(..., key=lambda u: u.joined, reverse=True)`.',
      ] },
  ],
  cards: [
    { front: 'SOLID in one line each', back: 'S: one reason to change. O: extend without editing. L: subclasses substitutable. I: small focused interfaces. D: depend on abstractions, inject details.' },
    { front: 'What is dependency injection?', back: 'Passing collaborators (repo, clock, notifier, HTTP client) into a class or function instead of creating them inside, so tests can pass fakes.' },
    { front: 'Strategy pattern in Python?', back: 'Pass the varying behavior in, usually as a function (`rule: Callable[[float], float]`). New behavior = new function, no edits to the caller.' },
    { front: 'Repository pattern?', back: 'A collection-like interface (add/get/list) hiding storage details. Real one in production, in-memory one in tests.' },
    { front: 'Factory vs Observer?', back: 'Factory: one place chooses and builds the concrete class (by name/config). Observer: subscribers get notified of events without the publisher knowing them.' },
    { front: 'When is a pattern overkill?', back: 'When there is one implementation and no test need. Add the abstraction when a second variant (or a fake) appears; a one-method class is usually a function.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Every new export format requires editing this function. Which principle is it violating, and what is the usual fix?',
        code: md`
          def export(report, fmt):
              if fmt == "csv":
                  ...
              elif fmt == "pdf":
                  ...
              elif fmt == "xlsx":
                  ...
        `,
        lang: 'python',
        options: [
          'Liskov substitution; add subclasses of `report`',
          'Open/closed; map format names to exporter functions or classes (a registry/strategy) so new formats are added, not edited in',
          'Interface segregation; split `report` into smaller dicts',
          'None - if/elif chains are always fine',
        ],
        answer: 1,
        explain:
          'The function is "closed for extension": each format edits shared code and risks breaking the others. A dict of exporters (strategies) keeps each format isolated and lets plugins register new ones.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Rectangle:
              def __init__(self, w, h):
                  self.w, self.h = w, h

              def set_width(self, w):
                  self.w = w

              def area(self):
                  return self.w * self.h

          class Square(Rectangle):
              def __init__(self, side):
                  super().__init__(side, side)

              def set_width(self, w):
                  self.w = self.h = w

          def stretch(rect):
              rect.set_width(10)
              return rect.area()

          print(stretch(Rectangle(2, 3)), stretch(Square(3)))
        `,
        options: ['30 30', '30 100', '30 90', '20 100'],
        answer: 1,
        explain:
          '`stretch` assumes setting the width leaves the height alone - true for every Rectangle, false for Square, which also changes the height (100, not 30). Square is not substitutable for Rectangle: the textbook Liskov violation.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Repo:
              def __init__(self):
                  self._rows = {}

              def save(self, key, row):
                  self._rows[key] = row

              def get(self, key):
                  return self._rows[key]

          repo = Repo()
          book = {"title": "Dune", "copies": 2}
          repo.save("dune", book)
          book["copies"] = 0
          print(repo.get("dune")["copies"])
        `,
        options: ['2', '0', 'KeyError', 'None'],
        answer: 1,
        explain:
          'The in-memory repo stored a reference, so later mutations of `book` leak into "storage". A real database stores a snapshot, so tests using this fake could pass while production behaves differently. Store copies (or immutable frozen dataclasses).' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Bus:
              def __init__(self):
                  self.subs = []

              def publish(self, event):
                  for sub in self.subs:
                      sub(event)

          out = []

          def broken(event):
              raise RuntimeError("down")

          bus = Bus()
          bus.subs += [out.append, broken, lambda e: out.append(e * 2)]
          try:
              bus.publish(3)
          except RuntimeError:
              out.append("error")
          print(out)
        `,
        options: ["[3, 6, 'error']", "[3, 'error']", '[3, 6]', "['error']"],
        answer: 1,
        explain:
          'One failing subscriber stops the loop, so the third never runs. In production that might mean "analytics crashed, so no confirmation email". Robust observers catch and log per-subscriber errors, or deliver events through a queue.' },
      { kind: 'mcq', q: '`is_expired(token)` calls `datetime.now()` internally, so its tests are flaky around midnight. What is the cleanest fix?',
        options: [
          'Run the tests only during the day',
          'Add `time.sleep` calls to the tests',
          'Inject time: `is_expired(token, now)` or a `clock` passed to the class, with a fixed value in tests',
          'Catch the AssertionError in the test',
        ],
        answer: 2,
        explain:
          'Hidden dependencies on the clock, randomness or the network make code nondeterministic. Passing them in (dependency injection) makes every case - including exact boundaries - a reliable, instant test.' },
      { kind: 'mcq', q: 'A `Storage` protocol has 9 methods, but most services use only `get`. Every test fake must implement all 9. Which principle helps?',
        options: [
          'Single responsibility: split each service into 9 classes',
          'Interface segregation: let services depend on a small protocol (e.g. `Reader` with just `get`)',
          'Open/closed: add a tenth method',
          'Liskov: make the fakes inherit from the real storage',
        ],
        answer: 1,
        explain:
          'Clients should not depend on methods they do not use. A narrow `Reader` protocol documents what the service actually needs, and its fakes become trivial. The real storage still satisfies every small protocol.' },
      { kind: 'mcq', q: 'Which situation best justifies introducing a Repository interface?',
        options: [
          'A script that reads one CSV once and prints a total',
          'Business logic that production runs against Postgres, while unit tests need a fast in-memory fake',
          'A constants module',
          'A function that formats a date',
        ],
        answer: 1,
        explain:
          'There are two real implementations (Postgres and the fake), and the business rules should not care which one they get. That pressure is what the pattern exists for. The other cases would only gain indirection.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-solid-patterns-test', lang: 'python',
      prompt: md`
        Build checkout for a shop with injected collaborators.

        **\`InMemoryStock(levels)\`** (copy the dict you are given): \`available(sku)\` (0 if unknown),
        \`reserve(sku, qty)\` (raises \`OutOfStock\` if not enough), \`release(sku, qty)\`.

        **\`CheckoutService(stock, charge, prices)\`**: \`charge(customer, cents) -> bool\` is the payment
        gateway, \`prices\` maps sku to cents. \`subscribe(listener)\` registers an observer.
        \`checkout(customer, cart)\` (\`cart\` maps sku to qty):
        1. Empty cart, a qty below 1, or an sku without a price -> \`ValueError\`, before touching stock.
        2. Reserve each line. If one fails, **release the lines already reserved** and re-raise \`OutOfStock\`.
        3. Charge the total. Declined (\`False\`) or a gateway exception -> release everything and raise
           \`PaymentFailed\` (chain the gateway's exception with \`from\`).
        4. On success, call each listener as \`listener(customer, total)\` in order, and return the total.
      `,
      starter: md`
        class OutOfStock(Exception):
            pass


        class PaymentFailed(Exception):
            pass


        class InMemoryStock:
            def __init__(self, levels):
                self.levels = levels


        class CheckoutService:
            def __init__(self, stock, charge, prices):
                pass

            def subscribe(self, listener):
                pass

            def checkout(self, customer, cart):
                pass
      `,
      solution: md`
        class OutOfStock(Exception):
            pass


        class PaymentFailed(Exception):
            pass


        class InMemoryStock:
            def __init__(self, levels):
                self._levels = dict(levels)

            def available(self, sku):
                return self._levels.get(sku, 0)

            def reserve(self, sku, qty):
                have = self.available(sku)
                if qty > have:
                    raise OutOfStock(f"{sku}: wanted {qty}, have {have}")
                self._levels[sku] = have - qty

            def release(self, sku, qty):
                self._levels[sku] = self.available(sku) + qty


        class CheckoutService:
            def __init__(self, stock, charge, prices):
                self._stock = stock
                self._charge = charge
                self._prices = prices
                self._listeners = []

            def subscribe(self, listener):
                self._listeners.append(listener)

            def checkout(self, customer, cart):
                if not cart:
                    raise ValueError("cart is empty")
                for sku, qty in cart.items():
                    if qty < 1:
                        raise ValueError(f"{sku}: quantity must be at least 1")
                    if sku not in self._prices:
                        raise ValueError(f"unknown product {sku}")

                reserved = []
                try:
                    for sku, qty in cart.items():
                        self._stock.reserve(sku, qty)
                        reserved.append((sku, qty))
                    total = sum(self._prices[s] * q for s, q in cart.items())
                    try:
                        ok = self._charge(customer, total)
                    except Exception as e:
                        raise PaymentFailed(f"payment error for {customer}") from e
                    if not ok:
                        raise PaymentFailed(f"payment declined for {customer}")
                except Exception:
                    for sku, qty in reversed(reserved):
                        self._stock.release(sku, qty)
                    raise

                for listener in self._listeners:
                    listener(customer, total)
                return total
      `,
      tests: [
        { name: 'happy path: charges, reserves stock, notifies', code: md`
          PRICES = {"pen": 150, "pad": 400}
          stock = InMemoryStock({"pen": 10, "pad": 1})
          charges, events = [], []

          def charge(customer, cents):
              charges.append((customer, cents))
              return True

          svc = CheckoutService(stock, charge, PRICES)
          svc.subscribe(lambda c, t: events.append(("email", c, t)))
          svc.subscribe(lambda c, t: events.append(("stats", c, t)))
          assert svc.checkout("ana", {"pen": 2, "pad": 1}) == 700
          assert charges == [("ana", 700)], charges
          assert stock.available("pen") == 8 and stock.available("pad") == 0
          assert events == [("email", "ana", 700), ("stats", "ana", 700)], events
        ` },
        { name: 'out of stock releases earlier reservations', code: md`
          stock = InMemoryStock({"pen": 10, "pad": 1})
          charges, events = [], []
          svc = CheckoutService(stock, lambda c, t: charges.append(t) or True, PRICES)
          svc.subscribe(lambda c, t: events.append(t))
          try:
              svc.checkout("bo", {"pen": 3, "pad": 2})
          except OutOfStock:
              pass
          else:
              raise AssertionError("expected OutOfStock")
          assert stock.available("pen") == 10, "the pen reservation must be released"
          assert stock.available("pad") == 1
          assert charges == [] and events == []
        ` },
        { name: 'declined payment restores stock and raises PaymentFailed', code: md`
          stock = InMemoryStock({"pen": 5})
          events = []
          svc = CheckoutService(stock, lambda c, t: False, PRICES)
          svc.subscribe(lambda c, t: events.append(t))
          try:
              svc.checkout("cy", {"pen": 2})
          except PaymentFailed:
              pass
          else:
              raise AssertionError("expected PaymentFailed")
          assert stock.available("pen") == 5 and events == []
        ` },
        { name: 'gateway errors become PaymentFailed, chained', code: md`
          stock = InMemoryStock({"pen": 5})

          def flaky_gateway(customer, cents):
              raise ConnectionError("gateway timeout")

          svc = CheckoutService(stock, flaky_gateway, PRICES)
          try:
              svc.checkout("di", {"pen": 1})
          except PaymentFailed as e:
              assert isinstance(e.__cause__, ConnectionError), "use raise ... from e"
          else:
              raise AssertionError("expected PaymentFailed")
          assert stock.available("pen") == 5
        ` },
        { name: 'invalid carts raise ValueError before touching stock', code: md`
          stock = InMemoryStock({"pen": 5})
          charges = []
          svc = CheckoutService(stock, lambda c, t: charges.append(t) or True, PRICES)
          for cart in [{}, {"pen": 0}, {"pen": 1, "ghost": 1}]:
              try:
                  svc.checkout("ed", cart)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for {cart}")
          assert stock.available("pen") == 5 and charges == []
        ` },
        { name: 'InMemoryStock copies its input', code: md`
          levels = {"pen": 3}
          stock = InMemoryStock(levels)
          levels["pen"] = 0
          assert stock.available("pen") == 3, "stock should not share the caller's dict"
          assert stock.available("unknown") == 0
          stock.reserve("pen", 3)
          assert stock.available("pen") == 0
          try:
              stock.reserve("pen", 1)
          except OutOfStock:
              pass
          else:
              raise AssertionError("expected OutOfStock")
        ` },
      ],
      hints: [
        'Validate the whole cart first (empty, qty < 1, unknown sku) so a bad cart never touches stock or payment.',
        'Keep a `reserved` list of `(sku, qty)` as you reserve. Wrap reserving and charging in one `try:`; in `except Exception:` release everything in `reserved`, then bare `raise` to re-raise.',
        'Inside that try, call the gateway in its own `try/except Exception as e: raise PaymentFailed(...) from e`, and raise PaymentFailed when it returns False. Notify listeners only after the outer try succeeded.',
      ] },
  },
};

export default lesson;
