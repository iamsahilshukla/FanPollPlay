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
