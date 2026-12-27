import { CheckCircle2, Clock, FilePlus2, RefreshCw, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERMISSIONS } from '../../auth/permissions.js'
import ApprovalProgress from '../../components/ApprovalProgress.jsx'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import PermissionGate from '../../components/PermissionGate.jsx'
import DashboardCard from '../../components/ui/DashboardCard.jsx'
import DataTable from '../../components/ui/DataTable.jsx'
import ErrorMessage from '../../components/ui/ErrorMessage.jsx'
import FilterTabs from '../../components/ui/FilterTabs.jsx'
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import SearchBar from '../../components/ui/SearchBar.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { REQUEST_STATUSES, REQUEST_TYPE_LABELS } from '../../lib/constants.js'
import { formatDateTime, formatDuration } from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { getAllStudentRequests } from '../../services/studentService.js'

const ITEMS_PER_PAGE = 10

export default function StudentRequestsPage() {
  const [requests, setRequests] = useState([])
  const [activeTab, setActiveTab] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const data = await getAllStudentRequests()
      setRequests(data)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load your permission requests.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  const counts = useMemo(() => {
    const map = {
      ALL: requests.length,
      [REQUEST_STATUSES.PENDING_FACULTY]: 0,
      [REQUEST_STATUSES.PENDING_HOD]: 0,
      [REQUEST_STATUSES.PENDING_PRINCIPAL]: 0,
      [REQUEST_STATUSES.APPROVED]: 0,
      [REQUEST_STATUSES.REJECTED]: 0,
    }
    for (const req of requests) {
      if (map[req.req_status] !== undefined) {
        map[req.req_status] += 1
      }
    }
    return map
  }, [requests])

  const tabs = useMemo(
    () => [
      { value: 'ALL', label: 'All', count: counts.ALL },
      { value: REQUEST_STATUSES.PENDING_FACULTY, label: 'Pending Faculty', count: counts.PENDING_FACULTY },
      { value: REQUEST_STATUSES.PENDING_HOD, label: 'Pending HOD', count: counts.PENDING_HOD },
      { value: REQUEST_STATUSES.PENDING_PRINCIPAL, label: 'Pending Principal', count: counts.PENDING_PRINCIPAL },
      { value: REQUEST_STATUSES.APPROVED, label: 'Approved', count: counts.APPROVED },
      { value: REQUEST_STATUSES.REJECTED, label: 'Rejected', count: counts.REJECTED },
    ],
    [counts],
  )

  const filteredRequests = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase()
    return requests.filter((req) => {
      if (activeTab !== 'ALL' && req.req_status !== activeTab) return false
      if (!normalizedSearch) return true
      const typeLabel = (REQUEST_TYPE_LABELS[req.req_type] ?? req.req_type).toLowerCase()
      return (
        String(req.req_id).includes(normalizedSearch) ||
        `#${req.req_id}`.includes(normalizedSearch) ||
        typeLabel.includes(normalizedSearch) ||
        String(req.req_type).toLowerCase().includes(normalizedSearch)
      )
    })
  }, [requests, activeTab, searchQuery])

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
            to={`/student/requests/${row.req_id}`}
          >
            #{row.req_id}
          </Link>
        ),
      },
      {
        key: 'req_type',
        label: 'Request Type',
        render: (row) => (
          <span className="font-medium text-foreground">
            {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
          </span>
        ),
      },
      {
        key: 'created_at',
        label: 'Submitted',
        render: (row) => (
          <span className="whitespace-nowrap text-muted">{formatDateTime(row.created_at)}</span>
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
        key: 'approval_progress',
        label: 'Approval Progress',
        render: (row) => <ApprovalProgress request={row} compact />,
      },
      {
        key: 'actions',
        label: 'Action',
        headerClassName: 'text-right',
        cellClassName: 'text-right whitespace-nowrap',
        render: (row) => (
          <Link className="dashboard-link px-2.5 py-1.5 text-xs" to={`/student/requests/${row.req_id}`}>
            Track
          </Link>
        ),
      },
    ],
    [],
  )

  return (
    <div className="space-y-6">
      <DashboardWelcome
        title="My Requests"
        description="Track every permission request you have submitted and its stage-by-stage approval progress."
        action={
          <div className="flex flex-wrap items-center gap-2">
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
            <PermissionGate permission={PERMISSIONS.STUDENT_CREATE_REQUEST}>
              <Link className="btn-primary" to="/student/requests/new">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>New Request</span>
              </Link>
            </PermissionGate>
          </div>
        }
      />

      {error && <ErrorMessage message={error} onRetry={() => loadRequests()} />}

      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-3">
          <DashboardCard
            className="border-warning-200 bg-warning-50/40"
            description="Pending Faculty, HOD, or Principal review"
            icon={Clock}
            title="Pending"
            value={
              counts.PENDING_FACULTY +
              counts.PENDING_HOD +
              counts.PENDING_PRINCIPAL
            }
          />
          <DashboardCard
            className="border-success-200 bg-success-50/40"
            description="Granted permission requests"
            icon={CheckCircle2}
            title="Approved"
            value={counts.APPROVED}
          />
          <DashboardCard
            className="border-danger-200 bg-danger-50/40"
            description="Declined requests"
            icon={XCircle}
            title="Rejected"
            value={counts.REJECTED}
          />
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          activeTab={activeTab}
          ariaLabel="Filter requests by status"
          onChange={(tab) => {
            setActiveTab(tab)
            setPage(1)
          }}
          tabs={tabs}
        />
        <SearchBar
          id="student-request-search"
          onChange={(value) => {
            setSearchQuery(value)
            setPage(1)
          }}
          placeholder="Search by ID or type…"
          value={searchQuery}
        />
      </div>

      {isLoading ? (
        <LoadingIndicator message="Loading your requests…" />
      ) : (
        <>
          <DataTable
            columns={columns}
            emptyDescription={
              activeTab === 'ALL' && !searchQuery
                ? 'Submit a permission request to see it listed here.'
                : 'No requests match the selected status filter or search query.'
            }
            emptyTitle="No matching requests"
            rowKey={(row) => row.req_id}
            rows={paginatedRequests}
          />
          <Pagination
            onPageChange={setPage}
            page={safePage}
            totalPages={totalPages}
          />
        </>
      )}
    </div>
  )
}
