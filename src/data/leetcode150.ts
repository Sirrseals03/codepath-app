// LeetCode "Top Interview 150" study plan: titles, numbers and difficulty only.
// Problem statements live on leetcode.com — the app links out to them.

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface LcProblem {
  num: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  category: string;
  order: number; // position in the study plan
}

type Row = [number, string, 'E' | 'M' | 'H'];

const plan: [string, Row[]][] = [
  ['Array / String', [
    [88, 'Merge Sorted Array', 'E'],
    [27, 'Remove Element', 'E'],
    [26, 'Remove Duplicates from Sorted Array', 'E'],
    [80, 'Remove Duplicates from Sorted Array II', 'M'],
    [169, 'Majority Element', 'E'],
    [189, 'Rotate Array', 'M'],
    [121, 'Best Time to Buy and Sell Stock', 'E'],
    [122, 'Best Time to Buy and Sell Stock II', 'M'],
    [55, 'Jump Game', 'M'],
    [45, 'Jump Game II', 'M'],
    [274, 'H-Index', 'M'],
    [380, 'Insert Delete GetRandom O(1)', 'M'],
    [238, 'Product of Array Except Self', 'M'],
    [134, 'Gas Station', 'M'],
    [135, 'Candy', 'H'],
    [42, 'Trapping Rain Water', 'H'],
    [13, 'Roman to Integer', 'E'],
    [12, 'Integer to Roman', 'M'],
    [58, 'Length of Last Word', 'E'],
    [14, 'Longest Common Prefix', 'E'],
    [151, 'Reverse Words in a String', 'M'],
    [6, 'Zigzag Conversion', 'M'],
    [28, 'Find the Index of the First Occurrence in a String', 'E'],
    [68, 'Text Justification', 'H'],
  ]],
  ['Two Pointers', [
    [125, 'Valid Palindrome', 'E'],
    [392, 'Is Subsequence', 'E'],
    [167, 'Two Sum II - Input Array Is Sorted', 'M'],
    [11, 'Container With Most Water', 'M'],
    [15, '3Sum', 'M'],
  ]],
  ['Sliding Window', [
    [209, 'Minimum Size Subarray Sum', 'M'],
    [3, 'Longest Substring Without Repeating Characters', 'M'],
    [30, 'Substring with Concatenation of All Words', 'H'],
    [76, 'Minimum Window Substring', 'H'],
  ]],
  ['Matrix', [
    [36, 'Valid Sudoku', 'M'],
    [54, 'Spiral Matrix', 'M'],
    [48, 'Rotate Image', 'M'],
    [73, 'Set Matrix Zeroes', 'M'],
    [289, 'Game of Life', 'M'],
  ]],
  ['Hashmap', [
    [383, 'Ransom Note', 'E'],
    [205, 'Isomorphic Strings', 'E'],
    [290, 'Word Pattern', 'E'],
    [242, 'Valid Anagram', 'E'],
    [49, 'Group Anagrams', 'M'],
    [1, 'Two Sum', 'E'],
    [202, 'Happy Number', 'E'],
    [219, 'Contains Duplicate II', 'E'],
    [128, 'Longest Consecutive Sequence', 'M'],
  ]],
  ['Intervals', [
    [228, 'Summary Ranges', 'E'],
    [56, 'Merge Intervals', 'M'],
    [57, 'Insert Interval', 'M'],
    [452, 'Minimum Number of Arrows to Burst Balloons', 'M'],
  ]],
  ['Stack', [
    [20, 'Valid Parentheses', 'E'],
    [71, 'Simplify Path', 'M'],
    [155, 'Min Stack', 'M'],
    [150, 'Evaluate Reverse Polish Notation', 'M'],
    [224, 'Basic Calculator', 'H'],
  ]],
  ['Linked List', [
    [141, 'Linked List Cycle', 'E'],
    [2, 'Add Two Numbers', 'M'],
    [21, 'Merge Two Sorted Lists', 'E'],
    [138, 'Copy List with Random Pointer', 'M'],
    [92, 'Reverse Linked List II', 'M'],
    [25, 'Reverse Nodes in k-Group', 'H'],
    [19, 'Remove Nth Node From End of List', 'M'],
    [82, 'Remove Duplicates from Sorted List II', 'M'],
    [61, 'Rotate List', 'M'],
    [86, 'Partition List', 'M'],
    [146, 'LRU Cache', 'M'],
  ]],
  ['Binary Tree General', [
    [104, 'Maximum Depth of Binary Tree', 'E'],
    [100, 'Same Tree', 'E'],
    [226, 'Invert Binary Tree', 'E'],
    [101, 'Symmetric Tree', 'E'],
    [105, 'Construct Binary Tree from Preorder and Inorder Traversal', 'M'],
    [106, 'Construct Binary Tree from Inorder and Postorder Traversal', 'M'],
    [117, 'Populating Next Right Pointers in Each Node II', 'M'],
    [114, 'Flatten Binary Tree to Linked List', 'M'],
    [112, 'Path Sum', 'E'],
    [129, 'Sum Root to Leaf Numbers', 'M'],
    [124, 'Binary Tree Maximum Path Sum', 'H'],
    [173, 'Binary Search Tree Iterator', 'M'],
    [222, 'Count Complete Tree Nodes', 'E'],
    [236, 'Lowest Common Ancestor of a Binary Tree', 'M'],
  ]],
  ['Binary Tree BFS', [
    [199, 'Binary Tree Right Side View', 'M'],
    [637, 'Average of Levels in Binary Tree', 'E'],
    [102, 'Binary Tree Level Order Traversal', 'M'],
    [103, 'Binary Tree Zigzag Level Order Traversal', 'M'],
  ]],
  ['Binary Search Tree', [
    [530, 'Minimum Absolute Difference in BST', 'E'],
    [230, 'Kth Smallest Element in a BST', 'M'],
    [98, 'Validate Binary Search Tree', 'M'],
  ]],
  ['Graph General', [
    [200, 'Number of Islands', 'M'],
    [130, 'Surrounded Regions', 'M'],
    [133, 'Clone Graph', 'M'],
    [399, 'Evaluate Division', 'M'],
    [207, 'Course Schedule', 'M'],
    [210, 'Course Schedule II', 'M'],
  ]],
  ['Graph BFS', [
    [909, 'Snakes and Ladders', 'M'],
    [433, 'Minimum Genetic Mutation', 'M'],
    [127, 'Word Ladder', 'H'],
  ]],
  ['Trie', [
    [208, 'Implement Trie (Prefix Tree)', 'M'],
    [211, 'Design Add and Search Words Data Structure', 'M'],
    [212, 'Word Search II', 'H'],
  ]],
  ['Backtracking', [
    [17, 'Letter Combinations of a Phone Number', 'M'],
    [77, 'Combinations', 'M'],
    [46, 'Permutations', 'M'],
    [39, 'Combination Sum', 'M'],
    [52, 'N-Queens II', 'H'],
    [22, 'Generate Parentheses', 'M'],
    [79, 'Word Search', 'M'],
  ]],
  ['Divide & Conquer', [
    [108, 'Convert Sorted Array to Binary Search Tree', 'E'],
    [148, 'Sort List', 'M'],
    [427, 'Construct Quad Tree', 'M'],
    [23, 'Merge k Sorted Lists', 'H'],
  ]],
  ["Kadane's Algorithm", [
    [53, 'Maximum Subarray', 'M'],
    [918, 'Maximum Sum Circular Subarray', 'M'],
  ]],
  ['Binary Search', [
    [35, 'Search Insert Position', 'E'],
    [74, 'Search a 2D Matrix', 'M'],
    [162, 'Find Peak Element', 'M'],
    [33, 'Search in Rotated Sorted Array', 'M'],
    [34, 'Find First and Last Position of Element in Sorted Array', 'M'],
    [153, 'Find Minimum in Rotated Sorted Array', 'M'],
    [4, 'Median of Two Sorted Arrays', 'H'],
  ]],
  ['Heap', [
    [215, 'Kth Largest Element in an Array', 'M'],
    [502, 'IPO', 'H'],
    [373, 'Find K Pairs with Smallest Sums', 'M'],
    [295, 'Find Median from Data Stream', 'H'],
  ]],
  ['Bit Manipulation', [
    [67, 'Add Binary', 'E'],
    [190, 'Reverse Bits', 'E'],
    [191, 'Number of 1 Bits', 'E'],
    [136, 'Single Number', 'E'],
    [137, 'Single Number II', 'M'],
    [201, 'Bitwise AND of Numbers Range', 'M'],
  ]],
  ['Math', [
    [9, 'Palindrome Number', 'E'],
    [66, 'Plus One', 'E'],
    [172, 'Factorial Trailing Zeroes', 'M'],
    [69, 'Sqrt(x)', 'E'],
    [50, 'Pow(x, n)', 'M'],
    [149, 'Max Points on a Line', 'H'],
  ]],
  ['1D DP', [
    [70, 'Climbing Stairs', 'E'],
    [198, 'House Robber', 'M'],
    [139, 'Word Break', 'M'],
    [322, 'Coin Change', 'M'],
    [300, 'Longest Increasing Subsequence', 'M'],
  ]],
  ['Multidimensional DP', [
    [120, 'Triangle', 'M'],
    [64, 'Minimum Path Sum', 'M'],
    [63, 'Unique Paths II', 'M'],
    [5, 'Longest Palindromic Substring', 'M'],
    [97, 'Interleaving String', 'M'],
    [72, 'Edit Distance', 'M'],
    [123, 'Best Time to Buy and Sell Stock III', 'H'],
    [188, 'Best Time to Buy and Sell Stock IV', 'H'],
    [221, 'Maximal Square', 'M'],
  ]],
];

const DIFF = { E: 'Easy', M: 'Medium', H: 'Hard' } as const;

export const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-');

let order = 0;
export const problems: LcProblem[] = plan.flatMap(([category, rows]) =>
  rows.map(([num, title, d]) => ({ num, title, slug: slugify(title), difficulty: DIFF[d], category, order: order++ })),
);

export const categories = plan.map(([c]) => c);
export const bySlug = new Map(problems.map((p) => [p.slug, p]));
export const leetcodeUrl = (slug: string) => `https://leetcode.com/problems/${slug}/`;
