import { apiRequest, ApiError } from './client.ts'

export type ApiImage = {
  id: string
  url: string
  sortOrder: number
}

export async function getImages(
  lotId: string,
  signal?: AbortSignal
): Promise<ApiImage[]> {
  const response = await fetch(
    `/api/lot/${encodeURIComponent(lotId)}/images`,
    {
      credentials: 'same-origin',
      signal,
      cache: 'no-store',
      headers: { Accept: 'application/zip' },
    }
  )

  if (!response.ok) {
    throw new ApiError(response.status)
  }

  if (response.status === 204) return []

  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(
    await response.arrayBuffer()
  )

  const files = Object.values(zip.files)
    .filter(file =>
      !file.dir && /\.(png|jpe?g)$/i.test(file.name)
    )
    .slice(0, 4)

  if (!files.length) throw new Error('Сервер вернул ZIP без поддерживаемых фотографий')

  return Promise.all(
    files.map(async (file, index) => {
      const base64 = await file.async('base64')
      const mime = /\.png$/i.test(file.name)
        ? 'image/png'
        : 'image/jpeg'

      return {
        id: file.name,
        url: `data:${mime};base64,${base64}`,
        sortOrder: index,
      }
    })
  )
}

export type ApiImageInfo = { id: string; sortOrder: number }

function readImageInfo(value: unknown): ApiImageInfo[] {
  if (value === undefined || value === null) return []
  if (typeof value !== 'object' || !('images' in value) || !Array.isArray(value.images)) throw new Error('Некорректный список фотографий')
  return value.images.map((item: unknown) => {
    if (!item || typeof item !== 'object' || !('id' in item) || typeof item.id !== 'string' ||
      !('sortOrder' in item) || typeof item.sortOrder !== 'number') throw new Error('Некорректные данные фотографии')
    return { id: item.id, sortOrder: item.sortOrder }
  })
}

export async function getImagesInfo(lotId: string, signal?: AbortSignal): Promise<ApiImageInfo[]> {
  return readImageInfo(await apiRequest(`/api/lot/${encodeURIComponent(lotId)}/images/info`, { signal }))
}

export async function uploadImages(lotId: string, files: File[]): Promise<ApiImageInfo[]> {
  const form = new FormData()
  for (const file of files) {
    // The backend checks extension case-sensitively.
    form.append('images', file, file.name.replace(/\.[^.]+$/, ext => ext.toLowerCase()))
  }
  return readImageInfo(await apiRequest(`/api/lot/${encodeURIComponent(lotId)}/images`, { method: 'POST', form }))
}

export async function deleteAllImages(lotId: string): Promise<void> {
  await apiRequest(`/api/lot/${encodeURIComponent(lotId)}/images`, { method: 'DELETE' })
}
