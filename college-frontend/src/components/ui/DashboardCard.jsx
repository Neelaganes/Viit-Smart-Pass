const TONE_CLASSES = {
  none: {
    card: '',
    icon: 'bg-brand-50 text-brand-700',
  },
  primary: {
    card: 'kpi-accent-primary',
    icon: 'bg-brand-50 text-brand-700',
  },
  warning: {
    card: 'kpi-accent-warning',
    icon: 'bg-warning-50 text-warning-700',
  },
  success: {
    card: 'kpi-accent-success',
    icon: 'bg-success-50 text-success-700',
  },
  danger: {
    card: 'kpi-accent-danger',
    icon: 'bg-danger-50 text-danger-700',
  },
  info: {
    card: 'kpi-accent-info',
    icon: 'bg-info-50 text-info-700',
  },
}

export default function DashboardCard({
  title,
  value,
  description,
  icon: Icon,
  tone = 'none',
  children,
  className = '',
}) {
  const toneStyle = TONE_CLASSES[tone] ?? TONE_CLASSES.none

  return (
    <div className={`dashboard-card p-5 ${toneStyle.card} ${className}`}>
      {(title || Icon) && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                {title}
              </p>
            )}
            {value !== undefined && (
              <p className="mt-2.5 text-3xl font-bold tabular-nums text-foreground">
                {value}
              </p>
            )}
          </div>
          {Icon && (
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneStyle.icon}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>
      )}
      {description && <p className="mt-2 text-xs leading-relaxed text-muted">{description}</p>}
      {children}
    </div>
  )
}
