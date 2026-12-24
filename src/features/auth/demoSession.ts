// A single, shared local demo workspace. This is not a security boundary.
export const DEMO_EMAIL = 'demo@example.com'
export const DEMO_PASSWORD = 'Demo1234'
export const DEMO_SESSION_KEY = 'menyaemsya:demo-session:v1'
export const DEMO_ALIAS_KEY = 'menyaemsya:demo-alias:v1'
export type DemoAlias = { name: string; email: string; city: string }
export type DemoSession = { signedIn: boolean; remember: boolean }

export function readDemoAlias(): DemoAlias {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DEMO_ALIAS_KEY) ?? 'null')
    if (value && typeof value === 'object' && 'name' in value && 'email' in value && typeof value.name === 'string' && typeof value.email === 'string') {
      return { name: value.name, email: value.email, city: 'city' in value && typeof value.city === 'string' ? value.city : 'Москва' }
    }
  } catch { /* use demo defaults */ }
  return { name: 'Алексей С.', email: DEMO_EMAIL, city: 'Москва' }
}

export function readDemoSession(): DemoSession {
  try { if (localStorage.getItem(DEMO_SESSION_KEY) === '1') return { signedIn: true, remember: true } } catch { /* unavailable */ }
  try { if (sessionStorage.getItem(DEMO_SESSION_KEY) === '1') return { signedIn: true, remember: false } } catch { /* unavailable */ }
  return { signedIn: false, remember: false }
}

export function saveDemoSession(session: DemoSession) {
  try {
    if (session.signedIn && session.remember) localStorage.setItem(DEMO_SESSION_KEY, '1')
    else localStorage.removeItem(DEMO_SESSION_KEY)
  } catch { /* storage unavailable */ }
  try {
    if (session.signedIn && !session.remember) sessionStorage.setItem(DEMO_SESSION_KEY, '1')
    else sessionStorage.removeItem(DEMO_SESSION_KEY)
  } catch { /* storage unavailable */ }
}

export function demoCredentialsMatch(email: string, password: string, aliasEmail: string) {
  const normalized = email.trim().toLowerCase()
  return password === DEMO_PASSWORD && (normalized === DEMO_EMAIL || normalized === aliasEmail.toLowerCase())
}

// Only accept a known internal application path for post-login navigation.
export function returnPath(value: unknown): string {
  if (typeof value !== 'string' || value.includes('\\')) return '/profile'
  const id = '(?:[0-9]+|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})'
  const allowed = new RegExp(`^/(?:catalog|favorites|profile(?:/offers/${id})?|lots/(?:new|${id}(?:/(?:edit|exchange))?))(?:[?][^#]*)?$`, 'i')
  if (!allowed.test(value)) return '/profile'
  return value
}
