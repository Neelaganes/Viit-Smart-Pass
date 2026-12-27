import { AlertCircle } from 'lucide-react'

export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700"
      role="alert"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button className="btn-secondary px-3 py-1.5 text-xs" onClick={onRetry} type="button">
          Retry
        </button>
      )}
    </div>
  )
}
