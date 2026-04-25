import { useState, useEffect, useCallback, useRef } from 'react'

export function useApi<T>(path: string, { skip = false }: { skip?: boolean } = {}) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(!skip)
  const [error, setError] = useState<string | null>(null)
  const pathRef = useRef(path)
  pathRef.current = path

  const execute = useCallback((url: string) => {
    setLoading(true)
    setError(null)
    fetch(url)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<T>
      })
      .then(d => { setData(d); setError(null) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!skip) execute(path)
  }, [path, skip, execute])

  return { data, loading, error, refetch: () => execute(pathRef.current) }
}
