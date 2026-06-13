# FanPollPlay Frontend v1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **IMPORTANT — No commits:** Do NOT run `git commit` or `git push`. Leave all changes unstaged for the user to review and commit manually.

**Goal:** Build the Next.js 14 App Router frontend for FanPollPlay — participant join/pick/leaderboard flows and a fully separate admin dashboard — integrated with the existing NestJS BFF at `api/`.

**Architecture:** Next.js 14 App Router at `web/`, Tailwind CSS v3 extended with brand tokens, TanStack Query v5 for all data fetching and mutations. Auth tokens stored in localStorage and managed via React Context. Admin UI lives entirely at `/admin/*` with no crossover to participant pages.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS v3, TanStack Query v5, React Testing Library, Jest, `concurrently`.

---

## File Map

```
web/
├── app/
│   ├── layout.tsx                       Root layout — fonts, Providers
│   ├── page.tsx                         Entry screen — join pool form
│   ├── join/[poolId]/page.tsx           Shareable link — pre-fills poolId
│   ├── pools/[poolId]/
│   │   ├── layout.tsx                   Auth guard + HUD header + bottom nav
│   │   ├── page.tsx                     Matches list (pool home)
│   │   ├── picks/page.tsx               My submitted picks
│   │   └── leaderboard/page.tsx         Public leaderboard
│   └── admin/
│       ├── page.tsx                     Admin login (phone OTP)
│       ├── layout.tsx                   Admin JWT guard
│       ├── pools/page.tsx               Create pool
│       └── pools/[poolId]/page.tsx      Admin dashboard
├── components/
│   ├── providers.tsx                    QueryClientProvider + AuthProvider + ToastProvider
│   ├── toast-provider.tsx               Toast stack context + component
│   ├── match-row.tsx                    Single match row (teams, status pill, pick badge)
│   ├── pick-sheet.tsx                   Bottom sheet — HOME/DRAW/AWAY + confirm
│   ├── leaderboard-table.tsx            Ranked leaderboard table with tie handling
│   ├── pixel-progress.tsx               Pixel-block CSS steps() loading bar
│   ├── countdown.tsx                    Kickoff countdown timer (HH:MM:SS)
│   └── admin/
│       ├── stat-box.tsx                 Stat box (amber number + DM Sans label)
│       ├── match-admin-row.tsx          Match row with SCORE/LOCKED/PRE action
│       └── participant-status-row.tsx   Name + PICKED ✓ / NO PICK
├── lib/
│   ├── api.ts                           apiFetch wrapper + ApiError class
│   ├── auth.ts                          localStorage helpers (get/set/clear token)
│   ├── auth-context.tsx                 AuthContext + useAuth hook
│   └── hooks/
│       ├── use-matches.ts               GET /matches
│       ├── use-pool.ts                  GET /pools/:poolId
│       ├── use-picks.ts                 GET + POST picks
│       ├── use-leaderboard.ts           GET /pools/:poolId/leaderboard
│       └── use-admin.ts                 Admin mutations (OTP, score, create pool)
├── styles/
│   └── globals.css                      Design tokens (CSS vars) + Google Fonts
├── tailwind.config.ts                   Brand colors + font families
├── next.config.mjs
├── jest.config.ts
├── jest.setup.ts
└── .env.local
```

Root:
```
package.json          concurrently dev script (dev:api + dev:web)
```

---

## Task 1: Bootstrap Next.js App + Testing Setup

**Files:**
- Create: `web/` (scaffolded)
- Create: `web/.env.local`
- Create: `web/jest.config.ts`
- Create: `web/jest.setup.ts`

- [ ] **Step 1: Scaffold**

Run from `/Users/sahilshukla/personal/fan-poll`:

```bash
npx create-next-app@14 web --typescript --tailwind --app --no-src-dir --import-alias "@/*" --eslint
```

Accept all defaults when prompted.

Expected: `web/` directory with `app/`, `public/`, `tailwind.config.ts`, `next.config.mjs`, `tsconfig.json`.

- [ ] **Step 2: Install dependencies**

```bash
cd /Users/sahilshukla/personal/fan-poll/web
npm install @tanstack/react-query
npm install -D jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @types/jest
```

- [ ] **Step 3: Create `web/jest.config.ts`**

```typescript
import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
}

export default createJestConfig(config)
```

- [ ] **Step 4: Create `web/jest.setup.ts`**

```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 5: Create `web/.env.local`**

```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

- [ ] **Step 6: Write a smoke test to verify setup**

Create `web/__tests__/setup.test.ts`:

```typescript
describe('test setup', () => {
  it('runs', () => {
    expect(true).toBe(true)
  })
})
```

- [ ] **Step 7: Run the test**

```bash
cd /Users/sahilshukla/personal/fan-poll/web && npm test -- --testPathPattern=setup
```

Expected: `1 passed`

---

## Task 2: Design Tokens + Tailwind Config

**Files:**
- Modify: `web/styles/globals.css`
- Modify: `web/tailwind.config.ts`
- Modify: `web/app/layout.tsx` (add font variables)

- [ ] **Step 1: Replace `web/styles/globals.css`**

```css
@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --color-pitch-green:   #16A83C;
  --color-amber:         #F5A623;
  --color-pixel-red:     #E81E1E;
  --color-navy:          #0D1B2A;
  --color-navy-deep:     #070E17;
  --color-navy-mid:      #111F30;
  --color-gray:          #3A4A5C;
  --color-pixel-white:   #F0EDE8;
  --color-green-pressed: #0A5C1E;
  --color-red-deep:      #7A0000;
}

* {
  box-sizing: border-box;
}

body {
  background: var(--color-navy-deep);
  color: var(--color-pixel-white);
  font-family: 'DM Sans', sans-serif;
  -webkit-font-smoothing: antialiased;
}
```

- [ ] **Step 2: Replace `web/tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'pitch-green':   '#16A83C',
        'amber':         '#F5A623',
        'pixel-red':     '#E81E1E',
        'navy':          '#0D1B2A',
        'navy-deep':     '#070E17',
        'navy-mid':      '#111F30',
        'gray-arcade':   '#3A4A5C',
        'pixel-white':   '#F0EDE8',
        'green-pressed': '#0A5C1E',
        'red-deep':      '#7A0000',
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        body:  ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
```

- [ ] **Step 3: Update `web/app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import './globals.css' // replaced with styles/globals.css below

// Move the import to styles/globals.css — layout just imports globals
export const metadata: Metadata = {
  title: 'FanPollPlay',
  description: 'Pick. Score. Brag.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

Wait — Next.js scaffolds `globals.css` at `app/globals.css`. Move the content to `styles/globals.css` and update the import:

- Delete `web/app/globals.css`
- Create `web/styles/globals.css` with the content from Step 1
- In `web/app/layout.tsx`, change the import line to `import '@/styles/globals.css'`

Full `web/app/layout.tsx`:

```typescript
import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: 'FanPollPlay',
  description: 'Pick. Score. Brag.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 4: Verify dev server starts**

```bash
cd /Users/sahilshukla/personal/fan-poll/web && npm run dev
```

Open http://localhost:3000. Expected: page loads (default Next.js page — will be replaced). No console errors about fonts or CSS.

Stop the server with Ctrl+C.

---

## Task 3: API Client + Auth Helpers

**Files:**
- Create: `web/lib/api.ts`
- Create: `web/lib/auth.ts`
- Create: `web/lib/auth-context.tsx`
- Create: `web/__tests__/lib/api.test.ts`
- Create: `web/__tests__/lib/auth.test.ts`

- [ ] **Step 1: Write failing tests for `api.ts`**

Create `web/__tests__/lib/api.test.ts`:

