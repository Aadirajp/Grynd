import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote_plus
import requests

CACHE_DIR = Path("/tmp/grynd_cache")
OUT_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "curriculum.json"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)


def format_duration(seconds: int) -> str:
    h = seconds // 3600
    m = (seconds % 3600) // 60
    s = seconds % 60
    if h > 0:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def normalize_difficulty(raw: str | None) -> str:
    if not raw:
        return "Medium"
    r = raw.strip().lower()
    if r in ("basic", "school", "easy"):
        return "Easy"
    if r == "hard":
        return "Hard"
    return "Medium"


def classify_video_meta(idx: int, title: str) -> tuple[str, str, str]:
    """Return (topic, milestone, phase) for playlist video 1..230."""
    if idx <= 30:
        phase = "basics"
    elif idx <= 122:
        phase = "foundations"
    else:
        phase = "advanced"

    if idx <= 9:
        return ("Complexity & Math", "WARMUP", phase)
    if idx <= 11:
        return ("Hashing", "HASHING", phase)
    if idx <= 18:
        return ("Recursion", "RECURSION", phase)
    if idx <= 23:
        return ("Sorting", "ARRAYS", phase)
    if idx <= 45:
        return ("Arrays & Matrices", "ARRAYS", phase)
    if idx <= 54:
        return ("Binary Search", "ARRAYS", phase)
    if idx <= 69:
        return ("Linked Lists", "LINKED LISTS", phase)
    if idx <= 74:
        return ("Bit Manipulation", "HASHING", phase)
    if idx <= 87:
        return ("Backtracking", "RECURSION", phase)
    if idx <= 99:
        return ("Stacks & Queues", "LINKED LISTS", phase)
    if idx <= 103:
        return ("Sliding Window", "STRINGS", phase)
    if idx <= 111:
        return ("Greedy", "ARRAYS", phase)
    if idx <= 122:
        return ("Binary Trees", "TREES", phase)
    if idx <= 167:
        return ("Graphs", "GRAPHS", phase)
    if idx <= 179:
        return ("Binary Search Trees", "TREES", phase)
    if idx <= 189:
        return ("Heaps & Priority Queue", "TREES", phase)
    if idx <= 216:
        return ("Dynamic Programming", "GRAPHS", phase)
    if idx <= 226:
        return ("Strings", "STRINGS", phase)
    return ("Tries", "TREES", phase)


EXPLICIT_LC_OVERRIDES: dict[int, str] = {
    7: "9",
    17: "125",
    18: "509",
    27: "26",
    46: "704",
    50: "34",
    52: "33",
    53: "81",
    54: "153",
    58: "206",
    115: "102",
    118: "110",
    144: "207",
    166: "547",
    169: "700",
    173: "701",
    174: "450",
    176: "230",
    177: "98",
    178: "235",
    188: "215",
    189: "703",
    191: "70",
    193: "213",
    194: "198",
    208: "1143",
    211: "516",
    212: "1312",
    213: "583",
    215: "123",
    216: "188",
    217: "1021",
    218: "151",
    219: "1903",
    220: "14",
    221: "205",
    222: "796",
    223: "242",
    224: "451",
    225: "1614",
    227: "208",
}

