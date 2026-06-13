import { apiFetch, ApiError } from '@/lib/api'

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
