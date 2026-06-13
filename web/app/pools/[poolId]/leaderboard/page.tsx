'use client'

import { useLeaderboard } from '@/lib/hooks/use-leaderboard'
import { useAuth } from '@/lib/auth-context'
import { LeaderboardTable } from '@/components/leaderboard-table'
import { PixelProgress } from '@/components/pixel-progress'

export default function LeaderboardPage({ params }: { params: { poolId: string } }) {
  const { poolId } = params
  const { data: entries, isLoading } = useLeaderboard(poolId)
  const { participantId } = useAuth()

  if (isLoading) return <PixelProgress />

  return (
    <div className="flex flex-col min-h-full">
      <div className="font-pixel text-[10px] text-amber px-4 py-3 border-b border-dashed border-gray-arcade">
        STANDINGS
      </div>
      <LeaderboardTable entries={entries ?? []} currentParticipantId={participantId} />
    </div>
  )
}
