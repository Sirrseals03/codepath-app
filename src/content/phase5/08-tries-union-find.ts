import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p5-tries-union-find',
  title: 'Tries and union-find',
  minutes: 18,
  summary:
    'Two specialist structures interviewers love: tries for prefix search (insert, search, startsWith, word search) and union-find with path compression and union by rank for connectivity.',
  blocks: [
    { kind: 'text', md: md`
      ## Tries: a tree of prefixes

      A **trie** (prefix tree, pronounced "try") stores strings one character per level. Each node maps a character to a child node, plus a flag for "a word ends here". Words that share a prefix share a path, so autocomplete, spell-checking and "does any word start with \`pre\`?" cost **O(length of the query)** - no matter how many words are stored.
    ` },
    { kind: 'code', lang: 'text', code: md`
      words: car, cat, do

      root
       +-- c -- a --+-- r  (end)
       |            +-- t  (end)
       +-- d -- o  (end)
    ` },
    { kind: 'code', lang: 'python', code: md`
      class TrieNode:
          def __init__(self):
              self.children = {}     # char -> TrieNode
              self.is_word = False

      class Trie:                    # 208. Implement Trie
          def __init__(self):
              self.root = TrieNode()

          def insert(self, word):
              node = self.root
              for ch in word:
                  node = node.children.setdefault(ch, TrieNode())
              node.is_word = True

          def _walk(self, s):        # node for prefix s, or None
              node = self.root
              for ch in s:
                  node = node.children.get(ch)
                  if node is None:
                      return None
              return node

          def search(self, word):
              node = self._walk(word)
              return node is not None and node.is_word

          def starts_with(self, prefix):
              return self._walk(prefix) is not None
    ` },
    { kind: 'text', md: md`
      \`search\` and \`starts_with\` walk the same path. The only difference is the end flag: "ca" is a *prefix* of stored words but not itself a word. Forgetting the flag is the number one trie bug.

      In Python interviews, a trie is often just **nested dicts**, with a special key such as \`"$"\` marking the end of a word:
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        END = "$"
        trie = {}
        for word in ["car", "cat", "do"]:
            node = trie
            for ch in word:
                node = node.setdefault(ch, {})
            node[END] = True

        def find(s):
            node = trie
            for ch in s:
                if ch not in node:
                    return None
                node = node[ch]
            return node

        print(find("ca") is not None, END in find("ca"),
              END in find("cat"))
        print(sorted(trie["c"]["a"]), find("dog"))
      `,
      options: [
        "True False True\n['r', 't'] None",
        "True True True\n['r', 't'] None",
        "False False True\n['r', 't'] None",
        "True False True\n['$', 'r', 't'] None",
      ],
      answer: 0,
      explain:
        '"ca" exists as a path (so it is a prefix) but has no end marker (so it is not a word); "cat" has one. The node after "ca" holds only the children r and t - the "$" markers live one level deeper. "dog" falls off the trie at "g", so `find` returns None.' },
    { kind: 'mcq', q: 'A trie holds 1,000,000 words. What does `starts_with("inter")` cost?',
      options: [
        'O(5) - one step per character of the query',
        'O(1,000,000)',
        'O(log 1,000,000)',
        'O(5 × 1,000,000)',
      ],
      answer: 0,
      explain:
        'The walk follows one child per character and never looks at other words. (A sorted list with `bisect` needs O(L log n); scanning a set needs O(n·L).) The price is memory: one node per distinct prefix.' },

    { kind: 'text', md: md`
      ## Word search with a trie (212 intuition)

      79. Word Search looks for **one** word in a letter grid with backtracking. 212. Word Search II asks for **many** words at once - and running 79 once per word repeats the same grid walks over and over.

      Instead, insert every word into a trie and run **one** DFS from each cell, walking the trie alongside the grid. The moment the path so far isn't a prefix of any word (no child for the next letter), stop. The trie prunes the search for all words at once. When you reach a node with the end flag, record that word.
    ` },
    { kind: 'mcq', q: 'In the 212 DFS you are at the trie node for "ca", which has children r and t. The next grid letter is "x". What do you do?',
      options: [
        'Stop exploring in that direction - no word starts with "cax"',
        'Keep going; a word might appear further along',
        'Restart from the trie root',
        'Insert "cax" into the trie',
      ],
      answer: 0,
      explain:
        'No child for "x" means no dictionary word has the prefix "cax", so every path through that cell is dead. This is the whole point of the trie: one dictionary lookup per step prunes the search for every word together.' },

    { kind: 'text', md: md`
      ## Union-find: who is connected to whom?

      **Union-find** (disjoint set union, DSU) tracks a collection of non-overlapping groups with two operations:

      - \`find(x)\`: which group is x in? It returns the group's representative, its **root**.
      - \`union(a, b)\`: merge the groups containing a and b.

      Every element points to a **parent**; a root points to itself, and \`find\` follows parents up to the root. It's perfect for connectivity that **grows over time**: friendships forming, cables installed, accounts merged.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        parent = list(range(6))       # everyone starts alone

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        def union(a, b):
            parent[find(a)] = find(b)

        union(0, 1)
        union(1, 2)
        union(3, 4)
        print([find(x) for x in range(6)])
      `,
      options: ['[2, 2, 2, 4, 4, 5]', '[0, 0, 0, 3, 3, 5]', '[1, 2, 2, 4, 4, 5]', '[2, 2, 2, 4, 4, 4]'],
      answer: 0,
      explain:
        'union(0, 1) makes 1 the parent of 0; union(1, 2) makes 2 the parent of 1. `find(0)` follows 0 -> 1 -> 2, so the root is 2 - the third option is the raw parent list, not the roots. 5 was never united with anything, so it is its own group.' },

    { kind: 'text', md: md`
      ## Two optimisations

      Unlucky unions build long chains, and then \`find\` is O(n). Two fixes, normally used together:

      - **Path compression**: after finding the root, point every node on the path straight at it, so the next \`find\` is one hop.
      - **Union by rank** (or by size): attach the **shorter** tree under the taller one, so trees stay flat.

      Together they make each operation **O(α(n))** amortised - the inverse Ackermann function, which is at most 4 for any input that fits in the universe. Treat it as O(1).
    ` },
    { kind: 'code', lang: 'python', code: md`
      class DSU:
          def __init__(self, n):
              self.parent = list(range(n))
              self.rank = [0] * n

          def find(self, x):
              if self.parent[x] != x:
                  # path compression: point straight at the root
                  self.parent[x] = self.find(self.parent[x])
              return self.parent[x]

          def union(self, a, b):
              ra, rb = self.find(a), self.find(b)
              if ra == rb:
                  return False           # already connected
              if self.rank[ra] < self.rank[rb]:
                  ra, rb = rb, ra
              self.parent[rb] = ra       # shorter under taller
              if self.rank[ra] == self.rank[rb]:
                  self.rank[ra] += 1
              return True

      d = DSU(4)
      print(d.union(0, 1), d.union(1, 0), d.find(1) == d.find(0))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        parent = [1, 2, 3, 4, 4]       # a chain: 0->1->2->3->4

        def find(x):
            if parent[x] != x:
                parent[x] = find(parent[x])
            return parent[x]

        print(find(0))
        print(parent)
      `,
      options: ['4\n[4, 4, 4, 4, 4]', '4\n[1, 2, 3, 4, 4]', '4\n[4, 2, 3, 4, 4]', '0\n[4, 4, 4, 4, 4]'],
      answer: 0,
      explain:
        'The recursion reaches the root 4, and on the way back *every* node on the path gets `parent = 4`, not just node 0. One expensive find flattens the whole chain, so later finds on any of these nodes are a single hop.' },

    { kind: 'text', md: md`
      ## Components and redundant edges

      - **Counting components**: start with n groups. Every union that actually merges two groups (returns True) reduces the count by one.
      - **Cycle / redundant edge**: in an undirected graph, if \`union(a, b)\` finds a and b **already** share a root, the edge (a, b) closes a cycle. Adding edges in order, the first such edge is redundant.

      Union-find shines when edges arrive one at a time and you query connectivity in between - a DFS would have to start over after every edge. It can also solve 200. Number of Islands (union neighbouring land cells) and 128. Longest Consecutive Sequence.
    ` },
    { kind: 'mcq', q: 'n = 5 nodes; the edges (0, 1), (1, 2), (3, 4), (2, 0) are added in that order with union-find. How many components are left, and which edge was redundant?',
      options: [
        '2 components; (2, 0) was redundant',
        '2 components; no edge was redundant',
        '1 component; (3, 4) was redundant',
        '3 components; (2, 0) was redundant',
      ],
      answer: 0,
      explain:
        'Start with 5 groups. (0, 1), (1, 2) and (3, 4) each merge two groups: 5 - 3 = 2 components, {0, 1, 2} and {3, 4}. When (2, 0) arrives, 2 and 0 already share a root, so union returns False - that edge closes the cycle 0-1-2.' },
    { kind: 'mcq', q: 'When is BFS or DFS a better fit than union-find?',
      options: [
        'When you need an actual path or shortest distance, not just "are these connected?"',
        'When edges keep arriving and you query connectivity in between',
        'When there are millions of nodes',
        'Never - union-find is always better',
      ],
      answer: 0,
      explain:
        'Union-find only knows group membership; it has no idea which edges connect two nodes or how far apart they are. For paths and distances, search the graph. For incremental "same group?" questions, union-find is hard to beat.' },

    { kind: 'exercise', id: 'p5-tries-union-find-ex', lang: 'python',
      prompt: md`
        **Redundant cable.** A network of \`n\` routers labelled \`1..n\` was first wired as a tree, then one extra cable was added, creating exactly one cycle. \`edges\` lists all n cables (as \`[a, b]\` lists) in the order they were installed.

        Write \`redundant_cable(edges)\` returning the cable you can unplug to get a tree again. If several would work, return the one installed **last**.

        - Use union-find with path compression and union by rank (or size).
        - Two tests are 2,000-router chains: without union by rank, a recursive \`find\` can hit Python's recursion limit.
      `,
      starter: md`
        def redundant_cable(edges):
            # The last cable installed? Not always...
            return edges[-1]
      `,
      solution: md`
        def redundant_cable(edges):
            n = len(edges)
            parent = list(range(n + 1))      # routers are 1..n
            rank = [0] * (n + 1)

            def find(x):
                if parent[x] != x:
                    parent[x] = find(parent[x])
                return parent[x]

            for a, b in edges:
                ra, rb = find(a), find(b)
                if ra == rb:
                    return [a, b]            # already connected
                if rank[ra] < rank[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                if rank[ra] == rank[rb]:
                    rank[ra] += 1
            return []
      `,
      tests: [
        { name: 'triangle', code: md`
          r = redundant_cable([[1, 3], [2, 3], [1, 2]])
          assert list(r) == [1, 2], f"got {r}"
        ` },
        { name: 'the cycle closes before the last cable', code: md`
          r = redundant_cable([[1, 2], [2, 3], [3, 1], [3, 4]])
          assert list(r) == [3, 1], f"got {r}"
        ` },
        { name: 'longer cycle', code: md`
          r = redundant_cable([[1, 2], [2, 3], [3, 4], [4, 1], [2, 5]])
          assert list(r) == [4, 1], f"got {r}"
        ` },
        { name: 'cycle closes in the middle of the list', code: md`
          r = redundant_cable([[2, 3], [5, 2], [1, 5], [3, 1], [4, 2]])
          assert list(r) == [3, 1], f"got {r}"
        ` },
        { name: 'duplicate cable between the same two routers', code: md`
          r = redundant_cable([[1, 2], [2, 3], [2, 1]])
          assert list(r) == [2, 1], f"got {r}"
        ` },
        { name: 'long list with the extra cable in the middle', code: md`
          n = 2000
          edges = [[i, i + 1] for i in range(1, n)]
          edges.insert(500, [1, 1000])
          r = redundant_cable(edges)
          assert list(r) == [999, 1000], f"got {r}"
        ` },
        { name: '2,000-router chain, extra cable last', code: md`
          n = 2000
          edges = [[i, i + 1] for i in range(1, n)] + [[1, n]]
          r = redundant_cable(edges)
          assert list(r) == [1, n], f"got {r}"
        ` },
        { name: '2,000-router chain wired the other way round', code: md`
          n = 2000
          edges = [[i + 1, i] for i in range(1, n)] + [[n, 1]]
          r = redundant_cable(edges)
          assert list(r) == [n, 1], f"got {r}"
        ` },
      ],
      hints: [
        'Install the cables one by one. A cable is redundant exactly when its two ends are already connected by earlier cables.',
        'Union-find answers "already connected?" with `find(a) == find(b)`. Routers are numbered 1..n, so make the parent list n + 1 long.',
        'For each edge: if the roots match, return it. Otherwise attach the lower-rank root under the higher-rank one (bump the rank on a tie). The first edge that fails to merge is the answer.',
      ] },
  ],
  cards: [
    { front: 'What does a trie node hold?', back: 'A dict of children (char -> node) and an "end of word" flag.' },
    { front: 'search vs startsWith in a trie?', back: 'Both walk the characters; search also requires the end-of-word flag on the final node.' },
    { front: 'Cost of trie insert / search?', back: 'O(L) for a string of length L, independent of how many words are stored. Memory: one node per distinct prefix.' },
    { front: 'Union-find operations and cost?', back: 'find(x) returns the root; union(a, b) merges two roots. With path compression + union by rank: O(α(n)) amortised - effectively O(1).' },
    { front: 'Path compression vs union by rank?', back: 'Compression: during find, point every node on the path at the root. Rank: attach the shorter tree under the taller one.' },
    { front: 'Detect a cycle with union-find?', back: 'An undirected edge whose endpoints already share a root closes a cycle.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          trie, nodes = {}, 0
          for w in ["tea", "ten", "to", "tea", "inn"]:
              node = trie
              for ch in w:
                  if ch not in node:
                      node[ch] = {}
                      nodes += 1
                  node = node[ch]
              node["$"] = True
          print(nodes, len(trie), sorted(trie["t"]))
        `,
        options: ["8 2 ['e', 'o']", "14 2 ['e', 'o']", "11 2 ['e', 'o']", "8 5 ['e', 'o']"],
        answer: 0,
        explain:
          'New nodes: t, e, a (tea); n (ten shares t-e); o (to shares t); i, n, n (inn). The second "tea" adds nothing. That is 8 nodes for 14 characters of input - shared prefixes are the memory win. The root has two children, t and i.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class Node:
              def __init__(self):
                  self.kids = {}
                  self.count = 0       # words passing through

          root = Node()
          for w in ["app", "apple", "apt", "bat", "app"]:
              node = root
              for ch in w:
                  node = node.kids.setdefault(ch, Node())
                  node.count += 1

          def prefix_count(p):
              node = root
              for ch in p:
                  if ch not in node.kids:
                      return 0
                  node = node.kids[ch]
              return node.count

          print(prefix_count("ap"), prefix_count("app"),
                prefix_count("c"))
        `,
        options: ['4 3 0', '3 2 0', '4 2 0', '3 3 0'],
        answer: 0,
        explain:
          'Every insertion increments the count on each node along its path. "app" (twice), "apple" and "apt" pass through "ap": 4. "app" twice and "apple" pass through "app": 3. Duplicates count twice because the counter is per insertion. "c" is not in the trie: 0.' },
      { kind: 'predict', lang: 'python',
        code: md`
          parent = list(range(6))
          size = [1] * 6

          def find(x):
              while parent[x] != x:
                  x = parent[x]
              return x

          def union(a, b):
              ra, rb = find(a), find(b)
              if ra == rb:
                  return False
              if size[ra] < size[rb]:
                  ra, rb = rb, ra
              parent[rb] = ra
              size[ra] += size[rb]
              return True

          pairs = [(0, 1), (2, 3), (1, 3), (0, 2), (4, 5)]
          results = [union(a, b) for a, b in pairs]
          print(results, find(3), size[find(5)])
        `,
        options: [
          '[True, True, True, False, True] 0 2',
          '[True, True, True, True, True] 0 2',
          '[True, True, True, False, True] 2 2',
          '[True, True, True, False, True] 0 6',
        ],
        answer: 0,
        explain:
          '(1, 3) merges the groups rooted at 0 and 2 (equal sizes, so 2 goes under 0). By then 0 and 2 are already connected, so (0, 2) returns False. find(3) climbs 3 -> 2 -> 0. The group {4, 5} has size 2.' },
      { kind: 'mcq', q: 'Solving 200. Number of Islands with union-find: what do you union, and how do you get the answer?',
        options: [
          'Union each land cell with its land neighbours (right and down are enough); islands = land cells minus successful unions',
          'Union every water cell with the nearest land cell; islands = water cells',
          'Union each row with each column; islands = rows + columns',
          'Union every cell with (0, 0); islands = 1',
        ],
        answer: 0,
        explain:
          'Each land cell starts as its own group. Every union that merges two different groups reduces the number of groups by one, so the islands left = land cells - successful unions. Checking only right and down still sees every adjacent pair once.' },
      { kind: 'mcq', q: 'Why does union by rank alone (without path compression) keep `find` at O(log n)?',
        options: [
          'A tree\'s height only grows when two equal-rank trees merge, which at least doubles its size - so height <= log2(n)',
          'Because ranks are kept sorted',
          'Because find is recursive',
          'It doesn\'t - find stays O(n)',
        ],
        answer: 0,
        explain:
          'Attaching the shorter tree under the taller one doesn\'t increase the height. Height grows by 1 only when equal ranks meet, and a tree of rank r has at least 2^r nodes. Path compression then pushes the amortised cost down to near-constant.' },
      { kind: 'mcq', q: 'Autocomplete: return every stored word that starts with prefix p (length L). The matching words have K characters in total. Cost with a trie?',
        options: [
          'O(L + K): walk to p\'s node, then DFS only its subtree',
          'O(n · L) over all n stored words',
          'O(log n)',
          'O(L) - no matter how many matches',
        ],
        answer: 0,
        explain:
          'The walk costs L; after that you only visit nodes under the prefix, and the output itself is K characters, so you can\'t beat O(K). Production autocomplete also stores the top suggestions at each node to answer in O(L).' },
      { kind: 'mcq', q: '211. Design Add and Search Words: `search` patterns may contain "." (any letter). How does the trie search change?',
        options: [
          'At a "." recurse into every child; at a letter follow only that child; at the end check the end flag',
          'Replace each "." with "a" and search once',
          'Scan every stored word and compare letter by letter',
          'Store every possible pattern when inserting a word',
        ],
        answer: 0,
        explain:
          'Dots turn the single walk into a small DFS that branches only where the pattern is open. Missing children still prune the search. Pre-storing every pattern would multiply memory by 2^L per word.' },
      { kind: 'fill', q: 'With union-find, an undirected edge (a, b) closes a cycle when `find(a) ____ find(b)`. Type the operator.',
        accept: ['=='],
        explain:
          'Equal roots mean a and b are already in the same group, so the new edge adds a second route between them: a cycle. (Avoid `is` for comparing ints - it checks identity and only happens to work for small numbers.)' },
    ],
    exercise: { kind: 'exercise', id: 'p5-tries-union-find-test', lang: 'python',
      prompt: md`
        **211. Design Add and Search Words Data Structure.** Implement a \`WordDictionary\` class:

        - \`add_word(word)\` stores a lowercase word.
        - \`search(pattern)\` returns True if some stored word matches the whole pattern. A \`.\` in the pattern matches any single letter; other letters must match exactly. A prefix of a stored word is not a match.

        Use a trie and branch only at dots. Each instance keeps its own words.
      `,
      starter: md`
        class WordDictionary:
            def __init__(self):
                self.words = []

            def add_word(self, word):
                self.words.append(word)

            def search(self, pattern):
                return pattern in self.words    # no "." support yet
      `,
      solution: md`
        class WordDictionary:
            END = "$"

            def __init__(self):
                self.root = {}

            def add_word(self, word):
                node = self.root
                for ch in word:
                    node = node.setdefault(ch, {})
                node[self.END] = True

            def search(self, pattern):
                def go(node, i):
                    if i == len(pattern):
                        return self.END in node
                    ch = pattern[i]
                    if ch == ".":
                        return any(go(child, i + 1)
                                   for key, child in node.items()
                                   if key != self.END)
                    child = node.get(ch)
                    return child is not None and go(child, i + 1)

                return go(self.root, 0)
      `,
      tests: [
        { name: 'exact words and dots', code: md`
          d = WordDictionary()
          for w in ["cat", "cut", "cot"]:
              d.add_word(w)
          assert d.search("cot") is True
          assert d.search("cap") is False
          assert d.search("c.t") is True
          assert d.search(".ut") is True
          assert d.search("...") is True
          assert d.search(".a.") is True
          assert d.search(".e.") is False
        ` },
        { name: 'length must match', code: md`
          d = WordDictionary()
          for w in ["cat", "cut"]:
              d.add_word(w)
          assert d.search("....") is False
          assert d.search(".") is False
          assert d.search("ca") is False
        ` },
        { name: 'a prefix is not a word', code: md`
          d = WordDictionary()
          d.add_word("apple")
          assert d.search("app") is False
          assert d.search("app..") is True
          assert d.search("apple.") is False
        ` },
        { name: 'empty dictionary', code: md`
          d = WordDictionary()
          assert d.search("a") is False
          assert d.search(".") is False
        ` },
        { name: 'dots in different positions', code: md`
          d = WordDictionary()
          for w in ["at", "and", "an", "add"]:
              d.add_word(w)
          assert d.search("a") is False
          assert d.search(".at") is False
          assert d.search("an.") is True
          assert d.search("a.d") is True
          assert d.search("a.") is True
          assert d.search("..") is True
        ` },
        { name: 'separate instances do not share words', code: md`
          d1, d2 = WordDictionary(), WordDictionary()
          d1.add_word("x")
          assert d1.search("x") is True
          assert d2.search("x") is False, "words leaked between instances"
        ` },
        { name: '2,000 words stay fast', code: md`
          import random
          rng = random.Random(211)
          d = WordDictionary()
          letters = "abcdefghij"
          for _ in range(2000):
              d.add_word("".join(rng.choice(letters) for _ in range(6)))
          assert d.search("......") is True
          assert d.search(".....z") is False
          assert d.search("z.....") is False
        ` },
      ],
      hints: [
        'Store the words in a trie (nested dicts work well), with a marker such as "$" for "a word ends here". Create it in `__init__` so each instance has its own.',
        'Search recursively with (node, index). A letter follows a single child; a "." must try every child (skipping the end marker).',
        'When the index reaches the end of the pattern, return whether the end marker is present. Use `any(...)` for the dot case so you stop at the first match.',
      ] },
  },
};

export default lesson;
