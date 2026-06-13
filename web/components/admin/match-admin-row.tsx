'use client'

import { useState } from 'react'
import type { Match } from '@/lib/hooks/use-matches'
import { useUpsertMatch } from '@/lib/hooks/use-admin'
import { useToast } from '@/components/toast-provider'

interface MatchAdminRowProps {
  match: Match
  poolId: string
  onScore: (matchId: string) => void
}

export function MatchAdminRow({ match, onScore }: MatchAdminRowProps) {
  const upsertMatch = useUpsertMatch()
  const { showToast } = useToast()
  const [showScoreForm, setShowScoreForm] = useState(false)
  const [confirmLive, setConfirmLive] = useState(false)
  const [homeScore, setHomeScore] = useState('')
  const [awayScore, setAwayScore] = useState('')

  function changeStatus(newStatus: 'PRE' | 'LIVE' | 'POST') {
    upsertMatch.mutate({
      matchId: match.matchId,
      dto: {
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        kickoffTime: match.kickoffTime as string,
        competition: match.competition,
        stage: match.stage,
        status: newStatus,
      },
    }, {
      onSuccess: () => showToast(`Status → ${newStatus}`, 'success'),
      onError: () => showToast('Failed to update status', 'error'),
    })
  }

  function handleScore(e: React.FormEvent) {
    e.preventDefault()
    const hs = parseInt(homeScore)
    const as_ = parseInt(awayScore)
    upsertMatch.mutate({
      matchId: match.matchId,
      dto: {
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        kickoffTime: match.kickoffTime as string,
        competition: match.competition,
        stage: match.stage,
        status: 'POST',
        post: { result: { homeScore: hs, awayScore: as_ } },
      },
    }, {
      onSuccess: () => {
        setShowScoreForm(false)
        setHomeScore('')
        setAwayScore('')
        // Auto-trigger scoring immediately after result is saved
        onScore(match.matchId)
      },
      onError: () => showToast('Failed to score match', 'error'),
    })
  }

  const kickoff = match.kickoffTime
    ? new Date(match.kickoffTime as string).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—'

  return (
    <div className="border-b border-navy-mid">
      <div className="flex items-center gap-3 py-3">
        <div className="flex-1 min-w-0">
          <div className="font-body font-semibold text-[13px] text-pixel-white truncate">
            {match.homeTeam.name} vs {match.awayTeam.name}
          </div>
          <div className="text-[11px] text-pixel-white/45 mt-0.5">
            {kickoff} · {match.stage}
          </div>
        </div>

        {/* Status badge + action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {match.status === 'PRE' && (
            <>
              <span className="font-pixel text-[7px] text-gray-arcade border border-gray-arcade px-2 py-1">PRE</span>
              {confirmLive ? (
                <>
                  <button
                    onClick={() => { setConfirmLive(false); changeStatus('LIVE') }}
                    disabled={upsertMatch.isPending}
                    className="font-pixel text-[7px] bg-pitch-green text-navy px-2 py-1 disabled:opacity-50"
                  >
                    CONFIRM
                  </button>
                  <button
                    onClick={() => setConfirmLive(false)}
                    className="font-pixel text-[7px] text-gray-arcade border border-gray-arcade px-2 py-1"
                  >
                    NO
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setConfirmLive(true)}
                  disabled={upsertMatch.isPending}
                  className="font-pixel text-[7px] bg-pitch-green text-navy px-2 py-1 disabled:opacity-50"
                >
                  GO LIVE
                </button>
              )}
            </>
          )}
          {match.status === 'LIVE' && (
            <>
              <span className="font-pixel text-[7px] text-pitch-green border border-pitch-green px-2 py-1">LIVE</span>
              <button
                onClick={() => setShowScoreForm(v => !v)}
                className="font-pixel text-[7px] bg-amber text-navy px-2 py-1"
              >
                {showScoreForm ? 'CANCEL' : 'END'}
              </button>
            </>
          )}
          {match.status === 'POST' && (
            <span className="font-pixel text-[7px] text-amber border border-amber px-2 py-1">
              {match.post ? `${match.post.result.homeScore}-${match.post.result.awayScore}` : 'POST'}
            </span>
          )}
        </div>
      </div>

      {/* Score entry form — shown when admin clicks END on a LIVE match */}
      {showScoreForm && (
        <form onSubmit={handleScore} className="pb-3 flex items-end gap-2">
          <div className="flex-1">
            <label className="font-pixel text-[6px] text-amber block mb-1">{match.homeTeam.name}</label>
            <input
              type="number" min="0" value={homeScore}
              onChange={e => setHomeScore(e.target.value)}
              required placeholder="0"
              className="w-full bg-navy-mid border border-gray-arcade text-pixel-white font-body text-[18px] text-center px-2 py-2 focus:border-amber focus:outline-none"
            />
          </div>
          <div className="font-pixel text-[10px] text-gray-arcade pb-3">vs</div>
          <div className="flex-1">
            <label className="font-pixel text-[6px] text-amber block mb-1">{match.awayTeam.name}</label>
            <input
              type="number" min="0" value={awayScore}
              onChange={e => setAwayScore(e.target.value)}
              required placeholder="0"
              className="w-full bg-navy-mid border border-gray-arcade text-pixel-white font-body text-[18px] text-center px-2 py-2 focus:border-amber focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={upsertMatch.isPending}
            className="font-pixel text-[7px] bg-pixel-red text-pixel-white px-3 py-2 mb-0.5 disabled:opacity-50"
          >
            {upsertMatch.isPending ? 'SAVING...' : 'SUBMIT'}
          </button>
        </form>
      )}
    </div>
  )
}
