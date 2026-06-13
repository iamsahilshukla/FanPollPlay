'use client'

import { useState } from 'react'
import { useMatches, type Match } from '@/lib/hooks/use-matches'
import { usePick, type Pick, type Result } from '@/lib/hooks/use-picks'
import { PickSheet } from '@/components/pick-sheet'
import { Countdown } from '@/components/countdown'
import { PixelProgress } from '@/components/pixel-progress'

interface PickRowProps {
  match: Match
  poolId: string
  onPickNow: (match: Match) => void
}

function PickRow({ match, poolId, onPickNow }: PickRowProps) {
  const { data: pick, isLoading } = usePick(poolId, match.matchId)

  if (isLoading) return null

  const resultIcon = (pick: Pick, match: Match) => {
    if (match.status !== 'POST' || !match.post) return null
    const { homeScore, awayScore } = match.post.result
    const actual: Result =
      homeScore > awayScore ? 'HOME' : awayScore > homeScore ? 'AWAY' : 'DRAW'
    if (pick.result === actual) return <span className="font-pixel text-[10px] text-pitch-green">✓</span>
    return <span className="font-pixel text-[10px] text-pixel-red">✗</span>
  }

  if (!pick && match.status === 'PRE') {
    return (
      <button
        onClick={() => onPickNow(match)}
        className="w-full flex items-center px-4 py-3 border-b border-dashed border-amber/40 gap-3 text-left active:bg-navy-mid"
      >
        <div className="flex-1">
          <div className="font-body font-semibold text-[14px] text-pixel-white/70">
            {match.homeTeam.name} vs {match.awayTeam.name}
          </div>
          <div className="text-[11px] text-amber/70 mt-0.5">
            <Countdown kickoffTime={match.kickoffTime} />
          </div>
        </div>
        <span className="font-pixel text-[7px] text-amber border border-dashed border-amber px-2 py-1 whitespace-nowrap">
          PICK NOW →
        </span>
      </button>
    )
  }

  // Missed pick on a match that's now LIVE or POST
  if (!pick) {
    return (
      <div className="flex items-center px-4 py-3 border-b border-navy-mid border-l-4 border-l-pixel-red/40 gap-3 opacity-60">
        <div className="flex-1">
          <div className="font-body font-semibold text-[14px] text-pixel-white/70">
            {match.homeTeam.name} vs {match.awayTeam.name}
          </div>
          <div className="text-[11px] text-pixel-white/40 mt-0.5">
            {new Date(match.kickoffTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          </div>
        </div>
        <span className="font-pixel text-[7px] text-pixel-red border border-pixel-red/50 px-2 py-1 whitespace-nowrap">
          NO PICK
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center px-4 py-3 border-b border-navy-mid gap-3">
      <div className="flex-1">
        <div className="font-body font-semibold text-[14px] text-pixel-white">
          {match.homeTeam.name} vs {match.awayTeam.name}
        </div>
        <div className="text-[11px] text-pixel-white/45 mt-0.5">
          {match.status === 'PRE' ? (
            <Countdown kickoffTime={match.kickoffTime} />
          ) : (
            new Date(match.kickoffTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <span className="font-pixel text-[9px] text-pitch-green bg-green-pressed px-2 py-1">
          {pick.result}
        </span>
        {pick.exactScore && (
          <span className="font-pixel text-[7px] text-amber border border-amber/50 px-1.5 py-1">
            {pick.exactScore.home}-{pick.exactScore.away}
          </span>
        )}
      </div>
      {resultIcon(pick, match)}
    </div>
  )
}

export default function PicksPage({ params }: { params: { poolId: string } }) {
  const { poolId } = params
  const { data: matches, isLoading } = useMatches()
  const [pickingMatch, setPickingMatch] = useState<Match | null>(null)
  const { data: currentPick } = usePick(poolId, pickingMatch?.matchId ?? '')

  if (isLoading) return <PixelProgress />

  const sorted = [...(matches ?? [])].sort(
    (a, b) => new Date(a.kickoffTime).getTime() - new Date(b.kickoffTime).getTime()
  )

  return (
    <>
      <div className="flex flex-col min-h-full">
        <div className="font-pixel text-[10px] text-amber px-4 py-3 border-b border-dashed border-gray-arcade">
          MY PICKS
        </div>
        {sorted.length === 0 ? (
          <div className="flex-1 flex items-center justify-center px-6 text-center">
            <p className="font-pixel text-[10px] text-gray-arcade leading-6">
              No picks yet.<br />Head to Matches to get started.
            </p>
          </div>
        ) : (
          <div>
            {sorted.map(match => (
              <PickRow key={match.matchId} match={match} poolId={poolId} onPickNow={setPickingMatch} />
            ))}
          </div>
        )}
      </div>

      {pickingMatch && (
        <PickSheet
          match={pickingMatch}
          poolId={poolId}
          currentPick={currentPick ? { result: currentPick.result, exactScore: currentPick.exactScore } : null}
          onClose={() => setPickingMatch(null)}
        />
      )}
    </>
  )
}
