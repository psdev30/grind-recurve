/**
 * neetcode150.ts
 *
 * The canonical static dataset for the application: all 150 problems from
 * NeetCode's curated LeetCode study list, plus the types and ordering helpers
 * that the rest of the codebase depends on.
 *
 * ── Structure ────────────────────────────────────────────────────────────────
 * Problems are grouped by topic in the order NeetCode recommends studying them
 * (Arrays & Hashing → Two Pointers → Sliding Window → … → Bit Manipulation).
 * Within each topic they are ordered by `order` (1-based), which reflects the
 * progression from simpler to more complex problems.
 *
 * The `id` field is a globally unique integer (1–150) assigned sequentially
 * across topics. Custom user-added problems use IDs starting at 10001 to avoid
 * collisions (see useCustomProblems.ts).
 *
 * ── Immutability ─────────────────────────────────────────────────────────────
 * This array is never mutated at runtime. All mutable state (review progress,
 * scores, intervals) is stored in Supabase and managed by useProblemsStore.ts.
 * The array serves purely as a reference to join against.
 *
 * ── getTopicOrder ─────────────────────────────────────────────────────────────
 * Used when sorting "new" problems for the daily plan to ensure the user studies
 * topics in the recommended curriculum order rather than alphabetically or by id.
 */

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type Topic = 
  | 'Arrays & Hashing'
  | 'Two Pointers'
  | 'Sliding Window'
  | 'Stack'
  | 'Binary Search'
  | 'Linked List'
  | 'Trees'
  | 'Heap / Priority Queue'
  | 'Backtracking'
  | 'Tries'
  | 'Graphs'
  | 'Advanced Graphs'
  | '1-D Dynamic Programming'
  | '2-D Dynamic Programming'
  | 'Greedy'
  | 'Intervals'
  | 'Math & Geometry'
  | 'Bit Manipulation';

export interface Problem {
  id: number;
  name: string;
  url: string;
  neetcodeUrl: string;
  difficulty: Difficulty;
  topic: Topic;
  order: number; // Order within the topic (for curriculum flow)
}

