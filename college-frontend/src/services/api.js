import axios from 'axios'

export const ACCESS_TOKEN_KEY = 'college_access_token'
export const AUTH_REQUIRED_EVENT = 'college:auth:required'
export const API_TIMEOUT_MS = 15_000

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// ---------------------------------------------------------------------------
// Token Management Helpers
// ---------------------------------------------------------------------------

export function setAccessToken(token) {
  if (typeof token === 'string' && token.length > 0) {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
  }
}

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

export function clearAccessToken() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
}

export function getAccessTokenExpiration(token = getAccessToken()) {
  if (!token) return null

  const payloadPart = token.split('.')[1]
  if (!payloadPart) return null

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

export function isAccessTokenExpired(token = getAccessToken()) {
  if (!token) return true
  const expiresAt = getAccessTokenExpiration(token)
  if (expiresAt === null) return false
  return Date.now() >= expiresAt
}

export function expireSession() {
  clearAccessToken()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT))
  }
}

// ---------------------------------------------------------------------------
// Request & Response Interceptors
// ---------------------------------------------------------------------------

function isLoginRequest(config) {
  const url = String(config?.url ?? '')
  return url === '/auth/login' || url.endsWith('/auth/login')
}

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()

    if (token && !isLoginRequest(config)) {
      if (isAccessTokenExpired(token)) {
        expireSession()
        return Promise.reject(new Error('Your session has expired. Please sign in again.'))
      }
      config.headers = config.headers ?? {}
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status

    // Trigger session expiry only for authenticated endpoints returning 401,
    // never for invalid credentials on POST /auth/login.
    if (status === 401 && !isLoginRequest(error.config) && getAccessToken()) {
      expireSession()
    }

    return Promise.reject(error)
  },
)

// ---------------------------------------------------------------------------
// API Error Normalization & Formatting
// ---------------------------------------------------------------------------

const STATUS_FALLBACK_MESSAGES = Object.freeze({
  400: 'Invalid request. Please check your input and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'This action conflicts with the current record state. Refresh and try again.',
  422: 'Please check the submitted fields and correct any validation errors.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'The server encountered an error. Please try again later.',
  502: 'Unable to reach the backend service.',
  503: 'The service is temporarily unavailable. Please try again later.',
})

function formatValidationDetail(detail) {
  return detail
    .map((item) => {
      if (!item || typeof item.msg !== 'string') return null
      const field = Array.isArray(item.loc)
        ? item.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
        : ''
      return field ? `${field}: ${item.msg}` : item.msg
    })
    .filter(Boolean)
    .join('; ')
}

export function normalizeApiError(error, fallback = 'The request failed.') {
  if (!axios.isAxiosError(error)) {
    return {
      status: null,
      code: null,
      message: error instanceof Error ? error.message : fallback,
      isNetworkError: false,
      isTimeout: false,
      isUnauthorized: false,
      isForbidden: false,
      isNotFound: false,
      isConflict: false,
      isValidationError: false,
      raw: error,
    }
  }

  const status = error.response?.status ?? null
  const code = error.code ?? null
  const isTimeout = code === 'ECONNABORTED' || code === 'ETIMEDOUT'
  const isNetworkError = !error.response && !isTimeout
  const detail = error.response?.data?.detail

  let message = ''
  if (typeof detail === 'string' && detail.trim()) {
    message = detail.trim()
  } else if (Array.isArray(detail)) {
    message = formatValidationDetail(detail)
  }

  if (!message) {
    if (isTimeout) {
      message = 'The request timed out. Please try again.'
    } else if (isNetworkError) {
      message = 'Unable to reach the API. Check that the backend server is running and accessible.'
    } else if (status && STATUS_FALLBACK_MESSAGES[status]) {
      message = STATUS_FALLBACK_MESSAGES[status]
    } else {
      message = error.message || fallback
    }
  }

  return {
    status,
    code,
    message,
    isNetworkError,
    isTimeout,
    isUnauthorized: status === 401,
    isForbidden: status === 403,
    isNotFound: status === 404,
    isConflict: status === 409,
    isValidationError: status === 422,
    raw: error,
  }
}

export function getApiErrorMessage(error, fallback = 'The request failed.') {
  return normalizeApiError(error, fallback).message
}

export default api
