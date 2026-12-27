import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERMISSIONS } from '../../auth/permissions.js'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import PermissionGate from '../../components/PermissionGate.jsx'
import DataTable from '../../components/ui/DataTable.jsx'
import ErrorMessage from '../../components/ui/ErrorMessage.jsx'
import FilterTabs from '../../components/ui/FilterTabs.jsx'
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import SearchBar from '../../components/ui/SearchBar.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { REQUEST_STATUSES, REQUEST_TYPE_LABELS, REQUEST_TYPES } from '../../lib/constants.js'
import { formatDateTime, formatDuration, getApprovalLabel } from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { getAllHodRequests } from '../../services/hodService.js'
import { updateRequestStatus } from '../../services/requestService.js'

const ITEMS_PER_PAGE = 10

export default function HodRequestsPage() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [statusFilter, setStatusFilter] = useState(REQUEST_STATUSES.PENDING_HOD)
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [decisionTarget, setDecisionTarget] = useState(null) // { request, approved }
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const data = await getAllHodRequests()
      setRequests(data)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load department requests.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  async function handleConfirmDecision() {
    if (!decisionTarget) return
    const { request, approved } = decisionTarget
    setIsSubmitting(true)
    setError('')
    setFeedback(null)

    try {
      const updated = await updateRequestStatus(request.req_id, approved)
      setDecisionTarget(null)
      setFeedback({
        type: approved ? 'success' : 'rejected',
        message: !approved
          ? `Request #${updated.req_id} rejected (${updated.req_status}).`
          : updated.req_status === REQUEST_STATUSES.PENDING_PRINCIPAL
            ? `Internship Request #${updated.req_id} approved and forwarded to Principal (${updated.req_status}).`
            : `Request #${updated.req_id} received final HOD approval (${updated.req_status}).`,
      })
      await loadRequests({ silent: true })
    } catch (decisionError) {
      setDecisionTarget(null)
      setError(getApiErrorMessage(decisionError, 'Unable to update request status.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Include only faculty-approved requests that reached the HOD workflow stage
  const hodRequests = useMemo(
    () =>
      requests.filter(
        (req) =>
          req.req_status === REQUEST_STATUSES.PENDING_HOD ||
          req.fac_approval === true ||
          req.hod_approval !== null,
      ),
    [requests],
  )

  const counts = useMemo(() => {
    const result = {
      ALL: hodRequests.length,
      [REQUEST_STATUSES.PENDING_HOD]: 0,
      [REQUEST_STATUSES.PENDING_PRINCIPAL]: 0,
      [REQUEST_STATUSES.APPROVED]: 0,
      [REQUEST_STATUSES.REJECTED]: 0,
    }
    for (const req of hodRequests) {
      if (result[req.req_status] !== undefined) {
        result[req.req_status] += 1
      }
    }
    return result
  }, [hodRequests])

  const tabs = useMemo(
    () => [
      { value: REQUEST_STATUSES.PENDING_HOD, label: 'Pending HOD', count: counts.PENDING_HOD },
      {
        value: REQUEST_STATUSES.PENDING_PRINCIPAL,
        label: 'Pending Principal',
        count: counts.PENDING_PRINCIPAL,
      },
      { value: REQUEST_STATUSES.APPROVED, label: 'Approved', count: counts.APPROVED },
      { value: REQUEST_STATUSES.REJECTED, label: 'Rejected', count: counts.REJECTED },
      { value: 'ALL', label: 'All', count: counts.ALL },
    ],
    [counts],
  )

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return hodRequests.filter((req) => {
      if (statusFilter !== 'ALL' && req.req_status !== statusFilter) return false
      if (typeFilter !== 'ALL' && req.req_type !== typeFilter) return false
      if (!query) return true
      const studentName = String(req.student_name ?? '').toLowerCase()
      const typeLabel = (REQUEST_TYPE_LABELS[req.req_type] ?? req.req_type).toLowerCase()
      return (
        String(req.req_id).includes(query) ||
        `#${req.req_id}`.includes(query) ||
        String(req.student_id).includes(query) ||
        String(req.fac_id).includes(query) ||
        studentName.includes(query) ||
        typeLabel.includes(query)
      )
    })
  }, [hodRequests, statusFilter, typeFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paginatedRequests = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredRequests.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredRequests, safePage])

  const columns = useMemo(
    () => [
      {
        key: 'req_id',
        label: 'Request ID',
        render: (row) => (
          <Link
            className="font-semibold text-brand-700 hover:underline"
            to={`/hod/requests/${row.req_id}`}
          >
            #{row.req_id}
          </Link>
        ),
      },
      {
        key: 'student',
        label: 'Student',
        render: (row) => (
          <div className="min-w-[140px]">
            <p className="font-medium text-foreground">
              {row.student_name ?? `Student #${row.student_id}`}
            </p>
            <p className="text-xs text-muted">ID: {row.student_id}</p>
          </div>
        ),
      },
      {
        key: 'class_scope',
        label: 'Dept / Section / Year',
        render: (row) => (
          <div className="min-w-[140px] text-xs">
            <p className="font-medium text-foreground">
              {row.dept_name ?? `Dept #${row.dept_id ?? user?.dept_id ?? '—'}`}
            </p>
            <p className="text-muted">
              Sec {row.section ?? '—'} · Year {row.academic_year ?? '—'}
            </p>
          </div>
        ),
      },
      {
        key: 'req_type',
        label: 'Request Type',
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <span className="font-medium text-foreground">
              {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
            </span>
            {row.req_type === 'INTERNSHIP' && (
              <span className="badge badge-brand text-[10px]">Principal Required</span>
            )}
          </div>
        ),
      },
      {
        key: 'duration',
        label: 'Permission Duration',
        render: (row) => (
          <div className="min-w-[190px]">
            <p className="text-xs font-medium text-foreground">
              {formatDateTime(row.from_datetime)}
            </p>
            <p className="text-xs text-muted">
              to {formatDateTime(row.to_datetime)} ·{' '}
              <span className="font-semibold text-foreground">
                {formatDuration(row.from_datetime, row.to_datetime)}
              </span>
            </p>
          </div>
        ),
      },
      {
        key: 'faculty_approval',
        label: 'Faculty Approval',
        render: (row) => (
          <div className="min-w-[120px]">
            <span
              className={
                row.fac_approval === true
                  ? 'badge badge-approved'
                  : row.fac_approval === false
                    ? 'badge badge-rejected'
                    : 'badge badge-neutral'
              }
            >
              {row.fac_approval === true && (
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              {row.fac_approval === false && (
                <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>{getApprovalLabel(row.fac_approval)}</span>
            </span>
            <p className="mt-1 text-xs text-muted">Faculty #{row.fac_id}</p>
          </div>
        ),
      },
      {
        key: 'req_status',
        label: 'Status',
        render: (row) => <StatusBadge showCode showIcon status={row.req_status} />,
      },
      {
        key: 'action',
        label: 'Actions',
        headerClassName: 'text-right',
        cellClassName: 'text-right whitespace-nowrap',
        render: (row) => (
          <div className="inline-flex items-center justify-end gap-1.5">
            {row.req_status === REQUEST_STATUSES.PENDING_HOD && (
              <PermissionGate permission={PERMISSIONS.HOD_REVIEW_REQUEST}>
                <button
                  className="btn-primary px-2.5 py-1.5 text-xs"
                  disabled={isSubmitting}
                  onClick={() => setDecisionTarget({ request: row, approved: true })}
                  type="button"
                >
                  {row.req_type === 'INTERNSHIP' ? 'Forward' : 'Approve'}
                </button>
                <button
                  className="btn-danger px-2.5 py-1.5 text-xs"
                  disabled={isSubmitting}
                  onClick={() => setDecisionTarget({ request: row, approved: false })}
                  type="button"
                >
                  Reject
                </button>
              </PermissionGate>
            )}
            <Link
              className="dashboard-link px-2 py-1.5 text-xs"
              to={`/hod/requests/${row.req_id}`}
            >
              Details
            </Link>
          </div>
        ),
      },
    ],
    [user?.dept_id, isSubmitting],
  )

  const targetIsInternship = decisionTarget?.request?.req_type === 'INTERNSHIP'

  return (
    <div className="space-y-6">
      <DashboardWelcome
        badge={`Department ID: ${user?.dept_id ?? '—'}`}
        title="Department Requests"
        description="Review faculty-approved permission requests across your department."
        action={
          <button
            className="btn-secondary"
            disabled={isLoading || isRefreshing}
            onClick={() => loadRequests({ silent: true })}
            type="button"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        }
      />

      {error && <ErrorMessage message={error} onRetry={() => loadRequests()} />}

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

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs
          activeTab={statusFilter}
          ariaLabel="Filter department requests by status"
          onChange={(tab) => {
            setStatusFilter(tab)
            setPage(1)
          }}
          tabs={tabs}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Filter by request type"
            className="form-input w-full sm:w-auto"
            onChange={(event) => {
              setTypeFilter(event.target.value)
              setPage(1)
            }}
            value={typeFilter}
          >
            <option value="ALL">All Types</option>
            {REQUEST_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <SearchBar
            id="hod-request-search"
            onChange={(value) => {
              setSearchQuery(value)
              setPage(1)
            }}
            placeholder="Search ID, student, or faculty…"
            value={searchQuery}
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingIndicator message="Loading department requests…" />
      ) : (
        <>
          <DataTable
            columns={columns}
            emptyDescription={
              statusFilter === REQUEST_STATUSES.PENDING_HOD
                ? 'There are no faculty-approved requests awaiting HOD review right now.'
                : 'No requests match the selected status, type, or search filter.'
            }
            emptyTitle="No matching requests"
            rowKey={(row) => row.req_id}
            rows={paginatedRequests}
          />
          <Pagination onPageChange={setPage} page={safePage} totalPages={totalPages} />
        </>
      )}

      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel={
          !decisionTarget?.approved
            ? 'Reject Request'
            : targetIsInternship
              ? 'Approve & Forward'
              : 'Final Approve'
        }
        isBusy={isSubmitting}
        message={
          !decisionTarget?.approved
            ? `Reject Request #${decisionTarget?.request?.req_id}? Its status will be updated to REJECTED.`
            : targetIsInternship
              ? `Approve Internship Request #${decisionTarget?.request?.req_id}? It will be forwarded to the Principal (status: PENDING_PRINCIPAL).`
              : `Approve Request #${decisionTarget?.request?.req_id}? It will receive final approval (status: APPROVED).`
        }
        onCancel={() => !isSubmitting && setDecisionTarget(null)}
        onConfirm={handleConfirmDecision}
        open={Boolean(decisionTarget)}
        title={
          !decisionTarget?.approved
            ? 'Confirm HOD Rejection'
            : targetIsInternship
              ? 'Confirm Forward to Principal'
              : 'Confirm Final Approval'
        }
        variant={decisionTarget?.approved ? 'primary' : 'danger'}
      />
    </div>
  )
}
