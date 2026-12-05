import { useEffect, useState } from 'react'
import { getJson } from '../api.js'

function useApi(path) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    setError(null)

    getJson(path)
      .then((result) => {
        if (isMounted) setData(result)
      })
      .catch((err) => {
        if (isMounted) setError(err)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [path, attempt])

  function reload() {
    setAttempt((n) => n + 1)
  }

  return { data, error, loading, reload }
}

export default useApi
