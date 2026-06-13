import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { getAdminToken } from '@/lib/auth'

export interface FDFixture {
  id: number
  utcDate: string
  status: string
  stage: string
  group: string | null
  homeTeam: { id: number; name: string }
  awayTeam: { id: number; name: string }
  competition: { name: string; code: string }
}

export const COMPETITIONS = [
  { code: 'WC', label: 'FIFA World Cup' },
  { code: 'EC', label: 'Euro Championship' },
  { code: 'CL', label: 'Champions League' },
  { code: 'PL', label: 'Premier League' },
  { code: 'PD', label: 'La Liga' },
  { code: 'SA', label: 'Serie A' },
  { code: 'BL1', label: 'Bundesliga' },
  { code: 'FL1', label: 'Ligue 1' },
]

export function useCompetitionFixtures(code: string | null) {
  const adminToken = getAdminToken()
  return useQuery<FDFixture[]>({
    queryKey: ['fd-fixtures', code],
    queryFn: () =>
      apiFetch<FDFixture[]>(`/football-data/competitions/${code}/matches`, {
        adminToken: adminToken!,
      }),
    enabled: !!adminToken && !!code,
    staleTime: 5 * 60 * 1000,
  })
}
