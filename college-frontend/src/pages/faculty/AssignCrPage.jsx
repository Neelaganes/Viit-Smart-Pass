import {
  ArrowLeft,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import DashboardWelcome from '../../components/DashboardWelcome.jsx'
import DashboardCard from '../../components/ui/DashboardCard.jsx'
import DataTable from '../../components/ui/DataTable.jsx'
import ErrorMessage from '../../components/ui/ErrorMessage.jsx'
import FilterTabs from '../../components/ui/FilterTabs.jsx'
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx'
import Pagination from '../../components/ui/Pagination.jsx'
import SearchBar from '../../components/ui/SearchBar.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { getApiErrorMessage } from '../../services/api.js'
import { assignOrRevokeCr, getAllFacultyStudents } from '../../services/facultyService.js'

const ITEMS_PER_PAGE = 10

function cohortKey(section, academicYear) {
  return `${String(section).toUpperCase()}::${String(academicYear)}`
}

export default function AssignCrPage() {
  const { user } = useAuth()
  const assignedSections = useMemo(() => user?.assigned_sections ?? [], [user?.assigned_sections])

  const [students, setStudents] = useState([])
  const [selectedSection, setSelectedSection] = useState('ALL')
  const [selectedYear, setSelectedYear] = useState('ALL')
  const [crFilter, setCrFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [pendingAction, setPendingAction] = useState(null) // { student, cr }
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadStudents = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setError('')

    try {
      const data = await getAllFacultyStudents()
      setStudents(data)
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load students in your assigned sections.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  const availableYears = useMemo(() => {
    const years = new Set()
    for (const s of students) {
      if (s.academic_year) years.add(s.academic_year)
    }
    return Array.from(years).sort()
  }, [students])

  const crCountsByCohort = useMemo(() => {
    const map = new Map()
    for (const s of students) {
      if (!s.cr) continue
      const key = cohortKey(s.section, s.academic_year)
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return map
  }, [students])

  const totalCrs = useMemo(() => students.filter((s) => s.cr).length, [students])

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return students.filter((s) => {
      if (selectedSection !== 'ALL' && s.section.toUpperCase() !== selectedSection.toUpperCase()) {
        return false
      }
      if (selectedYear !== 'ALL' && s.academic_year !== selectedYear) {
        return false
      }
      if (crFilter === 'CR' && !s.cr) return false
      if (crFilter === 'STANDARD' && s.cr) return false
      if (!query) return true
      return (
        String(s.student_id).includes(query) ||
        s.name.toLowerCase().includes(query) ||
        s.section.toLowerCase().includes(query) ||
        s.academic_year.toLowerCase().includes(query)
      )
    })
  }, [students, selectedSection, selectedYear, crFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredStudents.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredStudents, safePage])

  const filterTabs = useMemo(
    () => [
      { value: 'ALL', label: 'All Students', count: students.length },
      { value: 'CR', label: 'Current CRs', count: totalCrs },
      { value: 'STANDARD', label: 'Non-CR', count: students.length - totalCrs },
    ],
    [students.length, totalCrs],
  )

  async function handleConfirm() {
    if (!pendingAction) return
    const { student, cr } = pendingAction
    setIsSubmitting(true)
    setError('')
    setFeedback(null)

    try {
      const updated = await assignOrRevokeCr({
        studentId: student.student_id,
        cr,
      })
      setStudents((prev) =>
        prev.map((item) => (item.student_id === updated.student_id ? updated : item)),
      )
      setPendingAction(null)
      setFeedback({
        type: updated.cr ? 'assigned' : 'revoked',
        message: updated.cr
          ? `${updated.name} (Student #${updated.student_id}) is now assigned as CR for Section ${updated.section} (Year ${updated.academic_year}).`
          : `CR privileges revoked for ${updated.name} (Student #${updated.student_id}).`,
      })
    } catch (actionError) {
      setPendingAction(null)
      setError(getApiErrorMessage(actionError, 'Unable to update CR assignment.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'student',
        label: 'Student',
        render: (row) => (
          <div className="min-w-[150px]">
            <p className="font-medium text-foreground">{row.name}</p>
            <p className="text-xs text-muted">ID: {row.student_id}</p>
          </div>
        ),
      },
      {
        key: 'class_scope',
        label: 'Section / Academic Year',
        render: (row) => {
          const cohortCrCount = crCountsByCohort.get(cohortKey(row.section, row.academic_year)) ?? 0
          return (
            <div className="min-w-[150px] text-xs">
              <p className="font-medium text-foreground">
                Sec {row.section} · {row.academic_year}
              </p>
              <p className="text-muted">
                CR quota: {cohortCrCount} / 2
              </p>
            </div>
          )
        },
      },
      {
        key: 'cr',
        label: 'Role',
        render: (row) => (
          <span className={row.cr ? 'badge badge-brand' : 'badge badge-neutral'}>
            {row.cr ? 'Class Rep (CR)' : 'Student'}
          </span>
        ),
      },
      {
        key: 'action',
        label: 'Action',
        headerClassName: 'text-right',
        cellClassName: 'text-right whitespace-nowrap',
        render: (row) => {
          const cohortCrCount = crCountsByCohort.get(cohortKey(row.section, row.academic_year)) ?? 0
          const limitReached = !row.cr && cohortCrCount >= 2

          return row.cr ? (
            <button
              className="btn-danger px-2.5 py-1.5 text-xs"
              disabled={isSubmitting}
              onClick={() => setPendingAction({ student: row, cr: false })}
              type="button"
            >
              <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revoke CR</span>
            </button>
          ) : (
            <button
              className="btn-primary px-2.5 py-1.5 text-xs"
              disabled={isSubmitting || limitReached}
              onClick={() => setPendingAction({ student: row, cr: true })}
              title={limitReached ? 'Maximum 2 CRs reached for this section and academic year' : undefined}
              type="button"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{limitReached ? 'Quota Full (2/2)' : 'Assign CR'}</span>
            </button>
          )
        },
      },
    ],
    [crCountsByCohort, isSubmitting],
  )

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
          to="/faculty"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>
        <DashboardWelcome
          badge={
            assignedSections.length > 0
              ? `Sections: ${assignedSections.join(', ')}`
              : 'No sections assigned'
          }
          title="Assign Class Representatives"
          description="Select students from your assigned sections to assign or revoke CR privileges (max 2 CRs per section and academic year)."
          action={
            <button
              className="btn-secondary"
              disabled={isLoading || isRefreshing}
              onClick={() => loadStudents({ silent: true })}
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
      </div>

      {assignedSections.length === 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            You currently have no assigned sections. Contact the Admin to assign sections before
            managing Class Representatives.
          </p>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={() => loadStudents()} />}

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'assigned'
              ? 'border-success-200 bg-success-50 text-success-700'
              : 'border-border bg-surface text-foreground'
          }`}
          role="status"
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              feedback.type === 'assigned' ? 'text-success-700' : 'text-muted'
            }`}
            aria-hidden="true"
          />
          <span>{feedback.message}</span>
        </div>
      )}

      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            description="Across your assigned sections"
            icon={Users}
            title="Total Students"
            value={students.length}
          />
          <DashboardCard
            description="Active Class Representatives"
            icon={UserCheck}
            title="Assigned CRs"
            value={totalCrs}
          />
          <DashboardCard
            description="Enforced per section & academic year"
            icon={Info}
            title="CR Limit"
            value="2 / section"
          />
        </div>
      )}

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs
          activeTab={crFilter}
          ariaLabel="Filter students by CR status"
          onChange={(tab) => {
            setCrFilter(tab)
            setPage(1)
          }}
          tabs={filterTabs}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {assignedSections.length > 1 && (
            <select
              aria-label="Filter by section"
              className="form-input w-full sm:w-auto"
              onChange={(event) => {
                setSelectedSection(event.target.value)
                setPage(1)
              }}
              value={selectedSection}
            >
              <option value="ALL">All Sections</option>
              {assignedSections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          )}
          {availableYears.length > 1 && (
            <select
              aria-label="Filter by academic year"
              className="form-input w-full sm:w-auto"
              onChange={(event) => {
                setSelectedYear(event.target.value)
                setPage(1)
              }}
              value={selectedYear}
            >
              <option value="ALL">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          )}
          <SearchBar
            id="faculty-student-search"
            onChange={(value) => {
              setSearchQuery(value)
              setPage(1)
            }}
            placeholder="Search name, ID, or section…"
            value={searchQuery}
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingIndicator message="Loading section students…" />
      ) : (
        <>
          <DataTable
            columns={columns}
            emptyDescription={
              assignedSections.length === 0
                ? 'Assign sections first to view students.'
                : 'No students match the selected filters.'
            }
            emptyTitle="No students found"
            rowKey={(row) => row.student_id}
            rows={paginatedStudents}
          />
          <Pagination onPageChange={setPage} page={safePage} totalPages={totalPages} />
        </>
      )}

      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel={pendingAction?.cr ? 'Assign as CR' : 'Revoke CR'}
        isBusy={isSubmitting}
        message={
          pendingAction?.cr
            ? `Assign CR privileges to ${pendingAction.student.name} (ID: ${pendingAction.student.student_id}) for Section ${pendingAction.student.section}, Year ${pendingAction.student.academic_year}?`
            : `Revoke CR privileges from ${pendingAction?.student?.name} (ID: ${pendingAction?.student?.student_id})?`
        }
        onCancel={() => !isSubmitting && setPendingAction(null)}
        onConfirm={handleConfirm}
        open={Boolean(pendingAction)}
        title={pendingAction?.cr ? 'Confirm CR Assignment' : 'Confirm CR Revocation'}
        variant={pendingAction?.cr ? 'primary' : 'danger'}
      />
    </div>
  )
}
