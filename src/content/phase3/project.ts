import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p3-project',
  title: 'Library Management System',
  tagline: 'A typed, layered Python application: domain model, swappable storage, business rules with an injected clock, a CLI, and a strict quality bar.',
  description: md`
    Build \`library\`, a command-line system a small library could actually run: it tracks books,
    members and loans, enforces lending rules and computes late fines.

    The point isn't the feature list - it's the **design**. The code is split into layers that each
    have one job and can be tested in isolation, the way professional teams structure services:

    \`\`\`text
                    argv
                     |
          +----------v-----------+
          |  cli.py              |  parse args, print, exit codes
          |  (composition root)  |  builds the real repo + clock
          +----------+-----------+
                     | calls
          +----------v-----------+      +--------------------+
          |  service.py          |----->|  Clock             |
          |  LibraryService      |      |  () -> date        |
          |  limits, due dates,  |      +--------------------+
          |  renewals, fines     |
          +----------+-----------+
                     | depends on a Protocol, not a class
          +----------v-----------+
          |  LibraryRepository   |
          +-----+----------+-----+
                |          |
     +----------v---+  +---v----------------+
     | InMemoryRepo |  | JsonFileRepository |
     | (tests)      |  | (the real app)     |
     +--------------+  +--------------------+

     domain.py: Book, Member, Loan (frozen dataclasses), MemberTier enum
     errors.py: LibraryError and its subclasses
    \`\`\`

    \`\`\`bash
    $ python -m library add-book 9780441013593 "Dune" "Frank Herbert" --copies 2
    Added book 9780441013593: Dune (2 copies)
    $ python -m library add-member ana "Ana Lima" --tier premium
    $ python -m library borrow ana 9780441013593
    Loan L0001: Dune -> Ana Lima, due 2024-06-12
    $ python -m library return L0001
    Returned 3 days late. Fine: 0.75
    $ python -m library loans --overdue
    $ python -m library borrow bo 9780441013593
    error: Bo Chen has an overdue loan (L0002, 5 days late)
    \`\`\`

    You'll use the whole phase: dataclasses and enums for the domain, Protocols and dependency
    injection for storage and time, custom exceptions, context managers for safe file writes,
    generators and functools/itertools for reports, and type hints that pass \`mypy --strict\`.

    > Suggested layout: \`src/library/\` with \`domain.py\`, \`errors.py\`, \`repository.py\`,
    > \`json_repository.py\`, \`service.py\`, \`clock.py\`, \`cli.py\`, \`__main__.py\`; and \`tests/\` with
    > \`conftest.py\`, \`test_domain.py\`, \`test_repository_contract.py\`, \`test_service.py\`, \`test_cli.py\`.

    ## The lending rules (your spec)
    | rule | standard member | premium member |
    | --- | --- | --- |
    | max active loans | 3 | 6 |
    | loan period | 14 days | 28 days |
    | renewals per loan | 1 | 1 |

    - A book can be lent only while \`copies - active loans > 0\`; a member can't hold two copies of one book.
    - Members with any **overdue** loan, or unpaid fines over **5.00**, can't borrow or renew.
    - Fine: **25 cents per day late**, capped at **10.00** per loan. Returning on the due date is free.
    - A renewal extends the due date by one loan period, only if the loan isn't overdue.
    - Money is stored as **integer cents** everywhere; format it only in the CLI.
  `,
  stack: ['Python 3.12', 'dataclasses + enum', 'typing (Protocol, Callable)', 'argparse', 'json + pathlib', 'pytest', 'mypy --strict', 'ruff', 'Git + GitHub'],
  skills: [
    'Modelling a domain with frozen dataclasses, enums and validation',
    'Designing a layered architecture (domain / repository / service / CLI)',
    'Dependency injection of storage and time through Protocols',
    'Repository pattern with two interchangeable implementations and shared contract tests',
    'Custom exception hierarchies mapped to user-facing errors and exit codes',
    'Safe file persistence with atomic writes',
    'Writing a thorough pytest suite with fixtures, parametrize and fakes',
    'Keeping a code base clean under mypy --strict and ruff',
    'Documenting architecture and design decisions in a README',
  ],
  milestones: [
    { id: 'p3-m1', title: 'Repo, tooling and quality gates', detail: md`
      - Create the GitHub repo \`library-system\`, a virtual environment, and a \`src/library/\` package
        with an empty \`__init__.py\`, plus \`tests/\`.
      - Configure everything in \`pyproject.toml\`, so one command per tool works from a fresh clone:

      \`\`\`toml
      [project]
      name = "library"
      version = "0.1.0"
      requires-python = ">=3.12"

      [tool.mypy]
      strict = true

      [tool.ruff.lint]
      select = ["E", "F", "I", "B", "UP", "SIM"]

      [tool.pytest.ini_options]
      testpaths = ["tests"]
      pythonpath = ["src"]
      \`\`\`

      - \`pip install pytest mypy ruff\` and record dev dependencies (e.g. \`requirements-dev.txt\`).
      - Check: \`ruff check .\`, \`ruff format --check .\`, \`mypy src tests\` and \`pytest\` all run (with
        nothing to check yet). First commit: "Set up project and tooling".
    ` },
    { id: 'p3-m2', title: 'Domain model and errors', detail: md`
      In \`domain.py\` and \`errors.py\`, model the language of the problem - no I/O, no dates from the system.

      - \`class MemberTier(Enum)\` whose members carry their rules, e.g. \`STANDARD = (3, 14)\` with
        \`max_loans\` and \`loan_days\` properties. Rules as data beat \`if tier == ...\` chains.
      - Frozen dataclasses: \`Book(isbn, title, author, copies)\`, \`Member(id, name, tier, fines_cents=0)\`,
        \`Loan(id, isbn, member_id, borrowed_on, due_on, returned_on=None, renewals=0)\`.
      - Validate in \`__post_init__\` (ISBN is 13 digits, copies >= 1, non-blank names) and raise
        \`ValidationError\`. Changes create new objects with \`dataclasses.replace\`.
      - Pure helpers on \`Loan\`: \`is_active\`, \`days_overdue(today)\`, \`fine_cents(today)\` (25 per day, max 1000).
      - \`errors.py\`: \`LibraryError\` as the base, then \`NotFoundError\`, \`NoCopiesAvailable\`,
        \`LoanLimitReached\`, \`HasOverdueLoans\`, \`UnpaidFines\`, \`AlreadyReturned\`, \`RenewalNotAllowed\`,
        \`ValidationError\`, \`StorageError\`. Messages a librarian can act on.
      - First tests in \`tests/test_domain.py\`: validation errors, fine boundaries (due day, 1 day late, the cap).
    ` },
    { id: 'p3-m3', title: 'Repository protocol and the in-memory implementation', detail: md`
      In \`repository.py\`, define what the service needs - and nothing more:

      \`\`\`python
      class LibraryRepository(Protocol):
          def get_book(self, isbn: str) -> Book | None: ...
          def save_book(self, book: Book) -> None: ...
          def get_member(self, member_id: str) -> Member | None: ...
          def save_member(self, member: Member) -> None: ...
          def get_loan(self, loan_id: str) -> Loan | None: ...
          def save_loan(self, loan: Loan) -> None: ...
          def loans_for_member(self, member_id: str) -> list[Loan]: ...
          def active_loans_for_book(self, isbn: str) -> list[Loan]: ...
          def next_loan_id(self) -> str: ...
      \`\`\`

      - \`InMemoryRepository\` implements it with dicts. Because the dataclasses are frozen, storing
        them can't leak mutations (remember the aliasing bug from the patterns lesson).
      - Write **contract tests** in \`tests/test_repository_contract.py\` against a \`repo\` fixture:
        save/get round trips, unknown ids return None, \`active_loans_for_book\` ignores returned loans,
        loan ids are unique and increasing.
    ` },
    { id: 'p3-m4', title: 'JSON file repository with safe writes', detail: md`
      In \`json_repository.py\`, implement the same protocol on top of one JSON file.

      - Convert to and from plain dicts (\`to_dict\` / \`from_dict\`); dates as ISO strings, enums by name.
      - A missing file means an empty library. A corrupt file raises \`StorageError\` naming the path -
        never overwrite it silently.
      - **Atomic writes**: write to \`library.json.tmp\`, then \`os.replace\` it over the real file, so a
        crash mid-write can't destroy data. Wrap the temp-file handling in a small context manager.
      - Parametrize the contract tests so **both** repositories pass the exact same suite:

      \`\`\`python
      @pytest.fixture(params=["memory", "json"])
      def repo(request, tmp_path):
          if request.param == "memory":
              return InMemoryRepository()
          return JsonFileRepository(tmp_path / "library.json")
      \`\`\`

      - Add JSON-only tests: data survives creating a new repository on the same file; a corrupt file
        raises \`StorageError\` and is left untouched.
    ` },
    { id: 'p3-m5', title: 'Service layer: the business rules', detail: md`
      \`service.py\` holds every rule from the spec table, and receives its collaborators:

      \`\`\`python
      Clock = Callable[[], date]

      class LibraryService:
          def __init__(self, repo: LibraryRepository, clock: Clock) -> None: ...
          def add_book(self, isbn: str, title: str, author: str, copies: int) -> Book: ...
          def add_member(self, member_id: str, name: str, tier: MemberTier) -> Member: ...
          def borrow(self, member_id: str, isbn: str) -> Loan: ...
          def return_book(self, loan_id: str) -> int: ...    # fine in cents
          def renew(self, loan_id: str) -> Loan: ...
          def pay_fine(self, member_id: str, cents: int) -> Member: ...
          def overdue_loans(self) -> list[Loan]: ...
      \`\`\`

      - Every "today" comes from \`self._clock()\`. Nothing in the service calls \`date.today()\`.
      - In tests, use a \`FixedClock\` with an \`advance(days)\` method, built on \`InMemoryRepository\`.
      - This is where most of your tests live: each rule, each error, and the boundaries (exactly at the
        loan limit, the last copy, returning on the due date vs one day late, the fine cap, a second
        renewal, returning twice, unpaid fines of exactly 5.00 vs 5.01).
    ` },
    { id: 'p3-m6', title: 'CLI and composition root', detail: md`
      \`cli.py\` turns text into service calls and results into text - nothing else.

      - \`main(argv: list[str] | None = None) -> int\` builds an \`argparse\` parser with subcommands:
        \`add-book\`, \`add-member\`, \`borrow\`, \`return\`, \`renew\`, \`pay\`, \`loans [--overdue] [--member ID]\`,
        \`report\` (e.g. most borrowed books, using \`collections.Counter\` or sorted + \`groupby\`).
      - It is the **composition root**: the only place that creates \`JsonFileRepository(path)\` (path from
        \`--data\` or an env var, default \`library.json\`) and the real clock \`date.today\`.
      - Catch \`LibraryError\` here only: print \`error: <message>\` to stderr and return 1. Unexpected
        exceptions should still crash loudly. \`__main__.py\` calls \`raise SystemExit(main())\`.
      - Test it end to end with \`tmp_path\` and \`capsys\`: \`assert main(["--data", str(path), "borrow", "ana", isbn]) == 0\`.
    ` },
    { id: 'p3-m7', title: 'README, design decisions and polish', detail: md`
      - README: what it does, setup, usage for every subcommand with sample output, how to run tests,
        \`mypy\` and \`ruff\`, and the **architecture diagram** (ASCII is fine).
      - A **Design decisions** section with the reasoning a reviewer looks for, e.g.: why a repository
        Protocol, why the clock is injected, why money is integer cents, why dataclasses are frozen, why
        errors are caught only in the CLI, and what you would change for a multi-user web version.
      - Run all quality gates and fix everything: \`ruff check .\`, \`ruff format --check .\`,
        \`mypy --strict src tests\`, \`pytest\`. No \`# type: ignore\` without a comment explaining it.
      - Review the history: small commits with imperative messages ("Add renewal rule"), then push.
    ` },
  ],
  acceptance: [
    'Every documented CLI subcommand works via `python -m library ...`, `--help` describes each one, and domain errors print a clear `error: ...` line to stderr with exit code 1 - no tracebacks for user mistakes.',
    'The domain uses frozen dataclasses and enums: tier rules live on `MemberTier`, money is integer cents, and invalid data is rejected in one place with a custom `ValidationError`.',
    'Business code depends on a `LibraryRepository` Protocol; `InMemoryRepository` and `JsonFileRepository` both implement it, and real objects are wired together only in the CLI (composition root).',
    'All lending rules from the spec are enforced: per-tier loan limits and periods, copy availability, one renewal per loan, blocking on overdue loans or fines over 5.00, and fines of 25 cents/day capped at 10.00.',
    'All dates come from an injected clock; nothing outside the CLI/clock module calls `date.today()` or `datetime.now()`.',
    'The JSON store survives restarts, writes atomically (temp file + `os.replace`), treats a missing file as empty, and raises a `StorageError` for a corrupt file without overwriting it.',
    'At least 20 meaningful pytest tests pass from a fresh clone, covering happy paths, every error type and the boundaries (exactly at the limit, last copy, due date vs one day late, fine cap, double return); the same contract tests run against both repositories, and no test touches a real data file.',
    '`mypy --strict` reports no errors, and `ruff check` and `ruff format --check` pass.',
    'The README covers setup, usage examples, how to run tests and checks, an architecture diagram, and a design decisions section.',
    'The repo has a clean history of small, descriptive commits and a `.gitignore` excluding the virtual environment, caches and data files.',
  ],
  stretch: [
    'Holds queue with the Observer pattern: members reserve a borrowed book, and returning it notifies the next member in line (via an injected notifier).',
    'A `SqliteRepository` that passes the exact same contract tests - proof that the service never cared about storage.',
    'A GitHub Actions workflow running ruff, mypy and pytest on every push, with the status badge in the README.',
    'Property-based tests with Hypothesis for the fine calculation (never negative, never above the cap, monotonic in days late).',
    'An `export --csv` command that streams loans through a generator pipeline instead of building lists.',
  ],
};

export default project;
