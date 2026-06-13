import type { MatchContext, Match } from '@/lib/hooks/use-matches'

const FORM_COLORS: Record<string, string> = {
  W: 'bg-pitch-green text-navy',
  D: 'bg-amber text-navy',
  L: 'bg-pixel-red text-pixel-white',
}

function FormBadge({ result }: { result: 'W' | 'D' | 'L' }) {
  return (
    <span className={`font-pixel text-[7px] w-5 h-5 flex items-center justify-center ${FORM_COLORS[result]}`}>
      {result}
    </span>
  )
}

interface Props {
  match: Match
  context: MatchContext
}

export function MatchContextPanel({ match, context }: Props) {
  const { h2h, homeForm, awayForm, scorers } = context
  const isPost = match.status === 'POST'

  return (
    <div className="px-4 pb-3 bg-navy-mid border-t border-navy-mid flex flex-col gap-3">

      {/* Pre-match: form */}
      {!isPost && (homeForm || awayForm) && (
        <div>
          <div className="font-pixel text-[6px] text-gray-arcade mb-2 pt-2">RECENT FORM</div>
          <div className="flex flex-col gap-1.5">
            {homeForm && homeForm.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-body text-[11px] text-pixel-white/60 w-24 truncate">{match.homeTeam.name}</span>
                <div className="flex gap-1">
                  {homeForm.map((r, i) => <FormBadge key={i} result={r} />)}
                </div>
              </div>
            )}
            {awayForm && awayForm.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="font-body text-[11px] text-pixel-white/60 w-24 truncate">{match.awayTeam.name}</span>
                <div className="flex gap-1">
                  {awayForm.map((r, i) => <FormBadge key={i} result={r} />)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pre-match: H2H */}
      {!isPost && h2h && (
        <div>
          <div className="font-pixel text-[6px] text-gray-arcade mb-2">HEAD TO HEAD</div>
          <div className="flex gap-3 mb-2">
            <div className="text-center">
              <div className="font-pixel text-[11px] text-pitch-green">{h2h.homeWins}</div>
              <div className="font-pixel text-[6px] text-gray-arcade mt-0.5">
                {match.homeTeam.name.slice(0, 6).toUpperCase()}
              </div>
            </div>
            <div className="text-center">
              <div className="font-pixel text-[11px] text-amber">{h2h.draws}</div>
              <div className="font-pixel text-[6px] text-gray-arcade mt-0.5">DRAWS</div>
            </div>
            <div className="text-center">
              <div className="font-pixel text-[11px] text-pixel-red">{h2h.awayWins}</div>
              <div className="font-pixel text-[6px] text-gray-arcade mt-0.5">
                {match.awayTeam.name.slice(0, 6).toUpperCase()}
              </div>
            </div>
          </div>
          {h2h.recentMatches.length > 0 && (
            <div className="flex flex-col gap-1">
              {h2h.recentMatches.map((m, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="font-body text-[10px] text-pixel-white/40">{m.date}</span>
                  <span className="font-pixel text-[8px] text-pixel-white">
                    {m.homeScore}-{m.awayScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Post-match: scorers */}
      {isPost && scorers && scorers.length > 0 && (
        <div>
          <div className="font-pixel text-[6px] text-gray-arcade mb-2 pt-2">GOALSCORERS</div>
          <div className="flex flex-col gap-1">
            {scorers.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className={`font-pixel text-[7px] px-1 py-0.5 ${s.team === 'home' ? 'text-pitch-green' : 'text-amber'}`}>
                  {s.minute}&apos;
                </span>
                <span className="font-body text-[12px] text-pixel-white">{s.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Post-match: no scorers available */}
      {isPost && (!scorers || scorers.length === 0) && (
        <div className="pt-2 font-pixel text-[7px] text-gray-arcade">
          No scorer data available.
        </div>
      )}
    </div>
  )
}
