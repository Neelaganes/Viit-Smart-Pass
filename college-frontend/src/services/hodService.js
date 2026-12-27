import api from './api.js'

const PAGE_SIZE = 100
const HOD_RELEVANT_STATUSES = ['PENDING_HOD', 'PENDING_PRINCIPAL', 'APPROVED', 'REJECTED']

export async function getHodDepartment() {
  const { data } = await api.get('/hod/department')
  return data
}

export async function getHodRequests({
  reqStatus,
  reqType,
  section,
  academicYear,
  limit = 50,
  offset = 0,
} = {}) {
  const params = { limit, offset }
  if (reqStatus) params.req_status = reqStatus
  if (reqType) params.req_type = reqType
  if (section) params.section = section
  if (academicYear) params.academic_year = academicYear
  const { data } = await api.get('/hod/requests', { params })
  return Array.isArray(data) ? data : []
}

async function getAllHodRequestsByStatus(reqStatus, filters = {}) {
  const all = []
  let offset = 0

  while (true) {
    const batch = await getHodRequests({
      ...filters,
      reqStatus,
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

/**
 * Fetch all requests across HOD-relevant statuses because GET /hod/requests
 * defaults to req_status=PENDING_HOD when omitted.
 */
export async function getAllHodRequests({ reqStatus, reqType, section, academicYear } = {}) {
  if (reqStatus) {
    return getAllHodRequestsByStatus(reqStatus, { reqType, section, academicYear })
  }

  const results = await Promise.all(
    HOD_RELEVANT_STATUSES.map((status) =>
      getAllHodRequestsByStatus(status, { reqType, section, academicYear }),
    ),
  )

  const byId = new Map()
  for (const row of results.flat()) {
    byId.set(row.req_id, row)
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}

export async function getHodApprovedPermissions({
  section,
  academicYear,
  reqType,
  activeOnly = false,
  limit = 50,
  offset = 0,
} = {}) {
  const params = { active_only: Boolean(activeOnly), limit, offset }
  if (section) params.section = section
  if (academicYear) params.academic_year = academicYear
  if (reqType) params.req_type = reqType
  const { data } = await api.get('/hod/approved-permissions', { params })
  return Array.isArray(data) ? data : []
}

export async function getAllHodApprovedPermissions({
  section,
  academicYear,
  reqType,
  activeOnly = false,
} = {}) {
  const all = []
  let offset = 0

  while (true) {
    const batch = await getHodApprovedPermissions({
      section,
      academicYear,
      reqType,
      activeOnly,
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

export async function submitHodDecision(requestId, approved) {
  const { data } = await api.post(
    `/hod/requests/${encodeURIComponent(requestId)}/decision`,
    { approved: Boolean(approved) },
  )
  return data
}
