'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { usePool } from '@/lib/hooks/use-pool'
import { useMatches } from '@/lib/hooks/use-matches'
import { useScoreMatch, useUpsertMatch, useSubmissionStatus } from '@/lib/hooks/use-admin'
import { StatBox } from '@/components/admin/stat-box'
import { MatchAdminRow } from '@/components/admin/match-admin-row'
import { BrowseMatches } from '@/components/admin/browse-matches'
import { useToast } from '@/components/toast-provider'
import { PixelProgress } from '@/components/pixel-progress'

const EMPTY_FORM = {
  homeTeamName: '',
  awayTeamName: '',
  kickoffTime: '',
  competition: '',
  stage: '',
  externalId: '',
}

export default function AdminPoolPage({ params }: { params: { poolId: string } }) {
  const { poolId } = params
  const router = useRouter()
  const { data: pool } = usePool(poolId)
  const { data: matches, isLoading } = useMatches()
  const { showToast } = useToast()
  const scoreMatch = useScoreMatch()
  const upsertMatch = useUpsertMatch()
  const [showForm, setShowForm] = useState(false)
  const [addMode, setAddMode] = useState<'browse' | 'manual'>('browse')
  const [form, setForm] = useState(EMPTY_FORM)
  const [showInvite, setShowInvite] = useState<boolean | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  // Use first LIVE match for PICKED stat, fallback to first PRE match
  const statMatch = matches?.find(m => m.status === 'LIVE') ?? matches?.find(m => m.status === 'PRE') ?? null
  const [picksMatchId, setPicksMatchId] = useState<string | null>(null)
  const { data: submissionStatus } = useSubmissionStatus(poolId, statMatch?.matchId ?? null)
  const { data: picksStatus } = useSubmissionStatus(poolId, picksMatchId)
  const pickedCount = submissionStatus?.filter(p => p.hasSubmitted).length ?? '—'

  const liveCount = matches?.filter(m => m.status === 'LIVE').length ?? 0
  const shareLink = typeof window !== 'undefined'
    ? `${window.location.origin}/join/${poolId}`
    : `/join/${poolId}`

  function handleScore(matchId: string) {
    scoreMatch.mutate({ poolId, matchId }, {
      onSuccess: () => showToast('Scored!', 'success'),
      onError: () => showToast('Score failed.', 'error'),
    })
  }

  function handleSeedMatch(e: React.FormEvent) {
    e.preventDefault()
    const matchId = `${form.homeTeamName.toLowerCase().replace(/\s+/g, '-')}-vs-${form.awayTeamName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`
    upsertMatch.mutate({
      matchId,
      dto: {
        homeTeam: { id: form.homeTeamName.toLowerCase().replace(/\s+/g, '-'), name: form.homeTeamName },
        awayTeam: { id: form.awayTeamName.toLowerCase().replace(/\s+/g, '-'), name: form.awayTeamName },
        kickoffTime: new Date(form.kickoffTime).toISOString(),
        competition: form.competition,
        stage: form.stage,
        status: 'PRE',
        ...(form.externalId ? { externalId: parseInt(form.externalId) } : {}),
      },
    }, {
      onSuccess: () => {
        showToast('Match added!', 'success')
        setForm(EMPTY_FORM)
        setShowForm(false)
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to add match'
        showToast(msg, 'error')
      },
    })
  }

  if (!mounted) return <PixelProgress />

  return (
    <div className="max-w-sm mx-auto pb-10">
      {/* Header */}
      <div className="bg-pitch-green px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => router.push('/admin/pools')}
          className="font-pixel text-[9px] text-navy opacity-70"
        >
          ← BACK
        </button>
        <div className="flex-1 font-pixel text-[11px] text-navy truncate">{pool?.name ?? '...'}</div>
        <div className="font-pixel text-[7px] text-amber border-l-2 border-amber pl-2 flex-shrink-0">ADMIN</div>
      </div>

      <div className="px-4 py-4 flex flex-col gap-6">

        {/* Invite card */}
        <div className="bg-navy border border-gray-arcade">
          {/* Auto-expand when pool has no players yet */}
          {pool && showInvite === null && pool.participantCount === 0 && (() => { setShowInvite(true); return null })()}
          <button
            onClick={() => setShowInvite(v => !v)}
            className="w-full flex items-center justify-between px-4 py-3"
          >
            <span className="font-pixel text-[8px] text-amber">
              INVITE PLAYERS {pool?.participantCount === 0 && <span className="text-pixel-red">← START HERE</span>}
            </span>
            <span className="font-pixel text-[9px] text-gray-arcade">{showInvite ? '▲' : '▼'}</span>
          </button>
          {showInvite && (
            <div className="px-4 pb-4 flex flex-col gap-3 border-t border-navy-mid pt-3">
              <div>
                <div className="font-pixel text-[7px] text-gray-arcade mb-1">PASSCODE</div>
                <div className="font-body font-bold text-[22px] text-pixel-white tracking-[6px]">
                  {pool?.passcode ?? '------'}
                </div>
              </div>
              <div>
                <div className="font-pixel text-[7px] text-gray-arcade mb-1">SHARE LINK</div>
                <div
                  className="bg-navy-mid border border-gray-arcade px-3 py-2 font-body text-[12px] text-pixel-white/70 break-all cursor-pointer"
                  onClick={() => {
                    navigator.clipboard.writeText(shareLink)
                    showToast('Link copied!', 'success')
                  }}
                >
                  {shareLink}
                  <span className="ml-2 font-pixel text-[7px] text-amber">COPY</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Stats */}
        <div>
          <div className="font-pixel text-[9px] text-amber border-b border-dashed border-amber pb-2 mb-3">POOL STATS</div>
          <div className="grid grid-cols-3 gap-2">
            <StatBox value={pool?.participantCount ?? 0} label="PLAYERS" />
            <StatBox value={pickedCount} label={`PICKED${statMatch ? '' : ''}`} />
            <StatBox value={liveCount} label="LIVE" />
          </div>
          {statMatch && (
            <div className="font-pixel text-[6px] text-gray-arcade mt-2 text-center">
              PICKED = for {statMatch.homeTeam.name} vs {statMatch.awayTeam.name}
            </div>
          )}
        </div>

        {/* Matches */}
        <div>
          <div className="flex items-center justify-between border-b border-dashed border-amber pb-2 mb-1">
            <div className="font-pixel text-[9px] text-amber">MATCHES</div>
            <button
              onClick={() => setShowForm(v => !v)}
              className="font-pixel text-[7px] bg-amber text-navy px-2 py-1"
            >
              {showForm ? '✕ CANCEL' : '+ ADD'}
            </button>
          </div>

          {showForm && (
            <div className="mb-2">
              {/* Mode tabs */}
              <div className="flex border-b border-navy-mid mb-3">
                {(['browse', 'manual'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setAddMode(mode)}
                    className={`font-pixel text-[7px] px-3 py-2 ${
                      addMode === mode
                        ? 'text-amber border-b-2 border-amber'
                        : 'text-gray-arcade'
                    }`}
                  >
                    {mode === 'browse' ? 'BROWSE' : 'MANUAL'}
                  </button>
                ))}
              </div>

              {addMode === 'browse' ? (
                <BrowseMatches seededMatches={matches ?? []} onAdded={() => setShowForm(false)} />
              ) : (
                <form onSubmit={handleSeedMatch} className="flex flex-col gap-3 py-1 border-b border-navy-mid">
                  {[
                    { key: 'homeTeamName', label: 'HOME TEAM', placeholder: 'e.g. England' },
                    { key: 'awayTeamName', label: 'AWAY TEAM', placeholder: 'e.g. France' },
                    { key: 'competition', label: 'COMPETITION', placeholder: 'e.g. World Cup 2026' },
                    { key: 'stage', label: 'STAGE', placeholder: 'e.g. Group A' },
                  ].map(({ key, label, placeholder }) => (
                    <div key={key}>
                      <label className="font-pixel text-[7px] text-amber block mb-1">{label}</label>
                      <input
                        value={form[key as keyof typeof form]}
                        onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                        required
                        placeholder={placeholder}
                        className="w-full bg-navy-mid border border-gray-arcade text-pixel-white font-body text-[14px] px-3 py-2 focus:border-amber focus:outline-none placeholder:text-gray-arcade/50"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="font-pixel text-[7px] text-amber block mb-1">KICKOFF TIME</label>
                    <input
                      type="datetime-local"
                      value={form.kickoffTime}
                      onChange={e => setForm(prev => ({ ...prev, kickoffTime: e.target.value }))}
                      required
                      className="w-full bg-navy-mid border border-gray-arcade text-pixel-white font-body text-[14px] px-3 py-2 focus:border-amber focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={upsertMatch.isPending}
                    className="bg-pitch-green text-navy font-pixel text-[9px] py-3 disabled:opacity-50 mb-2"
                  >
                    {upsertMatch.isPending ? 'SAVING...' : 'SAVE MATCH'}
                  </button>
                </form>
              )}
            </div>
          )}

          {upsertMatch.isPending && (
            <div className="flex items-center gap-3 py-3 border-b border-navy-mid animate-pulse">
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-3 bg-navy-mid rounded w-3/4" />
                <div className="h-2 bg-navy-mid rounded w-1/2" />
              </div>
              <div className="h-7 w-16 bg-navy-mid rounded" />
            </div>
          )}

          {isLoading ? (
            <PixelProgress />
          ) : (matches ?? []).length === 0 && !upsertMatch.isPending ? (
            <p className="font-pixel text-[9px] text-gray-arcade py-4">No matches yet. Hit + ADD above.</p>
          ) : (
            (matches ?? []).map(match => (
              <MatchAdminRow
                key={match.matchId}
                match={match}
                poolId={poolId}
                onScore={handleScore}
              />
            ))
          )}
        </div>
        {/* Participants picks */}
        {(matches ?? []).length > 0 && (
          <div>
            <div className="font-pixel text-[9px] text-amber border-b border-dashed border-amber pb-2 mb-3">
              WHO PICKED WHAT
            </div>

            {/* Match selector */}
            <div className="flex flex-wrap gap-2 mb-3">
              {(matches ?? []).map(m => (
                <button
                  key={m.matchId}
                  onClick={() => setPicksMatchId(picksMatchId === m.matchId ? null : m.matchId)}
                  className={`font-pixel text-[7px] px-2 py-1 border transition-colors ${
                    picksMatchId === m.matchId
                      ? 'border-amber text-amber bg-amber/10'
                      : 'border-gray-arcade text-gray-arcade'
                  }`}
                >
                  {m.homeTeam.name} vs {m.awayTeam.name}
                </button>
              ))}
            </div>

            {picksMatchId && (
              picksStatus ? (
                picksStatus.length === 0 ? (
                  <p className="font-pixel text-[8px] text-gray-arcade py-2">No participants yet.</p>
                ) : (
                  <div className="flex flex-col">
                    {picksStatus.map(p => (
                      <div key={p.participantId} className="flex items-center justify-between py-2 border-b border-navy-mid">
                        <span className="font-body text-[14px] text-pixel-white">{p.name}</span>
                        {p.pick ? (
                          <span className="font-pixel text-[8px] text-pitch-green bg-green-pressed px-2 py-1">
                            {p.pick.result}
                          </span>
                        ) : (
                          <span className="font-pixel text-[8px] text-gray-arcade">NO PICK</span>
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="flex flex-col gap-2 animate-pulse">
                  {[1,2,3].map(i => (
                    <div key={i} className="flex justify-between py-2 border-b border-navy-mid">
                      <div className="h-3 bg-navy-mid rounded w-1/3" />
                      <div className="h-3 bg-navy-mid rounded w-1/6" />
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        )}

      </div>
    </div>
  )
}
