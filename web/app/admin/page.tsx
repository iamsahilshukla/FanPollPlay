'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSendOtp, useVerifyOtp } from '@/lib/hooks/use-admin'
import { setAdminToken } from '@/lib/auth'
import { useToast } from '@/components/toast-provider'

const RESEND_COOLDOWN = 30

export default function AdminLoginPage() {
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [resendTimer, setResendTimer] = useState(0)
  const router = useRouter()
  const { showToast } = useToast()

  const sendOtp = useSendOtp()
  const verifyOtp = useVerifyOtp()

  useEffect(() => {
    if (resendTimer <= 0) return
    const t = setTimeout(() => setResendTimer(v => v - 1), 1000)
    return () => clearTimeout(t)
  }, [resendTimer])

  function sendCode(phoneNumber: string) {
    sendOtp.mutate(phoneNumber, {
      onSuccess: () => { setOtpSent(true); setResendTimer(RESEND_COOLDOWN) },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        showToast(msg || 'Failed to send code. Check the number.', 'error')
      },
    })
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault()
    sendCode(phone)
  }

  function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    verifyOtp.mutate({ phone, otp }, {
      onSuccess: (data) => {
        setAdminToken(data.accessToken)
        router.replace('/admin/pools')
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : ''
        if (msg.toLowerCase().includes('expired')) {
          showToast('Code expired. Request a new one.', 'error')
        } else {
          showToast('Invalid code.', 'error')
        }
      },
    })
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-navy border-2 border-gray-arcade p-8 flex flex-col gap-6">
        <div>
          <div className="font-pixel text-[12px] text-pixel-red mb-2">ADMIN ACCESS</div>
          <div className="text-[13px] text-pixel-white/50">Enter your phone number to receive a one-time code.</div>
        </div>

        {!otpSent ? (
          <form onSubmit={handleSend} className="flex flex-col gap-4">
            <div>
              <label className="font-pixel text-[8px] text-amber block mb-2">PHONE NUMBER</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+44 7700 900000"
                required
                className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-[16px] px-3 py-3 focus:border-amber focus:outline-none"
              />
              <p className="font-body text-[11px] text-pixel-white/40 mt-1">Include country code, e.g. +44</p>
            </div>
            <button
              type="submit"
              disabled={sendOtp.isPending}
              className="bg-pixel-red text-pixel-white font-pixel text-[11px] py-4 disabled:opacity-50"
            >
              {sendOtp.isPending ? 'SENDING...' : 'SEND CODE'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="flex flex-col gap-4">
            <div>
              <label className="font-pixel text-[8px] text-amber block mb-2">6-DIGIT CODE</label>
              <p className="font-body text-[12px] text-pixel-white/50 mb-2">Sent to {phone}</p>
              <input
                type="text"
                value={otp}
                onChange={e => setOtp(e.target.value)}
                placeholder="000000"
                maxLength={6}
                required
                className="w-full bg-navy-mid border-2 border-gray-arcade text-pixel-white font-body text-[16px] px-3 py-3 tracking-widest focus:border-amber focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={verifyOtp.isPending}
              className="bg-pixel-red text-pixel-white font-pixel text-[11px] py-4 disabled:opacity-50"
            >
              {verifyOtp.isPending ? 'VERIFYING...' : 'VERIFY'}
            </button>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => { setOtpSent(false); setOtp('') }}
                className="font-pixel text-[8px] text-gray-arcade"
              >
                ← BACK
              </button>
              <button
                type="button"
                disabled={resendTimer > 0 || sendOtp.isPending}
                onClick={() => sendCode(phone)}
                className="font-pixel text-[8px] text-amber disabled:text-gray-arcade disabled:cursor-not-allowed"
              >
                {resendTimer > 0 ? `RESEND IN ${resendTimer}s` : 'RESEND CODE'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
