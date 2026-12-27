import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getDepartments } from '../services/departmentService.js'
import { getFaculty } from '../services/facultyService.js'
import {
  createStudent,
  deleteStudent,
  getStudents,
  updateStudent,
} from '../services/studentService.js'
import DataTable from '../components/ui/DataTable.jsx'
import ErrorMessage from '../components/ui/ErrorMessage.jsx'
import FormField from '../components/ui/FormField.jsx'
import LoadingIndicator from '../components/ui/LoadingIndicator.jsx'
import Pagination from '../components/ui/Pagination.jsx'
import SearchBar from '../components/ui/SearchBar.jsx'

function StudentForm({ student, departments, faculty, onCancel, onSave }) {
  const [name, setName] = useState(student?.name ?? '')
  const [password, setPassword] = useState('')
  const [departmentId, setDepartmentId] = useState(
    student ? String(student.dept_id) : '',
  )
  const [facultyId, setFacultyId] = useState(
    student ? String(student.faculty_id) : '',
  )
  const [section, setSection] = useState(student?.section ?? '')
  const [academicYear, setAcademicYear] = useState(student?.academic_year ?? '')
  const [isCr, setIsCr] = useState(student?.cr ?? false)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const selectedDepartment = departments.find(
    (department) => String(department.dept_id) === departmentId,
  )
  const departmentFaculty = faculty.filter(
    (member) => String(member.dept_id) === departmentId,
  )

  function handleDepartmentChange(event) {
    setDepartmentId(event.target.value)
    setFacultyId('')
    setSection('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSaving(true)

    const payload = {
      name: name.trim(),
      dept_id: Number(departmentId),
      faculty_id: Number(facultyId),
      section,
      academic_year: academicYear.trim(),
      cr: isCr,
    }

    if (password.trim()) {
      payload.password = password
    }

    try {
      await onSave(payload)
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save this student.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField htmlFor="student-name" label="Name">
          <input
            autoComplete="name"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="student-name"
            maxLength={150}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </FormField>
        <FormField
          hint={student ? 'Leave blank to keep the current password (min 8 characters).' : 'Minimum 8 characters.'}
          htmlFor="student-password"
          label={student ? 'New password (optional)' : 'Temporary password'}
        >
          <input
            autoComplete="new-password"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="student-password"
            maxLength={72}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required={!student}
            type="password"
            value={password}
          />
        </FormField>
        <FormField htmlFor="student-department" label="Department">
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="student-department"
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
          hint={
            departmentId && departmentFaculty.length === 0
              ? 'Register faculty in this department before assigning a student.'
              : ''
          }
          htmlFor="student-faculty"
          label="Assigned faculty"
        >
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 disabled:bg-brand-50"
            disabled={!departmentId || departmentFaculty.length === 0}
            id="student-faculty"
            onChange={(event) => setFacultyId(event.target.value)}
            required
            value={facultyId}
          >
            <option value="" disabled>
              Select faculty
            </option>
            {departmentFaculty.map((member) => (
              <option key={member.faculty_id} value={member.faculty_id}>
                {member.name} ({member.role})
              </option>
            ))}
          </select>
        </FormField>
        <FormField htmlFor="student-section" label="Section">
          <select
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 disabled:bg-brand-50"
            disabled={!departmentId || !selectedDepartment?.dept_sections?.length}
            id="student-section"
            onChange={(event) => setSection(event.target.value)}
            required
            value={section}
          >
            <option value="" disabled>
              Select a section
            </option>
            {selectedDepartment?.dept_sections?.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </FormField>
        <FormField htmlFor="student-academic-year" label="Academic year">
          <input
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            id="student-academic-year"
            onChange={(event) => setAcademicYear(event.target.value)}
            placeholder="e.g. 2025-2026"
            required
            value={academicYear}
          />
        </FormField>
      </div>
      <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
        <input
          checked={isCr}
          className="size-4 accent-brand-600"
          onChange={(event) => setIsCr(event.target.checked)}
          type="checkbox"
        />
        Class representative (CR)
      </label>
      <ErrorMessage message={error} />
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={
            isSaving ||
            departments.length === 0 ||
            !departmentFaculty.length ||
            !selectedDepartment?.dept_sections?.length
          }
          type="submit"
        >
          {isSaving ? 'Saving…' : student ? 'Save changes' : 'Register student'}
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

export default function StudentManagementPage() {
  const [students, setStudents] = useState([])
  const [departments, setDepartments] = useState([])
  const [faculty, setFaculty] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [editingStudent, setEditingStudent] = useState(null)
  const [isCreating, setIsCreating] = useState(false)
  const [deletingStudentId, setDeletingStudentId] = useState(null)
  const [studentToDelete, setStudentToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  async function loadData() {
    setPageError('')
    setIsLoading(true)
    setCurrentPage(1)

    try {
      const [studentData, departmentData, facultyData] = await Promise.all([
        getStudents(),
        getDepartments(),
        getFaculty(),
      ])
      setStudents(studentData)
      setDepartments(departmentData)
      setFaculty(facultyData)
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Unable to load student records.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function handleSave(payload) {
    if (editingStudent) {
      await updateStudent(editingStudent.student_id, payload)
    } else {
      await createStudent(payload)
    }

    setEditingStudent(null)
    setIsCreating(false)
    await loadData()
  }

  function handleDelete(student) {
    setDeleteError('')
    setStudentToDelete(student)
  }

  async function confirmDelete() {
    if (!studentToDelete) {
      return
    }

    setDeletingStudentId(studentToDelete.student_id)
    setDeleteError('')

    try {
      await deleteStudent(studentToDelete.student_id)
      setStudentToDelete(null)
      await loadData()
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, 'Unable to delete this student.'))
    } finally {
      setDeletingStudentId(null)
    }
  }

  function cancelForm() {
    setIsCreating(false)
    setEditingStudent(null)
  }

  const query = searchQuery.trim().toLowerCase()
  const filteredStudents = students.filter((student) => {
    const department = departments.find(
      (item) => String(item.dept_id) === String(student.dept_id),
    )
    const assignedFaculty = faculty.find(
      (member) => String(member.faculty_id) === String(student.faculty_id),
    )
    const searchableText = [
      student.student_id,
      student.name,
      department?.dept_name,
      assignedFaculty?.name,
      student.academic_year,
      student.section,
      student.cr ? 'cr representative' : '',
    ]
      .join(' ')
      .toLowerCase()

    return searchableText.includes(query)
  })
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-700">Administration</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Students
          </h1>
          <p className="mt-2 text-sm text-muted">
            Manage student accounts, departments, sections, and CR assignments.
          </p>
        </div>
        {!isCreating && !editingStudent && (
          <button
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            onClick={() => setIsCreating(true)}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Register student
          </button>
        )}
      </header>

      <SearchBar
        label="Search students"
        onChange={(value) => {
          setSearchQuery(value)
          setCurrentPage(1)
        }}
        placeholder="Search students, department, or faculty"
        value={searchQuery}
      />

      {(isCreating || editingStudent) && (
        <section className="dashboard-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-foreground">
              {editingStudent ? 'Update student' : 'Register student'}
            </h2>
            <button
              aria-label="Close student form"
              className="rounded p-1 text-muted hover:bg-brand-50 hover:text-foreground"
              onClick={cancelForm}
              type="button"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <StudentForm
            departments={departments}
            faculty={faculty}
            key={editingStudent?.student_id ?? 'new-student'}
            onCancel={cancelForm}
            onSave={handleSave}
            student={editingStudent}
          />
        </section>
      )}

      <ErrorMessage className="dashboard-card p-4" message={pageError} />

      <section aria-label="Student list" className="dashboard-card overflow-hidden">
        {isLoading ? (
          <LoadingIndicator className="p-6" message="Loading students…" />
        ) : filteredStudents.length === 0 ? (
          <p className="p-6 text-sm text-muted">
            {searchQuery ? 'No students match your search.' : 'No students have been registered yet.'}
          </p>
        ) : (
          <>
            <DataTable ariaLabel="Student list" className="min-w-[900px]">
              <thead className="bg-brand-50 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold" scope="col">Student ID</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Name</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Department</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Faculty</th>
                  <th className="px-5 py-3 font-semibold" scope="col">Year / section</th>
                  <th className="px-5 py-3 font-semibold" scope="col">CR</th>
                  <th className="px-5 py-3 text-right font-semibold" scope="col">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedStudents.map((student) => {
                  const department = departments.find(
                    (item) => String(item.dept_id) === String(student.dept_id),
                  )
                  const assignedFaculty = faculty.find(
                    (member) => String(member.faculty_id) === String(student.faculty_id),
                  )

                  return (
                    <tr key={student.student_id}>
                      <td className="px-5 py-4 text-muted">{student.student_id}</td>
                      <th className="px-5 py-4 font-medium text-foreground" scope="row">
                        {student.name}
                      </th>
                      <td className="px-5 py-4 text-muted">
                        {department?.dept_name ?? student.dept_id}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {assignedFaculty?.name ?? student.faculty_id}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {student.academic_year} / {student.section}
                      </td>
                      <td className="px-5 py-4">
                        {student.cr ? (
                          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                            Yes
                          </span>
                        ) : (
                          <span className="text-muted">No</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            aria-label={`Edit ${student.name}`}
                            className="rounded-lg p-2 text-brand-700 hover:bg-brand-50"
                            onClick={() => {
                              setIsCreating(false)
                              setEditingStudent(student)
                            }}
                            type="button"
                          >
                            <Pencil aria-hidden="true" className="size-4" />
                          </button>
                          <button
                            aria-label={`Delete ${student.name}`}
                            className="rounded-lg p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                            disabled={deletingStudentId === student.student_id}
                            onClick={() => handleDelete(student)}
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
              totalItems={filteredStudents.length}
            />
          </>
        )}
      </section>

      <p className="text-sm text-muted">
        Need to add departments or faculty first?{' '}
        <Link className="font-semibold text-brand-700 hover:underline" to="/admin/departments">
          Departments
        </Link>
        {' · '}
        <Link className="font-semibold text-brand-700 hover:underline" to="/admin/faculty">
          Faculty
        </Link>
      </p>
      {studentToDelete && (
        <ConfirmDialog
          confirmLabel="Delete student"
          error={deleteError}
          isDestructive
          isLoading={deletingStudentId !== null}
          message={`Delete ${studentToDelete.name}? This action cannot be undone.`}
          onCancel={() => setStudentToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete student"
        />
      )}
    </div>
  )
}
