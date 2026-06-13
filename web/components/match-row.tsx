'use client'

import { useState } from 'react'
import type { Match } from '@/lib/hooks/use-matches'
import type { Pick } from '@/lib/hooks/use-picks'
import { MatchContextPanel } from '@/components/match-context-panel'
import { useToast } from '@/components/toast-provider'

interface MatchRowProps {
  match: Match
  pick: Pick | null | undefined
  onClick: () => void
}

const STATUS_PILL: Record<string, string> = {
  PRE:  'bg-navy-mid text-gray-arcade border border-gray-arcade',
  LIVE: 'bg-pitch-green text-navy',
  POST: 'bg-navy-mid text-amber border border-amber',
}

export function formatKickoff(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST'
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).toUpperCase()
}

export function MatchRow({ match, pick, onClick }: MatchRowProps) {
  const [expanded, setExpanded] = useState(false)
  const { showToast } = useToast()
  const isInteractive = match.status === 'PRE'
  const hasContext = !!match.context && (
    !!match.context.h2h ||
    !!match.context.homeForm?.length ||
    !!match.context.awayForm?.length ||
    !!match.context.scorers?.length
  )
  const borderClass = pick ? 'border-l-4 border-pitch-green' : 'border-l-4 border-transparent'

  return (
    <div className={`border-b border-navy-mid ${borderClass}`}>
      <div className="flex items-center px-4 py-4 gap-3">
        {/* Main row — tap to pick (PRE only) */}
        <div
          onClick={isInteractive ? onClick : () => {
            if (match.status === 'LIVE') showToast('Picks locked — match is in progress.', 'info')
          }}
          className={`flex-1 min-w-0 text-left ${isInteractive ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
        >
          <div className="font-body font-semibold text-[15px] text-pixel-white truncate">
            {match.homeTeam.name} vs {match.awayTeam.name}
          </div>
          <div className="font-body text-[12px] text-pixel-white opacity-45 mt-0.5">
            {formatKickoff(match.kickoffTime)} · {match.stage}
          </div>
        </div>

        {pick ? (
          <span className="font-pixel text-[7px] px-2 py-1 bg-green-pressed text-pitch-green whitespace-nowrap">
            {pick.result} {pick.exactScore ? `${pick.exactScore.home}-${pick.exactScore.away}` : '✓'}
          </span>
        ) : (
          <span className="font-pixel text-[7px] px-2 py-1 text-gray-arcade border border-dashed border-gray-arcade whitespace-nowrap">
            PICK
          </span>
        )}

        <span className={`font-pixel text-[7px] px-2 py-1 whitespace-nowrap ${STATUS_PILL[match.status] ?? ''}`}>
          {match.status === 'POST' && match.post
            ? `${match.post.result.homeScore}-${match.post.result.awayScore}`
            : match.status}
        </span>

        {hasContext && (
          <button
            onClick={() => setExpanded(v => !v)}
            className="font-pixel text-[8px] text-gray-arcade pl-1 flex-shrink-0"
            aria-label="Toggle match context"
          >
            {expanded ? '▲' : '▼'}
          </button>
        )}
      </div>

      {expanded && hasContext && (
        <MatchContextPanel match={match} context={match.context!} />
      )}
    </div>
  )
}
