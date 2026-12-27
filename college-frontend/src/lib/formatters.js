export function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatDuration(fromIso, toIso) {
  if (!fromIso || !toIso) return '—'
  const start = new Date(fromIso).getTime()
  const end = new Date(toIso).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return '—'

  const totalMinutes = Math.round((end - start) / 60_000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60

  const parts = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0 && days === 0) parts.push(`${minutes}m`)
  return parts.join(' ') || '0m'
}

export function toTimezoneIsoString(localDateTimeValue) {
  if (!localDateTimeValue) return ''
  const date = new Date(localDateTimeValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString()
}

export function getApprovalLabel(value) {
  if (value === true) return 'Approved'
  if (value === false) return 'Rejected'
  return 'Pending'
}

export function isPermissionCurrentlyValid(request, nowMs = Date.now()) {
  if (!request || request.req_status !== 'APPROVED') return false
  const start = new Date(request.from_datetime).getTime()
  const end = new Date(request.to_datetime).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return false
  return start <= nowMs && nowMs <= end
}

export function getInitials(name, fallback = 'U') {
  if (!name || typeof name !== 'string') return fallback
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return fallback
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatTimeRemaining(toIso, nowMs = Date.now()) {
  const end = new Date(toIso).getTime()
  if (Number.isNaN(end)) return '—'
  const diffMs = end - nowMs
  if (diffMs <= 0) return 'Expired'

  const totalMinutes = Math.ceil(diffMs / 60_000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60

  const parts = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0 && days === 0) parts.push(`${minutes}m`)
  return `${parts.join(' ')} left`
}
