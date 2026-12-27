import api from './api.js'

const PAGE_SIZE = 100

export async function getFacultyRequests({ reqStatus, limit = 50, offset = 0 } = {}) {
  const params = { limit, offset }
  if (reqStatus) params.req_status = reqStatus
  const { data } = await api.get('/faculty/requests', { params })
  return Array.isArray(data) ? data : []
}

export async function getAllFacultyRequests({ reqStatus } = {}) {
  const all = []
  let offset = 0

  while (true) {
    const batch = await getFacultyRequests({ reqStatus, limit: PAGE_SIZE, offset })
    all.push(...batch)
    if (batch.length < PAGE_SIZE) {
      return all
    }
    offset += batch.length
  }
}

export async function submitFacultyDecision(requestId, approved) {
  const { data } = await api.post(
    `/faculty/requests/${encodeURIComponent(requestId)}/decision`,
    { approved: Boolean(approved) },
  )
  return data
}

export async function getFacultyStudents({
  section,
  academicYear,
  cr,
  limit = 100,
  offset = 0,
} = {}) {
  const params = { limit, offset }
  if (section) params.section = section
  if (academicYear) params.academic_year = academicYear
  if (typeof cr === 'boolean') params.cr = cr
  const { data } = await api.get('/faculty/students', { params })
  return Array.isArray(data) ? data : []
}

export async function getAllFacultyStudents({ section, academicYear, cr } = {}) {
  const all = []
  let offset = 0

  while (true) {
    const batch = await getFacultyStudents({
      section,
      academicYear,
      cr,
      limit: PAGE_SIZE,
      offset,
    })
    all.push(...batch)
    if (batch.length < PAGE_SIZE) {
      return all
    }
    offset += batch.length
  }
}

export async function assignOrRevokeCr({ studentId, cr }) {
  const { data } = await api.post('/faculty/assign-cr', {
    student_id: Number(studentId),
    cr: Boolean(cr),
  })
  return data
}
