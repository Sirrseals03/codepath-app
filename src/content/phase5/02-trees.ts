import { md } from '../md';
import type { Lesson } from '../types';

const TREE_NODE = md`
  class TreeNode:
      def __init__(self, val=0, left=None, right=None):
          self.val = val
          self.left = left
          self.right = right
`;

// Level-order builder in LeetCode's format: [5, 1, 4, None, None, 3, 6].
const BUILD_TREE = md`
  from collections import deque

  def build_tree(values):
      """Level-order list, None = no node: [2, 1, 3]."""
      if not values or values[0] is None:
          return None
      root = TreeNode(values[0])
      queue = deque([root])
      i = 1
      while queue and i < len(values):
          node = queue.popleft()
          if i < len(values) and values[i] is not None:
              node.left = TreeNode(values[i])
              queue.append(node.left)
          i += 1
          if i < len(values) and values[i] is not None:
              node.right = TreeNode(values[i])
              queue.append(node.right)
          i += 1
      return root
`;

const EX_HELPERS = '# --- provided helpers (keep them) ---\n' + TREE_NODE + '\n\n' + BUILD_TREE + '\n# -------------------------------------';

const ORDER_HELPERS = '# --- provided helpers (keep them) ---\n' + TREE_NODE + '\n\n' + md`
  def preorder_of(node):
      if node is None:
          return []
      return ([node.val] + preorder_of(node.left)
              + preorder_of(node.right))

  def inorder_of(node):
      if node is None:
          return []
      return (inorder_of(node.left) + [node.val]
              + inorder_of(node.right))
  # -------------------------------------
`;

