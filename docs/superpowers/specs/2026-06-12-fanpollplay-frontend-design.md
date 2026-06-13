# FanPollPlay — Next.js Frontend Design
*v1 scope | June 2026*

---

## Context

This document covers the **Next.js frontend** for FanPollPlay v1. The NestJS BFF is already built and running at `api/`. The frontend lives at `web/` in the same monorepo. It is a mobile-first, pixel-retro soccer game UI (see Brand & UI Direction v1.0 for full visual spec).

**What we're building:** A Next.js 14 App Router frontend that wraps the NestJS BFF. All data flows through the BFF — the frontend never touches Firestore directly.

**Out of scope:** Payments, SMS notifications, real-time listeners, exact score predictions, pre/post match context panels.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS + CSS custom properties for design tokens |
| Data fetching | TanStack Query v5 |
| Auth state | React Context + localStorage |
| API client | Typed `fetch` wrapper (`lib/api.ts`) |
| Fonts | Press Start 2P + DM Sans (Google Fonts) |

---

## Project Structure

```
web/
├── app/
│   ├── layout.tsx                    Root: fonts, QueryClientProvider, AuthProvider, ToastProvider
│   ├── page.tsx                      Entry screen — join pool (manual or pre-filled)
│   ├── join/
│   │   └── [poolId]/
│   │       └── page.tsx              Shareable link handler → renders join form with poolId pre-filled
│   ├── pools/
│   │   └── [poolId]/
│   │       ├── layout.tsx            Auth guard (redirect to /join/[poolId] if no token) + HUD + bottom nav
│   │       ├── page.tsx              Pool home — matches list
│   │       ├── picks/
│   │       │   └── page.tsx          My picks (submitted picks list)
│   │       └── leaderboard/
│   │           └── page.tsx          Public leaderboard (no token required)
│   └── admin/
│       ├── page.tsx                  Admin login — phone OTP
│       ├── layout.tsx                Admin auth guard (redirect to /admin if no adminToken)
│       ├── pools/
│       │   └── page.tsx              Create pool form
│       └── pools/
│           └── [poolId]/
│               └── page.tsx          Admin dashboard
├── components/
│   ├── match-row.tsx                 Single match in the list — teams, time, status pill, pick badge
│   ├── pick-sheet.tsx                Bottom sheet — HOME/DRAW/AWAY buttons + confirm
│   ├── leaderboard-table.tsx         Ranked table with tie handling and current-user highlight
│   ├── toast-provider.tsx            Toast stack (bottom of screen, 3.5s auto-dismiss)
│   ├── pixel-progress.tsx            Pixel-block loading bar (CSS steps() animation)
│   ├── countdown.tsx                 Kickoff countdown (HH:MM:SS, updates every second)
│   └── admin/
│       ├── stat-box.tsx              Single stat (number + label)
│       ├── match-admin-row.tsx       Match row with SCORE / LOCKED / PRE action button
│       └── participant-status-row.tsx  Participant + PICKED ✓ / NO PICK status
├── lib/
│   ├── api.ts                        Typed fetch wrapper — base URL, auth headers, error handling
│   ├── auth.ts                       localStorage helpers: getToken(poolId), setToken, clearToken, getAdminToken
│   └── hooks/
│       ├── use-matches.ts            useQuery: GET /matches
│       ├── use-pool.ts               useQuery: GET /pools/:poolId
│       ├── use-picks.ts              useQuery + useMutation: picks endpoints
│       ├── use-leaderboard.ts        useQuery: GET /pools/:poolId/leaderboard
│       └── use-admin.ts             useMutation hooks for admin actions
└── styles/
    └── globals.css                   Design tokens (CSS custom properties) + Google Fonts import
```

---

## Routes

| Path | Access | Description |
|---|---|---|
| `/` | Public | Entry screen — join pool form (manual) |
| `/join/[poolId]` | Public | Shareable link — same as `/` with poolId pre-filled |
| `/pools/[poolId]` | Participant token | Pool home — matches list, bottom nav |
| `/pools/[poolId]/picks` | Participant token | My submitted picks |
| `/pools/[poolId]/leaderboard` | Public | Leaderboard (lurkers can view without token) |
| `/admin` | Public | Admin login — phone OTP |
| `/admin/pools` | Admin JWT | Create pool |
| `/admin/pools/[poolId]` | Admin JWT | Pool dashboard — stats, score triggers, participants |

---

## Auth State

