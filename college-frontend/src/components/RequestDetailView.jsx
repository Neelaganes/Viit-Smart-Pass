import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { REQUEST_STATUSES, REQUEST_TYPE_LABELS } from '../lib/constants.js'
import { formatDateTime, formatDuration, getApprovalLabel } from '../lib/formatters.js'
import { normalizeApiError } from '../services/api.js'
import { getRequestById } from '../services/requestService.js'
import ApprovalProgress from './ApprovalProgress.jsx'
import DashboardWelcome from './DashboardWelcome.jsx'
import ErrorMessage from './ui/ErrorMessage.jsx'
import LoadingIndicator from './ui/LoadingIndicator.jsx'
import StatusBadge from './ui/StatusBadge.jsx'

function getStatusBanner(request) {
  if (!request) return null
  const { req_status: status, fac_approval: fac, hod_approval: hod, principal_approval: principal } =
    request

  if (status === REQUEST_STATUSES.APPROVED) {
    const now = Date.now()
    const start = new Date(request.from_datetime).getTime()
    const end = new Date(request.to_datetime).getTime()
    let validityNote = 'This permission has been granted.'
    if (now >= start && now <= end) {
      validityNote = 'This permission is currently active right now.'
    } else if (now < start) {
      validityNote = 'This permission is approved and will become active at the start time.'
    } else if (now > end) {
      validityNote = 'This approved permission window has ended.'
    }
    return {
      wrapper: 'border-success-200 bg-success-50 text-success-700',
      icon: CheckCircle2,
      title: 'Approved',
      description: validityNote,
    }
  }

  if (status === REQUEST_STATUSES.REJECTED) {
    let rejectedBy = 'an approver'
    if (fac === false) rejectedBy = 'Faculty'
    else if (hod === false) rejectedBy = 'HOD'
    else if (principal === false) rejectedBy = 'Principal'
    return {
      wrapper: 'border-danger-200 bg-danger-50 text-danger-700',
      icon: XCircle,
      title: 'Rejected',
      description: `This request was rejected by ${rejectedBy}.`,
    }
  }

  const stageDescriptions = {
    [REQUEST_STATUSES.PENDING_FACULTY]: 'Waiting for assigned Faculty review.',
    [REQUEST_STATUSES.PENDING_HOD]: 'Approved by Faculty and waiting for HOD review.',
    [REQUEST_STATUSES.PENDING_PRINCIPAL]:
      'Approved by Faculty and HOD. Waiting for Principal final review (Internship).',
  }

  return {
    wrapper: 'border-warning-200 bg-warning-50 text-warning-700',
    icon: Clock,
    title: 'Pending Review',
    description: stageDescriptions[status] ?? 'This request is currently under review.',
  }
}

