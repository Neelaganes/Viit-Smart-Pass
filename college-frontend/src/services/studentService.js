import api from './api.js'

const PAGE_SIZE = 100

export async function getStudentProfile() {
  const { data } = await api.get('/students/me')
  return data
}

export async function getStudentRequests({ reqStatus, limit = 50, offset = 0 } = {}) {
  const params = { limit, offset }
  if (reqStatus) params.req_status = reqStatus
  const { data } = await api.get('/students/requests', { params })
  return Array.isArray(data) ? data : []
}

export async function getAllStudentRequests({ reqStatus } = {}) {
  const all = []
  let offset = 0

  while (true) {
    const batch = await getStudentRequests({ reqStatus, limit: PAGE_SIZE, offset })
    all.push(...batch)
    if (batch.length < PAGE_SIZE) {
      return all
    }
    offset += batch.length
  }
}

export async function getStudentActivePermissions() {
  const { data } = await api.get('/students/active-permissions')
  return Array.isArray(data) ? data : []
}

export async function getCrSectionPermissions() {
  const { data } = await api.get('/students/cr/section-permissions')
  return Array.isArray(data) ? data : []
}
