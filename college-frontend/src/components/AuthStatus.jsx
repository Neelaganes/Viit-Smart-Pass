import { LoaderCircle, TriangleAlert } from 'lucide-react'

export default function AuthStatus({ message, isError = false, onRetry, onSignOut }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="dashboard-card flex w-full max-w-md flex-col items-center gap-4 p-8 text-center">
        {isError ? (
          <TriangleAlert className="h-7 w-7 text-danger-600" aria-hidden="true" />
        ) : (
          <LoaderCircle className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
        )}
        <p className={isError ? 'text-sm font-medium text-danger-700' : 'text-sm text-muted'}>
          {message}
        </p>
        {isError && (onRetry || onSignOut) && (
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {onRetry && (
              <button className="btn-primary" onClick={onRetry} type="button">
                Retry
              </button>
            )}
            {onSignOut && (
              <button className="btn-secondary" onClick={onSignOut} type="button">
                Back to sign in
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
