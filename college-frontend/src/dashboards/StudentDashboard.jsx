import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  ShieldCheck,
  Users,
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
import { formatDateTime, formatDuration, getInitials, isPermissionCurrentlyValid } from '../lib/formatters.js'
import { getApiErrorMessage } from '../services/api.js'
import {
  getAllStudentRequests,
  getCrSectionPermissions,
  getStudentActivePermissions,
  getStudentProfile,
} from '../services/studentService.js'

const PENDING_STATUS_SET = new Set([
  REQUEST_STATUSES.PENDING_FACULTY,
  REQUEST_STATUSES.PENDING_HOD,
  REQUEST_STATUSES.PENDING_PRINCIPAL,
])

export default function StudentDashboard() {
  const { user, isCr } = useAuth()
  const [profile, setProfile] = useState(null)
  const [requests, setRequests] = useState([])
  const [activePermissions, setActivePermissions] = useState([])
  const [sectionPermissions, setSectionPermissions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const [profileData, allRequests, activeData] = await Promise.all([
        getStudentProfile(),
        getAllStudentRequests(),
        getStudentActivePermissions(),
      ])
      setProfile(profileData)
      setRequests(allRequests)
      setActivePermissions(activeData)

      if (profileData?.cr) {
        const crData = await getCrSectionPermissions()
        setSectionPermissions(crData.filter((item) => isPermissionCurrentlyValid(item)))
      } else {
        setSectionPermissions([])
      }
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load student dashboard data.'))
    } finally {
      setIsLoading(false)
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
      if (PENDING_STATUS_SET.has(req.req_status)) {
        pending += 1
      } else if (req.req_status === REQUEST_STATUSES.APPROVED) {
        approved += 1
      } else if (req.req_status === REQUEST_STATUSES.REJECTED) {
        rejected += 1
      }
    }

    return {
      total: requests.length,
      pending,
      approved,
      rejected,
      active: activePermissions.length,
    }
  }, [requests, activePermissions])

  const recentRequests = useMemo(() => requests.slice(0, 5), [requests])

  const activeColumns = useMemo(
    () => [
      {
        key: 'req_id',
        label: 'Request ID',
        render: (row) => <span className="font-medium text-foreground">#{row.req_id}</span>,
      },
      {
        key: 'req_type',
        label: 'Type',
        render: (row) => REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type,
      },
      {
        key: 'from_datetime',
        label: 'From',
        render: (row) => formatDateTime(row.from_datetime),
      },
      {
        key: 'to_datetime',
        label: 'To',
        render: (row) => formatDateTime(row.to_datetime),
      },
      {
        key: 'duration',
        label: 'Duration',
        render: (row) => formatDuration(row.from_datetime, row.to_datetime),
      },
      {
        key: 'req_status',
        label: 'Status',
        render: (row) => <StatusBadge status={row.req_status} />,
      },
    ],
    [],
  )

  const recentColumns = useMemo(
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
        label: 'Type',
        render: (row) => REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type,
      },
      {
        key: 'from_datetime',
        label: 'From',
        render: (row) => formatDateTime(row.from_datetime),
      },
      {
        key: 'to_datetime',
        label: 'To',
        render: (row) => formatDateTime(row.to_datetime),
      },
      {
        key: 'req_status',
        label: 'Status',
        render: (row) => <StatusBadge showIcon status={row.req_status} />,
      },
    ],
    [],
  )

  const sectionColumns = useMemo(
    () => [
      {
        key: 'req_id',
        label: 'Request ID',
        render: (row) => <span className="font-semibold text-foreground">#{row.req_id}</span>,
      },
      {
        key: 'student',
        label: 'Student',
        render: (row) => (
          <span>
            {row.student_name ?? `Student #${row.student_id}`}
          </span>
        ),
      },
      {
        key: 'req_type',
        label: 'Type',
        render: (row) => REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type,
      },
      {
        key: 'duration',
        label: 'Duration',
        render: (row) => formatDuration(row.from_datetime, row.to_datetime),
      },
      {
        key: 'to_datetime',
        label: 'Valid Until',
        render: (row) => formatDateTime(row.to_datetime),
      },
    ],
    [],
  )

  const displayName = profile?.name ?? user?.name ?? 'Student'
  const showCrBadge = Boolean(profile?.cr ?? isCr)

  return (
    <div className="space-y-6">
      <DashboardWelcome
        badge={showCrBadge ? 'Class Representative (CR)' : 'Student'}
        badgeTone={showCrBadge ? 'accent' : 'brand'}
        title={`Welcome, ${displayName}`}
        description="Track your permission requests, approvals, and currently active passes."
        action={
          <PermissionGate permission={PERMISSIONS.STUDENT_CREATE_REQUEST}>
            <Link className="btn-primary" to="/student/requests/new">
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              <span>New Request</span>
            </Link>
          </PermissionGate>
        }
      />

      {error && <ErrorMessage message={error} onRetry={loadDashboard} />}

      {isLoading ? (
        <LoadingIndicator message="Loading your dashboard…" />
      ) : (
        <>
          {/* Student Profile Card */}
          <section className="dashboard-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    showCrBadge
                      ? 'bg-warning-50 text-warning-700'
                      : 'bg-brand-50 text-brand-700'
                  }`}
                >
                  {getInitials(displayName, 'ST')}
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">{displayName}</h2>
                  <p className="text-xs text-muted">Student profile details</p>
                </div>
              </div>
              <span className={showCrBadge ? 'badge badge-accent' : 'badge badge-neutral'}>
                {showCrBadge ? '✦ CR Privileges Enabled' : 'Standard Student'}
              </span>
            </div>

            <dl className="mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Student ID
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {profile?.student_id ?? user?.id ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Department ID
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {profile?.dept_id ?? user?.dept_id ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Academic Year
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {profile?.academic_year ?? user?.academic_year ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Section
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {profile?.section ?? user?.section ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Assigned Faculty ID
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {profile?.faculty_id ?? '—'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Request Summary KPIs */}
          <section aria-label="Permission request summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <DashboardCard
              description="All submitted requests"
              icon={ClipboardList}
              title="Total Requests"
              tone="primary"
              value={stats.total}
            />
            <DashboardCard
              className={stats.pending > 0 ? 'ring-1 ring-warning-200' : ''}
              description="Awaiting Faculty, HOD, or Principal"
              icon={Clock}
              title="Pending"
              tone="warning"
              value={stats.pending}
            />
            <DashboardCard
              description="Fully approved requests"
              icon={CheckCircle2}
              title="Approved"
              tone="success"
              value={stats.approved}
            />
            <DashboardCard
              description="Declined at any stage"
              icon={XCircle}
              title="Rejected"
              tone="danger"
              value={stats.rejected}
            />
            <DashboardCard
              description="Valid right now"
              icon={ShieldCheck}
              title="Active Passes"
              tone="success"
              value={stats.active}
            />
          </section>

          {/* CR Section Permissions Panel */}
          <PermissionGate permission={PERMISSIONS.CR_VIEW_SECTION_PERMISSIONS}>
            <section className="space-y-3">
              <div className="dashboard-card flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-accent p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Class Representative · Active Section Permissions ({sectionPermissions.length})
                    </h2>
                    <p className="text-xs text-muted">
                      Dept {profile?.dept_id ?? user?.dept_id ?? '—'} · Year{' '}
                      {profile?.academic_year ?? user?.academic_year ?? '—'} · Section{' '}
                      {profile?.section ?? user?.section ?? '—'}
                    </p>
                  </div>
                </div>
                <Link className="btn-secondary" to="/student/section-permissions">
                  Open Full Section View
                </Link>
              </div>
              <DataTable
                columns={sectionColumns}
                emptyDescription="No classmates in your section have an active approved permission right now."
                emptyTitle="No active section permissions"
                rowKey={(row) => row.req_id}
                rows={sectionPermissions.slice(0, 5)}
              />
            </section>
          </PermissionGate>

          {/* Currently Active Permissions */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                Currently Active Permissions
              </h2>
              <Link className="dashboard-link" to="/student/active-permissions">
                View all
              </Link>
            </div>
            <DataTable
              columns={activeColumns}
              emptyDescription="You do not have any approved permission passes active right now."
              emptyTitle="No active permissions"
              rowKey={(row) => row.req_id}
              rows={activePermissions}
            />
          </section>

          {/* Recent Requests */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">Recent Requests</h2>
              <Link className="dashboard-link" to="/student/requests">
                View all requests
              </Link>
            </div>
            <DataTable
              columns={recentColumns}
              emptyDescription="Submit your first permission request to track its approval progress here."
              emptyTitle="No permission requests yet"
              rowKey={(row) => row.req_id}
              rows={recentRequests}
            />
          </section>
        </>
      )}
    </div>
  )
}
