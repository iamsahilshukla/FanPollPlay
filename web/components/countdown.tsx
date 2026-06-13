'use client'

import { useState, useEffect } from 'react'

function pad(n: number) { return String(n).padStart(2, '0') }

function timeLeft(kickoff: Date): string {
  const diff = kickoff.getTime() - Date.now()
  if (diff <= 0) return '00:00:00'
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  const s = Math.floor((diff % 60_000) / 1_000)
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

export function Countdown({ kickoffTime }: { kickoffTime: string }) {
  const kickoff = new Date(kickoffTime)
  const [display, setDisplay] = useState(timeLeft(kickoff))

  useEffect(() => {
    const interval = setInterval(() => setDisplay(timeLeft(kickoff)), 1000)
    return () => clearInterval(interval)
  }, [kickoffTime]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span className="font-pixel text-[10px] text-gray-arcade">
      {display}
    </span>
  )
}
