import { CheckCircle2, Clock, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import DashboardCard from '../../components/ui/DashboardCard.jsx'
import DataTable from '../../components/ui/DataTable.jsx'
import ErrorMessage from '../../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx'
import SearchBar from '../../components/ui/SearchBar.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { REQUEST_TYPE_LABELS } from '../../lib/constants.js'
import {
  formatDateTime,
  formatDuration,
  formatTimeRemaining,
  isPermissionCurrentlyValid,
} from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { getCrSectionPermissions } from '../../services/studentService.js'

const CLOCK_TICK_MS = 30_000

export default function CrSectionPermissionsPage() {
  const { user } = useAuth()
  const [permissions, setPermissions] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [lastSyncedAt, setLastSyncedAt] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadSectionPermissions = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const data = await getCrSectionPermissions()
      setPermissions(data)
      const synced = Date.now()
      setNowMs(synced)
      setLastSyncedAt(new Date(synced).toISOString())
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load section permissions.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadSectionPermissions()
  }, [loadSectionPermissions])

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now())
    }, CLOCK_TICK_MS)
    return () => window.clearInterval(intervalId)
  }, [])

  // Enforce APPROVED + currently active time window + same dept/section/year client-side
  const validPermissions = useMemo(
    () =>
      permissions.filter((item) => {
        if (!isPermissionCurrentlyValid(item, nowMs)) return false
        if (item.dept_id != null && user?.dept_id != null && item.dept_id !== user.dept_id) {
          return false
        }
        if (item.section != null && user?.section != null && item.section !== user.section) {
          return false
        }
        if (
          item.academic_year != null &&
          user?.academic_year != null &&
          item.academic_year !== user.academic_year
        ) {
          return false
        }
        return true
      }),
    [permissions, nowMs, user],
  )

  const filteredPermissions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return validPermissions
    return validPermissions.filter((row) => {
      const typeLabel = (REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type).toLowerCase()
      const studentName = String(row.student_name ?? '').toLowerCase()
      return (
        String(row.req_id).includes(query) ||
        String(row.student_id).includes(query) ||
        studentName.includes(query) ||
        typeLabel.includes(query)
      )
    })
  }, [validPermissions, searchQuery])

  const columns = useMemo(
    () => [
      {
        key: 'req_id',
        label: 'Request ID',
        render: (row) => <span className="font-semibold text-foreground">#{row.req_id}</span>,
      },
      {
        key: 'student',
        label: 'Student Details',
        render: (row) => (
          <div className="min-w-[160px]">
            <p className="font-medium text-foreground">
              {row.student_name ?? `Student #${row.student_id}`}
            </p>
            <p className="text-xs text-muted">
              ID: {row.student_id} · Year {row.academic_year ?? user?.academic_year ?? '—'} · Sec{' '}
              {row.section ?? user?.section ?? '—'}
            </p>
          </div>
        ),
      },
      {
        key: 'req_type',
        label: 'Permission Type',
        render: (row) => (
          <span className="font-medium text-foreground">
            {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
          </span>
        ),
      },
      {
        key: 'duration',
        label: 'Valid Window',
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
        key: 'remaining',
        label: 'Time Remaining',
        render: (row) => (
          <span className="badge badge-approved">
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{formatTimeRemaining(row.to_datetime, nowMs)}</span>
          </span>
        ),
      },
      {
        key: 'req_status',
        label: 'Status',
        render: (row) => <StatusBadge showIcon status={row.req_status} />,
      },
    ],
    [nowMs, user],
  )

  return (
    <div className="space-y-6">
      <DashboardWelcome
        badge="Class Representative (CR)"
        title="Section Permission Records"
        description="Currently valid, approved permissions strictly scoped to your department, academic year, and section."
        action={
          <button
            className="btn-secondary"
            disabled={isLoading || isRefreshing}
            onClick={() => loadSectionPermissions({ silent: true })}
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

      {error && <ErrorMessage message={error} onRetry={() => loadSectionPermissions()} />}

      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-3">
          <DashboardCard
            description="Approved & active right now"
            icon={ShieldCheck}
            title="Active Section Passes"
            value={validPermissions.length}
          />
          <DashboardCard
            description={`Dept ID: ${user?.dept_id ?? '—'}`}
            icon={Users}
            title="Scoped Class"
            value={`Year ${user?.academic_year ?? '—'} · Sec ${user?.section ?? '—'}`}
          />
          <DashboardCard
            description="Re-validated every 30 seconds"
            icon={CheckCircle2}
            title="Last Checked"
            value={lastSyncedAt ? formatDateTime(lastSyncedAt) : '—'}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Expired, upcoming, pending, and rejected records are automatically excluded.
        </p>
        <SearchBar
          id="cr-section-search"
          onChange={setSearchQuery}
          placeholder="Search student ID, name, or type…"
          value={searchQuery}
        />
      </div>

      {isLoading ? (
        <LoadingIndicator message="Loading section permission records…" />
      ) : (
        <DataTable
          columns={columns}
          emptyDescription={
            searchQuery
              ? 'No active section permissions match your search.'
              : 'No students in your department, section, and academic year have an active approved permission right now.'
          }
          emptyTitle="No active section permissions"
          rowKey={(row) => row.req_id}
          rows={filteredPermissions}
        />
      )}
    </div>
  )
}
