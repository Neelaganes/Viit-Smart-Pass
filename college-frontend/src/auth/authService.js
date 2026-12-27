import api, { clearAccessToken, setAccessToken } from '../services/api.js'
import { getApiLoginRole, getRoleLabel, isRoleAllowedForLogin } from './roles.js'

function validateNumericIdentifier(identifier, roleLabel) {
  const cleaned = String(identifier ?? '').trim()
  if (!/^\d+$/.test(cleaned) || Number(cleaned) <= 0) {
    throw new Error(`Please enter a valid numeric ${roleLabel} ID.`)
  }
  return cleaned
}

/**
 * Authenticate a STUDENT, CR, FACULTY, or HOD against POST /auth/login,
 * store the JWT in sessionStorage, and always fetch the live profile from GET /auth/me.
 */
export async function signIn({ identifier, password, role }) {
  const apiRole = getApiLoginRole(role)
  const idLabel = role === 'STUDENT' || role === 'CR' ? 'Student' : 'Faculty'
  const cleanedId = validateNumericIdentifier(identifier, idLabel)

  if (!password) {
    throw new Error('Password is required.')
  }

  const { data: tokenResponse } = await api.post('/auth/login', {
    identifier: cleanedId,
    password,
    role: apiRole,
  })

  const accessToken = tokenResponse?.access_token
  if (typeof accessToken !== 'string' || accessToken.length === 0) {
    throw new Error('The login response did not include an access token.')
  }

  setAccessToken(accessToken)

  try {
    const user = await getCurrentUser()

    if (!user?.role) {
      throw new Error('Unable to verify your account role from /auth/me.')
    }

    if (!isRoleAllowedForLogin(user.role, role)) {
      if (role === 'CR' && user.role === 'STUDENT') {
        throw new Error('This student account does not have CR privileges.')
      }
      throw new Error(`This account is not authorized for ${getRoleLabel(role)} sign-in.`)
    }

    return user
  } catch (error) {
    clearAccessToken()
    throw error
  }
}

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me')
  return data
}