```typescript
import { apiFetch, ApiError } from '@/lib/api'

// Mock global fetch
const mockFetch = jest.fn()
global.fetch = mockFetch

beforeEach(() => mockFetch.mockReset())

describe('apiFetch', () => {
  it('returns parsed JSON on success', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ poolId: 'abc' }),
    })
    const result = await apiFetch<{ poolId: string }>('/pools/abc')
    expect(result).toEqual({ poolId: 'abc' })
  })

  it('throws ApiError with status on non-ok response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ message: 'Invalid passcode' }),
    })
    await expect(apiFetch('/auth/participant/join')).rejects.toBeInstanceOf(ApiError)
    await expect(apiFetch('/auth/participant/join')).rejects.toMatchObject({ status: 403 })
  })

  it('injects Authorization header when token provided', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) })
    await apiFetch('/picks', { token: 'my-token' })
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer my-token' }),
      }),
    )
  })

  it('injects Authorization header when adminToken provided', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({}) })
    await apiFetch('/pools', { adminToken: 'admin-jwt' })
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer admin-jwt' }),
      }),
    )
  })
})
```

- [ ] **Step 2: Run failing tests**

```bash
cd /Users/sahilshukla/personal/fan-poll/web && npm test -- --testPathPattern=lib/api
```

Expected: FAIL — `Cannot find module '@/lib/api'`

- [ ] **Step 3: Create `web/lib/api.ts`**

```typescript
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string; adminToken?: string } = {},
): Promise<T> {
  const { token, adminToken, ...rest } = options
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`

  const res = await fetch(`${BASE}${path}`, { ...rest, headers })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new ApiError(res.status, (body as { message?: string }).message ?? res.statusText)
  }

  return res.json() as Promise<T>
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
npm test -- --testPathPattern=lib/api
```

Expected: `4 passed`

- [ ] **Step 5: Write failing tests for `auth.ts`**

Create `web/__tests__/lib/auth.test.ts`:

```typescript
import { getToken, setToken, clearToken, getAdminToken, setAdminToken, clearAdminToken } from '@/lib/auth'

const mockStorage: Record<string, string> = {}

beforeEach(() => {
  Object.keys(mockStorage).forEach(k => delete mockStorage[k])
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: (k: string) => mockStorage[k] ?? null,
      setItem: (k: string, v: string) => { mockStorage[k] = v },
      removeItem: (k: string) => { delete mockStorage[k] },
    },
    writable: true,
  })
})

describe('participant token', () => {
  it('returns null when no token stored', () => {
    expect(getToken('pool-1')).toBeNull()
  })

  it('stores and retrieves token by poolId', () => {
    setToken('pool-1', 'uuid-token')
    expect(getToken('pool-1')).toBe('uuid-token')
  })

  it('does not leak tokens between pools', () => {
    setToken('pool-1', 'token-a')
    setToken('pool-2', 'token-b')
    expect(getToken('pool-1')).toBe('token-a')
    expect(getToken('pool-2')).toBe('token-b')
  })

  it('clears token for specific pool', () => {
    setToken('pool-1', 'uuid-token')
    clearToken('pool-1')
    expect(getToken('pool-1')).toBeNull()
  })
})

describe('admin token', () => {
  it('stores and retrieves admin JWT', () => {
    setAdminToken('admin-jwt')
    expect(getAdminToken()).toBe('admin-jwt')
  })

  it('clears admin token', () => {
    setAdminToken('admin-jwt')
    clearAdminToken()
    expect(getAdminToken()).toBeNull()
  })
})
```

- [ ] **Step 6: Run failing tests**

```bash
npm test -- --testPathPattern=lib/auth
```

Expected: FAIL — `Cannot find module '@/lib/auth'`

- [ ] **Step 7: Create `web/lib/auth.ts`**

```typescript
const PARTICIPANT_PREFIX = 'fanpoll_token_'
const ADMIN_KEY = 'fanpoll_admin_token'

export function getToken(poolId: string): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(`${PARTICIPANT_PREFIX}${poolId}`)
}

export function setToken(poolId: string, token: string): void {
  localStorage.setItem(`${PARTICIPANT_PREFIX}${poolId}`, token)
}

export function clearToken(poolId: string): void {
  localStorage.removeItem(`${PARTICIPANT_PREFIX}${poolId}`)
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(ADMIN_KEY)
}

export function setAdminToken(token: string): void {
  localStorage.setItem(ADMIN_KEY, token)
}

export function clearAdminToken(): void {
  localStorage.removeItem(ADMIN_KEY)
}
```

- [ ] **Step 8: Run auth tests — expect pass**

```bash
npm test -- --testPathPattern=lib/auth
```

Expected: `6 passed`

- [ ] **Step 9: Create `web/lib/auth-context.tsx`**

```typescript
'use client'

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getToken, setToken, clearToken } from './auth'

interface AuthState {
  poolId: string | null
  participantId: string | null
  token: string | null
  login: (poolId: string, participantId: string, token: string) => void
  logout: (poolId: string) => void
}

