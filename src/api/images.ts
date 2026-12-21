import { apiRequest } from './client.ts'

export type ApiImage = { id: string; url: string; sortOrder: number }

export async function getImages(lotId: string, signal?: AbortSignal): Promise<ApiImage[]> {
  const data = await apiRequest(`/api/lot/${encodeURIComponent(lotId)}/images/list`, { signal })
  if (data === undefined) return []
  if (!Array.isArray(data)) throw new Error('Некорректный список фотографий')
  return data.map(value => {
    if (!value || typeof value.id !== 'string' || typeof value.sortOrder !== 'number' ||
        value.url !== `/api/images/${value.id}`) throw new Error('Некорректная фотография')
    return { id: value.id, url: value.url, sortOrder: value.sortOrder } as ApiImage
  }).sort((a, b) => a.sortOrder - b.sortOrder)
}
export async function uploadImage(lotId: string, file: File) {
  const form = new FormData()
  form.append('images', file, file.name)
  await apiRequest(`/api/lot/${encodeURIComponent(lotId)}/images`, { method: 'POST', form })
}
export async function deleteImage(id: string) {
  await apiRequest(`/api/images/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
