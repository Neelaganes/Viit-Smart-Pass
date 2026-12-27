import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  ShieldCheck,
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
import { getAllHodApprovedPermissions, getAllHodRequests } from '../services/hodService.js'

export default function HodDashboard() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [activeApprovedCount, setActiveApprovedCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const [allRequests, activePermissions] = await Promise.all([
        getAllHodRequests(),
        getAllHodApprovedPermissions({ activeOnly: true }),
      ])
      setRequests(allRequests)
      setActiveApprovedCount(activePermissions.length)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load HOD dashboard data.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const stats = useMemo(() => {
    let pendingHod = 0
    let approved = 0
    let rejected = 0

    for (const req of requests) {
      if (req.req_status === REQUEST_STATUSES.PENDING_HOD) {
        pendingHod += 1
      } else if (req.hod_approval === true) {
        approved += 1
      } else if (req.hod_approval === false) {
        rejected += 1
      }
    }

    return {
      totalReceived: pendingHod + approved + rejected,
      pendingHod,
      approved,
      rejected,
    }
  }, [requests])

  const pendingPreview = useMemo(
    () => requests.filter((req) => req.req_status === REQUEST_STATUSES.PENDING_HOD).slice(0, 5),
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
            to={`/hod/requests/${row.req_id}`}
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
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-foreground">
              {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
            </span>
            {row.req_type === 'INTERNSHIP' && (
              <span className="badge badge-brand">→ Principal</span>
            )}
          </div>
        ),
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
            to={`/hod/requests/${row.req_id}`}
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
        badge="Head of Department"
        title={`Welcome, ${user?.name ?? 'HOD'}`}
        description="Review faculty-approved requests and monitor approved permissions across your department."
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
            <PermissionGate permission={PERMISSIONS.HOD_VIEW_REQUESTS}>
              <Link className="btn-primary" to="/hod/requests">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                <span>Review Requests</span>
              </Link>
            </PermissionGate>
          </div>
        }
      />

      {error && <ErrorMessage message={error} onRetry={() => loadDashboard()} />}

      {/* Department Info Card */}
      <section className="dashboard-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Department Information</h2>
              <p className="text-xs text-muted">
                Department ID: <strong className="text-foreground">{user?.dept_id ?? '—'}</strong> ·
                Faculty ID: <strong className="text-foreground">{user?.id ?? '—'}</strong>
              </p>
            </div>
          </div>
          <span className="badge badge-brand">
            {activeApprovedCount} active department {activeApprovedCount === 1 ? 'pass' : 'passes'}
          </span>
        </div>
      </section>

      {isLoading ? (
        <LoadingIndicator message="Loading HOD dashboard…" />
      ) : (
        <>
          {/* Department KPI Cards */}
          <section aria-label="HOD request summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DashboardCard
              description="Requests reaching HOD stage"
              icon={ClipboardList}
              title="Total Received"
              tone="primary"
              value={stats.totalReceived}
            />
            <DashboardCard
              className={stats.pendingHod > 0 ? 'ring-1 ring-warning-200' : ''}
              description="Awaiting HOD decision"
              icon={Clock}
              title="Pending HOD Approvals"
              tone="warning"
              value={stats.pendingHod}
            />
            <DashboardCard
              description="Finalized or forwarded to Principal"
              icon={CheckCircle2}
              title="Approved"
              tone="success"
              value={stats.approved}
            />
            <DashboardCard
              description="Rejected by HOD"
              icon={XCircle}
              title="Rejected"
              tone="danger"
              value={stats.rejected}
            />
          </section>

          {/* Pending HOD Queue Preview */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Pending HOD Approvals</h2>
              <Link className="dashboard-link" to="/hod/requests">
                View all requests
              </Link>
            </div>
            <DataTable
              columns={columns}
              emptyDescription="There are no faculty-approved requests waiting for HOD decision right now."
              emptyTitle="All caught up"
              rowKey={(row) => row.req_id}
              rows={pendingPreview}
            />
          </section>

          {/* Quick Navigation */}
          <section className="grid gap-4 sm:grid-cols-2">
            <PermissionGate permission={PERMISSIONS.HOD_VIEW_REQUESTS}>
              <Link className="dashboard-card-interactive block p-5" to="/hod/requests">
                <DashboardCard
                  className="border-0 p-0 shadow-none"
                  description="Approve non-internship requests, forward internships to Principal, or reject."
                  icon={ClipboardList}
                  title="Request Review"
                />
              </Link>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.HOD_VIEW_APPROVED_PERMISSIONS}>
              <Link
                className="dashboard-card-interactive block p-5"
                to="/hod/approved-permissions"
              >
                <DashboardCard
                  className="border-0 p-0 shadow-none"
                  description="Filter approved permissions by academic year, section, and active window."
                  icon={ShieldCheck}
                  title="Approved Permissions"
                />
              </Link>
            </PermissionGate>
          </section>
        </>
      )}
    </div>
  )
}
