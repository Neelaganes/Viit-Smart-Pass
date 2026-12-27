import { Clock, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { signIn } from '../auth/authService.js'
import { canAccessPath } from '../auth/permissions.js'
import { getHomePathForRole, LOGIN_ROLES } from '../auth/roles.js'
import FormField from '../components/ui/FormField.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { getApiErrorMessage } from '../services/api.js'

const ROLE_OPTIONS = [
  { value: LOGIN_ROLES.STUDENT, label: 'Student' },
  { value: LOGIN_ROLES.CR, label: 'CR' },
  { value: LOGIN_ROLES.FACULTY, label: 'Faculty' },
  { value: LOGIN_ROLES.HOD, label: 'HOD' },
]

function getIdentifierLabel(role) {
  if (role === LOGIN_ROLES.STUDENT || role === LOGIN_ROLES.CR) return 'Student ID'
  if (role === LOGIN_ROLES.FACULTY || role === LOGIN_ROLES.HOD) return 'Faculty ID'
  return 'User ID'
}

export default function LoginPage({ initialRole = '' }) {
  const [role, setRole] = useState(initialRole)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { setAuthenticatedUser, sessionMessage, clearSessionMessage } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (sessionMessage) clearSessionMessage()

    if (!role) {
      setError('Please select a role.')
      return
    }

    setIsSubmitting(true)

    try {
      const user = await signIn({ identifier, password, role })
      setAuthenticatedUser(user)

      const homePath = getHomePathForRole(user.role)
      const requestedPath = location.state?.from?.pathname
      const canRestorePath = requestedPath && canAccessPath(user.role, requestedPath)

      navigate(canRestorePath ? requestedPath : homePath, { replace: true })
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, 'Unable to sign in.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">
        VIIT Smart Pass
      </p>
      <h1 className="mt-2 text-2xl font-bold text-foreground sm:text-3xl">
        Sign in
      </h1>
      <p className="mt-1.5 text-sm text-muted">
        Select your role and enter your credentials.
      </p>

      {sessionMessage && (
        <div
          className="mt-4 flex items-center gap-2 rounded-xl border border-warning-200 bg-warning-50 px-3.5 py-2.5 text-sm text-warning-700"
          role="status"
        >
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{sessionMessage}</span>
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <FormField id="role" label="Role" required>
          <select
            className="form-input"
            disabled={isSubmitting}
            id="role"
            name="role"
            onChange={(event) => {
              setRole(event.target.value)
              if (error) setError('')
            }}
            required
            value={role}
          >
            <option value="" disabled>
              Select role
            </option>
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="identifier" label={getIdentifierLabel(role)} required>
          <input
            autoComplete="username"
            className="form-input"
            disabled={isSubmitting}
            id="identifier"
            inputMode="numeric"
            name="identifier"
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="Enter your numeric ID"
            required
            value={identifier}
          />
        </FormField>

        <FormField id="password" label="Password" required>
          <div className="relative">
            <input
              autoComplete="current-password"
              className="form-input pr-10"
              disabled={isSubmitting}
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
              type={showPassword ? 'text' : 'password'}
              value={password}
            />
            <button
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-foreground"
              onClick={() => setShowPassword((visible) => !visible)}
              tabIndex={-1}
              type="button"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </FormField>

        {error && (
          <div
            className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700"
            role="alert"
          >
            {error}
          </div>
        )}

        <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
          <span>{isSubmitting ? 'Signing in…' : 'Sign in →'}</span>
        </button>
      </form>

      <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
        <span>Admin or Principal?</span>
        <a
          className="font-semibold text-brand-700 hover:underline"
          href={import.meta.env.VITE_ADMIN_PORTAL_URL || 'http://localhost:5173/login'}
        >
          Executive Login →
        </a>
      </div>
    </>
  )
}
