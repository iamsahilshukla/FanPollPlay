# FanPollPlay — NestJS BFF Design
*v1 scope | June 2026*

---

## Context

FanPollPlay is a group prediction pool manager for Indian social groups built for World Cup 2026. This document covers the **NestJS Backend-for-Frontend (BFF)** design for v1 only.

**What we're building here:** A NestJS REST API that sits between the Next.js frontend (built later, API-first approach) and Firebase Firestore. The frontend never touches Firestore directly — all reads and writes go through NestJS.

**Out of scope for this spec:** Next.js frontend, v1.5 features (exact scores, pre/post match panels, Cloud Functions data pipeline), payments, SMS notifications.

---

## Stack

| Layer | Choice |
|---|---|
| API framework | NestJS (modular REST) |
| Database | Firebase Firestore (via Firebase Admin SDK) |
| Admin auth | Firebase Phone OTP → NestJS JWT |
| Participant auth | Passcode → UUID token (no OTP) |
| Runtime | Node.js, containerised for GCP Cloud Run |

---

## Module Structure

```
src/
├── main.ts                     Bootstrap: global ValidationPipe, CORS, ClassSerializer
├── app.module.ts
├── firebase/
│   └── firebase.service.ts     @Global() — wraps Admin SDK, injected everywhere
├── auth/
│   ├── auth.module.ts
│   ├── admin.strategy.ts       Firebase Phone OTP verification → issue NestJS JWT
│   ├── participant.strategy.ts Passcode validation → issue UUID token
│   ├── admin-jwt.guard.ts
│   └── participant-token.guard.ts
├── pools/
│   ├── pools.module.ts
│   ├── pools.controller.ts
│   ├── pools.service.ts
│   └── dto/
│       ├── create-pool.dto.ts
│       └── pool-response.dto.ts
├── participants/
│   ├── participants.module.ts
│   ├── participants.service.ts  (no controller — join is handled via AuthModule)
│   └── dto/
├── picks/
│   ├── picks.module.ts
│   ├── picks.controller.ts
│   ├── picks.service.ts
│   └── dto/
│       └── submit-pick.dto.ts
├── scores/
│   ├── scores.module.ts
│   ├── scores.controller.ts    (score trigger endpoint)
│   ├── scores.service.ts       (scoring logic + leaderboard reads)
│   └── dto/
└── matches/
    ├── matches.module.ts
    ├── matches.controller.ts
    └── matches.service.ts
```

`FirebaseModule` is `@Global()` — one Admin SDK instance, no re-imports needed.

---

## API Endpoints

### Auth
```
POST /auth/admin/send-otp        { phone } → sends OTP via Firebase Auth
POST /auth/admin/verify-otp      { phone, otp } → returns admin JWT
POST /auth/participant/join       { poolId, name, passcode } → returns participant token
```

### Pools
```
POST /pools                      [admin] Create pool → { poolId, shareableLink, passcode }
GET  /pools/:poolId              [public] Pool details
GET  /pools/:poolId/participants [admin] List participants + submission status per match
```

### Matches
```
GET  /matches                    [public] All WC2026 matches with status/kickoff times
```

### Picks
```
POST /pools/:poolId/matches/:matchId/picks     [participant] Submit pick
GET  /pools/:poolId/matches/:matchId/picks/me  [participant] Get own pick for match
```

### Scoring & Leaderboard
```
POST /pools/:poolId/matches/:matchId/score     [admin] Manual score trigger
GET  /pools/:poolId/leaderboard                [public] Ranked list with points
```

**Access levels:**
- `public` — no token required (lurker-accessible)
- `admin` — requires `Authorization: Bearer <adminJwt>`
- `participant` — requires `Authorization: Bearer <participantUuidToken>`

---

## Authentication

### Admin
1. Client calls `POST /auth/admin/send-otp` → NestJS calls Firebase Auth to send SMS OTP
2. Client submits OTP via `POST /auth/admin/verify-otp` → NestJS verifies with Firebase Auth
3. NestJS issues a signed JWT (24h expiry, `sub: adminPhone, role: 'admin'`)
4. All admin routes protected by `AdminJwtGuard`

### Participant
1. Client calls `POST /auth/participant/join` with `{ poolId, name, passcode }`
2. NestJS validates passcode against `pools/{poolId}.passcode`
3. NestJS checks `participantCount < 15` (free tier cap) — returns `403` with upgrade message if at cap
4. NestJS creates participant record in Firestore, generates UUID v4 token, stores token in `participants/{poolId}/{participantId}.token`
5. Returns token to client — stored in `localStorage`
6. Returning participants: re-submit name + passcode → NestJS queries `participants/{poolId}` where `name == submittedName` → if match found and pool passcode is valid → returns existing token (no new record). If two participants share a name, both records match; return the most recently joined — this is an accepted edge case at v1 scale.