### Participant
- Token stored in localStorage as `fanpoll_token_[poolId]` (keyed by poolId — supports multiple pools in storage, but UI shows one at a time)
- `AuthContext` reads token on mount (`"use client"`)
- `pools/[poolId]/layout.tsx` checks for token on render — redirects to `/join/[poolId]` if missing
- Leaderboard route skips this guard (public)

### Admin
- JWT stored in localStorage as `fanpoll_admin_token`
- `admin/layout.tsx` checks for token — redirects to `/admin` if missing or expired
- Admin token expiry is handled client-side: decode the JWT, check `exp` claim on mount

---

## API Client (`lib/api.ts`)

```typescript
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string; adminToken?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (options.token) headers['Authorization'] = `Bearer ${options.token}`
  if (options.adminToken) headers['Authorization'] = `Bearer ${options.adminToken}`

  const res = await fetch(`${BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiError(res.status, body.message ?? res.statusText)
  }
  return res.json() as Promise<T>
}

class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
```

All hook files import `apiFetch` — no raw `fetch` calls outside `lib/api.ts`.

---

## Design Tokens (`styles/globals.css`)

```css
@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=DM+Sans:wght@300;400;500;600;700&display=swap');

:root {
  --color-pitch-green:     #16A83C;
  --color-amber:           #F5A623;
  --color-pixel-red:       #E81E1E;
  --color-navy:            #0D1B2A;
  --color-navy-deep:       #070E17;
  --color-navy-mid:        #111F30;
  --color-gray:            #3A4A5C;
  --color-white:           #F0EDE8;
  --color-green-pressed:   #0A5C1E;
  --color-red-deep:        #7A0000;

  --font-pixel: 'Press Start 2P', monospace;
  --font-body:  'DM Sans', sans-serif;
}

