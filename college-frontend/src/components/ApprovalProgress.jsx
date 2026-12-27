import { CheckCircle2, Clock, CircleDashed, XCircle } from 'lucide-react'

function getStageState(stageKey, request) {
  const { req_status: status, fac_approval: fac, hod_approval: hod, principal_approval: principal } =
    request

  if (stageKey === 'FACULTY') {
    if (fac === true) return 'approved'
    if (fac === false) return 'rejected'
    if (status === 'PENDING_FACULTY') return 'current'
    return 'waiting'
  }

  if (stageKey === 'HOD') {
    if (hod === true) return 'approved'
    if (hod === false) return 'rejected'
    if (status === 'PENDING_HOD') return 'current'
    if (fac === false) return 'skipped'
    return 'waiting'
  }

  if (stageKey === 'PRINCIPAL') {
    if (principal === true) return 'approved'
    if (principal === false) return 'rejected'
    if (status === 'PENDING_PRINCIPAL') return 'current'
    if (fac === false || hod === false) return 'skipped'
    return 'waiting'
  }

  return 'waiting'
}

const STATE_STYLES = {
  approved: {
    pill: 'bg-success-50 text-success-700 border-success-200',
    icon: CheckCircle2,
    label: 'Approved',
  },
  rejected: {
    pill: 'bg-danger-50 text-danger-700 border-danger-200',
    icon: XCircle,
    label: 'Rejected',
  },
  current: {
    pill: 'bg-warning-50 text-warning-700 border-warning-200',
    icon: Clock,
    label: 'In review',
  },
  waiting: {
    pill: 'bg-surface-subtle text-muted border-border',
    icon: CircleDashed,
    label: 'Waiting',
  },
  skipped: {
    pill: 'bg-surface-subtle text-muted/70 border-border line-through',
    icon: CircleDashed,
    label: 'Not reached',
  },
}

export default function ApprovalProgress({ request, compact = false }) {
  const isInternship = request?.req_type === 'INTERNSHIP'
  const stages = [
    { key: 'FACULTY', label: 'Faculty' },
    { key: 'HOD', label: 'HOD' },
    ...(isInternship ? [{ key: 'PRINCIPAL', label: 'Principal' }] : []),
  ]

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1" aria-label="Approval progress">
        {stages.map((stage, index) => {
          const state = getStageState(stage.key, request)
          const style = STATE_STYLES[state]
          const Icon = style.icon
          return (
            <div className="flex items-center gap-1" key={stage.key}>
              {index > 0 && <span className="text-xs text-muted/60">→</span>}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${style.pill}`}
                title={`${stage.label}: ${style.label}`}
              >
                <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{stage.label}</span>
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-2" aria-label="Approval progress">
      {stages.map((stage, index) => {
        const state = getStageState(stage.key, request)
        const style = STATE_STYLES[state]
        const Icon = style.icon
        return (
          <li className="flex items-center gap-2" key={stage.key}>
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${style.pill}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold leading-tight">{stage.label}</p>
                <p className="text-[11px] opacity-90">{style.label}</p>
              </div>
            </div>
            {index < stages.length - 1 && (
              <span className="hidden text-sm text-muted/60 sm:inline" aria-hidden="true">
                →
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
