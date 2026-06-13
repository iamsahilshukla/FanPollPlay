'use client'

import { createContext, useContext, useState, useCallback, useEffect } from 'react'

type ToastType = 'success' | 'error' | 'info' | 'banter'

interface Toast {
  id: string
  type: ToastType
  message: string
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3500)
    return () => clearTimeout(t)
  }, [onDismiss])

  const bgClass: Record<ToastType, string> = {
    success: 'bg-pitch-green text-navy',
    error:   'bg-pixel-red text-pixel-white',
    info:    'bg-navy border-2 border-amber text-amber',
    banter:  'bg-navy-mid text-pixel-white',
  }

  return (
    <div
      onClick={onDismiss}
      className={`flex items-center px-4 py-3 cursor-pointer min-h-[56px] rounded-lg ${bgClass[toast.type]}`}
    >
      {toast.type === 'banter' && (
        <span className="font-pixel text-[10px] mr-2 text-amber">&gt;</span>
      )}
      <span className={toast.type === 'banter' ? 'text-[14px]' : 'font-pixel text-[10px]'}>
        {toast.message}
      </span>
    </div>
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts(prev => [...prev, { id, type, message }])
  }, [])

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onDismiss={() => dismiss(toast.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
