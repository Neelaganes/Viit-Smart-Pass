import api from './api.js'

const facultyPath = '/admin/faculty'
const pageSize = 100

export async function getFaculty({ deptId, role } = {}) {
  const all = []
  let offset = 0

  while (true) {
    const params = { limit: pageSize, offset }
    if (deptId) params.dept_id = deptId
    if (role) params.role = role

    const { data } = await api.get(facultyPath, { params })

    if (!Array.isArray(data)) {
      throw new Error('The faculty endpoint returned an invalid response.')
    }

    all.push(...data)
    if (data.length < pageSize) {
      return all
    }
    offset += data.length
  }
}

export async function createFaculty(faculty) {
  const { data } = await api.post(facultyPath, faculty)
  return data
}

export async function updateFaculty(facultyId, faculty) {
  const { data } = await api.put(
    `${facultyPath}/${encodeURIComponent(facultyId)}`,
    faculty,
  )
  return data
}

export async function assignFacultySections(facultyId, assignedSections) {
  const { data } = await api.put(
    `${facultyPath}/${encodeURIComponent(facultyId)}/sections`,
    { assigned_sections: assignedSections },
  )
  return data
}

export async function deleteFaculty(facultyId) {
  await api.delete(`${facultyPath}/${encodeURIComponent(facultyId)}`)
}
