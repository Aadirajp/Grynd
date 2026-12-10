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


