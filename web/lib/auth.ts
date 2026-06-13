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
