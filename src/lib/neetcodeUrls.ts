/**
 * neetcodeUrls.ts
 *
 * Static lookup tables that map LeetCode problem names to NeetCode resources.
 *
 * NeetCode (neetcode.io) is a popular site that provides written solutions and
 * YouTube video explanations for the NeetCode 150 problem set. This file
 * contains two manually curated dictionaries:
 *
 *   1. `problemToNeetCodeSlug`  — maps problem names to the kebab-case slug
 *      used in neetcode.io solution URLs (e.g. "Two Sum" → "two-sum").
 *
 *   2. `problemToYouTubeId`     — maps problem names to the YouTube video ID
 *      for NeetCode's video walkthrough of that problem.
 *
 * The exported helper functions (`getNeetCodeUrl`, `getNeetCodeVideoUrl`)
 * perform the lookups and return null for any problem not in the tables
 * (e.g., custom user-added problems).
 *
 * Why a static map instead of URL construction?
 *   NeetCode's slugs are *mostly* the kebab-cased problem name but there are
 *   exceptions (e.g., "Implement Trie (Prefix Tree)" → "implement-trie-prefix-tree"
 *   drops the parentheses rather than encoding them). A static map handles
 *   every edge case without fragile string manipulation.
 */

// ---------------------------------------------------------------------------
// Problem name → NeetCode solution page slug
// ---------------------------------------------------------------------------

/**
 * Maps the canonical LeetCode problem name (as it appears in neetcode150 data)
 * to the kebab-case slug used in NeetCode's solution URL:
 *   https://neetcode.io/solutions/<slug>
 *
 * The slug is usually the problem name lowercased and hyphen-joined, but edge
 * cases (parentheses, special characters) are handled manually per entry.
 */
