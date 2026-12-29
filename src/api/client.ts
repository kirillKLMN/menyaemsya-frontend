type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  json?: unknown
  form?: FormData
  signal?: AbortSignal
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}

// An empty response (e.g. 204) deliberately returns undefined.
export async function apiRequest(path: `/api/${string}`, options: RequestOptions = {}): Promise<unknown> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.json !== undefined) headers.set('Content-Type', 'application/json')

  const response = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.form ?? (options.json === undefined ? undefined : JSON.stringify(options.json)),
    credentials: 'same-origin',
    signal: options.signal,
    redirect: 'error',
    cache: 'no-store',
  })

  // Do not display arbitrary response bodies: failed login can include credentials,
  // and a development error may contain a server stack trace.
  if (!response.ok) throw new ApiError(response.status)
  if (response.status === 204 || response.status === 205) return undefined

  const body = await response.text()
  if (!body.trim()) return undefined
  return JSON.parse(body) as unknown
}
