import json
import subprocess
import sys
from pathlib import Path
import requests

CACHE_DIR = Path("/tmp/grynd_cache")
CACHE_DIR.mkdir(parents=True, exist_ok=True)

YT_DLP = "/tmp/grynd-venv/bin/yt-dlp"


def fetch_playlist(playlist_id: str, out_name: str) -> dict:
    url = f"https://www.youtube.com/playlist?list={playlist_id}"
    print(f"Fetching playlist {url}...")
    res = subprocess.run(
        [YT_DLP, "--flat-playlist", "--dump-single-json", url],
        capture_output=True,
        text=True,
        check=True,
    )
    data = json.loads(res.stdout)
    out_path = CACHE_DIR / out_name
    out_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    entries = data.get("entries", [])
    print(f"  Saved {len(entries)} entries to {out_path}")
    return data


def fetch_leetcode_all() -> dict:
    url = "https://leetcode.com/api/problems/all/"
    print(f"Fetching LeetCode catalog {url}...")
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        "Accept": "application/json",
    }
    resp = requests.get(url, headers=headers, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    out_path = CACHE_DIR / "leetcode_all.json"
    out_path.write_text(json.dumps(data), encoding="utf-8")
    print(f"  Saved {len(data.get('stat_status_pairs', []))} LeetCode problems to {out_path}")
    return data


if __name__ == "__main__":
    dsa = fetch_playlist("PLhR2IpV1b2FwWwviBHRrR118YAaSlyhTU", "code_and_debug_dsa.json")
    sheryians = fetch_playlist("PLaldQ9PzZd9qPYGj4aWUXitBlfWz72e9m", "sheryians_python.json")
    lc = fetch_leetcode_all()

    # Check if any DSA entries lack duration
    missing_dur = [e for e in dsa.get("entries", []) if not e.get("duration")]
    print(f"DSA entries missing duration in flat-playlist: {len(missing_dur)}")
    sys.exit(0)