const problemToNeetCodeSlug: Record<string, string> = {
  "Two Sum": "two-sum",
  "Valid Parentheses": "valid-parentheses",
  "Merge Two Sorted Lists": "merge-two-sorted-lists",
  "Best Time to Buy and Sell Stock": "best-time-to-buy-and-sell-stock",
  "Valid Palindrome": "valid-palindrome",
  "Invert Binary Tree": "invert-binary-tree",
  "Valid Anagram": "valid-anagram",
  "Binary Search": "binary-search",
  "Flood Fill": "flood-fill",
  "Lowest Common Ancestor of a Binary Search Tree": "lowest-common-ancestor-of-a-binary-search-tree",
  "Balanced Binary Tree": "balanced-binary-tree",
  "Linked List Cycle": "linked-list-cycle",
  "Implement Queue using Stacks": "implement-queue-using-stacks",
  "First Bad Version": "first-bad-version",
  "Ransom Note": "ransom-note",
  "Climbing Stairs": "climbing-stairs",
  "Longest Palindrome": "longest-palindrome",
  "Reverse Linked List": "reverse-linked-list",
  "Majority Element": "majority-element",
  "Add Binary": "add-binary",
  "Diameter of Binary Tree": "diameter-of-binary-tree",
  "Middle of the Linked List": "middle-of-the-linked-list",
  "Maximum Depth of Binary Tree": "maximum-depth-of-binary-tree",
  "Contains Duplicate": "contains-duplicate",
  "Meeting Rooms": "meeting-rooms",
  "Roman to Integer": "roman-to-integer",
  "Backspace String Compare": "backspace-string-compare",
  "Counting Bits": "counting-bits",
  "Same Tree": "same-tree",
  "Number of 1 Bits": "number-of-1-bits",
  "Longest Common Prefix": "longest-common-prefix",
  "Single Number": "single-number",
  "Palindrome Linked List": "palindrome-linked-list",
  "Move Zeroes": "move-zeroes",
  "Symmetric Tree": "symmetric-tree",
  "Missing Number": "missing-number",
  "Palindrome Number": "palindrome-number",
  "Convert Sorted Array to Binary Search Tree": "convert-sorted-array-to-binary-search-tree",
  "Reverse Bits": "reverse-bits",
  "Subtree of Another Tree": "subtree-of-another-tree",
  "Squares of a Sorted Array": "squares-of-a-sorted-array",
  "Maximum Subarray": "maximum-subarray",
  "Insert Interval": "insert-interval",
  "01 Matrix": "01-matrix",
  "K Closest Points to Origin": "k-closest-points-to-origin",
  "Longest Substring Without Repeating Characters": "longest-substring-without-repeating-characters",
  "3Sum": "3sum",
  "Binary Tree Level Order Traversal": "binary-tree-level-order-traversal",
  "Clone Graph": "clone-graph",
  "Evaluate Reverse Polish Notation": "evaluate-reverse-polish-notation",
  "Course Schedule": "course-schedule",
  // Parentheses in the name are dropped entirely in the slug — not URL-encoded.
  "Implement Trie (Prefix Tree)": "implement-trie-prefix-tree",
  "Coin Change": "coin-change",
  "Product of Array Except Self": "product-of-array-except-self",
  "Min Stack": "min-stack",
  "Validate Binary Search Tree": "validate-binary-search-tree",
  "Number of Islands": "number-of-islands",
  "Rotting Oranges": "rotting-oranges",
  "Search in Rotated Sorted Array": "search-in-rotated-sorted-array",
  "Combination Sum": "combination-sum",
  "Permutations": "permutations",
  "Merge Intervals": "merge-intervals",
  "Lowest Common Ancestor of a Binary Tree": "lowest-common-ancestor-of-a-binary-tree",
  "Time Based Key-Value Store": "time-based-key-value-store",
  "Accounts Merge": "accounts-merge",
  "Sort Colors": "sort-colors",
  "Word Break": "word-break",
  "Partition Equal Subset Sum": "partition-equal-subset-sum",
  // Parentheses stripped: "atoi" becomes a bare slug segment.
  "String to Integer (atoi)": "string-to-integer-atoi",
  "Spiral Matrix": "spiral-matrix",
  "Subsets": "subsets",
  "Binary Tree Right Side View": "binary-tree-right-side-view",
  "Longest Palindromic Substring": "longest-palindromic-substring",
  "Unique Paths": "unique-paths",
  "Construct Binary Tree from Preorder and Inorder Traversal": "construct-binary-tree-from-preorder-and-inorder-traversal",
  "Container With Most Water": "container-with-most-water",
  "Letter Combinations of a Phone Number": "letter-combinations-of-a-phone-number",
  "Word Search": "word-search",
  "Find All Anagrams in a String": "find-all-anagrams-in-a-string",
  "Minimum Height Trees": "minimum-height-trees",
  "Task Scheduler": "task-scheduler",
  "LRU Cache": "lru-cache",
  "Kth Smallest Element in a BST": "kth-smallest-element-in-a-bst",
  "Daily Temperatures": "daily-temperatures",
  "House Robber": "house-robber",
  "Gas Station": "gas-station",
  "Next Permutation": "next-permutation",
  "Valid Sudoku": "valid-sudoku",
  "Group Anagrams": "group-anagrams",
  "Maximum Product Subarray": "maximum-product-subarray",
  "Design Add and Search Words Data Structure": "design-add-and-search-words-data-structure",
  "Pacific Atlantic Water Flow": "pacific-atlantic-water-flow",
  "Remove Nth Node From End of List": "remove-nth-node-from-end-of-list",
  "Shortest Path to Get Food": "shortest-path-to-get-food",
  "Find the Duplicate Number": "find-the-duplicate-number",
  "Top K Frequent Words": "top-k-frequent-words",
  "Longest Increasing Subsequence": "longest-increasing-subsequence",
  "Graph Valid Tree": "graph-valid-tree",
  "Course Schedule II": "course-schedule-ii",
  "Swap Nodes in Pairs": "swap-nodes-in-pairs",
  "Path Sum II": "path-sum-ii",
  "Longest Consecutive Sequence": "longest-consecutive-sequence",
  "Rotate Array": "rotate-array",
  "Odd Even Linked List": "odd-even-linked-list",
  "Decode String": "decode-string",
  "Contiguous Array": "contiguous-array",
  "Maximum Width of Binary Tree": "maximum-width-of-binary-tree",
  "Find K Closest Elements": "find-k-closest-elements",
  "Longest Repeating Character Replacement": "longest-repeating-character-replacement",
  "Inorder Successor in BST": "inorder-successor-in-bst",
  "Jump Game": "jump-game",
  "Add Two Numbers": "add-two-numbers",
  "Generate Parentheses": "generate-parentheses",
  "Sort List": "sort-list",
  "Number of Connected Components in an Undirected Graph": "number-of-connected-components-in-an-undirected-graph",
  "Minimum Knight Moves": "minimum-knight-moves",
  "Subarray Sum Equals K": "subarray-sum-equals-k",
  "Asteroid Collision": "asteroid-collision",
  "Random Pick with Weight": "random-pick-with-weight",
  "Kth Largest Element in an Array": "kth-largest-element-in-an-array",
  "Maximal Square": "maximal-square",
  "Rotate Image": "rotate-image",
  "Binary Tree Zigzag Level Order Traversal": "binary-tree-zigzag-level-order-traversal",
  "Design Hit Counter": "design-hit-counter",
  "Trapping Rain Water": "trapping-rain-water",
  "Basic Calculator": "basic-calculator",
  "Maximum Profit in Job Scheduling": "maximum-profit-in-job-scheduling",
  "Merge k Sorted Lists": "merge-k-sorted-lists",
  "Largest Rectangle in Histogram": "largest-rectangle-in-histogram",
  "Binary Tree Maximum Path Sum": "binary-tree-maximum-path-sum",
  "Maximum Frequency Stack": "maximum-frequency-stack",
  "Median of Two Sorted Arrays": "median-of-two-sorted-arrays",
  "Longest Valid Parentheses": "longest-valid-parentheses",
  "Serialize and Deserialize Binary Tree": "serialize-and-deserialize-binary-tree",
  "Word Ladder": "word-ladder",
  "Alien Dictionary": "alien-dictionary",
  "Word Search II": "word-search-ii",
  "Minimum Window Substring": "minimum-window-substring",
  "Sliding Window Maximum": "sliding-window-maximum",
  "Bus Routes": "bus-routes",
  "Burst Balloons": "burst-balloons",
  "Swim in Rising Water": "swim-in-rising-water",
  "Find Median from Data Stream": "find-median-from-data-stream",
  "Minimum Interval to Include Each Query": "minimum-interval-to-include-each-query",
  "N-Queens": "n-queens",
  "Palindrome Pairs": "palindrome-pairs",
  "Reconstruct Itinerary": "reconstruct-itinerary",
  "Regular Expression Matching": "regular-expression-matching",
  "Sudoku Solver": "sudoku-solver",
  "Distinct Subsequences": "distinct-subsequences",
  "Edit Distance": "edit-distance",
  "Interleaving String": "interleaving-string",
  "Number of Ways to Rearrange Sticks With K Sticks Visible": "number-of-ways-to-rearrange-sticks-with-k-sticks-visible",
  "Longest Common Subsequence": "longest-common-subsequence",
  "Count Vowels Permutation": "count-vowels-permutation",
  "Expression Add Operators": "expression-add-operators",
  "Data Stream as Disjoint Intervals": "data-stream-as-disjoint-intervals",
  "Reverse Nodes in k-Group": "reverse-nodes-in-k-group",
};

