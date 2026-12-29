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
  const info = await getImagesInfo(lotId, signal)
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

  if (response.status === 204) {
    if (info.length) throw new Error("Фотографии отсутствуют в архиве")
    return []
  }

  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(
    await response.arrayBuffer()
  )

  const files = Object.values(zip.files).filter(file => !file.dir)
  if (files.length !== info.length || new Set(info.map(item => item.fileName)).size !== info.length || new Set(info.map(item => item.id)).size !== info.length) throw new Error('Несогласованные данные фотографий')
  return Promise.all([...info].sort((a,b) => a.sortOrder - b.sortOrder).map(async item => {
    const file = files.find(file => file.name === item.fileName)
    if (!file || !/\.(png|jpe?g)$/i.test(file.name)) throw new Error('Файл фотографии не найден')
    const mime = /\.png$/i.test(file.name) ? 'image/png' : 'image/jpeg'
    return { id: item.id, sortOrder: item.sortOrder, url: `data:${mime};base64,${await file.async('base64')}` }
  }))
}

export type ApiImageInfo = { id: string; sortOrder: number; fileName: string }

function readImageInfo(value: unknown): ApiImageInfo[] {
  if (value === undefined || value === null) return []
  if (typeof value !== 'object' || !('images' in value) || !Array.isArray(value.images)) throw new Error('Некорректный список фотографий')
  return value.images.map((item: unknown) => {
    if (!item || typeof item !== 'object' || !('id' in item) || typeof item.id !== 'string' ||
      !('sortOrder' in item) || typeof item.sortOrder !== 'number' || !('fileName' in item) || typeof item.fileName !== 'string') throw new Error('Некорректные данные фотографии')
    return { id: item.id, sortOrder: item.sortOrder, fileName: item.fileName }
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

export async function deleteImage(id: string): Promise<void> {
  await apiRequest(`/api/images/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export async function replaceImage(id: string, file: File): Promise<void> {
  const form = new FormData()
  form.append('newImage', file, file.name.replace(/\.[^.]+$/, ext => ext.toLowerCase()))
  await apiRequest(`/api/images/${encodeURIComponent(id)}`, { method: 'PUT', form })
}
