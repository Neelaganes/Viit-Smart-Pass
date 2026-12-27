import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  AUTH_REQUIRED_EVENT,
  clearAccessToken,
  getAccessToken,
  getAccessTokenExpiration,
  getApiErrorMessage,
  expireSession,
} from '../services/api.js'
import api from '../services/api.js'
import { ROLES } from '../auth/roles.js'

const AuthContext = createContext(null)
const supportedRoles = Object.values(ROLES)
const maxTimeout = 2_147_483_647

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const signOut = useCallback(() => {
    clearAccessToken()
    setUser(null)
    setAuthError('')
    setIsLoading(false)
  }, [])

  const setAuthenticatedUser = useCallback((authenticatedUser) => {
    setUser(authenticatedUser)
    setAuthError('')
    setIsLoading(false)
  }, [])

  useEffect(() => {
    let isMounted = true

    async function restoreSession() {
      if (!getAccessToken()) {
        setIsLoading(false)
        return
      }

      try {
        const { data: currentUser } = await api.get('/auth/me')

        if (!currentUser?.role) {
          throw new Error('The current-user response did not include a role.')
        }

        if (!supportedRoles.includes(currentUser.role)) {
          clearAccessToken()
          throw new Error('This portal is available to Admin and Principal accounts only.')
        }

        if (isMounted) {
          setUser(currentUser)
        }
      } catch (error) {
        if (isMounted && error.response?.status !== 401) {
          setAuthError(getApiErrorMessage(error, 'Unable to restore your session.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    window.addEventListener(AUTH_REQUIRED_EVENT, signOut)
    restoreSession()

    return () => {
      isMounted = false
      window.removeEventListener(AUTH_REQUIRED_EVENT, signOut)
    }
  }, [signOut])

  useEffect(() => {
    if (!user) {
      return undefined
    }

    const expiresAt = getAccessTokenExpiration()

    if (expiresAt === null) {
      return undefined
    }

    let timeoutId

    function checkExpiration() {
      const remaining = expiresAt - Date.now()

      if (remaining <= 0) {
        expireSession()
        return
      }

      timeoutId = window.setTimeout(checkExpiration, Math.min(remaining, maxTimeout))
    }

    checkExpiration()
    return () => window.clearTimeout(timeoutId)
  }, [user])

  const hasAnyRole = useCallback(
    (roles) => Boolean(user && roles.some((role) => role === user.role)),
    [user],
  )

  const value = useMemo(
    () => ({
      user,
      setAuthenticatedUser,
      signOut,
      isAuthenticated: Boolean(user),
      hasAnyRole,
      isLoading,
      authError,
    }),
    [user, setAuthenticatedUser, signOut, hasAnyRole, isLoading, authError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  return context
}
