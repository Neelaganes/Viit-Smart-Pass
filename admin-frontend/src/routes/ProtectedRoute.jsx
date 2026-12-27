import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import AuthStatus from '../components/AuthStatus.jsx'

const loginPaths = {
  ADMIN: '/login/admin',
  PRINCIPAL: '/login/principal',
}

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isLoading, authError, hasAnyRole } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthStatus message="Checking your session…" />
  }

  if (authError) {
    return <AuthStatus isError message={authError} />
  }

  if (!user) {
    const loginPath = loginPaths[allowedRoles[0]] || '/login'
    return <Navigate to={loginPath} replace state={{ from: location }} />
  }

  if (!hasAnyRole(allowedRoles)) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
