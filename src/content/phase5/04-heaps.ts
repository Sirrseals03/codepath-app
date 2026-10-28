import { md } from '../md';
import type { Lesson } from '../types';

const LIST_HELPERS = md`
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
          if len(out) > 100_000:
              raise ValueError("too long - is there a cycle?")
      return out
  # -------------------------------------
`;

const lesson: Lesson = {
  id: 'p5-heaps',
  title: 'Heaps and priority queues',
  minutes: 18,
  summary:
    'heapq as a min-heap, max-heaps by negation, push/pop costs, top-k with a size-k heap, merging k sorted lists, and Dijkstra\'s shortest paths.',
  blocks: [
    { kind: 'text', md: md`
      ## Always know the smallest

      A **heap** (priority queue) answers one question fast: "what's the smallest item right now?" - while you keep adding and removing items. Task schedulers, event simulations, "top 10 trending", route planners: all heaps.

      Python's \`heapq\` module turns a plain list into a **binary min-heap**:

      | Operation | Cost |
      |---|---|
      | \`heap[0]\` - peek at the min | O(1) |
      | \`heappush(heap, x)\` | O(log n) |
      | \`heappop(heap)\` - remove the min | O(log n) |
      | \`heapify(lst)\` - in place | O(n) |
    ` },
    { kind: 'text', md: md`
      ## What it actually is

      A heap is a complete binary tree stored in a list: the children of index \`i\` live at \`2i + 1\` and \`2i + 2\`. The one rule: **every parent <= its children**. So \`heap[0]\` is the minimum - but the rest of the list is **not sorted**. Push and pop restore the rule by swapping along a single root-to-leaf path, which is only log n long.
    ` },
    { kind: 'code', lang: 'text', code: md`
      list: [1, 3, 2, 7, 4, 5]
      index: 0  1  2  3  4  5

                 1            parent <= children,
               /   \          but 3 > 2: siblings
              3     2         are in no order
             / \   /
            7   4 5
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import heapq

        h = []
        for x in [5, 1, 8, 3, 2]:
            heapq.heappush(h, x)
        print(h[0], h == sorted(h))
        print([heapq.heappop(h) for _ in range(3)], h)
      `,
      options: [
        '1 False\n[1, 2, 3] [5, 8]',
        '1 True\n[1, 2, 3] [5, 8]',
        '1 False\n[5, 1, 8] [3, 2]',
        '5 False\n[1, 2, 3] [5, 8]',
      ],
      answer: 0,
      explain:
        'The list after the pushes is [1, 2, 8, 5, 3]: a valid heap, but not sorted. Each pop removes the current minimum and re-heapifies, so three pops give 1, 2, 3, leaving 5 and 8. The heap order is about *removal*, not the list layout.' },

    { kind: 'text', md: md`
      ## Max-heaps and tuples

      \`heapq\` only does min-heaps. For a max-heap, push \`-x\` and negate again when you pop.

      For records, push **tuples**: they compare by the first item, then the next on a tie. \`(priority, name)\` pops the lowest priority first and breaks ties by name.

      > If the first items tie and the next ones can't be compared (two dicts, two nodes), Python raises \`TypeError\`. Insert a unique counter as a tie-breaker: \`(priority, count, item)\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import heapq

        h = [-x for x in [4, 9, 1, 7]]
        heapq.heapify(h)
        top = -heapq.heappop(h)

        tasks = [(2, "write"), (1, "test"), (2, "deploy")]
        heapq.heapify(tasks)
        first = heapq.heappop(tasks)
        print(top, first, heapq.heappop(tasks)[1])
      `,
      options: [
        "9 (1, 'test') deploy",
        "9 (1, 'test') write",
        "-9 (1, 'test') deploy",
        "1 (2, 'write') deploy",
      ],
      answer: 0,
      explain:
        'Negated, 9 becomes -9, the smallest, so it pops first; negating again gives 9 back (forgetting that gives -9). For the tasks, priority 1 wins; the two priority-2 tasks tie, so their names decide: "deploy" < "write".' },
    { kind: 'mcq', q: 'You heapify n numbers and then pop all of them. What is the total cost?',
      options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'],
      answer: 1,
      explain:
        'heapify is O(n), but each of the n pops is O(log n): O(n log n) overall. That is heapsort - and no comparison-based method can sort faster. The heap shines when you need only a few smallest items, or the data keeps changing.' },

    { kind: 'text', md: md`
      ## Top k with a size-k heap

      "Find the k-th largest" (215. Kth Largest Element in an Array) has three answers:

      - Sort everything: O(n log n).
      - Keep a **min-heap of size k** holding the k largest seen so far. Push each number; if the heap grows past k, pop the smallest. At the end, \`heap[0]\` is the k-th largest. **O(n log k)** time, **O(k)** space - and it works on a stream too big for memory.
      - Quickselect: O(n) on average, but fiddly and O(n²) in the worst case.

      A **min**-heap for the **largest** feels backwards. Think of the heap as the top-k club: its root is the weakest member, the first to be kicked out.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import heapq

      def kth_largest(nums, k):
          heap = []
          for x in nums:
              heapq.heappush(heap, x)
              if len(heap) > k:
                  heapq.heappop(heap)    # evict the weakest
          return heap[0]

      print(kth_largest([7, 1, 9, 4, 6], 2))    # 7
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import heapq

        heap = []
        for x in [5, 1, 9, 3, 7, 2]:
            heapq.heappush(heap, x)
            if len(heap) > 3:
                heapq.heappop(heap)
        print(sorted(heap), heap[0])
      `,
      options: ['[5, 7, 9] 5', '[1, 2, 3] 1', '[5, 7, 9] 9', '[3, 5, 7] 3'],
      answer: 0,
      explain:
        'Every time the heap reaches 4 items, the smallest is evicted, so only the 3 largest survive: 5, 7, 9. The root is the smallest of those - the 3rd largest overall. To keep the k *smallest* instead, use a max-heap (push negatives).' },

    { kind: 'text', md: md`
      ## Merging k sorted lists (23)

      You have k sorted lists holding n items in total. Put the **front** of each list in a min-heap. Pop the smallest, output it, and push the next item from the **same** list. The heap never holds more than k entries, so each step is O(log k): **O(n log k)** in total.

      (Concatenating and sorting costs O(n log n); merging the lists one after another costs O(n·k).)
    ` },
    { kind: 'code', lang: 'python', code: md`
      import heapq

      def merge_k(lists):
          heap = [(lst[0], i, 0)
                  for i, lst in enumerate(lists) if lst]
          heapq.heapify(heap)
          out = []
          while heap:
              val, i, j = heapq.heappop(heap)
              out.append(val)
              if j + 1 < len(lists[i]):
                  heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
          return out

      print(merge_k([[1, 4, 7], [2, 5], [], [0, 9]]))
    ` },
    { kind: 'mcq', q: 'Why does each heap entry in `merge_k` carry the list index `i`?',
      options: [
        'To know which list to pull the next item from - and so ties on value are broken by `i`, never by comparing items further along',
        'Because heapq only accepts 3-tuples',
        'To keep the lists themselves sorted',
        'It isn\'t needed; `(val, j)` would work the same',
      ],
      answer: 0,
      explain:
        'After popping a value you must push its successor from the *same* list, so you need i. It also matters for ties: with linked-list nodes instead of ints, `(val, node)` would make Python compare two nodes on equal values - a TypeError. `(val, i, node)` never gets that far because i is unique in the heap. (The standard library\'s `heapq.merge` does this for you, lazily.)' },

    { kind: 'text', md: md`
      ## Dijkstra's shortest paths

      BFS finds the fewest **edges**. When edges have **weights** - minutes, km, cost - use **Dijkstra's algorithm**, as long as no weight is negative.

      Keep a min-heap of \`(distance so far, node)\`. Always expand the closest unfinished node: its distance is now final, because any other route would have to pass through something at least as far away. Then **relax** its edges: if \`d + w\` beats a neighbour's best known distance, record it and push the new entry.

      The heap may still hold old, **stale** entries for a node whose distance has since improved. Don't hunt for them - just skip an entry when you pop it if it's worse than the best known distance.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import heapq

      def dijkstra(graph, src):
          dist = {src: 0}
          heap = [(0, src)]
          while heap:
              d, u = heapq.heappop(heap)
              if d > dist[u]:
                  continue                 # stale entry
              for v, w in graph[u]:
                  nd = d + w
                  if nd < dist.get(v, float("inf")):
                      dist[v] = nd
                      heapq.heappush(heap, (nd, v))
          return dist
    ` },
    { kind: 'text', md: md`
      Each edge can trigger at most one push, so the heap holds O(E) entries: **O(E log V)** time and O(V + E) space. To get the route itself, also record \`prev[v] = u\` whenever you improve \`dist[v]\`, then walk \`prev\` back from the target. You'll need that in this phase's project.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import heapq

        graph = {"A": [("B", 4), ("C", 1)], "B": [("D", 1)],
                 "C": [("B", 2), ("D", 6)], "D": []}
        dist, heap, popped = {"A": 0}, [(0, "A")], []
        while heap:
            d, u = heapq.heappop(heap)
            if d > dist[u]:
                continue
            popped.append(u)
            for v, w in graph[u]:
                if d + w < dist.get(v, float("inf")):
                    dist[v] = d + w
                    heapq.heappush(heap, (d + w, v))
        print(popped, dist["B"], dist["D"])
      `,
      options: [
        "['A', 'C', 'B', 'D'] 3 4",
        "['A', 'B', 'C', 'D'] 4 5",
        "['A', 'C', 'B', 'B', 'D', 'D'] 3 4",
        "['A', 'C', 'B', 'D'] 3 7",
      ],
      answer: 0,
      explain:
        'A pushes B at 4 and C at 1. C pops first and improves B to 3 (via C) and D to 7. B pops at 3 and improves D to 4. Then the stale (4, B) and (7, D) entries are skipped. Fewest edges (A-B-D) is not the cheapest route (A-C-B-D = 4).' },
    { kind: 'mcq', q: 'Why can Dijkstra give wrong answers when some edges have negative weights?',
      options: [
        'A node\'s distance is treated as final when it is popped, but a later negative edge could still make it shorter',
        'heapq can\'t store negative numbers',
        'It loops forever on any negative edge',
        'It doesn\'t; negative weights are fine',
      ],
      answer: 0,
      explain:
        'The "closest node is final" argument assumes paths only get longer as you add edges. A negative edge breaks that. Use Bellman-Ford (O(V·E)) when negative weights are possible. heapq stores negatives happily - that is how max-heaps work.' },

    { kind: 'exercise', id: 'p5-heaps-ex', lang: 'python',
      prompt: md`
        **23. Merge k Sorted Lists.** \`lists\` holds k linked lists, each sorted ascending (some may be empty: \`None\`). Write \`merge_k_lists(lists)\` that splices them into one sorted list and returns its head.

        - Use a heap: O(n log k) for n nodes in total.
        - Reuse the existing nodes - don't create new ones (a dummy head is fine).
        - Watch out for equal values: \`ListNode\` objects can't be compared with \`<\`.
      `,
      starter: LIST_HELPERS + '\n\n' + md`
        import heapq

        def merge_k_lists(lists):
            # your code here
            return None
      `,
      solution: LIST_HELPERS + '\n\n' + md`
        import heapq

        def merge_k_lists(lists):
            heap = [(node.val, i, node)
                    for i, node in enumerate(lists) if node]
            heapq.heapify(heap)
            dummy = tail = ListNode()
            while heap:
                _, i, node = heapq.heappop(heap)
                tail.next = node
                tail = node
                if node.next:
                    heapq.heappush(heap, (node.next.val, i, node.next))
            return dummy.next
      `,
      tests: [
        { name: 'three lists with ties', code: md`
          lists = [build([1, 3, 8]), build([1, 2, 9]), build([4, 5])]
          r = to_list(merge_k_lists(lists))
          assert r == [1, 1, 2, 3, 4, 5, 8, 9], f"got {r}"
        ` },
        { name: 'no lists at all', code: 'assert merge_k_lists([]) is None' },
        { name: 'only empty lists', code: 'assert merge_k_lists([None, None]) is None' },
        { name: 'a single list', code: md`
          r = to_list(merge_k_lists([build([1, 2, 3])]))
          assert r == [1, 2, 3], f"got {r}"
        ` },
        { name: 'different lengths, negatives, an empty list', code: md`
          lists = [build([-5, 0, 10]), build([-3]), None, build([7, 8, 9, 20])]
          r = to_list(merge_k_lists(lists))
          assert r == [-5, -3, 0, 7, 8, 9, 10, 20], f"got {r}"
        ` },
        { name: 'many equal values do not crash', code: md`
          lists = [build([2, 2]), build([2]), build([2, 2, 2])]
          r = to_list(merge_k_lists(lists))
          assert r == [2] * 6, f"got {r}"
        ` },
        { name: 'reuses the original nodes', code: md`
          lists = [build([1, 3]), build([2, 4])]
          before = set()
          for head in lists:
              while head:
                  before.add(id(head))
                  head = head.next
          r = merge_k_lists(lists)
          after = set()
          while r:
              after.add(id(r))
              r = r.next
          assert after == before, "result should be made of the input nodes"
        ` },
        { name: '50 random lists', code: md`
          import random
          rng = random.Random(23)
          data = [sorted(rng.randint(-100, 100) for _ in range(20))
                  for _ in range(50)]
          r = to_list(merge_k_lists([build(d) for d in data]))
          assert r == sorted(x for d in data for x in d)
        ` },
      ],
      hints: [
        'The smallest remaining value is always at the front of one of the lists. Keep the current front node of every non-empty list in a min-heap.',
        'Pop the smallest, attach it to a dummy-headed result, and push that node\'s `next` (if any). The heap never holds more than k entries.',
        'Pushing `(node.val, node)` crashes when two values tie, because Python then compares the nodes. Push `(node.val, i, node)` where `i` is the list\'s index - it is unique in the heap, so ties never reach the node.',
      ] },
  ],
  cards: [
    { front: 'heapq costs?', back: 'Peek `heap[0]` O(1); heappush / heappop O(log n); heapify O(n).' },
    { front: 'Max-heap with heapq?', back: 'Push -x and negate on pop (or push (-priority, item)).' },
    { front: 'k-th largest of n numbers with a heap?', back: 'Min-heap of size k: push each number, pop when size > k. heap[0] is the answer. O(n log k) time, O(k) space.' },
    { front: 'Merge k sorted lists?', back: 'Heap of each list\'s front as (value, list index, item); pop the min, push its successor. O(n log k).' },
    { front: 'Dijkstra in one breath?', back: 'Heap of (dist, node); pop the closest, skip it if stale, relax edges with d + w and push improvements. O(E log V). Non-negative weights only.' },
    { front: 'Why add an index or counter to heap tuples?', back: 'To break ties before Python compares items that can\'t be compared (nodes, dicts) - and to keep equal priorities in insertion order.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          import heapq

          h = [7, 2, 9, 4]
          heapq.heapify(h)
          heapq.heappush(h, 1)
          print(h[0], heapq.nlargest(2, h), len(h))
          smallest = heapq.heappushpop(h, 0)   # push, then pop
          print(smallest, h[0], len(h))
        `,
        options: ['1 [9, 7] 5\n0 1 5', '1 [9, 7] 5\n1 0 5', '7 [9, 7] 5\n0 1 5', '1 [7, 9] 5\n1 1 6'],
        answer: 0,
        explain:
          '`nlargest` returns the largest first and leaves the heap alone. `heappushpop` pushes then pops the minimum in one efficient step - since 0 is smaller than everything, it comes straight back out and the heap is unchanged.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import heapq
          from collections import Counter

          words = ["b", "a", "c", "a", "b", "a", "d", "c"]
          counts = Counter(words)
          heap = [(-n, w) for w, n in counts.items()]
          heapq.heapify(heap)
          print([heapq.heappop(heap)[1] for _ in range(3)])
        `,
        options: ["['a', 'b', 'c']", "['a', 'c', 'b']", "['d', 'b', 'c']", "['a', 'b', 'd']"],
        answer: 0,
        explain:
          'Counts: a 3, b 2, c 2, d 1. Negating makes the most frequent pop first. b and c tie at -2, so the second tuple item breaks the tie alphabetically: b before c. d (count 1) would be last.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import heapq

          graph = {"S": [("A", 2), ("B", 5)], "A": [("T", 4)],
                   "B": [("A", -4)], "T": []}
          dist, heap, done = {"S": 0}, [(0, "S")], set()
          while heap:
              d, u = heapq.heappop(heap)
              if u in done:
                  continue
              done.add(u)
              for v, w in graph[u]:
                  if v not in done and d + w < dist.get(v, 1e9):
                      dist[v] = d + w
                      heapq.heappush(heap, (d + w, v))
          print(dist["A"], dist["T"])
        `,
        options: ['2 6', '1 5', '1 6', '2 5'],
        answer: 0,
        explain:
          'A is finalised at 2 before the edge B -> A (-4) is seen, so the true shortest route S-B-A-T (5 - 4 + 4 = 5) is never found. Dijkstra\'s "popped means final" rule needs non-negative weights.' },
      { kind: 'mcq', q: 'Building a heap from n items: `heapify` vs pushing them one at a time. Costs?',
        options: ['O(n) vs O(n log n)', 'O(n log n) vs O(n log n)', 'O(log n) vs O(n)', 'O(n) vs O(n)'],
        answer: 0,
        explain:
          '`heapify` sifts down from the bottom: half the nodes are leaves that never move and only a few nodes sit near the top, so the total work sums to O(n). n separate pushes can each climb log n levels: O(n log n). Prefer heapify when you have all the data up front.' },
      { kind: 'mcq', q: 'For 295. Find Median from Data Stream, numbers arrive one at a time and you need the median after each. The classic design?',
        options: [
          'A max-heap for the lower half and a min-heap for the upper half, kept within one item of each other in size',
          'One min-heap; the median is `heap[len(heap) // 2]`',
          'A list kept sorted with `bisect.insort` - O(log n) per insert',
          'Two stacks',
        ],
        answer: 0,
        explain:
          'The two roots are the middle values, so the median is O(1) and each insert is O(log n). A heap list isn\'t sorted, so its middle index means nothing. `insort` finds the spot in O(log n) but shifts elements in O(n).' },
      { kind: 'mcq', q: 'In lazy-deletion Dijkstra (skip stale entries), how many entries can the heap hold at most?',
        options: ['O(V)', 'O(E)', 'O(1)', 'O(V²) always'],
        answer: 1,
        explain:
          'A push only happens when an edge improves a distance, and each edge is relaxed at most once (from its finalised start node). So there are O(E) pushes, which is why the time is O(E log E) = O(E log V).' },
      { kind: 'mcq', q: 'Every edge in a graph has weight 1. Dijkstra vs BFS?',
        options: [
          'Same distances; BFS gets them in O(V + E) without the log factor',
          'Dijkstra finds shorter paths',
          'BFS fails when all weights are equal',
          'Dijkstra fails when all weights are equal',
        ],
        answer: 0,
        explain:
          'With unit weights, distance = number of edges, which BFS already explores in order - a FIFO queue acts as a perfect priority queue. Reach for Dijkstra only when weights differ.' },
      { kind: 'fill', q: 'Complete the max-heap push of a number x: `heapq.heappush(h, ____)`',
        accept: ['-x', '- x', '(-x)'],
        explain:
          'heapq is a min-heap, so store negatives: the largest x becomes the smallest -x. Negate again on the way out: `-heapq.heappop(h)`.' },
    ],
    exercise: { kind: 'exercise', id: 'p5-heaps-test', lang: 'python',
      prompt: md`
        **Cheapest route.** \`graph\` maps each node to a list of \`(neighbour, cost)\` pairs: directed edges, costs >= 0. Write \`cheapest_path(graph, start, goal)\` returning \`(total_cost, path)\`, where \`path\` lists the nodes from \`start\` to \`goal\`.

        - If \`goal\` can't be reached, return \`(None, [])\`.
        - If \`start == goal\`, return \`(0, [start])\`.
        - Some nodes only appear as neighbours (no key of their own) - treat them as having no outgoing edges.
        - Use Dijkstra with a heap and a \`prev\` map. This is the core of the phase project.
      `,
      starter: md`
        import heapq

        def cheapest_path(graph, start, goal):
            # your code here
            return None, []
      `,
      solution: md`
        import heapq

        def cheapest_path(graph, start, goal):
            dist = {start: 0}
            prev = {}
            heap = [(0, start)]
            while heap:
                d, u = heapq.heappop(heap)
                if d > dist[u]:
                    continue                    # stale
                if u == goal:
                    path = [u]
                    while path[-1] != start:
                        path.append(prev[path[-1]])
                    return d, path[::-1]
                for v, w in graph.get(u, []):
                    nd = d + w
                    if nd < dist.get(v, float("inf")):
                        dist[v] = nd
                        prev[v] = u
                        heapq.heappush(heap, (nd, v))
            return None, []
      `,
      tests: [
        { name: 'picks the cheaper multi-hop route', code: md`
          g = {"A": [("B", 4), ("C", 1)], "B": [("D", 1)],
               "C": [("B", 2), ("D", 6)]}
          r = cheapest_path(g, "A", "D")
          assert r == (4, ["A", "C", "B", "D"]), f"got {r}"
        ` },
        { name: 'more hops can be cheaper', code: md`
          g = {"S": [("T", 10), ("a", 1)], "a": [("b", 1)], "b": [("T", 1)]}
          r = cheapest_path(g, "S", "T")
          assert r == (3, ["S", "a", "b", "T"]), f"got {r}"
        ` },
        { name: 'start equals goal', code: md`
          r = cheapest_path({"A": [("B", 1)]}, "A", "A")
          assert r == (0, ["A"]), f"got {r}"
        ` },
        { name: 'unreachable goal', code: md`
          g = {"A": [("B", 1)], "B": [], "C": [("A", 1)]}
          assert cheapest_path(g, "A", "C") == (None, [])
        ` },
        { name: 'edges are one-way', code: md`
          g = {"A": [("B", 1)]}
          assert cheapest_path(g, "B", "A") == (None, [])
          assert cheapest_path(g, "A", "B") == (1, ["A", "B"])
        ` },
        { name: 'zero-cost edges', code: md`
          g = {"a": [("b", 0)], "b": [("c", 0)]}
          r = cheapest_path(g, "a", "c")
          assert r == (0, ["a", "b", "c"]), f"got {r}"
        ` },
        { name: '30 x 30 grid of tuple nodes', code: md`
          import random
          rng = random.Random(7)
          n = 30
          g = {}
          for r in range(n):
              for c in range(n):
                  g[(r, c)] = [((r + dr, c + dc), rng.randint(1, 9))
                               for dr, dc in ((1, 0), (0, 1), (-1, 0), (0, -1))
                               if 0 <= r + dr < n and 0 <= c + dc < n]
          cost, path = cheapest_path(g, (0, 0), (n - 1, n - 1))
          assert path[0] == (0, 0) and path[-1] == (n - 1, n - 1)
          weight = {(u, v): w for u in g for v, w in g[u]}
          assert sum(weight[(a, b)] for a, b in zip(path, path[1:])) == cost
          # compare with a simple O(V^2) Dijkstra
          best = {(0, 0): 0}
          done = set()
          while True:
              u = min((d, v) for v, d in best.items() if v not in done)[1]
              if u == (n - 1, n - 1):
                  break
              done.add(u)
              for v, w in g[u]:
                  if best[u] + w < best.get(v, 10**9):
                      best[v] = best[u] + w
          assert cost == best[(n - 1, n - 1)], f"cost {cost}, expected {best[(n - 1, n - 1)]}"
        ` },
      ],
      hints: [
        'Run Dijkstra from `start` with a min-heap of (distance, node), skipping stale entries. Use `graph.get(u, [])` for nodes without a key.',
        'Whenever you improve `dist[v]` through `u`, also record `prev[v] = u` - the last step of the best route to v found so far.',
        'When you pop `goal`, its distance is final: follow `prev` back from goal to start, then reverse the list. If the heap empties first, return (None, []).',
      ] },
  },
};

export default lesson;
