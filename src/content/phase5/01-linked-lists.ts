import { md } from '../md';
import type { Lesson } from '../types';

// Shared by the exercises: a tiny ListNode plus build/to_list helpers.
const HELPERS = md`
  # --- provided helpers (keep them) ---
  class ListNode:
      def __init__(self, val=0, next=None):
          self.val = val
          self.next = next

  def build(values):
      head = None
      for v in reversed(values):
          head = ListNode(v, head)
      return head

  def to_list(head):
      out = []
      while head:
          out.append(head.val)
          head = head.next
          if len(out) > 10_000:
              raise ValueError("too long - is there a cycle?")
      return out
  # -------------------------------------
`;

const lesson: Lesson = {
  id: 'p5-linked-lists',
  title: 'Linked lists',
  minutes: 18,
  summary:
    'Nodes and references, traversal costs, the dummy head trick, in-place reversal, fast/slow pointers for cycles and middles, and merging sorted lists.',
  blocks: [
    { kind: 'text', md: md`
      ## Nodes and arrows

      A linked list is a chain of small **node** objects. Each node holds a value and a **reference** - an arrow - to the next node; the last one points at \`None\`. The "list" itself is just a reference to the first node, the **head**.

      A Python \`list\` is one contiguous array, so \`a[k]\` is O(1). A linked list has no index: reaching node k means following k arrows.
    ` },
    { kind: 'code', lang: 'text', code: md`
      head
       |
       v
      +---+---+    +---+---+    +---+------+
      | 1 | o-+--->| 2 | o-+--->| 3 | None |
      +---+---+    +---+---+    +---+------+
       val next
    ` },
    { kind: 'code', lang: 'python', code: md`
      class ListNode:
          def __init__(self, val=0, next=None):
              self.val = val
              self.next = next

      def build(values):        # [1, 2, 3] -> 1->2->3
          head = None
          for v in reversed(values):
              head = ListNode(v, head)   # prepend: O(1)
          return head

      def to_list(head):        # 1->2->3 -> [1, 2, 3]
          out = []
          while head:
              out.append(head.val)
              head = head.next
          return out

      print(to_list(build([1, 2, 3])))
    ` },
    { kind: 'text', md: md`
      ## Variables are arrows too

      \`cur = head\` copies the arrow, not the node. So there are two very different moves:

      - \`cur = cur.next\` moves **your** arrow. The list is untouched.
      - \`cur.next = x\` rewires the **list**. Everything that can reach that node sees the change.

      Most linked-list bugs mix these up. Draw boxes and arrows - interviewers expect you to.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class ListNode:
            def __init__(self, val=0, next=None):
                self.val, self.next = val, next

        c = ListNode(3)
        b = ListNode(2, c)
        a = ListNode(1, b)
        cur = a
        cur = cur.next
        cur.val = 20
        b.next = None
        print(a.val, a.next.val, a.next.next)
      `,
      options: ['1 20 None', '20 2 None', '1 2 3', '1 20 3'],
      answer: 0,
      explain:
        '`cur = cur.next` only moves the local arrow, so `a` still starts the list. `cur` now points at node `b`, so `cur.val = 20` changes that shared node. `b.next = None` rewires the list itself and cuts node 3 off.' },

    { kind: 'text', md: md`
      ## Traversal and costs

      The traversal loop is \`while cur: ...; cur = cur.next\`. Know these costs cold:

      | Operation | Linked list | Python list |
      |---|---|---|
      | Read the k-th item | O(k) | O(1) |
      | Insert/delete at the front | O(1) | O(n) |
      | Insert/delete after a node you hold | O(1) | O(n) |
      | Search for a value | O(n) | O(n) |

      The win is cheap rewiring once you hold a node. That's why 146. LRU Cache pairs a dict (find the node in O(1)) with a doubly linked list (move it in O(1)).
    ` },
    { kind: 'mcq', q: 'You need `cur` to stop ON the last node of a non-empty list, so you can append after it. Which loop?',
      options: [
        '`while cur: cur = cur.next`',
        '`while cur.next: cur = cur.next`',
        '`while cur.next.next: cur = cur.next`',
        '`for _ in range(len(head)): cur = cur.next`',
      ],
      answer: 1,
      explain:
        '`while cur` keeps going until `cur` is None - it walks off the end. `while cur.next` stops when there is no next node, i.e. on the last one (it crashes on an empty list, so check `head` first). `.next.next` stops one node early, and nodes have no `len`.' },

    { kind: 'text', md: md`
      ## The dummy head trick

      Deleting or inserting at the **head** is a special case: there's no previous node to rewire. Put a throwaway **dummy** (sentinel) node in front and every real node has a predecessor. At the end, return \`dummy.next\` - the real head, which may have changed.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def remove_all(head, target):
          dummy = ListNode(0, head)
          prev = dummy
          while prev.next:
              if prev.next.val == target:
                  prev.next = prev.next.next   # unlink
              else:
                  prev = prev.next   # advance only if kept
          return dummy.next
    ` },
    { kind: 'mcq', q: 'A teammate "simplifies" it so `prev` always advances. What does it return for 7 -> 7 -> 3 with target 7?',
      lang: 'python',
      code: md`
        def remove_all(head, target):
            dummy = ListNode(0, head)
            prev = dummy
            while prev.next:
                if prev.next.val == target:
                    prev.next = prev.next.next
                prev = prev.next        # always advances
            return dummy.next
      `,
      options: ['3', '7 -> 3', '7 -> 7 -> 3', 'None'],
      answer: 1,
      explain:
        'After unlinking the first 7, `prev.next` is the second 7 - but `prev` then steps onto it without checking it, so it survives. After a delete, the new `prev.next` is still unchecked: only advance when you keep a node. (On 3 -> 7 this version even crashes: `prev` becomes None.)' },

    { kind: 'text', md: md`
      ## Reversing in place

      Reversal is a building block for 92. Reverse Linked List II, 25. Reverse Nodes in k-Group and palindrome checks. Walk the list once with three arrows - \`prev\`, \`cur\`, \`nxt\` - and flip each \`next\` to point backwards:
    ` },
    { kind: 'code', lang: 'text', code: md`
      start:   None   1 -> 2 -> 3 -> None
               prev  cur
      step 1:  None <- 1    2 -> 3 -> None
                     prev  cur
      step 2:  None <- 1 <- 2    3 -> None
                          prev  cur
      step 3:  None <- 1 <- 2 <- 3    None
                               prev  cur
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class ListNode:
            def __init__(self, val=0, next=None):
                self.val, self.next = val, next

        def reverse(head):
            prev, cur = None, head
            while cur:
                nxt = cur.next        # 1. save the rest
                cur.next = prev       # 2. flip the arrow
                prev, cur = cur, nxt  # 3. step forward
            return prev

        head = ListNode(1, ListNode(2, ListNode(3)))
        new = reverse(head)
        print(new.val, new.next.val, head.val, head.next)
      `,
      options: ['3 2 1 None', '3 2 3 None', '3 2 1 2', '1 2 1 None'],
      answer: 0,
      explain:
        '`reverse` returns the old tail (3), which is now the head. `head` still names node 1 - the same object as before - and node 1 is now the *last* node, so its `next` is None. Reversal rewires nodes; it never creates or moves them. O(n) time, O(1) extra space.' },
    { kind: 'fill', q: 'In the reversal loop, which statement must run before `cur.next = prev`? (Type it exactly as in the code.)',
      accept: ['nxt = cur.next', 'nxt=cur.next'],
      explain:
        'Once you overwrite `cur.next`, the only arrow to the rest of the list is gone and those nodes are lost. Save it first. (A recursive reversal is shorter but uses O(n) call stack - and Python stops at about 1000 frames.)' },

    { kind: 'text', md: md`
      ## Fast and slow pointers

      Send two arrows down the list at different speeds: \`slow\` moves 1 node per step, \`fast\` moves 2.

      - **Middle**: when \`fast\` runs off the end, \`slow\` is halfway.
      - **Cycle** (141. Linked List Cycle): if the list loops back on itself, \`fast\` eventually laps \`slow\` and they land on the same node. If \`fast\` reaches None, there's no cycle. This is Floyd's algorithm.
      - **k-th from the end** (19. Remove Nth Node From End of List): give \`fast\` a k-node head start, then move both at the same speed.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def middle(head):
          slow = fast = head
          while fast and fast.next:
              slow = slow.next
              fast = fast.next.next
          return slow

      def has_cycle(head):
          slow = fast = head
          while fast and fast.next:
              slow = slow.next
              fast = fast.next.next
              if slow is fast:     # same node, not same value
                  return True
          return False
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class ListNode:
            def __init__(self, val=0, next=None):
                self.val, self.next = val, next

        def middle_val(head):
            slow = fast = head
            while fast and fast.next:
                slow = slow.next
                fast = fast.next.next
            return slow.val

        def build(n):              # 1 -> 2 -> ... -> n
            head = None
            for v in range(n, 0, -1):
                head = ListNode(v, head)
            return head

        print([middle_val(build(n)) for n in (5, 6, 1)])
      `,
      options: ['[3, 3, 1]', '[3, 4, 1]', '[3, 4, None]', '[2, 3, 1]'],
      answer: 1,
      explain:
        'With 5 nodes, slow takes 2 steps and stops on 3 (fast is on the last node). With 6 nodes, after two steps fast is on node 5, which still has a `next`, so slow takes a third step and lands on 4 - the *second* of the two middles. With one node the loop never runs. Need the first middle for even lengths? Start with `fast = head.next`.' },
    { kind: 'mcq', q: 'Why is Floyd\'s algorithm the classic answer to 141, rather than storing visited nodes in a set?',
      options: [
        'It runs in O(log n) time instead of O(n)',
        'Both are O(n) time, but Floyd uses O(1) extra space instead of O(n)',
        'Nodes can\'t go in a set because they are mutable',
        'A set gives wrong answers when two nodes hold equal values',
      ],
      answer: 1,
      explain:
        'A visited set works: your own objects hash by identity, so equal values don\'t collide and mutability doesn\'t matter. It just costs O(n) memory. Floyd\'s two arrows need O(1) - the follow-up interviewers usually ask for.' },

    { kind: 'text', md: md`
      ## Merging two sorted lists

      21. Merge Two Sorted Lists is the dummy head plus a \`tail\` arrow: compare the two fronts, attach the smaller node to \`tail\`, advance. When one list runs out, attach the rest of the other in one step - it's already sorted and linked.

      It **splices** existing nodes instead of creating new ones: O(n + m) time, O(1) extra space. The same merge drives merge sort on lists (148. Sort List) and 23. Merge k Sorted Lists, which you'll solve in the heaps lesson.
    ` },
    { kind: 'mcq', q: 'After `m = merge(a, b)` where `a` is 1 -> 4 and `b` is 2 -> 3, what is `to_list(a)`?',
      lang: 'python',
      code: md`
        def merge(a, b):
            dummy = tail = ListNode()
            while a and b:
                if a.val <= b.val:
                    tail.next = a
                    a = a.next
                else:
                    tail.next = b
                    b = b.next
                tail = tail.next
            tail.next = a or b     # attach the leftovers
            return dummy.next
      `,
      options: ['[1, 4]', '[1, 2, 3, 4]', '[]', '[4]'],
      answer: 1,
      explain:
        'Inside `merge`, `a = a.next` only moves the local name - the caller\'s `a` still points at node 1. But node 1\'s `next` was rewired to node 2 during the splice, so walking from it visits the whole merged list. Splicing mutates the inputs: mention it in an interview, or copy first if the caller still needs them.' },

    { kind: 'exercise', id: 'p5-linked-lists-ex', lang: 'python',
      prompt: md`
        **19. Remove Nth Node From End of List.** Write \`remove_nth_from_end(head, n)\` that unlinks the n-th node counting from the end (\`n = 1\` is the last node) and returns the head of the resulting list.

        - \`1 <= n <=\` the length of the list.
        - One pass, O(1) extra space: combine a **dummy head** with a **fast/slow gap**.
        - Rewire the original nodes - don't build a new list.

        The \`ListNode\`, \`build\` and \`to_list\` helpers are provided.
      `,
      starter: HELPERS + '\n\n' + md`
        def remove_nth_from_end(head, n):
            # your code here
            return head
      `,
      solution: HELPERS + '\n\n' + md`
        def remove_nth_from_end(head, n):
            dummy = ListNode(0, head)
            fast = slow = dummy
            for _ in range(n):
                fast = fast.next
            while fast.next:
                fast = fast.next
                slow = slow.next
            slow.next = slow.next.next
            return dummy.next
      `,
      tests: [
        { name: 'removes from the middle', code: md`
          r = to_list(remove_nth_from_end(build([10, 20, 30, 40, 50]), 2))
          assert r == [10, 20, 30, 50], f"got {r}"
        ` },
        { name: 'removes the last node (n = 1)', code: md`
          r = to_list(remove_nth_from_end(build([4, 8, 15]), 1))
          assert r == [4, 8], f"got {r}"
        ` },
        { name: 'removes the head (n == length)', code: md`
          r = to_list(remove_nth_from_end(build([4, 8, 15]), 3))
          assert r == [8, 15], f"got {r}"
        ` },
        { name: 'single node -> empty list (None)', code: md`
          r = remove_nth_from_end(build([7]), 1)
          assert r is None, f"expected None, got {r}"
        ` },
        { name: 'two nodes, either end', code: md`
          assert to_list(remove_nth_from_end(build([6, 9]), 1)) == [6]
          assert to_list(remove_nth_from_end(build([6, 9]), 2)) == [9]
        ` },
        { name: 'rewires the original nodes', code: md`
          head = build([1, 2, 3])
          first, third = head, head.next.next
          r = remove_nth_from_end(head, 2)
          assert r is first, "the head node should be kept"
          assert r.next is third, "node 1 should now point at node 3"
        ` },
        { name: 'duplicate values: removes by position, not value', code: md`
          head = build([5, 5, 5, 5])
          nodes = [head, head.next, head.next.next, head.next.next.next]
          r = remove_nth_from_end(head, 2)
          got = []
          while r:
              got.append(r)
              r = r.next
          assert got == [nodes[0], nodes[1], nodes[3]], "wrong node removed"
        ` },
      ],
      hints: [
        'If `fast` is n nodes ahead of `slow` and both move one step at a time, where is `slow` when `fast` reaches the last node?',
        'To unlink a node you need the node *before* it. Start both pointers at a dummy node placed in front of the head - that also handles removing the head itself.',
        'Move `fast` n steps from the dummy, then advance both while `fast.next` exists. Now `slow.next` is the node to remove: `slow.next = slow.next.next`. Return `dummy.next`.',
      ] },
  ],
  cards: [
    { front: 'The two kinds of assignment in linked-list code?', back: '`cur = cur.next` moves your local arrow (list unchanged). `cur.next = x` rewires the list (visible to everyone).' },
    { front: 'Why use a dummy head?', back: 'It gives the real head a predecessor, so inserting/deleting at the front is not a special case. Return `dummy.next`.' },
    { front: 'Reverse a linked list in place: the loop body?', back: '`nxt = cur.next; cur.next = prev; prev = cur; cur = nxt` - then return `prev`. O(n) time, O(1) space.' },
    { front: 'Floyd\'s cycle detection?', back: 'slow moves 1, fast moves 2. They meet (`slow is fast`) iff there is a cycle; fast reaching None means no cycle. O(n) time, O(1) space.' },
    { front: 'Find the n-th node from the end in one pass?', back: 'Give fast an n-node head start, then move both until fast reaches the end; slow is n behind. Start both at a dummy to delete it.' },
    { front: 'Linked list vs Python list: read k-th item, insert after a node you hold?', back: 'Linked: O(k) and O(1). Python list: O(1) and O(n).' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          class ListNode:
              def __init__(self, val=0, next=None):
                  self.val, self.next = val, next

          def reverse(head):
              prev, cur = None, head
              while cur:
                  cur.next = prev
                  prev = cur
                  cur = cur.next
              return prev

          r = reverse(ListNode(1, ListNode(2, ListNode(3))))
          print(r.val, r.next)
        `,
        options: ['3 None', '1 None', '3 2', 'AttributeError'],
        answer: 1,
        explain:
          'After `cur.next = prev`, `cur.next` is the new backwards arrow (None), so `cur = cur.next` walks backwards and the loop ends after one node. Nodes 2 and 3 are lost - this is exactly why `nxt` must be saved first.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class ListNode:
              def __init__(self, val=0, next=None):
                  self.val, self.next = val, next

          nodes = [ListNode(i) for i in range(6)]
          for a, b in zip(nodes, nodes[1:]):
              a.next = b
          nodes[5].next = nodes[2]     # 5 loops back to 2
          slow = fast = nodes[0]
          steps = 0
          while True:
              slow, fast = slow.next, fast.next.next
              steps += 1
              if slow is fast:
                  break
          print(steps, slow.val)
        `,
        options: ['4 4', '3 2', '6 0', '4 2'],
        answer: 0,
        explain:
          'Trace (slow, fast): (1, 2), (2, 4), (3, 2), (4, 4). The cycle is 2-3-4-5 (length 4). They meet inside the cycle, not necessarily at its entrance (2) - finding the entrance needs a second phase.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class ListNode:
              def __init__(self, val=0, next=None):
                  self.val, self.next = val, next

          head = None
          for v in [1, 2, 1, 2, 1]:      # no cycle here
              head = ListNode(v, head)
          slow = fast = head
          found = False
          while fast and fast.next:
              slow, fast = slow.next, fast.next.next
              if slow.val == fast.val:
                  found = True
                  break
          print(found)
        `,
        options: ['True', 'False', 'AttributeError'],
        answer: 0,
        explain:
          'After two steps slow is on the 3rd node and fast on the 5th - both hold 1, so this buggy check reports a cycle in a plain list. Equal values are not the same node: compare identity with `slow is fast`.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class ListNode:
              def __init__(self, val=0, next=None):
                  self.val, self.next = val, next

          def insert_sorted(head, val):
              dummy = ListNode(0, head)
              prev = dummy
              while prev.next and prev.next.val < val:
                  prev = prev.next
              prev.next = ListNode(val, prev.next)
              return head              # bug?

          head = ListNode(3)
          for v in [5, 1, 4]:
              head = insert_sorted(head, v)
          vals = []
          while head:
              vals.append(head.val)
              head = head.next
          print(vals)
        `,
        options: ['[1, 3, 4, 5]', '[3, 4, 5]', '[3, 5]', '[1, 3, 5, 4]'],
        answer: 1,
        explain:
          'Inserting 5 and 4 happens after node 3, so returning the old head is harmless there. But 1 goes in front, hanging off the dummy - and returning the old `head` (node 3) drops it. Any change at the front is lost unless you `return dummy.next`.' },
      { kind: 'mcq', q: 'You are handed a reference to one node in the middle of a singly linked list (not the head, not the tail) and must delete it in O(1). What works?',
        options: [
          'Walk from the head to find its predecessor',
          'Copy the next node\'s value into it, then unlink the next node',
          '`node = None`',
          '`node.next = None`',
        ],
        answer: 1,
        explain:
          'You have no head, so you can\'t find the predecessor. `node = None` only rebinds a local name; `node.next = None` chops off the rest of the list. Copying the successor\'s value and skipping the successor removes "this value" in O(1).' },
      { kind: 'mcq', q: 'You keep only `head` (no tail reference) and append k items one at a time to a list that starts with n nodes. Total cost?',
        options: ['O(k)', 'O(n + k)', 'O(k(n + k))', 'O(n log k)'],
        answer: 2,
        explain:
          'Each append walks to the end: about n, then n + 1, ... so the total is roughly k·n + k²/2 = O(k(n + k)). Keep a `tail` reference (like `merge` does) and each append is O(1).' },
      { kind: 'mcq', q: 'Which plan checks whether a linked list is a palindrome in O(n) time and O(1) extra space?',
        options: [
          'Find the middle with fast/slow, reverse the second half, compare the halves',
          'Copy the values into a Python list and compare it with its reverse',
          'Recurse to the end and compare on the way back',
          'Sort the values and compare',
        ],
        answer: 0,
        explain:
          'Copying is O(n) space, and recursion is O(n) call stack. Middle + in-place reversal combines two patterns from this lesson with O(1) extra space (restore the second half afterwards if the caller needs it).' },
      { kind: 'fill', q: 'Complete the Floyd loop header so `fast.next.next` can never crash: `while fast and ________:`',
        accept: ['fast.next', 'fast.next is not None', 'fast.next != None'],
        explain:
          'fast jumps two nodes, so both `fast` and `fast.next` must exist. Checking only `fast` crashes on the last node, where `fast.next` is None.' },
    ],
    exercise: { kind: 'exercise', id: 'p5-linked-lists-test', lang: 'python',
      prompt: md`
        **92. Reverse Linked List II.** Write \`reverse_between(head, left, right)\` that reverses only the nodes at positions \`left\` through \`right\` (1-based, inclusive) and returns the head of the list.

        - \`1 <= left <= right <=\` the length of the list.
        - One pass, in place: rewire the existing nodes. Don't create nodes and don't swap values - the tests check node identity.

        Example: \`10->20->30->40->50\` with left 2, right 4 becomes \`10->40->30->20->50\`.
      `,
      starter: HELPERS + '\n\n' + md`
        def reverse_between(head, left, right):
            # your code here
            return head
      `,
      solution: HELPERS + '\n\n' + md`
        def reverse_between(head, left, right):
            dummy = ListNode(0, head)
            before = dummy
            for _ in range(left - 1):
                before = before.next
            prev, cur = None, before.next
            for _ in range(right - left + 1):
                nxt = cur.next
                cur.next = prev
                prev, cur = cur, nxt
            # before.next is the segment's old first node
            before.next.next = cur
            before.next = prev
            return dummy.next
      `,
      tests: [
        { name: 'reverses a middle segment', code: md`
          r = to_list(reverse_between(build([10, 20, 30, 40, 50, 60]), 2, 5))
          assert r == [10, 50, 40, 30, 20, 60], f"got {r}"
        ` },
        { name: 'whole list', code: md`
          r = to_list(reverse_between(build([1, 2, 3]), 1, 3))
          assert r == [3, 2, 1], f"got {r}"
        ` },
        { name: 'segment at the head', code: md`
          r = to_list(reverse_between(build([1, 2, 3, 4]), 1, 2))
          assert r == [2, 1, 3, 4], f"got {r}"
        ` },
        { name: 'segment at the tail', code: md`
          r = to_list(reverse_between(build([1, 2, 3, 4]), 3, 4))
          assert r == [1, 2, 4, 3], f"got {r}"
        ` },
        { name: 'left == right changes nothing', code: md`
          r = to_list(reverse_between(build([1, 2, 3]), 2, 2))
          assert r == [1, 2, 3], f"got {r}"
          assert to_list(reverse_between(build([9]), 1, 1)) == [9]
        ` },
        { name: 'rewires original nodes (no new nodes, no value swaps)', code: md`
          head = build([1, 2, 3, 4])
          n = [head, head.next, head.next.next, head.next.next.next]
          r = reverse_between(head, 2, 3)
          got = []
          while r:
              got.append(r)
              r = r.next
          assert got == [n[0], n[2], n[1], n[3]], "nodes not rewired as expected"
        ` },
        { name: 'returns the new head when left == 1', code: md`
          head = build([1, 2, 3])
          second = head.next
          r = reverse_between(head, 1, 2)
          assert r is second, "node 2 should be the new head"
          assert to_list(r) == [2, 1, 3]
        ` },
      ],
      hints: [
        'Walk to the node just *before* position `left`. A dummy head in front makes `left == 1` work the same way.',
        'Reverse exactly `right - left + 1` nodes with the usual prev/cur/nxt loop. Afterwards `prev` is the segment\'s new first node and `cur` is the first node after the segment.',
        'Reconnect both ends: the segment\'s old first node (`before.next`) must now point at `cur`, and `before.next` must point at `prev`. Return `dummy.next`.',
      ] },
  },
};

export default lesson;
