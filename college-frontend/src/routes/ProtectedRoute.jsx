import { Navigate, Outlet, useLocation } from 'react-router-dom'
import AuthStatus from '../components/AuthStatus.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import UnauthorizedPage from '../pages/UnauthorizedPage.jsx'

export default function ProtectedRoute({
  allowedRoles,
  permission,
  withinDashboard = false,
}) {
  const { isAuthenticated, hasAnyRole, can, isLoading, authError, restoreSession, signOut } =
    useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthStatus message="Checking your session…" />
  }

  if (authError) {
    return <AuthStatus isError message={authError} onRetry={restoreSession} onSignOut={signOut} />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  const missingRole = allowedRoles && !hasAnyRole(allowedRoles)
  const missingPermission = permission && !can(permission)

  if (missingRole || missingPermission) {
    return (
      <UnauthorizedPage
        requiredRoles={allowedRoles ?? []}
        withinDashboard={withinDashboard}
      />
    )
  }

  return <Outlet />
}