// ---------------------------------------------------------------------------
// Problem name → NeetCode YouTube video ID
// ---------------------------------------------------------------------------

/**
 * Maps the canonical LeetCode problem name to the YouTube video ID of
 * NeetCode's video walkthrough.
 *
 * The full YouTube URL for any entry is:
 *   https://www.youtube.com/watch?v=<videoId>
 *
 * Not every problem in `problemToNeetCodeSlug` has a video entry — some
 * problems (e.g., "Shortest Path to Get Food", "Design Hit Counter") were
 * added to NeetCode 150 later and may not yet have video coverage.
 * `getNeetCodeVideoUrl` returns null for those cases.
 */
const problemToYouTubeId: Record<string, string> = {
  "Two Sum": "KLlXCFG5TnA",
  "Valid Parentheses": "WTzjTskDFMg",
  "Merge Two Sorted Lists": "XIdigk956u0",
  "Best Time to Buy and Sell Stock": "1pkOgXD63yU",
  "Valid Palindrome": "jJXJ16kPFWg",
  "Invert Binary Tree": "OnSn2XEQ4MY",
  "Valid Anagram": "9UtInBqnCgA",
  "Binary Search": "s4DPM8ct1pI",
  "Flood Fill": "aehEcTEPtCs",
  "Lowest Common Ancestor of a Binary Search Tree": "gs2LMfuOR9k",
  "Balanced Binary Tree": "QfJsau0ItOY",
  "Linked List Cycle": "gBTe7lFR3vc",
  "Implement Queue using Stacks": "eanwa3ht3YQ",
  "First Bad Version": "SiDMFIMLedc",
  "Ransom Note": "zMVqSv1VntI",
  "Climbing Stairs": "Y0lT9Fck7qI",
  "Longest Palindrome": "azAVLVkzG9k",
  "Reverse Linked List": "G0_I-ZF0S38",
  "Majority Element": "7pnhv842keE",
  "Add Binary": "keuWJ47xG8g",
  "Diameter of Binary Tree": "bkxqA8Rfv04",
  "Middle of the Linked List": "A2_ldqM4QcY",
  "Maximum Depth of Binary Tree": "hTM3phVI6YQ",
  "Contains Duplicate": "3OamzN90kPg",
  "Meeting Rooms": "PaJxqZVPhbg",
  "Roman to Integer": "3jdxYj3DD98",
  "Backspace String Compare": "k2qrymM_DOo",
  "Counting Bits": "RyBM56RIWrM",
  "Same Tree": "vRbbcKXCxOw",
  "Number of 1 Bits": "5Km3utixwZs",
  "Longest Common Prefix": "0sWShKIJoo4",
  "Single Number": "qMPX1AOa83k",
  "Palindrome Linked List": "yOzXms1J6Nk",
  "Move Zeroes": "aayNRwUN3Do",
  "Symmetric Tree": "Mao9uzxwvmc",
  "Missing Number": "WnPLSRLSANE",
  "Palindrome Number": "yubRKwixN-U",
  "Convert Sorted Array to Binary Search Tree": "0K0uCMYq5ng",
  "Reverse Bits": "UcoN6UjAI64",
  "Subtree of Another Tree": "E36O5SWp-LE",
  "Squares of a Sorted Array": "FPCZsG_AkUg",
  "Maximum Subarray": "5WZl3MMT0Eg",
  "Insert Interval": "A8NUOmlwOlM",
  "01 Matrix": "T-HD2i2mCzA",
  "K Closest Points to Origin": "rI2EBUEMfTk",
  "Longest Substring Without Repeating Characters": "wiGpQwVHdE0",
  "3Sum": "jzZsG8n2R9A",
  "Binary Tree Level Order Traversal": "6ZnyEApgFYg",
  "Clone Graph": "mQeF6bN8hMk",
  "Evaluate Reverse Polish Notation": "iu0082c4HDE",
  "Course Schedule": "EgI5nU9etnU",
  "Implement Trie (Prefix Tree)": "oobqoCJlHA0",
  "Coin Change": "H9bfqozjoqs",
  "Product of Array Except Self": "bNvIQI2wAjk",
  "Min Stack": "qkLl7nAwDPo",
  "Validate Binary Search Tree": "s6ATEkipzow",
  "Number of Islands": "pV2kpPD66nE",
  "Rotting Oranges": "y704fEOx0s0",
  "Search in Rotated Sorted Array": "U8XENwh8Oy8",
  "Combination Sum": "GBKI9VSKdGg",
  "Permutations": "s7AvT7cGdSo",
  "Merge Intervals": "44H3cEC2fFM",
  "Lowest Common Ancestor of a Binary Tree": "13m9ZCB8gjw",
  "Time Based Key-Value Store": "fu2cD_6E8Hw",
  "Accounts Merge": "6st4IxEF-90",
  "Sort Colors": "4xbWSRZHqac",
  "Word Break": "Sx9NNgInc3A",
  "Partition Equal Subset Sum": "IsvocB5BJhw",
  "String to Integer (atoi)": "zwxPVSFZ0HQ",
  "Spiral Matrix": "BJnMZNwUk1M",
  "Subsets": "REOH22Xwdkk",
  "Binary Tree Right Side View": "d4zLyf32e3I",
  "Longest Palindromic Substring": "XYQecbcd6_c",
  "Unique Paths": "IlEsdxuD4lY",
  "Construct Binary Tree from Preorder and Inorder Traversal": "ihj4IQGZ2zc",
  "Container With Most Water": "UuiTKBwPgAo",
  "Letter Combinations of a Phone Number": "0snEunUacZY",
  "Word Search": "pfiQ_PS1g8E",
  "Find All Anagrams in a String": "G8xtZy0fDKg",
  "Minimum Height Trees": "wQGQnyv_9hI",
  "Task Scheduler": "s8p8ukTyA2I",
  "LRU Cache": "7ABFKPK2hD4",
  "Kth Smallest Element in a BST": "5LUXSvjmGCw",
  "Daily Temperatures": "cTBiBSnjO3c",
  "House Robber": "73r3KWiEvyk",
  "Gas Station": "lJwbPZGo05A",
  "Next Permutation": "quAS1iydq7U",
  "Valid Sudoku": "TjFXEUCMqI8",
  "Group Anagrams": "vzdNOK2oB2E",
  "Maximum Product Subarray": "lXVy6YWFcRM",
  "Design Add and Search Words Data Structure": "BTf05gs_8iU",
  "Pacific Atlantic Water Flow": "s-VkcjHqkGI",
  "Remove Nth Node From End of List": "XVuQxVej6y8",
  "Find the Duplicate Number": "wjYnzkAhcNk",
  "Top K Frequent Words": "cupg2TGIkyM",
  "Longest Increasing Subsequence": "cjWnW0hdVeM",
  "Graph Valid Tree": "bXsUuownnoQ",
  "Course Schedule II": "Akt3glAwyfY",
  "Swap Nodes in Pairs": "o811TZLAWOo",
  "Path Sum II": "t2Q-BjnMeDU",
  "Longest Consecutive Sequence": "P6RZZMu_maU",
  "Rotate Array": "BHr381Guz3Y",
  "Odd Even Linked List": "WBfTOoFrN7k",
  "Decode String": "qB0zZpBJlh8",
  "Contiguous Array": "agB1LyObUNE",
  "Maximum Width of Binary Tree": "FPzLE2L7uHs",
  "Find K Closest Elements": "o-YDQzHoaKM",
  "Longest Repeating Character Replacement": "gqXU1UyA8pk",
  "Jump Game": "Yan0cv2cLy8",
  "Add Two Numbers": "wgFPrzTjm7s",
  "Generate Parentheses": "s9fokUqJ76A",
  "Sort List": "SL1YurFrjjE",
  "Number of Connected Components in an Undirected Graph": "8f1XPm4WOUc",
  "Subarray Sum Equals K": "fFVZt-6sgyo",
  "Asteroid Collision": "LN7KjRszjk4",
  "Random Pick with Weight": "aKpLQxYpWNE",
  "Kth Largest Element in an Array": "XEmy13g1Qxc",
  "Maximal Square": "6X7Ha2PrDmM",
  "Rotate Image": "fMSJSS7eO1w",
  "Binary Tree Zigzag Level Order Traversal": "igbboQbiwqw",
  "Trapping Rain Water": "ZI2z5pq0TqA",
  "Basic Calculator": "081AqOuasw0",
  "Maximum Profit in Job Scheduling": "JLoWc3v0SiE",
  "Merge k Sorted Lists": "q5a5OiGbT6Q",
  "Largest Rectangle in Histogram": "zx5Sw9mr8BM",
  "Binary Tree Maximum Path Sum": "Hr5cWUld4vU",
  "Maximum Frequency Stack": "Z6idIicFDOE",
  "Median of Two Sorted Arrays": "q6IEA26hvXc",
  "Longest Valid Parentheses": "VdQuwtEd10M",
  "Serialize and Deserialize Binary Tree": "u4JAi2JJhI8",
  "Word Ladder": "h9iTnkgv05E",
  "Alien Dictionary": "6kTZYvNLyRA",
  "Word Search II": "asbcE9mZz_U",
  "Minimum Window Substring": "jSto0O4AJbM",
  "Sliding Window Maximum": "DfljaUwZsOk",
  "Bus Routes": "vEcm5farBls",
  "Burst Balloons": "VFskby7lUbw",
  "Swim in Rising Water": "amvrKlMLuGY",
  "Find Median from Data Stream": "itmhHWaHupI",
  "N-Queens": "Ph95IHmRp5M",
  "Reconstruct Itinerary": "ZyB_gQ8vqGA",
  "Regular Expression Matching": "HAA8mgxlov8",
  "Sudoku Solver": "FWAIf_EVUKE",
  "Edit Distance": "XYi2-LPrwm4",
  "Interleaving String": "3Rw3p9LrgvE",
  "Longest Common Subsequence": "Ua0GhsJSlWM",
  "Reverse Nodes in k-Group": "1UOPsfP85V4",
};

