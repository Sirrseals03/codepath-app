import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p3-type-hints',
  title: 'Type hints and mypy',
  minutes: 17,
  summary:
    'Annotate functions and data like a professional team: unions with None, collections, Callable, TypedDict, generics and Protocols - and know what mypy can and cannot catch.',
  blocks: [
    { kind: 'text', md: md`
      Python doesn't check types until a line runs - and then only by crashing. On a big code base,
      that's too late. **Type hints** write down what a function expects and returns, and a **static
      type checker** (mypy or pyright) verifies the whole program without running it.

      Teams adopt them because they catch None-handling and wrong-argument bugs in CI, make editors
      autocomplete and refactor reliably, and act as documentation that can't silently go stale.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def greet(name: str, times: int = 1) -> str:
          return ", ".join([f"Hi {name}"] * times)

      count: int = 0
      names: list[str] = ["ana", "bo"]
      ages: dict[str, int] = {"ana": 31}
      point: tuple[float, float] = (1.0, 2.5)
      maybe: str | None = None

      print(greet("Ana", 2))   # Hi Ana, Hi Ana
    ` },
    { kind: 'text', md: md`
      ## Hints are not checked at runtime
      Python stores annotations but **ignores** them while running. Checking is a separate step that
      you run like tests - locally and in CI.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def double(n: int) -> int:
            return n * 2

        print(double("ab"))
      `,
      options: ['TypeError', 'abab', 'ab2', 'None'],
      answer: 1,
      explain:
        'Annotations are not enforced at runtime, and `"ab" * 2` is valid Python, so it prints "abab". Only a type checker would flag the call - which is exactly why teams run one.' },
    { kind: 'code', lang: 'bash', code: md`
      $ pip install mypy
      $ mypy app.py
      app.py:4: error: Argument 1 to "double" has incompatible type "str"; expected "int"  [arg-type]
      Found 1 error in 1 file (checked 1 source file)
    ` },
    { kind: 'text', md: md`
      ## None is the bug factory: \`X | None\`
      A function that might return nothing should say so: \`-> str | None\` (older code spells it
      \`Optional[str]\`). mypy then makes every caller handle \`None\` before using the value.

      Checking with \`if x is None\`, \`isinstance\` or an early \`return\` **narrows** the type: after the
      check, mypy knows it's a \`str\`.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def find_user(users: dict[int, str], uid: int) -> str | None:
          return users.get(uid)

      name = find_user({1: "ana"}, 2)
      print(name.upper())         # mypy error (and a crash today)

      if name is not None:
          print(name.upper())     # OK: narrowed to str
    ` },
    { kind: 'code', lang: 'text', code: md`
      find.py:5: error: Item "None" of "str | None" has no attribute "upper"  [union-attr]
    ` },
    { kind: 'mcq', q: 'What does mypy report for the last line?',
      code: md`
        def parse_port(s: str) -> int | None:
            return int(s) if s.isdigit() else None

        port = parse_port("80")
        print(port + 1)
      `,
      lang: 'python',
      options: [
        'Nothing: "80" is a digit string, so it works',
        'error: Unsupported operand types for + ("None" and "int")',
        'error: Incompatible return value type',
        'error: Name "port" is not defined',
      ],
      answer: 1,
      explain:
        'mypy reasons about types, not the particular value "80": `port` is `int | None`, and `None + 1` is invalid. It is right to complain - the same line with input "http" would crash. Handle the None branch first.' },
    { kind: 'text', md: md`
      ## Collections and callables
      Built-in generics: \`list[int]\`, \`dict[str, float]\`, \`set[str]\`, \`tuple[int, str]\` (fixed length),
      \`tuple[int, ...]\` (any length).

      For **parameters**, prefer abstract types from \`collections.abc\` (\`Iterable\`, \`Sequence\`,
      \`Mapping\`) so callers can pass any fitting container; **return** concrete types. A function type
      is \`Callable[[ArgTypes...], ReturnType]\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from collections.abc import Callable, Iterable

      Transform = Callable[[int], int]     # a type alias

      def apply_all(funcs: Iterable[Transform], x: int) -> list[int]:
          return [f(x) for f in funcs]

      print(apply_all([abs, lambda n: n * 2], -3))   # [3, -6]
    ` },
    { kind: 'fill', q: 'Write the type of a function that takes one `str` and returns a `bool` (using `Callable`):',
      accept: ['Callable[[str], bool]'],
      explain:
        'The first item is a list of parameter types, the second the return type: `Callable[[str], bool]`. A predicate like `str.isdigit` fits it.' },
    { kind: 'text', md: md`
      ## TypedDict: typing JSON-shaped dicts
      Data from JSON arrives as dicts with known keys. A \`TypedDict\` describes those keys and value
      types, so mypy checks every \`user["name"]\` and catches typos in keys. (\`NotRequired[...]\` marks
      optional keys.) At runtime it's still a plain \`dict\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from typing import TypedDict

      class UserJSON(TypedDict):
          id: int
          name: str
          email: str | None

      def label(u: UserJSON) -> str:
          return f"{u['name']} <{u['email'] or 'no email'}>"

      print(label({"id": 1, "name": "Ana", "email": None}))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from typing import TypedDict

        class Point(TypedDict):
            x: int
            y: int

        p: Point = {"x": 1, "y": "two"}
        print(type(p).__name__, p["y"])
      `,
      options: ['Point two', 'dict two', 'TypeError', 'Point 2'],
      answer: 1,
      explain:
        'A TypedDict is a description for the type checker; the object is an ordinary dict and nothing validates it at runtime. mypy would report: Incompatible types (expression has type "str", TypedDict item "y" has type "int").' },
    { kind: 'text', md: md`
      ## Generics: TypeVar instead of Any
      \`Any\` switches checking off. When the output type depends on the input type, use a **type
      variable**: \`T\` means "some type - the same one everywhere it appears in this signature".
      Generic classes work the same way, e.g. a stack of ints.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from typing import Generic, TypeVar

      T = TypeVar("T")

      def first(items: list[T]) -> T | None:
          return items[0] if items else None

      class Stack(Generic[T]):
          def __init__(self) -> None:
              self._items: list[T] = []

          def push(self, item: T) -> None:
              self._items.append(item)

          def pop(self) -> T:
              return self._items.pop()

      s: Stack[int] = Stack()
      s.push(1)
      print(first(["a", "b"]), s.pop())   # a 1
    ` },
    { kind: 'text', md: md`
      \`s.push("two")\` would get: \`Argument 1 to "push" of "Stack" has incompatible type "str"; expected "int"\`.

      > Python 3.12+ has shorter syntax for the same thing: \`def first[T](items: list[T]) -> T | None:\`
      > and \`class Stack[T]:\`. You'll see both; the TypeVar style works on older versions too.
    ` },
    { kind: 'mcq', q: 'Why prefer the TypeVar version over the `Any` version?',
      code: md`
        def first_any(items: list[Any]) -> Any: ...
        def first(items: list[T]) -> T: ...

        first_any([1, 2]).upper()    # line A
        first([1, 2]).upper()        # line B
      `,
      lang: 'python',
      options: [
        'It runs faster',
        'mypy flags line B (`"int" has no attribute "upper"`) but says nothing about line A, which will crash just the same',
        'The Any version is a syntax error',
        'TypeVar makes Python check the types at runtime',
      ],
      answer: 1,
      explain:
        'With `Any`, the return type is unknown, so mypy accepts anything you do with it. The TypeVar links input and output: a `list[int]` in means an `int` out, so the bug on line B is caught before it ships. Neither version adds runtime checks.' },
    { kind: 'text', md: md`
      ## Protocol: duck typing, checked
      Python has always been duck-typed: "if it has a \`send\` method, I can use it". A \`Protocol\` names
      that expectation. Any class with matching methods satisfies it - **no inheritance needed**
      (structural typing). It is perfect for dependency injection: production code and test fakes
      both fit without sharing a base class.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from typing import Protocol

      class Notifier(Protocol):
          def send(self, to: str, msg: str) -> None: ...

      class EmailNotifier:                 # no base class!
          def send(self, to: str, msg: str) -> None:
              print(f"email to {to}: {msg}")

      class FakeNotifier:                  # for tests
          def __init__(self) -> None:
              self.sent: list[tuple[str, str]] = []

          def send(self, to: str, msg: str) -> None:
              self.sent.append((to, msg))

      def remind(n: Notifier, user: str) -> None:
          n.send(user, "Your book is due tomorrow")

      remind(EmailNotifier(), "ana")
    ` },
    { kind: 'text', md: md`
      Pass a class whose \`send\` has the wrong shape, and mypy explains exactly what doesn't match:
    ` },
    { kind: 'code', lang: 'text', code: md`
      error: Argument 1 to "remind" has incompatible type "Sms"; expected "Notifier"  [arg-type]
      note: Following member(s) of "Sms" have conflicts:
      note:     Expected:
      note:         def send(self, to: str, msg: str) -> None
      note:     Got:
      note:         def send(self, to: str) -> None
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from typing import Protocol, runtime_checkable

        @runtime_checkable
        class Closer(Protocol):
            def close(self) -> None: ...

        class File:
            def close(self) -> None:
                pass

        class Door:
            def shut(self) -> None:
                pass

        print(isinstance(File(), Closer), isinstance(Door(), Closer))
      `,
      options: ['False False', 'True False', 'True True', 'TypeError'],
      answer: 1,
      explain:
        '`File` never mentions `Closer`, but it has a `close` method, so it matches structurally. `@runtime_checkable` allows `isinstance` checks, which only test that the method names exist (not their signatures). Without the decorator, `isinstance` with a Protocol raises TypeError.' },
    { kind: 'text', md: md`
      ## What mypy catches, and what it can't
      \`mypy --strict\` also demands annotations everywhere, so nothing slips through untyped:
    ` },
    { kind: 'code', lang: 'bash', code: md`
      $ mypy --strict library.py
      library.py:13: error: Function is missing a type annotation  [no-untyped-def]
      library.py:17: error: Item "None" of "Book | None" has no attribute "title"  [union-attr]
      Found 2 errors in 1 file (checked 1 source file)
    ` },
    { kind: 'text', md: md`
      Static checks can't see **runtime data**: JSON from a request, CSV rows, environment variables.
      At those boundaries, validate explicitly (\`isinstance\` checks, or a library like pydantic), then
      pass typed, trusted objects to the rest of the code.

      Escape hatches exist - \`typing.cast\`, \`# type: ignore[code]\` - but each one is a spot where you
      told the checker to trust you. Use them rarely, with a comment.
    ` },
    { kind: 'mcq', q: 'An API handler is annotated `def create(user: UserJSON)` (a TypedDict with `id: int`). A client sends `{"id": "7"}`. What happens at runtime?',
      options: [
        'Python raises TypeError when `create` is called',
        'Python converts "7" to 7 automatically',
        'Nothing checks it: the code runs with a string id until something breaks later',
        'mypy rejects the request',
      ],
      answer: 2,
      explain:
        'mypy only checks your source code before it runs; it never sees request data. Python ignores the annotation. Validate input at the boundary (or use a validation library) so the rest of the code can trust its types.' },
    { kind: 'exercise', id: 'p3-type-hints-ex', lang: 'python',
      prompt: md`
        Build a small, **fully typed** event bus (the Observer pattern) for an online shop.

        \`EventBus\`:
        - \`subscribe(event_type, handler)\` registers a handler for one event class and **returns an
          unsubscribe function**. Calling it twice is harmless.
        - \`publish(event)\` calls every handler subscribed to exactly \`type(event)\`, in subscription
          order, and returns how many handlers it called.
        - A handler that unsubscribes itself during \`publish\` must not cause other handlers to be skipped.
        - Every parameter and return value of \`subscribe\` and \`publish\` has a type hint. Suggested:
          \`subscribe(self, event_type: type[E], handler: Callable[[E], None]) -> Callable[[], None]\`
          with \`E = TypeVar("E")\`.
      `,
      starter: md`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class OrderPlaced:
            order_id: int
            total: float


        @dataclass(frozen=True)
        class OrderCancelled:
            order_id: int


        class EventBus:
            def subscribe(self, event_type, handler):
                pass

            def publish(self, event):
                pass
      `,
      solution: md`
        from collections.abc import Callable
        from dataclasses import dataclass
        from typing import Any, TypeVar

        E = TypeVar("E")


        @dataclass(frozen=True)
        class OrderPlaced:
            order_id: int
            total: float


        @dataclass(frozen=True)
        class OrderCancelled:
            order_id: int


        class EventBus:
            def __init__(self) -> None:
                self._handlers: dict[type, list[Callable[[Any], None]]] = {}

            def subscribe(
                self, event_type: type[E], handler: Callable[[E], None]
            ) -> Callable[[], None]:
                handlers = self._handlers.setdefault(event_type, [])
                handlers.append(handler)

                def unsubscribe() -> None:
                    if handler in handlers:
                        handlers.remove(handler)

                return unsubscribe

            def publish(self, event: object) -> int:
                handlers = list(self._handlers.get(type(event), []))
                for handler in handlers:
                    handler(event)
                return len(handlers)
      `,
      tests: [
        { name: 'a handler receives events of its type', code: md`
          bus = EventBus()
          got = []
          bus.subscribe(OrderPlaced, got.append)
          assert bus.publish(OrderPlaced(1, 9.99)) == 1
          assert got == [OrderPlaced(1, 9.99)], got
        ` },
        { name: 'only matching handlers run, in subscription order', code: md`
          bus = EventBus()
          log = []
          bus.subscribe(OrderPlaced, lambda e: log.append(("email", e.order_id)))
          bus.subscribe(OrderPlaced, lambda e: log.append(("stats", e.order_id)))
          bus.subscribe(OrderCancelled, lambda e: log.append(("refund", e.order_id)))
          assert bus.publish(OrderPlaced(7, 1.0)) == 2
          assert log == [("email", 7), ("stats", 7)], log
          assert bus.publish(OrderCancelled(7)) == 1
          assert log[-1] == ("refund", 7)
        ` },
        { name: 'no subscribers: publish returns 0', code: md`
          assert EventBus().publish(OrderCancelled(1)) == 0
        ` },
        { name: 'unsubscribe works and is safe to call twice', code: md`
          bus = EventBus()
          got = []
          unsubscribe = bus.subscribe(OrderPlaced, got.append)
          assert callable(unsubscribe), "subscribe must return a function"
          unsubscribe()
          unsubscribe()
          assert bus.publish(OrderPlaced(1, 1.0)) == 0
          assert got == []
        ` },
        { name: 'separate buses do not share handlers', code: md`
          a, b = EventBus(), EventBus()
          got = []
          a.subscribe(OrderPlaced, got.append)
          assert b.publish(OrderPlaced(1, 1.0)) == 0
          assert got == []
        ` },
        { name: 'a handler unsubscribing itself does not skip others', code: md`
          bus = EventBus()
          log = []

          def once(event):
              log.append("once")
              unsub()

          unsub = bus.subscribe(OrderPlaced, once)
          bus.subscribe(OrderPlaced, lambda e: log.append("always"))
          bus.publish(OrderPlaced(1, 1.0))
          bus.publish(OrderPlaced(2, 1.0))
          assert log == ["once", "always", "always"], log
        ` },
        { name: 'subscribe and publish are fully annotated', code: md`
          import inspect
          for name in ["subscribe", "publish"]:
              sig = inspect.signature(getattr(EventBus, name))
              for p in list(sig.parameters.values())[1:]:
                  assert p.annotation is not inspect.Parameter.empty, (
                      f"{name}: parameter '{p.name}' has no type hint")
              assert sig.return_annotation is not inspect.Signature.empty, (
                  f"{name} has no return type hint")
        ` },
      ],
      hints: [
        'Store handlers in a dict keyed by event class: `dict[type, list[Callable[[Any], None]]]`, created in `__init__` with a `-> None` annotation.',
        'In `subscribe`, append to the list and return an inner `def unsubscribe() -> None` that removes the handler only `if handler in handlers` - a closure over the list and the handler.',
        'In `publish`, iterate over a **copy** of the handler list (`list(...)`), so removals during the loop cannot shift items under you. Return the number of handlers called.',
      ] },
  ],
  cards: [
    { front: 'Are type hints enforced when Python runs?', back: 'No. They are stored but ignored at runtime; a checker such as mypy or pyright verifies them before the code runs (locally and in CI).' },
    { front: 'How do you type "a str or nothing"?', back: '`str | None` (older: `Optional[str]`). mypy then requires callers to narrow it, e.g. `if x is not None:`.' },
    { front: 'TypeVar vs Any?', back: '`Any` turns checking off. A TypeVar keeps the link between input and output types (`list[T] -> T`), so mistakes are still caught.' },
    { front: 'What is a Protocol?', back: 'A structural interface: any class with matching methods satisfies it, no inheritance needed. Great for injected dependencies and test fakes.' },
    { front: 'What is a TypedDict for?', back: 'Describing dicts with fixed keys (JSON-shaped data) so mypy checks keys and value types. At runtime it is a plain dict.' },
    { front: 'Where must you still validate at runtime?', back: 'At boundaries: request bodies, files, env vars, user input. Static types cannot see external data.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Which calls does mypy report as errors?',
        code: md`
          def total(prices: list[float]) -> float:
              return sum(prices)

          total([1, 2, 3])        # A
          total((1.0, 2.0))       # B
          total(["1.5"])          # C
        `,
        lang: 'python',
        options: ['Only C', 'B and C', 'A, B and C', 'A and C'],
        answer: 1,
        explain:
          'mypy treats `int` as acceptable where `float` is expected, so A passes. A tuple is not a list (B) - if you only need to read, annotate `Sequence[float]` or `Iterable[float]` instead. A string in the list (C) is a list-item error.' },
      { kind: 'mcq', q: 'mypy rejects this call. Why, and what is the usual fix?',
        code: md`
          def add_item(items: list[float]) -> None:
              items.append(1.5)

          nums: list[int] = [1, 2]
          add_item(nums)
        `,
        lang: 'python',
        options: [
          'Lists cannot be passed to functions; return a new list instead',
          '`list` is invariant: the function could append a float into a `list[int]`. Accept `Sequence[float]` when you only read',
          'int and float are unrelated types to mypy',
          'It is a false alarm; add `# type: ignore`',
        ],
        answer: 1,
        explain:
          'mypy says: "list" is invariant ... Consider using "Sequence" instead, which is covariant. A mutable list of ints must not receive floats, and this function proves why. Read-only parameter types (`Sequence`, `Iterable`) are safe and more flexible.' },
      { kind: 'mcq', q: 'What does recent mypy say about `def greet(name: str = None) -> str:`?',
        options: [
          'Nothing; a None default makes the parameter optional automatically',
          'error: Incompatible default for parameter "name" - write `name: str | None = None`',
          'error: Missing return statement',
          'It is a runtime TypeError',
        ],
        answer: 1,
        explain:
          'Implicit Optional is no longer allowed: if None is a valid value, the annotation must say `str | None`. And then the body must handle the None case.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def f(x: int, y: "Book") -> None:
              pass

          print(f.__annotations__["y"], f.__annotations__["return"])
        `,
        options: ["Book None", "<class 'Book'> None", 'NameError', "Book <class 'NoneType'>"],
        answer: 0,
        explain:
          'Annotations are just data stored on the function. A string annotation (a "forward reference" to a class defined later) stays a string, and `-> None` stores None. No class named Book needs to exist for this to run.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from typing import cast

          x = cast(int, "42")
          print(type(x).__name__)
        `,
        options: ['int', 'str', 'TypeError', '42'],
        answer: 1,
        explain:
          '`cast` converts nothing - it only tells the checker "treat this as int" and returns the value unchanged. Used wrongly, it hides bugs from mypy instead of fixing them. To convert, call `int("42")`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from typing import Generic, TypeVar

          T = TypeVar("T")

          class Box(Generic[T]):
              def __init__(self, item: T) -> None:
                  self.item = item

          b = Box[int]("hello")
          print(b.item.upper())
        `,
        options: ['HELLO', 'TypeError', 'AttributeError', 'hello'],
        answer: 0,
        explain:
          '`Box[int]` is information for the type checker; at runtime it builds an ordinary Box and stores the string. mypy would flag the constructor call, but Python happily runs it.' },
      { kind: 'mcq', q: 'Your function should accept any object with a `.read() -> bytes` method, including classes from a third-party library you cannot modify. What do you annotate the parameter with?',
        options: [
          'An ABC that those classes must inherit from',
          'A `Protocol` with `def read(self) -> bytes: ...`',
          '`Any`',
          '`object`, then use `hasattr` checks',
        ],
        answer: 1,
        explain:
          'A Protocol matches structurally, so third-party classes with a compatible `read` fit without inheriting anything. An ABC would need registration or inheritance; `Any` and `object` lose the checking you wanted.' },
      { kind: 'fill', q: 'Annotate a dict that maps strings to lists of ints (modern built-in syntax):',
        accept: ['dict[str, list[int]]', 'Dict[str, List[int]]'],
        explain:
          'Since Python 3.9 the built-in types are generic: `dict[str, list[int]]`. Older code imports `Dict` and `List` from `typing`.' },
    ],
    exercise: { kind: 'exercise', id: 'p3-type-hints-test', lang: 'python',
      prompt: md`
        Type hints don't validate data, so the boundary must. Orders arrive as parsed JSON.
        The \`Order\` TypedDict is given. Write two **fully annotated** functions:

        **\`parse_order(data: object) -> Order\`** - return a **new** dict with exactly the keys
        \`id\`, \`items\`, \`coupon\`, or raise \`ValueError\` with a message that names the bad field:
        - \`data\` must be a dict.
        - \`id\`: a positive \`int\` (\`True\` is a bool, not an id; \`"7"\` is a string).
        - \`items\`: a non-empty list of strings.
        - \`coupon\`: a string or None; a missing key means None.

        **\`parse_orders(rows: list[object]) -> tuple[list[Order], list[str]]\`** - parse each row and
        return \`(valid_orders, errors)\`, where each error looks like \`"row 2: <message>"\` (rows
        numbered from 1). One bad row must not stop the import.
      `,
      starter: md`
        from typing import TypedDict


        class Order(TypedDict):
            id: int
            items: list[str]
            coupon: str | None


        def parse_order(data):
            return data  # the annotations say it's an Order... right?


        def parse_orders(rows):
            pass
      `,
      solution: md`
        from typing import TypedDict


        class Order(TypedDict):
            id: int
            items: list[str]
            coupon: str | None


        def parse_order(data: object) -> Order:
            if not isinstance(data, dict):
                raise ValueError("order must be a JSON object")
            order_id = data.get("id")
            if (isinstance(order_id, bool) or not isinstance(order_id, int)
                    or order_id <= 0):
                raise ValueError(f"id must be a positive integer, got {order_id!r}")
            items = data.get("items")
            if (not isinstance(items, list) or not items
                    or not all(isinstance(i, str) for i in items)):
                raise ValueError("items must be a non-empty list of strings")
            coupon = data.get("coupon")
            if coupon is not None and not isinstance(coupon, str):
                raise ValueError(f"coupon must be a string or null, got {coupon!r}")
            return {"id": order_id, "items": list(items), "coupon": coupon}


        def parse_orders(rows: list[object]) -> tuple[list[Order], list[str]]:
            orders: list[Order] = []
            errors: list[str] = []
            for n, row in enumerate(rows, start=1):
                try:
                    orders.append(parse_order(row))
                except ValueError as e:
                    errors.append(f"row {n}: {e}")
            return orders, errors
      `,
      tests: [
        { name: 'a valid order is copied with exactly three keys', code: md`
          raw = {"id": 7, "items": ["pen", "pad"], "note": "extra key"}
          order = parse_order(raw)
          assert order == {"id": 7, "items": ["pen", "pad"], "coupon": None}, order
          assert order is not raw, "return a new dict"
          assert parse_order({"id": 1, "items": ["x"], "coupon": "SAVE5"})["coupon"] == "SAVE5"
        ` },
        { name: 'non-dict input is rejected', code: md`
          for bad in [None, [1, 2], "order"]:
              try:
                  parse_order(bad)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for {bad!r}")
        ` },
        { name: 'bad ids are rejected, with "id" in the message', code: md`
          for bad in ["7", True, 0, -3, 2.5, None]:
              try:
                  parse_order({"id": bad, "items": ["x"]})
              except ValueError as e:
                  assert "id" in str(e), f"message should name the field: {e}"
              else:
                  raise AssertionError(f"expected ValueError for id={bad!r}")
        ` },
        { name: 'bad items are rejected, with "items" in the message', code: md`
          for bad in [[], "pen", ["pen", 3], None]:
              try:
                  parse_order({"id": 1, "items": bad})
              except ValueError as e:
                  assert "items" in str(e), f"message should name the field: {e}"
              else:
                  raise AssertionError(f"expected ValueError for items={bad!r}")
        ` },
        { name: 'a non-string coupon is rejected', code: md`
          try:
              parse_order({"id": 1, "items": ["x"], "coupon": 50})
          except ValueError as e:
              assert "coupon" in str(e), str(e)
          else:
              raise AssertionError("expected ValueError for coupon=50")
        ` },
        { name: 'parse_orders keeps good rows and reports bad ones', code: md`
          rows = [
              {"id": 1, "items": ["a"]},
              {"id": "2", "items": ["b"]},
              "junk",
              {"id": 4, "items": ["d"], "coupon": None},
          ]
          orders, errors = parse_orders(rows)
          assert [o["id"] for o in orders] == [1, 4], orders
          assert len(errors) == 2, errors
          assert errors[0].startswith("row 2: ") and "id" in errors[0], errors
          assert errors[1].startswith("row 3: "), errors
        ` },
        { name: 'both functions are fully annotated', code: md`
          import inspect
          for fn in (parse_order, parse_orders):
              sig = inspect.signature(fn)
              for p in sig.parameters.values():
                  assert p.annotation is not inspect.Parameter.empty, (
                      f"{fn.__name__}: '{p.name}' has no type hint")
              assert sig.return_annotation is not inspect.Signature.empty, (
                  f"{fn.__name__} has no return type")
        ` },
      ],
      hints: [
        'Check each field with `isinstance`. Remember `isinstance(True, int)` is True, so test for bool first.',
        'Use `data.get("coupon")` so a missing key becomes None. Build and return a fresh dict literal with the three keys.',
        'In `parse_orders`, loop with `enumerate(rows, start=1)`, wrap `parse_order(row)` in try/except ValueError, and format `f"row {n}: {e}"`.',
      ] },
  },
};

export default lesson;
