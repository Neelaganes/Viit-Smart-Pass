import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../services/api.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import {
  approvePrincipalRequest,
  getPrincipalRequest,
  rejectPrincipalRequest,
} from '../services/principalService.js'

function formatDateTime(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value || 'Not specified'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function ApprovalState({ label, value }) {
  const status = value === true ? 'Approved' : value === false ? 'Rejected' : 'Pending'

  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-medium text-foreground">{status}</dd>
    </div>
  )
}

export default function PrincipalRequestDetailPage() {
  const { requestId } = useParams()
  const [request, setRequest] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [decision, setDecision] = useState(null)
  const [decisionError, setDecisionError] = useState('')
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false)

  useEffect(() => {
    let isMounted = true

    getPrincipalRequest(requestId)
      .then((data) => {
        if (isMounted) {
          setRequest(data)
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(getApiErrorMessage(requestError, 'Unable to load this request.'))
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [requestId])

  async function confirmDecision() {
    if (!decision) {
      return
    }

    setDecisionError('')
    setIsSubmittingDecision(true)

    const approved = decision === 'approve'

    try {
      const updated = approved
        ? await approvePrincipalRequest(requestId)
        : await rejectPrincipalRequest(requestId)

      setRequest((currentRequest) => ({
        ...currentRequest,
        ...updated,
      }))
      setDecision(null)
    } catch (decisionRequestError) {
      setDecisionError(
        getApiErrorMessage(decisionRequestError, `Unable to ${decision} this request.`),
      )
    } finally {
      setIsSubmittingDecision(false)
    }
  }

  if (isLoading) {
    return <LoadingIndicator message="Loading request details…" />
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorMessage className="dashboard-card p-5" message={error} />
        <Link className="font-semibold text-brand-700 hover:underline" to="/principal/requests">
          Back to requests
        </Link>
      </div>
    )
  }

  const student = request.student ?? request
  const studentName = request.student_name ?? student.name
  const departmentName =
    request.dept_name ??
    request.department_name ??
    student.dept_name ??
    student.department_name ??
    student.department?.dept_name
  const section = request.section ?? student.section
  const academicYear = request.academic_year ?? student.academic_year

  return (
    <div className="space-y-6">
      <Link className="font-semibold text-brand-700 hover:underline" to="/principal/requests">
        ← Back to requests
      </Link>
      <header>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-brand-700">Internship request</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              Request #{request.req_id ?? requestId}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {request.req_status?.replaceAll('_', ' ')}
            </p>
          </div>
          {request.req_status === 'PENDING_PRINCIPAL' && (
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                onClick={() => {
                  setDecisionError('')
                  setDecision('approve')
                }}
                type="button"
              >
                Approve
              </button>
              <button
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                onClick={() => {
                  setDecisionError('')
                  setDecision('reject')
                }}
                type="button"
              >
                Reject
              </button>
            </div>
          )}
        </div>
      </header>

      <section className="dashboard-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">Student details</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">Name</dt>
            <dd className="mt-1 font-medium text-foreground">
              {studentName || `Student #${request.student_id}`}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Student ID</dt>
            <dd className="mt-1 font-medium text-foreground">{request.student_id ?? student.student_id}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Department</dt>
            <dd className="mt-1 font-medium text-foreground">
              {departmentName || request.dept_id || student.dept_id || 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Section</dt>
            <dd className="mt-1 font-medium text-foreground">{section || 'Not provided'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Academic year</dt>
            <dd className="mt-1 font-medium text-foreground">
              {academicYear || 'Not provided'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="dashboard-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">Internship information</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">Request type</dt>
            <dd className="mt-1 font-medium text-foreground">{request.req_type}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">From</dt>
            <dd className="mt-1 font-medium text-foreground">
              {formatDateTime(request.from_datetime)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">To</dt>
            <dd className="mt-1 font-medium text-foreground">
              {formatDateTime(request.to_datetime)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Submitted</dt>
            <dd className="mt-1 font-medium text-foreground">
              {formatDateTime(request.created_at)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Faculty ID</dt>
            <dd className="mt-1 font-medium text-foreground">
              {request.fac_id ?? 'Not provided'}
            </dd>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-sm text-muted">Reason / Request Details</dt>
            <dd className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground">
              {request.reason?.trim() || (
                <span className="text-muted">No reason provided.</span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className="dashboard-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">Approval workflow</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          <ApprovalState label="Faculty" value={request.fac_approval} />
          <ApprovalState label="HOD" value={request.hod_approval} />
          <ApprovalState label="Principal" value={request.principal_approval} />
        </dl>
      </section>
      {decision && (
        <ConfirmDialog
          confirmLabel={decision === 'approve' ? 'Approve request' : 'Reject request'}
          error={decisionError}
          isDestructive={decision === 'reject'}
          isLoading={isSubmittingDecision}
          message={
            decision === 'approve'
              ? 'Approve this internship request? The decision will be recorded.'
              : 'Reject this internship request? The decision will be recorded.'
          }
          onCancel={() => setDecision(null)}
          onConfirm={confirmDecision}
          title={decision === 'approve' ? 'Confirm approval' : 'Confirm rejection'}
        />
      )}
    </div>
  )
}