// ---------------------------------------------------------------------------
// Public helpers
// ---------------------------------------------------------------------------

/**
 * Look up the NeetCode written-solution URL for a given problem name.
 *
 * Constructs the full URL as:
 *   https://neetcode.io/solutions/<slug>
 *
 * @param problemName The canonical problem name (must match the key in
 *                    `problemToNeetCodeSlug` exactly, including capitalisation).
 * @returns The full NeetCode solution URL, or null if the problem is not in
 *          the lookup table (e.g., it is a custom user-added problem).
 */
export function getNeetCodeUrl(problemName: string): string | null {
  const slug = problemToNeetCodeSlug[problemName];
  if (slug) {
    return `https://neetcode.io/solutions/${slug}`;
  }
  // Return null rather than throwing so callers can gracefully hide the link.
  return null;
}

/**
 * Look up the YouTube video URL for NeetCode's explanation of a given problem.
 *
 * Constructs the full URL as:
 *   https://www.youtube.com/watch?v=<videoId>
 *
 * @param problemName The canonical problem name (must match the key in
 *                    `problemToYouTubeId` exactly, including capitalisation).
 * @returns The full YouTube watch URL, or null if no video exists for this
 *          problem in the lookup table.
 */
export function getNeetCodeVideoUrl(problemName: string): string | null {
  const youtubeId = problemToYouTubeId[problemName];
  if (youtubeId) {
    return `https://www.youtube.com/watch?v=${youtubeId}`;
  }
  return null;
}