const lesson: Lesson = {
  id: 'p5-trees',
  title: 'Binary trees and BSTs',
  minutes: 19,
  summary:
    'Tree vocabulary, recursive DFS in pre/in/post order, height and depth, the BST property and how to validate it, lowest common ancestor, and iterative traversal with a stack.',
  blocks: [
    { kind: 'text', md: md`
      ## Vocabulary

      A **binary tree** is linked nodes again, but each node has up to two children, \`left\` and \`right\`.

      - **Root**: the top node. **Leaf**: a node with no children.
      - **Depth** of a node: edges from the root down to it (the root has depth 0).
      - **Height** of a tree: edges on the longest root-to-leaf path. LeetCode's "maximum depth" counts *nodes* instead - always check which one a problem means.
      - Every node is the root of its own **subtree**. That's why recursion fits trees so well.
    ` },
    { kind: 'code', lang: 'text', code: md`
              4          depth 0
            /   \
           2     6       depth 1
          / \     \
         1   3     7     depth 2 (leaves: 1, 3, 7)
    ` },
    { kind: 'code', lang: 'python', code: md`
      class TreeNode:
          def __init__(self, val=0, left=None, right=None):
              self.val = val
              self.left = left
              self.right = right

      root = TreeNode(4,
                      TreeNode(2, TreeNode(1), TreeNode(3)),
                      TreeNode(6, None, TreeNode(7)))
      print(root.left.right.val, root.right.left)
    ` },
    { kind: 'mcq', q: 'A binary tree has n nodes. Roughly what are its smallest and largest possible heights?',
      options: ['log2(n) and n - 1', 'Always log2(n)', 'n / 2 and n', '1 and n'],
      answer: 0,
      explain:
        'A perfectly balanced tree doubles its width each level, so its height is about log2(n). A "stick" where every node has one child has height n - 1. This matters: recursion depth equals height, so a skewed 5,000-node tree blows Python\'s ~1000-frame recursion limit, while a balanced one is only ~12 deep.' },

    { kind: 'text', md: md`
      ## Recursive DFS: three orders

      Depth-first search goes as deep as possible before backing up. On a tree it's three lines of recursion; the only question is **when** you visit the node relative to its subtrees:

      - **Preorder**: node, left, right. Root first - copying or serialising a tree.
      - **Inorder**: left, node, right. On a BST this gives **sorted** order.
      - **Postorder**: left, right, node. When a node needs its children's answers first - heights, sizes, freeing memory.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class TreeNode:
          def __init__(self, val=0, left=None, right=None):
              self.val, self.left, self.right = val, left, right

      def preorder(node, out):
          if node is None:        # base case: empty tree
              return
          out.append(node.val)    # visit BEFORE the children
          preorder(node.left, out)
          preorder(node.right, out)

      root = TreeNode(4, TreeNode(2, TreeNode(1), TreeNode(3)),
                      TreeNode(6, None, TreeNode(7)))
      out = []
      preorder(root, out)
      print(out)      # [4, 2, 1, 3, 6, 7]
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class TreeNode:
            def __init__(self, val=0, left=None, right=None):
                self.val, self.left, self.right = val, left, right

        def inorder(n):
            if not n:
                return []
            return inorder(n.left) + [n.val] + inorder(n.right)

        def postorder(n):
            if not n:
                return []
            return postorder(n.left) + postorder(n.right) + [n.val]

        root = TreeNode(4, TreeNode(2, TreeNode(1), TreeNode(3)),
                        TreeNode(6, None, TreeNode(7)))
        print(inorder(root))
        print(postorder(root))
      `,
      options: [
        '[1, 2, 3, 4, 6, 7]\n[1, 3, 2, 7, 6, 4]',
        '[1, 2, 3, 4, 6, 7]\n[4, 2, 1, 3, 6, 7]',
        '[4, 2, 1, 3, 6, 7]\n[1, 3, 2, 7, 6, 4]',
        '[1, 2, 3, 4, 6, 7]\n[1, 3, 2, 6, 7, 4]',
      ],
      answer: 0,
      explain:
        'Inorder puts each node between its subtrees - on this BST that is sorted order. Postorder emits a node only after both subtrees: 1, 3, then their parent 2; then 7, then its parent 6; the root 4 comes last. The last option is the trap: 6 has no left child, but its right child 7 still comes before it.' },

    { kind: 'text', md: md`
      ## Height: postorder thinking

      To answer a question about a tree, ask: "if my children already gave me *their* answers, how do I combine them?" Then handle the empty tree. Height is the classic (104. Maximum Depth of Binary Tree):
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def max_depth(node):
          if node is None:
              return 0                  # empty tree: 0 nodes
          left = max_depth(node.left)   # trust the recursion
          right = max_depth(node.right)
          return 1 + max(left, right)
    ` },
    { kind: 'text', md: md`
      Every node is visited once: **O(n) time**. The call stack holds one root-to-node path: **O(h) space**, where h is the height.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class TreeNode:
            def __init__(self, val=0, left=None, right=None):
                self.val, self.left, self.right = val, left, right

        def depth(n):
            if n is None:
                return 0
            return 1 + max(depth(n.left), depth(n.right))

        def leaves(n):
            if n is None:
                return 0
            if n.left is None and n.right is None:
                return 1
            return leaves(n.left) + leaves(n.right)

        root = TreeNode(1, None, TreeNode(2, TreeNode(3)))
        print(depth(root), leaves(root), depth(None))
      `,
      options: ['3 1 0', '2 1 0', '3 1 1', '3 3 0'],
      answer: 0,
      explain:
        'The tree is a zig-zag chain 1 -> 2 -> 3, so it is 3 nodes deep (2 edges - the "2 1 0" trap counts edges). Only node 3 has no children, so there is one leaf. The empty tree has depth 0: the base case.' },

    { kind: 'text', md: md`
      ## Binary search trees

      A **BST** keeps every value in a node's **left subtree smaller** and every value in its **right subtree larger** - the whole subtree, not just the child. Then search walks one path, like binary search: O(h). That's O(log n) when balanced, but O(n) when the tree degenerates into a chain (insert 1, 2, 3, 4... in order).

      Inorder traversal of a BST yields its values sorted. Remember that: it cracks 230. Kth Smallest Element in a BST and 530. Minimum Absolute Difference in BST.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class TreeNode:
            def __init__(self, val=0, left=None, right=None):
                self.val, self.left, self.right = val, left, right

        def looks_like_bst(n):
            if n is None:
                return True
            if n.left and n.left.val >= n.val:
                return False
            if n.right and n.right.val <= n.val:
                return False
            return looks_like_bst(n.left) and looks_like_bst(n.right)

        #        5
        #      /   \
        #     3     8
        #    / \
        #   1   6
        t = TreeNode(5, TreeNode(3, TreeNode(1), TreeNode(6)),
                     TreeNode(8))
        print(looks_like_bst(t))
      `,
      options: ['True', 'False', 'RecursionError'],
      answer: 0,
      explain:
        'Every parent-child pair passes (6 > 3 is fine locally), so this check says True. But 6 sits in the *left* subtree of 5, so it must be smaller than 5 - the tree is not a BST. Its inorder is 1, 3, 6, 5, 8: not sorted. Checking only children is the classic bug in 98. Validate Binary Search Tree.' },
    { kind: 'text', md: md`
      ## Validating with a range

      The fix: pass the **allowed range** down the tree. The root may be anything: \`(-inf, inf)\`. Going **left** tightens the upper bound to the parent's value; going **right** tightens the lower bound. A node is valid if it's inside its range and both subtrees are valid.
    ` },
    { kind: 'mcq', q: 'Node 5 is the left child of 10, so 5\'s allowed range is (-inf, 10). What range does 5\'s RIGHT child get?',
      options: ['(5, inf)', '(5, 10)', '(-inf, 5)', '(-inf, 10)'],
      answer: 1,
      explain:
        'Going right from 5 raises the lower bound to 5, and the upper bound 10 is inherited: the child must be bigger than 5 but - because it is still in 10\'s left subtree - smaller than 10. Forgetting the inherited bound gives (5, inf), which is exactly the parent-child bug.' },

    { kind: 'text', md: md`
      ## Lowest common ancestor (236)

      The **LCA** of nodes p and q is the deepest node that has both in its subtree (a node counts as its own descendant). Postorder thinking again - ask each subtree "did you find p or q?":

      - If the current node is None, p or q, return it.
      - Recurse left and right. If **both** sides return something, p and q are split across me: I'm the LCA.
      - Otherwise pass up whichever side found something.

      O(n) time, O(h) space. In a **BST** it's even easier: walk down from the root; the first node whose value lies between p and q is the LCA.
    ` },
    { kind: 'mcq', q: 'Using this function on the example tree (4 with children 2 and 6; 2 has 1 and 3; 6 has a right child 7), what are LCA(1, 3), LCA(1, 7) and LCA(6, 7)?',
      lang: 'python',
      code: md`
        def lca(node, p, q):
            if node is None or node is p or node is q:
                return node
            left = lca(node.left, p, q)
            right = lca(node.right, p, q)
            if left and right:
                return node
            return left or right
      `,
      options: ['2, 4, 6', '2, 4, 4', '4, 4, 6', '2, 6, 6'],
      answer: 0,
      explain:
        '1 and 3 split at 2. 1 and 7 split at the root 4. For 6 and 7, the recursion reaches 6 and returns it immediately without looking below - correct, because 6 is an ancestor of 7 and counts as its own ancestor. The "4" trap forgets that rule.' },

    { kind: 'text', md: md`
      ## Iterative traversal with a stack

      Recursion uses the **call stack**; you can manage your own stack instead. Two reasons to: Python's recursion limit (about 1000 frames) breaks on deep, skewed trees, and some problems need to **pause** a traversal halfway (173. Binary Search Tree Iterator).

      Iterative inorder: go left as far as possible, pushing nodes; pop one, visit it, then move to its right subtree and repeat.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      def inorder_iter(root):
          out, stack, cur = [], [], root
          while cur or stack:
              while cur:              # dive left, remember path
                  stack.append(cur)
                  cur = cur.left
              cur = stack.pop()       # leftmost unvisited node
              out.append(cur.val)
              cur = cur.right         # then its right subtree
          return out
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class TreeNode:
            def __init__(self, val=0, left=None, right=None):
                self.val, self.left, self.right = val, left, right

        def mystery(root):
            out, stack = [], [root]
            while stack:
                node = stack.pop()
                if node:
                    out.append(node.val)
                    stack.append(node.left)
                    stack.append(node.right)
            return out

        root = TreeNode(4, TreeNode(2, TreeNode(1), TreeNode(3)),
                        TreeNode(6, None, TreeNode(7)))
        print(mystery(root))
      `,
      options: ['[4, 2, 1, 3, 6, 7]', '[4, 6, 7, 2, 3, 1]', '[1, 3, 2, 7, 6, 4]', '[4, 2, 6, 1, 3, 7]'],
      answer: 1,
      explain:
        'A stack is last-in, first-out: the right child is pushed last, so it is explored first. That gives node, right, left - a mirrored preorder. Push right *then* left for true preorder. Bonus: reverse this output and you get postorder (1, 3, 2, 7, 6, 4).' },
    { kind: 'mcq', q: 'For a tree with n nodes and height h, what does iterative inorder cost?',
      options: ['O(n) time, O(h) extra space', 'O(n log n) time, O(1) space', 'O(h) time, O(n) space', 'O(n) time, O(n²) space'],
      answer: 0,
      explain:
        'Each node is pushed and popped exactly once: O(n). The stack only ever holds one root-to-node path: O(h), which is between log n (balanced) and n (a chain). Same as recursion - you\'ve just made the stack explicit.' },

    { kind: 'exercise', id: 'p5-trees-ex', lang: 'python',
      prompt: md`
        **98. Validate Binary Search Tree.** Write \`is_valid_bst(root)\`.

        - Every value in a node's left subtree must be **strictly less** than the node, and every value in its right subtree **strictly greater** (so duplicates make it invalid).
        - An empty tree (\`None\`) is valid.
        - Values can be any ints, including huge and negative ones - don't use sentinels like \`-2**31\`.

        The starter only compares nodes with their children. Run the tests to see why that isn't enough, then fix it. \`build_tree\` builds a tree from a LeetCode-style level-order list.
      `,
      starter: EX_HELPERS + '\n\n' + md`
        def is_valid_bst(root):
            if root is None:
                return True
            if root.left and root.left.val >= root.val:
                return False
            if root.right and root.right.val <= root.val:
                return False
            return is_valid_bst(root.left) and is_valid_bst(root.right)
      `,
      solution: EX_HELPERS + '\n\n' + md`
        def is_valid_bst(root):
            def check(node, lo, hi):
                if node is None:
                    return True
                if not (lo < node.val < hi):
                    return False
                return (check(node.left, lo, node.val)
                        and check(node.right, node.val, hi))

            return check(root, float("-inf"), float("inf"))
      `,
      tests: [
        { name: 'small valid tree', code: 'assert is_valid_bst(build_tree([20, 10, 30])) is True' },
        { name: 'child on the wrong side', code: 'assert is_valid_bst(build_tree([8, 3, 6, None, None, 5, 9])) is False' },
        { name: 'grandchild breaks the rule (left side)', code: md`
          # 6 is in the left subtree of 5
          assert is_valid_bst(build_tree([5, 3, 8, 1, 6])) is False
        ` },
        { name: 'grandchild breaks the rule (right side)', code: md`
          # 6 is in the right subtree of 10
          assert is_valid_bst(build_tree([10, 5, 15, None, None, 6, 20])) is False
        ` },
        { name: 'duplicates are invalid', code: md`
          assert is_valid_bst(build_tree([2, 2, 2])) is False
          assert is_valid_bst(build_tree([1, 1])) is False
          assert is_valid_bst(build_tree([1, None, 1])) is False
        ` },
        { name: 'empty tree and single node', code: md`
          assert is_valid_bst(None) is True
          assert is_valid_bst(build_tree([0])) is True
        ` },
        { name: 'extreme int values', code: md`
          assert is_valid_bst(build_tree([2147483647])) is True
          assert is_valid_bst(build_tree([-2147483648, None, 2147483647])) is True
          assert is_valid_bst(build_tree([10**20, -10**20])) is True
        ` },
        { name: 'larger valid BST and a skewed chain', code: md`
          vals = [8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15]
          assert is_valid_bst(build_tree(vals)) is True
          assert is_valid_bst(build_tree([3, 2, None, 1])) is True
        ` },
      ],
      hints: [
        'Comparing a node with its children is not enough: a value deep in the left subtree must still be smaller than every ancestor it sits to the left of.',
        'Give each node an allowed open range (lo, hi). The root gets (-inf, inf). Going left, the node\'s value becomes the new hi; going right, it becomes the new lo.',
        'Write a helper `check(node, lo, hi)`: None is valid; return False unless `lo < node.val < hi`; otherwise both subtrees must pass with the tightened ranges. `float("inf")` compares fine with any int.',
      ] },
  ],
  cards: [
    { front: 'Preorder, inorder, postorder?', back: 'Node-left-right, left-node-right, left-right-node. Inorder of a BST is sorted.' },
    { front: 'Depth vs height?', back: 'Depth: edges from the root down to a node. Height: edges on the longest root-to-leaf path. (LeetCode "maximum depth" counts nodes.)' },
    { front: 'The BST property?', back: 'Every value in the left subtree < node < every value in the right subtree - whole subtrees, not just the children.' },
    { front: 'How do you validate a BST?', back: 'Pass an allowed range down: left child gets (lo, node.val), right child gets (node.val, hi). Or check the inorder sequence is strictly increasing.' },
    { front: 'LCA recursion in one breath?', back: 'Return the node if it is None, p or q; recurse both sides; if both return something this node is the LCA, else pass up the non-None side.' },
    { front: 'Cost of DFS on a tree, recursive or with a stack?', back: 'O(n) time; O(h) extra space, where h is log n when balanced and n when skewed.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          class TreeNode:
              def __init__(self, val=0, left=None, right=None):
                  self.val, self.left, self.right = val, left, right

          def walk(n, out):
              if n:
                  out.append(n.val)
                  walk(n.left, out)
                  walk(n.right, out)
                  out.append(n.val)

          out = []
          walk(TreeNode(1, TreeNode(2), TreeNode(3)), out)
          print(out)
        `,
        options: ['[1, 2, 2, 3, 3, 1]', '[1, 2, 3, 1, 2, 3]', '[1, 2, 3, 3, 2, 1]', '[2, 1, 3, 3, 1, 2]'],
        answer: 0,
        explain:
          'Each node is appended once on the way in (preorder position) and once on the way out (postorder position). Leaves have nothing in between, so they appear twice in a row; the root brackets everything.' },
      { kind: 'mcq', q: 'Preorder is [7, 3, 9, 2, 5] and inorder is [3, 7, 2, 9, 5] (values unique). What is the root\'s right child?',
        options: ['3', '9', '2', '5'],
        answer: 1,
        explain:
          'Preorder starts with the root: 7. In the inorder list, 3 is left of 7 (so the left subtree is just {3}) and {2, 9, 5} is the right subtree. Preorder lists the left subtree (3) next, then the right subtree starting with its root: 9.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class TreeNode:
              def __init__(self, val=0, left=None, right=None):
                  self.val, self.left, self.right = val, left, right

          def insert(root, v):
              if root is None:
                  return TreeNode(v)
              if v < root.val:
                  root.left = insert(root.left, v)
              else:
                  root.right = insert(root.right, v)
              return root

          def height(n):          # edges; empty tree = -1
              if n is None:
                  return -1
              return 1 + max(height(n.left), height(n.right))

          a = b = None
          for v in [4, 2, 6, 1, 3, 5, 7]:
              a = insert(a, v)
          for v in [1, 2, 3, 4, 5, 6, 7]:
              b = insert(b, v)
          print(height(a), height(b))
        `,
        options: ['2 6', '3 7', '2 2', '3 6'],
        answer: 0,
        explain:
          'Same seven values, different insertion order. Inserting the middle first builds a perfectly balanced tree (height 2). Inserting in sorted order makes every node a right child: a chain of height 6, where search degrades to O(n). Self-balancing trees (red-black, AVL) exist to prevent this.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class TreeNode:
              def __init__(self, val=0, left=None, right=None):
                  self.val, self.left, self.right = val, left, right

          def bst_lca(root, p, q):
              node = root
              while node:
                  if p < node.val and q < node.val:
                      node = node.left
                  elif p > node.val and q > node.val:
                      node = node.right
                  else:
                      return node.val

          four = TreeNode(4, TreeNode(3), TreeNode(5))
          root = TreeNode(6, TreeNode(2, TreeNode(0), four),
                          TreeNode(8, TreeNode(7), TreeNode(9)))
          print(bst_lca(root, 2, 8), bst_lca(root, 2, 4),
                bst_lca(root, 3, 5))
        `,
        options: ['6 2 4', '6 4 4', '6 2 2', '2 2 4'],
        answer: 0,
        explain:
          'Walk down while both values are on the same side. 2 and 8 split at the root 6. For 2 and 4, at node 2 one value equals the node, so the split happens there: 2. For 3 and 5, both go left at 6, right at 2, and split at 4. O(h), no recursion needed.' },
      { kind: 'predict', lang: 'python',
        code: md`
          class TreeNode:
              def __init__(self, val=0, left=None, right=None):
                  self.val, self.left, self.right = val, left, right

          def kth_smallest(root, k):
              stack, cur = [], root
              while cur or stack:
                  while cur:
                      stack.append(cur)
                      cur = cur.left
                  cur = stack.pop()
                  k -= 1
                  if k == 0:
                      return cur.val
                  cur = cur.right

          root = TreeNode(50, TreeNode(30, TreeNode(20), TreeNode(40)),
                          TreeNode(70, TreeNode(60)))
          print([kth_smallest(root, k) for k in (1, 4, 5)])
        `,
        options: ['[20, 50, 60]', '[20, 40, 60]', '[50, 30, 20]', '[20, 50, 70]'],
        answer: 0,
        explain:
          'Iterative inorder visits 20, 30, 40, 50, 60, 70 and stops at the k-th visit. This is 230. Kth Smallest Element in a BST, and it stops early: it only does O(h + k) work instead of building the whole sorted list.' },
      { kind: 'mcq', q: 'You validate a BST by collecting its inorder traversal. Which check is correct?',
        options: [
          'Each value is >= the previous one',
          'Each value is > the previous one',
          'Each value is > its parent\'s value',
          'The last value is the maximum',
        ],
        answer: 1,
        explain:
          'Inorder of a valid BST is *strictly* increasing - an equal neighbour means a duplicate, which a strict BST forbids. Comparing with the parent only checks local pairs, and "last is max" misses violations in the middle.' },
      { kind: 'mcq', q: 'A recursive DFS crashes with RecursionError on a 5,000-node tree. What is the most likely shape of the tree, and the fix?',
        options: [
          'Perfectly balanced; use BFS',
          'A long chain (height ~5,000); use an explicit stack or BFS',
          'Very wide at the bottom; use recursion with memoisation',
          'Not a BST; validate it first',
        ],
        answer: 1,
        explain:
          'Recursion depth equals the height. A balanced 5,000-node tree is only ~12 levels deep; a skewed one is ~5,000 deep, past Python\'s ~1000 limit. An explicit stack (or a queue for BFS) lives on the heap and has no such limit.' },
      { kind: 'fill', q: 'Which traversal order visits left subtree, right subtree, then the node? (one word)',
        accept: ['postorder', 'post-order', 'Postorder', 'Post-order', 'post order', 'Post order'],
        explain:
          'Postorder: the node comes after (post) both children. Use it when a node needs its children\'s results first - heights, subtree sums, deleting a tree.' },
    ],
    exercise: { kind: 'exercise', id: 'p5-trees-test', lang: 'python',
      prompt: md`
        **105. Construct Binary Tree from Preorder and Inorder Traversal.** Write \`build_from_orders(preorder, inorder)\` that rebuilds the tree and returns its root (\`None\` for empty input). All values are unique.

        - Aim for O(n): look positions up in a dict instead of calling \`inorder.index\` at every node.
        - Don't modify the input lists.

        \`preorder_of\` and \`inorder_of\` are provided; the tests use them to check your tree.
      `,
      starter: ORDER_HELPERS + '\n\n' + md`
        def build_from_orders(preorder, inorder):
            # your code here
            return None
      `,
      solution: ORDER_HELPERS + '\n\n' + md`
        def build_from_orders(preorder, inorder):
            pos = {v: i for i, v in enumerate(inorder)}
            it = iter(preorder)

            def build(lo, hi):          # subtree = inorder[lo:hi]
                if lo >= hi:
                    return None
                val = next(it)          # next preorder value = root
                node = TreeNode(val)
                mid = pos[val]
                node.left = build(lo, mid)
                node.right = build(mid + 1, hi)
                return node

            return build(0, len(inorder))
      `,
      tests: [
        { name: 'small example', code: md`
          pre, ino = [1, 2, 4, 5, 3, 6], [4, 2, 5, 1, 6, 3]
          root = build_from_orders(pre, ino)
          assert root is not None and root.val == 1
          assert root.left.val == 2 and root.right.val == 3
          assert root.right.left.val == 6 and root.right.right is None
          assert preorder_of(root) == pre and inorder_of(root) == ino
        ` },
        { name: 'empty input gives None', code: 'assert build_from_orders([], []) is None' },
        { name: 'single node', code: md`
          root = build_from_orders([1], [1])
          assert root.val == 1 and root.left is None and root.right is None
        ` },
        { name: 'left-leaning chain', code: md`
          root = build_from_orders([3, 2, 1], [1, 2, 3])
          assert root.val == 3 and root.right is None
          assert root.left.val == 2 and root.left.left.val == 1
        ` },
        { name: 'right-leaning chain', code: md`
          root = build_from_orders([1, 2, 3], [1, 2, 3])
          assert root.left is None and root.right.val == 2
          assert root.right.right.val == 3
        ` },
        { name: 'not a BST, negative values', code: md`
          root = build_from_orders([-1, 8, 0, 5], [8, -1, 5, 0])
          assert root.val == -1 and root.left.val == 8
          assert root.right.val == 0 and root.right.left.val == 5
        ` },
        { name: 'does not modify the inputs', code: md`
          pre, ino = [4, 2, 1, 3, 6, 5, 7], [1, 2, 3, 4, 5, 6, 7]
          build_from_orders(pre, ino)
          assert pre == [4, 2, 1, 3, 6, 5, 7] and ino == [1, 2, 3, 4, 5, 6, 7]
        ` },
        { name: 'random 200-node tree round-trips', code: md`
          import random
          rng = random.Random(5)
          vals = rng.sample(range(10_000), 200)
          src = None
          for v in vals:                  # random BST-shaped tree
              if src is None:
                  src = TreeNode(v)
                  continue
              node = src
              while True:
                  side = "left" if v < node.val else "right"
                  if getattr(node, side) is None:
                      setattr(node, side, TreeNode(v))
                      break
                  node = getattr(node, side)
          pre, ino = preorder_of(src), inorder_of(src)
          root = build_from_orders(pre, ino)
          assert preorder_of(root) == pre and inorder_of(root) == ino
        ` },
      ],
      hints: [
        'The first preorder value is the root. Find it in inorder: everything to its left forms the left subtree, everything to its right the right subtree.',
        'Preorder lists the whole left subtree before the right one. So if you consume preorder values left to right while building the left subtree first, the next unused value is always the root of the subtree you are about to build.',
        'Precompute `pos = {value: index}` for inorder. Recurse on inorder index ranges `build(lo, hi)`, taking `next(...)` from a preorder iterator for each node; an empty range returns None.',
      ] },
  },
};

export default lesson;
