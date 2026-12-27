import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { signIn } from '../auth/authService.js'
import { ROLES } from '../auth/roles.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { getApiErrorMessage } from '../services/api.js'

const roleOptions = [
  { value: ROLES.ADMIN, label: 'Admin' },
  { value: ROLES.PRINCIPAL, label: 'Principal' },
]

const rolePaths = {
  [ROLES.ADMIN]: '/admin',
  [ROLES.PRINCIPAL]: '/principal',
}

export default function LoginPage({ initialRole = '' }) {
  const [role, setRole] = useState(initialRole)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { setAuthenticatedUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!role) {
      setError('Please select a role.')
      return
    }

    setIsSubmitting(true)

    try {
      const user = await signIn({ username, password, expectedRole: role })
      setAuthenticatedUser(user)

      const rolePath = rolePaths[user.role]
      const requestedPath = location.state?.from?.pathname
      const destination = requestedPath?.startsWith(rolePath) ? requestedPath : rolePath

      navigate(destination, { replace: true })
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
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Sign in
      </h1>
      <p className="mt-1.5 text-sm text-muted">
        Select your role and enter your credentials.
      </p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="mb-1 block text-sm font-medium text-foreground" htmlFor="role">
            Role
          </label>
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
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
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-foreground" htmlFor="username">
            Username
          </label>
          <input
            autoComplete="username"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            disabled={isSubmitting}
            id="username"
            name="username"
            onChange={(event) => setUsername(event.target.value)}
            required
            value={username}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-foreground" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <input
              autoComplete="current-password"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 pr-10 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              disabled={isSubmitting}
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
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
                <EyeOff aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Eye aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
        {error && (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn-primary-viit w-full"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Signing in…' : 'Sign in →'}
        </button>
      </form>
      <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
        <span>Student or Faculty?</span>
        <a
          className="font-semibold text-brand-700 hover:underline"
          href={import.meta.env.VITE_COLLEGE_PORTAL_URL || 'http://localhost:5174/login'}
        >
          Go to Campus Login →
        </a>
      </div>
    </>
  )
}