// NeetCode 150 problems organized by topic in curriculum order
export const neetcode150Problems: Problem[] = [
  // ===== Arrays & Hashing (9 problems) =====
  { id: 1, name: "Contains Duplicate", url: "https://leetcode.com/problems/contains-duplicate/", neetcodeUrl: "https://neetcode.io/problems/duplicate-integer", difficulty: "Easy", topic: "Arrays & Hashing", order: 1 },
  { id: 2, name: "Valid Anagram", url: "https://leetcode.com/problems/valid-anagram/", neetcodeUrl: "https://neetcode.io/problems/is-anagram", difficulty: "Easy", topic: "Arrays & Hashing", order: 2 },
  { id: 3, name: "Two Sum", url: "https://leetcode.com/problems/two-sum/", neetcodeUrl: "https://neetcode.io/problems/two-integer-sum", difficulty: "Easy", topic: "Arrays & Hashing", order: 3 },
  { id: 4, name: "Group Anagrams", url: "https://leetcode.com/problems/group-anagrams/", neetcodeUrl: "https://neetcode.io/problems/anagram-groups", difficulty: "Medium", topic: "Arrays & Hashing", order: 4 },
  { id: 5, name: "Top K Frequent Elements", url: "https://leetcode.com/problems/top-k-frequent-elements/", neetcodeUrl: "https://neetcode.io/problems/top-k-elements-in-list", difficulty: "Medium", topic: "Arrays & Hashing", order: 5 },
  { id: 6, name: "Encode and Decode Strings", url: "https://leetcode.com/problems/encode-and-decode-strings/", neetcodeUrl: "https://neetcode.io/problems/string-encode-and-decode", difficulty: "Medium", topic: "Arrays & Hashing", order: 6 },
  { id: 7, name: "Product of Array Except Self", url: "https://leetcode.com/problems/product-of-array-except-self/", neetcodeUrl: "https://neetcode.io/problems/products-of-array-discluding-self", difficulty: "Medium", topic: "Arrays & Hashing", order: 7 },
  { id: 8, name: "Valid Sudoku", url: "https://leetcode.com/problems/valid-sudoku/", neetcodeUrl: "https://neetcode.io/problems/valid-sudoku", difficulty: "Medium", topic: "Arrays & Hashing", order: 8 },
  { id: 9, name: "Longest Consecutive Sequence", url: "https://leetcode.com/problems/longest-consecutive-sequence/", neetcodeUrl: "https://neetcode.io/problems/longest-consecutive-sequence", difficulty: "Medium", topic: "Arrays & Hashing", order: 9 },

  // ===== Two Pointers (5 problems) =====
  { id: 10, name: "Valid Palindrome", url: "https://leetcode.com/problems/valid-palindrome/", neetcodeUrl: "https://neetcode.io/problems/is-palindrome", difficulty: "Easy", topic: "Two Pointers", order: 1 },
  { id: 11, name: "Two Sum II Input Array Is Sorted", url: "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/", neetcodeUrl: "https://neetcode.io/problems/two-integer-sum-ii", difficulty: "Medium", topic: "Two Pointers", order: 2 },
  { id: 12, name: "3Sum", url: "https://leetcode.com/problems/3sum/", neetcodeUrl: "https://neetcode.io/problems/three-integer-sum", difficulty: "Medium", topic: "Two Pointers", order: 3 },
  { id: 13, name: "Container With Most Water", url: "https://leetcode.com/problems/container-with-most-water/", neetcodeUrl: "https://neetcode.io/problems/max-water-container", difficulty: "Medium", topic: "Two Pointers", order: 4 },
  { id: 14, name: "Trapping Rain Water", url: "https://leetcode.com/problems/trapping-rain-water/", neetcodeUrl: "https://neetcode.io/problems/trapping-rain-water", difficulty: "Hard", topic: "Two Pointers", order: 5 },

  // ===== Sliding Window (6 problems) =====
  { id: 15, name: "Best Time to Buy And Sell Stock", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock/", neetcodeUrl: "https://neetcode.io/problems/buy-and-sell-crypto", difficulty: "Easy", topic: "Sliding Window", order: 1 },
  { id: 16, name: "Longest Substring Without Repeating Characters", url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/", neetcodeUrl: "https://neetcode.io/problems/longest-substring-without-duplicates", difficulty: "Medium", topic: "Sliding Window", order: 2 },
  { id: 17, name: "Longest Repeating Character Replacement", url: "https://leetcode.com/problems/longest-repeating-character-replacement/", neetcodeUrl: "https://neetcode.io/problems/longest-repeating-substring-with-replacement", difficulty: "Medium", topic: "Sliding Window", order: 3 },
  { id: 18, name: "Permutation In String", url: "https://leetcode.com/problems/permutation-in-string/", neetcodeUrl: "https://neetcode.io/problems/permutation-string", difficulty: "Medium", topic: "Sliding Window", order: 4 },
  { id: 19, name: "Minimum Window Substring", url: "https://leetcode.com/problems/minimum-window-substring/", neetcodeUrl: "https://neetcode.io/problems/minimum-window-with-characters", difficulty: "Hard", topic: "Sliding Window", order: 5 },
  { id: 20, name: "Sliding Window Maximum", url: "https://leetcode.com/problems/sliding-window-maximum/", neetcodeUrl: "https://neetcode.io/problems/sliding-window-maximum", difficulty: "Hard", topic: "Sliding Window", order: 6 },

  // ===== Stack (6 problems) =====
  { id: 21, name: "Valid Parentheses", url: "https://leetcode.com/problems/valid-parentheses/", neetcodeUrl: "https://neetcode.io/problems/validate-parentheses", difficulty: "Easy", topic: "Stack", order: 1 },
  { id: 22, name: "Min Stack", url: "https://leetcode.com/problems/min-stack/", neetcodeUrl: "https://neetcode.io/problems/minimum-stack", difficulty: "Medium", topic: "Stack", order: 2 },
  { id: 23, name: "Evaluate Reverse Polish Notation", url: "https://leetcode.com/problems/evaluate-reverse-polish-notation/", neetcodeUrl: "https://neetcode.io/problems/evaluate-reverse-polish-notation", difficulty: "Medium", topic: "Stack", order: 3 },
  { id: 25, name: "Daily Temperatures", url: "https://leetcode.com/problems/daily-temperatures/", neetcodeUrl: "https://neetcode.io/problems/daily-temperatures", difficulty: "Medium", topic: "Stack", order: 4 },
  { id: 26, name: "Car Fleet", url: "https://leetcode.com/problems/car-fleet/", neetcodeUrl: "https://neetcode.io/problems/car-fleet", difficulty: "Medium", topic: "Stack", order: 5 },
  { id: 27, name: "Largest Rectangle In Histogram", url: "https://leetcode.com/problems/largest-rectangle-in-histogram/", neetcodeUrl: "https://neetcode.io/problems/largest-rectangle-in-histogram", difficulty: "Hard", topic: "Stack", order: 6 },

  // ===== Binary Search (7 problems) =====
  { id: 28, name: "Binary Search", url: "https://leetcode.com/problems/binary-search/", neetcodeUrl: "https://neetcode.io/problems/binary-search", difficulty: "Easy", topic: "Binary Search", order: 1 },
  { id: 29, name: "Search a 2D Matrix", url: "https://leetcode.com/problems/search-a-2d-matrix/", neetcodeUrl: "https://neetcode.io/problems/search-2d-matrix", difficulty: "Medium", topic: "Binary Search", order: 2 },
  { id: 30, name: "Koko Eating Bananas", url: "https://leetcode.com/problems/koko-eating-bananas/", neetcodeUrl: "https://neetcode.io/problems/eating-bananas", difficulty: "Medium", topic: "Binary Search", order: 3 },
  { id: 31, name: "Find Minimum In Rotated Sorted Array", url: "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/", neetcodeUrl: "https://neetcode.io/problems/find-minimum-in-rotated-sorted-array", difficulty: "Medium", topic: "Binary Search", order: 4 },
  { id: 32, name: "Search In Rotated Sorted Array", url: "https://leetcode.com/problems/search-in-rotated-sorted-array/", neetcodeUrl: "https://neetcode.io/problems/find-target-in-rotated-sorted-array", difficulty: "Medium", topic: "Binary Search", order: 5 },
  { id: 33, name: "Time Based Key Value Store", url: "https://leetcode.com/problems/time-based-key-value-store/", neetcodeUrl: "https://neetcode.io/problems/time-based-key-value-store", difficulty: "Medium", topic: "Binary Search", order: 6 },
  { id: 34, name: "Median of Two Sorted Arrays", url: "https://leetcode.com/problems/median-of-two-sorted-arrays/", neetcodeUrl: "https://neetcode.io/problems/median-of-two-sorted-arrays", difficulty: "Hard", topic: "Binary Search", order: 7 },

  // ===== Linked List (11 problems) =====
  { id: 35, name: "Reverse Linked List", url: "https://leetcode.com/problems/reverse-linked-list/", neetcodeUrl: "https://neetcode.io/problems/reverse-a-linked-list", difficulty: "Easy", topic: "Linked List", order: 1 },
  { id: 36, name: "Merge Two Sorted Lists", url: "https://leetcode.com/problems/merge-two-sorted-lists/", neetcodeUrl: "https://neetcode.io/problems/merge-two-sorted-linked-lists", difficulty: "Easy", topic: "Linked List", order: 2 },
  { id: 37, name: "Linked List Cycle", url: "https://leetcode.com/problems/linked-list-cycle/", neetcodeUrl: "https://neetcode.io/problems/linked-list-cycle-detection", difficulty: "Easy", topic: "Linked List", order: 3 },
  { id: 38, name: "Reorder List", url: "https://leetcode.com/problems/reorder-list/", neetcodeUrl: "https://neetcode.io/problems/reorder-linked-list", difficulty: "Medium", topic: "Linked List", order: 4 },
  { id: 39, name: "Remove Nth Node From End of List", url: "https://leetcode.com/problems/remove-nth-node-from-end-of-list/", neetcodeUrl: "https://neetcode.io/problems/remove-node-from-end-of-linked-list", difficulty: "Medium", topic: "Linked List", order: 5 },
  { id: 40, name: "Copy List With Random Pointer", url: "https://leetcode.com/problems/copy-list-with-random-pointer/", neetcodeUrl: "https://neetcode.io/problems/copy-linked-list-with-random-pointer", difficulty: "Medium", topic: "Linked List", order: 6 },
  { id: 41, name: "Add Two Numbers", url: "https://leetcode.com/problems/add-two-numbers/", neetcodeUrl: "https://neetcode.io/problems/add-two-numbers", difficulty: "Medium", topic: "Linked List", order: 7 },
  { id: 42, name: "Find The Duplicate Number", url: "https://leetcode.com/problems/find-the-duplicate-number/", neetcodeUrl: "https://neetcode.io/problems/find-duplicate-integer", difficulty: "Medium", topic: "Linked List", order: 8 },
  { id: 43, name: "LRU Cache", url: "https://leetcode.com/problems/lru-cache/", neetcodeUrl: "https://neetcode.io/problems/lru-cache", difficulty: "Medium", topic: "Linked List", order: 9 },
  { id: 44, name: "Merge K Sorted Lists", url: "https://leetcode.com/problems/merge-k-sorted-lists/", neetcodeUrl: "https://neetcode.io/problems/merge-k-sorted-linked-lists", difficulty: "Hard", topic: "Linked List", order: 10 },
  { id: 45, name: "Reverse Nodes In K Group", url: "https://leetcode.com/problems/reverse-nodes-in-k-group/", neetcodeUrl: "https://neetcode.io/problems/reverse-nodes-in-k-group", difficulty: "Hard", topic: "Linked List", order: 11 },

  // ===== Trees (15 problems) =====
  { id: 46, name: "Invert Binary Tree", url: "https://leetcode.com/problems/invert-binary-tree/", neetcodeUrl: "https://neetcode.io/problems/invert-a-binary-tree", difficulty: "Easy", topic: "Trees", order: 1 },
  { id: 47, name: "Maximum Depth of Binary Tree", url: "https://leetcode.com/problems/maximum-depth-of-binary-tree/", neetcodeUrl: "https://neetcode.io/problems/depth-of-binary-tree", difficulty: "Easy", topic: "Trees", order: 2 },
  { id: 48, name: "Diameter of Binary Tree", url: "https://leetcode.com/problems/diameter-of-binary-tree/", neetcodeUrl: "https://neetcode.io/problems/binary-tree-diameter", difficulty: "Easy", topic: "Trees", order: 3 },
  { id: 49, name: "Balanced Binary Tree", url: "https://leetcode.com/problems/balanced-binary-tree/", neetcodeUrl: "https://neetcode.io/problems/balanced-binary-tree", difficulty: "Easy", topic: "Trees", order: 4 },
  { id: 50, name: "Same Tree", url: "https://leetcode.com/problems/same-tree/", neetcodeUrl: "https://neetcode.io/problems/same-binary-tree", difficulty: "Easy", topic: "Trees", order: 5 },
  { id: 51, name: "Subtree of Another Tree", url: "https://leetcode.com/problems/subtree-of-another-tree/", neetcodeUrl: "https://neetcode.io/problems/subtree-of-a-binary-tree", difficulty: "Easy", topic: "Trees", order: 6 },
  { id: 52, name: "Lowest Common Ancestor of a Binary Search Tree", url: "https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/", neetcodeUrl: "https://neetcode.io/problems/lowest-common-ancestor-in-binary-search-tree", difficulty: "Medium", topic: "Trees", order: 7 },
  { id: 53, name: "Binary Tree Level Order Traversal", url: "https://leetcode.com/problems/binary-tree-level-order-traversal/", neetcodeUrl: "https://neetcode.io/problems/level-order-traversal-of-binary-tree", difficulty: "Medium", topic: "Trees", order: 8 },
  { id: 54, name: "Binary Tree Right Side View", url: "https://leetcode.com/problems/binary-tree-right-side-view/", neetcodeUrl: "https://neetcode.io/problems/binary-tree-right-side-view", difficulty: "Medium", topic: "Trees", order: 9 },
  { id: 55, name: "Count Good Nodes In Binary Tree", url: "https://leetcode.com/problems/count-good-nodes-in-binary-tree/", neetcodeUrl: "https://neetcode.io/problems/count-good-nodes-in-binary-tree", difficulty: "Medium", topic: "Trees", order: 10 },
  { id: 56, name: "Validate Binary Search Tree", url: "https://leetcode.com/problems/validate-binary-search-tree/", neetcodeUrl: "https://neetcode.io/problems/valid-binary-search-tree", difficulty: "Medium", topic: "Trees", order: 11 },
  { id: 57, name: "Kth Smallest Element In a Bst", url: "https://leetcode.com/problems/kth-smallest-element-in-a-bst/", neetcodeUrl: "https://neetcode.io/problems/kth-smallest-integer-in-bst", difficulty: "Medium", topic: "Trees", order: 12 },
  { id: 58, name: "Construct Binary Tree From Preorder And Inorder Traversal", url: "https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/", neetcodeUrl: "https://neetcode.io/problems/binary-tree-from-preorder-and-inorder-traversal", difficulty: "Medium", topic: "Trees", order: 13 },
  { id: 59, name: "Binary Tree Maximum Path Sum", url: "https://leetcode.com/problems/binary-tree-maximum-path-sum/", neetcodeUrl: "https://neetcode.io/problems/binary-tree-maximum-path-sum", difficulty: "Hard", topic: "Trees", order: 14 },
  { id: 60, name: "Serialize And Deserialize Binary Tree", url: "https://leetcode.com/problems/serialize-and-deserialize-binary-tree/", neetcodeUrl: "https://neetcode.io/problems/serialize-and-deserialize-binary-tree", difficulty: "Hard", topic: "Trees", order: 15 },

  // ===== Heap / Priority Queue (7 problems) =====
  { id: 61, name: "Kth Largest Element In a Stream", url: "https://leetcode.com/problems/kth-largest-element-in-a-stream/", neetcodeUrl: "https://neetcode.io/problems/kth-largest-integer-in-a-stream", difficulty: "Easy", topic: "Heap / Priority Queue", order: 1 },
  { id: 62, name: "Last Stone Weight", url: "https://leetcode.com/problems/last-stone-weight/", neetcodeUrl: "https://neetcode.io/problems/last-stone-weight", difficulty: "Easy", topic: "Heap / Priority Queue", order: 2 },
  { id: 63, name: "K Closest Points to Origin", url: "https://leetcode.com/problems/k-closest-points-to-origin/", neetcodeUrl: "https://neetcode.io/problems/k-closest-points-to-origin", difficulty: "Medium", topic: "Heap / Priority Queue", order: 3 },
  { id: 64, name: "Kth Largest Element In An Array", url: "https://leetcode.com/problems/kth-largest-element-in-an-array/", neetcodeUrl: "https://neetcode.io/problems/kth-largest-element-in-an-array", difficulty: "Medium", topic: "Heap / Priority Queue", order: 4 },
  { id: 65, name: "Task Scheduler", url: "https://leetcode.com/problems/task-scheduler/", neetcodeUrl: "https://neetcode.io/problems/task-scheduling", difficulty: "Medium", topic: "Heap / Priority Queue", order: 5 },
  { id: 66, name: "Design Twitter", url: "https://leetcode.com/problems/design-twitter/", neetcodeUrl: "https://neetcode.io/problems/design-twitter-feed", difficulty: "Medium", topic: "Heap / Priority Queue", order: 6 },
  { id: 67, name: "Find Median From Data Stream", url: "https://leetcode.com/problems/find-median-from-data-stream/", neetcodeUrl: "https://neetcode.io/problems/find-median-in-a-data-stream", difficulty: "Hard", topic: "Heap / Priority Queue", order: 7 },

  // ===== Backtracking (10 problems) =====
  { id: 68, name: "Subsets", url: "https://leetcode.com/problems/subsets/", neetcodeUrl: "https://neetcode.io/problems/subsets", difficulty: "Medium", topic: "Backtracking", order: 1 },
  { id: 69, name: "Combination Sum", url: "https://leetcode.com/problems/combination-sum/", neetcodeUrl: "https://neetcode.io/problems/combination-target-sum", difficulty: "Medium", topic: "Backtracking", order: 2 },
  { id: 24, name: "Generate Parentheses", url: "https://leetcode.com/problems/generate-parentheses/", neetcodeUrl: "https://neetcode.io/problems/generate-parentheses", difficulty: "Medium", topic: "Backtracking", order: 3 },
  { id: 70, name: "Combination Sum II", url: "https://leetcode.com/problems/combination-sum-ii/", neetcodeUrl: "https://neetcode.io/problems/combination-target-sum-ii", difficulty: "Medium", topic: "Backtracking", order: 4 },
  { id: 71, name: "Permutations", url: "https://leetcode.com/problems/permutations/", neetcodeUrl: "https://neetcode.io/problems/permutations", difficulty: "Medium", topic: "Backtracking", order: 5 },
  { id: 72, name: "Subsets II", url: "https://leetcode.com/problems/subsets-ii/", neetcodeUrl: "https://neetcode.io/problems/subsets-ii", difficulty: "Medium", topic: "Backtracking", order: 6 },
  { id: 73, name: "Word Search", url: "https://leetcode.com/problems/word-search/", neetcodeUrl: "https://neetcode.io/problems/search-for-word", difficulty: "Medium", topic: "Backtracking", order: 7 },
  { id: 74, name: "Palindrome Partitioning", url: "https://leetcode.com/problems/palindrome-partitioning/", neetcodeUrl: "https://neetcode.io/problems/palindrome-partitioning", difficulty: "Medium", topic: "Backtracking", order: 8 },
  { id: 75, name: "Letter Combinations of a Phone Number", url: "https://leetcode.com/problems/letter-combinations-of-a-phone-number/", neetcodeUrl: "https://neetcode.io/problems/combinations-of-a-phone-number", difficulty: "Medium", topic: "Backtracking", order: 9 },
  { id: 76, name: "N Queens", url: "https://leetcode.com/problems/n-queens/", neetcodeUrl: "https://neetcode.io/problems/n-queens", difficulty: "Hard", topic: "Backtracking", order: 10 },

  // ===== Tries (3 problems) =====
  { id: 77, name: "Implement Trie Prefix Tree", url: "https://leetcode.com/problems/implement-trie-prefix-tree/", neetcodeUrl: "https://neetcode.io/problems/implement-prefix-tree", difficulty: "Medium", topic: "Tries", order: 1 },
  { id: 78, name: "Design Add And Search Words Data Structure", url: "https://leetcode.com/problems/design-add-and-search-words-data-structure/", neetcodeUrl: "https://neetcode.io/problems/design-word-search-data-structure", difficulty: "Medium", topic: "Tries", order: 2 },
  { id: 79, name: "Word Search II", url: "https://leetcode.com/problems/word-search-ii/", neetcodeUrl: "https://neetcode.io/problems/search-for-word-ii", difficulty: "Hard", topic: "Tries", order: 3 },

  // ===== Graphs (13 problems) =====
  { id: 80, name: "Number of Islands", url: "https://leetcode.com/problems/number-of-islands/", neetcodeUrl: "https://neetcode.io/problems/count-number-of-islands", difficulty: "Medium", topic: "Graphs", order: 1 },
  { id: 81, name: "Max Area of Island", url: "https://leetcode.com/problems/max-area-of-island/", neetcodeUrl: "https://neetcode.io/problems/max-area-of-island", difficulty: "Medium", topic: "Graphs", order: 2 },
  { id: 82, name: "Clone Graph", url: "https://leetcode.com/problems/clone-graph/", neetcodeUrl: "https://neetcode.io/problems/clone-graph", difficulty: "Medium", topic: "Graphs", order: 3 },
  { id: 83, name: "Walls And Gates", url: "https://leetcode.com/problems/walls-and-gates/", neetcodeUrl: "https://neetcode.io/problems/islands-and-treasure", difficulty: "Medium", topic: "Graphs", order: 4 },
  { id: 84, name: "Rotting Oranges", url: "https://leetcode.com/problems/rotting-oranges/", neetcodeUrl: "https://neetcode.io/problems/rotting-fruit", difficulty: "Medium", topic: "Graphs", order: 5 },
  { id: 85, name: "Pacific Atlantic Water Flow", url: "https://leetcode.com/problems/pacific-atlantic-water-flow/", neetcodeUrl: "https://neetcode.io/problems/pacific-atlantic-water-flow", difficulty: "Medium", topic: "Graphs", order: 6 },
  { id: 86, name: "Surrounded Regions", url: "https://leetcode.com/problems/surrounded-regions/", neetcodeUrl: "https://neetcode.io/problems/surrounded-regions", difficulty: "Medium", topic: "Graphs", order: 7 },
  { id: 87, name: "Course Schedule", url: "https://leetcode.com/problems/course-schedule/", neetcodeUrl: "https://neetcode.io/problems/course-schedule", difficulty: "Medium", topic: "Graphs", order: 8 },
  { id: 88, name: "Course Schedule II", url: "https://leetcode.com/problems/course-schedule-ii/", neetcodeUrl: "https://neetcode.io/problems/course-schedule-ii", difficulty: "Medium", topic: "Graphs", order: 9 },
  { id: 89, name: "Graph Valid Tree", url: "https://leetcode.com/problems/graph-valid-tree/", neetcodeUrl: "https://neetcode.io/problems/valid-tree", difficulty: "Medium", topic: "Graphs", order: 10 },
  { id: 90, name: "Number of Connected Components In An Undirected Graph", url: "https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/", neetcodeUrl: "https://neetcode.io/problems/count-connected-components", difficulty: "Medium", topic: "Graphs", order: 11 },
  { id: 91, name: "Redundant Connection", url: "https://leetcode.com/problems/redundant-connection/", neetcodeUrl: "https://neetcode.io/problems/redundant-connection", difficulty: "Medium", topic: "Graphs", order: 12 },
  { id: 92, name: "Word Ladder", url: "https://leetcode.com/problems/word-ladder/", neetcodeUrl: "https://neetcode.io/problems/word-ladder", difficulty: "Hard", topic: "Graphs", order: 13 },

  // ===== Advanced Graphs (6 problems) =====
  { id: 93, name: "Network Delay Time", url: "https://leetcode.com/problems/network-delay-time/", neetcodeUrl: "https://neetcode.io/problems/network-delay-time", difficulty: "Medium", topic: "Advanced Graphs", order: 1 },
  { id: 94, name: "Reconstruct Itinerary", url: "https://leetcode.com/problems/reconstruct-itinerary/", neetcodeUrl: "https://neetcode.io/problems/reconstruct-flight-path", difficulty: "Hard", topic: "Advanced Graphs", order: 2 },
  { id: 95, name: "Min Cost to Connect All Points", url: "https://leetcode.com/problems/min-cost-to-connect-all-points/", neetcodeUrl: "https://neetcode.io/problems/min-cost-to-connect-points", difficulty: "Medium", topic: "Advanced Graphs", order: 3 },
  { id: 96, name: "Swim In Rising Water", url: "https://leetcode.com/problems/swim-in-rising-water/", neetcodeUrl: "https://neetcode.io/problems/swim-in-rising-water", difficulty: "Hard", topic: "Advanced Graphs", order: 4 },
  { id: 97, name: "Alien Dictionary", url: "https://leetcode.com/problems/alien-dictionary/", neetcodeUrl: "https://neetcode.io/problems/foreign-dictionary", difficulty: "Hard", topic: "Advanced Graphs", order: 5 },
  { id: 98, name: "Cheapest Flights Within K Stops", url: "https://leetcode.com/problems/cheapest-flights-within-k-stops/", neetcodeUrl: "https://neetcode.io/problems/cheapest-flight-path", difficulty: "Medium", topic: "Advanced Graphs", order: 6 },

  // ===== 1-D Dynamic Programming (12 problems) =====
  { id: 99, name: "Climbing Stairs", url: "https://leetcode.com/problems/climbing-stairs/", neetcodeUrl: "https://neetcode.io/problems/climbing-stairs", difficulty: "Easy", topic: "1-D Dynamic Programming", order: 1 },
  { id: 100, name: "Min Cost Climbing Stairs", url: "https://leetcode.com/problems/min-cost-climbing-stairs/", neetcodeUrl: "https://neetcode.io/problems/min-cost-climbing-stairs", difficulty: "Easy", topic: "1-D Dynamic Programming", order: 2 },
  { id: 101, name: "House Robber", url: "https://leetcode.com/problems/house-robber/", neetcodeUrl: "https://neetcode.io/problems/house-robber", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 3 },
  { id: 102, name: "House Robber II", url: "https://leetcode.com/problems/house-robber-ii/", neetcodeUrl: "https://neetcode.io/problems/house-robber-ii", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 4 },
  { id: 103, name: "Longest Palindromic Substring", url: "https://leetcode.com/problems/longest-palindromic-substring/", neetcodeUrl: "https://neetcode.io/problems/longest-palindromic-substring", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 5 },
  { id: 104, name: "Palindromic Substrings", url: "https://leetcode.com/problems/palindromic-substrings/", neetcodeUrl: "https://neetcode.io/problems/palindromic-substrings", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 6 },
  { id: 105, name: "Decode Ways", url: "https://leetcode.com/problems/decode-ways/", neetcodeUrl: "https://neetcode.io/problems/decode-ways", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 7 },
  { id: 106, name: "Coin Change", url: "https://leetcode.com/problems/coin-change/", neetcodeUrl: "https://neetcode.io/problems/coin-change", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 8 },
  { id: 107, name: "Maximum Product Subarray", url: "https://leetcode.com/problems/maximum-product-subarray/", neetcodeUrl: "https://neetcode.io/problems/maximum-product-subarray", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 9 },
  { id: 108, name: "Word Break", url: "https://leetcode.com/problems/word-break/", neetcodeUrl: "https://neetcode.io/problems/word-break", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 10 },
  { id: 109, name: "Longest Increasing Subsequence", url: "https://leetcode.com/problems/longest-increasing-subsequence/", neetcodeUrl: "https://neetcode.io/problems/longest-increasing-subsequence", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 11 },
  { id: 110, name: "Partition Equal Subset Sum", url: "https://leetcode.com/problems/partition-equal-subset-sum/", neetcodeUrl: "https://neetcode.io/problems/partition-equal-subset-sum", difficulty: "Medium", topic: "1-D Dynamic Programming", order: 12 },

  // ===== 2-D Dynamic Programming (11 problems) =====
  { id: 111, name: "Unique Paths", url: "https://leetcode.com/problems/unique-paths/", neetcodeUrl: "https://neetcode.io/problems/count-paths", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 1 },
  { id: 112, name: "Longest Common Subsequence", url: "https://leetcode.com/problems/longest-common-subsequence/", neetcodeUrl: "https://neetcode.io/problems/longest-common-subsequence", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 2 },
  { id: 113, name: "Best Time to Buy And Sell Stock With Cooldown", url: "https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/", neetcodeUrl: "https://neetcode.io/problems/buy-and-sell-crypto-with-cooldown", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 3 },
  { id: 114, name: "Coin Change II", url: "https://leetcode.com/problems/coin-change-ii/", neetcodeUrl: "https://neetcode.io/problems/coin-change-ii", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 4 },
  { id: 115, name: "Target Sum", url: "https://leetcode.com/problems/target-sum/", neetcodeUrl: "https://neetcode.io/problems/target-sum", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 5 },
  { id: 116, name: "Interleaving String", url: "https://leetcode.com/problems/interleaving-string/", neetcodeUrl: "https://neetcode.io/problems/interleaving-string", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 6 },
  { id: 117, name: "Longest Increasing Path In a Matrix", url: "https://leetcode.com/problems/longest-increasing-path-in-a-matrix/", neetcodeUrl: "https://neetcode.io/problems/longest-increasing-path-in-matrix", difficulty: "Hard", topic: "2-D Dynamic Programming", order: 7 },
  { id: 118, name: "Distinct Subsequences", url: "https://leetcode.com/problems/distinct-subsequences/", neetcodeUrl: "https://neetcode.io/problems/count-subsequences", difficulty: "Hard", topic: "2-D Dynamic Programming", order: 8 },
  { id: 119, name: "Edit Distance", url: "https://leetcode.com/problems/edit-distance/", neetcodeUrl: "https://neetcode.io/problems/edit-distance", difficulty: "Medium", topic: "2-D Dynamic Programming", order: 9 },
  { id: 120, name: "Burst Balloons", url: "https://leetcode.com/problems/burst-balloons/", neetcodeUrl: "https://neetcode.io/problems/burst-balloons", difficulty: "Hard", topic: "2-D Dynamic Programming", order: 10 },
  { id: 121, name: "Regular Expression Matching", url: "https://leetcode.com/problems/regular-expression-matching/", neetcodeUrl: "https://neetcode.io/problems/regular-expression-matching", difficulty: "Hard", topic: "2-D Dynamic Programming", order: 11 },

  // ===== Greedy (8 problems) =====
  { id: 122, name: "Maximum Subarray", url: "https://leetcode.com/problems/maximum-subarray/", neetcodeUrl: "https://neetcode.io/problems/maximum-subarray", difficulty: "Medium", topic: "Greedy", order: 1 },
  { id: 123, name: "Jump Game", url: "https://leetcode.com/problems/jump-game/", neetcodeUrl: "https://neetcode.io/problems/jump-game", difficulty: "Medium", topic: "Greedy", order: 2 },
  { id: 124, name: "Jump Game II", url: "https://leetcode.com/problems/jump-game-ii/", neetcodeUrl: "https://neetcode.io/problems/jump-game-ii", difficulty: "Medium", topic: "Greedy", order: 3 },
  { id: 125, name: "Gas Station", url: "https://leetcode.com/problems/gas-station/", neetcodeUrl: "https://neetcode.io/problems/gas-station", difficulty: "Medium", topic: "Greedy", order: 4 },
  { id: 126, name: "Hand of Straights", url: "https://leetcode.com/problems/hand-of-straights/", neetcodeUrl: "https://neetcode.io/problems/hand-of-straights", difficulty: "Medium", topic: "Greedy", order: 5 },
  { id: 127, name: "Merge Triplets to Form Target Triplet", url: "https://leetcode.com/problems/merge-triplets-to-form-target-triplet/", neetcodeUrl: "https://neetcode.io/problems/merge-triplets-to-form-target", difficulty: "Medium", topic: "Greedy", order: 6 },
  { id: 128, name: "Partition Labels", url: "https://leetcode.com/problems/partition-labels/", neetcodeUrl: "https://neetcode.io/problems/partition-labels", difficulty: "Medium", topic: "Greedy", order: 7 },
  { id: 129, name: "Valid Parenthesis String", url: "https://leetcode.com/problems/valid-parenthesis-string/", neetcodeUrl: "https://neetcode.io/problems/valid-parenthesis-string", difficulty: "Medium", topic: "Greedy", order: 8 },

  // ===== Intervals (6 problems) =====
  { id: 130, name: "Insert Interval", url: "https://leetcode.com/problems/insert-interval/", neetcodeUrl: "https://neetcode.io/problems/insert-new-interval", difficulty: "Medium", topic: "Intervals", order: 1 },
  { id: 131, name: "Merge Intervals", url: "https://leetcode.com/problems/merge-intervals/", neetcodeUrl: "https://neetcode.io/problems/merge-intervals", difficulty: "Medium", topic: "Intervals", order: 2 },
  { id: 132, name: "Non Overlapping Intervals", url: "https://leetcode.com/problems/non-overlapping-intervals/", neetcodeUrl: "https://neetcode.io/problems/non-overlapping-intervals", difficulty: "Medium", topic: "Intervals", order: 3 },
  { id: 133, name: "Meeting Rooms", url: "https://leetcode.com/problems/meeting-rooms/", neetcodeUrl: "https://neetcode.io/problems/meeting-schedule", difficulty: "Easy", topic: "Intervals", order: 4 },
  { id: 134, name: "Meeting Rooms II", url: "https://leetcode.com/problems/meeting-rooms-ii/", neetcodeUrl: "https://neetcode.io/problems/meeting-schedule-ii", difficulty: "Medium", topic: "Intervals", order: 5 },
  { id: 135, name: "Minimum Interval to Include Each Query", url: "https://leetcode.com/problems/minimum-interval-to-include-each-query/", neetcodeUrl: "https://neetcode.io/problems/minimum-interval-including-query", difficulty: "Hard", topic: "Intervals", order: 6 },

  // ===== Math & Geometry (8 problems) =====
  { id: 136, name: "Rotate Image", url: "https://leetcode.com/problems/rotate-image/", neetcodeUrl: "https://neetcode.io/problems/rotate-matrix", difficulty: "Medium", topic: "Math & Geometry", order: 1 },
  { id: 137, name: "Spiral Matrix", url: "https://leetcode.com/problems/spiral-matrix/", neetcodeUrl: "https://neetcode.io/problems/spiral-matrix", difficulty: "Medium", topic: "Math & Geometry", order: 2 },
  { id: 138, name: "Set Matrix Zeroes", url: "https://leetcode.com/problems/set-matrix-zeroes/", neetcodeUrl: "https://neetcode.io/problems/set-zeroes-in-matrix", difficulty: "Medium", topic: "Math & Geometry", order: 3 },
  { id: 139, name: "Happy Number", url: "https://leetcode.com/problems/happy-number/", neetcodeUrl: "https://neetcode.io/problems/non-cyclical-number", difficulty: "Easy", topic: "Math & Geometry", order: 4 },
  { id: 140, name: "Plus One", url: "https://leetcode.com/problems/plus-one/", neetcodeUrl: "https://neetcode.io/problems/plus-one", difficulty: "Easy", topic: "Math & Geometry", order: 5 },
  { id: 141, name: "Pow(x, n)", url: "https://leetcode.com/problems/powx-n/", neetcodeUrl: "https://neetcode.io/problems/pow-x-n", difficulty: "Medium", topic: "Math & Geometry", order: 6 },
  { id: 142, name: "Multiply Strings", url: "https://leetcode.com/problems/multiply-strings/", neetcodeUrl: "https://neetcode.io/problems/multiply-strings", difficulty: "Medium", topic: "Math & Geometry", order: 7 },
  { id: 143, name: "Detect Squares", url: "https://leetcode.com/problems/detect-squares/", neetcodeUrl: "https://neetcode.io/problems/count-squares", difficulty: "Medium", topic: "Math & Geometry", order: 8 },

  // ===== Bit Manipulation (7 problems) =====
  { id: 144, name: "Single Number", url: "https://leetcode.com/problems/single-number/", neetcodeUrl: "https://neetcode.io/problems/single-number", difficulty: "Easy", topic: "Bit Manipulation", order: 1 },
  { id: 145, name: "Number of 1 Bits", url: "https://leetcode.com/problems/number-of-1-bits/", neetcodeUrl: "https://neetcode.io/problems/number-of-one-bits", difficulty: "Easy", topic: "Bit Manipulation", order: 2 },
  { id: 146, name: "Counting Bits", url: "https://leetcode.com/problems/counting-bits/", neetcodeUrl: "https://neetcode.io/problems/counting-bits", difficulty: "Easy", topic: "Bit Manipulation", order: 3 },
  { id: 147, name: "Reverse Bits", url: "https://leetcode.com/problems/reverse-bits/", neetcodeUrl: "https://neetcode.io/problems/reverse-bits", difficulty: "Easy", topic: "Bit Manipulation", order: 4 },
  { id: 148, name: "Missing Number", url: "https://leetcode.com/problems/missing-number/", neetcodeUrl: "https://neetcode.io/problems/missing-number", difficulty: "Easy", topic: "Bit Manipulation", order: 5 },
  { id: 149, name: "Sum of Two Integers", url: "https://leetcode.com/problems/sum-of-two-integers/", neetcodeUrl: "https://neetcode.io/problems/sum-of-two-integers", difficulty: "Medium", topic: "Bit Manipulation", order: 6 },
  { id: 150, name: "Reverse Integer", url: "https://leetcode.com/problems/reverse-integer/", neetcodeUrl: "https://neetcode.io/problems/reverse-integer", difficulty: "Medium", topic: "Bit Manipulation", order: 7 },
];

// All topics in curriculum order
// Prioritizes harder concepts (Trees, Heaps, Backtracking, Graphs) before simpler ones
export const allTopics: Topic[] = [
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  // Harder concepts moved up
  'Trees',
  'Heap / Priority Queue',
  'Backtracking',
  'Graphs',
  'Advanced Graphs',
  // Simpler concepts moved down
  'Stack',
  'Binary Search',
  'Linked List',
  'Tries',
  '1-D Dynamic Programming',
  '2-D Dynamic Programming',
  'Greedy',
  'Intervals',
  'Math & Geometry',
  'Bit Manipulation',
];

// Get topic index for ordering
export const getTopicOrder = (topic: Topic): number => {
  return allTopics.indexOf(topic);
};

// Problem counts by topic
export const topicCounts: Record<Topic, number> = neetcode150Problems.reduce((acc, p) => {
  acc[p.topic] = (acc[p.topic] || 0) + 1;
  return acc;
}, {} as Record<Topic, number>);
