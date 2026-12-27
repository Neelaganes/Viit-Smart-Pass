import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getHomePathForRole, getRoleLabel } from '../auth/roles.js'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function UnauthorizedPage({ requiredRoles = [], withinDashboard = false }) {
  const { user } = useAuth()
  const homePath = getHomePathForRole(user?.role)

  const content = (
    <div className="dashboard-card mx-auto w-full max-w-md p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-50 text-danger-600">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-danger-700">
        403 · Access Denied
      </p>
      <h1 className="mt-2 text-2xl font-bold text-foreground">Not authorized</h1>
      <p className="mt-2 text-sm text-muted">
        Your current role ({getRoleLabel(user?.role)}) does not have permission to access this
        page or perform this action.
      </p>
      {requiredRoles.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Required: {requiredRoles.map((role) => getRoleLabel(role)).join(' or ')}
        </p>
      )}
      <Link className="btn-primary mt-6" to={homePath}>
        Go to my dashboard
      </Link>
    </div>
  )

  if (withinDashboard) {
    return <div className="py-12">{content}</div>
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      {content}
    </main>
  )
}
