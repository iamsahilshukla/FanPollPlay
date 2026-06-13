'use client'

import { useEffect } from 'react'
import { useRouter, useParams, usePathname } from 'next/navigation'
import Link from 'next/link'
import { getToken, clearToken } from '@/lib/auth'
import { usePool } from '@/lib/hooks/use-pool'

export default function PoolLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { poolId } = useParams<{ poolId: string }>()
  const pathname = usePathname()
  const isLeaderboard = pathname.endsWith('/leaderboard')

  const token = getToken(poolId)
  const { data: pool } = usePool(poolId)

  useEffect(() => {
    if (!isLeaderboard && !token) {
      router.replace(`/join/${poolId}?reason=session_expired`)
    }
  }, [token, isLeaderboard, poolId, router])

  useEffect(() => {
    function handleUnauthorized() {
      clearToken(poolId)
      router.replace(`/join/${poolId}?reason=session_expired`)
    }
    window.addEventListener('fanpoll:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('fanpoll:unauthorized', handleUnauthorized)
  }, [poolId, router])

  const navItems = [
    { label: 'HOME', href: `/pools/${poolId}`, icon: '⚽' },
    { label: 'PICKS', href: `/pools/${poolId}/picks`, icon: '🎯' },
    { label: 'TABLE', href: `/pools/${poolId}/leaderboard`, icon: '🏆' },
  ]

  return (
    <div className="flex flex-col min-h-screen bg-navy-deep">
      {/* HUD Header */}
      <header className="h-[52px] bg-navy border-b border-navy-mid flex items-center px-3 gap-3 flex-shrink-0">
        <span className="text-lg">⚽</span>
        <span className="flex-1 font-body font-semibold text-[15px] text-pixel-white truncate">
          {pool?.name ?? '...'}
        </span>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto pb-[60px]">{children}</main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 h-[60px] bg-navy border-t border-navy-mid flex z-40">
        {navItems.map(item => {
          const isActive = item.label === 'TABLE'
            ? pathname.endsWith('/leaderboard')
            : item.label === 'PICKS'
            ? pathname.endsWith('/picks')
            : pathname === `/pools/${poolId}`
          return (
            <Link
              key={item.label}
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-2"
            >
              <span className="text-[18px]">{item.icon}</span>
              <span
                className={`font-pixel text-[7px] ${isActive ? 'text-pitch-green' : 'text-gray-arcade'}`}
              >
                {item.label}
              </span>
              <div className={`w-5 h-[2px] ${isActive ? 'bg-pitch-green' : 'bg-transparent'}`} />
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
