import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'

export interface Pool {
  poolId: string
  name: string
  adminPhone: string
  eventId: string
  passcode: string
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