export default function RequestDetailView({
  requestId,
  backTo,
  backLabel = 'Back',
  description = 'Complete permission request details and stage-by-stage approval status.',
  fallbackDeptId,
  renderActions,
}) {
  const [request, setRequest] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [feedback, setFeedback] = useState(null)

  const isValidId = /^\d+$/.test(String(requestId ?? '')) && Number(requestId) > 0

  const loadRequest = useCallback(async () => {
    if (!isValidId) {
      setRequest(null)
      setApiError({
        isNotFound: true,
        isForbidden: false,
        message: 'Invalid request ID. Please provide a valid numeric request ID.',
      })
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setApiError(null)
    try {
      const data = await getRequestById(requestId)
      setRequest(data)
    } catch (error) {
      setRequest(null)
      setApiError(normalizeApiError(error, 'Unable to load request details.'))
    } finally {
      setIsLoading(false)
    }
  }, [requestId, isValidId])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  const banner = useMemo(() => getStatusBanner(request), [request])
  const isInternship = request?.req_type === 'INTERNSHIP'

  const handleActionError = useCallback((error) => {
    setApiError(normalizeApiError(error, 'Unable to update request status.'))
  }, [])

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backTo && (
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
            to={backTo}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        )}
        <DashboardWelcome
          title={`Request #${requestId}`}
          description={description}
          action={
            isValidId && (
              <button
                className="btn-secondary"
                disabled={isLoading}
                onClick={loadRequest}
                type="button"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            )
          }
        />
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-success-200 bg-success-50 text-success-700'
              : 'border-danger-200 bg-danger-50 text-danger-700'
          }`}
          role="status"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {isLoading ? (
        <LoadingIndicator message="Loading request details…" />
      ) : apiError?.isForbidden ? (
        <div className="dashboard-card flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger-50 text-danger-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-danger-700">
            403 · Access Denied
          </p>
          <h2 className="mt-2 text-lg font-semibold text-foreground">
            Not authorized to view this request
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted">
            {apiError.message || 'You do not have permission to access this permission request.'}
          </p>
          {backTo && (
            <Link className="btn-primary mt-6" to={backTo}>
              {backLabel}
            </Link>
          )}
        </div>
      ) : apiError?.isNotFound ? (
        <div className="dashboard-card flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-subtle text-muted">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-muted">
            404 · Not Found
          </p>
          <h2 className="mt-2 text-lg font-semibold text-foreground">Request not found</h2>
          <p className="mt-1 max-w-md text-sm text-muted">{apiError.message}</p>
          {backTo && (
            <Link className="btn-primary mt-6" to={backTo}>
              {backLabel}
            </Link>
          )}
        </div>
      ) : (
        <>
          {apiError && <ErrorMessage message={apiError.message} onRetry={loadRequest} />}

          {request && (
            <>
              {renderActions?.({
                request,
                onRequestUpdated: setRequest,
                onError: handleActionError,
                onFeedback: setFeedback,
                clearError: () => setApiError(null),
              })}

              {banner && (
                <div className={`flex items-start gap-3 rounded-2xl border p-5 ${banner.wrapper}`}>
                  <banner.icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {banner.title}{' '}
                      <span className="ml-1 font-mono text-xs font-medium opacity-80">
                        ({request.req_status})
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm opacity-90">{banner.description}</p>
                  </div>
                </div>
              )}

              <section className="dashboard-card p-6">
                <h2 className="text-base font-semibold text-foreground">
                  Approval Workflow Progress
                </h2>
                <p className="mt-1 text-xs text-muted">
                  {isInternship
                    ? 'Internship requests require Faculty, HOD, and Principal approvals.'
                    : 'Standard permission requests require Faculty and HOD approvals.'}
                </p>
                <div className="mt-5">
                  <ApprovalProgress request={request} />
                </div>
              </section>

              <section className="dashboard-card p-6">
                <h2 className="text-base font-semibold text-foreground">Request Details</h2>
                <dl className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Request ID
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      #{request.req_id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Student
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      {request.student_name ?? `Student #${request.student_id}`}
                      <span className="ml-1.5 text-xs font-normal text-muted">
                        (ID: {request.student_id})
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Department / Class
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {request.dept_name ??
                        `Dept #${request.dept_id ?? fallbackDeptId ?? '—'}`}{' '}
                      · Sec {request.section ?? '—'} · Year {request.academic_year ?? '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Request Type
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                      <span>{REQUEST_TYPE_LABELS[request.req_type] ?? request.req_type}</span>
                      {isInternship && (
                        <span className="badge badge-brand text-[10px]">Principal Required</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Current Status
                    </dt>
                    <dd className="mt-1">
                      <StatusBadge showCode showIcon status={request.req_status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Assigned Faculty ID
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">{request.fac_id}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">From</dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {formatDateTime(request.from_datetime)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">To</dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {formatDateTime(request.to_datetime)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Duration
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      {formatDuration(request.from_datetime, request.to_datetime)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Submitted On
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {formatDateTime(request.created_at)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Last Updated
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {formatDateTime(request.updated_at)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Reason / Request Details
                    </dt>
                    <dd className="mt-1 whitespace-pre-wrap rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-foreground">
                      {request.reason?.trim() || (
                        <span className="text-muted">No reason provided.</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="dashboard-card p-6">
                <h2 className="text-base font-semibold text-foreground">Stage Decisions</h2>
                <dl className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Faculty Approval
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      {getApprovalLabel(request.fac_approval)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      HOD Approval
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      {request.fac_approval === false
                        ? 'Not reached'
                        : getApprovalLabel(request.hod_approval)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Principal Approval
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      {!isInternship
                        ? 'Not required'
                        : request.fac_approval === false || request.hod_approval === false
                          ? 'Not reached'
                          : getApprovalLabel(request.principal_approval)}
                    </dd>
                  </div>
                </dl>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
