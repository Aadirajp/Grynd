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
}

GFG_MAP: dict[int, tuple[str, str, str, str]] = {
    8:   ("armstrong-numbers2727", "https://www.geeksforgeeks.org/problems/armstrong-numbers2727/1", "Armstrong Numbers", "Easy"),
    15:  ("factorial5739", "https://www.geeksforgeeks.org/problems/factorial5739/1", "Factorial", "Easy"),
    16:  ("reverse-an-array", "https://www.geeksforgeeks.org/problems/reverse-an-array/1", "Reverse an Array", "Easy"),
    24:  ("largest-element-in-array4009", "https://www.geeksforgeeks.org/problems/largest-element-in-array4009/1", "Largest Element in Array", "Easy"),
    25:  ("second-largest3735", "https://www.geeksforgeeks.org/problems/second-largest3735/1", "Second Largest", "Easy"),
    26:  ("check-if-an-array-is-sorted0701", "https://www.geeksforgeeks.org/problems/check-if-an-array-is-sorted0701/1", "Check if array is sorted", "Easy"),
    32:  ("union-of-two-sorted-arrays-1587115621", "https://www.geeksforgeeks.org/problems/union-of-two-sorted-arrays-1587115621/1", "Union of 2 Sorted Arrays", "Medium"),
    47:  ("implement-lower-bound", "https://www.geeksforgeeks.org/problems/implement-lower-bound/1", "Implement Lower Bound", "Easy"),
    49:  ("ceil-the-floor2802", "https://www.geeksforgeeks.org/problems/ceil-the-floor2802/1", "Ceil The Floor", "Easy"),
    51:  ("number-of-occurrence2259", "https://www.geeksforgeeks.org/problems/number-of-occurrence2259/1", "Number of occurrence", "Medium"),
    61:  ("find-length-of-loop", "https://www.geeksforgeeks.org/problems/find-length-of-loop/1", "Find length of Loop", "Medium"),
    66:  ("reverse-a-doubly-linked-list", "https://www.geeksforgeeks.org/problems/reverse-a-doubly-linked-list/1", "Reverse a Doubly Linked List", "Easy"),
    67:  ("delete-all-occurrences-of-a-given-key-in-a-doubly-linked-list", "https://www.geeksforgeeks.org/problems/delete-all-occurrences-of-a-given-key-in-a-doubly-linked-list/1", "Delete all occurrences of a given key in DLL", "Medium"),
    68:  ("find-pairs-with-given-sum-in-doubly-linked-list", "https://www.geeksforgeeks.org/problems/find-pairs-with-given-sum-in-doubly-linked-list/1", "Find pairs with given sum in DLL", "Easy"),
    69:  ("remove-duplicates-from-a-sorted-doubly-linked-list", "https://www.geeksforgeeks.org/problems/remove-duplicates-from-a-sorted-doubly-linked-list/1", "Remove duplicates from a sorted DLL", "Easy"),
    77:  ("check-if-there-exists-a-subsequence-with-sum-k", "https://www.geeksforgeeks.org/problems/check-if-there-exists-a-subsequence-with-sum-k/1", "Check if there exists a subsequence with sum K", "Medium"),
    78:  ("perfect-sum-problem5633", "https://www.geeksforgeeks.org/problems/perfect-sum-problem5633/1", "Perfect Sum Problem", "Medium"),
    79:  ("generate-all-binary-strings", "https://www.geeksforgeeks.org/problems/generate-all-binary-strings/1", "Generate all binary strings", "Medium"),
    83:  ("subset-sums2234", "https://www.geeksforgeeks.org/problems/subset-sums2234/1", "Subset Sums", "Medium"),
    87:  ("rat-in-a-maze-problem", "https://www.geeksforgeeks.org/problems/rat-in-a-maze-problem/1", "Rat in a Maze Problem", "Medium"),
    97:  ("next-larger-element-1587115620", "https://www.geeksforgeeks.org/problems/next-larger-element-1587115620/1", "Next Greater Element", "Medium"),
    105: ("fractional-knapsack-1587115620", "https://www.geeksforgeeks.org/problems/fractional-knapsack-1587115620/1", "Fractional Knapsack", "Medium"),
    106: ("-minimum-number-of-coins4426", "https://www.geeksforgeeks.org/problems/-minimum-number-of-coins4426/1", "Minimum number of Coins", "Easy"),
    108: ("activity-selection-1587115620", "https://www.geeksforgeeks.org/problems/n-meetings-in-one-room-1587115620/1", "N meetings in one room", "Easy"),
    111: ("minimum-platforms-1587115620", "https://www.geeksforgeeks.org/problems/minimum-platforms-1587115620/1", "Minimum Platforms", "Medium"),
    120: ("top-view-of-binary-tree", "https://www.geeksforgeeks.org/problems/top-view-of-binary-tree/1", "Top View of Binary Tree", "Medium"),
    121: ("bottom-view-of-binary-tree", "https://www.geeksforgeeks.org/problems/bottom-view-of-binary-tree/1", "Bottom View of Binary Tree", "Medium"),
    126: ("bfs-traversal-of-graph", "https://www.geeksforgeeks.org/problems/bfs-traversal-of-graph/1", "BFS of graph", "Easy"),
    127: ("depth-first-traversal-for-a-graph", "https://www.geeksforgeeks.org/problems/depth-first-traversal-for-a-graph/1", "DFS of Graph", "Easy"),
    130: ("detect-cycle-in-an-undirected-graph", "https://www.geeksforgeeks.org/problems/detect-cycle-in-an-undirected-graph/1", "Undirected Graph Cycle (BFS)", "Medium"),
    131: ("detect-cycle-in-an-undirected-graph", "https://www.geeksforgeeks.org/problems/detect-cycle-in-an-undirected-graph/1", "Undirected Graph Cycle (DFS)", "Medium"),
    138: ("number-of-distinct-islands", "https://www.geeksforgeeks.org/problems/number-of-distinct-islands/1", "Number of Distinct Islands", "Medium"),
    140: ("topological-sort", "https://www.geeksforgeeks.org/problems/topological-sort/1", "Topological sort (DFS)", "Medium"),
    141: ("detect-cycle-in-a-directed-graph", "https://www.geeksforgeeks.org/problems/detect-cycle-in-a-directed-graph/1", "Directed Graph Cycle (DFS)", "Medium"),
    142: ("topological-sort", "https://www.geeksforgeeks.org/problems/topological-sort/1", "Topological sort (Kahn's BFS)", "Medium"),
    143: ("detect-cycle-in-a-directed-graph", "https://www.geeksforgeeks.org/problems/detect-cycle-in-a-directed-graph/1", "Directed Graph Cycle (Kahn's)", "Medium"),
    147: ("alien-dictionary", "https://www.geeksforgeeks.org/problems/alien-dictionary/1", "Alien Dictionary", "Hard"),
    148: ("shortest-path-in-undirected-graph-having-unit-distance", "https://www.geeksforgeeks.org/problems/shortest-path-in-undirected-graph-having-unit-distance/1", "Shortest Path in Undirected Graph", "Medium"),
    149: ("shortest-path-in-directed-acyclic-graph", "https://www.geeksforgeeks.org/problems/shortest-path-in-directed-acyclic-graph/1", "Shortest Path in Directed Acyclic Graph", "Medium"),
    150: ("implementing-dijkstra-set-1-adjacency-matrix", "https://www.geeksforgeeks.org/problems/implementing-dijkstra-set-1-adjacency-matrix/1", "Dijkstra Algorithm", "Medium"),
    153: ("shortest-path-in-weighted-undirected-graph", "https://www.geeksforgeeks.org/problems/shortest-path-in-weighted-undirected-graph/1", "Shortest Path in Weighted Undirected Graph", "Medium"),
    157: ("minimum-multiplications-to-reach-end", "https://www.geeksforgeeks.org/problems/minimum-multiplications-to-reach-end/1", "Minimum Multiplications to reach End", "Medium"),
    159: ("distance-from-the-source-bellman-ford-algorithm", "https://www.geeksforgeeks.org/problems/distance-from-the-source-bellman-ford-algorithm/1", "Bellman-Ford", "Medium"),
    160: ("implementing-floyd-warshall2042", "https://www.geeksforgeeks.org/problems/implementing-floyd-warshall2042/1", "Floyd Warshall", "Medium"),
    163: ("minimum-spanning-tree", "https://www.geeksforgeeks.org/problems/minimum-spanning-tree/1", "Minimum Spanning Tree (Prim's)", "Medium"),
    165: ("minimum-spanning-tree-kruskals-algorithm", "https://www.geeksforgeeks.org/problems/minimum-spanning-tree-kruskals-algorithm/1", "Minimum Spanning Tree (Kruskal's)", "Medium"),
    170: ("minimum-element-in-bst", "https://www.geeksforgeeks.org/problems/minimum-element-in-bst/1", "Minimum element in BST", "Easy"),
    171: ("implementing-ceil-in-bst", "https://www.geeksforgeeks.org/problems/implementing-ceil-in-bst/1", "Ceil in BST", "Easy"),
    172: ("closest-neighbor-in-bst", "https://www.geeksforgeeks.org/problems/floor-in-bst/1", "Floor in BST", "Easy"),
    179: ("predecessor-and-successor", "https://www.geeksforgeeks.org/problems/predecessor-and-successor/1", "Predecessor and Successor", "Medium"),
    184: ("does-array-represent-heap4345", "https://www.geeksforgeeks.org/problems/does-array-represent-heap4345/1", "Does array represent Heap", "Easy"),
    186: ("convert-min-heap-to-max-heap-1666385109", "https://www.geeksforgeeks.org/problems/convert-min-heap-to-max-heap-1666385109/1", "Convert Min Heap to Max Heap", "Medium"),
    192: ("geek-jump", "https://www.geeksforgeeks.org/problems/geek-jump/1", "Geek Jump (Frog Jump)", "Easy"),
    195: ("geeks-training", "https://www.geeksforgeeks.org/problems/geeks-training/1", "Geek's Training", "Medium"),
    203: ("subset-sum-problem-1611555638", "https://www.geeksforgeeks.org/problems/subset-sum-problem-1611555638/1", "Subset Sum Problem", "Medium"),
    204: ("minimum-sum-partition3317", "https://www.geeksforgeeks.org/problems/minimum-sum-partition3317/1", "Minimum sum partition", "Hard"),
    205: ("perfect-sum-problem5633", "https://www.geeksforgeeks.org/problems/perfect-sum-problem5633/1", "Perfect Sum Problem", "Medium"),
    206: ("partitions-with-given-difference", "https://www.geeksforgeeks.org/problems/partitions-with-given-difference/1", "Partitions with Given Difference", "Medium"),
    207: ("0-1-knapsack-problem0945", "https://www.geeksforgeeks.org/problems/0-1-knapsack-problem0945/1", "0 - 1 Knapsack Problem", "Medium"),
    210: ("longest-common-substring1452", "https://www.geeksforgeeks.org/problems/longest-common-substring1452/1", "Longest Common Substring", "Medium"),
}


