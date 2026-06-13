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
    mutationFn: ({ result, exactScore }: { result: Result; exactScore: { home: number; away: number } | null }) =>
      apiFetch(`/pools/${poolId}/matches/${matchId}/picks`, {
        method: 'POST',
        body: JSON.stringify({ result, exactScore }),
        token: token!,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pick', poolId, matchId] })
    },
  })
}
