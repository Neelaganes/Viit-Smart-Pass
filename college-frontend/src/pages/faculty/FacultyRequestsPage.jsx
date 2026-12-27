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
import { REQUEST_STATUSES, REQUEST_TYPE_LABELS } from '../../lib/constants.js'
import { formatDateTime, formatDuration } from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { getAllFacultyRequests } from '../../services/facultyService.js'
import { updateRequestStatus } from '../../services/requestService.js'

const ITEMS_PER_PAGE = 10

const FILTER_KEYS = Object.freeze({
  ALL: 'ALL',
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
})

export default function FacultyRequestsPage() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [activeTab, setActiveTab] = useState(FILTER_KEYS.PENDING)
  const [selectedSection, setSelectedSection] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [decisionTarget, setDecisionTarget] = useState(null) // { request, approved }
  const [isSubmitting, setIsSubmitting] = useState(false)

  const assignedSections = useMemo(() => user?.assigned_sections ?? [], [user?.assigned_sections])

  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const data = await getAllFacultyRequests()
      setRequests(data)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load assigned section requests.'))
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
        message: approved
          ? `Request #${updated.req_id} approved and forwarded to HOD (${updated.req_status}).`
          : `Request #${updated.req_id} rejected (${updated.req_status}).`,
      })
      await loadRequests({ silent: true })
    } catch (decisionError) {
      setDecisionTarget(null)
      setError(getApiErrorMessage(decisionError, 'Unable to update request status.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Defensively ensure only requests belonging to assigned sections are displayed when section is present
  const scopedRequests = useMemo(() => {
    if (assignedSections.length === 0) return requests
    const allowedSet = new Set(assignedSections.map((s) => s.toUpperCase()))
    return requests.filter((req) => {
      if (!req.section) return true
      return allowedSet.has(String(req.section).toUpperCase())
    })
  }, [requests, assignedSections])

  const counts = useMemo(() => {
    const result = {
      [FILTER_KEYS.ALL]: scopedRequests.length,
      [FILTER_KEYS.PENDING]: 0,
      [FILTER_KEYS.APPROVED]: 0,
      [FILTER_KEYS.REJECTED]: 0,
    }
    for (const req of scopedRequests) {
      if (req.req_status === REQUEST_STATUSES.PENDING_FACULTY) {
        result[FILTER_KEYS.PENDING] += 1
      } else if (req.fac_approval === true) {
        result[FILTER_KEYS.APPROVED] += 1
      } else if (req.fac_approval === false) {
        result[FILTER_KEYS.REJECTED] += 1
      }
    }
    return result
  }, [scopedRequests])

  const tabs = useMemo(
    () => [
      { value: FILTER_KEYS.PENDING, label: 'Pending', count: counts[FILTER_KEYS.PENDING] },
      { value: FILTER_KEYS.APPROVED, label: 'Approved', count: counts[FILTER_KEYS.APPROVED] },
      { value: FILTER_KEYS.REJECTED, label: 'Rejected', count: counts[FILTER_KEYS.REJECTED] },
      { value: FILTER_KEYS.ALL, label: 'All', count: counts[FILTER_KEYS.ALL] },
    ],
    [counts],
  )

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return scopedRequests.filter((req) => {
      if (activeTab === FILTER_KEYS.PENDING && req.req_status !== REQUEST_STATUSES.PENDING_FACULTY) {
        return false
      }
      if (activeTab === FILTER_KEYS.APPROVED && req.fac_approval !== true) {
        return false
      }
      if (activeTab === FILTER_KEYS.REJECTED && req.fac_approval !== false) {
        return false
      }
      if (
        selectedSection !== 'ALL' &&
        req.section &&
        String(req.section).toUpperCase() !== selectedSection.toUpperCase()
      ) {
        return false
      }
      if (!query) return true
      const typeLabel = (REQUEST_TYPE_LABELS[req.req_type] ?? req.req_type).toLowerCase()
      const studentName = String(req.student_name ?? '').toLowerCase()
      return (
        String(req.req_id).includes(query) ||
        `#${req.req_id}`.includes(query) ||
        String(req.student_id).includes(query) ||
        studentName.includes(query) ||
        typeLabel.includes(query) ||
        String(req.req_type).toLowerCase().includes(query)
      )
    })
  }, [scopedRequests, activeTab, selectedSection, searchQuery])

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
            to={`/faculty/requests/${row.req_id}`}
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
        label: 'Type',
        render: (row) => (
          <span className="font-medium text-foreground">
            {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
          </span>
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
            {row.req_status === REQUEST_STATUSES.PENDING_FACULTY && (
              <PermissionGate permission={PERMISSIONS.FACULTY_REVIEW_REQUEST}>
                <button
                  className="btn-primary px-2.5 py-1.5 text-xs"
                  disabled={isSubmitting}
                  onClick={() => setDecisionTarget({ request: row, approved: true })}
                  type="button"
                >
                  Approve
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
              to={`/faculty/requests/${row.req_id}`}
            >
              Details
            </Link>
          </div>
        ),
      },
    ],
    [user?.dept_id, isSubmitting],
  )

  return (
    <div className="space-y-6">
      <DashboardWelcome
        badge={
          assignedSections.length > 0
            ? `Sections: ${assignedSections.join(', ')}`
            : 'No sections assigned'
        }
        title="Assigned Section Requests"
        description="Review permission requests submitted by students in your assigned sections."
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

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          activeTab={activeTab}
          ariaLabel="Filter faculty requests"
          onChange={(tab) => {
            setActiveTab(tab)
            setPage(1)
          }}
          tabs={tabs}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {assignedSections.length > 1 && (
            <select
              aria-label="Filter by assigned section"
              className="form-input w-full sm:w-auto"
              onChange={(event) => {
                setSelectedSection(event.target.value)
                setPage(1)
              }}
              value={selectedSection}
            >
              <option value="ALL">All Sections</option>
              {assignedSections.map((section) => (
                <option key={section} value={section}>
                  Section {section}
                </option>
              ))}
            </select>
          )}
          <SearchBar
            id="faculty-request-search"
            onChange={(value) => {
              setSearchQuery(value)
              setPage(1)
            }}
            placeholder="Search ID, student, or type…"
            value={searchQuery}
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingIndicator message="Loading section requests…" />
      ) : (
        <>
          <DataTable
            columns={columns}
            emptyDescription={
              activeTab === FILTER_KEYS.PENDING
                ? 'There are no pending permission requests awaiting your review.'
                : 'No requests match the selected filters.'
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
        confirmLabel={decisionTarget?.approved ? 'Approve & Forward' : 'Reject Request'}
        isBusy={isSubmitting}
        message={
          decisionTarget?.approved
            ? `Approve Request #${decisionTarget.request.req_id} and forward it to the HOD (status will change to PENDING_HOD)?`
            : `Reject Request #${decisionTarget?.request?.req_id}? Its status will be updated to REJECTED.`
        }
        onCancel={() => !isSubmitting && setDecisionTarget(null)}
        onConfirm={handleConfirmDecision}
        open={Boolean(decisionTarget)}
        title={decisionTarget?.approved ? 'Confirm Faculty Approval' : 'Confirm Rejection'}
        variant={decisionTarget?.approved ? 'primary' : 'danger'}
      />
    </div>
  )
}
