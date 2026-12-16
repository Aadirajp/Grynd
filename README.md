<div align="center">
  <img src="public/grynd-logo.png" alt="GRYND Emblem" width="116" />
  <h1>GRYND</h1>
  <p><strong>Architectural Python DSA Ascent Tracker</strong></p>
  <p>
    Precision drafting-sheet progress tracker with live <code>Asia/Kolkata</code> scheduling, verified YouTube &amp; LeetCode/GFG links, an interactive SVG mountain-ascent visualizer, and multi-device Supabase cloud sync.
  </p>

  <p>
    <a href="https://grynd-nine.vercel.app">
      <img src="https://img.shields.io/badge/LIVE_APP-grynd--nine.vercel.app-332722?style=for-the-badge" alt="Live App" />
    </a>
    <img src="https://img.shields.io/badge/CURRICULUM-230_VIDEOS-8C6239?style=for-the-badge" alt="230 Videos" />
    <img src="https://img.shields.io/badge/REACT_19-TYPESCRIPT-3D2F29?style=for-the-badge" alt="React 19 TypeScript" />
    <img src="https://img.shields.io/badge/SUPABASE-RLS_SYNC-332722?style=for-the-badge" alt="Supabase RLS Sync" />
    <img src="https://img.shields.io/badge/TESTS-10%2F10_PASSING-8C6239?style=for-the-badge" alt="Tests Passing" />
  </p>
</div>

---

## Design Philosophy

**GRYND** is built like an **architectural drafting sheet and engineering spec book**—tactile, structured, and distraction-free.

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Paper Canvas** | `#F4F1EA` / `#ECE7DC` | Blueprint field, utility bar, and minor (`16px`) / major (`80px`) engineering grid |
| **Primary Ink** | `#332722` | Hairline `1px` borders, active toggle fills, and crisp `IBM Plex Mono` (`tabular-nums`) data |
| **Espresso Block** | `#3D2F29` | High-contrast mission brief, rank badge, and live IST header pill |
| **Drafting Ochre** | `#8C6239` | Mountain trail progress, climber highlight, and Solo Mastery / checkpoint seals |

---

## Core Capabilities

- **Interactive Mountain Ascent Profile (`DSA ASCENT PROFILE`):**
  - Pen-and-ink SVG ridge diagram with datum lines, registration crosshairs, slope angle readout, and 9 checkpoint seals (`WARMUP` → `ARRAYS` → `STRINGS` → `HASHING` → `RECURSION` → `LINKED LISTS` → `TREES` → `GRAPHS` → `SUMMIT`).
  - Dynamic line-art climber that advances up the slope and scales into sharper foreground detail as elevation rises.
- **Tactile Expedition Mechanics:**
  - **XP & Mastery:** `+25 XP` per completed unit, `+50 XP` Solo Mastery (`Solved Alone`), `+15 XP` initial credit when staged for `Revise`, and **`+35 XP` (`REVISED & LOCKED`)** Comeback bonus when cleared later from the Revision Queue.
  - **Daily Goal Locked & Bonus Ascent:** Completing all daily tasks triggers a `DAILY GOAL LOCKED // STREAK +1` stamp and unlocks an optional `+100 XP` Bonus Ascent video.
  - **Optional Mechanical SFX:** Synthesized Web Audio drafting clicks and checkpoint chimes with a `SFX: ON/OFF` toggle in the top bar.
- **Live IST (`Asia/Kolkata`) Scheduling & Auto-Shift:**
  - Resolves "Today" in IST (`THU, DEC 17, 2026 // DAY 1 OF ASCENT`) and automatically rolls over on window focus, visibility change, and 12:00 AM IST midnight.
  - Uncompleted past days and manual **`Skip Today (+1 Day)`** clicks automatically shift remaining work forward without piling missed tasks onto tomorrow.
- **Watched-Earlier Catch-Up (`Roadmap → All Videos`):**
  - View all 230 videos in one filterable checklist (`All` / `Unwatched` / `Watched`), bulk-mark `#001–#N` or Warm-Up Days 1–3, and immediately compress `EST. FINISH` to reflect only remaining work.
- **100% Verified External Links:**
  - Every playlist video, Warm-Up drill, and OOP Pit Stop item includes real clickable `youtubeUrl` and `leetcodeUrl` / verified GeeksforGeeks links opening in a new tab (`target="_blank" rel="noopener noreferrer"`).

---

## Adaptive 5+2 Schedule Architecture

```mermaid
flowchart LR
    D13["Days 1–3<br/>Warm-Up & Sheryians Collections"] --> L["Days 1–5 of Week<br/>Daily Load: 2, 3, or 4 Videos"]
    L -->|Before Video #055| OOP["1-Day OOP Pit Stop<br/>Classes, __init__, self"]
    OOP --> L
    L --> R1["Day 6: Revision I<br/>Needs Revision Queue"]
    R1 --> R2["Day 7: Revision II<br/>Spaced Repetition (2–3 Wks Back)"]
    R2 --> L
```

---

## Curriculum Coverage

Pre-built into [`src/data/curriculum.json`](src/data/curriculum.json) (`73h 44m` total video runtime across **247** total ascent units):

