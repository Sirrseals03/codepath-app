import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p0-git-basics',
  title: 'Git basics: snapshots and commits',
  minutes: 14,
  summary: 'Track your work with Git: the working tree, staging area and commits, plus messages your team will thank you for.',
  blocks: [
    { kind: 'text', md: md`
      ## What Git is
      Git is a **version control system**: it records snapshots of your project over time so you can
      see what changed, when, why, and go back if needed. Every software team uses it (almost always Git).

      A **commit** is a snapshot of *all* tracked files at one moment, plus a message, an author,
      a timestamp and a link to the previous commit. The chain of commits is your project's history.
    ` },
    { kind: 'text', md: md`
      ## Three places your changes live
      1. **Working tree** - the files on disk that you edit.
      2. **Staging area** (the "index") - the changes you have *chosen* to go into the next commit.
      3. **Repository** - the committed snapshots, stored in the hidden \`.git\` folder.

      You move changes forward: edit -> \`git add\` (stage) -> \`git commit\` (snapshot).
      Staging lets you commit related changes together, even if you edited several things.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      git init                 # make this folder a repo
      git status               # what changed? what's staged?
      git add app.py           # stage one file
      git add .                # stage everything here
      git commit -m "Add greeting command"
      git log --oneline        # short history
      git diff                 # unstaged changes
      git diff --staged        # staged changes
    ` },
    { kind: 'mcq', q: 'You edit `app.py` and `notes.txt`, run `git add app.py`, then `git commit -m "Fix total"`. What is in the commit?',
      options: [
        'Both files\' changes',
        'Only the app.py changes; notes.txt stays modified in the working tree',
        'Nothing - you must add every changed file first',
        'Only notes.txt, because it was not staged',
      ],
      answer: 1,
      explain: 'A commit takes exactly what is staged. `notes.txt` was never added, so its edit stays in your working tree, ready for a later commit. Git does not auto-include everything you changed.' },
    { kind: 'fill', q: 'Type the command that shows which files are modified, staged or untracked:',
      accept: ['git status'],
      placeholder: 'git ...',
      explain: '`git status` is the command you will run most. Run it before and after every add/commit until it is a reflex.' },
    { kind: 'text', md: md`
      ## Reading git status --short
      Many tools show the compact form. Each line is two status letters, a space, then the path:
      the **left** letter is the staging area, the **right** letter is the working tree.
    ` },
    { kind: 'code', lang: 'text', code: md`
      M  app.py       staged modification
       M utils.py     modified, not staged
      MM cli.py       staged, then edited again
      A  new.py       new file, staged
      ?? scratch.txt  untracked (Git is not tracking it)
    ` },
    { kind: 'mcq', q: 'After `git add cli.py`, you edit `cli.py` again and run `git commit`. Which version is committed?',
      options: [
        'The latest version on disk',
        'The version from when you ran git add',
        'Neither - Git refuses because the file changed',
        'Both versions, as two commits',
      ],
      answer: 1,
      explain: '`git add` stages the file *as it was at that moment*. Later edits show as the right-hand `M` in `MM` and need another `git add` before they are included.' },
    { kind: 'text', md: md`
      ## Commit messages that help
      Your future self and your reviewers read history to answer *why* code is the way it is.
      Conventions used across the industry:

      - **Subject line**: imperative mood, as if giving an order - "Add login form", not "Added" or "Adds".
        It completes the sentence *"If applied, this commit will ..."*.
      - Capitalize it, keep it around **50 characters**, no trailing period.
      - If more is needed: blank line, then a body explaining **why** (the diff already shows *what*).
      - One logical change per commit. "Fix typo and refactor parser and add tests" is three commits.
    ` },
    { kind: 'mcq', q: 'Which is the best commit message subject?',
      options: [
        'fixed stuff',
        'Updated the code in utils.py file.',
        'Fix crash when the input list is empty',
        'Changes',
      ],
      answer: 2,
      explain: 'It is imperative, specific about the behavior, and short. "Updated the code in utils.py" only restates what the diff already shows, uses past tense and ends in a period.' },
    { kind: 'text', md: md`
      ## .gitignore
      Some files should never be committed: secrets (\`.env\`), generated output, caches, virtual
      environments, editor settings. List patterns in a \`.gitignore\` file at the repo root:
    ` },
    { kind: 'code', lang: 'text', code: md`
      # .gitignore
      __pycache__/
      *.pyc
      .venv/
      .env
      .DS_Store
    ` },
    { kind: 'fill', q: 'Type the command that shows history with one short line per commit:',
      accept: ['git log --oneline'],
      placeholder: 'git ...',
      explain: '`git log --oneline` shows the abbreviated hash and subject of each commit - another reason short, clear subjects matter.' },
    { kind: 'exercise', id: 'p0-git-basics-ex', lang: 'python',
      prompt: md`
        Write \`parse_status(lines)\` that takes lines of \`git status --short\` output and returns a
        dict with three lists of paths: \`"staged"\`, \`"unstaged"\` and \`"untracked"\`.

        - Each line is two status characters, a space, then the path (e.g. \`"M  app.py"\`).
        - \`??\` means untracked.
        - Otherwise: if the **first** char is not a space, the path is staged; if the **second**
          char is not a space, it is unstaged. (\`MM\` goes in both.)
        - Keep paths in input order. Skip blank lines.
      `,
      starter: md`
        def parse_status(lines):
            result = {"staged": [], "unstaged": [], "untracked": []}
            for line in lines:
                path = line.split()[1]
                result["staged"].append(path)
            return result
      `,
      solution: md`
        def parse_status(lines):
            result = {"staged": [], "unstaged": [], "untracked": []}
            for line in lines:
                if not line.strip():
                    continue
                code, path = line[:2], line[3:]
                if code == "??":
                    result["untracked"].append(path)
                    continue
                if code[0] != " ":
                    result["staged"].append(path)
                if code[1] != " ":
                    result["unstaged"].append(path)
            return result
      `,
      tests: [
        { name: 'one of each', code: md`
          r = parse_status(["M  app.py", " M utils.py", "?? notes.txt"])
          assert r == {"staged": ["app.py"], "unstaged": ["utils.py"],
                       "untracked": ["notes.txt"]}, r
        ` },
        { name: 'MM goes in both lists', code: md`
          r = parse_status(["MM cli.py"])
          assert r["staged"] == ["cli.py"] and r["unstaged"] == ["cli.py"], r
        ` },
        { name: 'added and deleted files', code: md`
          r = parse_status(["A  new.py", " D old.py", "D  gone.py"])
          assert r["staged"] == ["new.py", "gone.py"], r
          assert r["unstaged"] == ["old.py"], r
        ` },
        { name: 'paths with spaces, blank lines', code: md`
          r = parse_status(["?? my notes.txt", "", "M  src/a b.py"])
          assert r["untracked"] == ["my notes.txt"], r
          assert r["staged"] == ["src/a b.py"], r
        ` },
        { name: 'empty input', code: 'assert parse_status([]) == {"staged": [], "unstaged": [], "untracked": []}' },
      ],
      hints: [
        'The status code is always exactly the first two characters; the path starts at index 3.',
        'Do not use split() to get the path - paths can contain spaces. Slice with line[3:].',
        'Handle "??" first and continue; then check code[0] and code[1] separately (both can be true).',
      ] },
  ],
  cards: [
    { front: 'What is a commit?', back: 'A snapshot of all tracked files plus message, author, time and a pointer to its parent commit.' },
    { front: 'Working tree vs staging area vs repository?', back: 'Files you edit / changes chosen for the next commit (`git add`) / saved snapshots (`git commit`).' },
    { front: 'Commit subject conventions?', back: 'Imperative ("Add X"), capitalized, ~50 chars, no period. Body (after a blank line) explains why.' },
    { front: '`git diff` vs `git diff --staged`?', back: 'Unstaged changes (working tree vs index) vs staged changes (index vs last commit).' },
    { front: 'What belongs in .gitignore?', back: 'Secrets (.env), caches (__pycache__), virtual envs (.venv), build output, OS/editor junk.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'You ran `git add .` but realize `debug.log` should not be committed. Which command unstages it without deleting your file?',
        options: ['git rm debug.log', 'git restore --staged debug.log', 'git reset --hard', 'git commit --amend'],
        answer: 1,
        explain: '`git restore --staged` moves the change back out of the staging area; the file on disk is untouched. `git rm` deletes the file, and `reset --hard` throws away all uncommitted work.' },
      { kind: 'mcq', q: '`git status --short` shows `AM report.py`. What does it mean?',
        options: [
          'The file is untracked',
          'A new file was staged, then modified again in the working tree',
          'The file was modified and then deleted',
          'The file is ignored',
        ],
        answer: 1,
        explain: 'Left letter A = added in the staging area. Right letter M = the working copy has changed since it was staged. Commit now and you get the staged version only.' },
      { kind: 'mcq', q: 'You committed `.env` with an API key last week, then added `.env` to .gitignore today. Is the key safe?',
        options: [
          'Yes, .gitignore removes it from history',
          'No - .gitignore only affects untracked files; the key is still in past commits and must be rotated',
          'Yes, as long as you never push again',
          'No, but `git status` will warn about it',
        ],
        answer: 1,
        explain: '.gitignore only stops untracked files from being added. Already-committed content stays in history (and on any remote it was pushed to). Treat the key as leaked: revoke it, then remove it from tracking.' },
      { kind: 'mcq', q: 'Which subject + body is best?',
        options: [
          'Changed timeout to 30\n\nChanged the timeout from 10 to 30.',
          'Increase API timeout to 30s\n\nThe payments API often takes 12-20s under load, causing false failures at 10s.',
          'increase timeout.',
          'Increase API timeout to 30s and refactor client and update docs',
        ],
        answer: 1,
        explain: 'Imperative subject, one change, and a body that explains *why* - the reason a reviewer cannot get from the diff. The first one just repeats the diff in past tense; the last bundles three changes.' },
      { kind: 'fill', q: 'Type the command that stages every change in the current folder (and below):',
        accept: ['git add .', 'git add -A', 'git add --all'],
        placeholder: 'git ...',
        explain: '`git add .` stages everything under the current folder. Check `git status` afterwards so you do not commit junk.' },
      { kind: 'fill', q: 'Type the command that shows the staged changes (what the next commit will contain):',
        accept: ['git diff --staged', 'git diff --cached'],
        placeholder: 'git ...',
        explain: 'Plain `git diff` shows only *unstaged* changes - an empty output does not mean nothing will be committed. `--staged` (alias `--cached`) compares the index to the last commit.' },
      { kind: 'mcq', q: 'Why do teams prefer many small commits over one big one?',
        options: [
          'Git stores small commits more efficiently',
          'Each change can be reviewed, understood, reverted or bisected on its own',
          'Commit count is used to measure performance',
          'Big commits are rejected by GitHub',
        ],
        answer: 1,
        explain: 'Small, focused commits make history searchable and let you undo one change without undoing unrelated ones. Storage is not the reason, and commit count is a bad metric.' },
    ],
    exercise: { kind: 'exercise', id: 'p0-git-basics-test', lang: 'python',
      prompt: md`
        Write \`check_commit_message(msg)\` that returns a list of problem codes (in this order,
        each at most once) for a commit message. Return \`[]\` if it is fine.

        1. \`"empty"\` - the subject (first line) is empty or only spaces. If so, return \`["empty"]\` immediately.
        2. \`"too-long"\` - subject longer than 50 characters.
        3. \`"period"\` - subject ends with \`.\`
        4. \`"lowercase"\` - subject's first character is a lowercase letter.
        5. \`"not-imperative"\` - first word (lowercased) ends with \`"ed"\` or \`"ing"\`.
        6. \`"no-blank-line"\` - there is a second line and it is not empty.
      `,
      starter: md`
        def check_commit_message(msg):
            problems = []
            if len(msg) > 50:
                problems.append("too-long")
            return problems
      `,
      solution: md`
        def check_commit_message(msg):
            lines = msg.split("\n")
            subject = lines[0]
            if not subject.strip():
                return ["empty"]
            problems = []
            if len(subject) > 50:
                problems.append("too-long")
            if subject.endswith("."):
                problems.append("period")
            if subject[0].islower():
                problems.append("lowercase")
            first = subject.split()[0].lower()
            if first.endswith("ed") or first.endswith("ing"):
                problems.append("not-imperative")
            if len(lines) > 1 and lines[1] != "":
                problems.append("no-blank-line")
            return problems
      `,
      tests: [
        { name: 'good message', code: 'assert check_commit_message("Add CSV export\\n\\nUsers asked for it.") == []' },
        { name: 'past tense with period', code: 'r = check_commit_message("Fixed the bug.")\nassert r == ["period", "not-imperative"], r' },
        { name: 'lowercase -ing', code: 'r = check_commit_message("adding tests")\nassert r == ["lowercase", "not-imperative"], r' },
        { name: 'long subject only counts first line', code: md`
          long_subject = "Add " + "x" * 47
          r = check_commit_message(long_subject + "\nBody right away")
          assert r == ["too-long", "no-blank-line"], r
          r2 = check_commit_message("Add tests\n\n" + "y" * 200)
          assert r2 == [], r2
        ` },
        { name: 'empty subject', code: 'r = check_commit_message("   \\nsome body")\nassert r == ["empty"], r' },
        { name: 'exactly 50 chars is fine', code: 'r = check_commit_message("A" * 50)\nassert r == [], r' },
      ],
      hints: [
        'Split on "\\n" first. Most checks apply only to lines[0], not the whole message.',
        'Check the empty case first and return early, so later checks can safely index subject[0].',
        'Get the first word with subject.split()[0].lower(); the second-line check is len(lines) > 1 and lines[1] != "".',
      ] },
  },
};

export default lesson;