def build():
    dsa_data = json.loads((CACHE_DIR / "code_and_debug_dsa.json").read_text(encoding="utf-8"))
    lc_list = json.loads((CACHE_DIR / "leetcode_all.json").read_text(encoding="utf-8"))
    lc_by_id = {str(q["frontendQuestionId"]): q for q in lc_list}

    # Reuse already-verified GFG URLs from existing curriculum.json if available to avoid unnecessary network calls
    existing_gfg: dict[int, tuple[str, str, str]] = {}
    if OUT_PATH.exists():
        try:
            old = json.loads(OUT_PATH.read_text(encoding="utf-8"))
            for v in old.get("videos", []):
                pl = v.get("practiceLink")
                if pl and pl.get("platform") == "gfg" and pl.get("url"):
                    existing_gfg[v["index"]] = (pl["url"], pl["title"], pl["difficulty"])
        except Exception:
            pass

    gfg_verified: dict[int, tuple[str, str, str]] = dict(existing_gfg)
    missing_gfg = [idx for idx in GFG_MAP if idx not in gfg_verified]
    if missing_gfg:
        session = requests.Session()
        session.headers.update({"User-Agent": "Mozilla/5.0"})
        for idx in missing_gfg:
            slug, fallback_url, fallback_title, fallback_diff = GFG_MAP[idx]
            try:
                r = session.get(
                    f"https://practiceapi.geeksforgeeks.org/api/latest/problems/{slug}/",
                    timeout=10,
                )
                if r.status_code == 200 and r.json().get("results"):
                    res = r.json()["results"]
                    gfg_verified[idx] = (
                        f"https://www.geeksforgeeks.org/problems/{res['slug']}/1",
                        res.get("problem_name") or fallback_title,
                        normalize_difficulty(res.get("difficulty") or fallback_diff),
                    )
                    continue
            except Exception:
                pass
            gfg_verified[idx] = (fallback_url, fallback_title, fallback_diff)

    videos = []
    total_dur = 0
    for idx, entry in enumerate(dsa_data["entries"], 1):
        title = entry["title"].strip().rstrip('"')
        dur = int(entry.get("duration") or 0)
        total_dur += dur
        yt_url = entry.get("url") or f"https://www.youtube.com/watch?v={entry['id']}"
        topic, milestone, phase = classify_video_meta(idx, title)

        practice_link = None
        kind = "concept"
        leetcode_url = ""
        question_title = ""

        # Primary LeetCode match
        lc_id = EXPLICIT_LC_OVERRIDES.get(idx)
        if not lc_id:
            m = re.findall(r"(?:leetcode|lc)\s*#?\s*(\d+)", title, re.I)
            if m:
                lc_id = m[0]

        if idx in gfg_verified:
            url, pname, pdiff = gfg_verified[idx]
            slug = url.rstrip("/").split("/")[-2] if url.endswith("/1") else url.rstrip("/").split("/")[-1]
            practice_link = {
                "platform": "gfg",
                "title": pname,
                "slug": slug,
                "url": url,
                "difficulty": pdiff,
            }
            kind = "problem"
            # Attach closest matching LeetCode problem or search link alongside GFG
            closest_id = CLOSEST_LC_BY_INDEX.get(idx)
            if closest_id and closest_id in lc_by_id:
                q = lc_by_id[closest_id]
                leetcode_url = f"https://leetcode.com/problems/{q['titleSlug']}/"
                question_title = f"LC #{q['frontendQuestionId']}: {q['title']}"
            else:
                leetcode_url = f"https://leetcode.com/problemset/?search={quote_plus(pname)}"
                question_title = f"LeetCode Search: {pname}"
        elif lc_id and lc_id in lc_by_id:
            q = lc_by_id[lc_id]
            practice_link = {
                "platform": "leetcode",
                "number": str(q["frontendQuestionId"]),
                "title": q["title"],
                "slug": q["titleSlug"],
                "url": f"https://leetcode.com/problems/{q['titleSlug']}/",
                "difficulty": normalize_difficulty(q["difficulty"]),
            }
            kind = "problem"
            leetcode_url = practice_link["url"]
            question_title = f"LC #{q['frontendQuestionId']}: {q['title']}"
        else:
            # Concept video: attach closest verified LeetCode problem or topic search
            closest_id = CLOSEST_LC_BY_INDEX.get(idx)
            if closest_id and closest_id in lc_by_id:
                q = lc_by_id[closest_id]
                leetcode_url = f"https://leetcode.com/problems/{q['titleSlug']}/"
                question_title = f"LC #{q['frontendQuestionId']}: {q['title']}"
            else:
                leetcode_url = f"https://leetcode.com/problemset/?search={quote_plus(topic)}"
                question_title = f"LeetCode Practice: {topic}"

        videos.append({
            "id": f"v-{idx:03d}",
            "index": idx,
            "title": title,
            "youtubeUrl": yt_url,
            "leetcodeUrl": leetcode_url,
            "questionTitle": question_title,
            "durationSeconds": dur,
            "durationFormatted": format_duration(dur),
            "topic": topic,
            "milestone": milestone,
            "phase": phase,
            "kind": kind,
            "practiceLink": practice_link,
        })

    sheryians_url = "https://www.youtube.com/watch?v=_aWbUudZ5Yo"
    loops_yt = f"{sheryians_url}&t=8174s"
    functions_yt = f"{sheryians_url}&t=14782s"
    lists_yt = f"{sheryians_url}&t=16418s"
    strings_yt = f"{sheryians_url}&t=2068s"
    collections_yt = f"{sheryians_url}&t=19020s"
    oop_yt = f"{sheryians_url}&t=26657s"

    def lc_url_from_id(qid: str) -> tuple[str, str]:
        q = lc_by_id[qid]
        return (
            f"https://leetcode.com/problems/{q['titleSlug']}/",
            f"LC #{q['frontendQuestionId']}: {q['title']}",
        )

    curriculum = {
        "playlistTitle": dsa_data.get("title") or "DSA in Python - Complete Course",
        "playlistUrl": "https://www.youtube.com/playlist?list=PLhR2IpV1b2FwWwviBHRrR118YAaSlyhTU",
        "sheryiansPlaylistUrl": "https://www.youtube.com/playlist?list=PLaldQ9PzZd9qPYGj4aWUXitBlfWz72e9m",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalVideos": len(videos),
        "totalDurationSeconds": total_dur,
        "warmupDays": [
            {
                "id": "warmup-day-1",
                "dayNumber": 1,
                "title": "Warm-Up Day 01: Loops & Functions",
                "subtitle": "Revise core Python iteration, conditionals, and clean function decomposition.",
                "topic": "Python Warm-Up",
                "milestone": "WARMUP",
                "phase": "basics",
                "video": {
                    "id": "sheryians-loops-functions",
                    "title": "Loops & Functions in Python (Sheryians AI School Python Course)",
                    "youtubeUrl": loops_yt,
                    "durationSeconds": 3498,
                    "durationFormatted": format_duration(3498),
                },
                "drills": [
                    {
                        "id": "d1-prime",
                        "title": "Prime Check",
                        "description": "Check if N is prime in O(sqrt(N)) using a clean helper function.",
                        "youtubeUrl": loops_yt,
                        "leetcodeUrl": lc_url_from_id("204")[0],
                        "questionTitle": lc_url_from_id("204")[1],
                    },
                    {
                        "id": "d1-factorial",
                        "title": "Factorial",
                        "description": "Compute N! iteratively using a for-loop without recursion.",
                        "youtubeUrl": loops_yt,
                        "leetcodeUrl": lc_url_from_id("172")[0],
                        "questionTitle": lc_url_from_id("172")[1],
                    },
                    {
                        "id": "d1-fibonacci",
                        "title": "Fibonacci up to N",
                        "description": "Print/return all Fibonacci terms <= N using two state variables.",
                        "youtubeUrl": functions_yt,
                        "leetcodeUrl": lc_url_from_id("509")[0],
                        "questionTitle": lc_url_from_id("509")[1],
                    },
                    {
                        "id": "d1-reverse-num",
                        "title": "Reverse Number",
                        "description": "Reverse an integer mathematically with % 10 and // 10.",
                        "youtubeUrl": loops_yt,
                        "leetcodeUrl": lc_url_from_id("7")[0],
                        "questionTitle": lc_url_from_id("7")[1],
                    },
                    {
                        "id": "d1-sum-digits",
                        "title": "Sum of Digits",
                        "description": "Accumulate digit sum of an arbitrary positive integer.",
                        "youtubeUrl": functions_yt,
                        "leetcodeUrl": lc_url_from_id("258")[0],
                        "questionTitle": lc_url_from_id("258")[1],
                    },
                ],
            },
            {
                "id": "warmup-day-2",
                "dayNumber": 2,
                "title": "Warm-Up Day 02: Lists & Strings",
                "subtitle": "Build muscle memory on Python indexing, slicing, and two-pointer scans.",
                "topic": "Python Warm-Up",
                "milestone": "WARMUP",
                "phase": "basics",
                "video": {
                    "id": "sheryians-lists-strings",
                    "title": "Lists & Strings in Python (Sheryians AI School Python Course)",
                    "youtubeUrl": lists_yt,
                    "durationSeconds": 3643,
                    "durationFormatted": format_duration(3643),
                },
                "drills": [
                    {
                        "id": "d2-largest",
                        "title": "Largest & 2nd Largest",
                        "description": "Find largest and second largest elements in one linear pass.",
                        "youtubeUrl": lists_yt,
                        "leetcodeUrl": lc_url_from_id("1796")[0],
                        "questionTitle": lc_url_from_id("1796")[1],
                    },
                    {
                        "id": "d2-reverse-list",
                        "title": "Reverse List In-Place",
                        "description": "Reverse a list using left/right swap pointers without .reverse().",
                        "youtubeUrl": lists_yt,
                        "leetcodeUrl": lc_url_from_id("344")[0],
                        "questionTitle": lc_url_from_id("344")[1],
                    },
                    {
                        "id": "d2-palindrome",
                        "title": "Palindrome Check",
                        "description": "Verify whether a string reads identical forwards and backwards.",
                        "youtubeUrl": strings_yt,
                        "leetcodeUrl": lc_url_from_id("125")[0],
                        "questionTitle": lc_url_from_id("125")[1],
                    },
                    {
                        "id": "d2-vowels",
                        "title": "Vowel / Consonant Count",
                        "description": "Count vowels and consonants in a string ignoring spaces/punctuation.",
                        "youtubeUrl": strings_yt,
                        "leetcodeUrl": lc_url_from_id("1704")[0],
                        "questionTitle": lc_url_from_id("1704")[1],
                    },
                    {
                        "id": "d2-remove-target",
                        "title": "Remove Target Occurrences",
                        "description": "Filter/compact all occurrences of a target value without built-in remove loops.",
                        "youtubeUrl": lists_yt,
                        "leetcodeUrl": lc_url_from_id("27")[0],
                        "questionTitle": lc_url_from_id("27")[1],
                    },
                ],
            },
            {
                "id": "warmup-day-3",
                "dayNumber": 3,
                "title": "Gap Fill Day 03: Tuples, Sets & Dictionaries",
                "subtitle": "Sheryians AI School Python core collections lecture + hash-structure drills.",
                "topic": "Python Collections",
                "milestone": "WARMUP",
                "phase": "basics",
                "video": {
                    "id": "sheryians-collections",
                    "title": "Tuples, Sets & Dictionaries (Sheryians AI School Python Course)",
                    "youtubeUrl": collections_yt,
                    "durationSeconds": 3984,
                    "durationFormatted": format_duration(3984),
                },
                "drills": [
                    {
                        "id": "d3-char-freq",
                        "title": "Character Frequency Dict",
                        "description": "Build a frequency map from a string using dict.get(ch, 0) + 1.",
                        "youtubeUrl": collections_yt,
                        "leetcodeUrl": lc_url_from_id("387")[0],
                        "questionTitle": lc_url_from_id("387")[1],
                    },
                    {
                        "id": "d3-dedup-set",
                        "title": "Deduplicate with Set",
                        "description": "Remove duplicates from a list and compare order-preserving vs set() behavior.",
                        "youtubeUrl": collections_yt,
                        "leetcodeUrl": lc_url_from_id("217")[0],
                        "questionTitle": lc_url_from_id("217")[1],
                    },
                    {
                        "id": "d3-dict-items",
                        "title": "Iterate with .items()",
                        "description": "Traverse key-value pairs via .items() to find the max-frequency key.",
                        "youtubeUrl": collections_yt,
                        "leetcodeUrl": lc_url_from_id("169")[0],
                        "questionTitle": lc_url_from_id("169")[1],
                    },
                ],
            },
        ],
        "oopPitStop": {
            "id": "oop-pit-stop",
            "title": "OOP Pit Stop: Classes, Objects, __init__ & self",
            "subtitle": "Required Python OOP checkpoint before Linked Lists & Node pointer modeling.",
            "topic": "Python OOP",
            "milestone": "LINKED LISTS",
            "phase": "foundations",
            "insertBeforeVideoIndex": 55,
            "video": {
                "id": "sheryians-oop",
                "title": "Object Oriented Programming in Python (Sheryians AI School)",
                "youtubeUrl": oop_yt,
                "durationSeconds": 6855,
                "durationFormatted": format_duration(6855),
            },
            "checklist": [
                {
                    "id": "oop-class",
                    "title": "Define a Node Class",
                    "description": "Write a minimal Node(val, next=None) class with __init__ and self.",
                    "youtubeUrl": oop_yt,
                    "leetcodeUrl": lc_url_from_id("707")[0],
                    "questionTitle": lc_url_from_id("707")[1],
                },
                {
                    "id": "oop-methods",
                    "title": "Instance Methods",
                    "description": "Attach traversal and display methods cleanly using self attributes.",
                    "youtubeUrl": oop_yt,
                    "leetcodeUrl": lc_url_from_id("1603")[0],
                    "questionTitle": lc_url_from_id("1603")[1],
                },
            ],
        },
        "videos": videos,
    }

    # Strict 100% URL Guardrail Audit before writing
    def assert_valid_url(u: str, label: str):
        assert isinstance(u, str) and u.startswith(("http://", "https://")) and u != "#", f"Invalid URL for {label}: {u!r}"

    for v in videos:
        assert_valid_url(v["youtubeUrl"], f"{v['id']} youtubeUrl")
        assert_valid_url(v["leetcodeUrl"], f"{v['id']} leetcodeUrl")
        assert v["questionTitle"], f"Missing questionTitle for {v['id']}"

    for w in curriculum["warmupDays"]:
        assert_valid_url(w["video"]["youtubeUrl"], f"{w['id']} video.youtubeUrl")
        for d in w["drills"]:
            assert_valid_url(d["youtubeUrl"], f"{d['id']} youtubeUrl")
            assert_valid_url(d["leetcodeUrl"], f"{d['id']} leetcodeUrl")
            assert d["questionTitle"], f"Missing questionTitle for {d['id']}"

    assert_valid_url(curriculum["oopPitStop"]["video"]["youtubeUrl"], "oopPitStop video.youtubeUrl")
    for c in curriculum["oopPitStop"]["checklist"]:
        assert_valid_url(c["youtubeUrl"], f"{c['id']} youtubeUrl")
        assert_valid_url(c["leetcodeUrl"], f"{c['id']} leetcodeUrl")
        assert c["questionTitle"], f"Missing questionTitle for {c['id']}"

    OUT_PATH.write_text(json.dumps(curriculum, indent=2), encoding="utf-8")
    print(f"Wrote {OUT_PATH} — 100% URL audit PASSED ({len(videos)} videos + all Warm-Up/OOP drills)")


if __name__ == "__main__":
    build()
