import { getDepartments } from './departmentService.js'
import { getFaculty } from './facultyService.js'
import { getStudents } from './studentService.js'

export async function getAdminOverview() {
  const [departments, facultyMembers, students] = await Promise.all([
    getDepartments(),
    getFaculty(),
    getStudents(),
  ])

  const hodCount = facultyMembers.filter((member) => member.role === 'HOD').length
  const facultyCount = facultyMembers.filter((member) => member.role === 'FACULTY').length

  return {
    departments: departments.length,
    faculty: facultyCount,
    hods: hodCount,
    students: students.length,
  }
}
