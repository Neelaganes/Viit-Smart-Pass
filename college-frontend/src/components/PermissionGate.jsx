import { useAuth } from '../contexts/AuthContext.jsx'

/**
 * Conditionally render UI actions/sections only when the current user
 * satisfies the required role(s) and/or permission(s).
 */
export default function PermissionGate({
  allowedRoles,
  permission,
  fallback = null,
  children,
}) {
  const { hasAnyRole, can } = useAuth()

  if (allowedRoles && !hasAnyRole(allowedRoles)) {
    return fallback
  }

  if (permission && !can(permission)) {
    return fallback
  }

  return children
}