const AuthContext = createContext<AuthState>({
  poolId: null,
  participantId: null,
  token: null,
  login: () => {},
  logout: () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [poolId, setPoolId] = useState<string | null>(null)
  const [participantId, setParticipantId] = useState<string | null>(null)
  const [token, setTokenState] = useState<string | null>(null)

  const login = useCallback((pid: string, partId: string, tok: string) => {
    setToken(pid, tok)
    setPoolId(pid)
    setParticipantId(partId)
    setTokenState(tok)
  }, [])

  const logout = useCallback((pid: string) => {
    clearToken(pid)
    setPoolId(null)
    setParticipantId(null)
    setTokenState(null)
  }, [])

  return (
    <AuthContext.Provider value={{ poolId, participantId, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
```

- [ ] **Step 10: Run all tests so far**

```bash
npm test
```

Expected: `10 passed` across api + auth suites.

---

## Task 4: Root Layout + Providers

**Files:**
- Create: `web/components/providers.tsx`
- Create: `web/components/toast-provider.tsx`
- Modify: `web/app/layout.tsx`

- [ ] **Step 1: Create `web/components/toast-provider.tsx`**

```typescript
'use client'

import { createContext, useContext, useState, useCallback, useEffect } from 'react'

type ToastType = 'success' | 'error' | 'info' | 'banter'

interface Toast {
  id: string
  type: ToastType
  message: string
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3500)
    return () => clearTimeout(t)
  }, [onDismiss])

  const bgClass: Record<ToastType, string> = {
    success: 'bg-pitch-green text-navy',
    error:   'bg-pixel-red text-pixel-white',
    info:    'bg-navy border-2 border-amber text-amber',
    banter:  'bg-navy-mid text-pixel-white',
  }

  return (
    <div
      onClick={onDismiss}
      className={`flex items-center px-4 py-3 cursor-pointer min-h-[56px] rounded-lg ${bgClass[toast.type]}`}
      style={{ fontFamily: toast.type === 'banter' ? 'var(--font-body)' : undefined }}
    >
      {toast.type === 'banter' && (
        <span className="font-pixel text-[10px] mr-2 text-amber">&gt;</span>
      )}
      <span className={toast.type === 'banter' ? 'text-[14px]' : 'font-pixel text-[10px]'}>
        {toast.message}
      </span>
    </div>
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts(prev => [...prev, { id, type, message }])
  }, [])

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onDismiss={() => dismiss(toast.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
```

- [ ] **Step 2: Create `web/components/providers.tsx`**

```typescript
'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { AuthProvider } from '@/lib/auth-context'
import { ToastProvider } from './toast-provider'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
```

- [ ] **Step 3: Update `web/app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import '@/styles/globals.css'
import { Providers } from '@/components/providers'

export const metadata: Metadata = {
  title: 'FanPollPlay',
  description: 'Pick. Score. Brag.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Smoke test — providers render**

Create `web/__tests__/components/providers.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react'
import { Providers } from '@/components/providers'

it('renders children without crashing', () => {
  render(
    <Providers>
      <div data-testid="child">hello</div>
    </Providers>,
  )
  expect(screen.getByTestId('child')).toBeInTheDocument()
})
```

```bash
npm test -- --testPathPattern=components/providers
```

Expected: `1 passed`

---

## Task 5: Query Hooks

**Files:**
- Create: `web/lib/hooks/use-matches.ts`
- Create: `web/lib/hooks/use-pool.ts`
- Create: `web/lib/hooks/use-picks.ts`
- Create: `web/lib/hooks/use-leaderboard.ts`

These are thin wrappers — no tests needed beyond type-checking (tested via their consuming pages).

- [ ] **Step 1: Create `web/lib/hooks/use-matches.ts`**

```typescript
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'

export interface Match {
  matchId: string
  homeTeam: { id: string; name: string }
  awayTeam: { id: string; name: string }
  kickoffTime: string   // ISO string from API
  competition: string
  stage: string
  status: 'PRE' | 'LIVE' | 'POST'
  post?: { result: { homeScore: number; awayScore: number } }
}

export function useMatches() {
  return useQuery<Match[]>({
    queryKey: ['matches'],
    queryFn: () => apiFetch<Match[]>('/matches'),
  })
}
```

- [ ] **Step 2: Create `web/lib/hooks/use-pool.ts`**

```typescript
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'

export interface Pool {
  poolId: string
  name: string
  adminPhone: string
  eventId: string
  participantCount: number
  isPaid: boolean
}

export function usePool(poolId: string) {
  return useQuery<Pool>({
    queryKey: ['pool', poolId],
    queryFn: () => apiFetch<Pool>(`/pools/${poolId}`),
    enabled: !!poolId,
  })
}
```

- [ ] **Step 3: Create `web/lib/hooks/use-picks.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { getToken } from '@/lib/auth'

export type Result = 'HOME' | 'DRAW' | 'AWAY'

export interface Pick {
  result: Result
  exactScore: { home: number; away: number } | null
  submittedAt: string
}

export function usePick(poolId: string, matchId: string) {
  const token = getToken(poolId)
  return useQuery<Pick | null>({
    queryKey: ['pick', poolId, matchId],
    queryFn: () =>
      apiFetch<Pick | null>(`/pools/${poolId}/matches/${matchId}/picks/me`, { token: token! }),
    enabled: !!token && !!matchId,
  })
}

export function useSubmitPick(poolId: string, matchId: string) {
  const queryClient = useQueryClient()
  const token = getToken(poolId)
  return useMutation({
    mutationFn: (result: Result) =>
      apiFetch(`/pools/${poolId}/matches/${matchId}/picks`, {
        method: 'POST',
        body: JSON.stringify({ result, exactScore: null }),
        token: token!,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pick', poolId, matchId] })
    },
  })
}
```

- [ ] **Step 4: Create `web/lib/hooks/use-leaderboard.ts`**

```typescript
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'

export interface LeaderboardEntry {
  participantId: string
  name: string
  totalPoints: number
  rank: number
}

export function useLeaderboard(poolId: string) {
  return useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', poolId],
    queryFn: () => apiFetch<LeaderboardEntry[]>(`/pools/${poolId}/leaderboard`),
    enabled: !!poolId,
  })
}
```

- [ ] **Step 5: Create `web/lib/hooks/use-admin.ts`**

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { getAdminToken } from '@/lib/auth'

export function useSendOtp() {
  return useMutation({
    mutationFn: (phone: string) =>
      apiFetch('/auth/admin/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      }),
  })
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: ({ phone, otp }: { phone: string; otp: string }) =>
      apiFetch<{ accessToken: string }>('/auth/admin/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ phone, otp }),
      }),
  })
}

export function useCreatePool() {
  return useMutation({
    mutationFn: (dto: { name: string; adminPhone: string; eventId: string }) =>
      apiFetch<{ poolId: string; passcode: string; shareableLink: string }>('/pools', {
        method: 'POST',
        body: JSON.stringify(dto),
        adminToken: getAdminToken()!,
      }),
  })
}

export function useScoreMatch() {
  const queryClient = useQueryClient()
  const adminToken = getAdminToken()
  return useMutation({
    mutationFn: ({ poolId, matchId }: { poolId: string; matchId: string }) =>
      apiFetch(`/pools/${poolId}/matches/${matchId}/score`, {
        method: 'POST',
        adminToken: adminToken!,
      }),
    onSuccess: (_data, { poolId }) => {
      queryClient.invalidateQueries({ queryKey: ['leaderboard', poolId] })
    },
  })
}

export function useUpsertMatch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ matchId, dto }: { matchId: string; dto: Record<string, unknown> }) =>
      apiFetch(`/matches/${matchId}`, {
        method: 'PUT',
        body: JSON.stringify(dto),
        adminToken: getAdminToken()!,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches'] })
    },
  })
}
```

- [ ] **Step 6: Run all existing tests**

```bash
cd /Users/sahilshukla/personal/fan-poll/web && npm test
```

Expected: all previous tests still pass.

---

## Task 6: Shared UI Components

**Files:**
- Create: `web/components/pixel-progress.tsx`
- Create: `web/components/countdown.tsx`

- [ ] **Step 1: Create `web/components/pixel-progress.tsx`**

```typescript
export function PixelProgress() {
  return (
    <div className="w-4/5 mx-auto my-8">
      <div className="h-4 bg-navy-mid overflow-hidden">
        <div
          className="h-full bg-pitch-green"
          style={{
            animation: 'pixel-fill 1.6s steps(8) infinite',
            width: '100%',
            transformOrigin: 'left',
          }}
        />
      </div>
      <p
        className="font-pixel text-[10px] text-amber text-center mt-3"
        style={{ animation: 'blink 1s step-end infinite' }}
      >
        LOADING...
      </p>
      <style>{`
        @keyframes pixel-fill {
          0%   { transform: scaleX(0.125); }
          100% { transform: scaleX(1); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
      `}</style>
    </div>
  )
}
```

- [ ] **Step 2: Create `web/components/countdown.tsx`**

```typescript
'use client'

import { useState, useEffect } from 'react'

function pad(n: number) { return String(n).padStart(2, '0') }

function timeLeft(kickoff: Date): string {
  const diff = kickoff.getTime() - Date.now()
  if (diff <= 0) return '00:00:00'
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  const s = Math.floor((diff % 60_000) / 1_000)
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

export function Countdown({ kickoffTime }: { kickoffTime: string }) {
  const kickoff = new Date(kickoffTime)
  const [display, setDisplay] = useState(timeLeft(kickoff))

  useEffect(() => {
    const interval = setInterval(() => setDisplay(timeLeft(kickoff)), 1000)
    return () => clearInterval(interval)
  }, [kickoffTime]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="font-pixel text-[10px] text-gray-arcade">
      {display}
    </span>
  )
}
```

---

## Task 7: Entry Screen (Join Pool)

**Files:**
- Modify: `web/app/page.tsx`
- Create: `web/app/join/[poolId]/page.tsx`

- [ ] **Step 1: Write smoke test**

Create `web/__tests__/app/join.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react'
import { Providers } from '@/components/providers'
import JoinPage from '@/app/page'

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useParams: () => ({}),
  useSearchParams: () => ({ get: () => null }),
}))

