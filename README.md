# Grind Recurve

A spaced-repetition tracker for the [NeetCode 150](https://neetcode.io/practice) LeetCode problem list. Instead of grinding randomly, Grind Recurve schedules problems for you based on how well you know them — reviewing things you struggle with more often, and spacing out problems you've mastered to once every several months.

---

## What it does

- **Daily queue** — Each day the app surfaces a curated mix of problems that are due for review and new problems you haven't seen yet. You control how many of each.
- **Spaced repetition (SM-2)** — After each attempt you rate yourself 1–5. The algorithm uses that score to calculate when you should see the problem next. Score a 5 on a fresh problem → it comes back in 90 days. Score a 1 → it comes back in 14 days.
- **Per-attempt notes** — Write rich-text notes (bold, lists, code blocks) for each attempt. They're stored in a chronological history so you can see how your understanding evolved.
- **Scratch notes** — A separate scratchpad for working thoughts *while* you solve (pseudocode, edge cases, constraints). Saved with each attempt, separate from your polished post-solve notes.
- **My Code tab** — A persistent Python code editor (CodeMirror) per problem. Paste your solution and save it independently of any review. The saved code is also captured in each review's history entry.
- **Retire** — When you've truly mastered a problem, retire it. It leaves the queue permanently (but can be restored any time). Retiring automatically records a score-5 review so your history stays accurate.
- **Manual queue control** — From the All Problems view, add any problem to today's queue with the + button. Remove problems from today's queue with the − button. Additions survive page reloads.
- **Bonus problems** — After finishing your daily queue, request an extra problem without disrupting tomorrow's schedule.
- **Custom problems** — Add problems that aren't in the NeetCode 150 (company-specific questions, Codeforces problems, etc.). They get the same full spaced-repetition treatment.
- **Calendar view** — See every day you've reviewed and how many problems you completed.
- **Weekly summary** — A breakdown of the past 7 days: problems solved, average scores, time spent.
- **Topic progress** — A collapsible section on the Today view showing how far through each topic (Arrays & Hashing, Trees, DP, etc.) you are.
- **Cloud sync** — All progress is stored in Supabase so it's available on any device you sign into.
- **PWA / offline shell** — A service worker caches the app shell so the page loads instantly even after a browser tab is discarded. Supabase API calls always go to the network.
- **Dark / light / system theme** — Toggle in the header.
- **Draft autosave** — Everything you type (notes, complexity, code, scratch notes, selected score) is continuously saved to `localStorage` with a 500ms debounce. If the page reloads mid-session your work is restored automatically.

---

## How the algorithm works

The app uses a modified SM-2 spaced-repetition algorithm tuned for LeetCode — where the goal is pattern intuition, not rote memorisation. Intervals are deliberately long so you have to re-derive the approach from first principles rather than just recall what you typed last time.

**Score meanings:**

| Score | Label | What it means |
|---|---|---|
| 1 | Forgot completely | Had no idea — need to study the solution |
| 2 | Hard recall | Got something but needed heavy hints |
| 3 | With effort | Solved it but struggled |
| 4 | Good recall | Solved it with minor difficulty |
| 5 | Perfect | Solved it cleanly and confidently |

**Interval schedule:**

| Score | First attempt | Second attempt | Subsequent |
|---|---|---|---|
| 1–2 (fail) | 14 days | 14 days | 14 days (resets streak) |
| 3 (struggled) | 21 days | 45 days | Grows with ease factor (min 30d) |
| 4 (solid) | 45 days | 120 days | Grows with ease factor (min 45d) |
| 5 (perfect) | 90 days | 240 days | Grows with ease factor (min 90d) |

A problem solved perfectly every time: **90 → 240 → ~620 → ~1,600 days**. That's a review schedule measured in years, not days.

The **ease factor** (EF) starts at 2.5 and adjusts after each review: high scores push it up (making future intervals longer), low scores push it down. It never drops below 1.3.

---

## Getting started locally

You need Node.js 22 and npm.

```bash
# Clone the repo
git clone https://github.com/psdev30/grind-recurve.git
cd grind-recurve

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app runs at `http://localhost:8080`.

### Supabase setup

The app requires a Supabase project. Create a free one at [supabase.com](https://supabase.com), then:

1. Create a `.env` file in the project root:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

2. Run the migrations in `supabase/migrations/` in the Supabase SQL editor (in filename order).

3. Enable GitHub OAuth in your Supabase project under Authentication → Providers if you want GitHub sign-in.

---

## Project structure

```
src/
├── data/
│   └── neetcode150.ts          # Static list of all 150 problems + types
├── lib/
│   ├── spacedRepetition.ts     # SM-2 algorithm, interval calculations, helpers
│   ├── validationSchemas.ts    # Zod schemas for input sanitisation
│   ├── neetcodeUrls.ts         # Maps problem names → NeetCode video/solution URLs
│   └── utils.ts                # Tailwind class merging utility
├── hooks/
│   ├── useProblemsStore.ts     # Main state: review data, daily plan, Supabase sync
│   ├── useSettings.ts          # User settings (new problems/day, max reviews/day)
│   └── useCustomProblems.ts    # Custom (non-NeetCode 150) problem management
├── contexts/
│   └── AuthContext.tsx         # Supabase auth session, sign-in/out helpers
├── components/
│   ├── ProblemCard.tsx         # The main interactive card (3-tab workspace)
│   ├── NotesEditor.tsx         # TipTap rich-text editor + read-only display
│   ├── CodeEditor.tsx          # CodeMirror Python editor
│   ├── ProblemTimer.tsx        # Start/stop/reset stopwatch
│   ├── ScoreSelector.tsx       # 1–5 score buttons
│   ├── Header.tsx              # Top nav with theme toggle, data backup, reset
│   ├── TopicProgressStats.tsx  # Collapsible per-topic progress bars
│   ├── StatsCard.tsx           # Single stat tile (used in Today view)
│   ├── DataBackup.tsx          # Export / import all review data as JSON
│   ├── DifficultyBadge.tsx     # Easy / Medium / Hard colour chip
│   ├── StatusBadge.tsx         # New / Due / Scheduled / Mastered / Retired chip
│   └── views/
│       ├── TodayView.tsx         # Today's queue, stats, topic progress
│       ├── AllProblemsView.tsx   # Searchable, filterable full problem list
│       ├── CalendarView.tsx      # Activity heatmap calendar
│       ├── WeeklySummaryView.tsx # Last 7 days breakdown
│       ├── SettingsView.tsx      # Daily limits and account actions
│       └── CustomProblemsView.tsx# Add / manage custom problems
├── pages/
│   ├── Index.tsx               # Root page: tab layout, wires all views to hooks
│   ├── Auth.tsx                # Sign-in / sign-up / GitHub OAuth page
│   └── NotFound.tsx            # 404 catch-all
├── integrations/supabase/
│   ├── client.ts               # Supabase JS client singleton
│   └── types.ts                # Database type definitions
├── App.tsx                     # Provider stack + route table
└── main.tsx                    # Entry point: mounts React, registers chunk-reload handler
```

---

## Available scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the local dev server on port 8080 |
| `npm run build` | Production build (output to `dist/`) |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run TypeScript type checking without building |
| `npm test` | Run the Vitest test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with V8 coverage report |

---

## CI pipeline

Every push to `main` runs the following steps in order via GitHub Actions:

1. **Security audit** — `npm audit --audit-level=high` (fails on any high-severity vulnerabilities)
2. **Type check** — `tsc -p tsconfig.app.json` (catches missing imports and type errors before they reach production)
3. **Tests** — `vitest run` (unit + component tests)
4. **Build** — `vite build` (ensures the production bundle compiles cleanly)

---

## Database schema

All tables have Row-Level Security (RLS) enabled — users can only read and write their own rows.

### `problem_progress`
One row per user per problem. Stores all SM-2 scheduling state and review history.

| Column | Type | Description |
|---|---|---|
| `problem_name` | text | The problem's display name (join key to `neetcode150.ts`) |
| `score` | int | Last review score (1–5) |
| `review_count` | int | Total number of reviews including failures |
| `success_count` | int | Reviews where score ≥ 3 — drives the interval tier (0 = first success, 1 = second, 2+ = exponential growth) |
| `ease_factor` | float | SM-2 ease factor (starts at 2.5, minimum 1.3, rises with high scores) |
| `interval_days` | int | Current interval in days before the next scheduled review |
| `next_review` | timestamptz | Scheduled date of the next review |
| `last_reviewed` | timestamptz | Timestamp of the most recent review |
| `notes` | text | Most recent attempt notes (stored as TipTap HTML) |
| `notes_history` | jsonb | Array of up to 50 `NoteEntry` objects — one per past attempt |
| `time_spent` | int | Cumulative seconds spent across all attempts |
| `time_complexity` | text | Last saved time complexity string (e.g. "O(n log n)") |
| `space_complexity` | text | Last saved space complexity string (e.g. "O(1)") |
| `code_solution` | text | User's reference solution code |
| `retired` | boolean | Whether the problem has been permanently retired from the queue |

### `custom_problems`
User-added problems that aren't in the NeetCode 150.

| Column | Type | Description |
|---|---|---|
| `id` | uuid | Primary key (Supabase auto-generated) |
| `client_id` | bigint | Auto-incrementing integer starting at 10001, used as the numeric problem ID in the app (avoids collision with NeetCode 150 IDs 1–150) |
| `name` | text | Problem name (unique per user) |
| `url` | text | Link to the problem source (optional) |
| `difficulty` | text | Easy / Medium / Hard |
| `topic` | text | Free-form topic label |

### `user_settings`
One row per user. Created on first settings save, deleted on reset.

| Column | Type | Description |
|---|---|---|
| `daily_new_problems` | int | How many new (unseen) problems to introduce each day (default: 1) |
| `max_reviews_per_day` | int | Cap on overdue problems included in the daily queue (default: 5) |

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool | Vite + SWC |
| Styling | Tailwind CSS |
| UI components | shadcn/ui (Radix UI primitives) |
| Rich text editor | TipTap |
| Code editor | CodeMirror 6 |
| Backend / auth / DB | Supabase (Postgres + Row-Level Security) |
| PWA | vite-plugin-pwa (Workbox) |
| Testing | Vitest + @testing-library/react |
| CI | GitHub Actions |
