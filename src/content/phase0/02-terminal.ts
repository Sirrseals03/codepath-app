import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p0-terminal',
  title: 'The terminal and file paths',
  minutes: 13,
  summary: 'Navigate the file system from the command line, understand paths, and run Python files.',
  blocks: [
    { kind: 'text', md: md`
      ## Why the terminal
      Every professional developer lives partly in a terminal: running programs, Git, package
      installs, servers, deploy scripts. It is faster than clicking once you know a dozen commands,
      and many tools have no GUI at all.

      The terminal is a program that runs a **shell**. You type a command, it runs it, prints the
      result, and waits. Crucially, the shell is always "standing" in one folder: the
      **current working directory**.
    ` },
    { kind: 'text', md: md`
      ## Paths
      Files live in a tree of folders (directories). A **path** names a spot in that tree.

      - **Absolute** path: starts at the root. \`/home/ana/code/app.py\` (macOS/Linux) or
        \`C:\Users\Ana\code\app.py\` (Windows). Means the same thing from anywhere.
      - **Relative** path: starts from where you are now. \`code/app.py\` only works if the
        current directory contains \`code\`.

      Special names: \`.\` is the current folder, \`..\` is the parent folder, \`~\` is your home folder.
    ` },
    { kind: 'mcq', q: 'You are in `/home/ana/code/blog`. Which absolute path does `../notes/todo.txt` point to?',
      options: [
        '/home/ana/code/blog/notes/todo.txt',
        '/home/ana/code/notes/todo.txt',
        '/home/ana/notes/todo.txt',
        '/notes/todo.txt',
      ],
      answer: 1,
      explain: '`..` climbs one level, from `/home/ana/code/blog` to `/home/ana/code`, then `notes/todo.txt` goes down from there. A common slip is treating `..` as "go to home" or climbing two levels.' },
    { kind: 'text', md: md`
      ## The core commands (macOS/Linux, and Git Bash on Windows)
      | Command | Does |
      | --- | --- |
      | \`pwd\` | print working directory (where am I?) |
      | \`ls\` | list files here (\`ls -a\` shows hidden ones) |
      | \`cd path\` | change directory |
      | \`mkdir name\` | make a directory |
      | \`touch file\` | create an empty file |
      | \`rm file\` | delete a file (no trash can!) |
      | \`rm -r dir\` | delete a folder and everything in it |
    ` },
    { kind: 'code', lang: 'bash', code: md`
      $ pwd
      /home/ana
      $ mkdir projects
      $ cd projects
      $ touch hello.py
      $ ls
      hello.py
      $ cd ..
      $ pwd
      /home/ana
    ` },
    { kind: 'fill', q: 'You are lost. Type the command that prints the folder you are in:',
      accept: ['pwd'],
      placeholder: 'command',
      explain: '`pwd` = print working directory. On Windows PowerShell, `pwd` also works (it is an alias for `Get-Location`).' },
    { kind: 'fill', q: 'Type the command that moves you up to the parent folder:',
      accept: ['cd ..', 'cd ../'],
      placeholder: 'command',
      explain: '`..` always means "the parent of the current folder", so `cd ..` climbs one level. `cd` alone (no argument) goes home on macOS/Linux, which is different.' },
    { kind: 'text', md: md`
      ## Running Python
      To run a file, pass its path to the interpreter: \`python3 hello.py\`. The path is resolved
      relative to your current directory, so the most common beginner error -
      \`can't open file 'hello.py': No such file or directory\` - almost always means
      **you are in the wrong folder**. Check with \`pwd\` and \`ls\`.

      On Windows, the command is usually \`python\` or \`py\` instead of \`python3\`.
    ` },
    { kind: 'fill', q: 'You are in the folder containing `app.py`. Type the command to run it (macOS/Linux):',
      accept: ['python3 app.py', 'python app.py', 'python3 ./app.py', 'python ./app.py'],
      placeholder: 'command',
      explain: 'The interpreter takes the script path as an argument. `app.py` alone would try to run the file as a program, which usually fails.' },
    { kind: 'text', md: md`
      ## Windows notes
      Windows Terminal with **PowerShell** understands \`cd\`, \`ls\`, \`pwd\`, \`mkdir\` and \`rm\`
      (as aliases), but paths use backslashes (\`C:\Users\Ana\`), and \`touch\` does not exist
      (use \`New-Item file.py\` or \`ni file.py\`). Many developers install **Git Bash** or **WSL**
      to get the same commands as macOS/Linux - most tutorials and servers use those.

      > \`rm\` does not ask "are you sure?" and does not use the recycle bin. Double-check paths before deleting, especially with \`-r\`.
    ` },
    { kind: 'mcq', q: 'You type `python3 main.py` and get "No such file or directory", but you can see main.py in VS Code. Most likely cause?',
      options: [
        'Python is not installed',
        'The terminal\'s current directory is not the folder that contains main.py',
        'main.py has a syntax error',
        'You need to use an absolute path for every command',
      ],
      answer: 1,
      explain: 'The relative path `main.py` is looked up in the current working directory. A syntax error would give a traceback, not "No such file". Run `pwd`/`ls`, then `cd` into the right folder.' },
    { kind: 'exercise', id: 'p0-terminal-ex', lang: 'python',
      prompt: md`
        Write \`resolve(cwd, path)\` that returns the **absolute** path the shell would use when
        you type \`path\` while standing in the absolute directory \`cwd\` (macOS/Linux style).

        - If \`path\` starts with \`/\`, it is already absolute - start from the root instead of \`cwd\`.
        - \`.\` means stay; \`..\` means go up one level (going up from \`/\` stays at \`/\`).
        - Ignore empty pieces from doubled or trailing slashes.
        - Return \`"/"\` for the root, otherwise no trailing slash.

        Use string operations only (no \`os.path\`).
      `,
      starter: md`
        def resolve(cwd, path):
            return cwd + "/" + path
      `,
      solution: md`
        def resolve(cwd, path):
            if path.startswith("/"):
                parts = []
            else:
                parts = [p for p in cwd.split("/") if p]
            for piece in path.split("/"):
                if piece == "" or piece == ".":
                    continue
                if piece == "..":
                    if parts:
                        parts.pop()
                else:
                    parts.append(piece)
            return "/" + "/".join(parts)
      `,
      tests: [
        { name: 'simple relative path', code: 'assert resolve("/home/ana", "code/app.py") == "/home/ana/code/app.py"' },
        { name: 'parent folder', code: 'r = resolve("/home/ana/code/blog", "../notes")\nassert r == "/home/ana/code/notes", r' },
        { name: 'dot and double slash', code: 'r = resolve("/home/ana", "./code//x/")\nassert r == "/home/ana/code/x", r' },
        { name: 'absolute path ignores cwd', code: 'assert resolve("/home/ana", "/etc/hosts") == "/etc/hosts"' },
        { name: 'cannot go above root', code: 'r = resolve("/home", "../../..")\nassert r == "/", r' },
        { name: 'just ..', code: 'r = resolve("/a/b/c", "..")\nassert r == "/a/b", r' },
      ],
      hints: [
        'Think of the path as a stack of folder names: going into a folder pushes, `..` pops.',
        'Start with the pieces of cwd (or an empty list if path is absolute), then walk the pieces of path.',
        'Split on "/", skip "" and ".", pop on ".." only if the list is non-empty, then join with "/" and prefix "/".',
      ] },
  ],
  cards: [
    { front: 'Absolute vs relative path?', back: 'Absolute starts at the root (`/` or `C:\\`) and works from anywhere; relative starts from the current working directory.' },
    { front: 'What do `.`, `..` and `~` mean in a path?', back: 'Current folder, parent folder, home folder.' },
    { front: 'Command to see where you are / what is here?', back: '`pwd` and `ls` (`ls -a` for hidden files).' },
    { front: 'Why does `python3 app.py` say "No such file"?', back: 'Almost always: the terminal is in a different folder. The path is relative to the current directory.' },
    { front: 'Create a folder / an empty file (macOS/Linux)?', back: '`mkdir name` / `touch file`. PowerShell: `mkdir name` / `New-Item file`.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Current directory: `/srv/app/src`. Where does `./../../logs/./today.log` point?',
        options: [
          '/srv/app/logs/today.log',
          '/srv/logs/today.log',
          '/logs/today.log',
          '/srv/app/src/logs/today.log',
        ],
        answer: 1,
        explain: '`.` stays put, the first `..` goes to `/srv/app`, the second to `/srv`, then down into `logs`. The extra `./` before `today.log` changes nothing.' },
      { kind: 'mcq', q: 'You run these in order starting in `/home/ana`. What does the final `pwd` print?',
        lang: 'bash',
        code: md`
          mkdir -p work/demo
          cd work/demo
          cd ../..
          cd work
          pwd
        `,
        options: ['/home/ana/work/demo', '/home/ana/work', '/home/ana', '/work'],
        answer: 1,
        explain: 'Into work/demo, up two levels back to /home/ana, then into work. `mkdir -p` creates nested folders (and does not fail if they exist) - it does not change your directory.' },
      { kind: 'fill', q: 'Type the command that deletes the folder `build` and everything inside it (macOS/Linux):',
        accept: ['rm -r build', 'rm -rf build', 'rm -r build/', 'rm -rf build/', 'rm -fr build'],
        placeholder: 'command',
        explain: '`rm` alone refuses to delete directories; `-r` (recursive) removes the folder and its contents. `-f` also skips prompts. There is no undo.' },
      { kind: 'fill', q: 'Type the command that lists all files in the current folder, including hidden ones like `.gitignore`:',
        accept: ['ls -a', 'ls -la', 'ls -al', 'ls -A'],
        placeholder: 'command',
        explain: 'Files whose names start with `.` are hidden by default. `-a` shows them; `-l` adds details.' },
      { kind: 'mcq', q: 'Which statement about `cd ~/projects` is true?',
        options: [
          'It only works if you are currently in your home folder',
          'It works from any directory, because `~` expands to your home folder',
          'It creates the folder if it does not exist',
          'It is a relative path from the current directory',
        ],
        answer: 1,
        explain: 'The shell replaces `~` with your home path (e.g. `/home/ana`) before running `cd`, so the result is effectively absolute. `cd` never creates folders - that is `mkdir`.' },
      { kind: 'mcq', q: 'In Windows PowerShell, which of these does NOT work out of the box?',
        options: ['cd ..', 'ls', 'touch notes.txt', 'mkdir notes'],
        answer: 2,
        explain: 'PowerShell aliases `cd`, `ls`, `mkdir` and `pwd`, but has no `touch`. Use `New-Item notes.txt` (or Git Bash / WSL for Unix commands).' },
      { kind: 'mcq', q: 'In `/home/ana`, `python3 src/app.py` works. You `cd src` and run the same command. What happens?',
        options: [
          'It still works - Python searches subfolders',
          'Error: it now looks for /home/ana/src/src/app.py',
          'It runs the file from the parent folder automatically',
          'It works because app.py is in the same repository',
        ],
        answer: 1,
        explain: 'Relative paths are resolved from the current directory. From `/home/ana/src`, `src/app.py` means `/home/ana/src/src/app.py`. Use `python3 app.py` there instead.' },
    ],
    exercise: { kind: 'exercise', id: 'p0-terminal-test', lang: 'python',
      prompt: md`
        Write \`relative_path(from_dir, to_path)\` that returns the shortest relative path that gets
        you from the absolute directory \`from_dir\` to the absolute path \`to_path\`.

        - Both inputs are clean absolute paths (no \`.\`, \`..\` or trailing slash; root is \`"/"\`).
        - Use \`..\` for each level you must climb, then the remaining names.
        - If they are the same place, return \`"."\`.

        Example: from \`/home/ana/code\` to \`/home/ana/notes/a.txt\` is \`../notes/a.txt\`.
      `,
      starter: md`
        def relative_path(from_dir, to_path):
            return to_path.replace(from_dir, "")
      `,
      solution: md`
        def relative_path(from_dir, to_path):
            a = [p for p in from_dir.split("/") if p]
            b = [p for p in to_path.split("/") if p]
            common = 0
            while common < len(a) and common < len(b) and a[common] == b[common]:
                common += 1
            parts = [".."] * (len(a) - common) + b[common:]
            return "/".join(parts) if parts else "."
      `,
      tests: [
        { name: 'sibling folder', code: 'r = relative_path("/home/ana/code", "/home/ana/notes/a.txt")\nassert r == "../notes/a.txt", r' },
        { name: 'child path', code: 'r = relative_path("/home/ana", "/home/ana/code/x.py")\nassert r == "code/x.py", r' },
        { name: 'same place', code: 'r = relative_path("/srv/app", "/srv/app")\nassert r == ".", r' },
        { name: 'climb only', code: 'r = relative_path("/a/b/c", "/a")\nassert r == "../..", r' },
        { name: 'from root', code: 'r = relative_path("/", "/etc/hosts")\nassert r == "etc/hosts", r' },
        { name: 'shared prefix is not a shared folder', code: 'r = relative_path("/home/ann", "/home/anna/f.txt")\nassert r == "../anna/f.txt", r' },
      ],
      hints: [
        'Compare the two paths as lists of folder names, not as strings - "ann" and "anna" share letters but not a folder.',
        'Count how many leading names are equal. Everything after that in from_dir needs a "..".',
        'Result = [".."] * (remaining from_dir names) + remaining to_path names; join with "/", or "." if empty.',
      ] },
  },
};

export default lesson;
