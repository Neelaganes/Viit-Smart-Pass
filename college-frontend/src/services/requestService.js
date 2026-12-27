import api from './api.js'

export async function createPermissionRequest({ from_datetime, to_datetime, req_type, reason }) {
  const body = {
    from_datetime,
    to_datetime,
    req_type,
  }
  const cleanedReason = typeof reason === 'string' ? reason.trim() : ''
  if (cleanedReason) {
    body.reason = cleanedReason
  }
  const { data } = await api.post('/requests/create', body)
  return data
}

export async function getRequestById(requestId) {
  const { data } = await api.get(`/requests/${encodeURIComponent(requestId)}`)
  return data
}

export async function updateRequestStatus(requestId, approved) {
  const { data } = await api.patch(`/requests/${encodeURIComponent(requestId)}/status`, {
    approved: Boolean(approved),
  })
  return data
}
