'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminPools, useCreatePool } from '@/lib/hooks/use-admin'
import { useToast } from '@/components/toast-provider'
import { clearAdminToken } from '@/lib/auth'
import { PixelProgress } from '@/components/pixel-progress'

export default function AdminPoolsPage() {
  const router = useRouter()
  const { data: pools, isLoading, refetch } = useAdminPools()
  const { showToast } = useToast()
  const createPool = useCreatePool()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', eventId: '' })
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    createPool.mutate(form, {
      onSuccess: (data) => {
        refetch()
        setShowForm(false)
        setForm({ name: '', eventId: '' })
        router.push(`/admin/pools/${data.poolId}`)
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to create pool'
        showToast(msg, 'error')
      },
    })
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="font-pixel text-[11px] text-pixel-red">MY POOLS</div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowForm(v => !v)}
            className="font-pixel text-[8px] bg-pixel-red text-pixel-white px-3 py-2"
          >
            {showForm ? '✕ CANCEL' : '+ NEW POOL'}
          </button>
          <button
            onClick={() => { clearAdminToken(); router.replace('/admin') }}
            className="font-pixel text-[8px] border border-gray-arcade text-gray-arcade px-3 py-2"
          >
            LOG OUT
          </button>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-navy border border-gray-arcade p-4 flex flex-col gap-3">
          <div className="font-pixel text-[8px] text-amber mb-1">NEW POOL</div>
          {(['name', 'eventId'] as const).map(field => (
            <div key={field}>
              <label className="font-pixel text-[7px] text-amber block mb-1">
                {field === 'eventId' ? 'TOURNAMENT' : 'POOL NAME'}
              </label>
              <input
                value={form[field]}
                onChange={e => setForm(prev => ({ ...prev, [field]: e.target.value }))}
                required
                placeholder={field === 'eventId' ? 'e.g. World Cup 2026' : 'e.g. Office WC2026'}
                className="w-full bg-navy-mid border border-gray-arcade text-pixel-white font-body text-[15px] px-3 py-2 focus:border-amber focus:outline-none"
              />
            </div>
          ))}
          <button
            type="submit"
            disabled={createPool.isPending}
            className="bg-pixel-red text-pixel-white font-pixel text-[9px] py-3 disabled:opacity-50"
          >
            {createPool.isPending ? 'CREATING...' : 'CREATE POOL'}
          </button>
        </form>
      )}

      {/* Pool list */}
      {!mounted || isLoading ? (
        <PixelProgress />
      ) : !pools?.length ? (
        <div className="text-center py-12">
          <p className="font-pixel text-[9px] text-gray-arcade leading-6">
            No pools yet.<br />Hit + NEW POOL to create one.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {pools.map(pool => (
            <button
              key={pool.poolId}
              onClick={() => router.push(`/admin/pools/${pool.poolId}`)}
              className="bg-navy border border-gray-arcade hover:border-amber p-4 text-left flex items-center gap-3 transition-colors"
            >
              <div className="flex-1">
                <div className="font-body font-semibold text-[15px] text-pixel-white">{pool.name}</div>
                <div className="font-pixel text-[7px] text-gray-arcade mt-1">{pool.eventId} · {pool.participantCount} players</div>
              </div>
              <div className="font-pixel text-[9px] text-amber">→</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
