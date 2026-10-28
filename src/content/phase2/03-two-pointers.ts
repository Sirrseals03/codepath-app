import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p2-two-pointers',
  title: 'Two pointers',
  minutes: 15,
  summary:
    'Walk a sequence with two indexes: opposite ends for palindromes and sorted pair sums, reader/writer for in-place compaction, and why it stays O(n).',
  blocks: [
    { kind: 'text', md: md`
      ## Two indexes, one pass

      Two pointers means walking a sequence with **two indexes** at once. Two shapes cover most problems:

      - **Opposite ends**: \`lo\` starts at the front, \`hi\` at the back, and they move toward each other.
      - **Same direction**: a fast \`read\` index visits everything while a slow \`write\` index marks where the next kept item goes.

      Pointers only move forward (or inward), never back, so the work is O(n) with O(1) extra space. The simplest example: reversing a list in place.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        a = [1, 2, 3, 4, 5]
        lo, hi = 0, len(a) - 1
        swaps = 0
        while lo < hi:
            a[lo], a[hi] = a[hi], a[lo]
            lo += 1
            hi -= 1
            swaps += 1
        print(a, swaps, lo, hi)
      `,
      options: [
        '[5, 4, 3, 2, 1] 2 2 2',
        '[5, 4, 3, 2, 1] 3 3 1',
        '[5, 2, 3, 4, 1] 1 1 3',
        '[5, 4, 3, 2, 1] 5 5 -1',
      ],
      answer: 0,
      explain: "Two swaps (1<->5, 2<->4) and the pointers meet at the middle, index 2, which stays put. `lo < hi` stops exactly there. With `lo <= hi` you'd do one pointless self-swap; in other problems, comparing an element with itself is a real bug." },

    { kind: 'text', md: md`
      ## Palindromes from both ends

      A palindrome reads the same both ways, so compare the two ends and move inward.

      125. Valid Palindrome adds a twist: ignore anything that isn't a letter or digit, and ignore case. Skipping junk as you go (instead of building a cleaned copy) keeps the extra space at O(1).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def is_pal(s):
            lo, hi = 0, len(s) - 1
            while lo < hi:
                if not s[lo].isalnum():
                    lo += 1
                elif not s[hi].isalnum():
                    hi -= 1
                elif s[lo].lower() != s[hi].lower():
                    return False
                else:
                    lo += 1
                    hi -= 1
            return True
        print(is_pal("Was it a car or a cat I saw?"),
              is_pal("0P"), is_pal(" .,"))
      `,
      options: ['True False True', 'True True True', 'True False False', 'False False True'],
      answer: 0,
      explain: "Spaces and `?` are skipped, so the first is a palindrome. \"0P\" compares '0' with 'p': digits count as characters, so False (a classic trap). \" .,\" has nothing left after skipping junk, and an empty string reads the same both ways: True." },

    { kind: 'text', md: md`
      ## Pair sum in a sorted array

      167. Two Sum II gives you a **sorted** list. Put \`lo\` on the smallest value and \`hi\` on the largest:

      - sum too small -> \`lo += 1\` (the only way to make it bigger)
      - sum too big -> \`hi -= 1\`
      - equal -> done

      Why is it safe to throw \`nums[lo]\` away when the sum is too small? It was paired with the **largest** remaining value and still fell short, so it can't reach the target with anything. Each step discards one element: O(n) time, O(1) space - beating the hash map on memory.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def pair_sum(nums, target):
            lo, hi = 0, len(nums) - 1
            while lo < hi:
                s = nums[lo] + nums[hi]
                print(lo, hi, s)
                if s == target:
                    return [lo, hi]
                if s < target:
                    lo += 1
                else:
                    hi -= 1
            return None

        print(pair_sum([1, 3, 4, 6, 9], 9))
      `,
      options: [
        '0 4 10\n0 3 7\n1 3 9\n[1, 3]',
        '0 4 10\n1 4 12\n[1, 3]',
        '0 4 10\n0 3 7\n[0, 3]',
        '0 4 10\n0 3 7\n1 3 9\nNone',
      ],
      answer: 0,
      explain: "1+9=10 is too big, so drop 9 (hi=3). 1+6=7 is too small, so drop 1 (lo=1). 3+6=9: found [1, 3]. Each step permanently rules out one value, so at most n-1 steps." },
    { kind: 'mcq', q: 'In sorted pair sum, `nums[lo] + nums[hi] > target`. Why is `hi -= 1` safe?',
      options: [
        'Even with the smallest remaining value, nums[hi] overshoots, so nums[hi] cannot be in any answer',
        'Because hi is always the larger index',
        'It is not safe: we should also try lo += 1 to avoid skipping the answer',
        'Because the values are all distinct',
      ],
      answer: 0,
      explain: "nums[lo] is the smallest value still in play, so every other partner for nums[hi] gives an even bigger sum. That proof - 'this element can't be part of any answer' - is what makes discarding correct, and it only works because the list is sorted. Duplicates are fine." },

    { kind: 'text', md: md`
      ## Same direction: reader and writer

      To filter a list **in place** (27. Remove Element, 26. Remove Duplicates from Sorted Array), move two indexes the same way:

      - \`read\` visits every item;
      - \`write\` is where the next item you keep goes.

      Keep an item -> copy it to \`nums[write]\` and advance \`write\`. At the end, \`nums[:write]\` holds the kept items in order, and \`write\` is how many there are.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        nums = [3, 2, 2, 3, 4]
        write = 0
        for read in range(len(nums)):
            if nums[read] != 3:
                nums[write] = nums[read]
                write += 1
        print(write, nums[:write], nums)
      `,
      options: [
        '3 [2, 2, 4] [2, 2, 4, 3, 4]',
        '3 [2, 2, 4] [2, 2, 4]',
        '3 [2, 2, 4] [3, 2, 2, 3, 4]',
        '2 [2, 2] [2, 2, 4, 3, 4]',
      ],
      answer: 0,
      explain: "The three kept values are copied to the front. The tail still holds leftovers (3, 4): the list never shrank, and the contract only promises the first `write` items. That's why these functions return a count instead of a new list." },

    { kind: 'text', md: md`
      ## Why O(n) and not O(n^2)?

      A \`while\` loop with two indexes can look expensive. Count **pointer moves** instead of iterations: every iteration moves at least one pointer, no pointer ever moves back, and each moves at most n times. At most 2n iterations: O(n).

      The O(n^2) trap is deleting as you go: \`nums.pop(i)\` or \`del nums[i]\` shifts everything after \`i\`, every single time.
    ` },
    { kind: 'mcq', q: "What's the worst-case time complexity for a list of n items?",
      code: md`
        def remove_all(nums, val):
            i = 0
            while i < len(nums):
                if nums[i] == val:
                    nums.pop(i)
                else:
                    i += 1
      `,
      lang: 'python',
      options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(1)'],
      answer: 2,
      explain: "If every item equals `val`, each `pop(i)` shifts up to n items left: n + (n-1) + ... = O(n^2). The reader/writer version touches each item once: O(n). Same result, very different cost on a million items." },

    { kind: 'text', md: md`
      ## Two sequences, two pointers

      Pointers can also walk two different sequences. 392. Is Subsequence: does \`s\` appear inside \`t\` in order (not necessarily adjacent)? Move through \`t\` one character at a time, and advance the pointer into \`s\` only on a match.

      88. Merge Sorted Array uses the same idea: one pointer per list, always taking the next item in order.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def is_subseq(s, t):
            i = 0
            for ch in t:
                if i < len(s) and s[i] == ch:
                    i += 1
            return i == len(s)

        print(is_subseq("ace", "abcde"), is_subseq("aec", "abcde"),
              is_subseq("", "xyz"))
      `,
      options: ['True False True', 'True True True', 'True False False', 'False False True'],
      answer: 0,
      explain: "\"ace\" matches a, c, e in order. \"aec\" needs a 'c' after the 'e', and there isn't one: order matters. The empty string is a subsequence of everything (i starts at len(s) = 0). O(len(t)) time, O(1) space." },

    { kind: 'exercise', id: 'p2-two-pointers-ex', lang: 'python',
      prompt: md`
        **Compact a sorted list in place** (practise it as 26. Remove Duplicates from Sorted Array).

        Your app keeps a huge sorted list of user IDs and must drop repeats without allocating a new list. Write \`dedupe_sorted(nums)\` that:

        - rearranges \`nums\` **in place** so its first k items are the distinct values in increasing order,
        - returns k (whatever is left after index k doesn't matter),
        - runs in O(n) time with O(1) extra space: no \`set()\`, no new list.
      `,
      starter: md`
        def dedupe_sorted(nums):
            k = 0
            # your reader/writer loop here
            return k
      `,
      solution: md`
        def dedupe_sorted(nums):
            if not nums:
                return 0
            write = 1  # nums[:write] is the deduped prefix
            for read in range(1, len(nums)):
                if nums[read] != nums[write - 1]:
                    nums[write] = nums[read]
                    write += 1
            return write
      `,
      tests: [
        { name: 'small example', code: md`
          data = [1, 1, 2]
          k = dedupe_sorted(data)
          assert k == 2 and data[:k] == [1, 2], f"k={k}, data={data}"
        ` },
        { name: 'longer list with runs', code: md`
          data = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4]
          k = dedupe_sorted(data)
          assert k == 5 and data[:k] == [0, 1, 2, 3, 4], f"k={k}, data={data}"
        ` },
        { name: 'empty list', code: 'assert dedupe_sorted([]) == 0' },
        { name: 'single item', code: md`
          data = [7]
          k = dedupe_sorted(data)
          assert k == 1 and data[:k] == [7], f"k={k}, data={data}"
        ` },
        { name: 'all the same value', code: md`
          data = [4, 4, 4, 4]
          k = dedupe_sorted(data)
          assert k == 1 and data[:k] == [4], f"k={k}, data={data}"
        ` },
        { name: 'no duplicates', code: md`
          data = [1, 2, 3]
          k = dedupe_sorted(data)
          assert k == 3 and data == [1, 2, 3], f"k={k}, data={data}"
        ` },
        { name: 'negatives', code: md`
          data = [-3, -3, -1, 0, 0, 4]
          k = dedupe_sorted(data)
          assert k == 4 and data[:k] == [-3, -1, 0, 4], f"k={k}, data={data}"
        ` },
        { name: 'changes the caller\'s list and returns an int', code: md`
          data = [2, 2, 5, 5, 9]
          k = dedupe_sorted(data)
          assert isinstance(k, int), "return the count k, not a list"
          assert data[:3] == [2, 5, 9], f"the caller's list was not updated: {data}"
        ` },
      ],
      hints: [
        'The list is sorted, so duplicates sit next to each other. A value is new if it differs from the last value you kept.',
        'Let `write` be the length of the kept prefix. The first item is always kept, so start write at 1 and scan read from 1 to the end.',
        'If nums[read] != nums[write - 1]: copy it to nums[write] and increase write. Return write.',
      ] },
  ],
  cards: [
    { front: 'The two shapes of two pointers?', back: 'Opposite ends (lo/hi moving inward: palindromes, sorted pair sum) and same direction (read/write: in-place filtering and compaction).' },
    { front: 'Sorted pair sum: the sum is too small. Which pointer moves and why?', back: '`lo += 1`. nums[lo] fell short even with the largest remaining value, so it cannot be in any answer.' },
    { front: 'Why is a two-pointer scan O(n)?', back: 'Every step moves a pointer, pointers never move back, and each can move at most n times: at most 2n steps.' },
    { front: 'The reader/writer pattern?', back: '`read` scans every item; to keep one: `nums[write] = nums[read]; write += 1`. Return `write`. O(n) time, O(1) space.' },
    { front: 'Why not `nums.pop(i)` while scanning?', back: 'Each pop shifts everything after i: O(n) per removal, O(n^2) total.' },
    { front: 'Valid palindrome with punctuation?', back: 'lo/hi from both ends; skip characters where `not ch.isalnum()`; compare `.lower()`; loop while lo < hi.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [1, 1, 1, 2, 2, 3]
          w = 0
          for x in nums:
              if w < 2 or x != nums[w - 2]:
                  nums[w] = x
                  w += 1
          print(w, nums[:w])
        `,
        options: ['5 [1, 1, 2, 2, 3]', '3 [1, 2, 3]', '6 [1, 1, 1, 2, 2, 3]', '4 [1, 1, 2, 3]'],
        answer: 0,
        explain: "This is 80. Remove Duplicates from Sorted Array II: keep each value at most twice. Comparing with `nums[w - 2]` (the item two slots back in the *kept* prefix) blocks a third copy. The third 1 is skipped; both 2s and the 3 are kept." },
      { kind: 'mcq', q: 'In 11. Container With Most Water, area = (hi - lo) * min(h[lo], h[hi]). After recording the area you move the pointer at the SHORTER line. Why?',
        options: [
          'Moving the taller line can never help: the width shrinks and the height is still capped by the shorter line',
          'The shorter line is always on the left',
          'To keep the code symmetric',
          'Either pointer works; the final answer is the same',
        ],
        answer: 0,
        explain: "Every container that keeps the shorter line and a closer partner is narrower and no taller, so the shorter line has already given its best area: discard it. Same proof shape as sorted pair sum - rule out one element per step - which is why it's O(n)." },
      { kind: 'mcq', q: 'You run the opposite-ends pair-sum scan on an UNSORTED list. What happens?',
        options: [
          'It works the same; sorting only affects speed',
          'It can miss valid pairs: "this element can\'t be in any answer" needs sorted order. Sort first (O(n log n), losing original indexes) or use a dict (O(n))',
          'It works if both pointers start at index 0',
          'It raises an error',
        ],
        answer: 1,
        explain: "Moving lo when the sum is too small assumes the next value is bigger. Without sorting that's false, so pairs get skipped silently - no error, just wrong answers. That's why 1. Two Sum (unsorted, needs indexes) uses a hash map and 167 (sorted) uses two pointers." },
      { kind: 'predict', lang: 'python',
        code: md`
          def is_pal(s):
              lo, hi = 0, len(s)
              while lo < hi:
                  if s[lo] != s[hi]:
                      return False
                  lo += 1
                  hi -= 1
              return True

          print(is_pal(""))
          try:
              print(is_pal("abba"))
          except IndexError:
              print("IndexError")
        `,
        options: ['True\nIndexError', 'True\nTrue', 'IndexError\nIndexError', 'True\nFalse'],
        answer: 0,
        explain: "`hi = len(s)` is one past the last index. The empty string never enters the loop, so it 'works' - which is how this bug hides from weak tests. For \"abba\", `s[4]` raises IndexError. The last valid index is `len(s) - 1`." },
      { kind: 'mcq', q: '15. 3Sum: sort, then for each i run sorted pair sum on the rest. Time complexity?',
        options: ['O(n log n)', 'O(n^2)', 'O(n^2 log n)', 'O(n^3)'],
        answer: 1,
        explain: "Sorting is O(n log n). Then n choices of i, each with an O(n) two-pointer scan: O(n^2), which dominates. The brute force (three nested loops) is O(n^3)." },
      { kind: 'predict', lang: 'python',
        code: md`
          a = [1, 4, 7, 0, 0]
          b = [2, 5]
          i, j, k = 2, 1, 4
          while j >= 0:
              if i >= 0 and a[i] > b[j]:
                  a[k] = a[i]
                  i -= 1
              else:
                  a[k] = b[j]
                  j -= 1
              k -= 1
          print(a, i, k)
        `,
        options: [
          '[1, 2, 4, 5, 7] 0 0',
          '[1, 2, 4, 5, 7] -1 -1',
          '[1, 4, 7, 2, 5] 2 4',
          '[2, 5, 1, 4, 7] 0 0',
        ],
        answer: 0,
        explain: "This is 88. Merge Sorted Array: fill from the back, always placing the larger of the two tails. Writing into the free slots at the end never overwrites an unread value. When b runs out, a's remaining items (just the 1) are already in place, so i stops at 0." },
      { kind: 'predict', lang: 'python',
        code: md`
          nums = [0, 1, 0, 3, 12]
          w = 0
          for r in range(len(nums)):
              if nums[r] != 0:
                  nums[w], nums[r] = nums[r], nums[w]
                  w += 1
          print(nums)
        `,
        options: ['[1, 3, 12, 0, 0]', '[1, 3, 12, 3, 12]', '[0, 0, 1, 3, 12]', '[1, 0, 3, 12, 0]'],
        answer: 0,
        explain: "Swapping instead of copying moves the kept items forward *and* pushes the zeros back, so no values are lost. The copy-only version would leave stale leftovers ([1, 3, 12, 3, 12]). Still one pass: O(n) time, O(1) space." },
      { kind: 'fill', q: 'Sorted pair sum: `nums[lo] + nums[hi] > target`. Type the pointer update:',
        accept: ['hi -= 1', 'hi-=1', 'hi = hi - 1', 'hi=hi-1'],
        explain: "The sum is too big, and only lowering the larger value can shrink it: move hi left. nums[hi] overshoots even with the smallest partner, so it's safely discarded." },
    ],
    exercise: { kind: 'exercise', id: 'p2-two-pointers-test', lang: 'python',
      prompt: md`
        **Triplets that sum to zero** (practise it as 15. 3Sum).

        Write \`three_sum(nums)\` returning every **unique** triplet \`[a, b, c]\` of values taken from three different positions with \`a + b + c == 0\`.

        - Each triplet is sorted (\`a <= b <= c\`) and the list of triplets is sorted.
        - No duplicate triplets, even when values repeat. Don't modify the input.
        - The starter is an O(n^3) triple loop that also produces duplicates. Aim for **O(n^2)**: sort, then run a sorted pair sum for each first value.
      `,
      starter: md`
        def three_sum(nums):
            out = []
            n = len(nums)
            for i in range(n):
                for j in range(i + 1, n):
                    for k in range(j + 1, n):
                        trio = [nums[i], nums[j], nums[k]]
                        if sum(trio) == 0:
                            out.append(sorted(trio))
            return out
      `,
      solution: md`
        def three_sum(nums):
            nums = sorted(nums)
            out = []
            n = len(nums)
            for i in range(n - 2):
                if i > 0 and nums[i] == nums[i - 1]:
                    continue  # same first value -> same triplets
                lo, hi = i + 1, n - 1
                while lo < hi:
                    s = nums[i] + nums[lo] + nums[hi]
                    if s < 0:
                        lo += 1
                    elif s > 0:
                        hi -= 1
                    else:
                        out.append([nums[i], nums[lo], nums[hi]])
                        lo += 1
                        while lo < hi and nums[lo] == nums[lo - 1]:
                            lo += 1
                        hi -= 1
            return out
      `,
      tests: [
        { name: 'example', code: md`
          r = three_sum([-2, 0, 1, 1, 2, -1])
          assert r == [[-2, 0, 2], [-2, 1, 1], [-1, 0, 1]], f"got {r}"
        ` },
        { name: 'empty and too short', code: md`
          assert three_sum([]) == []
          assert three_sum([0, 0]) == []
        ` },
        { name: 'all zeros give one triplet', code: 'assert three_sum([0, 0, 0, 0]) == [[0, 0, 0]], f"got {three_sum([0, 0, 0, 0])}"' },
        { name: 'no solution', code: md`
          assert three_sum([1, 2, 3]) == []
          assert three_sum([-3, -2, -1]) == []
        ` },
        { name: 'many repeated values', code: md`
          r = three_sum([-1, -1, -1, 2, 2, 2, 0, 1, 1])
          assert r == [[-1, -1, 2], [-1, 0, 1]], f"got {r}"
        ` },
        { name: 'wider mix', code: md`
          r = three_sum([-4, -1, -1, 0, 1, 2, 3])
          assert r == [[-4, 1, 3], [-1, -1, 2], [-1, 0, 1]], f"got {r}"
        ` },
        { name: 'does not modify the input', code: md`
          data = [3, -3, 0]
          three_sum(data)
          assert data == [3, -3, 0], "input was modified (sort a copy)"
        ` },
      ],
      hints: [
        'Sort a copy first. Fix the first value nums[i]; you now need a pair in nums[i+1:] summing to -nums[i]. That is sorted pair sum.',
        'Skip an i whose value equals the previous i\'s value, or you will generate the same triplets again.',
        'After recording a triplet, move lo forward past equal values and move hi down, then keep scanning for more pairs with the same i.',
      ] },
  },
};

export default lesson;
