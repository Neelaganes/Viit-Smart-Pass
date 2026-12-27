import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import PermissionRequestForm from '../../components/PermissionRequestForm.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { REQUEST_TYPE_LABELS } from '../../lib/constants.js'
import { formatDateTime, formatDuration } from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { createPermissionRequest } from '../../services/requestService.js'

export default function CreateRequestPage() {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createdRequest, setCreatedRequest] = useState(null)

  async function handleSubmit(payload) {
    setSubmitError('')
    setIsSubmitting(true)

    try {
      const created = await createPermissionRequest(payload)
      setCreatedRequest(created)
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'Unable to submit permission request.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (createdRequest) {
    return (
      <div className="space-y-6">
        <DashboardWelcome
          title="Request Submitted"
          description="Your permission request has been forwarded to your assigned faculty for review."
        />

        <div className="dashboard-card max-w-2xl p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Request #{createdRequest.req_id} created
              </h2>
              <p className="mt-1 text-sm text-muted">
                You can track its progress from your requests page.
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Type</dt>
              <dd className="mt-1 text-sm font-semibold text-foreground">
                {REQUEST_TYPE_LABELS[createdRequest.req_type] ?? createdRequest.req_type}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Status</dt>
              <dd className="mt-1">
                <StatusBadge showCode showIcon status={createdRequest.req_status} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">From</dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatDateTime(createdRequest.from_datetime)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">To</dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatDateTime(createdRequest.to_datetime)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Duration</dt>
              <dd className="mt-1 text-sm font-medium text-foreground">
                {formatDuration(createdRequest.from_datetime, createdRequest.to_datetime)}
              </dd>
            </div>
            {createdRequest.reason && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Reason / Details
                </dt>
                <dd className="mt-1 whitespace-pre-wrap rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground">
                  {createdRequest.reason}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn-primary" to={`/student/requests/${createdRequest.req_id}`}>
              Track Request Status
            </Link>
            <button
              className="btn-secondary"
              onClick={() => setCreatedRequest(null)}
              type="button"
            >
              Create Another Request
            </button>
            <Link className="dashboard-link" to="/student/requests">
              View My Requests
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
          to="/student"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>
        <DashboardWelcome
          title="Create Permission Request"
          description="Select a permission type and time window to submit a request to your assigned faculty."
        />
      </div>

      <PermissionRequestForm
        isSubmitting={isSubmitting}
        onCancel={() => navigate('/student')}
        onClearError={() => submitError && setSubmitError('')}
        onSubmit={handleSubmit}
        submitError={submitError}
      />
    </div>
  )
}
