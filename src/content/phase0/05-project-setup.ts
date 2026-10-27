import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p0-project-setup',
  title: 'Setting up a Python project',
  minutes: 14,
  summary: 'VS Code essentials, virtual environments, requirements.txt and a project layout anyone can clone and run.',
  blocks: [
    { kind: 'text', md: md`
      ## "It works on my machine"
      The goal of project setup: **anyone can clone your repo and run it in a few commands**, getting
      the same result you do. Teammates, CI servers and hiring managers all depend on that.
      Three ingredients: an isolated environment, a pinned list of dependencies, and a README that
      says how to run it.
    ` },
    { kind: 'text', md: md`
      ## VS Code essentials
      - **Open the folder**, not a single file (File > Open Folder) - the editor, terminal and Git all
        work relative to it.
      - **Integrated terminal**: Terminal > New Terminal (or Ctrl + backtick). It starts in the project folder.
      - **Extensions**: install *Python* (Microsoft) - it adds running, debugging and linting.
        Add a formatter such as *Ruff* or *Black* and turn on "Format on Save".
      - **Run/Debug**: F5 starts the debugger; click left of a line number to set a **breakpoint**,
        then step through and watch variables change.
      - **Command palette**: Ctrl+Shift+P (Cmd+Shift+P on macOS) finds any command.
    ` },
    { kind: 'text', md: md`
      ## Setting up a Mac
      macOS is a great developer machine: its terminal (zsh) uses the same commands as the Linux
      servers your code will run on.
      1. \`xcode-select --install\` - Apple's command line tools, which include \`git\`.
      2. Install **Homebrew** (copy the one-line installer from brew.sh). On Apple Silicon it lives in
         \`/opt/homebrew\`; run the two "Next steps" lines it prints so \`brew\` is on your PATH.
      3. \`brew install python git\` and \`brew install --cask visual-studio-code\`.
      4. In VS Code, Cmd+Shift+P, then "Shell Command: Install 'code' command in PATH", so \`code .\`
         opens the current folder.
      > Check with \`which python3\`: it should print a Homebrew path, not \`/usr/bin/python3\`.
      > Use \`python3\` and \`pip3\` (or \`python3 -m pip\`) - plain \`python\` may not exist on a Mac.
    ` },
    { kind: 'mcq', q: 'Why open the project folder in VS Code instead of double-clicking a single .py file?',
      options: [
        'Single files cannot be edited',
        'The terminal, Git integration, interpreter selection and search all work relative to the opened folder',
        'Python only runs files inside a workspace',
        'It makes the code run faster',
      ],
      answer: 1,
      explain: 'With a folder open, the integrated terminal starts in the right directory, Source Control sees the repo, and VS Code can find the project\'s virtual environment. Python itself does not care, which is why that option is wrong.' },
    { kind: 'text', md: md`
      ## Virtual environments
      Installing packages globally means every project shares one set of versions - and sooner or
      later two projects need different ones. A **virtual environment** (venv) is a private folder with
      its own Python and packages, one per project.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      python3 -m venv .venv            # create it (once)
      source .venv/bin/activate        # macOS/Linux
      # .venv\Scripts\Activate.ps1     # Windows PowerShell
      pip install requests             # goes into .venv only
      pip freeze > requirements.txt    # record exact versions
      deactivate                       # leave the venv
    ` },
    { kind: 'fill', q: 'Type the command that creates a virtual environment in a folder named `.venv` (macOS/Linux):',
      accept: ['python3 -m venv .venv', 'python -m venv .venv'],
      placeholder: 'python3 ...',
      explain: '`-m venv` runs the built-in venv module; `.venv` is the folder it creates. The leading dot keeps it hidden, and it goes in .gitignore.' },
    { kind: 'text', md: md`
      ## requirements.txt
      A plain text file listing dependencies, usually **pinned** to exact versions with \`==\`.
      A teammate recreates your environment with \`pip install -r requirements.txt\`.
    ` },
    { kind: 'code', lang: 'text', code: md`
      # requirements.txt
      requests==2.32.3
      rich==13.7.1   # pretty terminal output

      pytest==8.3.2
    ` },
    { kind: 'mcq', q: 'A teammate clones your repo. What should they do (after creating and activating a venv) to get your dependencies?',
      options: [
        'pip install requirements.txt',
        'pip install -r requirements.txt',
        'Copy your .venv folder from GitHub',
        'python3 requirements.txt',
      ],
      answer: 1,
      explain: '`-r` tells pip to read package names from the file. Without it, pip looks for a *package* called "requirements.txt". The .venv folder is not committed: it is large and machine-specific.' },
    { kind: 'text', md: md`
      ## A clean layout
      For small projects this is plenty. The README is the front page of your repo:
      what it does, how to install, how to run, how to test.
    ` },
    { kind: 'code', lang: 'text', code: md`
      study-timer/
        .gitignore          # .venv/, __pycache__/, .env
        README.md
        requirements.txt
        src/
          timer.py
        tests/
          test_timer.py
    ` },
    { kind: 'mcq', q: 'Which file should NOT be committed to the repo?',
      options: ['requirements.txt', 'README.md', '.venv/ (the virtual environment folder)', '.gitignore'],
      answer: 2,
      explain: 'The venv contains thousands of installed files built for your OS and Python version. Commit the *recipe* (requirements.txt), not the result; others rebuild it in seconds.' },
    { kind: 'exercise', id: 'p0-project-setup-ex', lang: 'python',
      prompt: md`
        Write \`parse_requirements(text)\` that turns the contents of a requirements.txt into a dict
        \`{name: version}\`.

        - Ignore blank lines and lines starting with \`#\`.
        - Remove inline comments (everything from \`#\` on) and surrounding whitespace.
        - \`name==version\` gives \`{name: version}\`; a line with no \`==\` (unpinned) gives \`{name: None}\`.
        - Strip spaces around the name and version.
      `,
      starter: md`
        def parse_requirements(text):
            result = {}
            for line in text.split("\n"):
                name, version = line.split("==")
                result[name] = version
            return result
      `,
      solution: md`
        def parse_requirements(text):
            result = {}
            for line in text.split("\n"):
                line = line.split("#", 1)[0].strip()
                if not line:
                    continue
                if "==" in line:
                    name, version = line.split("==", 1)
                    result[name.strip()] = version.strip()
                else:
                    result[line] = None
            return result
      `,
      tests: [
        { name: 'pinned packages', code: md`
          r = parse_requirements("requests==2.32.3\nrich==13.7.1")
          assert r == {"requests": "2.32.3", "rich": "13.7.1"}, r
        ` },
        { name: 'comments and blank lines', code: md`
          text = "# deps\n\nrequests==2.32.3   # http\n\n# test\npytest==8.3.2\n"
          r = parse_requirements(text)
          assert r == {"requests": "2.32.3", "pytest": "8.3.2"}, r
        ` },
        { name: 'unpinned package', code: md`
          r = parse_requirements("flask\nrich==13.7.1")
          assert r == {"flask": None, "rich": "13.7.1"}, r
        ` },
        { name: 'spaces around ==', code: md`
          r = parse_requirements("  numpy == 2.1.0  ")
          assert r == {"numpy": "2.1.0"}, r
        ` },
        { name: 'empty file', code: 'assert parse_requirements("") == {}' },
      ],
      hints: [
        'Clean each line first: cut off any comment, then strip whitespace. Skip it if nothing is left.',
        'line.split("#", 1)[0] keeps only the part before a comment.',
        'Check "==" in line before splitting; otherwise store the name with None.',
      ] },
  ],
  cards: [
    { front: 'What is a virtual environment for?', back: 'An isolated Python + packages per project, so projects do not fight over versions.' },
    { front: 'Create and activate a venv (macOS/Linux)?', back: '`python3 -m venv .venv` then `source .venv/bin/activate` (Windows: `.venv\\Scripts\\Activate.ps1`).' },
    { front: 'Save and restore dependencies?', back: '`pip freeze > requirements.txt` / `pip install -r requirements.txt`.' },
    { front: 'What should a README cover?', back: 'What it does, how to install, how to run, how to test (and an example).' },
    { front: 'Commit .venv or requirements.txt?', back: 'requirements.txt (the recipe). .venv goes in .gitignore.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'You run `pip install requests`, then `python3 app.py` fails with `ModuleNotFoundError: No module named \'requests\'`. Most likely cause?',
        options: [
          'requests is not compatible with Python 3',
          'pip installed into a different environment than the python3 you ran (e.g. venv not activated in this terminal)',
          'You need to restart the computer',
          'requirements.txt is missing',
        ],
        answer: 1,
        explain: 'pip and python must belong to the same environment. Activate the venv in this terminal (or use `python3 -m pip install ...`) and check `which python3`. requirements.txt is just a list; it does not affect imports.' },
      { kind: 'mcq', q: 'Why pin `requests==2.32.3` instead of just `requests`?',
        options: [
          'Unpinned packages cannot be installed',
          'Everyone (and CI) gets the same version, so a new release cannot silently break the build',
          'Pinned packages install faster',
          'GitHub requires it',
        ],
        answer: 1,
        explain: 'Without a pin, `pip install` takes the newest version on that day, so two people can end up with different behavior. Pins make installs reproducible; you upgrade deliberately.' },
      { kind: 'fill', q: 'Type the command that writes the venv\'s exact installed versions to requirements.txt:',
        accept: ['pip freeze > requirements.txt', 'python -m pip freeze > requirements.txt', 'python3 -m pip freeze > requirements.txt', 'pip3 freeze > requirements.txt'],
        placeholder: 'pip ...',
        explain: '`pip freeze` prints `name==version` for each installed package; `>` redirects that output into the file (overwriting it).' },
      { kind: 'fill', q: 'Type the macOS/Linux command that activates a venv in `.venv`:',
        accept: ['source .venv/bin/activate', '. .venv/bin/activate'],
        placeholder: 'source ...',
        explain: '`source` runs the activate script in your current shell so it can change PATH; running it as a program would change a child shell and have no effect.' },
      { kind: 'mcq', q: 'Your app reads an API key. Where should the key live?',
        options: [
          'Hard-coded in app.py, so it always works',
          'In README.md so teammates can find it',
          'In a .env file listed in .gitignore (with a committed .env.example showing the variable names)',
          'In requirements.txt',
        ],
        answer: 2,
        explain: 'Secrets never go into Git history. A committed `.env.example` documents which variables are needed without the real values.' },
      { kind: 'mcq', q: 'In VS Code, you set a breakpoint and press F5. What happens?',
        options: [
          'The file is deleted from the breakpoint on',
          'The program runs and pauses before executing that line, letting you inspect variables and step',
          'VS Code formats the file',
          'The program skips that line',
        ],
        answer: 1,
        explain: 'A breakpoint pauses execution just before the line runs. You can hover variables, step over/into calls, and watch the state change - a live version of tracing by hand.' },
      { kind: 'mcq', q: 'A README has only the project name. What is the most important thing to add first?',
        options: [
          'A license badge',
          'Exact steps to install and run it (venv, pip install -r, the run command)',
          'A list of every function',
          'A changelog',
        ],
        answer: 1,
        explain: 'A reader\'s first question is "how do I run this?". Without setup steps, nobody can try your project - including a recruiter looking at your portfolio.' },
    ],
    exercise: { kind: 'exercise', id: 'p0-project-setup-test', lang: 'python',
      prompt: md`
        Before merging a PR, you want a summary of dependency changes. Write
        \`diff_requirements(old_text, new_text)\` that compares two requirements.txt files and returns:

        \`{"added": [...], "removed": [...], "changed": [(name, old, new), ...]}\`

        - Parsing rules as in the lesson: skip blanks and comments, strip inline comments,
          \`name==version\` or just \`name\` (version \`None\`).
        - Package names compare **case-insensitively**: store them lowercased.
        - \`changed\` lists packages in both files whose version differs.
        - Sort every list alphabetically by name.
      `,
      starter: md`
        def diff_requirements(old_text, new_text):
            old = old_text.split("\n")
            new = new_text.split("\n")
            added = [x for x in new if x not in old]
            removed = [x for x in old if x not in new]
            return {"added": added, "removed": removed, "changed": []}
      `,
      solution: md`
        def parse(text):
            result = {}
            for line in text.split("\n"):
                line = line.split("#", 1)[0].strip()
                if not line:
                    continue
                if "==" in line:
                    name, version = line.split("==", 1)
                    result[name.strip().lower()] = version.strip()
                else:
                    result[line.lower()] = None
            return result

        def diff_requirements(old_text, new_text):
            old, new = parse(old_text), parse(new_text)
            added = sorted(n for n in new if n not in old)
            removed = sorted(n for n in old if n not in new)
            changed = sorted(
                (n, old[n], new[n])
                for n in old
                if n in new and old[n] != new[n]
            )
            return {"added": added, "removed": removed, "changed": changed}
      `,
      tests: [
        { name: 'added, removed, changed', code: md`
          old = "requests==2.31.0\nrich==13.7.1\n"
          new = "requests==2.32.3\npytest==8.3.2\n"
          r = diff_requirements(old, new)
          assert r == {"added": ["pytest"], "removed": ["rich"],
                       "changed": [("requests", "2.31.0", "2.32.3")]}, r
        ` },
        { name: 'comments and spacing do not count as changes', code: md`
          old = "flask==3.0.0"
          new = "# web\nflask == 3.0.0   # framework\n"
          r = diff_requirements(old, new)
          assert r == {"added": [], "removed": [], "changed": []}, r
        ` },
        { name: 'case-insensitive names', code: md`
          r = diff_requirements("Django==5.0", "django==5.1")
          assert r["changed"] == [("django", "5.0", "5.1")], r
          assert r["added"] == [] and r["removed"] == [], r
        ` },
        { name: 'pinning an unpinned package is a change', code: md`
          r = diff_requirements("numpy", "numpy==2.1.0")
          assert r["changed"] == [("numpy", None, "2.1.0")], r
        ` },
        { name: 'sorted output', code: md`
          r = diff_requirements("", "zeta==1\nalpha==1\nmid==1")
          assert r["added"] == ["alpha", "mid", "zeta"], r
        ` },
      ],
      hints: [
        'Comparing raw lines fails on comments, spacing and case. Parse both files into dicts first.',
        'Write a helper parse(text) -> {lowercased name: version}. Then use "in" checks between the two dicts.',
        'added = names only in new, removed = names only in old, changed = names in both with different values; wrap each in sorted().',
      ] },
  },
};

export default lesson;
