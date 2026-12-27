import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { getApiErrorMessage } from '../services/api.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import {
  createDepartment,
  deleteDepartment,
  getDepartments,
  updateDepartment,
} from '../services/departmentService.js'
import DataTable from '../components/ui/DataTable.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import FormField from '../components/ui/FormField.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import SearchBar from '../components/ui/SearchBar.jsx'

function DepartmentForm({ department, onCancel, onSave }) {
  const [deptName, setDeptName] = useState(department?.dept_name ?? '')
  const [sectionsText, setSectionsText] = useState(
    department?.dept_sections?.join(', ') ?? '',
  )
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    const deptSections = sectionsText
      .split(/[\n,]/)
      .map((section) => section.trim())
      .filter(Boolean)
    const payload = {
      dept_name: deptName.trim(),
      dept_sections: deptSections,
      total_dept_sections: deptSections.length,
    }

    try {
      await onSave(payload)
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save this department.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <FormField htmlFor="dept-name" label="Department name">
        <input
          autoComplete="organization"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          id="dept-name"
          maxLength={100}
          onChange={(event) => setDeptName(event.target.value)}
          required
          value={deptName}
        />
      </FormField>
      <FormField
        hint={`${sectionsText.split(/[\n,]/).map((section) => section.trim()).filter(Boolean).length} sections`}
        htmlFor="dept-sections"
        label="Sections"
      >
        <textarea
          className="min-h-24 w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          id="dept-sections"
          onChange={(event) => setSectionsText(event.target.value)}
          placeholder="Enter section names separated by commas or new lines"
          value={sectionsText}
        />
      </FormField>
      <ErrorMessage message={error} />
      <div className="flex flex-wrap gap-2">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? 'Saving…' : 'Save department'}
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

export default function DepartmentManagementPage() {
  const [departments, setDepartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [editingDepartment, setEditingDepartment] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [deletingDepartmentId, setDeletingDepartmentId] = useState(null)
  const [departmentToDelete, setDepartmentToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  async function loadDepartments() {
    setPageError('')
    setIsLoading(true)
    setCurrentPage(1)

    try {
      setDepartments(await getDepartments())
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Unable to load departments.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadDepartments()
  }, [])

  async function handleSave(payload) {
    if (editingDepartment) {
      await updateDepartment(editingDepartment.dept_id, payload)
    } else {
      await createDepartment(payload)
    }

    setEditingDepartment(null)
    setIsCreating(false)
    await loadDepartments()
  }

  function handleDelete(department) {
    setDeleteError('')
    setDepartmentToDelete(department)
  }

  async function confirmDelete() {
    if (!departmentToDelete) {
      return
    }

    setDeletingDepartmentId(departmentToDelete.dept_id)
    setDeleteError('')

    try {
      await deleteDepartment(departmentToDelete.dept_id)
      setDepartmentToDelete(null)
      await loadDepartments()
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, 'Unable to delete this department.'))
    } finally {
      setDeletingDepartmentId(null)
    }
  }

  function cancelForm() {
    setIsCreating(false)
    setEditingDepartment(null)
  }

  const filteredDepartments = departments.filter((department) => {
    const query = searchQuery.trim().toLowerCase()
    return (
      department.dept_name.toLowerCase().includes(query) ||
      department.dept_sections.join(' ').toLowerCase().includes(query)
    )
  })
  const paginatedDepartments = filteredDepartments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-700">Administration</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Departments
          </h1>
          <p className="mt-2 text-sm text-muted">
            Create and maintain departments and their sections.
          </p>
        </div>
        {!isCreating && !editingDepartment && (
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            onClick={() => setIsCreating(true)}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add department
          </button>
        )}
      </header>

      <SearchBar
        label="Search departments"
        onChange={(value) => {
          setSearchQuery(value)
          setCurrentPage(1)
        }}
        placeholder="Search departments or sections"
        value={searchQuery}
      />

      {(isCreating || editingDepartment) && (
        <section className="dashboard-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-foreground">
              {editingDepartment ? 'Update department' : 'Create department'}
            </h2>
            <button
              aria-label="Close department form"
              className="rounded p-1 text-muted hover:bg-brand-50 hover:text-foreground"
              onClick={cancelForm}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <DepartmentForm
            department={editingDepartment}
            key={editingDepartment?.dept_id ?? 'new-department'}
            onCancel={cancelForm}
            onSave={handleSave}
          />
        </section>
      )}

      <ErrorMessage className="dashboard-card p-4" message={pageError} />

      <section aria-label="Department list" className="dashboard-card overflow-hidden">
        {isLoading ? (
          <LoadingIndicator className="p-6" message="Loading departments…" />
        ) : filteredDepartments.length === 0 ? (
          <p className="p-6 text-sm text-muted">
            {searchQuery ? 'No departments match your search.' : 'No departments have been created yet.'}
          </p>
        ) : (
          <>
            <DataTable ariaLabel="Departments" className="min-w-[640px]">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold" scope="col">
                    Department
                  </th>
                  <th className="px-5 py-3 font-semibold" scope="col">
                    Sections
                  </th>
                  <th className="px-5 py-3 font-semibold" scope="col">
                    Total sections
                  </th>
                  <th className="px-5 py-3 text-right font-semibold" scope="col">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedDepartments.map((department) => (
                  <tr key={department.dept_id}>
                    <th className="px-5 py-4 font-medium text-foreground" scope="row">
                      {department.dept_name}
                    </th>
                    <td className="px-5 py-4 text-muted">
                      {department.dept_sections?.length
                        ? department.dept_sections.join(', ')
                        : 'No sections'}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {department.total_dept_sections}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          aria-label={`Edit ${department.dept_name}`}
                          className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"
                          onClick={() => {
                            setIsCreating(false)
                            setEditingDepartment(department)
                          }}
                          type="button"
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                        </button>
                        <button
                          aria-label={`Delete ${department.dept_name}`}
                          className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                          disabled={deletingDepartmentId === department.dept_id}
                          onClick={() => handleDelete(department)}
                          type="button"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination
              currentPage={currentPage}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              totalItems={filteredDepartments.length}
            />
          </>
        )}
      </section>
      {departmentToDelete && (
        <ConfirmDialog
          confirmLabel="Delete department"
          error={deleteError}
          isDestructive
          isLoading={deletingDepartmentId !== null}
          message={`Delete ${departmentToDelete.dept_name}? This action cannot be undone.`}
          onCancel={() => setDepartmentToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete department"
        />
      )}
    </div>
  )
}
