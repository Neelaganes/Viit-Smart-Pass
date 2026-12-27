import { useEffect, useRef } from 'react'

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  isDestructive = false,
  isLoading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const cancelButtonRef = useRef(null)

  useEffect(() => {
    cancelButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isLoading) {
        onCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isLoading, onCancel])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <section
        aria-describedby="confirm-dialog-message"
        aria-labelledby="confirm-dialog-title"
        aria-modal="true"
        className="dashboard-card w-full max-w-md p-6 shadow-xl"
        role="alertdialog"
      >
        <h2 className="text-lg font-semibold text-foreground" id="confirm-dialog-title">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted" id="confirm-dialog-message">
          {message}
        </p>
        {error && (
          <p className="mt-4 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-brand-50 disabled:opacity-60"
            disabled={isLoading}
            onClick={onCancel}
            ref={cancelButtonRef}
            type="button"
          >
            Cancel
          </button>
          <button
            className={
              isDestructive
                ? 'rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60'
                : 'rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60'
            }
            disabled={isLoading}
            onClick={onConfirm}
            type="button"
          >
            {isLoading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
