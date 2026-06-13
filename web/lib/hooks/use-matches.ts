import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'

export interface MatchScorer {
  name: string
  team: 'home' | 'away'
  minute: number
}

export interface MatchContext {
  h2h?: {
    homeWins: number
    awayWins: number
    draws: number
    recentMatches: { date: string; homeTeam: string; awayTeam: string; homeScore: number; awayScore: number }[]
  }
  homeForm?: ('W' | 'D' | 'L')[]
  awayForm?: ('W' | 'D' | 'L')[]
  scorers?: MatchScorer[]
}

export interface Match {
  matchId: string
  homeTeam: { id: string; name: string }
  awayTeam: { id: string; name: string }
  kickoffTime: string
  competition: string
  stage: string
  status: 'PRE' | 'LIVE' | 'POST'
  post?: { result: { homeScore: number; awayScore: number } }
  externalId?: number
  context?: MatchContext
}

export function useMatches() {
  return useQuery<Match[]>({
    queryKey: ['matches'],
    queryFn: () => apiFetch<Match[]>('/matches'),
  })
}