| Track / Phase | Scope | Verified Links |
| :--- | :--- | :--- |
| **Warm-Up Days 1–3** | Loops, Functions, Lists, Strings, Tuples, Sets & Dictionaries (Sheryians AI School + 13 drills) | Timestamped YouTube + LeetCode drills |
| **`S` Basics** | Complexity, Math Digits, Hashing, Recursion Basics, Sorting, Foundational Arrays (`#001–#030`) | YouTube + LeetCode / GFG + Concept |
| **`M` DSA Foundations** | Arrays, Binary Search, **OOP Pit Stop**, Linked Lists, Bit Manipulation, Backtracking, Stacks/Queues, Sliding Window, Greedy, Binary Trees (`#031–#122`) | YouTube + LeetCode / GFG + Concept |
| **`L` Advanced Climb** | Graphs (BFS/DFS, Topo, Shortest Path, MST, DSU), BST, Heaps, Dynamic Programming, Strings, Tries (`#123–#230`) | YouTube + LeetCode / GFG + Concept |

> **Link Breakdown (230 Core Videos):** `112` direct LeetCode problems · `60` GeeksforGeeks practice problems (paired with LeetCode equivalents) · `58` Concept lectures (paired with foundational LeetCode practice links).

---

## Quick Start

```bash
git clone https://github.com/Aadirajp/Grynd.git
cd Grynd
npm install
npm run dev
```

Without Supabase keys configured, GRYND runs seamlessly in `LOCAL` mode using `localStorage` and supports manual **`Export / Import JSON`** (`grynd-progress.json`).

### Tests & Production Build

```bash
npm test       # Runs 10 Vitest unit & URL guardrail tests
npm run build  # Type-checks (tsc -b) and builds production bundle
```

---

## Multi-Device Cloud Sync (Supabase + Vercel)

1. **Provision Database & RLS:** Run [`supabase-schema.sql`](supabase-schema.sql) in your Supabase SQL Editor to create `public.user_progress` with Row Level Security (`auth.uid() = user_id`).
2. **Environment Variables:** Copy [`.env.example`](.env.example) to `.env.local` (for local dev) and set the same variables in Vercel **Project Settings → Environment Variables**:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. **Deploy:** Push to `main` or deploy via Vercel (`npm run build` → `dist/`, SPA rewrites handled by [`vercel.json`](vercel.json)).

---

## Refreshing Curriculum Metadata

[`scripts/fetch_raw.py`](scripts/fetch_raw.py) and [`scripts/build_curriculum.py`](scripts/build_curriculum.py) scrape the playlists via `yt-dlp`, match LeetCode's problem catalog, verify practice links, and assert 100% URL coverage before writing [`src/data/curriculum.json`](src/data/curriculum.json):

```bash
python3 scripts/fetch_raw.py
python3 scripts/build_curriculum.py
```

---

## Project Structure

```text
├── public/                     # Brand emblems & favicons (grynd-logo.png, grynd-logo-light.png, favicon.png)
├── index.html                  # Fonts (Archivo Black, Space Grotesk, IBM Plex Mono) & icons
├── supabase-schema.sql         # user_progress table & Row Level Security policies
├── vercel.json                 # SPA routing for Vercel
├── .env.example                # Supabase environment template
├── scripts/
│   ├── fetch_raw.py            # Scrapes YouTube playlists (yt-dlp) & LeetCode catalog
│   └── build_curriculum.py     # Verifies links & generates src/data/curriculum.json
└── src/
    ├── App.tsx
    ├── index.css               # Blueprint graph-paper grid & espresso ink tokens
    ├── data/curriculum.json    # Verified 230-video curriculum + Warm-Up + OOP Pit Stop
    ├── hooks/useGryndStore.ts  # Optimistic state, IST rollover, SFX & Supabase sync
    ├── lib/
    │   ├── gamification.ts     # XP, Solo Mastery, Comebacks & Ridge Checkpoints
    │   ├── scheduler.ts        # 5+2 cycle, OOP Pit Stop, IST dates & auto-shift engine
    │   ├── scheduler.test.ts   # Unit & URL guardrail test suite
    │   ├── sfx.ts              # Web Audio mechanical click & chime synthesizer
    │   └── supabase.ts         # Supabase client setup
    └── components/
        ├── TopBar.tsx          # Brand header, phase pills, XP, SFX toggle & sync pill
        ├── MountainBlueprint.tsx # Interactive SVG ridge, scaling climber & Expedition Log
        ├── SpecSidebar.tsx     # Dark espresso brief, controls, readout & title block
        ├── TaskRow.tsx         # Video/practice row with independent checkbox & links
        ├── TodayView.tsx       # IST daily workspace, Daily Goal stamp & Bonus Ascent
        ├── RoadmapView.tsx     # Schedule-by-day + All Videos (#001–#230) catch-up mode
        ├── RevisionView.tsx    # Needs Revision queue & Spaced Repetition pool
        ├── AuthScreen.tsx      # Email/Password Supabase auth matching blueprint theme
        └── JsonBackupModal.tsx # Export / Import grynd-progress.json
```
