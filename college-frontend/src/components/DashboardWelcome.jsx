export default function DashboardWelcome({
  title,
  description,
  badge,
  badgeTone = 'brand',
  action,
}) {
  const badgeClass =
    badgeTone === 'accent'
      ? 'badge-accent'
      : badgeTone === 'warning'
        ? 'badge-pending'
        : badgeTone === 'success'
          ? 'badge-approved'
          : 'badge-brand'

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {badge && <span className={`badge ${badgeClass} mb-2.5`}>{badge}</span>}
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl lg:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}
