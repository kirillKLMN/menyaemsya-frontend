import { apiRequest } from './client.ts'

export type ApiUser = {
  id: string
  userName: string
  email: string
  createdAt: string
}

type LoginRequest = { email: string; password: string }
type RegisterRequest = LoginRequest & { userName: string }

function readUser(value: unknown): ApiUser {
  if (
    !value || typeof value !== 'object' ||
    !('id' in value) || typeof value.id !== 'string' ||
    !('userName' in value) || typeof value.userName !== 'string' ||
    !('email' in value) || typeof value.email !== 'string' ||
    !('createdAt' in value) || typeof value.createdAt !== 'string'
  ) {
    throw new Error('Неожиданный формат ответа пользователя')
  }
  return { id: value.id, userName: value.userName, email: value.email, createdAt: value.createdAt }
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
