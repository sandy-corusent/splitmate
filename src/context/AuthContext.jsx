/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  clearSession,
  createUser,
  getSessionUserId,
  getUserByEmail,
  getUserById,
  normalizeEmail,
  setSessionUserId,
} from '../data/storage.js'

// All authentication logic lives here. Components only use useAuth().
// NOTE: plain-text passwords — local testing only, replaced by Supabase Auth later.

const AuthContext = createContext(null)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function publicUser(u) {
  if (!u) return null
  const { password: _password, ...rest } = u
  return rest
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const id = getSessionUserId()
    const u = id ? getUserById(id) : null
    if (id && !u) clearSession()
    return publicUser(u)
  })

  const login = useCallback((email, password) => {
    const u = getUserByEmail(email)
    if (!u || u.password !== password) {
      return { ok: false, error: 'Incorrect email or password.' }
    }
    setSessionUserId(u.id)
    setUser(publicUser(u))
    return { ok: true }
  }, [])

  const register = useCallback(({ name, email, password }) => {
    if (!name?.trim()) return { ok: false, error: 'Please enter your name.' }
    if (!EMAIL_RE.test(normalizeEmail(email))) return { ok: false, error: 'Please enter a valid email.' }
    if (!password || password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' }
    }
    if (getUserByEmail(email)) return { ok: false, error: 'An account with that email already exists.' }
    const u = createUser({ name, email, password })
    setSessionUserId(u.id)
    setUser(publicUser(u))
    return { ok: true }
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export { EMAIL_RE }
