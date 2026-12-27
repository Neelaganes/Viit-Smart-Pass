import { CalendarClock, CheckCircle2, Clock, RefreshCw, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import DashboardCard from '../../components/ui/DashboardCard.jsx'
import DataTable from '../../components/ui/DataTable.jsx'
import ErrorMessage from '../../components/ui/ErrorMessage.jsx'
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import SearchBar from '../../components/ui/SearchBar.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { ACADEMIC_YEARS, REQUEST_TYPE_LABELS, REQUEST_TYPES } from '../../lib/constants.js'
import {
  formatDateTime,
  formatDuration,
  formatTimeRemaining,
  isPermissionCurrentlyValid,
} from '../../lib/formatters.js'
import { getApiErrorMessage } from '../../services/api.js'
import { getAllHodApprovedPermissions, getHodDepartment } from '../../services/hodService.js'

const ITEMS_PER_PAGE = 10

function getValidityState(row, nowMs) {
  const start = new Date(row.from_datetime).getTime()
  const end = new Date(row.to_datetime).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return 'unknown'
  if (start <= nowMs && nowMs <= end) return 'active'
  if (nowMs < start) return 'upcoming'
  return 'ended'
}

export default function HodApprovedPermissionsPage() {
  const { user } = useAuth()
  const [department, setDepartment] = useState(null)
  const [permissions, setPermissions] = useState([])
  const [academicYear, setAcademicYear] = useState('')
  const [section, setSection] = useState('')
  const [reqType, setReqType] = useState('')
  const [activeOnly, setActiveOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadPermissions = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setError('')

      try {
        const data = await getAllHodApprovedPermissions({
          academicYear: academicYear.trim() || undefined,
          section: section.trim().toUpperCase() || undefined,
          reqType: reqType || undefined,
          activeOnly,
        })
        setPermissions(data)
        setNowMs(Date.now())
      } catch (loadError) {
        setError(getApiErrorMessage(loadError, 'Unable to load approved permissions.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [academicYear, section, reqType, activeOnly],
  )

  useEffect(() => {
    let active = true
    getHodDepartment()
      .then((data) => {
        if (active) setDepartment(data)
      })
      .catch(() => {
        // Non-fatal: fallback to discovered sections if department call fails
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    loadPermissions()
  }, [loadPermissions])

  const sectionOptions = useMemo(() => {
    const set = new Set(department?.dept_sections ?? [])
    for (const row of permissions) {
      if (row.section) set.add(String(row.section).toUpperCase())
    }
    return Array.from(set).sort()
  }, [department?.dept_sections, permissions])

  const stats = useMemo(() => {
    let active = 0
    let upcoming = 0
    let ended = 0

    for (const row of permissions) {
      const state = getValidityState(row, nowMs)
      if (state === 'active') active += 1
      else if (state === 'upcoming') upcoming += 1
      else if (state === 'ended') ended += 1
    }

    return { total: permissions.length, active, upcoming, ended }
  }, [permissions, nowMs])

  const filteredPermissions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const base = activeOnly
      ? permissions.filter((row) => isPermissionCurrentlyValid(row, nowMs))
      : permissions.filter((row) => row.req_status === 'APPROVED')

    if (!query) return base
    return base.filter((row) => {
      const studentName = String(row.student_name ?? '').toLowerCase()
      const typeLabel = (REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type).toLowerCase()
      return (
        String(row.req_id).includes(query) ||
        `#${row.req_id}`.includes(query) ||
        String(row.student_id).includes(query) ||
        studentName.includes(query) ||
        String(row.section ?? '').toLowerCase().includes(query) ||
        typeLabel.includes(query)
      )
    })
  }, [permissions, activeOnly, searchQuery, nowMs])

  const totalPages = Math.max(1, Math.ceil(filteredPermissions.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paginatedPermissions = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredPermissions.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredPermissions, safePage])

  const hasActiveFilters = Boolean(academicYear || section || reqType || activeOnly || searchQuery)

  function clearFilters() {
    setAcademicYear('')
    setSection('')
    setReqType('')
    setActiveOnly(false)
    setSearchQuery('')
    setPage(1)
  }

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
        label: 'Student Details',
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
        label: 'Section / Year',
        render: (row) => (
          <div className="min-w-[120px] text-xs">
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
          <span className="font-medium text-foreground">
            {REQUEST_TYPE_LABELS[row.req_type] ?? row.req_type}
          </span>
        ),
      },
      {
        key: 'duration',
        label: 'Validity Duration',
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
        key: 'validity',
        label: 'Validity Window',
        render: (row) => {
          const state = getValidityState(row, nowMs)
          if (state === 'active') {
            return (
              <span className="badge badge-approved">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Active · {formatTimeRemaining(row.to_datetime, nowMs)}</span>
              </span>
            )
          }
          if (state === 'upcoming') {
            return <span className="badge badge-info">Upcoming</span>
          }
          return <span className="badge badge-neutral">Ended</span>
        },
      },
      {
        key: 'req_status',
        label: 'Status',
        render: (row) => <StatusBadge showIcon status={row.req_status} />,
      },
    ],
    [nowMs, user?.dept_id],
  )

  return (
    <div className="space-y-6">
      <DashboardWelcome
        badge={department?.dept_name ?? `Department ID: ${user?.dept_id ?? '—'}`}
        title="Approved Permissions"
        description="Browse approved permissions across all sections and academic years within your department."
        action={
          <button
            className="btn-secondary"
            disabled={isLoading || isRefreshing}
            onClick={() => loadPermissions({ silent: true })}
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

      {error && <ErrorMessage message={error} onRetry={() => loadPermissions()} />}

      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DashboardCard
            description="Approved requests matching filters"
            icon={ShieldCheck}
            title="Total Approved"
            value={stats.total}
          />
          <DashboardCard
            description="Currently within validity window"
            icon={CheckCircle2}
            title="Active Now"
            value={stats.active}
          />
          <DashboardCard
            description="Scheduled for a future time"
            icon={CalendarClock}
            title="Upcoming"
            value={stats.upcoming}
          />
          <DashboardCard
            description="Validity window has ended"
            icon={Clock}
            title="Ended"
            value={stats.ended}
          />
        </div>
      )}

      {/* Server-side Department Filters */}
      <section className="dashboard-card space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="form-label" htmlFor="hod-academic-year">
              Academic Year
            </label>
            <input
              className="form-input"
              id="hod-academic-year"
              list="hod-academic-year-options"
              onChange={(event) => {
                setAcademicYear(event.target.value)
                setPage(1)
              }}
              placeholder="All years (e.g. 3 or 2024-25)"
              value={academicYear}
            />
            <datalist id="hod-academic-year-options">
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="form-label" htmlFor="hod-section">
              Section
            </label>
            <select
              className="form-input"
              id="hod-section"
              onChange={(event) => {
                setSection(event.target.value)
                setPage(1)
              }}
              value={section}
            >
              <option value="">All Sections</option>
              {sectionOptions.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="hod-approved-type">
              Request Type
            </label>
            <select
              className="form-input"
              id="hod-approved-type"
              onChange={(event) => {
                setReqType(event.target.value)
                setPage(1)
              }}
              value={reqType}
            >
              <option value="">All Types</option>
              {REQUEST_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="hod-approved-search">
              Quick Search
            </label>
            <SearchBar
              id="hod-approved-search"
              onChange={(value) => {
                setSearchQuery(value)
                setPage(1)
              }}
              placeholder="ID, student, or type…"
              value={searchQuery}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
            <input
              checked={activeOnly}
              className="h-4 w-4 rounded border-border-strong text-brand-600 focus:ring-brand-500"
              onChange={(event) => {
                setActiveOnly(event.target.checked)
                setPage(1)
              }}
              type="checkbox"
            />
            <span>Show currently active permissions only</span>
          </label>
          {hasActiveFilters && (
            <button
              className="dashboard-link px-2.5 py-1 text-xs"
              onClick={clearFilters}
              type="button"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {isLoading ? (
        <LoadingIndicator message="Loading approved permissions…" />
      ) : (
        <>
          <DataTable
            columns={columns}
            emptyDescription={
              hasActiveFilters
                ? 'No approved permissions match the selected filters.'
                : 'No approved permissions have been recorded in your department yet.'
            }
            emptyTitle="No approved permissions found"
            rowKey={(row) => row.req_id}
            rows={paginatedPermissions}
          />
          <Pagination onPageChange={setPage} page={safePage} totalPages={totalPages} />
        </>
      )}
    </div>
  )
}
