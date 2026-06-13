'use client'

import { useState } from 'react'
import type { Match } from '@/lib/hooks/use-matches'
import { useSubmitPick, type Result } from '@/lib/hooks/use-picks'
import { useToast } from '@/components/toast-provider'
import { Countdown } from '@/components/countdown'

interface PickSheetProps {
  match: Match
  poolId: string
  currentPick: { result: Result; exactScore: { home: number; away: number } | null } | null
  onClose: () => void
}

export function PickSheet({ match, poolId, currentPick, onClose }: PickSheetProps) {
  const [selected, setSelected] = useState<Result | null>(currentPick?.result ?? null)
  const [homeGoals, setHomeGoals] = useState(currentPick?.exactScore?.home?.toString() ?? '')
  const [awayGoals, setAwayGoals] = useState(currentPick?.exactScore?.away?.toString() ?? '')
  const [lockedIn, setLockedIn] = useState(false)
  const { showToast } = useToast()
  const submitPick = useSubmitPick(poolId, match.matchId)

  const exactScore =
    homeGoals !== '' && awayGoals !== ''
      ? { home: parseInt(homeGoals), away: parseInt(awayGoals) }
      : null
  const partialScore = (homeGoals !== '') !== (awayGoals !== '')

  function handleLock() {
    if (!selected || partialScore) return
    submitPick.mutate({ result: selected, exactScore }, {
      onSuccess: () => {
        setLockedIn(true)
      },
      onError: (err: unknown) => {
        const message = err instanceof Error ? err.message : 'Could not submit pick'
        if (message.toLowerCase().includes('kicked off') || message.includes('409')) {
          showToast('Too late — match has kicked off.', 'error')
        } else {
          showToast('Connection lost. Try again.', 'error')
        }
      },
    })
  }

  const homeLabel = match.homeTeam.name.toUpperCase().slice(0, 8)
  const awayLabel = match.awayTeam.name.toUpperCase().slice(0, 8)

  return (
    <div className="fixed inset-0 z-50 bg-navy-deep/80 flex items-end" onClick={onClose}>
      <div
        className="w-full bg-navy border-t-2 border-pitch-green px-4 pt-5 pb-6"
        onClick={e => e.stopPropagation()}
      >
        {lockedIn ? (
          <div className="text-center py-4">
            <div className="font-pixel text-[11px] text-pitch-green mb-2">LOCKED IN ✓</div>
            <div className="text-[13px] text-pixel-white/60 mb-1">
              {selected} · {match.homeTeam.name} vs {match.awayTeam.name}
            </div>
            {exactScore && (
              <div className="font-pixel text-[8px] text-amber mb-3">
                EXACT: {exactScore.home}-{exactScore.away}
              </div>
            )}
            <Countdown kickoffTime={match.kickoffTime} />
            <button
              onClick={onClose}
              className="mt-4 font-pixel text-[8px] text-gray-arcade border border-gray-arcade px-4 py-2"
            >
              DONE
            </button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start justify-between mb-1">
              <div className="font-body font-semibold text-[17px] text-pixel-white">
                {match.homeTeam.name} vs {match.awayTeam.name}
              </div>
              <button onClick={onClose} className="font-pixel text-[9px] text-gray-arcade pl-3 pt-1">✕</button>
            </div>
            <div className="text-[12px] text-pixel-white/45 mb-5">
              {new Date(match.kickoffTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
              {' · '}{match.competition}
            </div>

            {/* Pick label */}
            <div className="font-pixel text-[8px] text-amber mb-3">YOUR PICK</div>

            {/* Result buttons */}
            <div className="flex gap-2 mb-4">
              {(['HOME', 'DRAW', 'AWAY'] as Result[]).map((opt, i) => {
                const subtitles = [homeLabel, '', awayLabel]
                return (
                  <button
                    key={opt}
                    onClick={() => setSelected(opt)}
                    className={`flex-1 h-[60px] flex flex-col items-center justify-center gap-0.5 font-pixel border-2 transition-colors ${
                      selected === opt
                        ? 'bg-pitch-green border-pitch-green text-navy'
                        : 'bg-navy border-pixel-white text-pixel-white'
                    }`}
                  >
                    <span className="text-[10px]">{opt}</span>
                    {subtitles[i] && (
                      <span className={`text-[6px] ${selected === opt ? 'text-navy/60' : 'text-pixel-white/50'}`}>
                        {subtitles[i]}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Exact score (optional, +3pts) */}
            <div className="mb-4">
              <div className="font-pixel text-[7px] text-gray-arcade mb-2">
                EXACT SCORE <span className="text-amber">+3 PTS IF CORRECT</span> (optional)
              </div>
              <div className="font-body text-[11px] text-pixel-white/40 mb-2">
                {match.homeTeam.name} – {match.awayTeam.name}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number" min="0" max="20"
                  value={homeGoals}
                  onChange={e => setHomeGoals(e.target.value)}
                  placeholder="0"
                  className={`w-14 bg-navy-mid border text-pixel-white font-body text-[18px] text-center px-2 py-2 focus:outline-none ${partialScore ? 'border-pixel-red' : 'border-gray-arcade focus:border-amber'}`}
                />
                <span className="font-pixel text-[10px] text-gray-arcade">-</span>
                <input
                  type="number" min="0" max="20"
                  value={awayGoals}
                  onChange={e => setAwayGoals(e.target.value)}
                  placeholder="0"
                  className={`w-14 bg-navy-mid border text-pixel-white font-body text-[18px] text-center px-2 py-2 focus:outline-none ${partialScore ? 'border-pixel-red' : 'border-gray-arcade focus:border-amber'}`}
                />
              </div>
              {partialScore && (
                <p className="font-pixel text-[7px] text-pixel-red mt-1">
                  Enter both scores or leave both empty.
                </p>
              )}
            </div>

            {/* CTA */}
            <button
              onClick={handleLock}
              disabled={!selected || submitPick.isPending}
              className="w-full bg-pitch-green text-navy font-pixel text-[11px] py-4 disabled:bg-gray-arcade disabled:text-navy cursor-pointer disabled:cursor-not-allowed"
            >
              {submitPick.isPending ? 'LOCKING...' : currentPick ? 'CHANGE PICK →' : 'LOCK IT IN →'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
