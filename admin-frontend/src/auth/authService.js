import { ROLES } from './roles.js'
import api, { clearAccessToken, setAccessToken } from '../services/api.js'

export async function signIn({ username, password, expectedRole }) {
  const { data: tokenResponse } = await api.post('/auth/login', {
    username,
    password,
  })
  const accessToken = tokenResponse?.access_token

  if (typeof accessToken !== 'string' || accessToken.length === 0) {
    throw new Error('The login response did not include an access token.')
  }

  setAccessToken(accessToken)

  try {
    const { data: user } = await api.get('/auth/me')

    if (user?.role !== expectedRole) {
      const roleName = expectedRole === ROLES.ADMIN ? 'Admin' : 'Principal'
      throw new Error(`This account is not authorized for ${roleName} sign-in.`)
    }

    return user
  } catch (error) {
    clearAccessToken()
    throw error
  }
}
