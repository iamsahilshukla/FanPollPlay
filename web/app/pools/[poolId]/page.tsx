'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useMatches, type Match } from '@/lib/hooks/use-matches'
import { usePick } from '@/lib/hooks/use-picks'
import { MatchRow, formatDate } from '@/components/match-row'
import { PickSheet } from '@/components/pick-sheet'
import { PixelProgress } from '@/components/pixel-progress'

function MatchRowWithPick({
  match,
  poolId,
  onSelect,
}: {
  match: Match
  poolId: string
  onSelect: (match: Match) => void
}) {
  const { data: pick } = usePick(poolId, match.matchId)
  return <MatchRow match={match} pick={pick} onClick={() => onSelect(match)} />
}

export default function PoolHomePage() {
  const { poolId } = useParams<{ poolId: string }>()
  const { data: matches, isLoading } = useMatches()
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null)
  const { data: selectedPick } = usePick(poolId, selectedMatch?.matchId ?? '')

  if (isLoading) return <PixelProgress />

  if (!matches?.length) {
    return (
      <div className="flex items-center justify-center h-64 px-4">
        <p className="font-pixel text-[10px] text-gray-arcade text-center leading-loose">
          NO MATCHES YET.<br />ADMIN HASN&apos;T SEEDED ANY.
        </p>
      </div>
    )
  }

  const groups = new Map<string, Match[]>()
  for (const m of matches) {
    const key = formatDate(m.kickoffTime)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(m)
  }

  return (
    <>
      <div className="pb-2">
        {Array.from(groups.entries()).map(([date, group]) => (
          <div key={date}>
            <div className="font-pixel text-[8px] text-gray-arcade px-4 pt-3 pb-2 tracking-widest">
              {date}
            </div>
            {group.map(match => (
              <MatchRowWithPick
                key={match.matchId}
                match={match}
                poolId={poolId}
                onSelect={setSelectedMatch}
              />
            ))}
          </div>
        ))}
      </div>

      {selectedMatch && (
        <PickSheet
          match={selectedMatch}
          poolId={poolId}
          currentPick={selectedPick ? { result: selectedPick.result, exactScore: selectedPick.exactScore } : null}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </>
  )
}
