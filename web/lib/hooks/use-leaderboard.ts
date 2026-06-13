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
