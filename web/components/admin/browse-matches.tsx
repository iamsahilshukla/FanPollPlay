'use client'

import { useState } from 'react'
import { useCompetitionFixtures, COMPETITIONS, type FDFixture } from '@/lib/hooks/use-football-data'
import { useUpsertMatch } from '@/lib/hooks/use-admin'
import { useToast } from '@/components/toast-provider'
import type { Match } from '@/lib/hooks/use-matches'

interface BrowseMatchesProps {
  seededMatches?: Match[]
  onAdded?: () => void
}

function formatUTC(utcDate: string) {
  return new Date(utcDate).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }) + ' IST'
}

function slugify(s: string) {
  return s.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

function FixtureRow({
  fixture,
  onAdd,
  isAdding,
  added,
}: {
  fixture: FDFixture
  onAdd: (f: FDFixture) => void
  isAdding: boolean
  added: boolean
}) {
  return (
    <div className="flex items-center gap-2 py-2 border-b border-navy-mid">
      <div className="flex-1 min-w-0">
        <div className="font-body text-[13px] text-pixel-white truncate">
          {fixture.homeTeam.name} vs {fixture.awayTeam.name}
        </div>
        <div className="font-body text-[10px] text-pixel-white/40 mt-0.5">
          {formatUTC(fixture.utcDate)} · {fixture.stage.replace(/_/g, ' ')}
        </div>
      </div>
      <button
        onClick={() => onAdd(fixture)}
        disabled={isAdding || added}
        className={`font-pixel text-[7px] px-2 py-1 flex-shrink-0 disabled:opacity-50 ${
          added
            ? 'text-pitch-green border border-pitch-green'
            : 'bg-amber text-navy'
        }`}
      >
        {added ? 'ADDED ✓' : isAdding ? '...' : '+ ADD'}
      </button>
    </div>
  )
}

export function BrowseMatches({ seededMatches = [], onAdded }: BrowseMatchesProps) {
  const seededExternalIds = new Set(seededMatches.map(m => m.externalId).filter(Boolean))
  const [open, setOpen] = useState(false)
  const [competitionCode, setCompetitionCode] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set())
  const [addingId, setAddingId] = useState<number | null>(null)
  const { showToast } = useToast()
  const upsertMatch = useUpsertMatch()

  const { data: fixtures, isLoading, error } = useCompetitionFixtures(competitionCode)

  function handleAdd(fixture: FDFixture) {
    setAddingId(fixture.id)
    const matchId = `${slugify(fixture.homeTeam.name)}-vs-${slugify(fixture.awayTeam.name)}-${fixture.id}`
    upsertMatch.mutate({
      matchId,
      dto: {
        homeTeam: { id: String(fixture.homeTeam.id), name: fixture.homeTeam.name },
        awayTeam: { id: String(fixture.awayTeam.id), name: fixture.awayTeam.name },
        kickoffTime: fixture.utcDate,
        competition: fixture.competition.name,
        stage: fixture.stage.replace(/_/g, ' '),
        status: 'PRE',
        externalId: fixture.id,
      },
    }, {
      onSuccess: () => {
        setAddedIds(prev => new Set(prev).add(fixture.id))
        setAddingId(null)
        showToast(`${fixture.homeTeam.name} vs ${fixture.awayTeam.name} added!`, 'success')
      },
      onError: () => {
        setAddingId(null)
        showToast('Failed to add match.', 'error')
      },
    })
  }

  return (
    <div className="bg-navy border border-gray-arcade">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3"
      >
        <span className="font-pixel text-[8px] text-amber">BROWSE FIXTURES</span>
        <span className="font-pixel text-[9px] text-gray-arcade">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 border-t border-navy-mid pt-3 flex flex-col gap-3">
          {/* Competition selector */}
          <div>
            <label className="font-pixel text-[7px] text-amber block mb-1">COMPETITION</label>
            <div className="flex flex-wrap gap-2">
              {COMPETITIONS.map(c => (
                <button
                  key={c.code}
                  onClick={() => setCompetitionCode(competitionCode === c.code ? null : c.code)}
                  className={`font-pixel text-[6px] px-2 py-1.5 border transition-colors text-left ${
                    competitionCode === c.code
                      ? 'border-amber text-amber bg-amber/10'
                      : 'border-gray-arcade text-gray-arcade'
                  }`}
                >
                  <span className="block">{c.code}</span>
                  <span className={`block text-[5px] mt-0.5 ${competitionCode === c.code ? 'text-amber/70' : 'text-gray-arcade/60'}`}>
                    {c.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Fixtures list */}
          {competitionCode && (
            <div>
              {isLoading && (
                <div className="font-pixel text-[8px] text-gray-arcade animate-pulse py-2">
                  LOADING...
                </div>
              )}
              {error && (
                <div className="font-pixel text-[8px] text-pixel-red py-2">
                  Could not load fixtures. Check competition code or API limits.
                </div>
              )}
              {fixtures && fixtures.length === 0 && (
                <div className="font-pixel text-[8px] text-gray-arcade py-2">
                  No upcoming fixtures for this competition.
                </div>
              )}
              {fixtures && fixtures.length > 0 && (
                <>
                  <div className="max-h-[320px] overflow-y-auto -mx-4 px-4">
                    {fixtures.map(f => (
                      <FixtureRow
                        key={f.id}
                        fixture={f}
                        onAdd={handleAdd}
                        isAdding={addingId === f.id}
                        added={addedIds.has(f.id) || seededExternalIds.has(f.id)}
                      />
                    ))}
                  </div>
                  {addedIds.size > 0 && (
                    <button
                      onClick={() => onAdded?.()}
                      className="mt-3 w-full font-pixel text-[8px] bg-pitch-green text-navy py-2"
                    >
                      DONE — {addedIds.size} MATCH{addedIds.size > 1 ? 'ES' : ''} ADDED
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
