import axios from 'axios'

export const ACCESS_TOKEN_KEY = 'access_token'
export const AUTH_REQUIRED_EVENT = 'auth:required'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

export function setAccessToken(token) {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
}

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getAccessTokenExpiration(token = getAccessToken()) {
  if (!token) {
    return null
  }

  const payloadPart = token.split('.')[1]

  if (!payloadPart) {
    return null
  }

  try {
    const base64 = payloadPart
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payloadPart.length / 4) * 4, '=')
    const payload = JSON.parse(atob(base64))

    return typeof payload.exp === 'number' && Number.isFinite(payload.exp)
      ? payload.exp * 1000
      : null
  } catch {
    return null
  }
}

export function clearAccessToken() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
}

export function expireSession() {
  clearAccessToken()

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT))
  }
}

function isLoginRequest(config) {
  const url = String(config?.url ?? '')
  return url === '/auth/login' || url.endsWith('/auth/login')
}

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()

    if (token && !isLoginRequest(config)) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isLoginRequest(error.config) && getAccessToken()) {
      expireSession()
    }

    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error, fallback = 'The request failed.') {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }

  const detail = error.response?.data?.detail

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => item?.msg)
      .filter((message) => typeof message === 'string')

    if (messages.length > 0) {
      return messages.join('; ')
    }
  }

  if (!error.response) {
    return 'Unable to reach the API. Check the backend URL and your connection.'
  }

  return error.message || fallback
}

export default api
