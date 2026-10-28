import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-oop-design',
  title: 'OOP design and the data model',
  minutes: 18,
  summary:
    'Make objects feel built-in with dunder methods, honor the __eq__/__hash__ contract, use dataclasses well, and choose between inheritance, ABCs and composition.',
  blocks: [
    { kind: 'text', md: md`
      Why does \`len(x)\` work on lists, dicts and strings, but \`x.length()\` doesn't exist? Python's
      **data model**: built-in functions and operators call special "dunder" (double underscore)
      methods. \`len(x)\` calls \`x.__len__()\`, \`a == b\` calls \`a.__eq__(b)\`, \`for\` calls \`__iter__\`.

      Implement the right dunders, and your objects work with \`len\`, \`in\`, \`for\`, \`sorted\`, sets and
      dicts - like they were built in.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class Playlist:
          def __init__(self, name, songs=()):
              self.name = name
              self._songs = list(songs)

          def __len__(self):                # len(p), bool(p)
              return len(self._songs)

          def __iter__(self):               # for, list(), sorted()
              return iter(self._songs)

          def __contains__(self, song):     # "x" in p
              return song in self._songs

          def __repr__(self):               # debugging output
              return f"Playlist({self.name!r}, {self._songs!r})"

      p = Playlist("focus", ["lofi", "rain"])
      print(len(p), "rain" in p, p)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Bag:
            def __init__(self, items):
                self.items = items

            def __len__(self):
                return len(self.items)

            def __iter__(self):
                return iter(self.items)

        b = Bag([])
        print("yes" if b else "no", 3 in Bag([1, 3]))
      `,
      options: ['yes True', 'no True', 'no TypeError', 'yes False'],
      answer: 1,
      explain:
        'With no `__bool__`, truthiness falls back to `__len__`: an empty Bag is falsy. With no `__contains__`, `in` falls back to looping with `__iter__`. Python tries sensible fallbacks, so a few dunders go a long way.' },
    { kind: 'text', md: md`
      ## __eq__ and __hash__: a contract
      By default \`==\` means "same object" (identity). Define \`__eq__\` to compare by **value**. But
      sets and dict keys use \`__hash__\` to find a bucket first, then \`__eq__\` to confirm, so they
      must agree:

      - **If \`a == b\`, then \`hash(a) == hash(b)\`.** Equal objects must land in the same bucket.
      - The hash must **never change** while the object sits in a set or dict, so hash only immutable data.

      Python enforces the safe default: defining \`__eq__\` without \`__hash__\` sets \`__hash__\` to None.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Point:
            def __init__(self, x, y):
                self.x, self.y = x, y

            def __eq__(self, other):
                return (self.x, self.y) == (other.x, other.y)

        print(Point(1, 2) == Point(1, 2))
        try:
            print(len({Point(1, 2), Point(1, 2)}))
        except TypeError:
            print("TypeError")
      `,
      options: ['True\n1', 'True\n2', 'True\nTypeError', 'False\n2'],
      answer: 2,
      explain:
        'Defining `__eq__` alone makes the class unhashable (`__hash__` becomes None), so putting it in a set raises `TypeError: unhashable type`. Python does this on purpose: the inherited identity hash would break the contract, letting two "equal" points sit in one set.' },
    { kind: 'code', lang: 'python', code: md`
      class Point:
          def __init__(self, x, y):
              self._x, self._y = x, y     # treat as read-only

          def __eq__(self, other):
              if not isinstance(other, Point):
                  return NotImplemented   # "I don't know this type"
              return (self._x, self._y) == (other._x, other._y)

          def __hash__(self):
              return hash((self._x, self._y))  # same fields as __eq__

      print(len({Point(1, 2), Point(1, 2)}))   # 1
      print(Point(1, 2) == "a string")         # False, no crash
    ` },
    { kind: 'fill', q: 'What should `__eq__` (or `__add__`, `__lt__`...) return when `other` is a type it doesn\'t know how to handle?',
      accept: ['NotImplemented', 'return NotImplemented'],
      explain:
        '`NotImplemented` (not the exception NotImplementedError) tells Python to try the other operand\'s method, then fall back: identity for `==`, TypeError for `+` or `<`. Raising or returning False yourself would block that negotiation.' },
    { kind: 'text', md: md`
      ## Ordering
      \`sorted()\`, \`min()\` and \`max()\` only need \`__lt__\`. \`functools.total_ordering\` derives \`<=\`,
      \`>\` and \`>=\` from \`__eq__\` plus one of them.

      ## dataclasses, the professional default
      For value-like classes, \`@dataclass\` generates all of this. The options worth knowing:
      - \`frozen=True\`: immutable, and therefore **hashable** (it generates \`__hash__\`).
      - \`order=True\`: \`<\`, \`<=\`, \`>\`, \`>=\` compare the fields as a tuple, in declaration order.
      - \`field(default_factory=list)\`: a fresh mutable default per instance.
      - \`field(compare=False)\`: exclude a field (a cache, a counter) from \`==\` and ordering.
      - \`__post_init__\`: validate after the generated \`__init__\` runs.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from dataclasses import dataclass

      @dataclass(frozen=True, order=True)
      class Version:
          major: int
          minor: int = 0
          patch: int = 0

      vs = [Version(1, 10), Version(1, 2, 5), Version(0, 9)]
      print(max(vs))            # Version(major=1, minor=10, patch=0)
      print(Version(1, 2) in {Version(1, 2)})   # True
      # as strings, "1.10" < "1.2" - a classic sorting bug
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from dataclasses import dataclass, FrozenInstanceError

        @dataclass(frozen=True)
        class Money:
            cents: int

        m = Money(500)
        try:
            m.cents = 0
        except FrozenInstanceError:
            print("frozen")
        print(m, hash(m) == hash(Money(500)))
      `,
      options: [
        'Money(cents=0) True',
        'frozen\nMoney(cents=500) True',
        'frozen\nMoney(cents=500) False',
        'frozen\nTypeError',
      ],
      answer: 1,
      explain:
        'Assigning to a field of a frozen dataclass raises FrozenInstanceError (a subclass of AttributeError), so the value stays 500. Frozen + eq makes dataclass generate `__hash__` from the fields, so equal Money values hash equally - safe as dict keys.' },
    { kind: 'predict', lang: 'python',
      code: md`
        from dataclasses import dataclass, field

        @dataclass
        class Book:
            isbn: str
            title: str
            tags: list[str] = field(default_factory=list)
            views: int = field(default=0, compare=False)

        a = Book("123", "Dune")
        b = Book("123", "Dune", views=99)
        c = Book("123", "Dune")
        c.tags.append("sci-fi")
        print(a == b, a == c, a.tags)
      `,
      options: [
        'False False []',
        'True False []',
        "True True ['sci-fi']",
        "True False ['sci-fi']",
      ],
      answer: 1,
      explain:
        '`views` has `compare=False`, so `a == b` ignores it. `tags` is compared, and `default_factory` gave every Book its **own** list - appending to `c.tags` leaves `a.tags` empty, so `a != c`. A shared default list would have printed `[\'sci-fi\']`.' },
    { kind: 'text', md: md`
      ## Abstract base classes and polymorphism
      **Polymorphism**: calling code uses one interface (\`notifier.send(...)\`) without knowing which
      class it has. An **abstract base class** (ABC) defines that interface; \`@abstractmethod\` marks the
      methods each subclass must provide. Instantiating a class with missing methods fails
      **immediately**, not hours later when the method is finally called.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from abc import ABC, abstractmethod

      class Notifier(ABC):
          @abstractmethod
          def send(self, to, msg): ...

          def send_many(self, recipients, msg):  # shared code
              for to in recipients:
                  self.send(to, msg)

      class SmsNotifier(Notifier):
          def send(self, to, msg):
              print(f"SMS to {to}: {msg}")

      SmsNotifier().send_many(["555-0101", "555-0102"], "Hi")
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from abc import ABC, abstractmethod

        class Shape(ABC):
            @abstractmethod
            def area(self): ...

            @abstractmethod
            def perimeter(self): ...

        class Square(Shape):
            def __init__(self, side):
                self.side = side

            def area(self):
                return self.side ** 2

        try:
            print(Square(3).area())
        except TypeError:
            print("TypeError")
      `,
      options: ['9', 'TypeError', 'None', 'NotImplementedError'],
      answer: 1,
      explain:
        '`Square` forgot `perimeter`, so it is still abstract and `Square(3)` raises "TypeError: Can\'t instantiate abstract class Square...". The ABC catches the gap at construction time, before any method is called.' },
    { kind: 'text', md: md`
      ## Inheritance vs composition
      Inheritance is the tightest coupling in OOP: the subclass depends on its parent's internals.
      Use it for real "is-a" relationships where the subclass can stand in anywhere the parent is
      used (exception hierarchies, ABC implementations).

      For combining behaviors, prefer **composition**: an object **has** collaborators and delegates
      to them. Behaviors then mix freely instead of multiplying subclasses.

      > ABC or Protocol? An ABC is **nominal** (you must inherit) and can share code. A Protocol is
      > **structural** (matching methods are enough). Both document an interface.
    ` },
    { kind: 'mcq', q: 'A code base has `PdfEmailExporter`, `PdfS3Exporter`, `CsvEmailExporter` and `CsvS3Exporter`. Adding Slack delivery would mean two more classes. What is the better design?',
      options: [
        'Add `PdfSlackExporter` and `CsvSlackExporter` - consistent with the rest',
        'One `Exporter` composed of a `formatter` (PDF/CSV) and a `destination` (email/S3/Slack), injected in the constructor',
        'A single class with an `if format == ... and dest == ...` chain',
        'Multiple inheritance: `class PdfSlackExporter(Pdf, Slack)`',
      ],
      answer: 1,
      explain:
        'Format and destination vary independently, so model them as two collaborators. N formats plus M destinations become N + M small classes instead of N x M subclasses, and each piece can be tested with a fake.' },
    { kind: 'text', md: md`
      ## __slots__, briefly
      Normally each instance stores attributes in a \`__dict__\`. \`__slots__\` declares a fixed set of
      attribute names instead: less memory per object, faster access, and a typo like \`p.nmae = 1\`
      raises AttributeError. Reach for it when you create **millions** of small objects;
      \`@dataclass(slots=True)\` does it for you.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from dataclasses import dataclass

      @dataclass(slots=True)
      class Tick:
          symbol: str
          price: float

      t = Tick("ACME", 9.5)
      try:
          t.prise = 10.0          # typo
      except AttributeError:
          print("no attribute 'prise' - typo caught")
    ` },
    { kind: 'exercise', id: 'p3-oop-design-ex', lang: 'python',
      prompt: md`
        Floats can't represent money exactly (\`0.1 + 0.2 != 0.3\`), so payment systems store integer
        cents in a **value object**. Turn the starter into a proper \`Money\`:

        - \`Money(cents, currency)\`: \`cents\` must be an \`int\` (not bool, not float) - else \`TypeError\`.
          \`currency\` is uppercased and must be 3 letters - else \`ValueError\`.
        - **Immutable**: setting an attribute raises \`AttributeError\` (a frozen dataclass does this).
        - Equal by value; usable in sets and as dict keys.
        - \`+\` and \`-\` return a new Money. Different currencies raise \`CurrencyMismatch\` (given, a
          \`ValueError\` subclass). A non-Money operand -> return \`NotImplemented\` (so Python raises TypeError).
        - \`<\` works within one currency (so \`sorted\`, \`min\`, \`max\` work); mismatches raise \`CurrencyMismatch\`.
        - \`str(Money(1250, "usd"))\` is \`"12.50 USD"\`, \`str(Money(-50, "USD"))\` is \`"-0.50 USD"\`,
          and \`repr\` is \`Money(1250, 'USD')\`.
      `,
      starter: md`
        class CurrencyMismatch(ValueError):
            pass


        class Money:
            def __init__(self, cents, currency):
                self.cents = cents
                self.currency = currency

            def __eq__(self, other):
                return self.cents == other.cents and self.currency == other.currency
      `,
      solution: md`
        from dataclasses import dataclass


        class CurrencyMismatch(ValueError):
            pass


        @dataclass(frozen=True)
        class Money:
            cents: int
            currency: str

            def __post_init__(self):
                if isinstance(self.cents, bool) or not isinstance(self.cents, int):
                    raise TypeError(f"cents must be an int, got {self.cents!r}")
                code = str(self.currency).upper()
                if len(code) != 3 or not code.isalpha():
                    raise ValueError(f"invalid currency code: {self.currency!r}")
                object.__setattr__(self, "currency", code)  # frozen: bypass once

            def _check(self, other):
                if self.currency != other.currency:
                    raise CurrencyMismatch(f"{self.currency} vs {other.currency}")

            def __add__(self, other):
                if not isinstance(other, Money):
                    return NotImplemented
                self._check(other)
                return Money(self.cents + other.cents, self.currency)

            def __sub__(self, other):
                if not isinstance(other, Money):
                    return NotImplemented
                self._check(other)
                return Money(self.cents - other.cents, self.currency)

            def __lt__(self, other):
                if not isinstance(other, Money):
                    return NotImplemented
                self._check(other)
                return self.cents < other.cents

            def __str__(self):
                sign = "-" if self.cents < 0 else ""
                whole, rest = divmod(abs(self.cents), 100)
                return f"{sign}{whole}.{rest:02d} {self.currency}"

            def __repr__(self):
                return f"Money({self.cents}, {self.currency!r})"
      `,
      tests: [
        { name: 'equal by value; works in sets and as dict keys', code: md`
          assert Money(500, "USD") == Money(500, "USD")
          assert Money(500, "USD") != Money(500, "EUR")
          assert Money(500, "USD") != Money(501, "USD")
          assert len({Money(100, "USD"), Money(100, "USD"), Money(100, "EUR")}) == 2
          prices = {Money(100, "USD"): "cheap"}
          assert prices[Money(100, "USD")] == "cheap"
        ` },
        { name: 'currency is uppercased and validated', code: md`
          assert Money(1, "usd") == Money(1, "USD")
          assert Money(1, "usd").currency == "USD"
          for bad in ["US", "USDT", "12$"]:
              try:
                  Money(1, bad)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for currency {bad!r}")
        ` },
        { name: 'cents must be an int (not float, str or bool)', code: md`
          for bad in [1.5, "100", True]:
              try:
                  Money(bad, "USD")
              except TypeError:
                  pass
              else:
                  raise AssertionError(f"expected TypeError for cents={bad!r}")
        ` },
        { name: 'Money is immutable', code: md`
          m = Money(100, "USD")
          try:
              m.cents = 0
          except AttributeError:
              pass
          else:
              raise AssertionError("assigning to a Money attribute should raise")
          assert m.cents == 100
        ` },
        { name: '+ and - return new Money; sum() works', code: md`
          a = Money(1050, "USD")
          b = Money(250, "USD")
          assert a + b == Money(1300, "USD")
          assert a - b == Money(800, "USD")
          assert b - a == Money(-800, "USD")
          assert a == Money(1050, "USD"), "operands must not change"
          assert sum([a, b], Money(0, "USD")) == Money(1300, "USD")
        ` },
        { name: 'mixing currencies raises CurrencyMismatch', code: md`
          for op in (lambda: Money(1, "USD") + Money(1, "EUR"),
                     lambda: Money(1, "USD") - Money(1, "EUR"),
                     lambda: Money(1, "USD") < Money(1, "EUR")):
              try:
                  op()
              except CurrencyMismatch as e:
                  assert isinstance(e, ValueError)
              else:
                  raise AssertionError("expected CurrencyMismatch")
        ` },
        { name: 'Money + int raises TypeError', code: md`
          try:
              Money(1, "USD") + 5
          except TypeError:
              pass
          else:
              raise AssertionError("Money + 5 should raise TypeError (return NotImplemented)")
        ` },
        { name: 'sorting, min and max work', code: md`
          ms = [Money(300, "USD"), Money(-5, "USD"), Money(120, "USD")]
          assert sorted(ms) == [Money(-5, "USD"), Money(120, "USD"), Money(300, "USD")]
          assert max(ms) == Money(300, "USD") and min(ms) == Money(-5, "USD")
        ` },
        { name: 'str and repr', code: md`
          assert str(Money(1250, "usd")) == "12.50 USD", str(Money(1250, "usd"))
          assert str(Money(5, "EUR")) == "0.05 EUR", str(Money(5, "EUR"))
          assert str(Money(-50, "USD")) == "-0.50 USD", str(Money(-50, "USD"))
          assert repr(Money(1250, "USD")) == "Money(1250, 'USD')", repr(Money(1250, "USD"))
        ` },
      ],
      hints: [
        'Start from `@dataclass(frozen=True)` with fields `cents: int` and `currency: str`: you get value equality, hashing and immutability for free.',
        'Validate in `__post_init__`. Because the instance is frozen, store the uppercased currency with `object.__setattr__(self, "currency", code)`. Check bool before int: `isinstance(True, int)` is True.',
        'Each operator: `if not isinstance(other, Money): return NotImplemented`, then compare currencies, then build a new Money. For `__str__`, `divmod(abs(cents), 100)` and `f"{rest:02d}"`, with a "-" prefix for negatives.',
      ] },
  ],
  cards: [
    { front: 'What are dunder methods for?', back: 'They plug your class into Python syntax and built-ins: `len` -> `__len__`, `in` -> `__contains__`, `for` -> `__iter__`, `==` -> `__eq__`, `<` -> `__lt__`.' },
    { front: 'The __eq__ / __hash__ contract', back: 'If `a == b` then `hash(a) == hash(b)`, and the hash must not change while the object is in a set/dict. Hash exactly the (immutable) fields you compare.' },
    { front: 'What happens if you define `__eq__` but not `__hash__`?', back: 'Python sets `__hash__` to None: instances become unhashable (TypeError in sets and as dict keys).' },
    { front: 'Return `NotImplemented` - when and why?', back: 'From `__eq__`, `__add__`, `__lt__`... when `other` is an unsupported type, so Python can try the other operand or fall back (identity for ==, TypeError for + and <).' },
    { front: 'Key dataclass options', back: '`frozen=True` (immutable + hashable), `order=True` (field-tuple ordering), `field(default_factory=list)`, `field(compare=False)`, `slots=True`, plus `__post_init__` for validation.' },
    { front: 'ABC vs Protocol vs composition?', back: 'ABC: nominal interface, must inherit, can share code, fails at instantiation if incomplete. Protocol: structural, no inheritance. Composition: has-a collaborators - prefer it for combining behaviors.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from dataclasses import dataclass

          class Settings:
              def __init__(self):
                  self.flags = []

          @dataclass
          class User:
              name: str
              settings: Settings = Settings()

          a = User("ana")
          b = User("bo")
          a.settings.flags.append("dark")
          print(b.settings.flags)
        `,
        options: ['[]', "['dark']", 'ValueError', 'AttributeError'],
        answer: 1,
        explain:
          'dataclasses only reject defaults that are unhashable (list, dict, set). A plain object is hashable by identity, so it is accepted - and that single Settings instance, created once at class definition, is shared by every User. Use `field(default_factory=Settings)`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Key:
              def __init__(self, v):
                  self.v = v

              def __eq__(self, other):
                  return isinstance(other, Key) and self.v == other.v

              def __hash__(self):
                  return hash(self.v)

          k = Key(1)
          d = {k: "found"}
          k.v = 2
          print(d.get(k), d.get(Key(1)))
        `,
        options: ['found found', 'None found', 'found None', 'None None'],
        answer: 3,
        explain:
          'Looking up `k` now hashes 2, which points at the wrong bucket. Looking up `Key(1)` finds the right bucket, but the stored key now has `v == 2`, so `__eq__` says no. The entry is stranded. Never hash mutable state - make the class immutable (e.g. frozen dataclass).' },
      { kind: 'predict', lang: 'python',
        code: md`
          from dataclasses import dataclass

          @dataclass(order=True)
          class Task:
              priority: int
              name: str

          tasks = [Task(2, "b"), Task(1, "z"), Task(1, "a")]
          print([t.name for t in sorted(tasks)])
        `,
        options: ["['a', 'b', 'z']", "['a', 'z', 'b']", "['z', 'a', 'b']", 'TypeError'],
        answer: 1,
        explain:
          '`order=True` compares fields as a tuple in declaration order: `(priority, name)`. Priority 1 comes first; within priority 1, "a" < "z". Field order in the class is therefore part of the behavior - reordering fields changes sorting.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Base:
              def hello(self):
                  return "base"

          class A(Base):
              def hello(self):
                  return "A>" + super().hello()

          class B(Base):
              def hello(self):
                  return "B>" + super().hello()

          class C(A, B):
              pass

          print(C().hello())
        `,
        options: ['A>base', 'A>B>base', 'B>A>base', 'A>base>B>base'],
        answer: 1,
        explain:
          '`super()` means "next class in the instance\'s MRO", not "my parent". For C the MRO is C, A, B, Base - so A\'s super() call goes to B, and B\'s to Base. This cooperative chain is why diamond inheritance works, and why it can surprise you.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class P:
              __slots__ = ("x", "y")

              def __init__(self, x, y):
                  self.x, self.y = x, y

          p = P(1, 2)
          try:
              p.z = 3
          except AttributeError:
              print("no z")
          print(hasattr(p, "__dict__"))
        `,
        options: ['True', 'no z\nTrue', 'no z\nFalse', 'False'],
        answer: 2,
        explain:
          'With `__slots__`, instances have fixed storage for exactly the listed names and no per-instance `__dict__`, so new attributes are rejected. That saves memory and catches typos.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Inbox:
              def __init__(self):
                  self.msgs = []

              def __len__(self):
                  return len(self.msgs)

          def get_inbox(inbox=None):
              return inbox or "new inbox"

          print(get_inbox(Inbox()))
        `,
        options: ['new inbox', 'Inbox()', 'None', 'TypeError'],
        answer: 0,
        explain:
          'An empty Inbox has length 0, so it is falsy, and `inbox or ...` discards a perfectly valid object. Once a class has `__len__`, test for "missing" with `if inbox is None`, never with truthiness.' },
      { kind: 'mcq', q: 'What happens on the last line?',
        code: md`
          from dataclasses import dataclass

          @dataclass
          class Point:
              x: int
              y: int

          points = {Point(1, 2)}
        `,
        lang: 'python',
        options: [
          'Works: dataclasses are always hashable',
          'TypeError: unhashable type - eq=True without frozen=True sets `__hash__` to None',
          'Works, but uses identity hashing',
          'The set silently stays empty',
        ],
        answer: 1,
        explain:
          'The generated `__eq__` compares values, and a mutable value object cannot be hashed safely, so dataclass sets `__hash__ = None`. Add `frozen=True` to get a field-based hash.' },
      { kind: 'mcq', q: 'Which situation is the best fit for inheritance?',
        options: [
          '`class Car(Engine)` so the car can call `start()` directly',
          'A hierarchy of domain exceptions: `class LoanLimitExceeded(LibraryError)`, so callers can catch the whole family or one case',
          '`class UserList(list)` to add a `find_admins` helper and expose every list method publicly',
          'Sharing a single `log()` helper between two unrelated classes',
        ],
        answer: 1,
        explain:
          'An exception subclass truly is-a LibraryError and can stand in wherever one is caught. A car has an engine (composition); subclassing `list` leaks the whole mutable list API; a shared helper is a function or a collaborator, not a parent class.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-oop-design-test', lang: 'python',
      prompt: md`
        A booking system needs a **date range value object**. Write \`DateRange(start, end)\` for the
        half-open range \`[start, end)\` (the end day is not included, like \`range()\`):

        - \`end < start\` raises \`ValueError\`. \`start == end\` is an empty range.
        - Immutable, equal by value, hashable. Sorting orders by start, then end.
        - \`len(r)\`: number of days. An empty range is **falsy**.
        - \`day in r\`: True for dates inside the range; anything that isn't a \`date\` is simply not in it.
        - Iterating yields each day as a \`date\` - and works more than once.
        - \`a.overlaps(b)\`: True if they share at least one day (touching ranges do not overlap).
        - \`a & b\`: the intersection as a DateRange, or \`None\` if they don't overlap.
        - \`repr\`: \`DateRange(2024-05-01, 2024-05-04)\`.
      `,
      starter: md`
        from datetime import date, timedelta


        class DateRange:
            def __init__(self, start, end):
                self.start = start
                self.end = end
      `,
      solution: md`
        from dataclasses import dataclass
        from datetime import date, timedelta


        @dataclass(frozen=True, order=True)
        class DateRange:
            start: date
            end: date

            def __post_init__(self):
                if self.end < self.start:
                    raise ValueError(f"end {self.end} is before start {self.start}")

            def __len__(self):
                return (self.end - self.start).days

            def __contains__(self, day):
                return isinstance(day, date) and self.start <= day < self.end

            def __iter__(self):
                for offset in range(len(self)):
                    yield self.start + timedelta(days=offset)

            def overlaps(self, other):
                return self.start < other.end and other.start < self.end

            def __and__(self, other):
                if not isinstance(other, DateRange):
                    return NotImplemented
                if not self.overlaps(other):
                    return None
                return DateRange(max(self.start, other.start), min(self.end, other.end))

            def __repr__(self):
                return f"DateRange({self.start}, {self.end})"
      `,
      tests: [
        { name: 'len, and empty ranges are falsy', code: md`
          from datetime import date
          r = DateRange(date(2024, 5, 1), date(2024, 5, 4))
          assert len(r) == 3, len(r)
          assert r, "a non-empty range should be truthy"
          assert not DateRange(date(2024, 5, 1), date(2024, 5, 1)), "an empty range should be falsy"
        ` },
        { name: 'membership is half-open and type-safe', code: md`
          r = DateRange(date(2024, 5, 1), date(2024, 5, 4))
          assert date(2024, 5, 1) in r and date(2024, 5, 3) in r
          assert date(2024, 5, 4) not in r, "the end day is excluded"
          assert date(2024, 4, 30) not in r
          assert "2024-05-02" not in r, "non-dates are just not in the range"
        ` },
        { name: 'iterates over each day, repeatably', code: md`
          r = DateRange(date(2024, 2, 28), date(2024, 3, 2))
          days = [date(2024, 2, 28), date(2024, 2, 29), date(2024, 3, 1)]
          assert list(r) == days, list(r)
          assert list(r) == days, "iterating a second time must work too"
        ` },
        { name: 'end before start raises ValueError', code: md`
          try:
              DateRange(date(2024, 5, 2), date(2024, 5, 1))
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'immutable, equal by value and hashable', code: md`
          a = DateRange(date(2024, 1, 1), date(2024, 1, 5))
          b = DateRange(date(2024, 1, 1), date(2024, 1, 5))
          assert a == b and len({a, b}) == 1
          try:
              a.start = date(2023, 1, 1)
          except AttributeError:
              pass
          else:
              raise AssertionError("DateRange must be immutable")
        ` },
        { name: 'sorts by start, then end', code: md`
          x = DateRange(date(2024, 3, 1), date(2024, 3, 9))
          y = DateRange(date(2024, 1, 1), date(2024, 2, 1))
          z = DateRange(date(2024, 3, 1), date(2024, 3, 2))
          assert sorted([x, y, z]) == [y, z, x]
        ` },
        { name: 'overlaps and intersection', code: md`
          may = DateRange(date(2024, 5, 1), date(2024, 6, 1))
          trip = DateRange(date(2024, 5, 28), date(2024, 6, 3))
          june = DateRange(date(2024, 6, 1), date(2024, 7, 1))
          assert may.overlaps(trip) and trip.overlaps(may)
          assert (may & trip) == DateRange(date(2024, 5, 28), date(2024, 6, 1))
          assert not may.overlaps(june), "touching ranges do not overlap"
          assert (may & june) is None
        ` },
        { name: 'repr', code: md`
          r = DateRange(date(2024, 5, 1), date(2024, 5, 4))
          assert repr(r) == "DateRange(2024-05-01, 2024-05-04)", repr(r)
        ` },
      ],
      hints: [
        'A `@dataclass(frozen=True, order=True)` with fields `start` and `end` gives you equality, hashing, immutability and start-then-end ordering. Validate in `__post_init__`.',
        '`__len__` is `(end - start).days`; Python derives truthiness from it. `__contains__` should check `isinstance(day, date)` before comparing.',
        'Make `__iter__` a generator (so each loop is fresh). Two half-open ranges overlap when `a.start < b.end and b.start < a.end`; the intersection runs from the later start to the earlier end.',
      ] },
  },
};

export default lesson;
