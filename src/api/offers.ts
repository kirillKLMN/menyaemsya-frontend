import { apiRequest } from './client.ts'
import { getLot } from './lots.ts'

export type OfferDirection = 'incoming' | 'outgoing'
export type ApiOffer = {
  id: string
  offerLotId: string
  targetLotId: string
  senderId: string
  receiverId: string
  status: string | number
  createdAt: string
  offerTitle: string | null
  targetTitle: string | null
}

type OfferData = Omit<ApiOffer, 'offerTitle' | 'targetTitle'>

export function readOffer(value: unknown): OfferData {
  if (!value || typeof value !== 'object') throw new Error('Некорректное предложение')
  const item = value as Record<string, unknown>
  const { id, offerLotId, targetLotId, senderId, receiverId, status, createdAt } = item
  if (typeof id !== 'string' || typeof offerLotId !== 'string' || typeof targetLotId !== 'string' ||
      typeof senderId !== 'string' || typeof receiverId !== 'string' || typeof createdAt !== 'string' ||
      !(typeof status === 'string' || typeof status === 'number')) {
    throw new Error('Некорректный формат предложения')
  }
  return { id, offerLotId, targetLotId, senderId, receiverId, status, createdAt }
}

export function readOffers(value: unknown): OfferData[] {
  if (value === undefined || value === null) return []
  const list = Array.isArray(value) ? value : typeof value === 'object' && 'exchanges' in value ? value.exchanges : null
  if (!Array.isArray(list)) throw new Error('Некорректный список предложений')
  return list.map(readOffer)
}

export async function getOffers(direction: OfferDirection, signal?: AbortSignal): Promise<ApiOffer[]> {
  const offers = readOffers(await apiRequest(`/api/exchange-offers/${direction}`, { signal }))
  const ids = [...new Set(offers.flatMap(offer => [offer.offerLotId, offer.targetLotId]))]
  const titles = new Map(await Promise.all(ids.map(async id => {
    try { return [id, (await getLot(id, signal)).title] as const }
    catch (error) {
      if (signal?.aborted) throw error
      return [id, null] as const
    }
  })))
  return offers.map(offer => ({ ...offer,
    offerTitle: titles.get(offer.offerLotId) ?? null,
    targetTitle: titles.get(offer.targetLotId) ?? null,
  })).sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export function offerStatusLabel(status: ApiOffer['status']): string {
  switch (String(status).toLowerCase()) {
    case '0':
    case 'pending': return 'Ждёт ответа'
    case '2':
    case 'approved': return 'Принято'
    case '1':
    case 'denied': return 'Отклонено'
    case '3':
    case 'cancelled': return 'Отменено'
    default: return `Статус: ${status}`
  }
}

export async function createOffer(offerLotId: string, targetLotId: string): Promise<OfferData> {
  return readOffer(await apiRequest('/api/exchange-offers', { method: 'POST', json: { offerLotId, targetLotId, commentary: '' } }))
}

export async function getOffer(id: string, signal?: AbortSignal): Promise<OfferData> {
  return readOffer(await apiRequest(`/api/exchange-offers/${encodeURIComponent(id)}`, { signal }))
}

export async function respondToApiOffer(id: string, action: 'accept' | 'reject'): Promise<OfferData> {
  return readOffer(await apiRequest(`/api/exchange-offers/${encodeURIComponent(id)}/${action}`, { method: 'POST' }))
}
