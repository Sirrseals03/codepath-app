import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-files-json',
  title: 'Files, paths and JSON',
  minutes: 16,
  summary:
    'Read and write text files safely with `with`, use pathlib, and save and load data as JSON - including missing and corrupt files.',
  blocks: [
    { kind: 'text', md: md`
      Variables vanish when your program ends. To keep data you write it to a **file**.
      \`open()\` asks the operating system for a file handle; writes are **buffered** in memory
      and only guaranteed on disk once the file is **closed**.

      \`with open(...) as f:\` closes the file automatically when the block ends - even if an
      exception is raised inside. That's why you'll almost never see a bare \`open()\` in reviewed code.
    ` },
    { kind: 'code', lang: 'python', code: md`
      with open("/tmp/notes.txt", "w", encoding="utf-8") as f:
          f.write("buy milk\n")
          f.write("call mom\n")
      # file is closed here

      with open("/tmp/notes.txt", encoding="utf-8") as f:
          print(f.read())
    ` },
    { kind: 'text', md: md`
      ## Modes
      - \`"r"\` read (the default). Fails if the file is missing.
      - \`"w"\` write. Creates the file, or **erases it immediately** if it exists.
      - \`"a"\` append. Adds to the end, creating the file if needed.

      Always pass \`encoding="utf-8"\`: the default depends on the OS (Windows often isn't UTF-8),
      so "café" can break on a teammate's machine.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        p = "/tmp/cp_modes.txt"
        with open(p, "w", encoding="utf-8") as f:
            f.write("one\n")
        with open(p, "w", encoding="utf-8") as f:
            f.write("two\n")
        with open(p, "a", encoding="utf-8") as f:
            f.write("three\n")
        with open(p, encoding="utf-8") as f:
            print(f.read().split())
      `,
      options: ["['one', 'two', 'three']", "['two', 'three']", "['three']", "['one', 'three']"],
      answer: 1,
      explain:
        'The second `"w"` open wipes "one" before writing "two". Then `"a"` appends "three". Mode `"w"` on an existing file is the classic accidental data-loss bug.' },
    { kind: 'text', md: md`
      ## Reading line by line
      A file object is iterable: \`for line in f:\` yields one line at a time (memory-friendly for big
      files). Each line **keeps its \`\n\`**, so strip it. Likewise, \`write()\` adds no newline for you.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        with open("/tmp/cp_lines.txt", "w", encoding="utf-8") as f:
            f.write("a\nb\n")

        with open("/tmp/cp_lines.txt", encoding="utf-8") as f:
            lines = list(f)
        print(lines)
        print([line.rstrip("\n") for line in lines])
      `,
      options: [
        "['a', 'b']\n['a', 'b']",
        "['a\\n', 'b\\n']\n['a', 'b']",
        "['a\\n', 'b\\n', '']\n['a', 'b', '']",
      ],
      answer: 1,
      explain:
        'Lines include their trailing newline. The final "\\n" ends line "b"; it does not start an extra empty line. `rstrip("\\n")` (or `strip()` if you also want spaces gone) cleans them up.' },
    { kind: 'mcq', q: 'Why might a script that works on your Mac crash on a teammate\'s Windows PC when reading "café"?',
      options: [
        'Windows cannot store accented letters',
        'Without `encoding="utf-8"`, `open` uses the OS default encoding, which may differ',
        'Mode "r" is Mac-only',
        'Files must be closed manually on Windows',
      ],
      answer: 1,
      explain:
        'Text files are bytes; the encoding decides how bytes become characters. If you omit it, Python picks a platform default, so the same file decodes differently. Being explicit makes behavior identical everywhere.' },
    { kind: 'text', md: md`
      ## pathlib: paths as objects
      \`pathlib.Path\` treats paths as objects instead of strings. Join with \`/\`, inspect parts, and
      do quick reads and writes without an explicit \`open\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from pathlib import Path

      data_dir = Path("/tmp") / "codepath"
      data_dir.mkdir(exist_ok=True)
      notes = data_dir / "notes.txt"
      notes.write_text("hello\n", encoding="utf-8")
      print(notes.exists(), notes.read_text(encoding="utf-8"))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from pathlib import Path

        p = Path("/tmp") / "reports" / "june.csv"
        print(p.name, p.suffix, p.stem)
        print(p.parent)
      `,
      options: [
        'june.csv .csv june\n/tmp/reports',
        'june.csv csv june\n/tmp',
        'june .csv june.csv\n/tmp/reports',
      ],
      answer: 0,
      explain:
        '`name` is the last part, `suffix` includes the dot, `stem` is the name without suffix, and `parent` is the containing folder. No file needs to exist for these - they are just path manipulation.' },
    { kind: 'text', md: md`
      ## JSON: data as text
      JSON is the lingua franca of APIs and config files. Python maps neatly onto it:
      dict -> object, list/tuple -> array, str, int/float, \`True\`/\`False\` -> \`true\`/\`false\`, \`None\` -> \`null\`.

      - \`json.dumps(obj)\` / \`json.loads(text)\`: to and from a **string** ("s" for string).
      - \`json.dump(obj, f)\` / \`json.load(f)\`: to and from a **file**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import json

        data = {"id": 1, "tags": ("a", "b"), "ok": True, 2: None}
        text = json.dumps(data)
        print(text)
        print(json.loads(text) == data)
      `,
      options: [
        '{"id": 1, "tags": ("a", "b"), "ok": True, 2: None}\nTrue',
        '{"id": 1, "tags": ["a", "b"], "ok": true, "2": null}\nFalse',
        '{"id": 1, "tags": ["a", "b"], "ok": true, "2": null}\nTrue',
      ],
      answer: 1,
      explain:
        'JSON has no tuples (they become arrays) and object keys are always strings, so `2` becomes `"2"`. Loading it back gives a list and a string key, so the round trip is not equal. Design your saved data with string keys and lists.' },
    { kind: 'code', lang: 'python', code: md`
      import json
      from pathlib import Path

      path = Path("/tmp/settings.json")
      settings = {"theme": "dark", "font_size": 14}

      with path.open("w", encoding="utf-8") as f:
          json.dump(settings, f, indent=2)   # human-readable

      with path.open(encoding="utf-8") as f:
          loaded = json.load(f)
      print(loaded == settings)   # True
    ` },
    { kind: 'mcq', q: 'You have a file object `f` opened for writing. Which call saves `data` into it as JSON?',
      options: ['`json.dumps(data, f)`', '`json.dump(data, f)`', '`f.write(data)`', '`json.load(data, f)`'],
      answer: 1,
      explain:
        '`dump` writes to a file; `dumps` returns a string (it does not take a file). `f.write(data)` fails because `write` needs a string, not a dict.' },
    { kind: 'text', md: md`
      ## When files go wrong
      Real programs meet missing files (first run!) and corrupt files (crash mid-write, hand edits).
      Opening a missing file raises \`FileNotFoundError\`. Bad JSON raises \`json.JSONDecodeError\`,
      which is a subclass of \`ValueError\`. Decide deliberately what each case should mean.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import json

      def load_settings(path):
          try:
              with open(path, encoding="utf-8") as f:
                  return json.load(f)
          except FileNotFoundError:
              return {}            # first run: start empty
          except json.JSONDecodeError as e:
              raise ValueError(f"{path} is corrupt: {e}") from e
    ` },
    { kind: 'fill', q: 'Which exception does `open("/tmp/does-not-exist.txt")` raise? (just its name)',
      accept: ['FileNotFoundError'],
      explain: '`FileNotFoundError` (a subclass of `OSError`). Catch it specifically when "no file yet" is a normal situation, such as an app\'s first run.' },
    { kind: 'exercise', id: 'py-files-json-ex', lang: 'python',
      prompt: md`
        Build a JSON-backed todo store with three functions:

        - \`load_todos(path)\`: return the list stored in the file; a **missing** file means \`[]\`;
          **corrupt** JSON raises \`ValueError\` whose message contains the path.
        - \`save_todos(path, todos)\`: write the list as JSON with \`indent=2\`, UTF-8.
        - \`add_todo(path, title)\`: strip the title (empty -> \`ValueError\`), append
          \`{"title": title, "done": False}\`, save, and return the new todo dict.

        Use \`with\`, and only paths under \`/tmp/\`.
      `,
      starter: md`
        import json


        def load_todos(path):
            pass


        def save_todos(path, todos):
            pass


        def add_todo(path, title):
            pass
      `,
      solution: md`
        import json


        def load_todos(path):
            try:
                with open(path, encoding="utf-8") as f:
                    return json.load(f)
            except FileNotFoundError:
                return []
            except json.JSONDecodeError as e:
                raise ValueError(f"{path} is not valid JSON: {e}") from e


        def save_todos(path, todos):
            with open(path, "w", encoding="utf-8") as f:
                json.dump(todos, f, indent=2)


        def add_todo(path, title):
            title = title.strip()
            if not title:
                raise ValueError("title must not be empty")
            todos = load_todos(path)
            todo = {"title": title, "done": False}
            todos.append(todo)
            save_todos(path, todos)
            return todo
      `,
      tests: [
        { name: 'missing file loads as []', code: md`
          from pathlib import Path
          Path("/tmp/cp_todo_missing.json").unlink(missing_ok=True)
          assert load_todos("/tmp/cp_todo_missing.json") == []
        ` },
        { name: 'save then load round-trips', code: md`
          items = [{"title": "café run", "done": True}]
          save_todos("/tmp/cp_todo_rt.json", items)
          assert load_todos("/tmp/cp_todo_rt.json") == items
        ` },
        { name: 'saved file is indented JSON', code: md`
          save_todos("/tmp/cp_todo_fmt.json", [{"title": "a", "done": False}])
          with open("/tmp/cp_todo_fmt.json", encoding="utf-8") as f:
              text = f.read()
          assert text.startswith("[\n  {"), repr(text[:10])
        ` },
        { name: 'add_todo appends, saves and returns the todo', code: md`
          from pathlib import Path
          p = "/tmp/cp_todo_add.json"
          Path(p).unlink(missing_ok=True)
          t = add_todo(p, "  write tests  ")
          assert t == {"title": "write tests", "done": False}, t
          add_todo(p, "push")
          titles = [x["title"] for x in load_todos(p)]
          assert titles == ["write tests", "push"], titles
        ` },
        { name: 'empty title raises ValueError', code: md`
          try:
              add_todo("/tmp/cp_todo_empty.json", "   ")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'corrupt file raises ValueError mentioning the path', code: md`
          p = "/tmp/cp_todo_bad.json"
          with open(p, "w", encoding="utf-8") as f:
              f.write("[{oops")
          try:
              load_todos(p)
          except ValueError as e:
              assert p in str(e), str(e)
          else:
              raise AssertionError("expected ValueError")
        ` },
      ],
      hints: [
        'Write `load_todos` first: `with open(...)` + `json.load(f)`, wrapped in try/except for the two failure cases.',
        'Catch `FileNotFoundError` (return `[]`) and `json.JSONDecodeError` (raise `ValueError` with an f-string that includes `path`).',
        '`add_todo` is load -> append -> save. Validate the stripped title before touching the file.',
      ] },
  ],
  cards: [
    { front: 'Why use `with open(...) as f:`?', back: 'The file is closed (and flushed) automatically when the block ends, even if an exception happens.' },
    { front: 'What does mode "w" do to an existing file?', back: 'Erases it immediately. Use "a" to append.' },
    { front: '`json.dump` vs `json.dumps`?', back: '`dump(obj, f)` writes to a file; `dumps(obj)` returns a string. Same for `load`/`loads`.' },
    { front: 'What happens to tuples and int keys in JSON?', back: 'Tuples become lists; dict keys become strings.' },
    { front: 'Which exception does invalid JSON raise?', back: '`json.JSONDecodeError`, a subclass of `ValueError`.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          p = "/tmp/cp_twice.txt"
          with open(p, "w", encoding="utf-8") as f:
              f.write("x\ny\n")
          with open(p, encoding="utf-8") as f:
              first = f.read()
              second = f.read()
          print(len(first), repr(second))
        `,
        options: ["4 'x\\ny\\n'", "4 ''", "2 'y'", "3 ''"],
        answer: 1,
        explain:
          'A file object has a position. The first `read()` consumes all 4 characters (x, newline, y, newline) and leaves the position at the end, so the second read returns an empty string.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from pathlib import Path

          p = Path("/tmp/cp_nonl.txt")
          with p.open("w", encoding="utf-8") as f:
              for word in ["a", "b", "c"]:
                  f.write(word)
          print(p.read_text(encoding="utf-8"))
        `,
        options: ['a\nb\nc', 'abc', 'a b c', "['a', 'b', 'c']"],
        answer: 1,
        explain: '`write` writes exactly the string you give it - no newline is added, unlike `print`. Add "\\n" yourself, or use `"\\n".join(...)`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import json

          print(json.loads('[1, 2.5, null, true, "x"]'))
          print(json.dumps({"b": 1, "a": [None]}, sort_keys=True))
        `,
        options: [
          "[1, 2.5, None, True, 'x']\n{\"a\": [null], \"b\": 1}",
          "[1, 2.5, null, true, \"x\"]\n{\"a\": [null], \"b\": 1}",
          "[1, 2.5, None, True, 'x']\n{\"b\": 1, \"a\": [None]}",
        ],
        answer: 0,
        explain:
          '`loads` converts JSON into Python objects, so you see Python reprs (`None`, `True`, single quotes). `dumps` goes the other way, producing JSON text (`null`), and `sort_keys=True` orders keys alphabetically.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import json

          saved = json.dumps({1: "one"})
          back = json.loads(saved)
          print(back)
          print(back.get(1), back.get("1"))
        `,
        options: ["{1: 'one'}\none None", "{'1': 'one'}\nNone one", "{'1': 'one'}\none one"],
        answer: 1,
        explain:
          'JSON object keys are strings, so the int key 1 comes back as "1". Looking up the int 1 then misses. This bites people who use int ids as dict keys in saved files.' },
      { kind: 'mcq', q: 'An exception is raised inside a `with open(...) as f:` block. What happens to the file?',
        options: [
          'It stays open until the program exits',
          'It is closed by the `with` statement, then the exception keeps propagating',
          'The exception is swallowed by `with`',
          'The file is deleted',
        ],
        answer: 1,
        explain:
          '`with` guarantees cleanup (like a built-in try/finally) but does not catch the error. The file is closed, and the exception continues up to whoever can handle it.' },
      { kind: 'mcq', q: 'Your app saves state by opening `data.json` in "w" mode and calling `json.dump`. The laptop dies mid-write. What is the main risk, and a common professional fix?',
        options: [
          'No risk; "w" mode is atomic',
          'The file can be left half-written (corrupt). Write to a temp file, then rename it over the original',
          'JSON cannot be written from Python on laptops',
          'Use mode "a" so old data is kept',
        ],
        answer: 1,
        explain:
          '"w" truncates first, so a crash can leave an empty or partial file. Writing `data.json.tmp` and then `os.replace(tmp, path)` swaps it in atomically. Mode "a" would append a second JSON document, which is invalid JSON.' },
      { kind: 'fill', q: 'Type the mode string for opening a file to add lines to its end without erasing it:',
        accept: ['a', '"a"', "'a'"],
        explain: '"a" (append) writes at the end and creates the file if it does not exist.' },
    ],
    exercise: { kind: 'exercise', id: 'py-files-json-test', lang: 'python',
      prompt: md`
        Write \`tally_file(src, dest)\`. \`src\` is a text file of lines like \`ana,5\` (name, points).

        - Skip blank lines and lines starting with \`#\`.
        - Strip spaces around name and points. Sum points per name.
        - A line that isn't exactly \`name,int\` (wrong field count, empty name, non-int points)
          is **skipped and counted**.
        - Write \`{"totals": {...}, "skipped": n}\` to \`dest\` as JSON (\`indent=2\`, \`sort_keys=True\`)
          and **return** the same dict.
        - If \`src\` is missing, let \`FileNotFoundError\` propagate (don't create \`dest\`).
      `,
      starter: md`
        import json


        def tally_file(src, dest):
            totals = {}
            with open(src) as f:
                for line in f:
                    name, points = line.split(",")
                    totals[name] = totals.get(name, 0) + int(points)
            return {"totals": totals, "skipped": 0}
      `,
      solution: md`
        import json


        def tally_file(src, dest):
            totals = {}
            skipped = 0
            with open(src, encoding="utf-8") as f:
                for raw in f:
                    line = raw.strip()
                    if not line or line.startswith("#"):
                        continue
                    parts = [p.strip() for p in line.split(",")]
                    try:
                        name, points = parts
                        points = int(points)
                    except ValueError:
                        skipped += 1
                        continue
                    if not name:
                        skipped += 1
                        continue
                    totals[name] = totals.get(name, 0) + points
            result = {"totals": totals, "skipped": skipped}
            with open(dest, "w", encoding="utf-8") as f:
                json.dump(result, f, indent=2, sort_keys=True)
            return result
      `,
      tests: [
        { name: 'sums points per name and writes JSON', code: md`
          import json
          with open("/tmp/cp_tally_a.txt", "w", encoding="utf-8") as f:
              f.write("ana,5\nbo, 3\n ana , 2\n")
          out = tally_file("/tmp/cp_tally_a.txt", "/tmp/cp_tally_a.json")
          expected = {"totals": {"ana": 7, "bo": 3}, "skipped": 0}
          assert out == expected, out
          with open("/tmp/cp_tally_a.json", encoding="utf-8") as f:
              assert json.load(f) == expected
        ` },
        { name: 'skips blanks and comments without counting them', code: md`
          with open("/tmp/cp_tally_b.txt", "w", encoding="utf-8") as f:
              f.write("# header\n\nkai,1\n")
          out = tally_file("/tmp/cp_tally_b.txt", "/tmp/cp_tally_b.json")
          assert out == {"totals": {"kai": 1}, "skipped": 0}, out
        ` },
        { name: 'counts malformed lines', code: md`
          with open("/tmp/cp_tally_c.txt", "w", encoding="utf-8") as f:
              f.write("ana,x\nbo\ncy,1,2\n,4\ndee,-2\n")
          out = tally_file("/tmp/cp_tally_c.txt", "/tmp/cp_tally_c.json")
          assert out == {"totals": {"dee": -2}, "skipped": 4}, out
        ` },
        { name: 'output file uses indent and sorted keys', code: md`
          with open("/tmp/cp_tally_d.txt", "w", encoding="utf-8") as f:
              f.write("zed,1\namy,2\n")
          tally_file("/tmp/cp_tally_d.txt", "/tmp/cp_tally_d.json")
          with open("/tmp/cp_tally_d.json", encoding="utf-8") as f:
              text = f.read()
          assert text.index('"amy"') < text.index('"zed"'), text
          assert '\n  "skipped"' in text, text
        ` },
        { name: 'missing source raises FileNotFoundError and writes nothing', code: md`
          from pathlib import Path
          Path("/tmp/cp_tally_none.json").unlink(missing_ok=True)
          try:
              tally_file("/tmp/cp_tally_nope.txt", "/tmp/cp_tally_none.json")
          except FileNotFoundError:
              pass
          else:
              raise AssertionError("expected FileNotFoundError")
          assert not Path("/tmp/cp_tally_none.json").exists()
        ` },
        { name: 'handles non-ASCII names', code: md`
          with open("/tmp/cp_tally_e.txt", "w", encoding="utf-8") as f:
              f.write("zoë,3\n")
          out = tally_file("/tmp/cp_tally_e.txt", "/tmp/cp_tally_e.json")
          assert out["totals"] == {"zoë": 3}, out
        ` },
      ],
      hints: [
        'Read first, write last: only open `dest` after the whole source has been processed.',
        'For each stripped line, split on "," and strip each part. Unpacking `name, points = parts` raises ValueError when the count is wrong - so does `int()` on bad text.',
        'One `try/except ValueError` around the unpack and the `int()` call can count both kinds of bad line. Check for an empty name separately.',
      ] },
  },
};

export default lesson;
