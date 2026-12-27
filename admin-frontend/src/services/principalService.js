import api from './api.js'

const requestStatuses = ['PENDING_PRINCIPAL', 'APPROVED', 'REJECTED']
const pageSize = 100

async function getRequestsByStatus(reqStatus) {
  const requests = []
  let offset = 0

  while (true) {
    const { data } = await api.get('/principal/requests', {
      params: { req_status: reqStatus, limit: pageSize, offset },
    })

    if (!Array.isArray(data)) {
      throw new Error('The principal requests endpoint returned an invalid response.')
    }

    requests.push(...data)

    if (data.length < pageSize) {
      return requests
    }

    offset += data.length
  }
}

export async function getPrincipalRequests() {
  const requestsByStatus = await Promise.all(
    requestStatuses.map((status) => getRequestsByStatus(status)),
  )

  return requestsByStatus
    .flat()
    .sort(
      (first, second) =>
        new Date(second.created_at).getTime() - new Date(first.created_at).getTime(),
    )
}

export async function getPrincipalRequest(requestId) {
  const { data } = await api.get(`/requests/${encodeURIComponent(requestId)}`)

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('The request details endpoint returned an invalid response.')
  }

  return data
}

export async function approvePrincipalRequest(requestId) {
  const { data } = await api.post('/principal/approve', {
    req_id: Number(requestId),
  })
  return data
}

export async function rejectPrincipalRequest(requestId) {
  const { data } = await api.post('/principal/reject', {
    req_id: Number(requestId),
  })
  return data
}
