import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getDepartments } from '../services/departmentService.js'
import {
  createFaculty,
  deleteFaculty,
  getFaculty,
  updateFaculty,
} from '../services/facultyService.js'
import DataTable from '../components/ui/DataTable.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import FilterTabs from '../components/ui/FilterTabs.jsx'
import FormField from '../components/ui/FormField.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import SearchBar from '../components/ui/SearchBar.jsx'

const roleFilters = [
  { value: 'ALL', label: 'All' },
  { value: 'FACULTY', label: 'Faculty' },
  { value: 'HOD', label: 'HODs' },
]

function FacultyForm({ faculty, departments, initialRole, onCancel, onSave }) {
  const [name, setName] = useState(faculty?.name ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(faculty?.role ?? initialRole)
  const [departmentId, setDepartmentId] = useState(
    faculty ? String(faculty.dept_id) : '',
  )
  const [assignedSections, setAssignedSections] = useState(
    faculty?.assigned_sections ?? [],
  )
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const selectedDepartment = departments.find(
    (department) => String(department.dept_id) === departmentId,
  )
  const availableSections = selectedDepartment?.dept_sections ?? []

  function handleDepartmentChange(event) {
    setDepartmentId(event.target.value)
    setAssignedSections([])
  }

  function toggleSection(section) {
    setAssignedSections((currentSections) =>
      currentSections.includes(section)
        ? currentSections.filter((item) => item !== section)
        : [...currentSections, section],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    const payload = {
      name: name.trim(),
      role,
      dept_id: Number(departmentId),
      assigned_sections: assignedSections,
    }

    if (password.trim()) {
      payload.password = password
    }

    try {
      await onSave(payload)
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save this faculty account.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField htmlFor="faculty-name" label="Name">
          <input
            autoComplete="name"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="faculty-name"
            maxLength={150}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </FormField>
        <FormField htmlFor="faculty-role" label="Role">
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="faculty-role"
            onChange={(event) => setRole(event.target.value)}
            value={role}
          >
            <option value="FACULTY">Faculty</option>
            <option value="HOD">HOD</option>
          </select>
        </FormField>
        <FormField
          hint={departments.length === 0 ? 'Add a department before registering faculty.' : ''}
          htmlFor="faculty-department"
          label="Department"
        >
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="faculty-department"
            onChange={handleDepartmentChange}
            required
            value={departmentId}
          >
            <option value="" disabled>
              Select a department
            </option>
            {departments.map((department) => (
              <option key={department.dept_id} value={department.dept_id}>
                {department.dept_name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          hint={faculty ? 'Leave blank to keep the current password (min 8 characters).' : 'Minimum 8 characters.'}
          htmlFor="faculty-password"
          label={faculty ? 'New password (optional)' : 'Temporary password'}
        >
          <input
            autoComplete="new-password"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="faculty-password"
            maxLength={72}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required={!faculty}
            type="password"
            value={password}
          />
        </FormField>
      </div>

      <fieldset className="rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-medium text-foreground">
          Assigned sections
        </legend>
        {!departmentId ? (
          <p className="text-sm text-muted">Select a department to view its sections.</p>
        ) : availableSections.length === 0 ? (
          <p className="text-sm text-muted">This department has no sections configured.</p>
        ) : (
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {availableSections.map((section) => (
              <label className="inline-flex items-center gap-2 text-sm text-foreground" key={section}>
                <input
                  checked={assignedSections.includes(section)}
                  className="size-4 accent-brand-600"
                  onChange={() => toggleSection(section)}
                  type="checkbox"
                />
                {section}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <ErrorMessage message={error} />
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSaving || departments.length === 0}
          type="submit"
        >
          {isSaving ? 'Saving…' : faculty ? 'Save changes' : 'Register'}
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

export default function FacultyManagementPage({ initialRole = 'ALL' }) {
  const [faculty, setFaculty] = useState([])
  const [departments, setDepartments] = useState([])
  const [filter, setFilter] = useState(initialRole)
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [editingFaculty, setEditingFaculty] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [deletingFacultyId, setDeletingFacultyId] = useState(null)
  const [facultyToDelete, setFacultyToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  async function loadData() {
    setPageError('')
    setIsLoading(true)
    setCurrentPage(1)

    try {
      const [facultyData, departmentData] = await Promise.all([
        getFaculty(),
        getDepartments(),
      ])
      setFaculty(facultyData)
      setDepartments(departmentData)
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Unable to load faculty records.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    setFilter(initialRole)
    setCurrentPage(1)
    setIsCreating(false)
    setEditingFaculty(null)
  }, [initialRole])

  useEffect(() => {
    loadData()
  }, [])

  async function handleSave(payload) {
    if (editingFaculty) {
      await updateFaculty(editingFaculty.faculty_id, payload)
    } else {
      await createFaculty(payload)
    }

    setEditingFaculty(null)
    setIsCreating(false)
    await loadData()
  }

  function handleDelete(member) {
    setDeleteError('')
    setFacultyToDelete(member)
  }

  async function confirmDelete() {
    if (!facultyToDelete) {
      return
    }

    setDeletingFacultyId(facultyToDelete.faculty_id)
    setDeleteError('')

    try {
      await deleteFaculty(facultyToDelete.faculty_id)
      setFacultyToDelete(null)
      await loadData()
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, 'Unable to delete this faculty account.'))
    } finally {
      setDeletingFacultyId(null)
    }
  }

  function cancelForm() {
    setIsCreating(false)
    setEditingFaculty(null)
  }

  const query = searchQuery.trim().toLowerCase()
  const filteredFaculty = faculty.filter((member) => {
    const department = departments.find(
      (item) => String(item.dept_id) === String(member.dept_id),
    )
    const matchesRole = filter === 'ALL' || member.role === filter
    const searchableText = [
      member.name,
      member.faculty_id,
      member.role,
      department?.dept_name,
      ...(member.assigned_sections ?? []),
    ]
      .join(' ')
      .toLowerCase()

    return matchesRole && searchableText.includes(query)
  })
  const paginatedFaculty = filteredFaculty.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )
  const pageTitle = initialRole === 'HOD' ? 'HOD management' : 'Faculty & HOD management'

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-700">Administration</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            {pageTitle}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Register faculty, manage HOD roles, departments, and section assignments.
          </p>
        </div>
        {!isCreating && !editingFaculty && (
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            onClick={() => setIsCreating(true)}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            {initialRole === 'HOD' ? 'Register HOD' : 'Register faculty'}
          </button>
        )}
      </header>

      {(isCreating || editingFaculty) && (
        <section className="dashboard-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-foreground">
              {editingFaculty ? 'Update account' : 'Register account'}
            </h2>
            <button
              aria-label="Close faculty form"
              className="rounded p-1 text-muted hover:bg-brand-50 hover:text-foreground"
              onClick={cancelForm}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <FacultyForm
            departments={departments}
            faculty={editingFaculty}
            initialRole={initialRole === 'HOD' ? 'HOD' : 'FACULTY'}
            key={editingFaculty?.faculty_id ?? `new-${initialRole}`}
            onCancel={cancelForm}
            onSave={handleSave}
          />
        </section>
      )}

      <ErrorMessage className="dashboard-card p-4" message={pageError} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterTabs
          label="Filter faculty by role"
          onChange={(value) => {
            setFilter(value)
            setCurrentPage(1)
          }}
          options={roleFilters}
          value={filter}
        />
        <SearchBar
          label="Search faculty"
          onChange={(value) => {
            setSearchQuery(value)
            setCurrentPage(1)
          }}
          placeholder="Search faculty, department, or section"
          value={searchQuery}
        />
      </div>

      <section aria-label="Faculty and HOD list" className="dashboard-card overflow-hidden">
        {isLoading ? (
          <LoadingIndicator className="p-6" message="Loading faculty…" />
        ) : filteredFaculty.length === 0 ? (
          <p className="p-6 text-sm text-muted">No records found for this role.</p>
        ) : (
          <>
            <DataTable ariaLabel="Faculty and HOD list" className="min-w-[760px]">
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
                  const department = departments.find(
                    (item) => String(item.dept_id) === String(member.dept_id),
                  )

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
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            aria-label={`Edit ${member.name}`}
                            className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"
                            onClick={() => {
                              setIsCreating(false)
                              setEditingFaculty(member)
                            }}
                            type="button"
                          >
                            <Pencil aria-hidden="true" className="size-4" />
                          </button>
                          <button
                            aria-label={`Delete ${member.name}`}
                            className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                            disabled={deletingFacultyId === member.faculty_id}
                            onClick={() => handleDelete(member)}
                            type="button"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </button>
                        </div>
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

      <p className="text-sm text-muted">
        Need to add a department first?{' '}
        <Link className="font-semibold text-brand-700 hover:underline" to="/admin/departments">
          Manage departments
        </Link>
      </p>
      {facultyToDelete && (
        <ConfirmDialog
          confirmLabel="Delete account"
          error={deleteError}
          isDestructive
          isLoading={deletingFacultyId !== null}
          message={`Delete ${facultyToDelete.name}? This action cannot be undone.`}
          onCancel={() => setFacultyToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete faculty account"
        />
      )}
    </div>
  )
}
