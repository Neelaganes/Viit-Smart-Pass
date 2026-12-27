import { useCallback, useState } from 'react'
import { getApiErrorMessage } from '../services/api.js'

/**
 * Standard async API call state wrapper managing data, loading, and normalized errors.
 */
export function useAsyncAction(asyncFn, { fallbackError = 'The request failed.' } = {}) {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const execute = useCallback(
    async (...args) => {
      setIsLoading(true)
      setError('')
      try {
        const result = await asyncFn(...args)
        setData(result)
        return result
      } catch (err) {
        const message = getApiErrorMessage(err, fallbackError)
        setError(message)
        throw err
      } finally {
        setIsLoading(false)
      }
    },
    [asyncFn, fallbackError],
  )

  const reset = useCallback(() => {
    setData(null)
    setError('')
    setIsLoading(false)
  }, [])

  return { data, setData, isLoading, error, setError, execute, reset }
}
