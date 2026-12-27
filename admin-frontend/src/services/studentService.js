import api from './api.js'

const studentsPath = '/admin/students'
const pageSize = 100

export async function getStudents({ deptId, section, academicYear, cr } = {}) {
  const all = []
  let offset = 0

  while (true) {
    const params = { limit: pageSize, offset }
    if (deptId) params.dept_id = deptId
    if (section) params.section = section
    if (academicYear) params.academic_year = academicYear
    if (typeof cr === 'boolean') params.cr = cr

    const { data } = await api.get(studentsPath, { params })

    if (!Array.isArray(data)) {
      throw new Error('The students endpoint returned an invalid response.')
    }

    all.push(...data)
    if (data.length < pageSize) {
      return all
    }
    offset += data.length
  }
}

export async function createStudent(student) {
  const { data } = await api.post(studentsPath, student)
  return data
}

export async function updateStudent(studentId, student) {
  const { data } = await api.put(
    `${studentsPath}/${encodeURIComponent(studentId)}`,
    student,
  )
  return data
}

export async function deleteStudent(studentId) {
  await api.delete(`${studentsPath}/${encodeURIComponent(studentId)}`)
}
