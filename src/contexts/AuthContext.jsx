import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  getCurrentSession,
  onAuthChange,
  signOut as signOutService,
} from '../services/authService'
import { fetchProfileWithRetry } from '../services/profileService'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { readableError } from '../services/errors'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  const aliveRef = useRef(true)
  const activeUserRef = useRef(null)
  const loadedUserRef = useRef(null)
  const pendingUserRef = useRef(null)

  const hydrateProfile = useCallback(async (nextSession, { force = false } = {}) => {
    if (!nextSession?.user?.id) {
      activeUserRef.current = null
      loadedUserRef.current = null
      setSession(null)
      setProfile(null)
      setLoading(false)
      return
    }

    const userId = nextSession.user.id
    setSession(nextSession)

    if (!force && loadedUserRef.current === userId && activeUserRef.current === userId) {
      setLoading(false)
      return
    }
    if (pendingUserRef.current === userId) return

    pendingUserRef.current = userId
    activeUserRef.current = userId
    setLoading(true)
    setError(null)

    try {
      const nextProfile = await fetchProfileWithRetry(userId)
      if (!aliveRef.current || activeUserRef.current !== userId) return
      loadedUserRef.current = userId
      setProfile(nextProfile)
      setError(null)
    } catch (cause) {
      if (!aliveRef.current || activeUserRef.current !== userId) return
      loadedUserRef.current = null
      setProfile(null)
      setError({
        message: readableError(cause, 'No pudimos cargar tu perfil.'),
        code: cause?.code ?? 'profile_error',
      })
    } finally {
      if (pendingUserRef.current === userId) pendingUserRef.current = null
      if (aliveRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    aliveRef.current = true

    if (!isSupabaseConfigured) {
      setLoading(false)
      return undefined
    }

    let unsubscribe = () => {}

    unsubscribe = onAuthChange((event, nextSession) => {
      if (!aliveRef.current) return

      if (event === 'SIGNED_OUT' || !nextSession) {
        activeUserRef.current = null
        loadedUserRef.current = null
        pendingUserRef.current = null
        setSession(null)
        setProfile(null)
        setError(null)
        setLoading(false)
        return
      }

      if (
        event === 'SIGNED_IN' ||
        event === 'INITIAL_SESSION' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        hydrateProfile(nextSession)
      }
    })

    getCurrentSession()
      .then((currentSession) => {
        if (!aliveRef.current) return
        if (currentSession) hydrateProfile(currentSession)
        else setLoading(false)
      })
      .catch((cause) => {
        if (!aliveRef.current) return
        setError({
          message: readableError(cause, 'No pudimos recuperar tu sesión.'),
          code: 'session_error',
        })
        setLoading(false)
      })

    return () => {
      aliveRef.current = false
      unsubscribe()
    }
  }, [hydrateProfile, reloadToken])

  const retry = useCallback(() => {
    setReloadToken((value) => value + 1)
  }, [])

  const logout = useCallback(async () => {
    try {
      await signOutService()
    } finally {
      activeUserRef.current = null
      loadedUserRef.current = null
      pendingUserRef.current = null
      setSession(null)
      setProfile(null)
      setError(null)
      setLoading(false)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        error,
        retry,
        logout,
        isConfigured: isSupabaseConfigured,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return context
}
