import { Link } from 'react-router-dom'

export default function AdminModulePage({ title, description }) {
  return (
    <section className="dashboard-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">
        Management module
      </p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
      <Link
        className="dashboard-link mt-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        to="/admin"
      >
        Back to overview
      </Link>
    </section>
  )
}
