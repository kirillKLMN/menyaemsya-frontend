import { apiRequest } from './client.ts'
import { getImages } from './images.ts'

export type ApiLot = {
  id: string
  title: string
  description: string
  type: 0 | 1
  estimatedValue: number | null
  aiEstimatedWorth: number | null
  desiredExchange: string
  status: 0 | 1 | 2 | 3
  createdAt: string
  publishedAt: string | null
  ownerId: string
  categoryId: string
  imageUrls?: string[]
  imagesUnavailable?: boolean
}
export type LotInput = {
  title: string
  description: string
  lotType: 0 | 1
  estimatedValue: number | null
  desiredExchange: string
  categoryId: string
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Некорректный ответ API')
  return value as Record<string, unknown>
}
export function readLot(value: unknown): ApiLot {
  const x = record(value)
  const ownerId = x.ownerId ?? x.userId
  if (typeof x.id !== 'string' || typeof ownerId !== 'string' || typeof x.categoryId !== 'string' ||
      typeof x.createdAt !== 'string' || (x.type !== 0 && x.type !== 1) ||
      (x.status !== 0 && x.status !== 1 && x.status !== 2 && x.status !== 3) ||
      (x.estimatedValue !== null && typeof x.estimatedValue !== 'number')) {
    throw new Error('Некорректный формат лота')
  }
  return {
    id: x.id, ownerId, categoryId: x.categoryId, createdAt: x.createdAt,
    title: typeof x.title === 'string' ? x.title : 'Без названия',
    description: typeof x.description === 'string' ? x.description : '',
    desiredExchange: typeof x.desiredExchange === 'string' ? x.desiredExchange : '',
    type: x.type, status: x.status, estimatedValue: x.estimatedValue,
    publishedAt: typeof x.publishedAt === 'string' && !x.publishedAt.startsWith('0001-') ? x.publishedAt : null,
    aiEstimatedWorth:
  typeof x.aiEstimatedWorth === 'number' &&
  Number.isFinite(x.aiEstimatedWorth)
    ? x.aiEstimatedWorth
    : null,
  }
}
function readLots(value: unknown): ApiLot[] {
  if (value === undefined || value === null) return []
  if (Array.isArray(value)) return value.map(readLot)
  const x = record(value)
  const list = x.lots ?? x.value
  if (Array.isArray(list)) return list.map(readLot)
  throw new Error('Некорректный формат списка лотов')
}
export async function withImages(lots: ApiLot[], signal?: AbortSignal): Promise<ApiLot[]> {
  return Promise.all(lots.map(async lot => {
    try { return { ...lot, imageUrls: (await getImages(lot.id, signal)).map(image => image.url) } }
    catch (error) {
      if (signal?.aborted) throw error
      return { ...lot, imageUrls: [], imagesUnavailable: true }
    }
  }))
}
export type LotsQuery = {
  categoryId?: string
  lotType?: 0 | 1
  sortBy?: 'PublishedAt' | 'EstimatedValue'
  ascending?: boolean
}

export async function getLots(
  signal?: AbortSignal,
  query: LotsQuery = {},
) {
  const params = new URLSearchParams()

  params.set(
    'SortByFieldName',
    query.sortBy ?? 'PublishedAt',
  )

  params.set(
    'IsSortAscending',
    String(query.ascending ?? false),
  )

  if (query.categoryId) {
    params.set('CategoryId', query.categoryId)
  }

  if (query.lotType !== undefined) {
    params.set('LotType', String(query.lotType))
  }

  const lots = readLots(
    await apiRequest(`/api/lots?${params.toString()}`, {
      signal,
    }),
  ).filter(lot => lot.status === 1)

  return withImages(lots, signal)
}

export async function getMyLots(signal?: AbortSignal) {
  return withImages(readLots(await apiRequest('/api/users/me/lots', { signal })), signal)
}
export async function getFavoriteLots(
  signal?: AbortSignal,
): Promise<ApiLot[]> {
  return readLots(
    await apiRequest('/api/lots/favorites', {
      signal,
    }),
  )
}
export async function getFavoriteLotsWithImages(
  signal?: AbortSignal,
): Promise<ApiLot[]> {
  const lots = await getFavoriteLots(signal)

  return withImages(lots, signal)
}
export async function getLot(id: string, signal?: AbortSignal) {
  return readLot(await apiRequest(`/api/lots/${encodeURIComponent(id)}`, { signal }))
}
export async function createLot(json: LotInput) {
  return readLot(await apiRequest('/api/lots', { method: 'POST', json }))
}
export async function editLot(id: string, json: LotInput) {
  await apiRequest(`/api/lots/${encodeURIComponent(id)}`, { method: 'PUT', json })
}
export async function publishLot(id: string) {
  await apiRequest(`/api/lots/${encodeURIComponent(id)}/publish`, { method: 'POST' })
}
export async function deleteLot(id: string) {
  await apiRequest(`/api/lots/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export function lotDate(lot: ApiLot) {
  return new Date(lot.publishedAt ?? lot.createdAt).toLocaleDateString('ru-RU')
}
export function lotStatus(lot: ApiLot) {
  return ['Неактивен', 'Опубликован', 'Черновик', 'Завершён'][lot.status]
}

export async function getLotWithImages(id: string, signal?: AbortSignal): Promise<ApiLot> {
  const lot = await getLot(id, signal)
  const [enriched] = await withImages([lot], signal)
  return enriched
}

export async function getMatches(lot: ApiLot, delta: number, signal?: AbortSignal, unit: 0 | 1 = 1): Promise<ApiLot[]> {
  const params = new URLSearchParams({ Delta: String(delta), DeltaType: String(unit) })
  const results = readLots(await apiRequest(`/api/lots/${encodeURIComponent(lot.id)}/matches?${params}`, { signal }))
  return withImages(results.filter(candidate => candidate.status === 1 && candidate.ownerId !== lot.ownerId && candidate.id !== lot.id), signal)
}
