import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-dicts-sets',
  title: 'Dicts, sets and tuples',
  minutes: 18,
  summary: 'Hash-based lookup with dicts and sets, the counting and grouping patterns, hashable keys, tuples, and the hash-map idea behind Two Sum.',
  blocks: [
    { kind: 'text', md: md`
      ## Dicts: look things up by key

      A \`dict\` maps **keys** to **values**. Python hashes the key to decide where the value lives, so lookup, insert and \`key in d\` are **O(1) on average** - no scanning, unlike a list.

      - \`d[k]\` reads (KeyError if missing); \`d[k] = v\` inserts or overwrites.
      - \`d.update(other)\` merges another dict in; \`del d[k]\` removes.
      - \`k in d\` checks **keys**, not values.
      - Dicts remember **insertion order** (guaranteed since Python 3.7).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        stock = {"apple": 3, "pear": 0}
        stock["fig"] = 5
        stock["apple"] += 2
        stock.update({"pear": 4, "kiwi": 1})
        print(stock)
        print("pear" in stock, 4 in stock)
      `,
      options: [
        "{'apple': 5, 'pear': 4, 'fig': 5, 'kiwi': 1}\nTrue False",
        "{'apple': 5, 'fig': 5, 'pear': 4, 'kiwi': 1}\nTrue False",
        "{'apple': 5, 'pear': 4, 'fig': 5, 'kiwi': 1}\nTrue True",
        "{'apple': 2, 'pear': 4, 'fig': 5, 'kiwi': 1}\nTrue False",
      ],
      answer: 0,
      explain: "Updating an existing key keeps its original position; new keys go at the end. `in` looks at keys only, so `4 in stock` is False even though 4 is a value (use `4 in stock.values()` for that - an O(n) scan)." },

    { kind: 'text', md: md`
      ## .get and iterating

      \`d.get(k)\` returns \`None\` instead of raising when \`k\` is missing, and \`d.get(k, default)\` returns your default.

      \`for k in d\` loops over keys. Use \`d.values()\` for values and \`d.items()\` for \`(key, value)\` pairs, unpacked right in the \`for\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        prices = {"tea": 3, "cake": 5}
        print(prices.get("tea"), prices.get("pie"), prices.get("pie", 0))
        for name, p in prices.items():
            print(f"{name}={p}")
      `,
      options: [
        '3 None 0\ntea=3\ncake=5',
        '3 KeyError 0\ntea=3\ncake=5',
        '3 0 0\ntea=3\ncake=5',
        '3 None 0\ntea\ncake',
      ],
      answer: 0,
      explain: "`get` never raises: a missing key gives `None` or the default you pass. `.items()` yields pairs that the `for` unpacks into `name` and `p`." },

    { kind: 'text', md: md`
      ## The counting pattern

      Counting things is one of the most common jobs in real code (log levels, word frequencies, votes) and in interviews (anagrams, first unique character):

      \`counts[x] = counts.get(x, 0) + 1\`

      The standard library also has \`collections.Counter\`, but know the manual pattern - interviewers expect it.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        counts = {}
        for ch in "banana":
            counts[ch] = counts.get(ch, 0) + 1
        print(counts)
      `,
      options: [
        "{'a': 3, 'b': 1, 'n': 2}",
        "{'b': 1, 'a': 3, 'n': 2}",
        "{'b': 1, 'a': 1, 'n': 1}",
        "{'b': 1, 'a': 3, 'n': 2, 'a': 3}",
      ],
      answer: 1,
      explain: "Keys appear in the order they were first inserted (b, a, n), not sorted. Each key exists once; repeated characters just increase its count." },

    { kind: 'text', md: md`
      ## The grouping pattern

      To collect items into buckets, map each key to a **list**. Two common ways:

      - \`groups.setdefault(key, []).append(item)\` - inserts \`[]\` only if the key is missing, then returns the list stored there.
      - \`collections.defaultdict(list)\` - a dict that creates a missing value automatically by calling \`list()\`.
    ` },
    { kind: 'code', lang: 'python', code: md`
      words = ["ant", "bee", "ape", "cat"]
      by_letter = {}
      for w in words:
          by_letter.setdefault(w[0], []).append(w)
      print(by_letter)
      # {'a': ['ant', 'ape'], 'b': ['bee'], 'c': ['cat']}
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import defaultdict
        by_len = defaultdict(list)
        for w in ["hi", "yo", "hey", "a"]:
            by_len[len(w)].append(w)
        print(dict(by_len))
        print(by_len[7], len(by_len))
      `,
      options: [
        "{2: ['hi', 'yo'], 3: ['hey'], 1: ['a']}\n[] 3",
        "{2: ['hi', 'yo'], 3: ['hey'], 1: ['a']}\n[] 4",
        "{1: ['a'], 2: ['hi', 'yo'], 3: ['hey']}\n[] 3",
        "{2: ['hi', 'yo'], 3: ['hey'], 1: ['a']}\nKeyError",
      ],
      answer: 1,
      explain: "A defaultdict never raises KeyError - but merely *reading* a missing key inserts it. `by_len[7]` creates the key 7 with `[]`, so the length becomes 4. Use `7 in by_len` or `.get` when you only want to check." },

    { kind: 'text', md: md`
      ## Keys must be hashable

      A key's hash decides where it's stored, so it must never change while it's in the dict. That's why keys must be **hashable**: in practice, immutable built-ins - \`int\`, \`float\`, \`str\`, \`bool\`, \`None\`, and tuples of hashables. Lists, dicts and sets raise \`TypeError: unhashable type\`. Values can be anything.
    ` },
    { kind: 'mcq', q: 'You want to map grid positions to cell contents. Which key works?',
      options: ['[3, 4]', '{"x": 3, "y": 4}', '(3, 4)', '{3, 4}'],
      answer: 2,
      explain: "A tuple of ints is immutable and hashable, so `board[(3, 4)] = \"wall\"` works. A list or dict could be mutated after insertion (changing its hash), so Python refuses it; a set is also unhashable and unordered, so (3, 4) and (4, 3) would collide." },

    { kind: 'text', md: md`
      ## Tuples

      A tuple is an **immutable** sequence: \`point = (3, 4)\`. It's the natural type for fixed groups of values - coordinates, \`(name, score)\` records, multiple return values - and it can be a dict key.

      It's the **comma** that makes a tuple, not the parentheses: \`(5)\` is just the int 5, \`(5,)\` is a one-item tuple. Unpacking (\`x, y = point\`) works on any sequence of the right length.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        point = (3, 4)
        x, y = point
        t = (5)
        u = (5,)
        print(x + y, type(t).__name__, type(u).__name__, len(u))
      `,
      options: ['7 tuple tuple 1', '7 int tuple 1', '(3, 4) int tuple 1', '7 int tuple 2'],
      answer: 1,
      explain: "`(5)` is just 5 in grouping parentheses. The trailing comma in `(5,)` is what makes a tuple. Unpacking binds x=3 and y=4." },

    { kind: 'text', md: md`
      ## Sets: membership and uniqueness

      A \`set\` is an unordered collection of **unique**, hashable items - a dict with keys and no values. \`x in s\` is O(1) on average.

      - Dedupe: \`set(items)\` (but it loses the order).
      - Algebra: \`a | b\` union, \`a & b\` intersection, \`a - b\` difference, \`a ^ b\` in exactly one.
      - \`{}\` is an empty **dict**; an empty set is \`set()\`.

      Set order is arbitrary (and for strings, changes between runs), so **sort before printing or comparing output**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = {"py", "js", "go"}
        b = {"go", "rust"}
        print(sorted(a | b))
        print(sorted(a & b), sorted(a - b))
        print(len({1, 1, 2, 2, 3}), type({}).__name__)
      `,
      options: [
        "['go', 'js', 'py', 'rust']\n['go'] ['js', 'py']\n3 dict",
        "['go', 'go', 'js', 'py', 'rust']\n['go'] ['js', 'py']\n5 set",
        "['go', 'js', 'py', 'rust']\n['go'] ['js', 'py', 'rust']\n3 set",
        "['go', 'js', 'py', 'rust']\n['js', 'py'] ['go']\n3 dict",
      ],
      answer: 0,
      explain: "Union keeps one copy of `go`. `a - b` keeps what's in `a` but not `b` (`rust` was never in `a`). Duplicates collapse in a set literal, and `{}` is a dict, not a set." },

    { kind: 'text', md: md`
      ## The hash map pattern

      Dicts and sets turn "have I seen X?" from an O(n) scan into an O(1) lookup. That single idea powers a huge family of interview problems.

      **Two Sum**: find two numbers in a list that add up to \`target\`. Checking every pair is O(n^2). Instead, walk the list once, keeping a dict of \`value -> index\` for what you've seen; for each \`x\`, ask whether \`target - x\` is already in the dict. One pass, O(n). You'll write it in this lesson's test-out.

      > Pattern trigger: whenever a solution has a nested loop that searches for a matching item, ask "could a dict or set remember what I've seen?"
    ` },

    { kind: 'exercise', id: 'py-dicts-sets-ex', lang: 'python',
      prompt: md`
        Build the core of a "trending words" feature. Write \`word_counts(text)\` returning a dict of how often each word appears.

        - Case-insensitive: \`"The"\` and \`"the"\` are the same word (use lowercase keys).
        - Split on whitespace, then strip these characters from both ends of each word: \`.,!?;:"'()\`
        - Ignore anything that becomes empty after stripping.
        - Apostrophes inside a word stay: \`"don't"\` is one word.
      `,
      starter: md`
        def word_counts(text):
            counts = {}
            for w in text.split():
                counts[w] = 1
            return counts
      `,
      solution: md`
        def word_counts(text):
            counts = {}
            for raw in text.lower().split():
                word = raw.strip(".,!?;:\"'()")
                if word:
                    counts[word] = counts.get(word, 0) + 1
            return counts
      `,
      tests: [
        { name: 'counts repeated words', code: md`
          r = word_counts("to be or not to be")
          assert r == {"to": 2, "be": 2, "or": 1, "not": 1}, f"got {r}"
        ` },
        { name: 'case-insensitive', code: md`
          r = word_counts("The cat saw the CAT")
          assert r == {"the": 2, "cat": 2, "saw": 1}, f"got {r}"
        ` },
        { name: 'punctuation stripped from ends', code: md`
          r = word_counts("Hello, world! Hello (again).")
          assert r == {"hello": 2, "world": 1, "again": 1}, f"got {r}"
        ` },
        { name: 'apostrophes inside words kept', code: md`
          r = word_counts("Don't stop. don't!")
          assert r == {"don't": 2, "stop": 1}, f"got {r}"
        ` },
        { name: 'empty text', code: 'assert word_counts("") == {}' },
        { name: 'punctuation-only tokens ignored', code: md`
          r = word_counts("wait ... what ?!")
          assert r == {"wait": 1, "what": 1}, f"got {r}"
        ` },
      ],
      hints: [
        'This is the counting pattern: one dict, one loop over the words, one update per word.',
        'Lowercase the text, `split()` it, then `strip(".,!?;:\\"\'()")` each word. Skip it if the result is empty.',
        'Update with `counts[word] = counts.get(word, 0) + 1`.',
      ] },
  ],
  cards: [
    { front: 'Average cost of `key in dict` or `x in set`?', back: 'O(1) - the key is hashed straight to its slot. (A list is O(n).)' },
    { front: 'The counting pattern?', back: '`counts[x] = counts.get(x, 0) + 1`' },
    { front: 'The grouping pattern?', back: '`groups.setdefault(k, []).append(item)` or `defaultdict(list)` then `groups[k].append(item)`.' },
    { front: 'Why can\'t a list be a dict key?', back: 'Keys must be hashable; a mutable list could change after insertion and break the lookup. Use a tuple.' },
    { front: 'How do you make a one-item tuple? An empty set?', back: '`(5,)` - the comma makes the tuple. `set()` - `{}` is an empty dict.' },
    { front: 'Why sort before printing a set of strings?', back: 'Set order is arbitrary, and string hashes change between runs, so the output would not be stable.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          d = {"a": 1}
          e = d
          e["b"] = 2
          f = dict(d)
          f["c"] = 3
          print(sorted(d), sorted(f))
        `,
        options: ["['a'] ['a', 'c']", "['a', 'b'] ['a', 'b', 'c']", "['a', 'b', 'c'] ['a', 'b', 'c']", "['a', 'b'] ['a', 'c']"],
        answer: 1,
        explain: "`e` is an alias, so adding `b` through it changes `d`. `dict(d)` makes a (shallow) copy, so `c` only goes into `f`. `sorted(d)` sorts the keys." },
      { kind: 'predict', lang: 'python',
        code: md`
          groups = {}
          groups.setdefault("x", []).append(1)
          groups.setdefault("x", []).append(2)
          r = groups.setdefault("y", 0)
          print(groups, r)
        `,
        options: ["{'x': [2], 'y': 0} 0", "{'x': [1, 2], 'y': 0} 0", "{'x': [1, 2]} None", "{'x': [1, 2], 'y': 0} None"],
        answer: 1,
        explain: "`setdefault` inserts the default only if the key is missing, and always returns the value now stored. The second call returns the existing list, so 2 joins 1." },
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [3, 1, 3, 2, 1]
          print(len(set(nums)), sorted(set(nums)), list(dict.fromkeys(nums)))
        `,
        options: ['3 [1, 2, 3] [3, 1, 2]', '5 [1, 1, 2, 3, 3] [3, 1, 2]', '3 [1, 2, 3] [1, 2, 3]', '3 [3, 1, 2] [3, 1, 2]'],
        answer: 0,
        explain: "`set` drops duplicates but not in a reliable order, so sort it for output. `dict.fromkeys(nums)` keeps the first occurrence of each value in insertion order - a handy order-preserving dedupe." },
      { kind: 'predict', lang: 'python',
        code: md`
          t = (1, [2, 3])
          t[1].append(4)
          print(t, len(t))
        `,
        options: ['(1, [2, 3, 4]) 2', '(1, [2, 3]) 2', 'TypeError', '(1, [2, 3], 4) 3'],
        answer: 0,
        explain: "The tuple is immutable - it always holds the same two objects - but one of those objects is a mutable list, which can still change. (Such a tuple is also unhashable, so it can't be a dict key.)" },
      { kind: 'predict', lang: 'python',
        code: md`
          d = {1: "a", 1.0: "b", True: "c"}
          print(d)
        `,
        options: ["{1: 'a', 1.0: 'b', True: 'c'}", "{1: 'c'}", "{True: 'c'}", "{1: 'a'}"],
        answer: 1,
        explain: "`1`, `1.0` and `True` are equal and hash the same, so they're one key. The first insertion fixes the key object (1); later ones just overwrite the value. Dict keys are matched by hash + equality, not by type." },
      { kind: 'predict', lang: 'python',
        code: md`
          a = {1, 2, 3}
          b = {3, 4}
          print(sorted(a ^ b), a >= {1, 2}, {1, 2} < {1, 2})
        `,
        options: ['[1, 2, 4] True False', '[3] True True', '[1, 2, 4] False False', '[1, 2, 3, 4] True False'],
        answer: 0,
        explain: "`^` keeps items in exactly one set. `>=` asks \"is a superset of\", and `<` asks \"is a proper subset of\" - a set is not a proper subset of itself." },
      { kind: 'mcq', q: 'For Two Sum on n numbers, why is the dict approach faster than checking every pair?',
        options: [
          'Dicts sort the numbers, enabling binary search: O(log n)',
          'Each "is target - x seen?" check is O(1) on average, so one pass is O(n) instead of O(n^2)',
          'Dicts use less memory than lists',
          'It is not faster; both are O(n^2)',
        ],
        answer: 1,
        explain: "The pair check does n * n work. The dict remembers every value seen so far, turning the inner search into one hash lookup. You trade O(n) extra memory for a big time win - a very common trade-off." },
      { kind: 'fill', q: 'Complete the counting idiom for a word `w`: `counts[w] = ________ + 1`',
        accept: ['counts.get(w, 0)', 'counts.get(w,0)'],
        explain: "`get(w, 0)` returns the current count, or 0 the first time a word appears, so no KeyError." },
    ],
    exercise: { kind: 'exercise', id: 'py-dicts-sets-test', lang: 'python',
      prompt: md`
        **Two Sum** (LeetCode 1). Write \`two_sum(nums, target)\` that returns a list \`[i, j]\` with \`i < j\` such that \`nums[i] + nums[j] == target\`.

        - Return the pair whose **second** index \`j\` is smallest (the first match found when scanning left to right).
        - You may not use the same element twice.
        - If no pair exists, return \`None\`.
        - One pass with a dict: O(n).
      `,
      starter: md`
        def two_sum(nums, target):
            for i in range(len(nums)):
                if target - nums[i] in nums:
                    return [i, nums.index(target - nums[i])]
            return None
      `,
      solution: md`
        def two_sum(nums, target):
            seen = {}
            for j, x in enumerate(nums):
                need = target - x
                if need in seen:
                    return [seen[need], j]
                if x not in seen:
                    seen[x] = j
            return None
      `,
      tests: [
        { name: 'classic example', code: 'assert two_sum([2, 7, 11, 15], 9) == [0, 1]' },
        { name: 'no reusing one element', code: 'assert two_sum([3, 2, 4], 6) == [1, 2], f"got {two_sum([3, 2, 4], 6)}"' },
        { name: 'duplicate values', code: 'assert two_sum([3, 3], 6) == [0, 1], f"got {two_sum([3, 3], 6)}"' },
        { name: 'no solution', code: 'assert two_sum([1, 2, 3], 100) is None' },
        { name: 'empty and single', code: md`
          assert two_sum([], 5) is None
          assert two_sum([5], 10) is None
        ` },
        { name: 'negatives and zero', code: 'assert two_sum([-4, 0, 9, 4], 0) == [0, 3], f"got {two_sum([-4, 0, 9, 4], 0)}"' },
        { name: 'earliest completing pair', code: 'assert two_sum([1, 5, 4, 2, 3], 6) == [0, 1], f"got {two_sum([1, 5, 4, 2, 3], 6)}"' },
        { name: 'keeps the first index of a repeated value', code: 'assert two_sum([2, 2, 9, 7], 9) == [0, 3], f"got {two_sum([2, 2, 9, 7], 9)}"' },
      ],
      hints: [
        'For each number x at index j, the partner you need is target - x. Has it appeared earlier?',
        'Keep a dict `seen` mapping value -> index for numbers you have already passed. Check it BEFORE adding x, so x never pairs with itself.',
        'If `target - x in seen`, return `[seen[target - x], j]`. Otherwise store x (only if it is not already there, to keep the earliest index).',
      ] },
  },
};

export default lesson;