# Closest verified LeetCode equivalents for GFG-primary or Concept videos so 100% of items have a real leetcodeUrl
CLOSEST_LC_BY_INDEX: dict[int, str] = {
    5: "258",    # Extraction of Digits -> Add Digits
    6: "1295",   # Count Digits -> Find Numbers with Even Number of Digits
    8: "1134",   # Armstrong Number
    9: "1492",   # Print All Factors -> The kth Factor of n
    10: "706",   # Frequency in Dict -> Design HashMap
    11: "706",   # Hashing -> Design HashMap
    12: "50",    # Recursion Concept -> Pow(x, n)
    13: "50",    # Recursion Parameters -> Pow(x, n)
    14: "509",   # Functional Recursion -> Fibonacci Number
    15: "172",   # Factorial -> Factorial Trailing Zeroes
    16: "344",   # Reverse Array -> Reverse String
    19: "912",   # Selection Sort -> Sort an Array
    20: "912",   # Bubble Sort -> Sort an Array
    21: "912",   # Insertion Sort -> Sort an Array
    22: "912",   # Merge Sort -> Sort an Array
    23: "912",   # Quick Sort -> Sort an Array
    24: "215",   # Largest Element -> Kth Largest Element in an Array
    25: "1796",  # Second Largest -> Second Largest Digit in a String
    26: "1752",  # Check if Array is Sorted -> Check if Array Is Sorted and Rotated
    28: "189",   # Right Rotate by 1 -> Rotate Array
    31: "704",   # Linear Search -> Binary Search
    32: "88",    # Merge 2 Sorted Arrays -> Merge Sorted Array
    40: "54",    # 2D Matrix -> Spiral Matrix
    47: "35",    # Lower/Upper Bound -> Search Insert Position
    49: "35",    # Floor & Ceil -> Search Insert Position
    51: "34",    # Count Occurrences -> Find First and Last Position
    55: "707",   # Intro Linked List -> Design Linked List
    56: "707",   # Singly Linked List Operations -> Design Linked List
    61: "141",   # Length of Loop -> Linked List Cycle
    64: "707",   # Doubly Linked List -> Design Linked List
    65: "707",   # DLL Methods -> Design Linked List
    66: "206",   # Reverse DLL -> Reverse Linked List
    70: "136",   # Intro Bit Manipulation -> Single Number
    71: "191",   # Bit Manipulation Basics -> Number of 1 Bits
    75: "78",    # Generate All Subsequences -> Subsets
    76: "39",    # Subsequences with Sum K -> Combination Sum
    77: "39",    # Subsequence Sum K Exists -> Combination Sum
    78: "494",   # Count Subsequences Sum K -> Target Sum
    83: "78",    # Subset Sums -> Subsets
    88: "225",   # Implement Stack using Arrays -> Implement Stack using Queues
    89: "232",   # Implement Queue using Arrays -> Implement Queue using Stacks
    90: "641",   # Deque in Python -> Design Circular Deque
    91: "225",   # Implement Stack using Queue
    92: "232",   # Implement Queue using Stack
    93: "707",   # Stack & Queue using DLL -> Design Linked List
    96: "150",   # Infix/Postfix/Prefix -> Evaluate Reverse Polish Notation
    97: "496",   # Next Greater Element -> Next Greater Element I
    105: "1710", # Fractional Knapsack -> Maximum Units on a Truck
    106: "322",  # Min Coins -> Coin Change
    108: "435",  # N Meetings -> Non-overlapping Intervals
    111: "253",  # Minimum Platforms -> Meeting Rooms II
    112: "94",   # Intro Binary Trees -> Binary Tree Inorder Traversal
    113: "94",   # Binary Tree Implementation -> Binary Tree Inorder Traversal
    114: "94",   # DFS Binary Trees -> Binary Tree Inorder Traversal
    123: "1971", # Intro Graphs -> Find if Path Exists in Graph
    124: "1971", # Graph Representation -> Find if Path Exists in Graph
    125: "547",  # Connected Components -> Number of Provinces
    126: "1971", # BFS in Graph -> Find if Path Exists in Graph
    127: "1971", # DFS in Graph -> Find if Path Exists in Graph
    130: "684",  # Undirected Cycle BFS -> Redundant Connection
    131: "684",  # Undirected Cycle DFS -> Redundant Connection
    138: "694",  # Distinct Islands
    140: "207",  # Topo Sort DFS -> Course Schedule
    141: "207",  # Cycle Directed DFS -> Course Schedule
    142: "207",  # Topo Sort Kahn's -> Course Schedule
    143: "207",  # Cycle Directed Kahn's -> Course Schedule
    147: "269",  # Alien Dictionary
    148: "1091", # Shortest Path Unit Undirected -> Shortest Path in Binary Matrix
    150: "743",  # Dijkstra PQ -> Network Delay Time
    151: "743",  # Dijkstra Set -> Network Delay Time
    152: "743",  # Why PQ -> Network Delay Time
    153: "743",  # Print Shortest Path -> Network Delay Time
    159: "787",  # Bellman-Ford -> Cheapest Flights Within K Stops
    160: "1334", # Floyd Warshall -> Find the City With the Smallest Number of Neighbors
    162: "1584", # What is MST -> Min Cost to Connect All Points
    163: "1584", # Prim's MST -> Min Cost to Connect All Points
    164: "547",  # Disjoint Set -> Number of Provinces
    165: "1584", # Kruskal's MST -> Min Cost to Connect All Points
    168: "700",  # Intro BST -> Search in a Binary Search Tree
    170: "230",  # Min Element BST -> Kth Smallest Element in a BST
    175: "94",   # Morris Traversal -> Binary Tree Inorder Traversal
    180: "215",  # Priority Queues / Heaps -> Kth Largest Element in an Array
    181: "215",  # Heapify -> Kth Largest Element in an Array
    182: "703",  # Implement Min Heap -> Kth Largest Element in a Stream
    183: "215",  # Implement Max Heap -> Kth Largest Element in an Array
    185: "912",  # Build Heap -> Sort an Array
    187: "912",  # Heap Sort -> Sort an Array
    190: "70",   # Intro DP -> Climbing Stairs
    192: "746",  # Frog Jump -> Min Cost Climbing Stairs
    203: "416",  # Subset Sum -> Partition Equal Subset Sum
    204: "2035", # Partition Min Diff -> Partition Array Into Two Arrays to Minimize Sum Difference
    205: "494",  # Count Subsets Sum K -> Target Sum
    206: "494",  # Count Partitions Given Diff -> Target Sum
    207: "416",  # 0/1 Knapsack -> Partition Equal Subset Sum
    209: "1143", # Print LCS -> Longest Common Subsequence
    210: "718",  # Longest Common Substring -> Maximum Length of Repeated Subarray
    228: "208",  # Implement Trie II -> Implement Trie (Prefix Tree)
    229: "14",   # Complete String -> Longest Common Prefix
    230: "1698", # Count Distinct Substrings -> Number of Distinct Substrings in a String
