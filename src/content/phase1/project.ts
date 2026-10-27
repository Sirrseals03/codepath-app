import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p1-project',
  title: 'CLI Expense Tracker',
  tagline: 'A tested, well-structured Python command-line app that tracks your spending.',
  description: md`
    Build \`expenses\`, a command-line tool for recording what you spend and seeing where it goes.
    It's small enough to finish, but structured like real software: a data model, a storage layer,
    business logic, a CLI, and a test suite - each in its own module.

    \`\`\`bash
    $ python -m expenses add 12.50 food --note "lunch" --date 2024-05-03
    Added #1: 2024-05-03  food  12.50  lunch
    $ python -m expenses list --month 2024-05
    $ python -m expenses summary --month 2024-05
    $ python -m expenses delete 1
    \`\`\`

    You'll use everything from this phase: functions with one job, dataclasses, exceptions with
    helpful messages, JSON files, the standard library (\`argparse\`, \`datetime\`, \`collections\`),
    and pytest. When it's done, it's a portfolio piece a reviewer can clone, run, and test in two minutes.

    > Suggested layout: \`expenses/models.py\`, \`expenses/storage.py\`, \`expenses/logic.py\`,
    > \`expenses/cli.py\`, \`expenses/__main__.py\`, and \`tests/\`.
  `,
  stack: ['Python 3.11+', 'argparse', 'dataclasses', 'json', 'datetime / collections', 'pytest', 'Git + GitHub'],
  skills: [
    'Structuring a project into modules (storage / logic / cli)',
    'Modelling data with dataclasses',
    'Persisting data as JSON with safe error handling',
    'Input validation with clear error messages and custom exceptions',
    'Building a CLI with argparse subcommands',
    'Writing a pytest suite (happy path, edge cases, errors)',
    'Writing a README and keeping a clean commit history',
  ],
  milestones: [
    { id: 'p1-m1', title: 'Set up the repo and project skeleton', detail: md`
      - Create a GitHub repo \`expense-tracker\` and clone it.
      - Make a virtual environment (\`python -m venv .venv\`) and add \`.venv/\`, \`__pycache__/\` and
        your data file to \`.gitignore\`.
      - Create the package folder \`expenses/\` with empty \`models.py\`, \`storage.py\`, \`logic.py\`,
        \`cli.py\`, \`__main__.py\`, plus a \`tests/\` folder and a stub \`README.md\`.
      - \`pip install pytest\` and save it to \`requirements.txt\`.
      - First commit: "Set up project skeleton".
    ` },
    { id: 'p1-m2', title: 'Model expenses with a dataclass', detail: md`
      In \`models.py\` define an \`Expense\` dataclass: \`id: int\`, \`amount: float\`, \`category: str\`,
      \`date: date\`, \`note: str = ""\`.

      - Add \`to_dict()\` and a \`from_dict(data)\` classmethod (store the date as an ISO string; JSON has no dates).
      - Validate in one place: amount must be positive, category non-empty (normalize to lowercase).
        Raise a custom \`ValidationError\` (subclass of \`ValueError\`) with a message a user can act on,
        e.g. \`amount must be greater than 0, got -5\`.
      - Write your first tests in \`tests/test_models.py\`: round-trip through dict, and each validation error.
    ` },
    { id: 'p1-m3', title: 'Persist to JSON safely', detail: md`
      In \`storage.py\` write \`load_expenses(path)\` and \`save_expenses(path, expenses)\`.

      - Missing file -> empty list (first run is normal).
      - Corrupt JSON -> raise a \`StorageError\` that names the file; never silently overwrite the user's data.
      - Use \`with open(..., encoding="utf-8")\` and \`json.dump(..., indent=2)\` so the file is human-readable.
      - Bonus: write to a temp file then \`os.replace\` it over the real one (atomic save).
      - Tests: use pytest's \`tmp_path\` fixture so tests never touch your real data file.
    ` },
    { id: 'p1-m4', title: 'Business logic: add, delete, filter, summarize', detail: md`
      In \`logic.py\` write pure functions that take and return data (no printing, no file access):

      - \`add_expense(expenses, amount, category, day, note)\` -> new Expense with the next id.
      - \`delete_expense(expenses, expense_id)\` -> raises \`NotFoundError\` for an unknown id.
      - \`filter_by_month(expenses, "2024-05")\` and \`filter_by_category(...)\`.
      - \`monthly_summary(expenses, month)\` -> total, per-category totals (largest first), and count.

      Because these are pure, they're easy to test: aim for most of your tests here.
    ` },
    { id: 'p1-m5', title: 'Build the CLI with argparse subcommands', detail: md`
      In \`cli.py\`, create a parser with subcommands \`add\`, \`list\`, \`delete\`, \`summary\`.

      - \`add AMOUNT CATEGORY [--date YYYY-MM-DD] [--note TEXT]\` (date defaults to today).
      - \`list [--month YYYY-MM] [--category NAME]\` prints an aligned table.
      - \`summary --month YYYY-MM\` prints totals per category and the overall total.
      - Catch your custom exceptions **at this layer only**, print a friendly message to stderr, and exit
        with status 1. Let unexpected exceptions crash loudly.
      - \`__main__.py\` calls \`main()\` under an \`if __name__ == "__main__":\` guard, so
        \`python -m expenses ...\` works.
    ` },
    { id: 'p1-m6', title: 'Grow the test suite', detail: md`
      Reach **at least 10 meaningful tests** across models, storage and logic.

      - Happy paths, edge cases (empty data, a month with no expenses, boundary dates like Jan 31 / Feb 29),
        and error cases (\`pytest.raises\` for invalid amounts, unknown ids, corrupt files).
      - Arrange-act-assert, one behavior per test, descriptive names.
      - Optional: test the CLI by calling \`main(["add", "5", "food"])\` with a temp data path.
      - \`pytest -q\` must pass from a fresh clone.
    ` },
    { id: 'p1-m7', title: 'README, polish and publish', detail: md`
      - README: what it does, setup (venv + install), usage examples for every subcommand with sample
        output, how to run tests, and the project structure.
      - Run a formatter (\`black\` or \`ruff format\`) and remove dead code and debug prints.
      - Review your history: small commits with clear messages ("Add monthly summary", not "stuff").
      - Push to GitHub and check the README renders well.
    ` },
  ],
  acceptance: [
    '`python -m expenses add|list|delete|summary` all work as documented, and `--help` describes every subcommand and option.',
    'Expenses persist to a JSON file between runs; a missing file starts empty and a corrupt file produces a clear error without overwriting data.',
    'Invalid input (non-numeric or non-positive amount, bad date, empty category, unknown id) prints a helpful message to stderr and exits with a non-zero status - no raw tracebacks for user mistakes.',
    'The data model uses a dataclass, with validation in one place and custom exception classes for domain errors.',
    'Code is split into separate modules for model, storage, business logic and CLI; logic functions do no printing or file I/O.',
    'The monthly summary shows the total and per-category totals sorted from largest to smallest, with amounts formatted to 2 decimals.',
    'A pytest suite of at least 10 tests covers happy paths, edge cases and error cases, and passes with `pytest` from a fresh clone; tests never touch the real data file.',
    'Code follows PEP 8 (formatted with black or ruff), with docstrings on public functions and type hints on function signatures.',
    'README includes setup steps, usage examples for each subcommand, and how to run the tests.',
    'The repo is on GitHub with a clean history of small, descriptive commits and a .gitignore that excludes the virtual environment and personal data.',
  ],
  stretch: [
    'Add `export --csv out.csv` using the `csv` module, with a test that reads the file back.',
    'Monthly budgets per category (`budget set food 300`), with a warning when an `add` pushes a category over budget.',
    'A `chart --month YYYY-MM` command that saves a bar chart of spending per category with matplotlib.',
    'Package it with `pyproject.toml` and a console script entry point so `pip install -e .` gives you an `expenses` command.',
    'Run the test suite automatically on every push with a GitHub Actions workflow.',
  ],
};

export default project;
