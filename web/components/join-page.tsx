'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { apiFetch, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/components/toast-provider'
import { getToken } from '@/lib/auth'

interface JoinResponse {
  participantId: string
  token: string
}

export function JoinPage({ defaultPoolId = '' }: { defaultPoolId?: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionExpired = searchParams.get('reason') === 'session_expired'
  const { showToast } = useToast()
  const { login } = useAuth()
  const [name, setName] = useState('')
  const [poolId, setPoolId] = useState(defaultPoolId)
  const [passcode, setPasscode] = useState('')
  const [passcodeError, setPasscodeError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (defaultPoolId && getToken(defaultPoolId)) {
      router.replace(`/pools/${defaultPoolId}`)
    }
  }, [defaultPoolId, router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPasscodeError('')
    setLoading(true)
    try {
      const res = await apiFetch<JoinResponse>('/auth/participant/join', {
        method: 'POST',
        body: JSON.stringify({ name, poolId, passcode }),
      })
      login(poolId, res.participantId, res.token)
      router.push(`/pools/${poolId}`)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          if (err.message.toLowerCase().includes('full')) {
            showToast('Pool is full. Ask the admin to upgrade.', 'error')
          } else {
            setPasscodeError('Invalid passcode')
          }
        } else {
          showToast('Connection lost. Try again.', 'error')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-navy-deep flex flex-col items-center justify-center px-4 py-12">
      <div className="flex items-baseline gap-1 mb-2">
        <span className="font-pixel text-[20px] text-pixel-white">Fan</span>
        <span className="font-pixel text-[20px] text-amber" style={{ textShadow: '2px 2px 0 #0D1B2A' }}>Poll</span>
        <span className="font-pixel text-[20px] text-pitch-green relative overflow-hidden">
          Play
          <span className="absolute inset-0 pointer-events-none" style={{ background: 'repeating-linear-gradient(to bottom,transparent 0px,transparent 3px,rgba(0,0,0,0.12) 3px,rgba(0,0,0,0.12) 4px)' }} />
        </span>
      </div>
      <p className="font-pixel text-[8px] text-gray-arcade tracking-widest mb-10">PICK. SCORE. BRAG.</p>

      {sessionExpired && (
        <div className="w-full max-w-sm bg-pixel-red/10 border border-pixel-red px-4 py-3 mb-4 font-pixel text-[8px] text-pixel-red text-center leading-5">
          YOUR SESSION EXPIRED.<br />RE-JOIN TO CONTINUE.
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-navy border-2 border-gray-arcade p-6 flex flex-col gap-4">
        <h1 className="font-pixel text-[11px] text-amber">JOIN A POOL</h1>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">YOUR NAME</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Rahul" required
            className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green" />
        </div>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">POOL ID</label>
          <input
            value={poolId}
            onChange={e => !defaultPoolId && setPoolId(e.target.value)}
            readOnly={!!defaultPoolId}
            placeholder="e.g. wc2026-office"
            required
            className={`w-full bg-navy-mid border-2 text-pixel-white font-body text-base px-3 py-3 outline-none ${defaultPoolId ? 'border-pitch-green opacity-70 cursor-not-allowed' : 'border-gray-arcade focus:border-pitch-green'}`}
          />
          {defaultPoolId && <p className="text-[12px] text-pitch-green mt-1 pl-1">🔒 Pre-filled from your invite link</p>}
        </div>

        <div>
          <label className="font-pixel text-[8px] text-amber block mb-2">PASSCODE</label>
          <input value={passcode} onChange={e => setPasscode(e.target.value)} placeholder="6-char code" required
            className={`w-full bg-navy-mid border-2 text-pixel-white font-body text-base px-3 py-3 outline-none focus:border-pitch-green ${passcodeError ? 'border-pixel-red' : 'border-gray-arcade'}`} />
          {passcodeError && <p className="font-body text-[13px] text-pixel-red mt-1">{passcodeError}</p>}
        </div>

        <button type="submit" disabled={loading}
          className="bg-pitch-green text-navy font-pixel text-[12px] py-4 mt-2 disabled:opacity-50 disabled:cursor-not-allowed active:bg-green-pressed">
          {loading ? 'JOINING...' : "LET'S GO →"}
        </button>
      </form>
    </main>
  )
}
