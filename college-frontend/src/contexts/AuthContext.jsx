import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { getCurrentUser } from '../auth/authService.js'
import { hasPermission } from '../auth/permissions.js'
import { COLLEGE_ROLES, ROLES } from '../auth/roles.js'
import {
  AUTH_REQUIRED_EVENT,
  clearAccessToken,
  expireSession,
  getAccessToken,
  getAccessTokenExpiration,
  getApiErrorMessage,
  isAccessTokenExpired,
} from '../services/api.js'
import { getStudentProfile } from '../services/studentService.js'

const AuthContext = createContext(null)
const MAX_TIMEOUT_MS = 2_147_483_647

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [sessionExpiresAt, setSessionExpiresAt] = useState(null)
  const [sessionMessage, setSessionMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const clearSessionState = useCallback((message = '') => {
    clearAccessToken()
    setUser(null)
    setProfile(null)
    setSessionExpiresAt(null)
    setAuthError('')
    setSessionMessage(message)
    setIsLoading(false)
  }, [])

  const signOut = useCallback(() => {
    clearSessionState('')
  }, [clearSessionState])

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('')
  }, [])

  const loadRoleProfile = useCallback(async (currentUser) => {
    if (!currentUser) {
      setProfile(null)
      return null
    }
    if (currentUser.role === ROLES.STUDENT || currentUser.role === ROLES.CR) {
      try {
        const studentProfile = await getStudentProfile()
        setProfile(studentProfile)
        return studentProfile
      } catch {
        // Keep base /auth/me user available if extended profile fetch fails transiently
        setProfile(currentUser)
        return currentUser
      }
    }
    setProfile(currentUser)
    return currentUser
  }, [])

  const setAuthenticatedUser = useCallback(
    (authenticatedUser) => {
      setUser(authenticatedUser)
      setProfile(authenticatedUser)
      setSessionExpiresAt(getAccessTokenExpiration())
      setSessionMessage('')
      setAuthError('')
      setIsLoading(false)
      if (
        authenticatedUser?.role === ROLES.STUDENT ||
        authenticatedUser?.role === ROLES.CR
      ) {
        loadRoleProfile(authenticatedUser)
      }
    },
    [loadRoleProfile],
  )

  const restoreSession = useCallback(async () => {
    const token = getAccessToken()
    if (!token) {
      clearSessionState('')
      return
    }

    if (isAccessTokenExpired(token)) {
      clearSessionState('Your session has expired. Please sign in again.')
      return
    }

    setIsLoading(true)
    setAuthError('')

    try {
      const currentUser = await getCurrentUser()

      if (!currentUser?.role) {
        clearSessionState('')
        throw new Error('The current-user response did not include a role.')
      }

      if (!COLLEGE_ROLES.includes(currentUser.role)) {
        clearSessionState('')
        throw new Error('This portal is available to Student, CR, Faculty, and HOD accounts only.')
      }

      setUser(currentUser)
      setSessionExpiresAt(getAccessTokenExpiration(token))
      await loadRoleProfile(currentUser)
    } catch (error) {
      if (error.response?.status === 401) {
        clearSessionState('Your session has expired. Please sign in again.')
      } else {
        setAuthError(getApiErrorMessage(error, 'Unable to restore your session.'))
      }
    } finally {
      setIsLoading(false)
    }
  }, [clearSessionState, loadRoleProfile])

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) return null
    const currentUser = await getCurrentUser()
    if (!COLLEGE_ROLES.includes(currentUser?.role)) {
      clearSessionState('')
      throw new Error('This portal is available to Student, CR, Faculty, and HOD accounts only.')
    }
    setUser(currentUser)
    await loadRoleProfile(currentUser)
    return currentUser
  }, [clearSessionState, loadRoleProfile])

  // Handle 401 interceptor / pre-flight expiry automatic logout
  useEffect(() => {
    function handleSessionExpired() {
      clearSessionState('Your session has expired. Please sign in again.')
    }

    window.addEventListener(AUTH_REQUIRED_EVENT, handleSessionExpired)
    restoreSession()

    return () => {
      window.removeEventListener(AUTH_REQUIRED_EVENT, handleSessionExpired)
    }
  }, [clearSessionState, restoreSession])

  // Automatically log out as soon as the JWT exp timestamp elapses
  useEffect(() => {
    if (!user || sessionExpiresAt === null) return undefined

    let timeoutId

    function checkExpiration() {
      const remaining = sessionExpiresAt - Date.now()
      if (remaining <= 0) {
        expireSession()
        return
      }
      timeoutId = window.setTimeout(checkExpiration, Math.min(remaining, MAX_TIMEOUT_MS))
    }

    checkExpiration()
    return () => window.clearTimeout(timeoutId)
  }, [user, sessionExpiresAt])

  const hasAnyRole = useCallback(
    (roles) => Boolean(user && roles.includes(user.role)),
    [user],
  )

  const can = useCallback(
    (permission) => Boolean(user && hasPermission(user.role, permission)),
    [user],
  )

  const value = useMemo(
    () => ({
      user,
      profile,
      role: user?.role ?? null,
      sessionExpiresAt,
      sessionMessage,
      clearSessionMessage,
      setAuthenticatedUser,
      refreshUser,
      restoreSession,
      signOut,
      isAuthenticated: Boolean(user),
      isCr: user?.role === ROLES.CR || Boolean(user?.cr),
      hasAnyRole,
      can,
      isLoading,
      authError,
    }),
    [
      user,
      profile,
      sessionExpiresAt,
      sessionMessage,
      clearSessionMessage,
      setAuthenticatedUser,
      refreshUser,
      restoreSession,
      signOut,
      hasAnyRole,
      can,
      isLoading,
      authError,
    ],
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
