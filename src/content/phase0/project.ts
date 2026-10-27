import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p0-project',
  title: 'Developer profile & first repo',
  tagline: 'Set up your GitHub presence and ship a small Python CLI the way a professional team would.',
  description: md`
    Recruiters and interviewers look at your GitHub before they look at your code. In this project
    you create a **profile README** that introduces you, and a first public repo containing a
    small but polished Python command-line tool: **study-log**, a script that records study sessions
    and shows a summary.

    The code is intentionally simple. The point is the *workflow*: a reproducible setup, a clear
    README, a clean history of meaningful commits, and one feature delivered through a branch and a
    pull request - exactly how you will work on a team.

    Example usage when finished:

    \`\`\`bash
    python3 study_log.py add "Git branches" 25
    python3 study_log.py summary
    \`\`\`
  `,
  stack: ['Python 3', 'Git', 'GitHub', 'VS Code', 'venv / pip'],
  skills: [
    'Terminal navigation and running scripts',
    'Git: init, add, commit, branch, merge',
    'GitHub: repos, profile README, pull requests',
    'Virtual environments and requirements.txt',
    'Writing a professional README',
    'Debugging with a method, not guesses',
  ],
  milestones: [
    {
      id: 'p0-project-m1',
      title: 'Set up your tools and GitHub profile',
      detail: md`
        - Install Python 3, Git and VS Code (with the Python extension). Verify with
          \`python3 --version\` and \`git --version\` (Windows: \`python --version\`).
        - **On a Mac:** \`xcode-select --install\`, then Homebrew (from brew.sh), then
          \`brew install python git\` and \`brew install --cask visual-studio-code\`.
          See the "Setting up a Mac" section of the *Setting up a Python project* lesson.
        - Configure Git once: \`git config --global user.name "Your Name"\` and
          \`git config --global user.email "you@example.com"\` (use the email on your GitHub account).
        - Create a GitHub account with a professional username.
        - Create a repo named **exactly your username** - GitHub shows its README on your profile.
          Write 5-10 lines: who you are, what you are learning, what you are building, how to reach you.
      `,
    },
    {
      id: 'p0-project-m2',
      title: 'Create the project repo and environment',
      detail: md`
        - In the terminal: \`mkdir study-log\`, \`cd study-log\`, \`git init\`.
        - Create a venv: \`python3 -m venv .venv\` and activate it.
        - Add a \`.gitignore\` for Python (at least \`.venv/\`, \`__pycache__/\`, \`*.pyc\`, \`.env\`,
          and your data file, e.g. \`study_log.json\`).
        - Add a first \`README.md\` with the project name and one sentence about it.
        - Commit: \`git add .\` then \`git commit -m "Initial project setup"\`. Check that \`.venv\` is
          *not* in \`git status\` before committing.
      `,
    },
    {
      id: 'p0-project-m3',
      title: 'Build the core CLI',
      detail: md`
        - \`study_log.py\` with an \`add\` command: \`python3 study_log.py add "topic" minutes\` appends
          a session (topic, minutes, date) to a JSON file.
        - A \`summary\` command that prints total minutes and minutes per topic.
        - Read arguments with \`sys.argv\` (or \`argparse\` if you are curious). Print a helpful usage
          message for unknown commands or bad input (e.g. minutes that are not a number) instead of crashing.
        - Keep logic in small functions (e.g. \`load_sessions\`, \`add_session\`, \`summarize\`) so they
          can be tested without the command line.
        - Commit after each working step with an imperative message ("Add summary command").
      `,
    },
    {
      id: 'p0-project-m4',
      title: 'Add tests and dependencies',
      detail: md`
        - \`pip install pytest\`, then \`pip freeze > requirements.txt\`.
        - Write \`tests/test_study_log.py\` with at least 3 tests for your pure functions
          (e.g. \`summarize\` with an empty list, one topic, several topics).
        - Run \`python3 -m pytest\` until green. If something fails, use the debugging method:
          expected vs actual, hypothesis, localize, one change.
        - Commit the tests and requirements.txt.
      `,
    },
    {
      id: 'p0-project-m5',
      title: 'Push to GitHub',
      detail: md`
        - Create an empty public repo \`study-log\` on GitHub (no README - you already have one).
        - Follow GitHub's instructions to add the remote and push:
          \`git remote add origin <url>\`, \`git branch -M main\`, \`git push -u origin main\`.
        - Open the repo page and check the README renders and no junk files (\`.venv\`, caches) appear.
      `,
    },
    {
      id: 'p0-project-m6',
      title: 'Ship a feature through a pull request',
      detail: md`
        - \`git switch -c feature/streak\` and add a feature, e.g. \`python3 study_log.py streak\` that
          prints your current daily study streak (or a \`--topic\` filter for \`summary\`).
        - Add a test for it. Commit in small steps and \`git push -u origin feature/streak\`.
        - On GitHub, open a pull request into \`main\`: a clear title, *what* and *why*, and *how you
          tested it*.
        - Review your own diff in the PR view and leave at least one comment (e.g. a note on a design
          choice). Then merge it and delete the branch. Locally: \`git switch main\` and \`git pull\`.
      `,
    },
    {
      id: 'p0-project-m7',
      title: 'Polish the README and profile',
      detail: md`
        - README sections: what it does, setup (clone, venv, \`pip install -r requirements.txt\`),
          usage examples with real output, how to run tests, and what you learned.
        - Ask yourself: could a stranger clone this and run it in 2 minutes? Try it in a fresh folder.
        - Link the repo from your profile README and pin it on your profile.
      `,
    },
  ],
  acceptance: [
    'GitHub profile README exists in the `<username>/<username>` repo and introduces you in 5+ lines.',
    'Public `study-log` repo with a working CLI: `add` and `summary` commands, plus one extra feature.',
    'Invalid input (unknown command, non-numeric minutes) prints a usage message instead of a traceback.',
    'Setup is reproducible: `.venv` is not committed, `requirements.txt` is, and the README setup steps work in a fresh clone.',
    '`.gitignore` excludes `.venv/`, `__pycache__/`, secrets and the personal data file.',
    'At least 3 passing pytest tests for the core logic; `python3 -m pytest` runs green.',
    'At least 5 meaningful commits with imperative, specific subject lines (no "update" or "fix stuff").',
    'One feature developed on a `feature/...` branch and merged into `main` via a GitHub pull request with a description of what, why and how it was tested.',
    'README covers purpose, setup, usage with example output, and how to run tests.',
  ],
  stretch: [
    'Use `argparse` for subcommands with `--help` output.',
    'Add a GitHub Actions workflow that runs pytest on every push and pull request.',
    'Add a `week` command that prints a simple text bar chart of minutes per day.',
    'Format and lint with Ruff (and add the command to the README).',
    'Write a short "Debugging log" section in the README describing one bug you found and how you localized it.',
  ],
};

export default project;
