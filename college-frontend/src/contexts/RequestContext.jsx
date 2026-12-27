import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { ROLES } from '../auth/roles.js'
import { getApiErrorMessage } from '../services/api.js'
import { getAllFacultyRequests } from '../services/facultyService.js'
import { getAllHodApprovedPermissions, getAllHodRequests } from '../services/hodService.js'
import { createPermissionRequest, updateRequestStatus } from '../services/requestService.js'
import {
  getAllStudentRequests,
  getCrSectionPermissions,
  getStudentActivePermissions,
} from '../services/studentService.js'
import { useAuth } from './AuthContext.jsx'

const RequestContext = createContext(null)

export function RequestProvider({ children }) {
  const { user, isAuthenticated, role } = useAuth()
  const [requests, setRequests] = useState([])
  const [activePermissions, setActivePermissions] = useState([])
  const [sectionPermissions, setSectionPermissions] = useState([])
  const [approvedPermissions, setApprovedPermissions] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState(null)

  const clearRequestState = useCallback(() => {
    setRequests([])
    setActivePermissions([])
    setSectionPermissions([])
    setApprovedPermissions([])
    setError('')
    setIsLoading(false)
    setLastSyncedAt(null)
  }, [])

  // Immediately wipe cached request state when logging out or changing account
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      clearRequestState()
    }
  }, [isAuthenticated, user?.id, role, clearRequestState])

  const fetchRequestsForRole = useCallback(async () => {
    if (!role) return []
    setIsLoading(true)
    setError('')
    try {
      let data = []
      if (role === ROLES.STUDENT || role === ROLES.CR) {
        data = await getAllStudentRequests()
      } else if (role === ROLES.FACULTY) {
        data = await getAllFacultyRequests()
      } else if (role === ROLES.HOD) {
        data = await getAllHodRequests()
      }
      setRequests(data)
      setLastSyncedAt(new Date().toISOString())
      return data
    } catch (fetchError) {
      setError(getApiErrorMessage(fetchError, 'Unable to load requests.'))
      throw fetchError
    } finally {
      setIsLoading(false)
    }
  }, [role])

  const fetchActivePermissions = useCallback(async () => {
    if (role !== ROLES.STUDENT && role !== ROLES.CR) return []
    setIsLoading(true)
    setError('')
    try {
      const data = await getStudentActivePermissions()
      setActivePermissions(data)
      setLastSyncedAt(new Date().toISOString())
      return data
    } catch (fetchError) {
      setError(getApiErrorMessage(fetchError, 'Unable to load active permissions.'))
      throw fetchError
    } finally {
      setIsLoading(false)
    }
  }, [role])

  const fetchCrSectionPermissions = useCallback(async () => {
    if (role !== ROLES.CR) return []
    setIsLoading(true)
    setError('')
    try {
      const data = await getCrSectionPermissions()
      setSectionPermissions(data)
      setLastSyncedAt(new Date().toISOString())
      return data
    } catch (fetchError) {
      setError(getApiErrorMessage(fetchError, 'Unable to load section permissions.'))
      throw fetchError
    } finally {
      setIsLoading(false)
    }
  }, [role])

  const fetchHodApprovedPermissions = useCallback(
    async (filters = {}) => {
      if (role !== ROLES.HOD) return []
      setIsLoading(true)
      setError('')
      try {
        const data = await getAllHodApprovedPermissions(filters)
        setApprovedPermissions(data)
        setLastSyncedAt(new Date().toISOString())
        return data
      } catch (fetchError) {
        setError(getApiErrorMessage(fetchError, 'Unable to load approved permissions.'))
        throw fetchError
      } finally {
        setIsLoading(false)
      }
    },
    [role],
  )

  const createRequest = useCallback(async (payload) => {
    setError('')
    const created = await createPermissionRequest(payload)
    setRequests((prev) => [created, ...prev])
    setLastSyncedAt(new Date().toISOString())
    return created
  }, [])

  const reviewRequest = useCallback(async (requestId, approved) => {
    setError('')
    const updated = await updateRequestStatus(requestId, approved)
    setRequests((prev) =>
      prev.map((item) => (item.req_id === updated.req_id ? updated : item)),
    )
    setLastSyncedAt(new Date().toISOString())
    return updated
  }, [])

  const value = useMemo(
    () => ({
      requests,
      activePermissions,
      sectionPermissions,
      approvedPermissions,
      isLoading,
      error,
      lastSyncedAt,
      clearError: () => setError(''),
      clearRequestState,
      fetchRequestsForRole,
      fetchActivePermissions,
      fetchCrSectionPermissions,
      fetchHodApprovedPermissions,
      createRequest,
      reviewRequest,
    }),
    [
      requests,
      activePermissions,
      sectionPermissions,
      approvedPermissions,
      isLoading,
      error,
      lastSyncedAt,
      clearRequestState,
      fetchRequestsForRole,
      fetchActivePermissions,
      fetchCrSectionPermissions,
      fetchHodApprovedPermissions,
      createRequest,
      reviewRequest,
    ],
  )

  return <RequestContext.Provider value={value}>{children}</RequestContext.Provider>
}

export function useRequests() {
  const context = useContext(RequestContext)
  if (!context) {
    throw new Error('useRequests must be used within a RequestProvider')
  }
  return context
}
