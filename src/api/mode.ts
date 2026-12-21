// Only opt into the local API; the static demo has no reverse proxy.
export const apiMode = import.meta.env.DEV && import.meta.env.VITE_API_MODE === 'true'
