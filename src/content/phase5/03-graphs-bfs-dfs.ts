import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p5-graphs',
  title: 'Graphs: BFS and DFS',
  minutes: 20,
  summary:
    'Adjacency lists, BFS for levels and shortest paths, DFS for components and cycles, visited sets, grids as graphs, topological sort, and why it all costs O(V + E).',
  blocks: [
    { kind: 'text', md: md`
      ## Graphs are everywhere

      A **graph** is a set of **vertices** (nodes) joined by **edges**. Edges can be **directed** (a follows b) or **undirected** (a and b are friends), and **weighted** (minutes, km) or not. Linked lists and trees are just graphs with extra rules.

      Interview problems rarely say "graph". They say courses and prerequisites (207. Course Schedule), a grid of land and water (200. Number of Islands), words that differ by one letter (127. Word Ladder), currency ratios (399. Evaluate Division). Spotting the graph is half the work.
    ` },
    { kind: 'text', md: md`
      ## Adjacency lists

      Store each vertex's neighbours in a dict of lists. It takes O(V + E) memory and lets you loop over a node's neighbours directly - the representation you'll use almost every time. (An adjacency *matrix* costs O(V²) memory and only pays off for very dense graphs.)
    ` },
    { kind: 'code', lang: 'python', code: md`
      from collections import defaultdict

      edges = [("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")]
      graph = defaultdict(list)
      for u, v in edges:
          graph[u].append(v)
          graph[v].append(u)    # undirected: store both ways

      print(graph["a"], graph["d"], len(graph))
    ` },
    { kind: 'mcq', q: 'An undirected graph has V vertices and E edges, stored as adjacency lists. How many entries are there across all the lists?',
      options: ['E', '2E', 'V + E', 'V²'],
      answer: 1,
      explain:
        'Each undirected edge is stored twice - once in each endpoint\'s list. That is still O(E), and it is why "loop over every node\'s neighbours" costs O(V + E) in total: V list headers plus 2E entries.' },

    { kind: 'text', md: md`
      ## BFS: explore in rings

      Breadth-first search uses a **queue**: visit the start, then everything 1 edge away, then everything 2 edges away... So in an **unweighted** graph, the first time BFS reaches a node is along a **shortest path** (fewest edges).

      Mark a node visited **when you enqueue it**, not when you pop it - otherwise it can sit in the queue many times.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from collections import deque

      def bfs_dist(graph, start):
          dist = {start: 0}           # doubles as "visited"
          queue = deque([start])
          while queue:
              node = queue.popleft()  # O(1); list.pop(0) is O(n)
              for nb in graph[node]:
                  if nb not in dist:
                      dist[nb] = dist[node] + 1
                      queue.append(nb)
          return dist
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import deque

        graph = {"A": ["C", "B"], "B": ["D"], "C": ["E", "D"],
                 "D": ["F"], "E": ["F"], "F": []}
        order, seen = [], {"A"}
        queue = deque(["A"])
        while queue:
            node = queue.popleft()
            order.append(node)
            for nb in graph[node]:
                if nb not in seen:
                    seen.add(nb)
                    queue.append(nb)
        print("".join(order))
      `,
      options: ['ACBEDF', 'ABCDEF', 'ACEFDB', 'ACBDEF'],
      answer: 0,
      explain:
        'BFS pops nodes in the order they were enqueued. A adds C then B (its list order). C adds E then D. B\'s neighbour D is already queued, so it adds nothing. E adds F. "ACEFDB" is depth-first order; "ACBDEF" forgets that C queued E before D.' },
    { kind: 'text', md: md`
      ## Levels

      To group nodes by distance, process the queue **one level at a time**: read \`len(queue)\` at the start of a level and pop exactly that many. That's 102. Binary Tree Level Order Traversal - a tree is a graph whose neighbours are the children - and with tiny changes 199. Binary Tree Right Side View and 637. Average of Levels in Binary Tree.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def level_order(root):
          if root is None:
              return []
          levels, queue = [], deque([root])
          while queue:
              level = []
              for _ in range(len(queue)):   # size fixed now
                  node = queue.popleft()
                  level.append(node.val)
                  for child in (node.left, node.right):
                      if child:
                          queue.append(child)
              levels.append(level)
          return levels
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import deque

        graph = {0: [1, 2], 1: [3], 2: [3, 4], 3: [5],
                 4: [5], 5: [], 6: [0]}       # directed
        dist = {0: 0}
        queue = deque([0])
        while queue:
            node = queue.popleft()
            for nb in graph[node]:
                if nb not in dist:
                    dist[nb] = dist[node] + 1
                    queue.append(nb)
        print(dist[3], dist[5], len(dist))
      `,
      options: ['2 3 6', '2 3 7', '2 4 6', '3 3 7'],
      answer: 0,
      explain:
        'BFS reaches 3 at distance 2 (through 1 or 2) and 5 at distance 3. Node 6 points *to* 0, but nothing points to 6, so it is never reached: with directed edges you can only follow the arrows. 6 of the 7 nodes get a distance.' },

    { kind: 'text', md: md`
      ## DFS: go deep, then back up

      Depth-first search follows one path as far as it can, then backtracks. Write it recursively (the call stack remembers the path) or with your own stack. It's the natural fit for "explore everything connected to this" - **connected components**, flood fills, cycle detection - but it does **not** find shortest paths.

      **Connected components**: loop over every vertex; each one not yet visited starts a new component, and a DFS from it marks the whole component.
    ` },
    { kind: 'code', lang: 'python', code: md`
      def count_components(n, edges):
          graph = {v: [] for v in range(n)}
          for u, v in edges:
              graph[u].append(v)
              graph[v].append(u)
          seen = set()

          def dfs(v):
              seen.add(v)
              for nb in graph[v]:
                  if nb not in seen:
                      dfs(nb)

          count = 0
          for v in range(n):
              if v not in seen:
                  dfs(v)
                  count += 1
          return count
    ` },
    { kind: 'mcq', q: 'What does `count_components(6, [(0, 1), (1, 2), (3, 4)])` return?',
      options: ['2', '3', '4', '6'],
      answer: 1,
      explain:
        '{0, 1, 2}, {3, 4} and {5}. Vertex 5 has no edges but is still a component of its own - the outer loop over *all* vertices catches it. Building the graph only from the edge list (and so forgetting isolated vertices) is a classic bug.' },

    { kind: 'text', md: md`
      ## Cycle detection

      - **Undirected**: during DFS, reaching an already-visited node that isn't the one you just came from (your parent) means a cycle.
      - **Directed**: plain "visited" isn't enough - two paths can reach the same node without any cycle. Use three states: **new**, **on the current path**, **done**. An edge into a node that is still *on the path* loops back: that's a cycle.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def has_cycle(graph):
          state = {v: "new" for v in graph}

          def dfs(v):
              state[v] = "on_path"
              for nb in graph[v]:
                  if state[nb] == "on_path":   # back edge
                      return True
                  if state[nb] == "new" and dfs(nb):
                      return True
              state[v] = "done"
              return False

          return any(state[v] == "new" and dfs(v)
                     for v in graph)
    ` },
    { kind: 'mcq', q: 'Directed edges: a -> b, a -> c, b -> d, c -> d. DFS from a visits b, then d, finishes them, then goes to c and finds d already visited. Is there a cycle?',
      options: [
        'Yes - d was reached twice',
        'No - d is done, not on the current path; two paths merging is not a cycle',
        'Yes - c -> d points at a visited node',
        'You can\'t tell without BFS',
      ],
      answer: 1,
      explain:
        'When DFS reaches d from c, the current path is a -> c, and d is finished. A cycle needs an edge back to a node on the *current* path (an ancestor). With a single visited set you\'d wrongly report a cycle here - the reason directed graphs need the three states.' },

    { kind: 'text', md: md`
      ## Topological sort (207. Course Schedule)

      A **topological order** lists the vertices of a directed graph so every edge points forward - every course after its prerequisites. One exists exactly when the graph has **no cycle** (a DAG).

      **Kahn's algorithm**: count each node's **in-degree** (incoming edges). Queue every node with in-degree 0 - nothing blocks them. Pop one, append it to the order, and "remove" its outgoing edges by decrementing its neighbours' in-degrees; any that reach 0 join the queue. If the order ends up shorter than V, the leftover nodes are stuck in a cycle.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from collections import deque

      def topo_order(n, edges):        # (a, b): a before b
          graph = [[] for _ in range(n)]
          indeg = [0] * n
          for a, b in edges:
              graph[a].append(b)
              indeg[b] += 1
          queue = deque(v for v in range(n) if indeg[v] == 0)
          order = []
          while queue:
              v = queue.popleft()
              order.append(v)
              for nb in graph[v]:
                  indeg[nb] -= 1
                  if indeg[nb] == 0:
                      queue.append(nb)
          return order if len(order) == n else []
    ` },
    { kind: 'mcq', q: 'What does `topo_order(5, [(0, 2), (1, 2), (2, 3), (1, 4)])` return?',
      options: ['[0, 1, 2, 4, 3]', '[0, 1, 2, 3, 4]', '[0, 2, 1, 4, 3]', '[1, 4, 0, 2, 3]'],
      answer: 0,
      explain:
        '0 and 1 start with in-degree 0. Popping 0 only lowers 2 to 1 - it still waits for 1. Popping 1 frees 2 and then 4. Popping 2 frees 3, which joins the queue behind 4. "[0, 2, 1, ...]" is impossible: 2 can\'t come before its prerequisite 1. With a cycle such as 1 -> 2 -> 1, those nodes never reach in-degree 0 and the function returns [].' },

    { kind: 'text', md: md`
      ## Grids are graphs

      A 2-D grid is a graph in disguise: each cell \`(r, c)\` is a vertex, and its neighbours are the in-bounds cells up, down, left and right. You never build an adjacency list - you generate neighbours on the fly:
    ` },
    { kind: 'code', lang: 'python', code: md`
      DIRS = [(1, 0), (-1, 0), (0, 1), (0, -1)]

      def neighbours(grid, r, c):
          rows, cols = len(grid), len(grid[0])
          for dr, dc in DIRS:
              nr, nc = r + dr, c + dc
              if 0 <= nr < rows and 0 <= nc < cols:
                  yield nr, nc

      print(list(neighbours([[0, 0], [0, 0]], 0, 1)))
    ` },
    { kind: 'text', md: md`
      **200. Number of Islands** is the components loop on a grid: scan every cell; each land cell not yet visited starts a new island - flood-fill it with BFS so none of its cells are counted again. Track visited cells in a set of \`(r, c)\` tuples (or overwrite cells, if you're allowed to modify the input).
    ` },
    { kind: 'mcq', q: 'What is the time complexity of counting islands in an R x C grid this way?',
      options: ['O(R · C)', 'O((R · C)²)', 'O(R + C)', 'O(R · C · log(R · C))'],
      answer: 0,
      explain:
        'V = R·C cells and E <= 4·R·C neighbour links, so O(V + E) = O(R·C). The outer scan doesn\'t multiply the flood fills, because a flood fill never re-enters a visited cell: every cell is processed once overall.' },
    { kind: 'text', md: md`
      ## Why O(V + E)

      BFS and DFS touch each vertex once (that's what the visited set guarantees) and look along each edge once (twice if undirected): **O(V + E) time**, plus O(V) space for the visited set and the queue or stack. Without a visited set, a graph with a cycle never finishes.

      > Recursion warning: recursive DFS on a 300 x 300 grid of land can go 90,000 calls deep, far past Python's ~1000 limit. In Python, prefer BFS or an explicit stack for big grids.
    ` },

    { kind: 'exercise', id: 'p5-graphs-ex', lang: 'python',
      prompt: md`
        **200. Number of Islands.** \`grid\` is a list of rows, each a list of strings: \`"1"\` is land, \`"0"\` is water. An island is a group of land cells joined up, down, left or right (not diagonally). Write \`num_islands(grid)\` returning how many islands there are.

        - Don't modify \`grid\`.
        - Use BFS (or an explicit stack): one test is a single 60 x 60 island, too deep for plain recursion.
        - An empty grid has 0 islands.
      `,
      starter: md`
        def num_islands(grid):
            count = 0
            for row in grid:
                for cell in row:
                    if cell == "1":
                        count += 1
            return count
      `,
      solution: md`
        from collections import deque

        def num_islands(grid):
            if not grid or not grid[0]:
                return 0
            rows, cols = len(grid), len(grid[0])
            seen = set()
            count = 0
            for r in range(rows):
                for c in range(cols):
                    if grid[r][c] != "1" or (r, c) in seen:
                        continue
                    count += 1                  # new island
                    seen.add((r, c))
                    queue = deque([(r, c)])
                    while queue:
                        cr, cc = queue.popleft()
                        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            nr, nc = cr + dr, cc + dc
                            if (0 <= nr < rows and 0 <= nc < cols
                                    and grid[nr][nc] == "1"
                                    and (nr, nc) not in seen):
                                seen.add((nr, nc))
                                queue.append((nr, nc))
            return count
      `,
      tests: [
        { name: 'one big island', code: md`
          g = [list(r) for r in ["1110", "1101", "0111", "0000"]]
          assert num_islands(g) == 1, f"got {num_islands(g)}"
        ` },
        { name: 'three islands', code: md`
          g = [list(r) for r in ["1100", "1001", "0011", "1000"]]
          assert num_islands(g) == 3, f"got {num_islands(g)}"
        ` },
        { name: 'diagonal neighbours are separate islands', code: md`
          g = [list(r) for r in ["101", "010", "101"]]
          assert num_islands(g) == 5, f"got {num_islands(g)}"
        ` },
        { name: 'U-shape counts once', code: md`
          g = [list(r) for r in ["101", "101", "111"]]
          assert num_islands(g) == 1, f"got {num_islands(g)}"
        ` },
        { name: 'ring with an island in its lake', code: md`
          g = [list(r) for r in ["11111", "10001", "10101", "10001", "11111"]]
          assert num_islands(g) == 2, f"got {num_islands(g)}"
        ` },
        { name: 'all water, empty grid, single cell', code: md`
          assert num_islands([["0", "0"], ["0", "0"]]) == 0
          assert num_islands([]) == 0
          assert num_islands([["1"]]) == 1
          assert num_islands([["1"] * 50]) == 1
        ` },
        { name: 'does not modify the grid', code: md`
          g = [list(r) for r in ["110", "011", "001"]]
          before = [row[:] for row in g]
          num_islands(g)
          assert g == before, "grid was modified"
        ` },
        { name: 'a 60 x 60 island (too deep for naive recursion)', code: md`
          g = [["1"] * 60 for _ in range(60)]
          assert num_islands(g) == 1
        ` },
      ],
      hints: [
        'Scan every cell. An unvisited land cell is the start of a new island: count it, then mark its whole island visited so you never count it again.',
        'Marking the island is a BFS: a deque of (r, c) cells, a `seen` set of tuples, and the four neighbour offsets. Check bounds before indexing.',
        'Add a cell to `seen` when you enqueue it, not when you pop it - otherwise cells get queued many times.',
      ] },
  ],
  cards: [
    { front: 'Adjacency list in Python?', back: 'A dict (or list) mapping each vertex to a list of neighbours. O(V + E) memory; undirected edges are stored both ways.' },
    { front: 'Why does BFS find shortest paths in unweighted graphs?', back: 'It explores in rings of distance 0, 1, 2...; the first time it reaches a node is via the fewest edges.' },
    { front: 'When do you mark a node visited in BFS?', back: 'When you enqueue it - otherwise the same node can be queued many times.' },
    { front: 'Detect a cycle in a directed graph?', back: 'DFS with three states (new / on current path / done). An edge to an on-path node is a cycle. Or run Kahn\'s algorithm and check whether every node was output.' },
    { front: 'Kahn\'s topological sort?', back: 'Queue all in-degree-0 nodes; pop, output, decrement neighbours\' in-degrees, queue any that hit 0. Fewer than V outputs means a cycle.' },
    { front: 'Cost of BFS / DFS?', back: 'O(V + E) time, O(V) space. On an R x C grid: O(R·C).' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          graph = {"A": ["B", "C"], "B": ["D"], "C": ["D", "E"],
                   "D": [], "E": []}
          stack, seen, order = ["A"], set(), []
          while stack:
              v = stack.pop()
              if v in seen:
                  continue
              seen.add(v)
              order.append(v)
              for nb in graph[v]:
                  stack.append(nb)
          print("".join(order))
        `,
        options: ['ACEDB', 'ABDCE', 'ABCDE', 'ACEDBD'],
        answer: 0,
        explain:
          'A stack pops the last thing pushed: C (pushed after B) is explored first, then E (pushed after D), then D, then finally B. B pushes D again, but this "mark on pop" version skips it because it is already in `seen` - so D is output once.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import deque

          grid = ["..#",
                  ".##",
                  "..."]
          dist = {(0, 0): 0}
          q = deque([(0, 0)])
          while q:
              r, c = q.popleft()
              for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                  nr, nc = r + dr, c + dc
                  if (0 <= nr < 3 and 0 <= nc < 3
                          and grid[nr][nc] == "."
                          and (nr, nc) not in dist):
                      dist[(nr, nc)] = dist[(r, c)] + 1
                      q.append((nr, nc))
          print(dist.get((2, 2)), dist.get((0, 2)), len(dist))
        `,
        options: ['4 None 6', '4 2 6', '2 None 6', '4 None 9'],
        answer: 0,
        explain:
          'The only route to the bottom-right goes down the left column and along the bottom row: 4 moves. (0, 2) is a wall, so it never gets a distance (`.get` returns None). Six open cells are reachable. BFS on a grid gives fewest moves directly.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import deque

          graph = {0: [1, 2, 3], 1: [3], 2: [3], 3: []}
          q, seen, pushes = deque([0]), set(), 0
          while q:
              v = q.popleft()
              if v in seen:
                  continue
              seen.add(v)               # marked on POP
              for nb in graph[v]:
                  q.append(nb)
                  pushes += 1
          print(pushes, len(seen))
        `,
        options: ['5 4', '3 4', '4 4', '5 6'],
        answer: 0,
        explain:
          'Node 3 is queued three times (by 0, 1 and 2) because nobody marks it until it is popped. The answer is still correct, but the queue can grow to O(E) instead of O(V). Marking on push would queue each node once: 3 pushes.' },
      { kind: 'mcq', q: 'Fewest moves for a chess knight between two squares on an empty board. Which algorithm?',
        options: ['BFS from the start square', 'DFS from the start square', 'Topological sort', 'Dijkstra is required'],
        answer: 0,
        explain:
          'Every move costs the same (1), so it is an unweighted shortest path: BFS. DFS finds *a* path, not the shortest. Dijkstra would work but adds a log factor for nothing - it\'s for weighted edges.' },
      { kind: 'mcq', q: 'Course Schedule with 3 courses and prerequisite pairs [1, 0], [2, 1], [0, 2] (pair [a, b] means b before a). What does Kahn\'s algorithm conclude?',
        options: [
          'Order 0, 1, 2',
          'Impossible: every course has in-degree 1, so the queue starts empty and the order has 0 < 3 courses',
          'Order 2, 1, 0',
          'Possible if you start with course 0',
        ],
        answer: 1,
        explain:
          'The edges 0 -> 1 -> 2 -> 0 form a cycle, so no course is free to take first. Kahn\'s algorithm detects that without any extra code: the output is shorter than the number of courses.' },
      { kind: 'mcq', q: 'Which change can make BFS quadratic when the queue gets large (say, a hub with 100,000 neighbours)?',
        options: [
          'Using `queue.pop(0)` on a list instead of `deque.popleft()`',
          'Using a set for visited',
          'Storing distances in a dict',
          'Using adjacency lists',
        ],
        answer: 0,
        explain:
          '`list.pop(0)` shifts every remaining element left: O(n) per pop, so 100,000 pops cost ~5 billion moves. `deque.popleft()` is O(1). Sets and dicts give O(1) membership; adjacency lists are the right representation.' },
      { kind: 'mcq', q: 'Undirected DFS reaches an already-visited neighbour x of node v. When is that NOT evidence of a cycle?',
        options: [
          'When x is v\'s parent - the edge you just came along',
          'When x has a smaller label than v',
          'When x is a leaf',
          'It is always a cycle',
        ],
        answer: 0,
        explain:
          'In an undirected graph each edge appears in both lists, so from v you always "see" the node you arrived from. Pass the parent into the DFS and ignore it once; any other visited neighbour closes a cycle.' },
      { kind: 'fill', q: 'BFS and DFS over a graph with V vertices and E edges run in O(_____) time. Fill in the blank.',
        accept: ['V + E', 'V+E', 'E + V', 'E+V'],
        explain:
          'Each vertex is processed once and each adjacency entry is examined once. Note it is V + E, not V · E - a common slip.' },
    ],
    exercise: { kind: 'exercise', id: 'p5-graphs-test', lang: 'python',
      prompt: md`
        **127. Word Ladder.** You may turn one word into another by changing exactly one letter, and every word you step through (including \`end\`) must be in the list \`words\`; \`begin\` itself need not be. Write \`ladder_length(begin, end, words)\` returning the number of words in the shortest such sequence from \`begin\` to \`end\` (counting both), or \`0\` if there is none.

        - All words are lowercase and the same length, and \`begin != end\`.
        - Don't build all edges up front; generate neighbours on the fly.
        - Don't modify \`words\`.
      `,
      starter: md`
        def ladder_length(begin, end, words):
            return 0
      `,
      solution: md`
        from collections import deque
        import string

        def ladder_length(begin, end, words):
            allowed = set(words)
            if end not in allowed:
                return 0
            queue = deque([(begin, 1)])
            seen = {begin}
            while queue:
                word, steps = queue.popleft()
                if word == end:
                    return steps
                for i in range(len(word)):
                    for ch in string.ascii_lowercase:
                        nxt = word[:i] + ch + word[i + 1:]
                        if nxt in allowed and nxt not in seen:
                            seen.add(nxt)
                            queue.append((nxt, steps + 1))
            return 0
      `,
      tests: [
        { name: 'cold to warm', code: md`
          words = ["cord", "card", "ward", "warm", "word", "worm", "corm"]
          r = ladder_length("cold", "warm", words)
          assert r == 5, f"got {r}"
        ` },
        { name: 'end word missing from the list', code: md`
          words = ["cord", "card", "ward", "word", "worm", "corm"]
          assert ladder_length("cold", "warm", words) == 0
        ` },
        { name: 'one step', code: 'assert ladder_length("a", "c", ["a", "b", "c"]) == 2' },
        { name: 'disconnected', code: 'assert ladder_length("abc", "xyz", ["abd", "xyz"]) == 0' },
        { name: 'finds the shortest, not the first path', code: md`
          words = ["aab", "abb", "bbb", "bbc", "bcc", "ccc", "aac", "acc"]
          r = ladder_length("aaa", "ccc", words)
          assert r == 4, f"got {r}"
        ` },
        { name: 'begin need not be in the list', code: md`
          r = ladder_length("cat", "cog", ["cot", "cog"])
          assert r == 3, f"got {r}"
        ` },
        { name: 'does not modify words', code: md`
          words = ["cord", "card", "ward", "warm"]
          ladder_length("cold", "warm", words)
          assert words == ["cord", "card", "ward", "warm"]
        ` },
        { name: 'larger dictionary stays fast', code: md`
          from itertools import product
          words = ["".join(p) for p in product("abcde", repeat=3)]
          r = ladder_length("aaa", "eee", words)
          assert r == 4, f"got {r}"
        ` },
      ],
      hints: [
        'Each word is a vertex; two words are joined if they differ in exactly one position. You want the fewest edges in an unweighted graph - which search does that?',
        'From a word, generate candidates by replacing each position with each letter a-z, keeping only those in a set of the allowed words.',
        'BFS with a deque of (word, steps) starting at (begin, 1) and a `seen` set. Return steps when you pop `end`; return 0 when the queue runs dry.',
      ] },
  },
};

export default lesson;
