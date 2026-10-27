import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'py-lists',
  title: 'Lists, copies and sorting',
  minutes: 16,
  summary: 'List methods that mutate vs return, aliasing and shallow copies, the nested-list trap, sort vs sorted with key functions, and a first look at Big-O.',
  blocks: [
    { kind: 'text', md: md`
      ## A list is a mutable sequence

      Indexing and slicing work exactly like strings, but lists are **mutable**: \`lst[0] = 5\` changes the list in place. The core methods:

      - \`append(x)\` adds **one** item at the end; \`extend(iterable)\` adds **each** item of it.
      - \`insert(i, x)\` puts x before index i.
      - \`pop()\` removes and returns the last item; \`pop(i)\` removes index i.
      - \`remove(x)\` deletes the first item equal to x (ValueError if absent).
      - \`index(x)\`, \`count(x)\`, \`len(lst)\`, \`x in lst\`.

      Methods that mutate the list return \`None\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = [3, 1, 2]
        a.append([4, 5])
        a.extend([6, 7])
        a.insert(0, 9)
        print(a, len(a))
      `,
      options: [
        '[9, 3, 1, 2, 4, 5, 6, 7] 8',
        '[9, 3, 1, 2, [4, 5], 6, 7] 7',
        '[3, 9, 1, 2, [4, 5], [6, 7]] 6',
        '[9, 3, 1, 2, [4, 5], [6, 7]] 6',
      ],
      answer: 1,
      explain: "`append` adds its argument as a single item - here a whole list, so you get a nested `[4, 5]`. `extend` loops over its argument and adds each item. `insert(0, 9)` puts 9 at the front. Seven items in total." },

    { kind: 'text', md: md`
      ## A list as a stack

      \`append\` and \`pop()\` both work at the **end** of the list and are fast, so a list is a perfect stack (last in, first out). Stacks show up constantly in interviews: matching brackets, undo history, depth-first search.

      \`pop(0)\` and \`insert(0, x)\` are slow on big lists (every item shifts). For a queue, use \`collections.deque\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        stack = []
        for ch in "ab":
            stack.append(ch)
        stack.append("c")
        top = stack.pop()
        print(top, stack, stack[-1])
      `,
      options: ["a ['b', 'c'] c", "c ['a', 'b'] b", "c ['a', 'b', 'c'] c", "c ['a', 'b'] a"],
      answer: 1,
      explain: "`pop()` removes and returns the last item pushed, `c`. What's left is `['a', 'b']`, and `stack[-1]` peeks at the new top without removing it." },

    { kind: 'text', md: md`
      ## Aliasing vs copying

      \`b = a\` gives the same list a second name (an **alias**). To get an independent list, copy it: \`a[:]\`, \`list(a)\` or \`a.copy()\`.

      These are **shallow** copies: a new outer list holding the **same** inner objects. If those are themselves lists, they are still shared. For a fully independent nested copy, use \`copy.deepcopy(a)\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = [[1, 2], [3]]
        b = a[:]
        b.append([4])
        b[0].append(99)
        print(a)
      `,
      options: ['[[1, 2], [3]]', '[[1, 2, 99], [3]]', '[[1, 2, 99], [3], [4]]', '[[1, 2], [3], [4]]'],
      answer: 1,
      explain: "`b` is a new outer list, so `b.append([4])` doesn't touch `a`. But `b[0]` and `a[0]` are the same inner list object, so appending 99 through `b[0]` shows up in `a`. That's what \"shallow\" means." },

    { kind: 'text', md: md`
      ## The \`[[0] * 3] * 3\` trap

      \`*\` on a list repeats **references**, not copies. \`[[0] * 3] * 3\` builds one inner list and puts it in the outer list three times. For a grid, create a new row on each pass:

      \`grid = [[0] * 3 for _ in range(3)]\`

      (\`[0] * 3\` alone is fine: ints are immutable, so sharing them is harmless.)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        grid = [[0] * 3] * 3
        grid[0][0] = 1
        print(grid)
      `,
      options: [
        '[[1, 0, 0], [0, 0, 0], [0, 0, 0]]',
        '[[1, 0, 0], [1, 0, 0], [1, 0, 0]]',
        '[[1, 1, 1], [0, 0, 0], [0, 0, 0]]',
        '[[1, 1, 1], [1, 1, 1], [1, 1, 1]]',
      ],
      answer: 1,
      explain: "All three rows are the same list object, so changing \"row 0\" changes every row. This bug appears in real game boards and DP tables - and in interviews." },

    { kind: 'text', md: md`
      ## sort() vs sorted()

      - \`lst.sort()\` sorts **in place** and returns \`None\`.
      - \`sorted(iterable)\` returns a **new** list and leaves the original alone. It accepts any iterable (strings, sets, dict keys).

      So \`nums = nums.sort()\` is a bug: it sorts the list, then rebinds \`nums\` to \`None\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [3, 1, 2]
        result = nums.sort()
        print(result, nums)
        print(sorted("cab"))
      `,
      options: [
        '[1, 2, 3] [1, 2, 3]\nabc',
        'None [1, 2, 3]\n[\'a\', \'b\', \'c\']',
        '[1, 2, 3] [3, 1, 2]\n[\'a\', \'b\', \'c\']',
        'None [3, 1, 2]\nabc',
      ],
      answer: 1,
      explain: "`sort()` changes `nums` and returns `None` - a convention in Python: methods that mutate return None, so you can't mistake them for ones that build something new. `sorted` on a string returns a list of its characters." },

    { kind: 'text', md: md`
      ## Key functions

      \`sorted(items, key=f)\` calls \`f\` once per item and sorts by the results. \`reverse=True\` flips the order. A \`lambda\` is a tiny inline function: \`key=lambda p: p[1]\` sorts pairs by their second item.

      Python's sort is **stable**: items with equal keys keep their original relative order. Default string order puts all uppercase letters before lowercase.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        words = ["kiwi", "apple", "Fig", "banana"]
        print(sorted(words))
        print(sorted(words, key=len))
        print(sorted(words, key=str.lower))
      `,
      options: [
        "['apple', 'banana', 'Fig', 'kiwi']\n['Fig', 'kiwi', 'apple', 'banana']\n['apple', 'banana', 'Fig', 'kiwi']",
        "['Fig', 'apple', 'banana', 'kiwi']\n['Fig', 'kiwi', 'apple', 'banana']\n['apple', 'banana', 'Fig', 'kiwi']",
        "['Fig', 'apple', 'banana', 'kiwi']\n['kiwi', 'Fig', 'apple', 'banana']\n['apple', 'banana', 'Fig', 'kiwi']",
        "['Fig', 'apple', 'banana', 'kiwi']\n['Fig', 'kiwi', 'apple', 'banana']\n['Fig', 'apple', 'banana', 'kiwi']",
      ],
      answer: 1,
      explain: "Default order compares code points, and `F` comes before every lowercase letter. With `key=len`, the lengths are 3, 4, 5, 6. With `key=str.lower`, each word is compared as lowercase, but the original words are what's returned." },

    { kind: 'text', md: md`
      ## Membership cost: your first Big-O

      \`x in lst\` checks items one by one until it finds a match. Twice the items, twice the work: **O(n)** ("linear"). Big-O describes how work *grows* with input size, ignoring constant factors.

      | list operation | cost |
      | --- | --- |
      | \`lst[i]\`, \`lst[i] = x\`, \`len\` | O(1) |
      | \`append\`, \`pop()\` | O(1) |
      | \`x in lst\`, \`remove\`, \`index\` | O(n) |
      | \`insert(0, x)\`, \`pop(0)\` | O(n) |
      | \`sorted\`, \`sort\` | O(n log n) |

      An O(n) operation inside a loop over n items makes the whole thing **O(n^2)**.
    ` },
    { kind: 'mcq', q: 'Both lists have n items. How does the running time of `common` grow?',
      lang: 'python',
      code: md`
        def common(a, b):
            out = []
            for x in a:
                if x in b:
                    out.append(x)
            return out
      `,
      options: ['O(1)', 'O(n)', 'O(n log n)', 'O(n^2)'],
      answer: 3,
      explain: "The loop runs n times and each `x in b` scans up to n items: n * n. `append` is O(1), so it doesn't change the picture. Turning `b` into a set first makes each check O(1) on average and the whole function O(n) - next lesson." },

    { kind: 'exercise', id: 'py-lists-ex', lang: 'python',
      prompt: md`
        A game shows a "top scores" panel. Write \`top_scores(scores, k)\` that returns the \`k\` highest scores, highest first.

        - Duplicates count separately: \`top_scores([5, 9, 9, 1], 2)\` is \`[9, 9]\`.
        - If \`k\` is larger than the list, return all scores (sorted).
        - **Do not modify** the caller's list - other code still uses it in its original order.
      `,
      starter: md`
        def top_scores(scores, k):
            scores.sort(reverse=True)
            return scores
      `,
      solution: md`
        def top_scores(scores, k):
            return sorted(scores, reverse=True)[:k]
      `,
      tests: [
        { name: 'basic', code: 'assert top_scores([40, 95, 70, 88], 2) == [95, 88]' },
        { name: 'duplicates kept', code: 'assert top_scores([5, 9, 9, 1], 2) == [9, 9]' },
        { name: 'k larger than list', code: 'assert top_scores([3, 1], 5) == [3, 1]' },
        { name: 'k is 0', code: 'assert top_scores([3, 1], 0) == []' },
        { name: 'empty list', code: 'assert top_scores([], 3) == []' },
        { name: 'input list is not modified', code: md`
          data = [10, 30, 20]
          top_scores(data, 2)
          assert data == [10, 30, 20], f"caller's list changed to {data}"
        ` },
      ],
      hints: [
        'Which sorting tool leaves the original list alone?',
        '`sorted(scores, reverse=True)` gives a new list, highest first.',
        'Slice off the first k items with `[:k]` - slicing never raises, even when k is too big.',
      ] },
  ],
  cards: [
    { front: '`append` vs `extend`?', back: '`append(x)` adds x as one item. `extend(it)` adds each item of the iterable.' },
    { front: '`lst.sort()` vs `sorted(lst)`?', back: '`sort()` mutates in place and returns None. `sorted()` returns a new list and leaves the original alone.' },
    { front: 'What is a shallow copy?', back: 'A new outer list (`a[:]`, `list(a)`, `a.copy()`) that holds the same inner objects. Nested lists are still shared.' },
    { front: 'Why is `[[0] * 3] * 3` a trap?', back: 'All three rows are the same list object. Use `[[0] * 3 for _ in range(3)]`.' },
    { front: 'Cost of `x in some_list`?', back: 'O(n): it scans item by item. Inside a loop over n items that becomes O(n^2).' },
    { front: 'Which list end is fast for a stack?', back: 'The end: `append()` and `pop()` are O(1). `pop(0)` is O(n).' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          a = [1, 2, 3]
          b = a
          c = a[:]
          a[0] = 99
          b.append(4)
          print(b, c)
        `,
        options: ['[99, 2, 3, 4] [1, 2, 3]', '[1, 2, 3, 4] [1, 2, 3]', '[99, 2, 3, 4] [99, 2, 3]', '[99, 2, 3, 4] [99, 2, 3, 4]'],
        answer: 0,
        explain: "`b` is an alias of `a`, so it sees both the item assignment and the append. `c` is a copy made before either change." },
      { kind: 'predict', lang: 'python',
        code: md`
          row = [0] * 2
          grid = [row, row]
          grid[1][0] = 5
          row = [7, 7]
          print(grid)
        `,
        options: ['[[0, 0], [5, 0]]', '[[5, 0], [5, 0]]', '[[7, 7], [7, 7]]', '[[5, 0], [7, 7]]'],
        answer: 1,
        explain: "Both slots in `grid` refer to the same row list, so the change shows twice. Rebinding `row` afterwards only moves the name `row`; `grid` still holds the old list." },
      { kind: 'predict', lang: 'python',
        code: md`
          x = [1, 2, 3]
          y = x.append(4)
          print(y, x, sorted(x, reverse=True)[:2])
        `,
        options: ['[1, 2, 3, 4] [1, 2, 3, 4] [4, 3]', 'None [1, 2, 3, 4] [4, 3]', 'None [1, 2, 3, 4] [1, 2]', 'None [1, 2, 3] [3, 2]'],
        answer: 1,
        explain: "`append` mutates and returns None, so `y` is None. `sorted(..., reverse=True)` makes a new descending list and `[:2]` takes the first two." },
      { kind: 'predict', lang: 'python',
        code: md`
          a = [1, 2]
          a += "hi"
          a.append("ok")
          print(a, len(a))
        `,
        options: ["[1, 2, 'hi', 'ok'] 4", "[1, 2, 'h', 'i', 'ok'] 5", "[1, 2, 'h', 'i', 'o', 'k'] 6", 'TypeError'],
        answer: 1,
        explain: "`+=` on a list behaves like `extend`: it iterates its right side, and iterating a string gives characters. `append` adds its argument as one item." },
      { kind: 'predict', lang: 'python',
        code: md`
          q = [10, 20, 30, 40]
          x = q.pop(0)
          y = q.pop()
          q.remove(20)
          print(x, y, q)
        `,
        options: ['10 40 [30]', '10 40 [20, 30]', '40 10 [30]', '10 40 [20]'],
        answer: 0,
        explain: "`pop(0)` removes index 0 (10), `pop()` removes the last item (40), and `remove(20)` deletes by value, leaving `[30]`." },
      { kind: 'predict', lang: 'python',
        code: md`
          people = [("ana", 30), ("bo", 25), ("cy", 30), ("di", 25)]
          people.sort(key=lambda p: p[1])
          print(people[0][0], people[1][0], people[2][0])
        `,
        options: ['bo di ana', 'di bo ana', 'bo di cy', 'ana cy bo'],
        answer: 0,
        explain: "Sorting by age puts the 25s first. The sort is stable, so among equal keys the original order is kept: bo before di, and ana before cy." },
      { kind: 'mcq', q: 'Which list operation is O(1) regardless of list size?',
        options: ['x in lst', 'lst.pop(0)', 'lst.append(x)', 'lst.insert(0, x)'],
        answer: 2,
        explain: "Appending writes at the end (amortised O(1)). `in` scans, and anything at the front shifts every other item, so those are O(n)." },
      { kind: 'fill', q: 'Write an expression for a 3x3 grid of zeros whose rows are independent lists.',
        accept: [
          '[[0] * 3 for _ in range(3)]', '[[0]*3 for _ in range(3)]',
          '[[0] * 3 for i in range(3)]', '[[0]*3 for i in range(3)]',
          '[[0, 0, 0] for _ in range(3)]', '[[0,0,0] for _ in range(3)]',
          '[[0, 0, 0] for i in range(3)]',
        ],
        explain: "The comprehension evaluates `[0] * 3` again on each pass, so each row is a new list. `[[0] * 3] * 3` would repeat one row three times." },
    ],
    exercise: { kind: 'exercise', id: 'py-lists-test', lang: 'python',
      prompt: md`
        Interview classic: write \`merge_sorted(a, b)\` that takes two lists **already sorted** ascending and returns a new sorted list with all items from both.

        - Run in O(len(a) + len(b)): walk both lists with two indexes. **Don't** call \`sort\`/\`sorted\`.
        - Keep duplicates.
        - Don't modify \`a\` or \`b\`.
      `,
      starter: md`
        def merge_sorted(a, b):
            for x in b:
                a.append(x)
            return a
      `,
      solution: md`
        def merge_sorted(a, b):
            out = []
            i = j = 0
            while i < len(a) and j < len(b):
                if a[i] <= b[j]:
                    out.append(a[i])
                    i += 1
                else:
                    out.append(b[j])
                    j += 1
            out.extend(a[i:])
            out.extend(b[j:])
            return out
      `,
      tests: [
        { name: 'interleaved', code: 'assert merge_sorted([1, 4, 7], [2, 3, 9]) == [1, 2, 3, 4, 7, 9]' },
        { name: 'duplicates kept', code: 'assert merge_sorted([1, 2, 2], [2, 3]) == [1, 2, 2, 2, 3]' },
        { name: 'one empty', code: md`
          assert merge_sorted([], [1, 2]) == [1, 2]
          assert merge_sorted([5], []) == [5]
        ` },
        { name: 'both empty', code: 'assert merge_sorted([], []) == []' },
        { name: 'all of a before b', code: 'assert merge_sorted([1, 2], [8, 9, 10]) == [1, 2, 8, 9, 10]' },
        { name: 'negatives', code: 'assert merge_sorted([-5, 0], [-7, -1, 3]) == [-7, -5, -1, 0, 3]' },
        { name: 'inputs not modified', code: md`
          a, b = [1, 3], [2]
          merge_sorted(a, b)
          assert a == [1, 3] and b == [2], f"inputs changed: {a}, {b}"
        ` },
      ],
      hints: [
        'Keep an index into each list. At every step, the smallest remaining item is at the front of one of them.',
        'While both indexes are in range, append the smaller of a[i] and b[j] and advance that index.',
        'When one list runs out, the rest of the other is already sorted: extend with `a[i:]` and `b[j:]`.',
      ] },
  },
};

export default lesson;
