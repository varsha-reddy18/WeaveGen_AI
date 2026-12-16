import { createContext, useCallback, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../services/supabaseClient'
import api from '../services/api'

export const AuthContext = createContext({
  user: null,
  profile: null,
  role: null,
  loading: false,
  configured: false,
  signIn: async () => {},
  signUp: async () => {},
  signInWithGoogle: async () => {},
  resetPassword: async () => {},
  selectRole: async () => {},
  refreshProfile: async () => {},
  signOut: async () => {},
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const refreshProfile = useCallback(async currentUser => {
    if (!currentUser) {
      setProfile(null)
      return null
    }
    try {
      const { data } = await api.get('/api/auth/me')
      setProfile(data)
      return data
    } catch {
      if (supabase) {
        const { data } = await supabase
          .from('profiles')
          .select('id,email,role,full_name,avatar_url,role_selected')
          .eq('id', currentUser.id)
          .maybeSingle()
        if (data) {
          setProfile(data)
          return data
        }
      }
      const fallback = {
        id: currentUser.id,
        email: currentUser.email || '',
        role: 'artisan',
        full_name: currentUser.user_metadata?.full_name || '',
        avatar_url: currentUser.user_metadata?.avatar_url || null,
        role_selected: false,
      }
      setProfile(fallback)
      return fallback
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return undefined
    }

    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      const sessionUser = data?.session?.user || null
      setUser(sessionUser)
      await refreshProfile(sessionUser)
      if (active) setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const sessionUser = session?.user || null
      setUser(sessionUser)
      await refreshProfile(sessionUser)
      setLoading(false)
    })

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [refreshProfile])

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured')
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    const prof = await refreshProfile(data.user)
    return { user: data.user, profile: prof }
  }

  const signUp = async (email, password, fullName) => {
    if (!supabase) throw new Error('Supabase is not configured')
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (error) throw error
    return data
  }

  const signInWithGoogle = async () => {
    if (!supabase) throw new Error('Supabase is not configured')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    })
    if (error) throw error
  }

  const resetPassword = async email => {
    if (!supabase) throw new Error('Supabase is not configured')
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })
    if (error) throw error
  }

  const selectRole = async role => {
    const { data } = await api.post('/api/auth/select-role', { role })
    setProfile(prev => (prev ? { ...prev, role: data.role, role_selected: data.role_selected } : data))
    return data
  }

  const signOut = async () => {
    try {
      await api.post('/api/auth/logout')
    } catch {
      // ignore network errors during logout
    }
    if (supabase) await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: profile?.role || null,
        loading,
        configured: isSupabaseConfigured,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        selectRole,
        refreshProfile: () => refreshProfile(user),
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
