export const REQUEST_TYPES = Object.freeze([
  { value: 'INTERNSHIP', label: 'Internship', description: 'Requires Faculty, HOD, and Principal approval.' },
  { value: 'HEALTH_LEAVE', label: 'Health Leave', description: 'Requires Faculty and HOD approval.' },
  { value: 'PERSONAL_LEAVE', label: 'Personal Leave', description: 'Requires Faculty and HOD approval.' },
  { value: 'OTHER', label: 'Other', description: 'Requires Faculty and HOD approval.' },
])

export const REQUEST_TYPE_LABELS = Object.freeze({
  INTERNSHIP: 'Internship',
  HEALTH_LEAVE: 'Health Leave',
  PERSONAL_LEAVE: 'Personal Leave',
  OTHER: 'Other',
})

export const REQUEST_STATUSES = Object.freeze({
  PENDING_FACULTY: 'PENDING_FACULTY',
  PENDING_HOD: 'PENDING_HOD',
  PENDING_PRINCIPAL: 'PENDING_PRINCIPAL',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
})

export const REQUEST_STATUS_LABELS = Object.freeze({
  PENDING_FACULTY: 'Pending Faculty',
  PENDING_HOD: 'Pending HOD',
  PENDING_PRINCIPAL: 'Pending Principal',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
})

export const REQUEST_STATUS_BADGE_CLASS = Object.freeze({
  PENDING_FACULTY: 'badge-pending',
  PENDING_HOD: 'badge-info',
  PENDING_PRINCIPAL: 'badge-brand',
  APPROVED: 'badge-approved',
  REJECTED: 'badge-rejected',
})

export const ACADEMIC_YEARS = Object.freeze(['1', '2', '3', '4'])
