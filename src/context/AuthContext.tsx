/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import api, { setToken, clearToken } from '../lib/axios'
import { extractApiMessage } from '../lib/apiError'
import { clearAllCache } from '../lib/refCache'

interface AuthUser {
  name: string
  email: string
  role?: string
}

interface AuthContextValue {
  user: AuthUser | null
  login: (username: string, password: string, rememberMe?: boolean) => Promise<{ ok: boolean; error?: string }>
  logout: () => void
  updateUser: (updates: Partial<AuthUser>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()

  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('ao_user') ?? sessionStorage.getItem('ao_user')
      if (!saved) return null
      const parsed = JSON.parse(saved)
      if (typeof parsed?.name === 'string' && typeof parsed?.email === 'string') return parsed as AuthUser
      return null
    } catch {
      return null
    }
  })

  // Listen for 401 events dispatched by the axios interceptor when a session expires
  useEffect(() => {
    const handler = () => {
      setUser(null)
      navigate('/login', { replace: true })
    }
    window.addEventListener('ao:unauthorized', handler)
    return () => window.removeEventListener('ao:unauthorized', handler)
  }, [navigate])

  const login = async (username: string, password: string, rememberMe = false) => {
    try {
      const { data } = await api.post('/login', { username, password })

      const token: string = data.token
      if (!token) {
        return { ok: false, error: data.message ?? data.error ?? 'Invalid username or password.' }
      }

      const authUser: AuthUser = {
        name: data.user?.name ?? data.user?.username ?? username,
        email: data.user?.email ?? '',
        role: data.user?.role,
      }

      setToken(token, rememberMe)
      if (rememberMe) {
        localStorage.setItem('ao_user', JSON.stringify(authUser))
        sessionStorage.removeItem('ao_user')
      } else {
        sessionStorage.setItem('ao_user', JSON.stringify(authUser))
        localStorage.removeItem('ao_user')
      }
      setUser(authUser)

      return { ok: true }
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 401)
        return { ok: false, error: 'Invalid username or password.' }
      return { ok: false, error: extractApiMessage(err) }
    }
  }

  const logout = () => {
    clearToken()
    sessionStorage.removeItem('ao_user')
    localStorage.removeItem('ao_user')
    clearAllCache()
    setUser(null)
  }

  const updateUser = (updates: Partial<AuthUser>) => {
    setUser(prev => {
      if (!prev) return prev
      const next = { ...prev, ...updates }
      if (localStorage.getItem('ao_user')) {
        localStorage.setItem('ao_user', JSON.stringify(next))
      } else {
        sessionStorage.setItem('ao_user', JSON.stringify(next))
      }
      return next
    })
  }

  return <AuthContext.Provider value={{ user, login, logout, updateUser }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
