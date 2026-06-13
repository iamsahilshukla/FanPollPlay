'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { getAdminToken } from '@/lib/auth'

function isTokenValid(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const isLoginPage = pathname === '/admin'

  useEffect(() => {
    if (isLoginPage) return
    const token = getAdminToken()
    if (!token || !isTokenValid(token)) {
      router.replace('/admin')
    }
  }, [isLoginPage, router])

  return (
    <div className="min-h-screen bg-navy-deep">
      {children}
    </div>
  )
}
