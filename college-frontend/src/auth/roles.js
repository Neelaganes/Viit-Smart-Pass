export const ROLES = Object.freeze({
  STUDENT: 'STUDENT',
  CR: 'CR',
  FACULTY: 'FACULTY',
  HOD: 'HOD',
})

export const LOGIN_ROLES = Object.freeze({
  STUDENT: 'STUDENT',
  CR: 'CR',
  FACULTY: 'FACULTY',
  HOD: 'HOD',
})

export const STUDENT_ACCESS_ROLES = Object.freeze([ROLES.STUDENT, ROLES.CR])

export const COLLEGE_ROLES = Object.freeze([
  ROLES.STUDENT,
  ROLES.CR,
  ROLES.FACULTY,
  ROLES.HOD,
])

export function getApiLoginRole(loginRole) {
  // Backend /auth/login accepts STUDENT for both regular students and CRs.
  return loginRole === LOGIN_ROLES.CR ? 'STUDENT' : loginRole
}

export function getHomePathForRole(role) {
  switch (role) {
    case ROLES.STUDENT:
    case ROLES.CR:
      return '/student'
    case ROLES.FACULTY:
      return '/faculty'
    case ROLES.HOD:
      return '/hod'
    default:
      return '/login'
  }
}

export function getRoleLabel(role) {
  switch (role) {
    case ROLES.STUDENT:
      return 'Student'
    case ROLES.CR:
      return 'Class Representative (CR)'
    case ROLES.FACULTY:
      return 'Faculty'
    case ROLES.HOD:
      return 'Head of Department (HOD)'
    default:
      return 'User'
  }
}

export function isRoleAllowedForLogin(actualRole, loginRole) {
  if (loginRole === LOGIN_ROLES.STUDENT) {
    return actualRole === ROLES.STUDENT || actualRole === ROLES.CR
  }
  if (loginRole === LOGIN_ROLES.CR) {
    return actualRole === ROLES.CR
  }
  return actualRole === loginRole
}
