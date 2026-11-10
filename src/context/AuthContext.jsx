import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './auth-context'
import { userApi } from '../services/api'

const STORAGE_KEY = 'hardstore_session'

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed?.id || !parsed?.role) {
      return null
    }

    // Solo se persisten datos básicos del usuario, nunca la contraseña.
    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
    }
  } catch {
    return null
  }
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  const login = useCallback(async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase()

    try {
      const matches = await userApi.getByEmail(normalizedEmail)
      const found = Array.isArray(matches)
        ? matches.find(
            (candidate) =>
              candidate.email.toLowerCase() === normalizedEmail && candidate.password === password,
          )
        : null

      if (!found) {
        return { ok: false, error: 'Correo electrónico o contraseña incorrectos.' }
      }

      const sessionUser = {
        id: found.id,
        name: found.name,
        email: found.email,
        role: found.role,
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser))
      setUser(sessionUser)

      return { ok: true, user: sessionUser }
    } catch (requestError) {
      return {
        ok: false,
        error: requestError.message || 'No se pudo conectar con el servidor de usuarios.',
      }
    }
  }, [])

  const register = useCallback(async ({ name, email, password }) => {
    const normalizedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    if (normalizedName.length < 3 || !normalizedEmail || password.length < 6) {
      return { ok: false, error: 'Revisá los datos ingresados para crear la cuenta.' }
    }

    try {
      const existing = await userApi.getByEmail(normalizedEmail)
      if (Array.isArray(existing) && existing.length > 0) {
        return { ok: false, error: 'Ya existe una cuenta con ese correo electrónico.' }
      }

      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `u-${Date.now()}`

      const created = await userApi.create({
        id,
        name: normalizedName,
        email: normalizedEmail,
        password,
        role: 'user',
      })

      const sessionUser = {
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role,
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser))
      setUser(sessionUser)

      return { ok: true, user: sessionUser }
    } catch (requestError) {
      return {
        ok: false,
        error: requestError.message || 'No se pudo crear la cuenta.',
      }
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
