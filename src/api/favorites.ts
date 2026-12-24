import { apiRequest } from './client'

export async function addFavorite(
  lotId: string,
  signal?: AbortSignal,
): Promise<void> {
  await apiRequest(
    `/api/lots/favorites/${encodeURIComponent(lotId)}`,
    {
      method: 'POST',
      signal,
    },
  )
}

export async function removeFavorite(
  lotId: string,
  signal?: AbortSignal,
): Promise<void> {
  await apiRequest(
    `/api/lots/favorites/${encodeURIComponent(lotId)}`,
    {
      method: 'DELETE',
      signal,
    },
  )
}