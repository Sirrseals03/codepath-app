import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-classes',
  title: 'Classes and objects',
  minutes: 18,
  summary:
    'Bundle data with the behavior that keeps it valid: __init__, self, dataclasses, properties, and composition over inheritance.',
  blocks: [
    { kind: 'text', md: md`
      A **class** is a blueprint for a new kind of object. Each **instance** built from it has its own
      data (**attributes**) and shares the class's behavior (**methods**).

      The real value isn't syntax - it's keeping data and the rules about that data together, so an
      object can't drift into an invalid state (like a negative bank balance).
    ` },
    { kind: 'code', lang: 'python', code: md`
      class BankAccount:
          def __init__(self, owner, balance=0):
              self.owner = owner        # instance attributes
              self.balance = balance

          def deposit(self, amount):
              if amount <= 0:
                  raise ValueError("deposit must be positive")
              self.balance += amount

      acct = BankAccount("Ana")
      acct.deposit(50)
      print(acct.owner, acct.balance)   # Ana 50
    ` },
    { kind: 'text', md: md`
      ## What self really is
      Calling \`BankAccount("Ana")\` creates an empty object, then calls \`__init__\` on it to **initialize**
      it (\`__init__\` doesn't create or return anything). \`self\` is simply that object.

      \`acct.deposit(50)\` is shorthand for \`BankAccount.deposit(acct, 50)\` - Python passes the instance
      as the first argument. Forget \`self\` in a \`def\` and you get a TypeError about argument counts.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Counter:
            def __init__(self):
                self.count = 0

            def hit(self):
                self.count += 1

        a = Counter()
        b = Counter()
        a.hit()
        a.hit()
        b.hit()
        print(a.count, b.count)
      `,
      options: ['3 3', '2 1', '1 1', '2 2'],
      answer: 1,
      explain:
        '`self.count` lives on each instance separately. `a` and `b` are two different objects, each with its own `count`.' },
    { kind: 'mcq', q: 'A method is written `def hit():` (no `self`). What happens on `a.hit()`?',
      options: [
        'It works; `self` is optional',
        "TypeError: hit() takes 0 positional arguments but 1 was given",
        'NameError: self is not defined',
        'It runs but does nothing',
      ],
      answer: 1,
      explain:
        'Python always passes the instance as the first argument when you call a method through an instance. A method with no parameter to receive it gets "1 given" - the error message is the clue.' },
    { kind: 'text', md: md`
      ## Instance vs class attributes
      Attributes assigned on \`self\` belong to one instance. Attributes written directly in the class
      body are **class attributes**, shared by every instance. That's fine for constants, but a
      **mutable** class attribute is shared state in disguise.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Team:
            members = []

            def __init__(self, name):
                self.name = name

            def add(self, person):
                self.members.append(person)

        red = Team("red")
        blue = Team("blue")
        red.add("ana")
        print(blue.members)
      `,
      options: ['[]', "['ana']", 'AttributeError', 'None'],
      answer: 1,
      explain:
        '`members` is one list stored on the class. `self.members` finds no instance attribute, falls back to the class one, and appends to it - so every team sees "ana". Same root cause as the mutable default argument: one object, shared.' },
    { kind: 'code', lang: 'python', code: md`
      class Team:
          MAX_SIZE = 5               # constant: sharing is fine

          def __init__(self, name):
              self.name = name
              self.members = []      # one list per team
    ` },
    { kind: 'text', md: md`
      ## __repr__ and __str__
      \`__repr__\` is for **developers**: unambiguous, ideally looks like the code that rebuilds the object.
      \`__str__\` is for **users**. \`print()\` uses \`__str__\` (falling back to \`__repr__\`); containers and
      the debugger show \`__repr__\`. Without either you get \`<__main__.Point object at 0x...>\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Point:
            def __init__(self, x, y):
                self.x, self.y = x, y

            def __repr__(self):
                return f"Point({self.x}, {self.y})"

            def __str__(self):
                return f"({self.x}, {self.y})"

        p = Point(1, 2)
        print(p)
        print([p])
      `,
      options: ['(1, 2)\n[(1, 2)]', '(1, 2)\n[Point(1, 2)]', 'Point(1, 2)\n[Point(1, 2)]'],
      answer: 1,
      explain:
        '`print(p)` uses `__str__`. Printing a list uses the list\'s own str, which shows each item with `repr()` - hence `Point(1, 2)` inside the brackets.' },
    { kind: 'text', md: md`
      ## @dataclass: less boilerplate
      For classes that mainly hold data, \`@dataclass\` reads the annotated fields and **generates**
      \`__init__\`, \`__repr__\` and \`__eq__\` for you. For a list default, use
      \`field(default_factory=list)\` - a plain \`= []\` is rejected for exactly the shared-list reason above.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from dataclasses import dataclass, field

      @dataclass
      class Expense:
          amount: float
          category: str = "misc"
          tags: list[str] = field(default_factory=list)

      e = Expense(12.5, "food")
      print(e)   # Expense(amount=12.5, category='food', tags=[])
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from dataclasses import dataclass

        @dataclass
        class Item:
            name: str
            price: float = 0.0

        a = Item("pen", 1.5)
        b = Item("pen", 1.5)
        print(a == b, a is b)
        print(Item("cup"))
      `,
      options: [
        'False False\nItem(cup)',
        "True False\nItem(name='cup', price=0.0)",
        "True True\nItem(name='cup', price=0.0)",
      ],
      answer: 1,
      explain:
        'The generated `__eq__` compares field values, so equal data means `==` is True. `is` asks "same object?" - these are two objects. The generated repr shows each field by name.' },
    { kind: 'text', md: md`
      ## Encapsulation by convention, and @property
      Python has no truly private attributes. A leading underscore (\`self._balance\`) means
      "internal - don't touch from outside", and teams respect it.

      \`@property\` lets you expose a computed or read-only value with attribute syntax. You can start
      with a plain attribute and switch to a property later **without changing any calling code**.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class Account:
          def __init__(self, balance=0):
              self._balance = balance

          @property
          def balance(self):          # read-only from outside
              return self._balance

      a = Account(10)
      print(a.balance)    # 10 - no parentheses
      # a.balance = 99    -> AttributeError
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class Temp:
            def __init__(self, c):
                self.c = c

            @property
            def f(self):
                return self.c * 9 / 5 + 32

        t = Temp(100)
        t.c = 0
        print(t.f)
      `,
      options: ['212.0', '32.0', '32', 'TypeError'],
      answer: 1,
      explain:
        'A property is computed on every access, so it reflects the current `c` (0), not the value at construction. `/` always gives a float, hence 32.0.' },
    { kind: 'text', md: md`
      ## Composition vs inheritance
      **Inheritance** ("is-a") makes a subclass that reuses and overrides a parent's methods;
      \`super()\` calls the parent's version. **Composition** ("has-a") gives an object another object as
      an attribute. Prefer composition: it's looser, and deep inheritance trees are hard to change.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class Account:
          def __init__(self, owner):
              self.owner = owner

      class SavingsAccount(Account):        # is-a Account
          def __init__(self, owner, rate):
              super().__init__(owner)       # run parent setup
              self.rate = rate

      class Customer:
          def __init__(self, name):
              self.name = name
              self.accounts = []            # has-a: composition
    ` },
    { kind: 'mcq', q: 'You are modelling a `Car` that has an `Engine`. Which design fits best?',
      options: [
        '`class Car(Engine):`',
        '`class Engine(Car):`',
        'Give `Car` an `engine` attribute holding an `Engine` object',
        'Copy the engine methods into `Car`',
      ],
      answer: 2,
      explain:
        'A car is not a kind of engine; it *has* one. Composition (`self.engine = Engine()`) models that and lets you swap engines later. Inheritance here would expose every engine method as if it were a car method.' },
    { kind: 'text', md: md`
      ## When to write a class
      Use a class when you have **state plus behavior** that must stay consistent (an account, a cart, a game).
      For plain data, a \`@dataclass\` (or even a dict) is enough. For stateless helpers, plain functions
      are simpler - a class with only an \`__init__\` and one method is usually a function in disguise.
    ` },
    { kind: 'fill', q: 'Which decorator (include the @) auto-generates `__init__`, `__repr__` and `__eq__` from annotated fields?',
      accept: ['@dataclass', '@dataclasses.dataclass', '@dataclass()'],
      explain: '`@dataclass` from the `dataclasses` module. It is the default choice for data-holding classes in modern Python.' },
    { kind: 'exercise', id: 'py-classes-ex', lang: 'python',
      prompt: md`
        Write a \`BankAccount\` class:

        - \`BankAccount(owner, balance=0)\`; store the balance as \`_balance\`.
        - \`balance\`: a **read-only property**.
        - \`deposit(amount)\` and \`withdraw(amount)\`: raise \`ValueError\` if \`amount <= 0\`; \`withdraw\`
          also raises \`ValueError\` if it would overdraw. Both return the new balance.
        - \`history\`: a list (one per account!) of tuples like \`("deposit", 50)\`, recorded only for
          successful operations.
        - \`repr(acct)\` looks like \`BankAccount('Ana', 50)\`.
      `,
      starter: md`
        class BankAccount:
            history = []

            def __init__(self, owner, balance=0):
                self.owner = owner
      `,
      solution: md`
        class BankAccount:
            def __init__(self, owner, balance=0):
                self.owner = owner
                self._balance = balance
                self.history = []

            @property
            def balance(self):
                return self._balance

            def deposit(self, amount):
                if amount <= 0:
                    raise ValueError(f"deposit must be positive, got {amount}")
                self._balance += amount
                self.history.append(("deposit", amount))
                return self._balance

            def withdraw(self, amount):
                if amount <= 0:
                    raise ValueError(f"withdrawal must be positive, got {amount}")
                if amount > self._balance:
                    raise ValueError("insufficient funds")
                self._balance -= amount
                self.history.append(("withdraw", amount))
                return self._balance

            def __repr__(self):
                return f"BankAccount({self.owner!r}, {self._balance})"
      `,
      tests: [
        { name: 'deposit and withdraw return the new balance', code: md`
          a = BankAccount("Ana")
          assert a.deposit(50) == 50
          assert a.withdraw(20) == 30
          assert a.balance == 30
        ` },
        { name: 'starting balance', code: 'assert BankAccount("Bo", 10).balance == 10' },
        { name: 'balance is read-only', code: md`
          a = BankAccount("Ana", 5)
          try:
              a.balance = 1000
          except AttributeError:
              pass
          else:
              raise AssertionError("balance should be a read-only property")
        ` },
        { name: 'invalid amounts raise ValueError', code: md`
          a = BankAccount("Ana", 10)
          for action, amt in [(a.deposit, 0), (a.withdraw, -5), (a.withdraw, 11)]:
              try:
                  action(amt)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for {amt}")
          assert a.balance == 10, "a failed operation changed the balance"
        ` },
        { name: 'history is per account and only records successes', code: md`
          a = BankAccount("Ana")
          b = BankAccount("Bo")
          a.deposit(5)
          try:
              a.withdraw(100)
          except ValueError:
              pass
          assert a.history == [("deposit", 5)], a.history
          assert b.history == [], "history is shared between accounts"
        ` },
        { name: 'repr', code: md`
          a = BankAccount("Ana", 50)
          assert repr(a) == "BankAccount('Ana', 50)", repr(a)
        ` },
      ],
      hints: [
        'Create `self._balance` and `self.history = []` inside `__init__` so each account gets its own.',
        'A read-only property is a method decorated with `@property` that returns `self._balance` (and no setter).',
        'Validate first, then change `_balance`, then append to history. Use `{self.owner!r}` in the repr to get the quotes.',
      ] },
  ],
  cards: [
    { front: 'What is `self`?', back: 'The instance the method was called on. `obj.m(x)` is `Class.m(obj, x)`.' },
    { front: 'Does `__init__` create the object?', back: 'No. The object already exists; `__init__` initializes its attributes and returns None.' },
    { front: 'Why is `items = []` in a class body dangerous?', back: 'It is a class attribute: one list shared by all instances. Create lists in `__init__` instead.' },
    { front: '`__repr__` vs `__str__`?', back: '`__repr__`: unambiguous, for developers (used in containers). `__str__`: friendly, for users (used by print).' },
    { front: 'What does `@property` give you?', back: 'Attribute-style access to a computed or read-only value, without changing callers.' },
    { front: 'Composition vs inheritance?', back: 'Composition: has-a (an attribute holds another object). Inheritance: is-a (subclass). Prefer composition.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          class Dog:
              sound = "woof"

          a = Dog()
          b = Dog()
          a.sound = "yip"
          print(a.sound, b.sound, Dog.sound)
          Dog.sound = "arf"
          print(a.sound, b.sound)
        `,
        options: ['yip yip yip\narf arf', 'yip woof woof\narf arf', 'yip woof woof\nyip arf', 'yip woof yip\nyip arf'],
        answer: 2,
        explain:
          'Assigning `a.sound` creates an instance attribute on `a` that shadows the class one. `b` has none, so it reads `Dog.sound`. Changing the class attribute later affects `b` but not `a`, whose own attribute wins.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Base:
              def greet(self):
                  return "Hi " + self.name()

              def name(self):
                  return "base"

          class Child(Base):
              def name(self):
                  return "child"

          print(Child().greet())
        `,
        options: ['Hi base', 'Hi child', 'AttributeError', 'Hi base child'],
        answer: 1,
        explain:
          '`greet` is inherited, but `self` is still the Child instance, so `self.name()` finds the overriding `Child.name` first. Method lookup always starts at the actual object\'s class.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Animal:
              def __init__(self, name):
                  self.name = name

              def speak(self):
                  return f"{self.name} makes a sound"

          class Cat(Animal):
              def speak(self):
                  return super().speak() + " (meow)"

          print(Cat("Tom").speak())
        `,
        options: ['Tom makes a sound', ' (meow)', 'Tom makes a sound (meow)', 'TypeError'],
        answer: 2,
        explain:
          '`Cat` has no `__init__`, so it inherits `Animal.__init__`, which sets `name`. `super().speak()` runs the parent version, and Cat extends its result.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Box:
              def __init__(self):
                  self.items = []

          a = Box()
          b = a
          b.items.append(1)
          c = Box()
          print(len(a.items), len(c.items), a is b)
        `,
        options: ['1 0 True', '1 1 True', '0 0 False', '1 0 False'],
        answer: 0,
        explain:
          '`b = a` copies a reference: one Box, two names, so the append shows through `a`. `c` is a new Box whose `__init__` built its own empty list.' },
      { kind: 'mcq', q: 'What happens when this class is defined?',
        code: md`
          from dataclasses import dataclass

          @dataclass
          class Cart:
              items: list = []
        `,
        lang: 'python',
        options: [
          'Works; every Cart gets its own empty list',
          'Works, but all Carts share one list',
          'ValueError at class creation: use `field(default_factory=list)`',
          'SyntaxError',
        ],
        answer: 2,
        explain:
          'dataclasses refuse mutable defaults like `[]` precisely to prevent the shared-list bug, raising `ValueError: mutable default ... use default_factory`. `field(default_factory=list)` calls `list()` for each new instance.' },
      { kind: 'mcq', q: 'A class has `@property def total(self)` and no setter. What does `cart.total = 5` do?',
        options: ['Sets total to 5', 'Creates a new instance attribute named total', 'Raises AttributeError', 'Silently does nothing'],
        answer: 2,
        explain:
          'A property without a setter is read-only, so assignment raises AttributeError. That is the point: the value is derived from other data and cannot be set out of sync.' },
      { kind: 'mcq', q: 'In a code review you see `acct._balance = 0` in a different module. What does the underscore signal?',
        options: [
          'Python will raise an error because the attribute is private',
          'It is an internal detail; outside code should use the public API instead',
          'It makes the attribute a class attribute',
          'Nothing - underscores are only style',
        ],
        answer: 1,
        explain:
          'Python does not enforce privacy, but `_name` is a strong team convention for "internal". Reaching in bypasses validation (here, deposit/withdraw rules), so a reviewer would ask for the public method.' },
    ],
    exercise: { kind: 'exercise', id: 'py-classes-test', lang: 'python',
      prompt: md`
        Model a shopping cart with composition.

        - \`@dataclass LineItem\` with \`name: str\`, \`unit_price: float\`, \`qty: int = 1\` and a
          \`total\` property (\`unit_price * qty\`).
        - \`class Cart\` holding its line items (each cart its own!):
          - \`add(name, unit_price, qty=1)\`: \`qty\` must be >= 1 else \`ValueError\`. Adding an existing name
            increases its qty (keep the original price).
          - \`remove(name)\`: removes the item; unknown name raises \`KeyError\`.
          - \`total\` property: sum of line totals, rounded to 2 decimals.
          - \`count()\`: total quantity of all items.
      `,
      starter: md`
        from dataclasses import dataclass


        @dataclass
        class LineItem:
            name: str
            unit_price: float
            qty: int = 1


        class Cart:
            items = {}

            def add(self, name, unit_price, qty=1):
                self.items[name] = LineItem(name, unit_price, qty)
      `,
      solution: md`
        from dataclasses import dataclass


        @dataclass
        class LineItem:
            name: str
            unit_price: float
            qty: int = 1

            @property
            def total(self):
                return self.unit_price * self.qty


        class Cart:
            def __init__(self):
                self._items = {}

            def add(self, name, unit_price, qty=1):
                if qty < 1:
                    raise ValueError(f"qty must be >= 1, got {qty}")
                if name in self._items:
                    self._items[name].qty += qty
                else:
                    self._items[name] = LineItem(name, unit_price, qty)

            def remove(self, name):
                if name not in self._items:
                    raise KeyError(name)
                del self._items[name]

            @property
            def total(self):
                return round(sum(i.total for i in self._items.values()), 2)

            def count(self):
                return sum(i.qty for i in self._items.values())
      `,
      tests: [
        { name: 'LineItem total and repr', code: md`
          li = LineItem("pen", 1.5, 4)
          assert li.total == 6.0
          assert repr(LineItem("cup", 2.0)) == "LineItem(name='cup', unit_price=2.0, qty=1)"
        ` },
        { name: 'cart total and count', code: md`
          c = Cart()
          c.add("pen", 1.25, 2)
          c.add("pad", 3.10)
          assert c.total == 5.6, c.total
          assert c.count() == 3
        ` },
        { name: 'adding the same item merges quantities', code: md`
          c = Cart()
          c.add("pen", 1.0)
          c.add("pen", 9.99, 2)
          assert c.count() == 3
          assert c.total == 3.0, "should keep the original price"
        ` },
        { name: 'carts do not share items', code: md`
          a = Cart()
          b = Cart()
          a.add("pen", 1.0)
          assert b.count() == 0, "items leaked between carts"
          assert b.total == 0
        ` },
        { name: 'remove works; unknown name raises KeyError', code: md`
          c = Cart()
          c.add("pen", 1.0)
          c.remove("pen")
          assert c.count() == 0
          try:
              c.remove("pen")
          except KeyError:
              pass
          else:
              raise AssertionError("expected KeyError")
        ` },
        { name: 'qty below 1 raises ValueError', code: md`
          c = Cart()
          try:
              c.add("pen", 1.0, 0)
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
          assert c.count() == 0
        ` },
      ],
      hints: [
        'Store items in a dict keyed by name, created in `__init__` (not in the class body).',
        'A `@property` works inside a dataclass too: define `total` as a method decorated with `@property`.',
        'For `add`: validate qty, then either bump the existing LineItem\'s `qty` or insert a new LineItem. `total` sums a generator over the values.',
      ] },
  },
};

export default lesson;
