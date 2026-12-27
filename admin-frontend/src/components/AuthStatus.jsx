import { Link } from 'react-router-dom'

export default function AuthStatus({ message, isError = false }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p
        className={isError ? 'text-sm text-red-700' : 'text-sm text-muted'}
        role={isError ? 'alert' : 'status'}
      >
        {message}
      </p>
      {isError && (
        <Link
          className="dashboard-link mt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          to="/login"
        >
          Go to sign in
        </Link>
      )}
    </main>
  )
}
