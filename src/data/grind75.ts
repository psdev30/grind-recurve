export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type Topic = 
  | 'Array'
  | 'String'
  | 'Hash Table'
  | 'Two Pointers'
  | 'Sliding Window'
  | 'Stack'
  | 'Queue'
  | 'Linked List'
  | 'Binary Search'
  | 'Tree'
  | 'Binary Search Tree'
  | 'Graph'
  | 'BFS'
  | 'DFS'
  | 'Backtracking'
  | 'Dynamic Programming'
  | 'Greedy'
  | 'Heap'
  | 'Trie'
  | 'Union Find'
  | 'Math'
  | 'Bit Manipulation'
  | 'Matrix'
  | 'Design'
  | 'Interval'
  | 'Recursion';

export interface Problem {
  id: number;
  name: string;
  url: string;
  difficulty: Difficulty;
  timeMinutes: number;
  week: number;
  topic: Topic;
}

export const grind75Problems: Problem[] = [
  // Array
  { id: 1, name: "Two Sum", url: "https://leetcode.com/problems/two-sum", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "Array" },
  { id: 4, name: "Best Time to Buy and Sell Stock", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Array" },
  { id: 24, name: "Contains Duplicate", url: "https://leetcode.com/problems/contains-duplicate", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Array" },
  { id: 42, name: "Maximum Subarray", url: "https://leetcode.com/problems/maximum-subarray", difficulty: "Medium", timeMinutes: 20, week: 2, topic: "Array" },
  { id: 54, name: "Product of Array Except Self", url: "https://leetcode.com/problems/product-of-array-except-self", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "Array" },
  { id: 90, name: "Maximum Product Subarray", url: "https://leetcode.com/problems/maximum-product-subarray", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "Array" },
  { id: 103, name: "Rotate Array", url: "https://leetcode.com/problems/rotate-array", difficulty: "Medium", timeMinutes: 25, week: 7, topic: "Array" },
  { id: 19, name: "Majority Element", url: "https://leetcode.com/problems/majority-element", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Array" },
  { id: 34, name: "Move Zeroes", url: "https://leetcode.com/problems/move-zeroes", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Array" },
  { id: 41, name: "Squares of a Sorted Array", url: "https://leetcode.com/problems/squares-of-a-sorted-array", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Array" },
  { id: 66, name: "Sort Colors", url: "https://leetcode.com/problems/sort-colors", difficulty: "Medium", timeMinutes: 25, week: 4, topic: "Array" },
  { id: 167, name: "First Missing Positive", url: "https://leetcode.com/problems/first-missing-positive", difficulty: "Hard", timeMinutes: 35, week: 12, topic: "Array" },

  // String
  { id: 5, name: "Valid Palindrome", url: "https://leetcode.com/problems/valid-palindrome", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "String" },
  { id: 7, name: "Valid Anagram", url: "https://leetcode.com/problems/valid-anagram", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "String" },
  { id: 17, name: "Longest Palindrome", url: "https://leetcode.com/problems/longest-palindrome", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "String" },
  { id: 31, name: "Longest Common Prefix", url: "https://leetcode.com/problems/longest-common-prefix", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "String" },
  { id: 69, name: "String to Integer (atoi)", url: "https://leetcode.com/problems/string-to-integer-atoi", difficulty: "Medium", timeMinutes: 25, week: 4, topic: "String" },
  { id: 73, name: "Longest Palindromic Substring", url: "https://leetcode.com/problems/longest-palindromic-substring", difficulty: "Medium", timeMinutes: 25, week: 5, topic: "String" },
  { id: 89, name: "Group Anagrams", url: "https://leetcode.com/problems/group-anagrams", difficulty: "Medium", timeMinutes: 25, week: 6, topic: "String" },
  { id: 134, name: "Encode and Decode Strings", url: "https://leetcode.com/problems/encode-and-decode-strings", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "String" },
  { id: 164, name: "Palindrome Pairs", url: "https://leetcode.com/problems/palindrome-pairs", difficulty: "Hard", timeMinutes: 40, week: 12, topic: "String" },

  // Hash Table
  { id: 15, name: "Ransom Note", url: "https://leetcode.com/problems/ransom-note", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "Hash Table" },
  { id: 26, name: "Roman to Integer", url: "https://leetcode.com/problems/roman-to-integer", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Hash Table" },
  { id: 102, name: "Longest Consecutive Sequence", url: "https://leetcode.com/problems/longest-consecutive-sequence", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Hash Table" },
  { id: 106, name: "Contiguous Array", url: "https://leetcode.com/problems/contiguous-array", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Hash Table" },
  { id: 117, name: "Subarray Sum Equals K", url: "https://leetcode.com/problems/subarray-sum-equals-k", difficulty: "Medium", timeMinutes: 35, week: 8, topic: "Hash Table" },
  { id: 142, name: "Insert Delete GetRandom O(1)", url: "https://leetcode.com/problems/insert-delete-getrandom-o1", difficulty: "Medium", timeMinutes: 20, week: 10, topic: "Hash Table" },

  // Two Pointers
  { id: 47, name: "3Sum", url: "https://leetcode.com/problems/3sum", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "Two Pointers" },
  { id: 76, name: "Container With Most Water", url: "https://leetcode.com/problems/container-with-most-water", difficulty: "Medium", timeMinutes: 35, week: 5, topic: "Two Pointers" },
  { id: 137, name: "3Sum Closest", url: "https://leetcode.com/problems/3sum-closest", difficulty: "Medium", timeMinutes: 30, week: 9, topic: "Two Pointers" },
  { id: 146, name: "Trapping Rain Water", url: "https://leetcode.com/problems/trapping-rain-water", difficulty: "Hard", timeMinutes: 35, week: 10, topic: "Two Pointers" },
  { id: 27, name: "Backspace String Compare", url: "https://leetcode.com/problems/backspace-string-compare", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Two Pointers" },

  // Sliding Window
  { id: 46, name: "Longest Substring Without Repeating Characters", url: "https://leetcode.com/problems/longest-substring-without-repeating-characters", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "Sliding Window" },
  { id: 79, name: "Find All Anagrams in a String", url: "https://leetcode.com/problems/find-all-anagrams-in-a-string", difficulty: "Medium", timeMinutes: 30, week: 5, topic: "Sliding Window" },
  { id: 109, name: "Longest Repeating Character Replacement", url: "https://leetcode.com/problems/longest-repeating-character-replacement", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Sliding Window" },
  { id: 144, name: "Minimum Window Substring", url: "https://leetcode.com/problems/minimum-window-substring", difficulty: "Hard", timeMinutes: 30, week: 10, topic: "Sliding Window" },
  { id: 163, name: "Sliding Window Maximum", url: "https://leetcode.com/problems/sliding-window-maximum", difficulty: "Hard", timeMinutes: 35, week: 12, topic: "Sliding Window" },
  { id: 169, name: "Smallest Range Covering Elements from K Lists", url: "https://leetcode.com/problems/smallest-range-covering-elements-from-k-lists", difficulty: "Hard", timeMinutes: 40, week: 12, topic: "Sliding Window" },

  // Stack
  { id: 2, name: "Valid Parentheses", url: "https://leetcode.com/problems/valid-parentheses", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Stack" },
  { id: 13, name: "Implement Queue using Stacks", url: "https://leetcode.com/problems/implement-queue-using-stacks", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Stack" },
  { id: 50, name: "Evaluate Reverse Polish Notation", url: "https://leetcode.com/problems/evaluate-reverse-polish-notation", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "Stack" },
  { id: 55, name: "Min Stack", url: "https://leetcode.com/problems/min-stack", difficulty: "Medium", timeMinutes: 20, week: 3, topic: "Stack" },
  { id: 84, name: "Daily Temperatures", url: "https://leetcode.com/problems/daily-temperatures", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "Stack" },
  { id: 105, name: "Decode String", url: "https://leetcode.com/problems/decode-string", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Stack" },
  { id: 118, name: "Asteroid Collision", url: "https://leetcode.com/problems/asteroid-collision", difficulty: "Medium", timeMinutes: 30, week: 8, topic: "Stack" },
  { id: 140, name: "Basic Calculator II", url: "https://leetcode.com/problems/basic-calculator-ii", difficulty: "Medium", timeMinutes: 30, week: 10, topic: "Stack" },
  { id: 149, name: "Basic Calculator", url: "https://leetcode.com/problems/basic-calculator", difficulty: "Hard", timeMinutes: 40, week: 10, topic: "Stack" },
  { id: 152, name: "Largest Rectangle in Histogram", url: "https://leetcode.com/problems/largest-rectangle-in-histogram", difficulty: "Hard", timeMinutes: 35, week: 11, topic: "Stack" },
  { id: 154, name: "Maximum Frequency Stack", url: "https://leetcode.com/problems/maximum-frequency-stack", difficulty: "Hard", timeMinutes: 40, week: 11, topic: "Stack" },
  { id: 157, name: "Longest Valid Parentheses", url: "https://leetcode.com/problems/longest-valid-parentheses", difficulty: "Hard", timeMinutes: 35, week: 11, topic: "Stack" },

  // Linked List
  { id: 3, name: "Merge Two Sorted Lists", url: "https://leetcode.com/problems/merge-two-sorted-lists", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Linked List" },
  { id: 12, name: "Linked List Cycle", url: "https://leetcode.com/problems/linked-list-cycle", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Linked List" },
  { id: 18, name: "Reverse Linked List", url: "https://leetcode.com/problems/reverse-linked-list", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Linked List" },
  { id: 22, name: "Middle of the Linked List", url: "https://leetcode.com/problems/middle-of-the-linked-list", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Linked List" },
  { id: 33, name: "Palindrome Linked List", url: "https://leetcode.com/problems/palindrome-linked-list", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Linked List" },
  { id: 93, name: "Remove Nth Node From End of List", url: "https://leetcode.com/problems/remove-nth-node-from-end-of-list", difficulty: "Medium", timeMinutes: 20, week: 6, topic: "Linked List" },
  { id: 95, name: "Find the Duplicate Number", url: "https://leetcode.com/problems/find-the-duplicate-number", difficulty: "Medium", timeMinutes: 20, week: 6, topic: "Linked List" },
  { id: 100, name: "Swap Nodes in Pairs", url: "https://leetcode.com/problems/swap-nodes-in-pairs", difficulty: "Medium", timeMinutes: 25, week: 7, topic: "Linked List" },
  { id: 104, name: "Odd Even Linked List", url: "https://leetcode.com/problems/odd-even-linked-list", difficulty: "Medium", timeMinutes: 25, week: 7, topic: "Linked List" },
  { id: 112, name: "Add Two Numbers", url: "https://leetcode.com/problems/add-two-numbers", difficulty: "Medium", timeMinutes: 25, week: 8, topic: "Linked List" },
  { id: 114, name: "Sort List", url: "https://leetcode.com/problems/sort-list", difficulty: "Medium", timeMinutes: 25, week: 8, topic: "Linked List" },
  { id: 133, name: "Reorder List", url: "https://leetcode.com/problems/reorder-list", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "Linked List" },
  { id: 138, name: "Rotate List", url: "https://leetcode.com/problems/rotate-list", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "Linked List" },
  { id: 151, name: "Merge k Sorted Lists", url: "https://leetcode.com/problems/merge-k-sorted-lists", difficulty: "Hard", timeMinutes: 30, week: 11, topic: "Linked List" },
  { id: 165, name: "Reverse Nodes in k-Group", url: "https://leetcode.com/problems/reverse-nodes-in-k-group", difficulty: "Hard", timeMinutes: 35, week: 12, topic: "Linked List" },

  // Binary Search
  { id: 8, name: "Binary Search", url: "https://leetcode.com/problems/binary-search", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "Binary Search" },
  { id: 14, name: "First Bad Version", url: "https://leetcode.com/problems/first-bad-version", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Binary Search" },
  { id: 59, name: "Search in Rotated Sorted Array", url: "https://leetcode.com/problems/search-in-rotated-sorted-array", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Binary Search" },
  { id: 64, name: "Time Based Key-Value Store", url: "https://leetcode.com/problems/time-based-key-value-store", difficulty: "Medium", timeMinutes: 35, week: 4, topic: "Binary Search" },
  { id: 108, name: "Find K Closest Elements", url: "https://leetcode.com/problems/find-k-closest-elements", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Binary Search" },
  { id: 119, name: "Random Pick with Weight", url: "https://leetcode.com/problems/random-pick-with-weight", difficulty: "Medium", timeMinutes: 25, week: 8, topic: "Binary Search" },
  { id: 127, name: "Search a 2D Matrix", url: "https://leetcode.com/problems/search-a-2d-matrix", difficulty: "Medium", timeMinutes: 30, week: 9, topic: "Binary Search" },
  { id: 139, name: "Find Minimum in Rotated Sorted Array", url: "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array", difficulty: "Medium", timeMinutes: 30, week: 10, topic: "Binary Search" },
  { id: 155, name: "Median of Two Sorted Arrays", url: "https://leetcode.com/problems/median-of-two-sorted-arrays", difficulty: "Hard", timeMinutes: 40, week: 11, topic: "Binary Search" },

  // Tree
  { id: 6, name: "Invert Binary Tree", url: "https://leetcode.com/problems/invert-binary-tree", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "Tree" },
  { id: 11, name: "Balanced Binary Tree", url: "https://leetcode.com/problems/balanced-binary-tree", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "Tree" },
  { id: 21, name: "Diameter of Binary Tree", url: "https://leetcode.com/problems/diameter-of-binary-tree", difficulty: "Easy", timeMinutes: 30, week: 1, topic: "Tree" },
  { id: 23, name: "Maximum Depth of Binary Tree", url: "https://leetcode.com/problems/maximum-depth-of-binary-tree", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Tree" },
  { id: 29, name: "Same Tree", url: "https://leetcode.com/problems/same-tree", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Tree" },
  { id: 35, name: "Symmetric Tree", url: "https://leetcode.com/problems/symmetric-tree", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Tree" },
  { id: 40, name: "Subtree of Another Tree", url: "https://leetcode.com/problems/subtree-of-another-tree", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Tree" },
  { id: 48, name: "Binary Tree Level Order Traversal", url: "https://leetcode.com/problems/binary-tree-level-order-traversal", difficulty: "Medium", timeMinutes: 20, week: 3, topic: "Tree" },
  { id: 63, name: "Lowest Common Ancestor of a Binary Tree", url: "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree", difficulty: "Medium", timeMinutes: 25, week: 4, topic: "Tree" },
  { id: 72, name: "Binary Tree Right Side View", url: "https://leetcode.com/problems/binary-tree-right-side-view", difficulty: "Medium", timeMinutes: 20, week: 5, topic: "Tree" },
  { id: 75, name: "Construct Binary Tree from Preorder and Inorder Traversal", url: "https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal", difficulty: "Medium", timeMinutes: 25, week: 5, topic: "Tree" },
  { id: 101, name: "Path Sum II", url: "https://leetcode.com/problems/path-sum-ii", difficulty: "Medium", timeMinutes: 25, week: 7, topic: "Tree" },
  { id: 107, name: "Maximum Width of Binary Tree", url: "https://leetcode.com/problems/maximum-width-of-binary-tree", difficulty: "Medium", timeMinutes: 20, week: 7, topic: "Tree" },
  { id: 123, name: "Binary Tree Zigzag Level Order Traversal", url: "https://leetcode.com/problems/binary-tree-zigzag-level-order-traversal", difficulty: "Medium", timeMinutes: 25, week: 8, topic: "Tree" },
  { id: 125, name: "Path Sum III", url: "https://leetcode.com/problems/path-sum-iii", difficulty: "Medium", timeMinutes: 35, week: 9, topic: "Tree" },
  { id: 136, name: "All Nodes Distance K in Binary Tree", url: "https://leetcode.com/problems/all-nodes-distance-k-in-binary-tree", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "Tree" },
  { id: 145, name: "Serialize and Deserialize Binary Tree", url: "https://leetcode.com/problems/serialize-and-deserialize-binary-tree", difficulty: "Hard", timeMinutes: 40, week: 10, topic: "Tree" },
  { id: 153, name: "Binary Tree Maximum Path Sum", url: "https://leetcode.com/problems/binary-tree-maximum-path-sum", difficulty: "Hard", timeMinutes: 35, week: 11, topic: "Tree" },

  // Binary Search Tree
  { id: 10, name: "Lowest Common Ancestor of a Binary Search Tree", url: "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Binary Search Tree" },
  { id: 38, name: "Convert Sorted Array to Binary Search Tree", url: "https://leetcode.com/problems/convert-sorted-array-to-binary-search-tree", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Binary Search Tree" },
  { id: 56, name: "Validate Binary Search Tree", url: "https://leetcode.com/problems/validate-binary-search-tree", difficulty: "Medium", timeMinutes: 20, week: 3, topic: "Binary Search Tree" },
  { id: 83, name: "Kth Smallest Element in a BST", url: "https://leetcode.com/problems/kth-smallest-element-in-a-bst", difficulty: "Medium", timeMinutes: 25, week: 5, topic: "Binary Search Tree" },
  { id: 110, name: "Inorder Successor in BST", url: "https://leetcode.com/problems/inorder-successor-in-bst", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Binary Search Tree" },

  // Graph
  { id: 49, name: "Clone Graph", url: "https://leetcode.com/problems/clone-graph", difficulty: "Medium", timeMinutes: 25, week: 3, topic: "Graph" },
  { id: 51, name: "Course Schedule", url: "https://leetcode.com/problems/course-schedule", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "Graph" },
  { id: 65, name: "Accounts Merge", url: "https://leetcode.com/problems/accounts-merge", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Graph" },
  { id: 92, name: "Pacific Atlantic Water Flow", url: "https://leetcode.com/problems/pacific-atlantic-water-flow", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "Graph" },
  { id: 98, name: "Graph Valid Tree", url: "https://leetcode.com/problems/graph-valid-tree", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Graph" },
  { id: 99, name: "Course Schedule II", url: "https://leetcode.com/problems/course-schedule-ii", difficulty: "Medium", timeMinutes: 35, week: 7, topic: "Graph" },
  { id: 115, name: "Number of Connected Components in an Undirected Graph", url: "https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph", difficulty: "Medium", timeMinutes: 30, week: 8, topic: "Graph" },
  { id: 135, name: "Cheapest Flights Within K Stops", url: "https://leetcode.com/problems/cheapest-flights-within-k-stops", difficulty: "Medium", timeMinutes: 45, week: 9, topic: "Graph" },
  { id: 148, name: "Word Ladder", url: "https://leetcode.com/problems/word-ladder", difficulty: "Hard", timeMinutes: 45, week: 10, topic: "Graph" },
  { id: 161, name: "Alien Dictionary", url: "https://leetcode.com/problems/alien-dictionary", difficulty: "Hard", timeMinutes: 45, week: 12, topic: "Graph" },
  { id: 162, name: "Bus Routes", url: "https://leetcode.com/problems/bus-routes", difficulty: "Hard", timeMinutes: 45, week: 12, topic: "Graph" },

  // BFS
  { id: 9, name: "Flood Fill", url: "https://leetcode.com/problems/flood-fill", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "BFS" },
  { id: 44, name: "01 Matrix", url: "https://leetcode.com/problems/01-matrix", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "BFS" },
  { id: 58, name: "Rotting Oranges", url: "https://leetcode.com/problems/rotting-oranges", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "BFS" },
  { id: 80, name: "Minimum Height Trees", url: "https://leetcode.com/problems/minimum-height-trees", difficulty: "Medium", timeMinutes: 30, week: 5, topic: "BFS" },
  { id: 94, name: "Shortest Path to Get Food", url: "https://leetcode.com/problems/shortest-path-to-get-food", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "BFS" },
  { id: 116, name: "Minimum Knight Moves", url: "https://leetcode.com/problems/minimum-knight-moves", difficulty: "Medium", timeMinutes: 35, week: 8, topic: "BFS" },

  // DFS
  { id: 57, name: "Number of Islands", url: "https://leetcode.com/problems/number-of-islands", difficulty: "Medium", timeMinutes: 25, week: 4, topic: "DFS" },
  { id: 156, name: "Longest Increasing Path in a Matrix", url: "https://leetcode.com/problems/longest-increasing-path-in-a-matrix", difficulty: "Hard", timeMinutes: 40, week: 11, topic: "DFS" },

  // Backtracking
  { id: 60, name: "Combination Sum", url: "https://leetcode.com/problems/combination-sum", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Backtracking" },
  { id: 61, name: "Permutations", url: "https://leetcode.com/problems/permutations", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Backtracking" },
  { id: 71, name: "Subsets", url: "https://leetcode.com/problems/subsets", difficulty: "Medium", timeMinutes: 30, week: 5, topic: "Backtracking" },
  { id: 77, name: "Letter Combinations of a Phone Number", url: "https://leetcode.com/problems/letter-combinations-of-a-phone-number", difficulty: "Medium", timeMinutes: 30, week: 5, topic: "Backtracking" },
  { id: 78, name: "Word Search", url: "https://leetcode.com/problems/word-search", difficulty: "Medium", timeMinutes: 30, week: 5, topic: "Backtracking" },
  { id: 113, name: "Generate Parentheses", url: "https://leetcode.com/problems/generate-parentheses", difficulty: "Medium", timeMinutes: 25, week: 8, topic: "Backtracking" },
  { id: 160, name: "Word Search II", url: "https://leetcode.com/problems/word-search-ii", difficulty: "Hard", timeMinutes: 40, week: 12, topic: "Backtracking" },
  { id: 166, name: "Sudoku Solver", url: "https://leetcode.com/problems/sudoku-solver", difficulty: "Hard", timeMinutes: 40, week: 12, topic: "Backtracking" },
  { id: 168, name: "N-Queens", url: "https://leetcode.com/problems/n-queens", difficulty: "Hard", timeMinutes: 40, week: 12, topic: "Backtracking" },

  // Dynamic Programming
  { id: 16, name: "Climbing Stairs", url: "https://leetcode.com/problems/climbing-stairs", difficulty: "Easy", timeMinutes: 20, week: 1, topic: "Dynamic Programming" },
  { id: 53, name: "Coin Change", url: "https://leetcode.com/problems/coin-change", difficulty: "Medium", timeMinutes: 25, week: 3, topic: "Dynamic Programming" },
  { id: 67, name: "Word Break", url: "https://leetcode.com/problems/word-break", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Dynamic Programming" },
  { id: 68, name: "Partition Equal Subset Sum", url: "https://leetcode.com/problems/partition-equal-subset-sum", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Dynamic Programming" },
  { id: 74, name: "Unique Paths", url: "https://leetcode.com/problems/unique-paths", difficulty: "Medium", timeMinutes: 20, week: 5, topic: "Dynamic Programming" },
  { id: 85, name: "House Robber", url: "https://leetcode.com/problems/house-robber", difficulty: "Medium", timeMinutes: 25, week: 6, topic: "Dynamic Programming" },
  { id: 97, name: "Longest Increasing Subsequence", url: "https://leetcode.com/problems/longest-increasing-subsequence", difficulty: "Medium", timeMinutes: 30, week: 7, topic: "Dynamic Programming" },
  { id: 111, name: "Jump Game", url: "https://leetcode.com/problems/jump-game", difficulty: "Medium", timeMinutes: 20, week: 8, topic: "Dynamic Programming" },
  { id: 121, name: "Maximal Square", url: "https://leetcode.com/problems/maximal-square", difficulty: "Medium", timeMinutes: 30, week: 8, topic: "Dynamic Programming" },
  { id: 129, name: "Decode Ways", url: "https://leetcode.com/problems/decode-ways", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "Dynamic Programming" },
  { id: 141, name: "Combination Sum IV", url: "https://leetcode.com/problems/combination-sum-iv", difficulty: "Medium", timeMinutes: 35, week: 10, topic: "Dynamic Programming" },
  { id: 150, name: "Maximum Profit in Job Scheduling", url: "https://leetcode.com/problems/maximum-profit-in-job-scheduling", difficulty: "Hard", timeMinutes: 45, week: 11, topic: "Dynamic Programming" },

  // Greedy
  { id: 86, name: "Gas Station", url: "https://leetcode.com/problems/gas-station", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "Greedy" },
  { id: 87, name: "Next Permutation", url: "https://leetcode.com/problems/next-permutation", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "Greedy" },
  { id: 143, name: "Non-overlapping Intervals", url: "https://leetcode.com/problems/non-overlapping-intervals", difficulty: "Medium", timeMinutes: 20, week: 10, topic: "Greedy" },

  // Heap
  { id: 45, name: "K Closest Points to Origin", url: "https://leetcode.com/problems/k-closest-points-to-origin", difficulty: "Medium", timeMinutes: 30, week: 3, topic: "Heap" },
  { id: 81, name: "Task Scheduler", url: "https://leetcode.com/problems/task-scheduler", difficulty: "Medium", timeMinutes: 35, week: 5, topic: "Heap" },
  { id: 96, name: "Top K Frequent Words", url: "https://leetcode.com/problems/top-k-frequent-words", difficulty: "Medium", timeMinutes: 30, week: 6, topic: "Heap" },
  { id: 120, name: "Kth Largest Element in an Array", url: "https://leetcode.com/problems/kth-largest-element-in-an-array", difficulty: "Medium", timeMinutes: 30, week: 8, topic: "Heap" },
  { id: 147, name: "Find Median from Data Stream", url: "https://leetcode.com/problems/find-median-from-data-stream", difficulty: "Hard", timeMinutes: 30, week: 10, topic: "Heap" },
  { id: 159, name: "Employee Free Time", url: "https://leetcode.com/problems/employee-free-time", difficulty: "Hard", timeMinutes: 35, week: 11, topic: "Heap" },

  // Trie
  { id: 52, name: "Implement Trie (Prefix Tree)", url: "https://leetcode.com/problems/implement-trie-prefix-tree", difficulty: "Medium", timeMinutes: 35, week: 3, topic: "Trie" },
  { id: 91, name: "Design Add and Search Words Data Structure", url: "https://leetcode.com/problems/design-add-and-search-words-data-structure", difficulty: "Medium", timeMinutes: 35, week: 6, topic: "Trie" },

  // Math
  { id: 20, name: "Add Binary", url: "https://leetcode.com/problems/add-binary", difficulty: "Easy", timeMinutes: 15, week: 1, topic: "Math" },
  { id: 37, name: "Palindrome Number", url: "https://leetcode.com/problems/palindrome-number", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Math" },
  { id: 126, name: "Pow(x, n)", url: "https://leetcode.com/problems/powx-n", difficulty: "Medium", timeMinutes: 20, week: 9, topic: "Math" },
  { id: 128, name: "Largest Number", url: "https://leetcode.com/problems/largest-number", difficulty: "Medium", timeMinutes: 20, week: 9, topic: "Math" },
  { id: 131, name: "Reverse Integer", url: "https://leetcode.com/problems/reverse-integer", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "Math" },

  // Bit Manipulation
  { id: 28, name: "Counting Bits", url: "https://leetcode.com/problems/counting-bits", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Bit Manipulation" },
  { id: 30, name: "Number of 1 Bits", url: "https://leetcode.com/problems/number-of-1-bits", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Bit Manipulation" },
  { id: 32, name: "Single Number", url: "https://leetcode.com/problems/single-number", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Bit Manipulation" },
  { id: 36, name: "Missing Number", url: "https://leetcode.com/problems/missing-number", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Bit Manipulation" },
  { id: 39, name: "Reverse Bits", url: "https://leetcode.com/problems/reverse-bits", difficulty: "Easy", timeMinutes: 15, week: 2, topic: "Bit Manipulation" },

  // Matrix
  { id: 70, name: "Spiral Matrix", url: "https://leetcode.com/problems/spiral-matrix", difficulty: "Medium", timeMinutes: 25, week: 5, topic: "Matrix" },
  { id: 88, name: "Valid Sudoku", url: "https://leetcode.com/problems/valid-sudoku", difficulty: "Medium", timeMinutes: 35, week: 6, topic: "Matrix" },
  { id: 122, name: "Rotate Image", url: "https://leetcode.com/problems/rotate-image", difficulty: "Medium", timeMinutes: 25, week: 8, topic: "Matrix" },
  { id: 132, name: "Set Matrix Zeroes", url: "https://leetcode.com/problems/set-matrix-zeroes", difficulty: "Medium", timeMinutes: 25, week: 9, topic: "Matrix" },

  // Design
  { id: 82, name: "LRU Cache", url: "https://leetcode.com/problems/lru-cache", difficulty: "Medium", timeMinutes: 30, week: 5, topic: "Design" },
  { id: 124, name: "Design Hit Counter", url: "https://leetcode.com/problems/design-hit-counter", difficulty: "Medium", timeMinutes: 30, week: 8, topic: "Design" },
  { id: 158, name: "Design In-Memory File System", url: "https://leetcode.com/problems/design-in-memory-file-system", difficulty: "Hard", timeMinutes: 40, week: 11, topic: "Design" },

  // Interval
  { id: 25, name: "Meeting Rooms", url: "https://leetcode.com/problems/meeting-rooms", difficulty: "Easy", timeMinutes: 20, week: 2, topic: "Interval" },
  { id: 43, name: "Insert Interval", url: "https://leetcode.com/problems/insert-interval", difficulty: "Medium", timeMinutes: 25, week: 3, topic: "Interval" },
  { id: 62, name: "Merge Intervals", url: "https://leetcode.com/problems/merge-intervals", difficulty: "Medium", timeMinutes: 30, week: 4, topic: "Interval" },
  { id: 130, name: "Meeting Rooms II", url: "https://leetcode.com/problems/meeting-rooms-ii", difficulty: "Medium", timeMinutes: 30, week: 9, topic: "Interval" },
];

export const allTopics: Topic[] = [
  'Array',
  'String',
  'Hash Table',
  'Two Pointers',
  'Sliding Window',
  'Stack',
  'Queue',
  'Linked List',
  'Binary Search',
  'Tree',
  'Binary Search Tree',
  'Graph',
  'BFS',
  'DFS',
  'Backtracking',
  'Dynamic Programming',
  'Greedy',
  'Heap',
  'Trie',
  'Union Find',
  'Math',
  'Bit Manipulation',
  'Matrix',
  'Design',
  'Interval',
  'Recursion',
];

export const weekCounts = grind75Problems.reduce((acc, problem) => {
  acc[problem.week] = (acc[problem.week] || 0) + 1;
  return acc;
}, {} as Record<number, number>);

export const totalWeeks = 12;