---

## Firestore Schema

```
pools/{poolId}
  name: string
  adminPhone: string
  eventId: string                   // 'WC2026' for v1
  passcode: string                  // 6-char alphanumeric, generated on creation
  participantCount: number
  isPaid: boolean
  createdAt: Timestamp

participants/{poolId}/{participantId}
  name: string
  token: string                     // UUID v4
  joinedAt: Timestamp

picks/{poolId}/{matchId}/{participantId}
  result: 'HOME' | 'DRAW' | 'AWAY'
  exactScore: { home: number, away: number } | null
  submittedAt: Timestamp

scores/{poolId}/{participantId}
  totalPoints: number
  breakdown: Array<{
    matchId: string
    points: number
    type: 'RESULT' | 'EXACT_SCORE'
  }>

match_content/{matchId}
  pre: { teamForm, h2h, standings, fetchedAt }
  post: { result, stats, fetchedAt }
  status: 'PRE' | 'LIVE' | 'POST'
  kickoffTime: Timestamp
```

---

## Core Data Flows

### Join Pool
1. Validate passcode → `pools/{poolId}.passcode`
2. Check `participantCount < 15` → 403 if at cap
3. Check name not already taken in pool (prevent duplicate joins)
4. Write `participants/{poolId}/{newId}` with generated UUID token
5. Increment `pools/{poolId}.participantCount`
6. Return `{ participantId, token }`

### Submit Pick
1. Validate participant token → look up `participants/{poolId}` where `token == bearerToken`
2. Fetch match kickoff time from `match_content/{matchId}` → 400 if `now >= kickoffTime`
3. Write to `picks/{poolId}/{matchId}/{participantId}`
4. Upsert (overwrite if pick already exists — participants can change picks until kickoff)

### Score Match (manual trigger)
1. Fetch `match_content/{matchId}.post.result` — 400 if match not yet finished
2. Fetch all `picks/{poolId}/{matchId}/*`
3. For each pick, apply scoring rules:
   - Correct result only: `+1pt`, type `'RESULT'`
   - Correct exact score: `+3pt`, type `'EXACT_SCORE'` (supersedes result — total is 3, not 4)
   - No pick or wrong pick: `0pt`
4. Batch-write to `scores/{poolId}/{participantId}` — increment `totalPoints`, append to `breakdown`

### Leaderboard
1. Read all `scores/{poolId}/*`
2. Sort by `totalPoints` descending
3. Assign rank (handle ties: same rank, skip next rank number)
4. Return ranked list

---

## Error Handling

NestJS built-in `HttpException` hierarchy — no custom exception filter for v1.

| Scenario | Exception |
|---|---|
| Pool not found | `NotFoundException` |
| Wrong passcode | `ForbiddenException` |
| Pool at capacity (free tier) | `ForbiddenException` with upgrade message |
| Pick submitted after kickoff | `BadRequestException` |
| Invalid/missing token | `UnauthorizedException` |
| Match result not yet available | `BadRequestException` |

---

## Global Setup (`main.ts`)

```typescript
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)))
app.enableCors({ origin: process.env.FRONTEND_URL })
```

---

## Environment Variables

```
FIREBASE_PROJECT_ID
FIREBASE_CLIENT_EMAIL
FIREBASE_PRIVATE_KEY
JWT_SECRET
JWT_EXPIRY=86400        # 24h in seconds
FRONTEND_URL            # for CORS
```

---

## Testing Strategy

- **Unit tests per service** — mock `FirebaseAdminService`, test scoring rules exhaustively (all combinations of correct/incorrect result and exact score)
- **e2e test** — full flow: create pool → join → submit pick → score → leaderboard, using Firebase Emulator Suite
- Focus: scoring service unit tests are the highest-value tests (the rules are precise and easy to get wrong at the boundary — exact score should be 3pt not 4pt)

---

## Deployment

- Dockerfile at project root for GCP Cloud Run
- `NODE_ENV=production` build with `nest build`
- Firebase service account credentials injected as environment variables (not a mounted file)
- No Cloud Scheduler or Cloud Functions in v1 — manual scoring trigger only

---

## What's Explicitly Out of Scope (v1)

- Next.js frontend
- SMS notifications (MSG91)
- Payments (UPI QR / Razorpay)
- Exact Score predictions (v1.5)
- Pre/post match context panels (v1.5)
- Automated data pipeline / Cloud Functions (v1.5)
- Real-time Firestore listeners pushed to clients (use polling or manual refresh)
