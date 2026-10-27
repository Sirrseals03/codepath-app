import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p0-branches-github',
  title: 'Branches, merges and GitHub',
  minutes: 15,
  summary: 'Work on features in isolation, merge them, resolve conflicts, and use the pull request workflow teams run on.',
  blocks: [
    { kind: 'text', md: md`
      ## A branch is just a movable pointer
      A branch is a **name that points at one commit**. When you commit on a branch, Git creates the
      new commit and moves that branch's pointer forward to it. That's all - creating a branch is
      instant and costs almost nothing.

      \`HEAD\` is a pointer to the branch you are on right now. \`main\` is the conventional name of the
      default branch.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      git switch -c feature/login   # create + switch
      # (older form: git checkout -b feature/login)
      # ...edit, add, commit...
      git switch main               # back to main
      git branch                    # list branches
    ` },
    { kind: 'mcq', q: 'You are on `main` at commit C3 and run `git switch -c feature/search`, then make two commits. Where does `main` point now?',
      options: [
        'At the newest feature commit',
        'Still at C3',
        'Nowhere - main was renamed to feature/search',
        'At a merge commit',
      ],
      answer: 1,
      explain: 'Only the branch you are on (the one HEAD points to) moves when you commit. `main` stays at C3 until something merges into it. That isolation is the whole point of branches.' },
    { kind: 'fill', q: 'Type the command that creates a branch named `fix/typo` and switches to it:',
      accept: ['git switch -c fix/typo', 'git checkout -b fix/typo'],
      placeholder: 'git ...',
      explain: '`git switch -c` is the modern command; `git checkout -b` does the same and you will see it everywhere in older docs.' },
    { kind: 'text', md: md`
      ## Merging
      To bring a branch's work into \`main\`, switch to main and merge:
      \`git switch main\` then \`git merge feature/search\`.

      - If main has not moved since you branched, Git just slides main forward: a **fast-forward**.
      - If both sides have new commits, Git creates a **merge commit** with two parents.
      - If both sides changed **the same lines**, Git cannot choose for you: a **merge conflict**.
    ` },
    { kind: 'code', lang: 'text', code: md`
      def greet(name):
      <<<<<<< HEAD
          return "Hello, " + name
      =======
          return f"Hi {name}!"
      >>>>>>> feature/friendly
    ` },
    { kind: 'text', md: md`
      ## Reading conflict markers
      Between \`<<<<<<< HEAD\` and \`=======\` is **your current branch's** version ("ours").
      Between \`=======\` and \`>>>>>>> branch\` is the **incoming** version ("theirs").

      To resolve: edit the file into what it *should* be (one side, the other, or a combination),
      **delete all three marker lines**, then \`git add\` the file and \`git commit\`.
    ` },
    { kind: 'mcq', q: 'You are on `main` and ran `git merge feature/friendly`. In the conflict above, which line came from `main`?',
      options: [
        'return f"Hi {name}!"',
        'return "Hello, " + name',
        'Both came from feature/friendly',
        'Neither - Git wrote both lines',
      ],
      answer: 1,
      explain: 'HEAD is the branch you are on (main), so the top section is main\'s version. The bottom section, labeled with the branch name, is incoming. Mixing these up is how people accidentally throw away a teammate\'s fix.' },
    { kind: 'text', md: md`
      ## Remotes and GitHub
      A **remote** is another copy of the repo, usually on GitHub, named \`origin\` by default.
      - \`git clone URL\` - copy a remote repo to your machine (sets up \`origin\`).
      - \`git push -u origin feature/search\` - upload your branch (the \`-u\` remembers the link).
      - \`git pull\` - download new commits and merge them into your current branch.
    ` },
    { kind: 'text', md: md`
      ## The pull request workflow
      Teams rarely push straight to \`main\`. The standard flow:

      1. \`git switch main && git pull\` - start from the latest code.
      2. \`git switch -c feature/short-description\` - one branch per task.
      3. Commit small steps; \`git push -u origin\` your branch.
      4. Open a **pull request (PR)** on GitHub: title, *what and why*, how you tested, screenshots if UI.
      5. Automated checks (tests, linters) run; teammates **review**.
      6. Address feedback with new commits; once approved, merge and delete the branch.

      Branch names: lowercase, hyphens, a type prefix - \`feature/csv-export\`, \`fix/login-crash\`,
      \`docs/setup-guide\`. Many teams add a ticket ID: \`fix/PAY-142-rounding\`.
    ` },
    { kind: 'mcq', q: 'A reviewer comments on your PR: "This loop re-reads the file on every iteration - could we read it once?" What is the professional response?',
      options: [
        'Merge anyway, since the tests pass',
        'Push a commit that fixes it (or explain why not), reply to the comment, and re-request review',
        'Close the PR and open a new one',
        'Force-push to main so the reviewer is no longer needed',
      ],
      answer: 1,
      explain: 'Reviews are a conversation about the code, not about you. Fix it or explain your reasoning, reply so the reviewer knows, and ask for another look. Bypassing review breaks the team\'s safety net.' },
    { kind: 'text', md: md`
      ## Review etiquette
      - As an author: keep PRs small (under ~400 lines changed), describe *why*, review your own diff first.
      - As a reviewer: comment on the code, not the person; ask questions ("What happens if the list is empty?");
        mark nitpicks as \`nit:\`; approve when it's good enough, not perfect.
    ` },
    { kind: 'exercise', id: 'p0-branches-github-ex', lang: 'python',
      prompt: md`
        Your team's convention for branch names is \`type/description\`. Write \`is_valid_branch(name)\`
        that returns \`True\` only if:

        - there is exactly one \`/\`, and \`type\` is one of \`feature\`, \`fix\`, \`docs\`, \`chore\`;
        - \`description\` is non-empty and uses only lowercase letters \`a-z\`, digits and hyphens;
        - \`description\` does not start or end with \`-\` and has no \`--\`;
        - the whole name is at most 40 characters.
      `,
      starter: md`
        def is_valid_branch(name):
            return "/" in name
      `,
      solution: md`
        ALLOWED_TYPES = {"feature", "fix", "docs", "chore"}
        OK_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789-"

        def is_valid_branch(name):
            if len(name) > 40 or name.count("/") != 1:
                return False
            kind, desc = name.split("/")
            if kind not in ALLOWED_TYPES or not desc:
                return False
            if any(c not in OK_CHARS for c in desc):
                return False
            if desc.startswith("-") or desc.endswith("-"):
                return False
            return "--" not in desc
      `,
      tests: [
        { name: 'valid names', code: md`
          for n in ["feature/csv-export", "fix/login-crash", "docs/v2", "chore/bump-deps-2"]:
              assert is_valid_branch(n), n
        ` },
        { name: 'wrong or missing type', code: md`
          for n in ["feat/csv", "csv-export", "Feature/csv", "/csv"]:
              assert not is_valid_branch(n), n
        ` },
        { name: 'bad characters', code: md`
          for n in ["fix/Login", "fix/login crash", "fix/login_crash", "fix/"]:
              assert not is_valid_branch(n), n
        ` },
        { name: 'hyphen rules', code: md`
          for n in ["fix/-a", "fix/a-", "fix/a--b"]:
              assert not is_valid_branch(n), n
        ` },
        { name: 'too many slashes', code: 'assert not is_valid_branch("feature/ui/button")' },
        { name: 'length limit', code: md`
          assert is_valid_branch("fix/" + "a" * 36)
          assert not is_valid_branch("fix/" + "a" * 37)
        ` },
      ],
      hints: [
        'Reject the cheap cases first: length and the number of "/" characters.',
        'After splitting into kind and desc, check kind against a set and every character of desc against an allowed string.',
        'Hyphen rules: desc.startswith("-"), desc.endswith("-"), and "--" in desc.',
      ] },
  ],
  cards: [
    { front: 'What is a Git branch?', back: 'A movable name pointing at one commit. Committing moves the current branch forward.' },
    { front: 'In a conflict, what is between `<<<<<<< HEAD` and `=======`?', back: 'Your current branch\'s version ("ours"). Below `=======` is the incoming branch ("theirs").' },
    { front: 'How do you finish resolving a conflict?', back: 'Edit to the correct result, delete all marker lines, `git add` the file, then `git commit`.' },
    { front: '`git pull` does what?', back: 'Fetches new commits from the remote and merges them into your current branch.' },
    { front: 'Steps of the PR workflow?', back: 'Pull main, branch, commit small steps, push, open PR (what/why/how tested), CI + review, address feedback, merge, delete branch.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'main is at C2. You branch `feature/a` and commit C3. Nobody else commits to main. What does `git switch main && git merge feature/a` do?',
        options: [
          'Creates a merge commit with parents C2 and C3',
          'Fast-forwards main to C3 - no new commit needed',
          'Causes a merge conflict',
          'Copies C3 as a new commit C4 on main',
        ],
        answer: 1,
        explain: 'main has not moved since you branched, so its history is a prefix of feature/a. Git just moves the main pointer to C3. Merge commits only appear when both sides diverged.' },
      { kind: 'mcq', q: 'You resolve a conflict in `app.py` by keeping both versions but forget to delete the `=======` line. What happens?',
        options: [
          'Git removes it automatically on commit',
          'Git lets you commit it, and Python then fails with a SyntaxError',
          'Git refuses to stage the file',
          'Nothing - Python ignores marker lines',
        ],
        answer: 1,
        explain: 'Once you `git add` the file, Git considers it resolved - it does not inspect your content. The leftover marker is invalid Python. Always search for `<<<<<<<`, `=======`, `>>>>>>>` and run tests before committing.' },
      { kind: 'mcq', q: 'You run `git push` on a brand-new local branch and get "has no upstream branch". What fixes it?',
        options: [
          'git pull',
          'git push -u origin <branch-name>',
          'git clone again',
          'git merge origin',
        ],
        answer: 1,
        explain: 'A new branch does not exist on the remote yet. `-u` (set upstream) creates it on origin and links them, so later `git push` / `git pull` work without arguments.' },
      { kind: 'fill', q: 'Type the command that copies the repo at `https://github.com/ana/notes.git` to your machine:',
        accept: ['git clone https://github.com/ana/notes.git'],
        placeholder: 'git ...',
        explain: '`git clone URL` downloads the full history and sets up `origin` pointing at that URL.' },
      { kind: 'mcq', q: 'Your PR shows conflicts with main because a teammate merged changes to the same file. Best approach?',
        options: [
          'Delete your branch and start over',
          'Update your branch with the latest main (merge or rebase), resolve conflicts locally, run tests, push',
          'Ask the teammate to revert their change',
          'Merge your PR anyway using admin rights',
        ],
        answer: 1,
        explain: 'Bring main into your branch (`git pull origin main` or rebase), resolve on your machine where you can run tests, then push. Conflicts are normal on active teams, not a mistake.' },
      { kind: 'mcq', q: 'Which review comment is most effective?',
        options: [
          'This is wrong.',
          'Why would you ever do it this way?',
          'If `items` is empty, `items[0]` will raise IndexError here. Could we return early when it\'s empty?',
          'nit: I would have written the whole module differently.',
        ],
        answer: 2,
        explain: 'It is specific (where, what fails, why), suggests a fix, and is about the code. "This is wrong" gives no information; the second is personal; the last is unscoped and blocks progress.' },
      { kind: 'mcq', q: 'Which statement about branches is FALSE?',
        options: [
          'Creating a branch copies all project files into a new folder',
          'Deleting a merged branch does not delete its commits',
          'HEAD normally points to the current branch',
          'Two branches can point at the same commit',
        ],
        answer: 0,
        explain: 'A branch is just a small pointer (a file containing a commit hash). No files are copied - which is why branching is instant even in huge repos. The commits stay reachable from main after merging.' },
    ],
    exercise: { kind: 'exercise', id: 'p0-branches-github-test', lang: 'python',
      prompt: md`
        Write \`resolve_conflicts(text, keep)\` that resolves every conflict block in \`text\`
        (a file's contents with Git conflict markers) and returns the resolved text.

        - A block is: a line starting with \`<<<<<<<\`, "ours" lines, a line that is exactly
          \`=======\`, "theirs" lines, then a line starting with \`>>>>>>>\`.
        - \`keep\` is \`"ours"\`, \`"theirs"\` or \`"both"\` (ours followed by theirs).
        - Lines outside conflicts are kept unchanged. Marker lines are removed.
        - Lines are separated by \`"\n"\`; keep that format in the result.
      `,
      starter: md`
        def resolve_conflicts(text, keep):
            out = []
            for line in text.split("\n"):
                if not line.startswith(("<<<<<<<", "=======", ">>>>>>>")):
                    out.append(line)
            return "\n".join(out)
      `,
      solution: md`
        def resolve_conflicts(text, keep):
            out = []
            state = "normal"
            ours, theirs = [], []
            for line in text.split("\n"):
                if state == "normal" and line.startswith("<<<<<<<"):
                    state, ours, theirs = "ours", [], []
                elif state == "ours" and line == "=======":
                    state = "theirs"
                elif state == "theirs" and line.startswith(">>>>>>>"):
                    if keep in ("ours", "both"):
                        out.extend(ours)
                    if keep in ("theirs", "both"):
                        out.extend(theirs)
                    state = "normal"
                elif state == "ours":
                    ours.append(line)
                elif state == "theirs":
                    theirs.append(line)
                else:
                    out.append(line)
            return "\n".join(out)
      `,
      tests: [
        { name: 'keep ours', code: md`
          t = "a\n<<<<<<< HEAD\nx = 1\n=======\nx = 2\n>>>>>>> dev\nb"
          r = resolve_conflicts(t, "ours")
          assert r == "a\nx = 1\nb", repr(r)
        ` },
        { name: 'keep theirs', code: md`
          t = "a\n<<<<<<< HEAD\nx = 1\n=======\nx = 2\n>>>>>>> dev\nb"
          r = resolve_conflicts(t, "theirs")
          assert r == "a\nx = 2\nb", repr(r)
        ` },
        { name: 'keep both, multi-line sides', code: md`
          t = "<<<<<<< HEAD\n1\n2\n=======\n3\n>>>>>>> f\nend"
          r = resolve_conflicts(t, "both")
          assert r == "1\n2\n3\nend", repr(r)
        ` },
        { name: 'two conflict blocks', code: md`
          t = ("<<<<<<< HEAD\na\n=======\nb\n>>>>>>> x\nmid\n"
               "<<<<<<< HEAD\nc\n=======\nd\n>>>>>>> x")
          r = resolve_conflicts(t, "theirs")
          assert r == "b\nmid\nd", repr(r)
        ` },
        { name: 'empty side', code: md`
          t = "<<<<<<< HEAD\n=======\nnew\n>>>>>>> f"
          assert resolve_conflicts(t, "ours") == "", "ours side was empty"
          assert resolve_conflicts(t, "both") == "new"
        ` },
        { name: 'no conflicts: unchanged', code: 'assert resolve_conflicts("x\\ny", "ours") == "x\\ny"' },
      ],
      hints: [
        'Simply deleting marker lines keeps both sides every time. You need to know which section each line belongs to.',
        'Track a state: "normal", "ours" or "theirs". Marker lines change the state; other lines go to a list depending on the state.',
        'Collect ours/theirs lines in separate lists and, on the closing >>>>>>> line, append the ones `keep` asks for to the output.',
      ] },
  },
};

export default lesson;
