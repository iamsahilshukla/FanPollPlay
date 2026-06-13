import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { getAdminToken } from '@/lib/auth'
import type { Pool } from '@/lib/hooks/use-pool'

export function useAdminPools() {
  const adminToken = getAdminToken()
  return useQuery<Pool[]>({
    queryKey: ['admin-pools'],
    queryFn: () => apiFetch<Pool[]>('/pools', { adminToken: adminToken! }),
    enabled: !!adminToken,
  })
}

export interface SubmissionStatusEntry {
  participantId: string
  name: string
  hasSubmitted: boolean
  pick: { result: string } | null
}

export function useSubmissionStatus(poolId: string, matchId: string | null) {
  const adminToken = getAdminToken()
  return useQuery<SubmissionStatusEntry[]>({
    queryKey: ['submission-status', poolId, matchId],
    queryFn: () =>
      apiFetch(`/pools/${poolId}/participants/submission-status/${matchId}`, { adminToken: adminToken! }),
    enabled: !!adminToken && !!matchId,
  })
}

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
    mutationFn: (dto: { name: string; eventId: string }) =>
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
