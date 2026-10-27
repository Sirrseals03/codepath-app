import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-strings',
  title: 'Strings: slicing, methods, f-strings',
  minutes: 15,
  summary: 'Index and slice confidently, use the string methods real code relies on, format output with f-strings, and build strings efficiently.',
  blocks: [
    { kind: 'text', md: md`
      ## A string is an immutable sequence

      A \`str\` is an ordered sequence of characters. Index from \`0\` at the front, or from \`-1\` at the back. \`len(s)\` is the count, so the last valid index is \`len(s) - 1\`; going past it raises \`IndexError\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        s = "python"
        print(s[0], s[-1], s[-2], len(s))
      `,
      options: ['p n o 6', 'p n h 6', 'y n o 6', 'p n o 5'],
      answer: 0,
      explain: "`s[0]` is the first char, `s[-1]` the last, `s[-2]` the one before it. Think of `s[-k]` as `s[len(s) - k]`: `s[-2]` is `s[4]`, which is `o`." },

    { kind: 'text', md: md`
      ## Slicing: \`s[start:stop:step]\`

      A slice copies out a piece. \`start\` is included, **\`stop\` is excluded**, and \`step\` is the stride (default 1). Omit \`start\` or \`stop\` to mean "from the beginning" / "to the end".

      Picture indices sitting *between* characters: \`s[2:5]\` takes what lies between gap 2 and gap 5, so its length is \`5 - 2\`. Slices never raise \`IndexError\`; out-of-range bounds are clipped.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        s = "interview"
        print(s[0:5])
        print(s[5:])
        print(s[-4:])
        print(s[::2])
        print(s[::-1])
      `,
      options: [
        'inter\nview\nview\nitriw\nweivretni',
        'interv\nview\niew\nitriw\nweivretni',
        'inter\nrview\nview\nnevw\nweivretni',
        'inter\nview\nview\nitriw\nnterview',
      ],
      answer: 0,
      explain: "`s[0:5]` is indices 0-4 (stop excluded): `inter`. `s[5:]` and `s[-4:]` both give the last 4 chars. `[::2]` takes every second char from index 0, and `[::-1]` walks backwards - the idiomatic string reverse." },

    { kind: 'text', md: md`
      ## Immutable means methods return new strings

      You can't change a string in place: \`s[0] = "P"\` raises \`TypeError\`. Every method like \`.upper()\` or \`.strip()\` returns a **new** string and leaves the original alone. If you don't capture the result, it's thrown away.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        name = "  ada lovelace "
        name.strip()
        name.title()
        print("[" + name + "]")
      `,
      options: ['[Ada Lovelace]', '[ada lovelace]', '[  ada lovelace ]', '[  Ada Lovelace ]'],
      answer: 2,
      explain: "Both method calls built new strings that nobody stored. `name` still refers to the original. The fix is `name = name.strip().title()`. This \"forgot to assign\" bug is extremely common with strings." },

    { kind: 'text', md: md`
      ## The methods you'll use daily

      - \`s.split(sep)\` -> list of pieces. With **no argument** it splits on any run of whitespace and drops empty pieces. \`split(sep, n)\` splits at most n times.
      - \`sep.join(pieces)\` -> one string (the opposite of split).
      - \`s.strip()\` / \`lstrip\` / \`rstrip\` remove whitespace (or given chars) from the ends.
      - \`s.replace(old, new)\`, \`s.lower()\`, \`s.upper()\`, \`s.startswith(p)\`, \`s.endswith(p)\`.
      - \`s.find(sub)\` -> index or **-1** if absent (\`s.index(sub)\` raises instead).
      - \`s.isdigit()\` -> True only if non-empty and every char is a digit.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        print("a,,b".split(","))
        print("  x   y ".split())
        print("banana".find("na"), "banana".find("z"))
      `,
      options: [
        "['a', 'b']\n['x', 'y']\n2 -1",
        "['a', '', 'b']\n['', 'x', 'y', '']\n2 -1",
        "['a', '', 'b']\n['x', 'y']\n2 -1",
        "['a', '', 'b']\n['x', 'y']\n2 None",
      ],
      answer: 2,
      explain: "With an explicit separator, every comma splits, so two commas in a row produce an empty string - which is what you want for CSV-like data with blank fields. With no argument, `split()` collapses whitespace runs and ignores leading/trailing spaces. `find` returns the first match index, or -1 (not None)." },
    { kind: 'mcq', q: 'You validate a "quantity" field from a form. Which call returns True?',
      options: ['"-5".isdigit()', '" 7".isdigit()', '"007".isdigit()', '"3.0".isdigit()'],
      answer: 2,
      explain: "`isdigit()` is True only when every character is a digit. A minus sign, a space or a dot makes it False, so it's a check for non-negative whole numbers. To accept `\" 7\"`, strip first; to accept negatives or decimals, try `int()`/`float()` and handle the ValueError." },

    { kind: 'text', md: md`
      ## f-strings and format specs

      \`f"..."\` evaluates expressions inside \`{}\`. After a colon you can add a **format spec**:

      - \`{x:.2f}\` 2 decimal places
      - \`{s:>8}\` right-align in 8 columns, \`{s:<8}\` left, \`{s:^8}\` centre
      - \`{n:05d}\` zero-pad to 5 digits, \`{n:,}\` thousands separators
      - \`{x=}\` prints \`x=<value>\` - handy for debugging
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        item = "tea"
        price = 3.5
        qty = 3
        print(f"{item:<6}|{qty:>3}|{price * qty:>8.2f}")
      `,
      options: ['tea|3|10.5', 'tea   |  3|   10.50', '   tea|3  |10.50   ', 'tea   |  3|10.50'],
      answer: 1,
      explain: "`<6` pads `tea` on the right to 6 chars, `>3` pads 3 on the left, and `>8.2f` formats 10.5 as `10.50` then right-aligns it in 8 columns. This is how you print tidy tables without any library." },

    { kind: 'text', md: md`
      ## \`in\`, and building strings efficiently

      \`"in" in "login"\` checks for a substring (case-sensitive).

      Because strings are immutable, \`result += piece\` in a loop creates a new string each time. For many pieces, the idiom is: **collect pieces in a list, then \`"".join(parts)\` once**. Note \`join\` is called on the *separator*, and every item must already be a \`str\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        parts = []
        for n in [1, 2, 3]:
            parts.append(str(n * n))
        print(", ".join(parts))
        print("in" in "login", "IN" in "login")
      `,
      options: ['1, 4, 9\nTrue True', '1, 4, 9\nTrue False', '[1, 4, 9]\nTrue False', '1,4,9\nTrue False'],
      answer: 1,
      explain: "`join` puts the separator `\", \"` between items (not after the last). `in` is case-sensitive, so `\"IN\"` is not found. Without `str(...)`, `join` would raise TypeError on ints." },

    { kind: 'exercise', id: 'py-strings-ex', lang: 'python',
      prompt: md`
        Your service writes log lines like:

        \`2024-05-01 12:00:03 ERROR Disk full on /dev/sda1\`

        Write \`parse_log(line)\` returning a tuple \`(level, message)\`:

        - \`level\` is the third field, **uppercased** (some writers log \`warn\`).
        - \`message\` is everything after the level, with surrounding whitespace removed. It may contain spaces and colons, and may be missing (return \`""\`).
        - Fields may be separated by more than one space.
      `,
      starter: md`
        def parse_log(line):
            parts = line.split(" ")
            return (parts[2], parts[3])
      `,
      solution: md`
        def parse_log(line):
            parts = line.split(None, 3)
            level = parts[2].upper()
            if len(parts) > 3:
                message = parts[3].strip()
            else:
                message = ""
            return (level, message)
      `,
      tests: [
        { name: 'basic line', code: md`
          r = parse_log("2024-05-01 12:00:03 ERROR Disk full on /dev/sda1")
          assert r == ("ERROR", "Disk full on /dev/sda1"), f"got {r}"
        ` },
        { name: 'lowercase level is normalized', code: md`
          r = parse_log("2024-05-01 12:00:04 warn retrying")
          assert r == ("WARN", "retrying"), f"got {r}"
        ` },
        { name: 'message keeps colons', code: md`
          r = parse_log("2024-05-01 12:00:05 INFO user=7: logged in")
          assert r == ("INFO", "user=7: logged in"), f"got {r}"
        ` },
        { name: 'extra spaces between fields', code: md`
          r = parse_log("2024-05-01  12:00:06   DEBUG   cache  hit  ")
          assert r == ("DEBUG", "cache  hit"), f"got {r}"
        ` },
        { name: 'missing message', code: md`
          r = parse_log("2024-05-01 12:00:07 INFO")
          assert r == ("INFO", ""), f"got {r}"
        ` },
      ],
      hints: [
        'Splitting on every space breaks the message into pieces. You only want to split off the first three fields.',
        '`line.split(None, 3)` splits on whitespace runs at most 3 times, so everything after the level stays in one piece.',
        'Check `len(parts)` before using `parts[3]`; strip it, and call `.upper()` on `parts[2]`.',
      ] },
  ],
  cards: [
    { front: 'In `s[a:b]`, which end is excluded?', back: 'The stop index `b`. `s[a:b]` has length `b - a`.' },
    { front: 'How do you reverse a string?', back: '`s[::-1]`' },
    { front: '`"a,,b".split(",")` vs `"a  b".split()`?', back: '`[\'a\', \'\', \'b\']` (explicit sep keeps empties) vs `[\'a\', \'b\']` (no-arg split collapses whitespace).' },
    { front: 'Why does `s.upper()` on its own line do nothing?', back: 'Strings are immutable; the method returns a new string, which must be assigned: `s = s.upper()`.' },
    { front: 'Efficient way to build a long string in a loop?', back: 'Append pieces to a list, then `"".join(parts)` once at the end.' },
    { front: 'f-string for a float with 2 decimals, right-aligned in 8 columns?', back: '`f"{x:>8.2f}"`' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          s = "abcdef"
          print(s[1:-1:2], s[-1:0:-2], s[10:] == "")
        `,
        options: ['bd fdb True', 'bdf fdb True', 'bd fdba True', 'bd fdb IndexError'],
        answer: 0,
        explain: "`s[1:-1:2]` takes indices 1 and 3 (stop 5 excluded): `bd`. `s[-1:0:-2]` walks back from index 5 by 2: 5, 3, 1 -> `fdb` (index 0 is the excluded stop). Out-of-range slices are clipped, so `s[10:]` is an empty string, not an error." },
      { kind: 'predict', lang: 'python',
        code: md`
          print("a-b-c".split("-", 1), "x".join("abc"))
        `,
        options: ["['a', 'b', 'c'] xabcx", "['a', 'b-c'] axbxc", "['a-b', 'c'] axbxc", "['a', 'b-c'] abcx"],
        answer: 1,
        explain: "`split(\"-\", 1)` splits at most once, from the left. `join` accepts any iterable of strings - a string is an iterable of its characters - and puts `x` between them." },
      { kind: 'predict', lang: 'python',
        code: md`
          s = "hello"
          t = s.replace("l", "L", 1)
          print(s, t, s.count("l"))
        `,
        options: ['heLlo heLlo 1', 'hello heLlo 2', 'hello heLLo 2', 'hello heLlo 1'],
        answer: 1,
        explain: "`replace` with a count of 1 changes only the first match and returns a new string; `s` is unchanged (immutable) and still has two `l`s." },
      { kind: 'predict', lang: 'python',
        code: md`
          print(f"{7/3:.3f}|{42:05d}|{'hi':^6}|")
        `,
        options: ['2.333|00042|  hi  |', '2.334|42000|hi    |', '2.333|   42|  hi  |', '2.33|00042|  hi  |'],
        answer: 0,
        explain: "`.3f` rounds to 3 decimals (2.333...), `05d` zero-pads on the left to 5 digits, and `^6` centres `hi` in 6 columns (2 spaces each side)." },
      { kind: 'predict', lang: 'python',
        code: md`
          print("Hello".lower().startswith("he"), "abc" < "abd", "Z" < "a")
        `,
        options: ['True True False', 'False True True', 'True True True', 'True False False'],
        answer: 2,
        explain: "Method calls chain left to right on the returned strings. String comparison is lexicographic by Unicode code point, and every uppercase ASCII letter (Z = 90) comes before every lowercase one (a = 97). Use `.lower()` for case-insensitive sorting." },
      { kind: 'mcq', q: 'Why is `"".join(parts)` preferred over `result += piece` inside a loop that adds 100,000 pieces?',
        options: [
          '`+=` is not allowed on strings',
          'Each `+=` may copy the whole growing string, so the loop can become quadratic; join builds the result once',
          '`join` automatically converts numbers to strings',
          'They are identical; it is only style',
        ],
        answer: 1,
        explain: "Strings are immutable, so concatenation creates new strings. In the worst case that's O(n) work per step and O(n^2) overall. `join` measures the pieces and copies each once. (And no - `join` does not convert ints; it raises TypeError.)" },
      { kind: 'fill', q: 'Write the slice expression that reverses a string `s`.',
        accept: ['s[::-1]', '"".join(reversed(s))', "''.join(reversed(s))"],
        explain: "`s[::-1]` uses a step of -1 with both bounds omitted, so it walks from the last char to the first." },
      { kind: 'predict', lang: 'python',
        code: md`
          print("xxhixx".strip("x"), "  a b  ".strip().split(" "))
        `,
        options: ["hi ['a', 'b']", "xxhixx ['a', 'b']", "hi ['', 'a', 'b', '']", "hixx ['a', 'b']"],
        answer: 0,
        explain: "`strip(\"x\")` removes any `x` characters from both ends (not from the middle). After `.strip()` the string is `\"a b\"`, which splits on the single space into two items." },
    ],
    exercise: { kind: 'exercise', id: 'py-strings-test', lang: 'python',
      prompt: md`
        Classic interview warm-up: **string compression**. Write \`compress(s)\` that replaces each run of repeated characters with the character and the run length:

        - \`compress("aabcccccaaa")\` returns \`"a2b1c5a3"\`
        - If the compressed version is **not shorter** than \`s\`, return \`s\` unchanged.
        - Case matters (\`"A"\` and \`"a"\` are different).

        Build the result with a list and \`join\`.
      `,
      starter: md`
        def compress(s):
            out = ""
            for ch in s:
                out += ch + str(s.count(ch))
            return out
      `,
      solution: md`
        def compress(s):
            if not s:
                return s
            parts = []
            current = s[0]
            run = 0
            for ch in s:
                if ch == current:
                    run += 1
                else:
                    parts.append(f"{current}{run}")
                    current = ch
                    run = 1
            parts.append(f"{current}{run}")
            result = "".join(parts)
            return result if len(result) < len(s) else s
      `,
      tests: [
        { name: 'classic example', code: 'assert compress("aabcccccaaa") == "a2b1c5a3", f"got {compress(\'aabcccccaaa\')!r}"' },
        { name: 'not shorter -> original', code: 'assert compress("abc") == "abc", f"got {compress(\'abc\')!r}"' },
        { name: 'same length -> original', code: 'assert compress("aabb") == "aabb", f"got {compress(\'aabb\')!r}"' },
        { name: 'empty string', code: 'assert compress("") == ""' },
        { name: 'single char', code: 'assert compress("a") == "a"' },
        { name: 'runs of 10+ use full count', code: 'assert compress("z" * 12) == "z12", f"got {compress(\'z\' * 12)!r}"' },
        { name: 'case-sensitive', code: 'assert compress("aaAAAaa") == "a2A3a2", f"got {compress(\'aaAAAaa\')!r}"' },
      ],
      hints: [
        'Walk the string once, keeping track of the current character and how many times in a row you have seen it.',
        'When the character changes, record "char + count" for the finished run and start a new run. Do not forget the final run after the loop.',
        'Append each `f"{current}{run}"` to a list, `"".join` it, then compare lengths with the original.',
      ] },
  },
};

export default lesson;
