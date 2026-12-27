import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERMISSIONS } from '../auth/permissions.js'
import DashboardWelcome from '../components/DashboardWelcome.jsx'
import PermissionGate from '../components/PermissionGate.jsx'
import DashboardCard from '../components/ui/DashboardCard.jsx'
import DataTable from '../components/ui/DataTable.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import StatusBadge from '../components/ui/StatusBadge.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { REQUEST_STATUSES, REQUEST_TYPE_LABELS } from '../lib/constants.js'
import { formatDateTime, formatDuration } from '../lib/formatters.js'
import { getApiErrorMessage } from '../services/api.js'
import { getAllFacultyRequests } from '../services/facultyService.js'

export default function FacultyDashboard() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  const assignedSections = user?.assigned_sections ?? []

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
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
      setError(getApiErrorMessage(loadError, 'Unable to load faculty dashboard data.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const stats = useMemo(() => {
    let pending = 0
    let approved = 0
    let rejected = 0

    for (const req of requests) {
      if (req.req_status === REQUEST_STATUSES.PENDING_FACULTY) {
        pending += 1
      } else if (req.fac_approval === true) {
        approved += 1
      } else if (req.fac_approval === false) {
        rejected += 1
      }
    }

    return {
      total: requests.length,
      pending,
      approved,
      rejected,
    }
  }, [requests])

  const pendingPreview = useMemo(
    () => requests.filter((req) => req.req_status === REQUEST_STATUSES.PENDING_FACULTY).slice(0, 5),
    [requests],
  )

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
        render: (row) => row.student_name ?? `Student #${row.student_id}`,
      },
      {
        key: 'req_type',
        label: 'Type',
        render: (row) => REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type,
      },
      {
        key: 'duration',
        label: 'Permission Duration',
        render: (row) => (
          <div className="min-w-[180px]">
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
        render: (row) => <StatusBadge showIcon status={row.req_status} />,
      },
      {
        key: 'action',
        label: 'Action',
        headerClassName: 'text-right',
        cellClassName: 'text-right whitespace-nowrap',
        render: (row) => (
          <Link
            className="dashboard-link px-2.5 py-1.5 text-xs"
            to={`/faculty/requests/${row.req_id}`}
          >
            Review
          </Link>
        ),
      },
    ],
    [],
  )

  return (
    <div className="space-y-6">
      <DashboardWelcome
        badge="Faculty"
        title={`Welcome, ${user?.name ?? 'Faculty'}`}
        description="Review permission requests for your assigned sections and manage Class Representatives."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="btn-secondary"
              disabled={isLoading || isRefreshing}
              onClick={() => loadDashboard({ silent: true })}
              type="button"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <PermissionGate permission={PERMISSIONS.FACULTY_VIEW_REQUESTS}>
              <Link className="btn-primary" to="/faculty/requests">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                <span>Manage Requests</span>
              </Link>
            </PermissionGate>
          </div>
        }
      />

      {error && <ErrorMessage message={error} onRetry={() => loadDashboard()} />}

      {/* Assigned Department & Sections */}
      <section className="dashboard-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Assigned Scope</h2>
              <p className="text-xs text-muted">
                Department ID: <strong className="text-foreground">{user?.dept_id ?? '—'}</strong> ·
                Faculty ID: <strong className="text-foreground">{user?.id ?? '—'}</strong>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">Sections:</span>
            {assignedSections.length > 0 ? (
              assignedSections.map((section) => (
                <span className="badge badge-brand" key={section}>
                  Section {section}
                </span>
              ))
            ) : (
              <span className="badge badge-neutral">No sections assigned</span>
            )}
          </div>
        </div>
      </section>

      {isLoading ? (
        <LoadingIndicator message="Loading faculty dashboard…" />
      ) : (
        <>
          {/* Request KPIs */}
          <section aria-label="Faculty request summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              description="All assigned requests"
              icon={ClipboardList}
              title="Total Requests"
              tone="primary"
              value={stats.total}
            />
            <DashboardCard
              className={stats.pending > 0 ? 'ring-1 ring-warning-200' : ''}
              description="Awaiting your decision"
              icon={Clock}
              title="Pending Review"
              tone="warning"
              value={stats.pending}
            />
            <DashboardCard
              description="Approved & forwarded to HOD"
              icon={CheckCircle2}
              title="Approved"
              tone="success"
              value={stats.approved}
            />
            <DashboardCard
              description="Rejected by you"
              icon={XCircle}
              title="Rejected"
              tone="danger"
              value={stats.rejected}
            />
          </section>

          {/* Pending Requests Queue Preview */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Pending Requests</h2>
              <Link className="dashboard-link" to="/faculty/requests">
                View all requests
              </Link>
            </div>
            <DataTable
              columns={columns}
              emptyDescription="You have no permission requests awaiting faculty review right now."
              emptyTitle="All caught up"
              rowKey={(row) => row.req_id}
              rows={pendingPreview}
            />
          </section>

          {/* Quick Navigation */}
          <section className="grid gap-4 sm:grid-cols-2">
            <PermissionGate permission={PERMISSIONS.FACULTY_VIEW_REQUESTS}>
              <Link className="dashboard-card-interactive block p-5" to="/faculty/requests">
                <DashboardCard
                  className="border-0 p-0 shadow-none"
                  description="Filter pending, approved, and rejected requests from your assigned sections."
                  icon={ClipboardList}
                  title="Request Management"
                />
              </Link>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.FACULTY_ASSIGN_CR}>
              <Link className="dashboard-card-interactive block p-5" to="/faculty/assign-cr">
                <DashboardCard
                  className="border-0 p-0 shadow-none"
                  description="Assign or revoke up to 2 Class Representatives per section and academic year."
                  icon={UserCheck}
                  title="Assign Class Representatives"
                />
              </Link>
            </PermissionGate>
          </section>
        </>
      )}
    </div>
  )
}
