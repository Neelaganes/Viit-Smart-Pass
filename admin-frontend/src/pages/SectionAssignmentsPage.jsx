import { useEffect, useState } from 'react'
import { CheckCircle2, Layers, X } from 'lucide-react'
import DataTable from '../components/ui/DataTable.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import FilterTabs from '../components/ui/FilterTabs.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import SearchBar from '../components/ui/SearchBar.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getDepartments } from '../services/departmentService.js'
import { assignFacultySections, getFaculty } from '../services/facultyService.js'

const roleFilters = [
  { value: 'ALL', label: 'All' },
  { value: 'FACULTY', label: 'Faculty' },
  { value: 'HOD', label: 'HODs' },
]

function SectionAssignmentForm({ member, department, onCancel, onSave }) {
  const availableSections = department?.dept_sections ?? []
  const [selectedSections, setSelectedSections] = useState(member.assigned_sections ?? [])
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  function toggleSection(section) {
    setSelectedSections((current) =>
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    try {
      await onSave(member.faculty_id, selectedSections)
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to update section assignments.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <p>
          Department:{' '}
          <strong className="text-foreground">
            {department?.dept_name ?? `Dept #${member.dept_id}`}
          </strong>{' '}
          · Role: <strong className="text-foreground">{member.role}</strong>
        </p>
        {availableSections.length > 0 && (
          <div className="flex gap-3 text-xs font-semibold">
            <button
              className="text-brand-700 hover:underline"
              onClick={() => setSelectedSections([...availableSections])}
              type="button"
            >
              Select all
            </button>
            <button
              className="text-muted hover:text-foreground hover:underline"
              onClick={() => setSelectedSections([])}
              type="button"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      <fieldset className="rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-medium text-foreground">
          Assigned sections
        </legend>
        {availableSections.length === 0 ? (
          <p className="text-sm text-muted">
            This department has no sections configured yet. Add sections under Departments first.
          </p>
        ) : (
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {availableSections.map((section) => (
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground" key={section}>
                <input
                  checked={selectedSections.includes(section)}
                  className="size-4 accent-brand-600"
                  disabled={isSaving}
                  onChange={() => toggleSection(section)}
                  type="checkbox"
                />
                <span>Section {section}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <ErrorMessage message={error} />

      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? 'Saving…' : 'Save sections'}
        </button>
        <button
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-brand-50"
          disabled={isSaving}
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function SectionAssignmentsPage() {
  const [faculty, setFaculty] = useState([])
  const [departments, setDepartments] = useState([])
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMember, setSelectedMember] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  async function loadData() {
    setPageError('')
    setIsLoading(true)

    try {
      const [facultyData, departmentData] = await Promise.all([
        getFaculty(),
        getDepartments(),
      ])
      setFaculty(facultyData)
      setDepartments(departmentData)
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Unable to load faculty and department records.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleSaveSections(facultyId, assignedSections) {
    const updated = await assignFacultySections(facultyId, assignedSections)
    setFaculty((current) =>
      current.map((member) => (member.faculty_id === updated.faculty_id ? updated : member)),
    )
    setSelectedMember(null)
    setSuccessMessage(
      updated.assigned_sections?.length
        ? `Updated ${updated.name}: assigned sections ${updated.assigned_sections.join(', ')}.`
        : `Cleared all assigned sections for ${updated.name}.`,
    )
  }

  const query = searchQuery.trim().toLowerCase()
  const filteredFaculty = faculty.filter((member) => {
    if (roleFilter !== 'ALL' && member.role !== roleFilter) return false
    if (departmentFilter !== 'ALL' && String(member.dept_id) !== departmentFilter) return false
    const department = departments.find((item) => item.dept_id === member.dept_id)
    const searchable = [
      member.faculty_id,
      member.name,
      member.role,
      department?.dept_name,
      ...(member.assigned_sections ?? []),
    ]
      .join(' ')
      .toLowerCase()
    return searchable.includes(query)
  })

  const paginatedFaculty = filteredFaculty.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  const selectedDepartment = selectedMember
    ? departments.find((item) => item.dept_id === selectedMember.dept_id)
    : null

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand-700">Administration</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          Section assignments
        </h1>
        <p className="mt-2 text-sm text-muted">
          Assign faculty and HODs to sections within their department.
        </p>
      </header>

      {successMessage && (
        <div
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {selectedMember && (
        <section className="dashboard-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-foreground">
              Assign sections for {selectedMember.name}
            </h2>
            <button
              aria-label="Close section assignment form"
              className="rounded p-1 text-muted hover:bg-brand-50 hover:text-foreground"
              onClick={() => setSelectedMember(null)}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <SectionAssignmentForm
            department={selectedDepartment}
            key={selectedMember.faculty_id}
            member={selectedMember}
            onCancel={() => setSelectedMember(null)}
            onSave={handleSaveSections}
          />
        </section>
      )}

      <ErrorMessage className="dashboard-card p-4" message={pageError} />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          label="Filter by role"
          onChange={(value) => {
            setRoleFilter(value)
            setCurrentPage(1)
          }}
          options={roleFilters}
          value={roleFilter}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Filter by department"
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            onChange={(event) => {
              setDepartmentFilter(event.target.value)
              setCurrentPage(1)
            }}
            value={departmentFilter}
          >
            <option value="ALL">All departments</option>
            {departments.map((department) => (
              <option key={department.dept_id} value={String(department.dept_id)}>
                {department.dept_name}
              </option>
            ))}
          </select>
          <SearchBar
            label="Search faculty or sections"
            onChange={(value) => {
              setSearchQuery(value)
              setCurrentPage(1)
            }}
            placeholder="Search faculty, department, or section"
            value={searchQuery}
          />
        </div>
      </div>

      <section aria-label="Faculty section assignments" className="dashboard-card overflow-hidden">
        {isLoading ? (
          <LoadingIndicator className="p-6" message="Loading section assignments…" />
        ) : filteredFaculty.length === 0 ? (
          <p className="p-6 text-sm text-muted">No faculty records match the current filters.</p>
        ) : (
          <>
            <DataTable ariaLabel="Section assignments" className="min-w-[760px]">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold" scope="col">Faculty ID</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Name</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Role</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Department</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Assigned sections</th>
                  <th className="px-5 py-3 text-right font-semibold" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedFaculty.map((member) => {
                  const department = departments.find((item) => item.dept_id === member.dept_id)
                  return (
                    <tr key={member.faculty_id}>
                      <td className="px-5 py-4 text-muted">{member.faculty_id}</td>
                      <th className="px-5 py-4 font-medium text-foreground" scope="row">
                        {member.name}
                      </th>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                          {member.role}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {department?.dept_name ?? member.dept_id}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {member.assigned_sections?.length
                          ? member.assigned_sections.join(', ')
                          : 'None'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
                          onClick={() => {
                            setSuccessMessage('')
                            setSelectedMember(member)
                          }}
                          type="button"
                        >
                          <Layers aria-hidden="true" className="size-4" />
                          <span>Assign sections</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
            <Pagination
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              totalItems={filteredFaculty.length}
            />
          </>
        )}
      </section>
    </div>
  )
}
