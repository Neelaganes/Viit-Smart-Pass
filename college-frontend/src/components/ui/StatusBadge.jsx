import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { REQUEST_STATUS_BADGE_CLASS, REQUEST_STATUS_LABELS, REQUEST_STATUSES } from '../../lib/constants.js'

function getStatusIcon(status) {
  if (status === REQUEST_STATUSES.APPROVED) return CheckCircle2
  if (status === REQUEST_STATUSES.REJECTED) return XCircle
  return Clock
}

export default function StatusBadge({ status, showCode = false, showIcon = false }) {
  const badgeClass = REQUEST_STATUS_BADGE_CLASS[status] ?? 'badge-neutral'
  const label = REQUEST_STATUS_LABELS[status] ?? status ?? 'Unknown'
  const Icon = getStatusIcon(status)

  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <span className={`badge ${badgeClass}`}>
        {showIcon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
        <span>{label}</span>
      </span>
      {showCode && status && (
        <span className="font-mono text-[10px] text-muted">{status}</span>
      )}
    </span>
  )
}
