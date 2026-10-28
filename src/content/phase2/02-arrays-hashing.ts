import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-arrays-hashing',
  title: 'Arrays and hashing',
  minutes: 17,
  summary:
    'Frequency maps with Counter, the seen-set, complement lookups, grouping by a canonical key, and prefix sums: the patterns behind most O(n) array solutions.',
  blocks: [
    { kind: 'text', md: md`
      ## The hashing toolkit

      Most array problems have a brute force that compares every pair: O(n^2). Dicts and sets trade **O(n) extra memory** for **O(1) average lookups**, which usually brings the answer down to O(n).

      This lesson's patterns:

      - **frequency map**: count each value
      - **seen set**: have I met this value before?
      - **complement lookup**: is the partner I need already here?
      - **group by key**: bucket items under a canonical key
      - **prefix sums**: precompute running totals, then answer range sums in O(1)
    ` },
    { kind: 'text', md: md`
      ## Counter: a frequency map in one line

      \`collections.Counter\` is a dict subclass built for counting. Pass it any iterable.

      - \`c[x]\` is the count. A **missing key gives 0**, and reading it does not insert it.
      - \`c.most_common(k)\` returns the k biggest \`(item, count)\` pairs; ties keep first-seen order.
      - Two Counters are equal when every count matches.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import Counter
        c = Counter("mississippi")
        print(c["s"], c["z"], len(c))
        print(c.most_common(2))
      `,
      options: [
        "4 0 4\n[('i', 4), ('s', 4)]",
        "4 0 5\n[('i', 4), ('s', 4)]",
        "4 0 4\n[('s', 4), ('i', 4)]",
        "4 None 4\n[('i', 4), ('s', 4)]",
      ],
      answer: 0,
      explain: "m:1, i:4, s:4, p:2, so 4 distinct keys. `c[\"z\"]` returns 0 without adding `z` (unlike a `defaultdict`, which would insert it), so `len(c)` stays 4. `i` and `s` tie at 4, and ties keep first-seen order: `i` appears first." },

    { kind: 'text', md: md`
      ## Comparing counts

      Two strings are anagrams exactly when their letter counts match: \`Counter(a) == Counter(b)\`. That's O(n), versus O(n log n) for \`sorted(a) == sorted(b)\` (242. Valid Anagram).

      Subtracting Counters keeps only **positive** counts, which answers "what am I still missing?" (383. Ransom Note).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import Counter
        need = Counter("aab")
        have = Counter("abc")
        print(need - have)
        print(have - need)
        print(not (need - have))
      `,
      options: [
        "Counter({'a': 1})\nCounter({'c': 1})\nFalse",
        "Counter({'a': 1, 'b': 0})\nCounter({'c': 1})\nFalse",
        "Counter({'a': 1})\nCounter({'c': 1, 'a': -1})\nFalse",
        "Counter({'a': 1})\nCounter({'c': 1})\nTrue",
      ],
      answer: 0,
      explain: "`need - have` is a:2-1=1, b:1-1=0 (dropped). `have - need` keeps only c:1; the would-be a:-1 is dropped too, because subtraction discards counts <= 0. A non-empty Counter is truthy, so `not` gives False: we can't build \"aab\" from \"abc\"." },

    { kind: 'text', md: md`
      ## The seen set (and seen dict)

      When the question is "has this value appeared before?", keep a **set** as you scan. When you also need *where* it appeared, keep a **dict of value -> index**.

      219. Contains Duplicate II asks: are there two equal values at most k positions apart? Store each value's **latest** index; the nearest previous copy is the only one that matters.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def near_dup(nums, k):
            last = {}
            for i, x in enumerate(nums):
                if x in last and i - last[x] <= k:
                    return True
                last[x] = i
            return False

        print(near_dup([1, 2, 3, 1], 3), near_dup([1, 2, 3, 1], 2))
        print(near_dup([1, 0, 1, 1], 1))
      `,
      options: ['True False\nTrue', 'True True\nTrue', 'True False\nFalse', 'False False\nTrue'],
      answer: 0,
      explain: "The 1s at indexes 0 and 3 are 3 apart: within k=3, not within k=2. In the last call the first match (0 and 2) is too far, but `last[1] = 2` overwrites the old index, so index 3 finds a gap of 1. Keeping the *first* index instead would wrongly return False." },

    { kind: 'text', md: md`
      ## Complement lookup

      Two Sum (1. Two Sum) from Phase 1: for each \`x\`, the partner you need is \`target - x\`; look it up among values you've already seen. One pass, O(n).

      The trigger: whenever you'd write a nested loop to *find a partner* for each item, work out what the partner must be and look it up instead.

      A counting twist: how many index pairs \`i < j\` sum to \`target\`? Keep counts of the values seen so far; each new \`x\` pairs with every earlier \`target - x\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def count_pairs(nums, target):
            seen = {}
            pairs = 0
            for x in nums:
                pairs += seen.get(target - x, 0)
                seen[x] = seen.get(x, 0) + 1
            return pairs

        print(count_pairs([1, 5, 3, 3, 3], 6))
      `,
      options: ['2', '3', '4', '7'],
      answer: 2,
      explain: "1+5 is one pair. The three 3s form 3 pairs (first+second, first+third, second+third): the second 3 finds one earlier 3, the third finds two. Total 4. Looking up *before* recording `x` stops a 3 from pairing with itself." },

    { kind: 'text', md: md`
      ## Group by a canonical key

      To group items that are "the same" in some sense, compute a **key** that's identical for all of them, then bucket with \`defaultdict(list)\`.

      Anagrams share their sorted letters: "eat", "tea" and "ate" all have the key "aet" (49. Group Anagrams). Keys must be hashable: \`"".join(sorted(w))\` (a str) or \`tuple(sorted(w))\` work; \`sorted(w)\` alone is a list and doesn't.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import defaultdict
        groups = defaultdict(list)
        words = ["eat", "tea", "tan", "ate", "nat", "bat"]
        for w in words:
            groups["".join(sorted(w))].append(w)
        print(list(groups.values()))
        print(sorted(groups))
      `,
      options: [
        "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]\n['abt', 'aet', 'ant']",
        "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]\n['aet', 'ant', 'abt']",
        "[['bat'], ['eat', 'tea', 'ate'], ['tan', 'nat']]\n['abt', 'aet', 'ant']",
        "[['eat'], ['tea'], ['tan'], ['ate'], ['nat'], ['bat']]\n['abt', 'aet', 'ant']",
      ],
      answer: 0,
      explain: "Groups keep insertion order (first appearance of each key), and each word joins its key's list in order. `sorted(groups)` sorts the **keys**: 'abt' < 'aet' < 'ant'." },
    { kind: 'mcq', q: 'Grouping n words, each up to k letters long, with the sorted-letters key costs...',
      options: ['O(n)', 'O(n log n)', 'O(n * k log k)', 'O(n^2 * k)'],
      answer: 2,
      explain: "Each word is sorted (O(k log k)) and the dict insert is O(1) on average (plus hashing the k-letter key), so n words cost O(n * k log k). A key of 26 letter counts, `tuple(counts)`, avoids sorting: O(n * k). Don't forget k: interviewers like to see every input dimension named." },

    { kind: 'text', md: md`
      ## Prefix sums

      To answer many "sum of \`nums[i:j]\`" questions, precompute running totals once, with a leading 0:

      \`prefix[0] = 0\` and \`prefix[i + 1] = prefix[i] + nums[i]\`

      Then \`sum(nums[i:j]) == prefix[j] - prefix[i]\`: O(1) per query after O(n) setup. The leading 0 means a range starting at index 0 needs no special case.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [3, -1, 4, 1, 5]
        prefix = [0]
        for x in nums:
            prefix.append(prefix[-1] + x)
        print(prefix)
        print(prefix[4] - prefix[1], sum(nums[1:4]))
      `,
      options: [
        '[0, 3, 2, 6, 7, 12]\n4 4',
        '[3, 2, 6, 7, 12]\n4 4',
        '[0, 3, 2, 6, 7, 12]\n5 4',
        '[0, 3, 2, 6, 7, 12]\n4 5',
      ],
      answer: 0,
      explain: "prefix has n + 1 entries: prefix[i] is the sum of the first i numbers. prefix[4] - prefix[1] = 7 - 3 = 4, the sum of indexes 1, 2, 3 (-1 + 4 + 1) - exactly the half-open slice `nums[1:4]`." },

    { kind: 'text', md: md`
      ## Prefix sums + a hash map

      How many subarrays sum to k? The subarray from i to j-1 sums to k exactly when \`prefix[j] - prefix[i] == k\`, i.e. when some *earlier* prefix equals \`prefix[j] - k\`.

      That's complement lookup again, on running totals: keep a dict counting the prefix sums seen so far, starting with \`{0: 1}\`. It's O(n), and unlike the sliding window (lesson 4) it works with **negative** numbers. (Related practice: 238. Product of Array Except Self, built from prefix and suffix products.)
    ` },
    { kind: 'mcq', q: 'In that technique, why does the dict of prefix-sum counts start as `{0: 1}`?',
      options: [
        'To avoid a KeyError on the first lookup',
        'So subarrays that start at index 0 are counted: their "earlier prefix" is the empty prefix, whose sum is 0',
        'Python dicts must start with at least one key',
        'It only matters when the numbers are negative',
      ],
      answer: 1,
      explain: "A subarray from index 0 to j has sum prefix[j+1] - prefix[0], and prefix[0] is the empty prefix with sum 0. Without `{0: 1}` those subarrays are silently missed. (KeyError is avoided by `.get(key, 0)`, a separate concern.)" },

    { kind: 'exercise', id: 'p2-arrays-hashing-ex', lang: 'python',
      prompt: md`
        **Group anagrams** (practise it as 49. Group Anagrams). You're building a word-game helper. Write \`group_anagrams(words)\` that returns a list of groups, each group holding words that are anagrams of each other.

        - Keep words inside a group in their original order, and order the groups by where their first word appeared.
        - Words are lowercase; the empty string is a valid word. Repeated words stay repeated.
        - Aim for O(n * k log k) for n words of length up to k.

        \`["stop", "pots", "cat", "tops", "act", "dog"]\` -> \`[["stop", "pots", "tops"], ["cat", "act"], ["dog"]]\`
      `,
      starter: md`
        def group_anagrams(words):
            groups = []
            return groups
      `,
      solution: md`
        from collections import defaultdict

        def group_anagrams(words):
            groups = defaultdict(list)
            for w in words:
                groups["".join(sorted(w))].append(w)
            return list(groups.values())
      `,
      tests: [
        { name: 'example', code: md`
          r = group_anagrams(["stop", "pots", "cat", "tops", "act", "dog"])
          assert r == [["stop", "pots", "tops"], ["cat", "act"], ["dog"]], f"got {r}"
        ` },
        { name: 'empty list', code: 'assert group_anagrams([]) == [], f"got {group_anagrams([])}"' },
        { name: 'single word', code: 'assert group_anagrams(["solo"]) == [["solo"]]' },
        { name: 'repeated words stay in their group', code: md`
          r = group_anagrams(["ab", "ba", "ab"])
          assert r == [["ab", "ba", "ab"]], f"got {r}"
        ` },
        { name: 'same letters, different counts are not anagrams', code: md`
          r = group_anagrams(["aab", "abb", "ab"])
          assert r == [["aab"], ["abb"], ["ab"]], f"got {r}"
        ` },
        { name: 'empty strings group together', code: md`
          r = group_anagrams(["", "b", ""])
          assert r == [["", ""], ["b"]], f"got {r}"
        ` },
        { name: 'groups ordered by first appearance', code: md`
          r = group_anagrams(["z", "y", "z", "x"])
          assert r == [["z", "z"], ["y"], ["x"]], f"got {r}"
        ` },
        { name: 'does not modify the input', code: md`
          data = ["tea", "eat"]
          group_anagrams(data)
          assert data == ["tea", "eat"], "input was modified"
        ` },
      ],
      hints: [
        'Anagrams become identical when you sort their letters. Use that as a dict key.',
        'A list cannot be a dict key: turn the sorted letters into a string with "".join(...) or into a tuple.',
        'Append each word to its key\'s list (defaultdict(list) or setdefault). Dicts keep insertion order, so list(groups.values()) is already in first-appearance order.',
      ] },
  ],
  cards: [
    { front: 'Counter: what does `c[missing]` return?', back: '0, and the key is NOT inserted (a defaultdict would insert it).' },
    { front: 'O(n) anagram check for strings a and b?', back: '`Counter(a) == Counter(b)`. Sorting both is O(n log n).' },
    { front: 'The complement-lookup pattern?', back: 'For each x, compute the partner it needs (e.g. target - x) and check a dict/set of what you have already seen: O(n) instead of a nested loop.' },
    { front: 'The group-by-key pattern?', back: 'Compute a canonical, hashable key per item (e.g. `"".join(sorted(word))`) and append the item to `defaultdict(list)[key]`.' },
    { front: 'Prefix sums: sum(nums[i:j]) = ?', back: '`prefix[j] - prefix[i]`, where prefix[0] = 0 and prefix[k + 1] = prefix[k] + nums[k].' },
    { front: 'Count subarrays that sum to k (with negatives)?', back: 'Running total s; add counts[s - k] to the answer, then counts[s] += 1. Start with counts = {0: 1}. O(n).' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import Counter
          a = Counter("listen")
          b = Counter("silent")
          c = Counter("enlists")
          print(a == b, a == c, c - a)
        `,
        options: [
          "True False Counter({'s': 1})",
          "True True Counter()",
          "True False Counter({'s': 2})",
          "False False Counter({'s': 1})",
        ],
        answer: 0,
        explain: "Counters compare counts, not order, so listen/silent are equal. \"enlists\" has one extra s (s:2), so it differs, and subtracting leaves exactly that extra letter." },
      { kind: 'predict', lang: 'python',
        code: md`
          groups = {}
          try:
              for w in ["ab", "ba"]:
                  groups.setdefault(sorted(w), []).append(w)
              print(groups)
          except TypeError as e:
              print("TypeError:", e)
        `,
        options: [
          "TypeError: unhashable type: 'list'",
          "{'ab': ['ab', 'ba']}",
          "{('a', 'b'): ['ab', 'ba']}",
          "{['a', 'b']: ['ab', 'ba']}",
        ],
        answer: 0,
        explain: "`sorted()` always returns a **list**, and lists can't be dict keys because they're mutable. Wrap it: `\"\".join(sorted(w))` or `tuple(sorted(w))`." },
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [2, 4, 6, 8]
          pre = [0]
          for x in nums:
              pre.append(pre[-1] + x)

          def range_sum(i, j):  # inclusive i..j
              return pre[j + 1] - pre[i]

          print(range_sum(1, 2), range_sum(0, 3), range_sum(3, 3))
        `,
        options: ['10 20 8', '4 12 0', '10 20 0', '6 20 8'],
        answer: 0,
        explain: "pre = [0, 2, 6, 12, 20]. An inclusive range i..j is the half-open slice [i, j+1), so it's pre[j+1] - pre[i]: 12 - 2 = 10, 20 - 0 = 20, 20 - 12 = 8. Forgetting the +1 drops the last element (the 4 12 0 option)." },
      { kind: 'predict', lang: 'python',
        code: md`
          def count_pairs(nums, target):
              seen = {}
              pairs = 0
              for x in nums:
                  pairs += seen.get(target - x, 0)
                  seen[x] = seen.get(x, 0) + 1
              return pairs

          print(count_pairs([0, 0, 0], 0), count_pairs([-2, 2, 2], 0))
        `,
        options: ['3 2', '6 2', '3 1', '9 4'],
        answer: 0,
        explain: "Three zeros make 3 pairs (each new zero pairs with every earlier one: 0 + 1 + 2). -2 pairs with each 2: 2 pairs; the two 2s don't pair with each other because 2 + 2 != 0. Looking up before recording means no element pairs with itself." },
      { kind: 'mcq', q: 'Which of these is NOT naturally solved in O(n) with a dict or set?',
        options: [
          'Does any value appear twice?',
          'Do two strings use exactly the same letters?',
          'What is the median value?',
          'Which two numbers add up to a target?',
        ],
        answer: 2,
        explain: "Hashing answers *equality* questions (seen it? how many? partner present?) but forgets *order*. The median needs values in sorted order: sort (O(n log n)) or use a selection algorithm or heaps. Spotting \"needs order\" vs \"needs equality\" helps you pick the tool." },
      { kind: 'mcq', q: 'Time complexity of `has_pair` for n numbers?',
        code: md`
          def has_pair(nums, target):
              for i, x in enumerate(nums):
                  if target - x in nums[i + 1:]:
                      return True
              return False
        `,
        lang: 'python',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(1) per check, so O(n)'],
        answer: 2,
        explain: "Each iteration slices (a copy of up to n items) and scans it with `in`: O(n) per step, O(n^2) overall. It looks like a single loop, but the slice and the list `in` are hidden loops. A seen-set makes it O(n)." },
      { kind: 'predict', lang: 'python',
        code: md`
          def same_shape(a, b):
              m = {}
              for x, y in zip(a, b):
                  if m.setdefault(x, y) != y:
                      return False
              return len(a) == len(b)

          print(same_shape("egg", "add"), same_shape("foo", "bar"),
                same_shape("ab", "cc"))
        `,
        options: ['True False True', 'True False False', 'True True True', 'False False True'],
        answer: 0,
        explain: "egg/add maps consistently; in foo/bar, o maps to a then must map to r: False. But ab/cc returns True: a->c and b->c are both allowed because the map only checks one direction. 205. Isomorphic Strings needs a one-to-one mapping, so you must also check y -> x with a second dict." },
      { kind: 'fill', q: 'With `from collections import Counter` done, type an O(n) expression that is True when strings `a` and `b` are anagrams:',
        accept: ['Counter(a) == Counter(b)', 'Counter(a)==Counter(b)', 'Counter(b) == Counter(a)', 'Counter(b)==Counter(a)'],
        explain: "Building each Counter is one pass, and comparing them is O(number of distinct letters). `sorted(a) == sorted(b)` also works, but it's O(n log n)." },
    ],
    exercise: { kind: 'exercise', id: 'p2-arrays-hashing-test', lang: 'python',
      prompt: md`
        **Count subarrays with sum k** (a classic follow-up you'll meet in interviews; the Top 150 practises the prefix idea in 238. Product of Array Except Self).

        Write \`count_subarrays(nums, k)\` returning how many **contiguous, non-empty** subarrays sum to exactly \`k\`. Numbers may be negative or zero, so a sliding window can't work.

        The starter is a sliding-window attempt that is only correct for positive numbers. Replace it with an **O(n)** prefix-sum + dict solution.
      `,
      starter: md`
        def count_subarrays(nums, k):
            count = left = total = 0
            for right, x in enumerate(nums):
                total += x
                while total > k and left <= right:
                    total -= nums[left]
                    left += 1
                if total == k:
                    count += 1
            return count
      `,
      solution: md`
        def count_subarrays(nums, k):
            seen = {0: 1}  # prefix sum -> how many times seen
            total = count = 0
            for x in nums:
                total += x
                count += seen.get(total - k, 0)
                seen[total] = seen.get(total, 0) + 1
            return count
      `,
      tests: [
        { name: 'small positive example', code: 'assert count_subarrays([1, 1, 1], 2) == 2, f"got {count_subarrays([1, 1, 1], 2)}"' },
        { name: 'single element and pair both count', code: 'assert count_subarrays([1, 2, 3], 3) == 2, f"got {count_subarrays([1, 2, 3], 3)}"' },
        { name: 'empty list has no subarrays', code: 'assert count_subarrays([], 0) == 0, f"got {count_subarrays([], 0)}"' },
        { name: 'single element', code: md`
          assert count_subarrays([5], 5) == 1
          assert count_subarrays([5], 1) == 0
        ` },
        { name: 'zeros', code: 'assert count_subarrays([0, 0, 0], 0) == 6, f"got {count_subarrays([0, 0, 0], 0)}"' },
        { name: 'negatives cancel out', code: 'assert count_subarrays([1, -1, 1, -1], 0) == 4, f"got {count_subarrays([1, -1, 1, -1], 0)}"' },
        { name: 'negative target', code: 'assert count_subarrays([-1, -1, 1], -1) == 3, f"got {count_subarrays([-1, -1, 1], -1)}"' },
        { name: 'mixed values', code: 'assert count_subarrays([3, 4, 7, 2, -3, 1, 4, 2], 7) == 4, f"got {count_subarrays([3, 4, 7, 2, -3, 1, 4, 2], 7)}"' },
      ],
      hints: [
        'sum(nums[i:j]) == prefix[j] - prefix[i]. For each end position, how many EARLIER prefixes equal current_prefix - k?',
        'Keep a running total and a dict counting how often each prefix sum has appeared. Start it as {0: 1} for the empty prefix.',
        'For each x: total += x; count += seen.get(total - k, 0); then record total in seen. Look up before you record.',
      ] },
  },
};

export default lesson;
