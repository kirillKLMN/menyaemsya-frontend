import { useEffect, useState } from 'react'

type Resource<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }
type Loader<T> = (signal: AbortSignal) => Promise<T>

export function useResource<T>(load: Loader<T>): Resource<T> {
  const [snapshot, setSnapshot] = useState<{ load: Loader<T>; result: Resource<T> }>({ load, result: { status: 'loading' } })
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setSnapshot({ load, result: { status: 'ready', data } })
    }).catch(() => {
      if (!controller.signal.aborted) setSnapshot({ load, result: { status: 'error' } })
    })
    return () => controller.abort()
  }, [load])
  return snapshot.load === load ? snapshot.result : { status: 'loading' }
}
