import { Link } from 'react-router-dom'

export default function NotFoundPage({ withinDashboard = false }) {
  const content = (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Page not found</h1>
      <Link
        className="dashboard-link mt-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        to="/"
      >
        Return to portal
      </Link>
    </>
  )

  if (withinDashboard) {
    return <section className="py-8">{content}</section>
  }

  return <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">{content}</main>
}
