import { LoaderCircle } from 'lucide-react'

export default function LoadingIndicator({ message = 'Loading…' }) {
  return (
    <div className="dashboard-card flex items-center justify-center gap-2.5 px-6 py-12 text-sm text-muted">
      <LoaderCircle className="h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}
