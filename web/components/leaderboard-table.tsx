import type { LeaderboardEntry } from '@/lib/hooks/use-leaderboard'

const RANK_ICONS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

interface LeaderboardTableProps {
  entries: LeaderboardEntry[]
  currentParticipantId: string | null
}

export function LeaderboardTable({ entries, currentParticipantId }: LeaderboardTableProps) {
  if (entries.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 text-center">
        <p className="font-pixel text-[10px] text-gray-arcade leading-6">
          No scores yet.<br />First match hasn&apos;t been scored.
        </p>
      </div>
    )
  }

  return (
    <div>
      {entries.map(entry => {
        const isMe = entry.participantId === currentParticipantId
        const rankIcon = RANK_ICONS[entry.rank]

        return (
          <div
            key={entry.participantId}
            className={`flex items-center px-4 h-[52px] border-b border-navy-mid gap-3 ${
              isMe ? 'border-l-4 border-l-pitch-green bg-pitch-green/5' : ''
            }`}
          >
            {/* Rank */}
            <div className="w-7 text-center flex-shrink-0">
              {rankIcon ? (
                <span className="text-[18px]">{rankIcon}</span>
              ) : (
                <span className="font-pixel text-[14px] text-amber">{entry.rank}</span>
              )}
            </div>

            {/* Name */}
            <div className={`flex-1 font-body text-[15px] truncate ${isMe ? 'font-semibold text-pixel-white' : 'text-pixel-white/80'}`}>
              {entry.name}{isMe ? ' (you)' : ''}
            </div>

            {/* Points */}
            <div className="font-body font-semibold text-[15px] text-amber tabular-nums">
              {entry.totalPoints}
            </div>
          </div>
        )
      })}
    </div>
  )
}