* { box-sizing: border-box; }
body { background: var(--color-navy-deep); color: var(--color-white); font-family: var(--font-body); }
```

---

## Page-by-Page Breakdown

### Entry Screen (`/` and `/join/[poolId]`)

**Components:** Join form (name + poolId + passcode inputs), CTA button, wordmark.

**Behaviour:**
- On mount: check localStorage for `fanpoll_token_[poolId]`. If found, redirect to `/pools/[poolId]`.
- `/join/[poolId]`: pre-fills the poolId field, shows "Pool ID pre-filled from your invite link" notice with green left border.
- Submit calls `POST /auth/participant/join` → on success, stores token and redirects to `/pools/[poolId]`.
- Errors: "Invalid passcode" → inline red error below passcode field. "Pool is full" → toast (Pixel Red).

**Auth guard note:** `pools/[poolId]/layout.tsx` checks for a participant token and redirects to `/join/[poolId]` if missing — except when `pathname.endsWith('/leaderboard')`, which is public and skips the redirect.

### Pool Home — Matches List (`/pools/[poolId]`)

**Components:** `MatchRow` list, `PickSheet` bottom sheet, HUD header, bottom nav.

**Data:** `useMatches()` → `GET /matches` (ordered by kickoff time). `usePool(poolId)` for pool name. Per match, `usePick(poolId, matchId)` for submitted pick.

**Behaviour:**
- Matches grouped by date.
- `MatchRow`: left border green if pick submitted, dashed "PICK" badge if not. Status pill: LIVE (green), PRE (gray), POST (amber).
- Tapping a PRE match slides up `PickSheet`. LIVE/POST rows are non-interactive (no sheet).
- `PickSheet`: HOME / DRAW / AWAY buttons (80px × 56px min). Selected = pitch green fill. "LOCK IT IN →" calls `POST /picks`. On success: sheet shows "LOCKED IN ✓" + countdown to kickoff for 2 seconds then closes.
- Picks can be re-submitted until kickoff (server enforces, client shows the sheet again with current pick pre-selected).

### My Picks (`/pools/[poolId]/picks`)

**Components:** Pick list rows (match + submitted pick + result if POST).

**Data:** All matches from `GET /matches`. Picks fetched in parallel — one `GET /pools/:poolId/matches/:matchId/picks/me` per match using `Promise.all`. There is no "all picks for participant" bulk endpoint in v1; parallel per-match requests are the approach. With ≤64 matches this is acceptable.

**Behaviour:**
- Shows only matches where participant has submitted a pick.
- POST matches show result alongside the pick — correct (green ✓), wrong (red ✗), exact (amber ★).
- Empty state: "No picks yet. Head to Matches to get started." in Press Start 2P 10px.

### Leaderboard (`/pools/[poolId]/leaderboard`)

**Components:** `LeaderboardTable`.

**Data:** `useLeaderboard(poolId)` → `GET /pools/:poolId/leaderboard`.

**Behaviour:**
- Top 3 ranks: gold/silver/bronze emoji icons instead of numbers.
- Tied ranks: same number, next rank skips (matches backend competition ranking).
- Current user row: 4px green left border, "(you)" suffix on name, row highlighted.
- "+N PTS" gain chip visible for 4 seconds after score update (driven by stale-time on the query).
- Leaderboard is public — no token check in this route.

### Admin Login (`/admin`)

**Components:** Phone input, "SEND CODE" button, OTP input (shown after send), "VERIFY" button.

**Behaviour:**
- "SEND CODE" calls `POST /auth/admin/send-otp`. On success, shows 6-digit OTP input.
- "VERIFY" calls `POST /auth/admin/verify-otp`. On success, stores JWT in `fanpoll_admin_token`, redirects to `/admin/pools`.
- Admin heading uses `--color-pixel-red` to visually separate from participant UI.

### Admin Pool Dashboard (`/admin/pools/[poolId]`)

**Components:** `StatBox` ×3, `MatchAdminRow` list, `ParticipantStatusRow` list, create pool form.

**Data:** `usePool(poolId)`, `useMatches()`, admin participants list (`GET /pools/:poolId/participants/submission-status/:matchId`).

**Behaviour:**
- Stat boxes: PLAYERS (participantCount), PICKED (count from submission status), LIVE (matches with status=LIVE).
- "▶ SCORE" button calls `POST /pools/:poolId/matches/:matchId/score` — shows loading state, then success toast.
- Match seeding: inline form to `PUT /matches/:matchId` — team names, kickoff time, stage.
- Pool creation on `/admin/pools`: form calls `POST /pools`, shows returned passcode + shareable link in a copy-able box.

---

## Missing Pieces Added (Beyond Brand Doc)

### Loading Skeleton
Pixel-block placeholder rows while data loads. Each block is 8px tall (multiples of 8), advances in `steps()` — not smooth. Replaces list content until `useQuery` resolves.

### Empty States
- Matches list: "No matches yet. Admin hasn't seeded any." (Press Start 2P 10px)
- Picks page: "No picks yet. Head to Matches to get started."
- Leaderboard: "No scores yet. First match hasn't been scored."

### Error Boundary
`pools/[poolId]/layout.tsx` wraps children in a React error boundary. On unhandled API error: full-screen "SOMETHING BROKE" pixel message + "TRY AGAIN" button that calls `router.refresh()`.

### Countdown Timer (`components/countdown.tsx`)
Displays time until kickoff in HH:MM:SS format, updating every second. Used in the "LOCKED IN" confirmation and in the My Picks page for PRE matches.

### `NEXT_PUBLIC_API_URL` Environment Variable
`web/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```
Production: set to the Cloud Run URL.

---

## Local Development Setup

Both services run concurrently. Add to root `package.json`:

```json
{
  "scripts": {
    "dev": "concurrently \"npm run dev:api\" \"npm run dev:web\"",
    "dev:api": "cd api && npm run start:dev",
    "dev:web": "cd web && npm run dev"
  }
}
```

`api/` runs on port 3001 (existing). `web/` runs on port 3000 (Next.js default). CORS is already configured in the NestJS `main.ts` to allow `FRONTEND_URL` — set `FRONTEND_URL=http://localhost:3000` in `api/.env`.

---

## Error Handling (Frontend)

| Scenario | Treatment |
|---|---|
| Invalid passcode on join | Inline red error below passcode field |
| Pool at capacity | Pixel Red toast: "Pool is full. Ask the admin to upgrade." |
| Pick after kickoff | Pixel Red toast: "Too late — match has kicked off." |
| Network error | Pixel Red toast: "Connection lost. Try again." |
| Admin OTP expired | Inline error: "Code expired. Request a new one." |
| 401 on participant route | Clear token, redirect to `/join/[poolId]` |
| 401 on admin route | Clear adminToken, redirect to `/admin` |

---

## What's Out of Scope (v1 Frontend)

- Pool switcher (one pool at a time in UI)
- Exact score input (v1.5)
- Pre/post match context panels (v1.5)
- Real-time score updates (manual refresh or TanStack Query refetch interval)
- Payment flow
- SMS notifications
