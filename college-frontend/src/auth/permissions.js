import { ROLES } from './roles.js'

export const PERMISSIONS = Object.freeze({
  // Student & CR operations
  STUDENT_CREATE_REQUEST: 'student:create_request',
  STUDENT_VIEW_OWN_REQUESTS: 'student:view_own_requests',
  STUDENT_VIEW_ACTIVE_PERMISSIONS: 'student:view_active_permissions',
  CR_VIEW_SECTION_PERMISSIONS: 'cr:view_section_permissions',

  // Faculty operations
  FACULTY_VIEW_REQUESTS: 'faculty:view_requests',
  FACULTY_REVIEW_REQUEST: 'faculty:review_request',
  FACULTY_ASSIGN_CR: 'faculty:assign_cr',

  // HOD operations
  HOD_VIEW_REQUESTS: 'hod:view_requests',
  HOD_REVIEW_REQUEST: 'hod:review_request',
  HOD_VIEW_APPROVED_PERMISSIONS: 'hod:view_approved_permissions',
})

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.STUDENT]: new Set([
    PERMISSIONS.STUDENT_CREATE_REQUEST,
    PERMISSIONS.STUDENT_VIEW_OWN_REQUESTS,
    PERMISSIONS.STUDENT_VIEW_ACTIVE_PERMISSIONS,
  ]),
  [ROLES.CR]: new Set([
    PERMISSIONS.STUDENT_CREATE_REQUEST,
    PERMISSIONS.STUDENT_VIEW_OWN_REQUESTS,
    PERMISSIONS.STUDENT_VIEW_ACTIVE_PERMISSIONS,
    PERMISSIONS.CR_VIEW_SECTION_PERMISSIONS,
  ]),
  [ROLES.FACULTY]: new Set([
    PERMISSIONS.FACULTY_VIEW_REQUESTS,
    PERMISSIONS.FACULTY_REVIEW_REQUEST,
    PERMISSIONS.FACULTY_ASSIGN_CR,
  ]),
  [ROLES.HOD]: new Set([
    PERMISSIONS.HOD_VIEW_REQUESTS,
    PERMISSIONS.HOD_REVIEW_REQUEST,
    PERMISSIONS.HOD_VIEW_APPROVED_PERMISSIONS,
  ]),
})

export function hasPermission(role, permission) {
  if (!role || !permission) return false
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false
}

export function getPermissionsForRole(role) {
  return Array.from(ROLE_PERMISSIONS[role] ?? [])
}

export function canAccessPath(role, pathname) {
  if (!role || !pathname) return false
  if (pathname.startsWith('/student/section-permissions')) {
    return role === ROLES.CR
  }
  if (pathname.startsWith('/student')) {
    return role === ROLES.STUDENT || role === ROLES.CR
  }
  if (pathname.startsWith('/faculty')) {
    return role === ROLES.FACULTY
  }
  if (pathname.startsWith('/hod')) {
    return role === ROLES.HOD
  }
  return false
}
