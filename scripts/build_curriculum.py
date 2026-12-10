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
