import { apiRequest } from './client.ts'

export type ApiUser = {
  id: string
  userName: string
  email: string
  createdAt: string
}

type LoginRequest = { email: string; password: string }
type RegisterRequest = LoginRequest & { userName: string }

export async function logoutUser(): Promise<void> {
  await apiRequest('/api/auth/logout', {
    method: 'POST',
  })
}

function readUser(value: unknown): ApiUser {
  if (
    !value || typeof value !== 'object' ||
    !('id' in value) || typeof value.id !== 'string' ||
    !('name' in value) || typeof value.name !== 'string' ||
    !('email' in value) || typeof value.email !== 'string' ||
    !('registrationDateTime' in value) || typeof value.registrationDateTime !== 'string'
  ) {
    throw new Error('Неожиданный формат ответа пользователя')
  }
  return { id: value.id, userName: value.name, email: value.email, createdAt: value.registrationDateTime }
}

export async function registerUser(data: RegisterRequest): Promise<ApiUser> {
  return readUser(await apiRequest('/api/auth/register', { method: 'POST', json: data }))
}

export async function loginUser(data: LoginRequest): Promise<ApiUser> {
  return readUser(await apiRequest('/api/auth/login', { method: 'POST', json: data }))
}

export async function getCurrentUser(signal?: AbortSignal): Promise<ApiUser> {
  return readUser(await apiRequest('/api/users/me', { signal }))
}

export type UpdateUserRequest = {
  userName?: string
  email?: string
}

export async function updateCurrentUser(
  data: UpdateUserRequest,
): Promise<ApiUser> {
  return readUser(
    await apiRequest('/api/users/me', {
      method: 'PUT',
      json: data,
    }),
  )
}