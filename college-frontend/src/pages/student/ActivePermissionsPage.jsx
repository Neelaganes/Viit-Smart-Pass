import { CheckCircle2, Clock, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import DashboardCard from '../../components/ui/DashboardCard.jsx'
import DataTable from '../../components/ui/DataTable.jsx'
import ErrorMessage from '../../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { REQUEST_TYPE_LABELS } from '../../lib/constants.js'
import {
  formatDateTime,
  formatDuration,
  formatTimeRemaining,
  isPermissionCurrentlyValid,
} from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { getStudentActivePermissions } from '../../services/studentService.js'

const CLOCK_TICK_MS = 30_000

export default function ActivePermissionsPage() {
  const [permissions, setPermissions] = useState([])
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [lastSyncedAt, setLastSyncedAt] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadActivePermissions = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const data = await getStudentActivePermissions()
      setPermissions(data)
      const synced = Date.now()
      setNowMs(synced)
      setLastSyncedAt(new Date(synced).toISOString())
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load active permissions.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadActivePermissions()
  }, [loadActivePermissions])

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now())
    }, CLOCK_TICK_MS)
    return () => window.clearInterval(intervalId)
  }, [])

  // Enforce APPROVED + current time window client-side in addition to backend filtering
  const validPermissions = useMemo(
    () => permissions.filter((item) => isPermissionCurrentlyValid(item, nowMs)),
    [permissions, nowMs],
  )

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
        label: 'Permission Type',
        render: (row) => (
          <span className="font-medium text-foreground">
            {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
          </span>
        ),
      },
      {
        key: 'from_datetime',
        label: 'Valid From',
        render: (row) => (
          <span className="whitespace-nowrap">{formatDateTime(row.from_datetime)}</span>
        ),
      },
      {
        key: 'to_datetime',
        label: 'Valid Until',
        render: (row) => (
          <span className="whitespace-nowrap">{formatDateTime(row.to_datetime)}</span>
        ),
      },
      {
        key: 'duration',
        label: 'Duration',
        render: (row) => formatDuration(row.from_datetime, row.to_datetime),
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
    [nowMs],
  )

  return (
    <div className="space-y-6">
      <DashboardWelcome
        title="Active Permissions"
        description="Only approved permissions whose validity period includes the current date and time are displayed here."
        action={
          <button
            className="btn-secondary"
            disabled={isLoading || isRefreshing}
            onClick={() => loadActivePermissions({ silent: true })}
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

      {error && <ErrorMessage message={error} onRetry={() => loadActivePermissions()} />}

      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          <DashboardCard
            description="Approved and valid right now"
            icon={ShieldCheck}
            title="Active Passes"
            value={validPermissions.length}
          />
          <DashboardCard
            description="Automatically re-validated every 30 seconds"
            icon={CheckCircle2}
            title="Last Checked"
            value={lastSyncedAt ? formatDateTime(lastSyncedAt) : '—'}
          />
        </div>
      )}

      {isLoading ? (
        <LoadingIndicator message="Checking active permissions…" />
      ) : (
        <DataTable
          columns={columns}
          emptyDescription="You currently have no approved permission passes whose validity window includes the current date and time."
          emptyTitle="No active permissions right now"
          rowKey={(row) => row.req_id}
          rows={validPermissions}
        />
      )}
    </div>
  )
}