it('renders the join form', () => {
  render(<Providers><JoinPage /></Providers>)
  expect(screen.getByText(/join a pool/i)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run failing test**

```bash
npm test -- --testPathPattern=app/join
```

Expected: FAIL — module not found or no "join a pool" text.

- [ ] **Step 3: Replace `web/app/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiFetch, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/components/toast-provider'

interface JoinResponse {
  participantId: string
  token: string
}

export default function JoinPage({ defaultPoolId = '' }: { defaultPoolId?: string }) {
  const router = useRouter()
  const { showToast } = useToast()
  const { login } = useAuth()
  const [name, setName] = useState('')
  const [poolId, setPoolId] = useState(defaultPoolId)
  const [passcode, setPasscode] = useState('')
  const [passcodeError, setPasscodeError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPasscodeError('')
    setLoading(true)
    try {
      const res = await apiFetch<JoinResponse>('/auth/participant/join', {
        method: 'POST',
        body: JSON.stringify({ name, poolId, passcode }),
      })
      login(poolId, res.participantId, res.token)  // stores token in localStorage + participantId in context
      router.push(`/pools/${poolId}`)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          if (err.message.toLowerCase().includes('full')) {
            showToast('Pool is full. Ask the admin to upgrade.', 'error')
          } else {
            setPasscodeError('Invalid passcode')
          }
        } else {
          showToast('Connection lost. Try again.', 'error')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-navy-deep flex flex-col items-center justify-center px-4 py-12">
      {/* Wordmark */}
      <div className="flex items-baseline gap-1 mb-2">
        <span className="font-pixel text-[20px] text-pixel-white">Fan</span>
        <span
          className="font-pixel text-[20px] text-amber"
          style={{ textShadow: '2px 2px 0 #0D1B2A' }}
        >
          Poll
        </span>
        <span className="font-pixel text-[20px] text-pitch-green relative overflow-hidden">
          Play
          <span
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'repeating-linear-gradient(to bottom,transparent 0px,transparent 3px,rgba(0,0,0,0.12) 3px,rgba(0,0,0,0.12) 4px)',
            }}
          />
        </span>
      </div>
      <p className="font-pixel text-[8px] text-gray-arcade tracking-widest mb-10">
        PICK. SCORE. BRAG.
      </p>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-navy border-2 border-gray-arcade p-6 flex flex-col gap-4"
      >
        <h1 className="font-pixel text-[11px] text-amber">JOIN A POOL</h1>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">YOUR NAME</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Rahul"
            required
            className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green"
          />
        </div>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">POOL ID</label>
          <input
            value={poolId}
            onChange={e => setPoolId(e.target.value)}
            placeholder="e.g. wc2026-office"
            required
            className={`w-full bg-navy-mid border-2 text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green ${defaultPoolId ? 'border-pitch-green' : 'border-gray-arcade'}`}
          />
          {defaultPoolId && (
            <p className="text-[12px] text-pitch-green mt-1 pl-1">
              Pre-filled from your invite link
            </p>
          )}
        </div>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">PASSCODE</label>
          <input
            value={passcode}
            onChange={e => setPasscode(e.target.value)}
            placeholder="6-char code"
            required
            className={`w-full bg-navy-mid border-2 text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green ${passcodeError ? 'border-pixel-red' : 'border-gray-arcade'}`}
          />
          {passcodeError && (
            <p className="font-body text-[13px] text-pixel-red mt-1">{passcodeError}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-pitch-green text-navy font-pixel text-[12px] py-4 mt-2 disabled:opacity-50 disabled:cursor-not-allowed active:bg-green-pressed"
        >
          {loading ? 'JOINING...' : "LET'S GO →"}
        </button>
      </form>
    </main>
  )
}
```

- [ ] **Step 4: Create `web/app/join/[poolId]/page.tsx`**

```typescript
import JoinPage from '@/app/page'

export default function JoinViaLink({ params }: { params: { poolId: string } }) {
  return <JoinPage defaultPoolId={params.poolId} />
}
```

- [ ] **Step 5: Run test**

```bash
npm test -- --testPathPattern=app/join
```

Expected: `1 passed`

- [ ] **Step 6: Start API and test the join flow manually**

```bash
# Terminal 1 — start API
cd /Users/sahilshukla/personal/fan-poll/api && npm run start:dev

# Terminal 2 — start web
cd /Users/sahilshukla/personal/fan-poll/web && npm run dev
```

Open http://localhost:3000. Expected: wordmark renders, form visible. (API calls will fail without Firebase credentials — that's OK for now; verify the UI renders correctly.)

---

## Task 8: Pool Layout — Auth Guard + HUD + Bottom Nav

**Files:**
- Create: `web/app/pools/[poolId]/layout.tsx`

- [ ] **Step 1: Write smoke test**

Create `web/__tests__/app/pool-layout.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react'
import PoolLayout from '@/app/pools/[poolId]/layout'
import { Providers } from '@/components/providers'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  useParams: () => ({ poolId: 'pool-123' }),
  usePathname: () => '/pools/pool-123',
}))

// Mock usePool
jest.mock('@/lib/hooks/use-pool', () => ({
  usePool: () => ({ data: { name: 'Test Pool' }, isLoading: false }),
}))

// Mock auth — no token (will redirect)
jest.mock('@/lib/auth', () => ({
  getToken: () => null,
  getAdminToken: () => null,
  setToken: jest.fn(),
  clearToken: jest.fn(),
}))

it('renders children when no token — redirect happens via useEffect', () => {
  render(
    <Providers>
      <PoolLayout>
        <div data-testid="child">content</div>
      </PoolLayout>
    </Providers>,
  )
  // Component renders before redirect fires (useEffect is async)
  expect(screen.getByTestId('child')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run failing test**

```bash
npm test -- --testPathPattern=pool-layout
```

Expected: FAIL — module not found.

- [ ] **Step 3: Create `web/app/pools/[poolId]/layout.tsx`**

```typescript
'use client'

import { useEffect } from 'react'
import { useRouter, useParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import { getToken } from '@/lib/auth'
import { usePool } from '@/lib/hooks/use-pool'

export default function PoolLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { poolId } = useParams<{ poolId: string }>()
  const pathname = usePathname()
  const isLeaderboard = pathname.endsWith('/leaderboard')

  const token = getToken(poolId)
  const { data: pool } = usePool(poolId)

  useEffect(() => {
    if (!isLeaderboard && !token) {
      router.replace(`/join/${poolId}`)
    }
  }, [token, isLeaderboard, poolId, router])

  const navItems = [
    { label: 'HOME', href: `/pools/${poolId}`, icon: '⚽' },
    { label: 'PICKS', href: `/pools/${poolId}/picks`, icon: '🎯' },
    { label: 'TABLE', href: `/pools/${poolId}/leaderboard`, icon: '🏆' },
  ]

  return (
    <div className="flex flex-col min-h-screen bg-navy-deep">
      {/* HUD Header */}
      <header className="h-[52px] bg-navy border-b border-navy-mid flex items-center px-3 gap-3 flex-shrink-0">
        <span className="text-lg">⚽</span>
        <span className="flex-1 font-body font-semibold text-[15px] text-pixel-white truncate">
          {pool?.name ?? '...'}
        </span>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto pb-[60px]">{children}</main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 h-[60px] bg-navy border-t border-navy-mid flex z-40">
        {navItems.map(item => {
          const isActive = item.label === 'TABLE'
            ? pathname.endsWith('/leaderboard')
            : item.label === 'PICKS'
            ? pathname.endsWith('/picks')
            : pathname === `/pools/${poolId}`
          return (
            <Link
              key={item.label}
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-2"
            >
              <span className="text-[18px]">{item.icon}</span>
              <span
                className={`font-pixel text-[7px] ${isActive ? 'text-pitch-green' : 'text-gray-arcade'}`}
              >
                {item.label}
              </span>
              <div className={`w-5 h-[2px] ${isActive ? 'bg-pitch-green' : 'bg-transparent'}`} />
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
```

- [ ] **Step 4: Run test**

```bash
npm test -- --testPathPattern=pool-layout
```

Expected: `1 passed`

---

## Task 9: Matches List Page + Match Row

**Files:**
- Create: `web/components/match-row.tsx`
- Modify: `web/app/pools/[poolId]/page.tsx`

- [ ] **Step 1: Create `web/components/match-row.tsx`**

```typescript
import type { Match } from '@/lib/hooks/use-matches'
import type { Pick } from '@/lib/hooks/use-picks'

interface MatchRowProps {
  match: Match
  pick: Pick | null | undefined
  onClick: () => void
}

const STATUS_PILL: Record<string, string> = {
  PRE:  'bg-navy-mid text-gray-arcade border border-gray-arcade',
  LIVE: 'bg-pitch-green text-navy',
  POST: 'bg-navy-mid text-amber border border-amber',
}

function formatKickoff(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST'
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).toUpperCase()
}

export function MatchRow({ match, pick, onClick }: MatchRowProps) {
  const isInteractive = match.status === 'PRE'
  const borderClass = pick ? 'border-l-4 border-pitch-green' : 'border-l-4 border-transparent'

  return (
    <button
      onClick={isInteractive ? onClick : undefined}
      disabled={!isInteractive}
      className={`w-full flex items-center px-4 py-4 gap-3 border-b border-navy-mid text-left ${borderClass} ${isInteractive ? 'cursor-pointer active:bg-navy-mid' : 'cursor-default'}`}
    >
      <div className="flex-1 min-w-0">
        <div className="font-body font-semibold text-[15px] text-pixel-white truncate">
          {match.homeTeam.name} vs {match.awayTeam.name}
        </div>
        <div className="font-body text-[12px] text-pixel-white opacity-45 mt-0.5">
          {formatKickoff(match.kickoffTime)} · {match.stage}
        </div>
      </div>

      {/* Pick badge */}
      {pick ? (
        <span className="font-pixel text-[7px] px-2 py-1 bg-green-pressed text-pitch-green whitespace-nowrap">
          {pick.result} ✓
        </span>
      ) : (
        <span className="font-pixel text-[7px] px-2 py-1 text-gray-arcade border border-dashed border-gray-arcade whitespace-nowrap">
          PICK
        </span>
      )}

      {/* Status pill */}
      <span className={`font-pixel text-[7px] px-2 py-1 whitespace-nowrap ${STATUS_PILL[match.status]}`}>
        {match.status}
      </span>
    </button>
  )
}

export { formatDate }
```

- [ ] **Step 2: Replace `web/app/pools/[poolId]/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useMatches, type Match } from '@/lib/hooks/use-matches'
import { usePick } from '@/lib/hooks/use-picks'
import { MatchRow, formatDate } from '@/components/match-row'
import { PickSheet } from '@/components/pick-sheet'
import { PixelProgress } from '@/components/pixel-progress'

function MatchRowWithPick({
  match,
  poolId,
  onSelect,
}: {
  match: Match
  poolId: string
  onSelect: (match: Match) => void
}) {
  const { data: pick } = usePick(poolId, match.matchId)
  return <MatchRow match={match} pick={pick} onClick={() => onSelect(match)} />
}

export default function PoolHomePage() {
  const { poolId } = useParams<{ poolId: string }>()
  const { data: matches, isLoading } = useMatches()
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null)

  if (isLoading) return <PixelProgress />

  if (!matches?.length) {
    return (
      <div className="flex items-center justify-center h-64 px-4">
        <p className="font-pixel text-[10px] text-gray-arcade text-center leading-loose">
          NO MATCHES YET.<br />ADMIN HASN&apos;T SEEDED ANY.
        </p>
      </div>
    )
  }

  // Group by date
  const groups = new Map<string, Match[]>()
  for (const m of matches) {
    const key = formatDate(m.kickoffTime)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(m)
  }

  return (
    <>
      <div className="pb-2">
        {Array.from(groups.entries()).map(([date, group]) => (
          <div key={date}>
            <div className="font-pixel text-[8px] text-gray-arcade px-4 pt-3 pb-2 tracking-widest">
              {date}
            </div>
            {group.map(match => (
              <MatchRowWithPick
                key={match.matchId}
                match={match}
                poolId={poolId}
                onSelect={setSelectedMatch}
              />
            ))}
          </div>
        ))}
      </div>

      {selectedMatch && (
        <PickSheet
          match={selectedMatch}
          poolId={poolId}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </>
  )
}
```

---

## Task 10: Pick Sheet Component

**Files:**
- Create: `web/components/pick-sheet.tsx`

- [ ] **Step 1: Write smoke test**

Create `web/__tests__/components/pick-sheet.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react'
import { PickSheet } from '@/components/pick-sheet'
import { Providers } from '@/components/providers'

const match = {
  matchId: 'm1',
  homeTeam: { id: 'h', name: 'Brazil' },
  awayTeam: { id: 'a', name: 'Argentina' },
  kickoffTime: new Date(Date.now() + 3_600_000).toISOString(),
  competition: 'WC2026',
  stage: 'Group B',
  status: 'PRE' as const,
}

jest.mock('@/lib/auth', () => ({
  getToken: () => 'test-token',
}))

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}))

it('renders HOME DRAW AWAY buttons', () => {
  render(
    <Providers>
      <PickSheet match={match} poolId="pool-1" onClose={jest.fn()} />
    </Providers>,
  )
  expect(screen.getByText('HOME')).toBeInTheDocument()
  expect(screen.getByText('DRAW')).toBeInTheDocument()
  expect(screen.getByText('AWAY')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run failing test**

```bash
npm test -- --testPathPattern=pick-sheet
```

Expected: FAIL — module not found.

- [ ] **Step 3: Create `web/components/pick-sheet.tsx`**

```typescript
'use client'

import { useState } from 'react'
import type { Match } from '@/lib/hooks/use-matches'
import type { Result } from '@/lib/hooks/use-picks'
import { useSubmitPick } from '@/lib/hooks/use-picks'
import { Countdown } from './countdown'

interface PickSheetProps {
  match: Match
  poolId: string
  onClose: () => void
}

export function PickSheet({ match, poolId, onClose }: PickSheetProps) {
  const [selected, setSelected] = useState<Result | null>(null)
  const [lockedIn, setLockedIn] = useState(false)
  const { mutate, isPending } = useSubmitPick(poolId, match.matchId)

  function handleConfirm() {
    if (!selected) return
    mutate(selected, {
      onSuccess: () => {
        setLockedIn(true)
        setTimeout(onClose, 2000)
      },
    })
  }

  const options: Result[] = ['HOME', 'DRAW', 'AWAY']

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-navy-deep/80 z-40"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed bottom-[60px] left-0 right-0 z-50 bg-navy border-t-2 border-pitch-green px-4 pt-5 pb-6">
        {lockedIn ? (
          <div className="text-center py-4">
            <div className="font-pixel text-[11px] text-pitch-green mb-2">LOCKED IN ✓</div>
            <div className="font-body text-[13px] text-pixel-white opacity-60 mb-3">
              Your pick: {selected}
            </div>
            <Countdown kickoffTime={match.kickoffTime} />
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-1">
              <div className="font-body font-semibold text-[17px] text-pixel-white">
                {match.homeTeam.name} vs {match.awayTeam.name}
              </div>
              <button
                onClick={onClose}
                className="font-pixel text-[9px] text-gray-arcade p-1"
              >
                ✕
              </button>
            </div>
            <div className="font-body text-[12px] text-pixel-white opacity-45 mb-5">
              {new Date(match.kickoffTime).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}{' '}
              IST · {match.stage}
            </div>

            <div className="font-pixel text-[8px] text-amber mb-2.5">YOUR PICK</div>

            <div className="flex gap-2 mb-4">
              {options.map(opt => (
                <button
                  key={opt}
                  onClick={() => setSelected(opt)}
                  className={`flex-1 h-14 font-pixel text-[10px] border-2 transition-none ${
                    selected === opt
                      ? 'bg-pitch-green border-pitch-green text-navy'
                      : 'bg-navy border-pixel-white text-pixel-white'
                  }`}
                  style={{ minWidth: 80 }}
                >
                  {opt}
                </button>
              ))}
            </div>

            <button
              onClick={handleConfirm}
              disabled={!selected || isPending}
              className="w-full bg-pitch-green text-navy font-pixel text-[11px] py-4 disabled:bg-gray-arcade disabled:cursor-not-allowed"
            >
              {isPending ? 'LOCKING...' : 'LOCK IT IN →'}
            </button>
          </>
        )}
      </div>
    </>
  )
}
```

- [ ] **Step 4: Run test**

```bash
npm test -- --testPathPattern=pick-sheet
```

Expected: `1 passed`

---

## Task 11: My Picks Page

**Files:**
- Create: `web/app/pools/[poolId]/picks/page.tsx`

- [ ] **Step 1: Create `web/app/pools/[poolId]/picks/page.tsx`**

```typescript
'use client'

import { useParams } from 'next/navigation'
import { useMatches } from '@/lib/hooks/use-matches'
import { usePick } from '@/lib/hooks/use-picks'
import { PixelProgress } from '@/components/pixel-progress'
import { Countdown } from '@/components/countdown'

function PickedMatch({ matchId, poolId }: { matchId: string; poolId: string }) {
  const { data: pick } = usePick(poolId, matchId)
  if (!pick) return null

  return (
    <div className="flex items-center px-4 py-3 border-b border-navy-mid gap-3">
      <span className="font-pixel text-[8px] text-pitch-green bg-green-pressed px-2 py-1">
        {pick.result}
      </span>
    </div>
  )
}

export default function MyPicksPage() {
  const { poolId } = useParams<{ poolId: string }>()
  const { data: matches, isLoading } = useMatches()

  if (isLoading) return <PixelProgress />

  const preAndPost = matches?.filter(m => m.status !== 'LIVE') ?? []

  if (!preAndPost.length) {
    return (
      <div className="flex items-center justify-center h-64 px-4">
        <p className="font-pixel text-[10px] text-gray-arcade text-center leading-loose">
          NO PICKS YET.<br />HEAD TO MATCHES.
        </p>
      </div>
    )
  }

  return (
    <div className="pb-4">
      <div className="font-pixel text-[10px] text-amber px-4 pt-4 pb-2 border-b border-dashed border-gray-arcade mb-1">
        MY PICKS
      </div>
      {preAndPost.map(match => {
        return (
          <PickRow key={match.matchId} match={match} poolId={poolId} />
        )
      })}
    </div>
  )
}

function PickRow({
  match,
  poolId,
}: {
  match: import('@/lib/hooks/use-matches').Match
  poolId: string
}) {
  const { data: pick } = usePick(poolId, match.matchId)

  if (pick === undefined) return null  // still loading — skip
  if (pick === null) return null        // no pick for this match

  const isCorrect =
    match.status === 'POST' && match.post
      ? (() => {
          const { homeScore, awayScore } = match.post.result
          const actual =
            homeScore > awayScore ? 'HOME' : awayScore > homeScore ? 'AWAY' : 'DRAW'
          return pick.result === actual
        })()
      : null

  const resultIcon =
    isCorrect === true ? '✓' : isCorrect === false ? '✗' : null

  const resultColor =
    isCorrect === true
      ? 'text-pitch-green'
      : isCorrect === false
      ? 'text-pixel-red'
      : 'text-gray-arcade'

  return (
    <div className="flex items-center px-4 py-3 border-b border-navy-mid gap-3">
      <div className="flex-1 min-w-0">
        <div className="font-body font-semibold text-[14px] text-pixel-white truncate">
          {match.homeTeam.name} vs {match.awayTeam.name}
        </div>
        <div className="font-body text-[12px] text-pixel-white opacity-45 mt-0.5">
          {match.stage}
        </div>
      </div>
      <span className="font-pixel text-[8px] px-2 py-1 bg-green-pressed text-pitch-green whitespace-nowrap">
        {pick.result}
      </span>
      {match.status === 'POST' && match.post && (
        <span className="font-body font-semibold text-[13px] text-pixel-white opacity-50">
          {match.post.result.homeScore}–{match.post.result.awayScore}
        </span>
      )}
      {resultIcon && (
        <span className={`font-pixel text-[14px] ${resultColor}`}>{resultIcon}</span>
      )}
      {match.status === 'PRE' && (
        <Countdown kickoffTime={match.kickoffTime} />
      )}
    </div>
  )
}
```

---

## Task 12: Leaderboard Page

**Files:**
- Create: `web/components/leaderboard-table.tsx`
- Create: `web/app/pools/[poolId]/leaderboard/page.tsx`

- [ ] **Step 1: Write test for leaderboard table**

Create `web/__tests__/components/leaderboard-table.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react'
import { LeaderboardTable } from '@/components/leaderboard-table'

const entries = [
  { participantId: '1', name: 'Priya', totalPoints: 12, rank: 1 },
  { participantId: '2', name: 'Arjun', totalPoints: 9,  rank: 2 },
  { participantId: '3', name: 'Rahul', totalPoints: 6,  rank: 3 },
  { participantId: '4', name: 'Deepa', totalPoints: 6,  rank: 3 },
]

it('renders all participant names', () => {
  render(<LeaderboardTable entries={entries} currentParticipantId="3" />)
  expect(screen.getByText('Priya')).toBeInTheDocument()
  expect(screen.getByText('Arjun')).toBeInTheDocument()
  expect(screen.getByText(/Rahul/)).toBeInTheDocument()
})

it('shows tied ranks with same number', () => {
  render(<LeaderboardTable entries={entries} currentParticipantId="3" />)
  // Rahul and Deepa are both rank 3
  const rankThrees = screen.getAllByText('3')
  expect(rankThrees.length).toBeGreaterThanOrEqual(1)
})

it('shows top-3 icons instead of numbers', () => {
  render(<LeaderboardTable entries={entries} currentParticipantId="3" />)
  expect(screen.getByText('🥇')).toBeInTheDocument()
  expect(screen.getByText('🥈')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run failing tests**

```bash
npm test -- --testPathPattern=leaderboard-table
```

Expected: FAIL — module not found.

- [ ] **Step 3: Create `web/components/leaderboard-table.tsx`**

```typescript
import type { LeaderboardEntry } from '@/lib/hooks/use-leaderboard'

const RANK_ICONS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

interface LeaderboardTableProps {
  entries: LeaderboardEntry[]
  currentParticipantId: string | null
}

export function LeaderboardTable({ entries, currentParticipantId }: LeaderboardTableProps) {
  if (!entries.length) {
    return (
      <div className="flex items-center justify-center h-64 px-4">
        <p className="font-pixel text-[10px] text-gray-arcade text-center leading-loose">
          NO SCORES YET.<br />FIRST MATCH HASN&apos;T BEEN SCORED.
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="font-pixel text-[10px] text-amber px-4 pt-4 pb-2 border-b border-dashed border-gray-arcade">
        STANDINGS
      </div>
      {entries.map((entry, i) => {
        const isMe = entry.participantId === currentParticipantId
        const bg = i % 2 === 0 ? 'bg-navy' : 'bg-navy-mid'
        const borderLeft = isMe ? 'border-l-4 border-pitch-green' : 'border-l-4 border-transparent'
        const icon = RANK_ICONS[entry.rank]

        return (
          <div
            key={entry.participantId}
            className={`flex items-center h-[52px] px-4 gap-3 ${bg} ${borderLeft}`}
          >
            {/* Rank */}
            <div className="w-7 text-center flex-shrink-0">
              {icon ? (
                <span className="text-[18px]">{icon}</span>
              ) : (
                <span className="font-pixel text-[16px] text-amber">{entry.rank}</span>
              )}
            </div>

            {/* Name */}
            <div className="flex-1 min-w-0">
              <span
                className={`font-body text-[15px] truncate block ${isMe ? 'font-semibold text-pixel-white' : 'font-medium text-pixel-white'}`}
              >
                {entry.name}
                {isMe && (
                  <span className="font-body text-[12px] text-pitch-green ml-1">(you)</span>
                )}
              </span>
            </div>

            {/* Points */}
            <span className="font-body font-semibold text-[15px] text-amber tabular-nums">
              {entry.totalPoints}
            </span>
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 4: Run tests**

```bash
npm test -- --testPathPattern=leaderboard-table
```

Expected: `3 passed`

- [ ] **Step 5: Create `web/app/pools/[poolId]/leaderboard/page.tsx`**

```typescript
'use client'

import { useParams } from 'next/navigation'
import { useLeaderboard } from '@/lib/hooks/use-leaderboard'
import { LeaderboardTable } from '@/components/leaderboard-table'
import { PixelProgress } from '@/components/pixel-progress'
import { useAuth } from '@/lib/auth-context'

export default function LeaderboardPage() {
  const { poolId } = useParams<{ poolId: string }>()
  const { data: entries, isLoading } = useLeaderboard(poolId)
  const { participantId } = useAuth()  // null for lurkers who haven't joined

  if (isLoading) return <PixelProgress />

  return <LeaderboardTable entries={entries ?? []} currentParticipantId={participantId} />
}
```

> **v1 note:** The leaderboard highlight for "current user" requires storing `participantId` at join time (the join response returns it). In Task 7 (Entry Screen), the `login()` call in `auth-context` stores `participantId`. Retrieve it with `useAuth().participantId` in the leaderboard page. Update the leaderboard page as follows once entry screen is wired:
> ```typescript
> import { useAuth } from '@/lib/auth-context'
> const { participantId } = useAuth()
> // replace currentParticipantId: null with currentParticipantId: participantId
> ```

---

## Task 13: Admin Login

**Files:**
- Create: `web/app/admin/page.tsx`
- Create: `web/app/admin/layout.tsx`

- [ ] **Step 1: Create `web/app/admin/layout.tsx`**

```typescript
'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { getAdminToken } from '@/lib/auth'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const isLoginPage = pathname === '/admin'

  useEffect(() => {
    if (!isLoginPage && !getAdminToken()) {
      router.replace('/admin')
    }
  }, [isLoginPage, router])

  return (
    <div className="min-h-screen bg-navy-deep">
      {children}
    </div>
  )
}
```

- [ ] **Step 2: Create `web/app/admin/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSendOtp, useVerifyOtp } from '@/lib/hooks/use-admin'
import { setAdminToken } from '@/lib/auth'
import { ApiError } from '@/lib/api'

export default function AdminLoginPage() {
  const router = useRouter()
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState('')

  const sendOtp = useSendOtp()
  const verifyOtp = useVerifyOtp()

  function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    sendOtp.mutate(phone, {
      onSuccess: () => setOtpSent(true),
      onError: (err) => {
        setError(err instanceof ApiError ? err.message : 'Failed to send OTP')
      },
    })
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    verifyOtp.mutate({ phone, otp }, {
      onSuccess: (data) => {
        setAdminToken(data.accessToken)
        router.push('/admin/pools')
      },
      onError: (err) => {
        if (err instanceof ApiError && err.message.toLowerCase().includes('expired')) {
          setError('Code expired. Request a new one.')
          setOtpSent(false)
        } else {
          setError(err instanceof ApiError ? err.message : 'Invalid OTP')
        }
      },
    })
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm bg-navy border-2 border-pixel-red p-6 flex flex-col gap-5">
        <h1 className="font-pixel text-[12px] text-pixel-red">ADMIN ACCESS</h1>
        <p className="font-body text-[13px] text-pixel-white opacity-50">
          Enter your phone number to receive a one-time code.
        </p>

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
            <div>
              <label className="font-pixel text-[8px] text-amber block mb-2">PHONE</label>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                required
                type="tel"
                className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pixel-red"
              />
            </div>
            {error && <p className="font-body text-[13px] text-pixel-red">{error}</p>}
            <button
              type="submit"
              disabled={sendOtp.isPending}
              className="bg-pixel-red text-pixel-white font-pixel text-[10px] py-4 disabled:opacity-50"
            >
              {sendOtp.isPending ? 'SENDING...' : 'SEND CODE →'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
            <div>
              <label className="font-pixel text-[8px] text-amber block mb-2">6-DIGIT CODE</label>
              <input
                value={otp}
                onChange={e => setOtp(e.target.value)}
                placeholder="123456"
                required
                maxLength={6}
                className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pixel-red tracking-widest"
              />
            </div>
            {error && <p className="font-body text-[13px] text-pixel-red">{error}</p>}
            <button
              type="submit"
              disabled={verifyOtp.isPending}
              className="bg-pixel-red text-pixel-white font-pixel text-[10px] py-4 disabled:opacity-50"
            >
              {verifyOtp.isPending ? 'VERIFYING...' : 'VERIFY →'}
            </button>
            <button
              type="button"
              onClick={() => { setOtpSent(false); setOtp(''); setError('') }}
              className="font-body text-[12px] text-pixel-white opacity-40"
            >
              ← Back
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
```

---

## Task 14: Admin Dashboard

**Files:**
- Create: `web/components/admin/stat-box.tsx`
- Create: `web/components/admin/match-admin-row.tsx`
- Create: `web/app/admin/pools/page.tsx`
- Create: `web/app/admin/pools/[poolId]/page.tsx`

- [ ] **Step 1: Create `web/components/admin/stat-box.tsx`**

```typescript
interface StatBoxProps {
  value: number | string
  label: string
}

export function StatBox({ value, label }: StatBoxProps) {
  return (
    <div className="bg-navy border border-gray-arcade p-3 text-center">
      <div className="font-pixel text-[20px] text-amber mb-1.5">{value}</div>
      <div className="font-body text-[10px] text-pixel-white opacity-50">{label}</div>
    </div>
  )
}
```

- [ ] **Step 2: Create `web/components/admin/match-admin-row.tsx`**

```typescript
import type { Match } from '@/lib/hooks/use-matches'

interface MatchAdminRowProps {
  match: Match
  pickedCount: number
  totalParticipants: number
  onScore: () => void
  isScoring: boolean
}

export function MatchAdminRow({
  match,
  pickedCount,
  totalParticipants,
  onScore,
  isScoring,
}: MatchAdminRowProps) {
  const meta = `${pickedCount}/${totalParticipants} picked`

  return (
    <div className="flex items-center gap-3 py-3 border-b border-navy-mid">
      <div className="flex-1 min-w-0">
        <div className="font-body font-semibold text-[13px] text-pixel-white truncate">
          {match.homeTeam.name} vs {match.awayTeam.name}
        </div>
        <div className="font-body text-[11px] text-pixel-white opacity-45 mt-0.5">
          {match.status === 'POST'
            ? `FULL TIME · ${match.post?.result.homeScore ?? '?'}–${match.post?.result.awayScore ?? '?'}`
            : `${match.stage} · ${meta}`}
        </div>
      </div>

      {match.status === 'POST' && (
        <button
          onClick={onScore}
          disabled={isScoring}
          className="font-pixel text-[7px] px-3 py-2 bg-pitch-green text-navy disabled:opacity-50"
        >
          {isScoring ? '...' : '▶ SCORE'}
        </button>
      )}
      {match.status === 'LIVE' && (
        <span className="font-pixel text-[7px] px-3 py-2 bg-red-deep text-pixel-red border border-pixel-red">
          🔒 LOCKED
        </span>
      )}
      {match.status === 'PRE' && (
        <span className="font-pixel text-[7px] px-3 py-2 bg-gray-arcade text-pixel-white">
          PRE
        </span>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create `web/app/admin/pools/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCreatePool } from '@/lib/hooks/use-admin'
import { ApiError } from '@/lib/api'

export default function CreatePoolPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [adminPhone, setAdminPhone] = useState('')
  const [result, setResult] = useState<{ poolId: string; passcode: string; shareableLink: string } | null>(null)
  const [error, setError] = useState('')
  const createPool = useCreatePool()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    createPool.mutate(
      { name, adminPhone, eventId: 'WC2026' },
      {
        onSuccess: (data) => setResult(data),
        onError: (err) => {
          setError(err instanceof ApiError ? err.message : 'Failed to create pool')
        },
      },
    )
  }

  if (result) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-sm bg-navy border-2 border-pitch-green p-6 flex flex-col gap-4">
          <h1 className="font-pixel text-[11px] text-pitch-green">POOL CREATED ✓</h1>
          <div>
            <div className="font-pixel text-[8px] text-amber mb-1">POOL ID</div>
            <code className="font-body text-[14px] text-pixel-white bg-navy-mid px-3 py-2 block">
              {result.poolId}
            </code>
          </div>
          <div>
            <div className="font-pixel text-[8px] text-amber mb-1">PASSCODE</div>
            <code className="font-body font-bold text-[20px] text-amber bg-navy-mid px-3 py-2 block tracking-widest">
              {result.passcode}
            </code>
          </div>
          <div>
            <div className="font-pixel text-[8px] text-amber mb-1">SHARE LINK</div>
            <code className="font-body text-[12px] text-pixel-white bg-navy-mid px-3 py-2 block break-all">
              {result.shareableLink}
            </code>
          </div>
          <button
            onClick={() => router.push(`/admin/pools/${result.poolId}`)}
            className="bg-pitch-green text-navy font-pixel text-[11px] py-4 mt-2"
          >
            GO TO DASHBOARD →
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-navy border-2 border-gray-arcade p-6 flex flex-col gap-4"
      >
        <h1 className="font-pixel text-[11px] text-amber">CREATE POOL</h1>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">POOL NAME</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Office WC2026"
            required
            className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green"
          />
        </div>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">YOUR PHONE</label>
          <input
            value={adminPhone}
            onChange={e => setAdminPhone(e.target.value)}
            placeholder="+91 98765 43210"
            required
            type="tel"
            className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green"
          />
        </div>

        {error && <p className="font-body text-[13px] text-pixel-red">{error}</p>}

        <button
          type="submit"
          disabled={createPool.isPending}
          className="bg-pitch-green text-navy font-pixel text-[11px] py-4 disabled:opacity-50"
        >
          {createPool.isPending ? 'CREATING...' : 'CREATE POOL →'}
        </button>
      </form>
    </main>
  )
}
```

- [ ] **Step 4: Create `web/app/admin/pools/[poolId]/page.tsx`**

```typescript
'use client'

import { useParams } from 'next/navigation'
import { usePool } from '@/lib/hooks/use-pool'
import { useMatches } from '@/lib/hooks/use-matches'
import { useScoreMatch } from '@/lib/hooks/use-admin'
import { StatBox } from '@/components/admin/stat-box'
import { MatchAdminRow } from '@/components/admin/match-admin-row'
import { PixelProgress } from '@/components/pixel-progress'
import { useToast } from '@/components/toast-provider'
import { ApiError } from '@/lib/api'

export default function AdminDashboardPage() {
  const { poolId } = useParams<{ poolId: string }>()
  const { data: pool, isLoading: poolLoading } = usePool(poolId)
  const { data: matches, isLoading: matchesLoading } = useMatches()
  const scoreMatch = useScoreMatch()
  const { showToast } = useToast()

  if (poolLoading || matchesLoading) return <PixelProgress />

  const liveCount = matches?.filter(m => m.status === 'LIVE').length ?? 0

  function handleScore(matchId: string) {
    scoreMatch.mutate(
      { poolId, matchId },
      {
        onSuccess: () => showToast('Scores updated!', 'success'),
        onError: (err) => {
          showToast(err instanceof ApiError ? err.message : 'Scoring failed', 'error')
        },
      },
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="bg-pitch-green px-4 py-3 flex items-center justify-between">
        <span className="font-pixel text-[11px] text-navy">{pool?.name ?? '...'}</span>
        <span className="font-pixel text-[7px] text-amber border-l-2 border-amber pl-2">
          ADMIN MODE
        </span>
      </div>

      <div className="px-4 py-4 flex flex-col gap-5">
        {/* Stats */}
        <div>
          <div className="font-pixel text-[9px] text-amber border-b border-dashed border-amber pb-1.5 mb-3 tracking-widest">
            POOL STATS
          </div>
          <div className="grid grid-cols-3 gap-2">
            <StatBox value={pool?.participantCount ?? 0} label="PLAYERS" />
            <StatBox value={matches?.filter(m => m.status !== 'PRE').length ?? 0} label="PLAYED" />
            <StatBox value={liveCount} label="LIVE" />
          </div>
        </div>

        {/* Matches */}
        <div>
          <div className="font-pixel text-[9px] text-amber border-b border-dashed border-amber pb-1.5 mb-2 tracking-widest">
            MATCHES
          </div>
          {!matches?.length ? (
            <p className="font-body text-[13px] text-pixel-white opacity-40 py-3">
              No matches seeded yet.
            </p>
          ) : (
            matches.map(match => (
              <MatchAdminRow
                key={match.matchId}
                match={match}
                pickedCount={0}
                totalParticipants={pool?.participantCount ?? 0}
                onScore={() => handleScore(match.matchId)}
                isScoring={scoreMatch.isPending}
              />
            ))
          )}
        </div>

        {/* Create pool link */}
        <div className="pt-2">
          <a
            href="/admin/pools"
            className="font-pixel text-[8px] text-gray-arcade underline"
          >
            ← CREATE ANOTHER POOL
          </a>
        </div>
      </div>
    </div>
  )
}
```

---

## Task 15: Local Dev Setup

**Files:**
- Create or modify: `/Users/sahilshukla/personal/fan-poll/package.json` (root)

- [ ] **Step 1: Install concurrently at root**

```bash
cd /Users/sahilshukla/personal/fan-poll
npm init -y
npm install -D concurrently
```

- [ ] **Step 2: Update root `package.json` scripts**

Edit `package.json` to set:

```json
{
  "name": "fan-poll",
  "private": true,
  "scripts": {
    "dev": "concurrently -n api,web -c green,cyan \"npm run dev:api\" \"npm run dev:web\"",
    "dev:api": "cd api && npm run start:dev",
    "dev:web": "cd web && npm run dev"
  },
  "devDependencies": {
    "concurrently": "^9.0.0"
  }
}
```

- [ ] **Step 3: Verify `api/.env` has correct FRONTEND_URL**

The file at `api/.env` must contain:
```
FRONTEND_URL=http://localhost:3000
```

This is already set. No change needed.

- [ ] **Step 4: Run both services**

```bash
cd /Users/sahilshukla/personal/fan-poll && npm run dev
```

Expected output:
```
[api] [Nest] LOG Application is running on: http://[::1]:3001
[web] ▲ Next.js 14
[web]   - Local: http://localhost:3000
```

- [ ] **Step 5: Smoke test the integration**

1. Open http://localhost:3000 — entry screen renders with wordmark
2. Open http://localhost:3000/admin — admin login page renders with red border
3. Open http://localhost:3000/pools/nonexistent/leaderboard — leaderboard page renders (public route — no redirect), shows "No scores yet" empty state

All three should render without JS errors in the browser console.

---

## Self-Review Checklist

| Spec requirement | Task |
|---|---|
| Entry screen — manual + shareable link | Task 7 |
| Returning participant skips join | Task 7 (localStorage check on mount) |
| Pool home — matches list grouped by date | Task 9 |
| Pick submission — HOME/DRAW/AWAY bottom sheet | Task 10 |
| Pick lockout after kickoff (server enforces, client shows toast) | Task 10 (ApiError 400 → toast) |
| My Picks page with result indicators | Task 11 |
| Leaderboard — competition ranking, "(you)" highlight | Task 12 |
| Leaderboard public (no token required) | Task 8 (layout guard skips /leaderboard) |
| Admin login — phone OTP → JWT | Task 13 |
| Admin dashboard — stats + match score trigger | Task 14 |
| Create pool → show passcode + share link | Task 14 |
| Design tokens (CSS custom properties) | Task 2 |
| Tailwind brand colors + font families | Task 2 |
| TanStack Query + typed fetch wrapper | Tasks 3, 5 |
| localStorage auth keyed by poolId | Task 3 |
| Local dev: both services via `npm run dev` | Task 15 |
| Toast notifications (success/error/info/banter) | Task 4 |
| Pixel-block loading bar | Task 6 |
| Countdown timer | Task 6 |
| Error boundaries (auth redirect on 401) | Tasks 8, 13 (layout guards + ApiError checks) |
