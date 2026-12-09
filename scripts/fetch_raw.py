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

