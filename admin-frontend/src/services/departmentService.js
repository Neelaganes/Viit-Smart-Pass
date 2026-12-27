import api from './api.js'

const departmentsPath = '/admin/departments'
const pageSize = 100

export async function getDepartments() {
  const all = []
  let offset = 0

  while (true) {
    const { data } = await api.get(departmentsPath, {
      params: { limit: pageSize, offset },
    })

    if (!Array.isArray(data)) {
      throw new Error('The departments endpoint returned an invalid response.')
    }

    all.push(...data)
    if (data.length < pageSize) {
      return all
    }
    offset += data.length
  }
}

export async function createDepartment(department) {
  const { data } = await api.post(departmentsPath, department)
  return data
}

export async function updateDepartment(departmentId, department) {
  const { data } = await api.put(
    `${departmentsPath}/${encodeURIComponent(departmentId)}`,
    department,
  )
  return data
}

export async function deleteDepartment(departmentId) {
  await api.delete(`${departmentsPath}/${encodeURIComponent(departmentId)}`)
}
