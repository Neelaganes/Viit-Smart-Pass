import { Link } from 'react-router-dom'

export default function NotFoundPage({ withinDashboard = false }) {
  const content = (
    <div className="dashboard-card mx-auto w-full max-w-md p-8 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-bold text-foreground">Page not found</h1>
      <p className="mt-2 text-sm text-muted">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link className="btn-primary mt-6" to="/">
        Go to portal home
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
