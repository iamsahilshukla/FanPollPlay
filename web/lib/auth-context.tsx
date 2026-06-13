'use client'

import { createContext, useContext, useState, useCallback } from 'react'
import { getToken, setToken, clearToken } from './auth'

interface AuthState {
  poolId: string | null
  participantId: string | null
  token: string | null
  login: (poolId: string, participantId: string, token: string) => void
  logout: (poolId: string) => void
}

const AuthContext = createContext<AuthState>({
  poolId: null,
  participantId: null,
  token: null,
  login: () => {},
  logout: () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [poolId, setPoolId] = useState<string | null>(null)
  const [participantId, setParticipantId] = useState<string | null>(null)
  const [token, setTokenState] = useState<string | null>(null)

  const login = useCallback((pid: string, partId: string, tok: string) => {
    setToken(pid, tok)
    setPoolId(pid)
    setParticipantId(partId)
    setTokenState(tok)
  }, [])

  const logout = useCallback((pid: string) => {
    clearToken(pid)
    setPoolId(null)
    setParticipantId(null)
    setTokenState(null)
  }, [])

  return (
    <AuthContext.Provider value={{ poolId, participantId, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
