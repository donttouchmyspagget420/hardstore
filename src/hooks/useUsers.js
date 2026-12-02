import { useCallback, useEffect, useState } from 'react'
import { userApi } from '../services/api'

/**
 * Hook para el listado de usuarios del panel de administración.
 */
export function useUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let active = true

    userApi
      .getAll()
      .then((data) => {
        if (active) {
          setUsers(Array.isArray(data) ? data : [])
          setError(null)
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadToken])

  const refetch = useCallback(() => {
    setLoading(true)
    setError(null)
    setReloadToken((token) => token + 1)
  }, [])

  return { users, loading, error, refetch }
}
