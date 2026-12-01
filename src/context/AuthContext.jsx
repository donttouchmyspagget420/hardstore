import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './auth-context'
import { authApi, clearSession, readSession, writeSession } from '../services/api'

function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)
  const user = session.user

  const login = useCallback(async (email, password) => {
    try {
      const data = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
      })

      const nextSession = { token: data.token, user: data.user }
      writeSession(nextSession)
      setSession(nextSession)

      return { ok: true, user: data.user }
    } catch (requestError) {
      return {
        ok: false,
        error: requestError.message || 'No se pudo iniciar sesión.',
      }
    }
  }, [])

  const register = useCallback(async ({ name, email, password }) => {
    try {
      const data = await authApi.register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      })

      const nextSession = { token: data.token, user: data.user }
      writeSession(nextSession)
      setSession(nextSession)

      return { ok: true, user: data.user }
    } catch (requestError) {
      return {
        ok: false,
        error: requestError.message || 'No se pudo crear la cuenta.',
      }
    }
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setSession({ token: null, user: null })
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => logout()

    window.addEventListener('hardstore:unauthorized', handleUnauthorized)

    return () => {
      window.removeEventListener('hardstore:unauthorized', handleUnauthorized)
    }
  }, [logout])

  const value = useMemo(
    () => ({
      user,
      token: session.token,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, session.token, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
