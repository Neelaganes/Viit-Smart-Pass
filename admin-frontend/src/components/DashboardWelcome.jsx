export default function DashboardWelcome({ role }) {
  return (
    <section className="dashboard-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700 sm:text-sm">
        Dashboard
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {role} dashboard
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
        Your {role.toLowerCase()} workspace is ready for development.
      </p>
    </section>
  )
}
