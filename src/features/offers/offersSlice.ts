import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export type OfferStatus = 'pending' | 'accepted' | 'declined'
export type ExchangeOffer = {
  id: number
  direction: 'incoming' | 'outgoing'
  person: string
  date: string
  ownLotId: number
  otherLotId: number
  payment: number
  status: OfferStatus
  message?: string
}

// Positive payment: we receive it. Negative payment: we pay it.
const initialOffers: ExchangeOffer[] = [
  { id: 1, direction: 'incoming', person: 'Дмитрия К.', date: 'сегодня', ownLotId: 1, otherLotId: 25, payment: 0, status: 'pending', message: 'Здравствуйте! Заинтересовал ваш лот, буду рад обменять свой электросамокат на ваш велосипед.' },
  { id: 2, direction: 'incoming', person: 'Ирины М.', date: 'вчера', ownLotId: 1, otherLotId: 26, payment: 1500, status: 'pending' },
  { id: 3, direction: 'incoming', person: 'Марии Л.', date: '3 дня назад', ownLotId: 23, otherLotId: 27, payment: 0, status: 'accepted' },
  { id: 4, direction: 'outgoing', person: 'Екатерины Н.', date: 'позавчера', ownLotId: 1, otherLotId: 28, payment: -10000, status: 'pending' },
  { id: 5, direction: 'outgoing', person: 'Николая П.', date: '5 дней назад', ownLotId: 23, otherLotId: 29, payment: 0, status: 'declined' },
]

type OffersState = { items: ExchangeOffer[] }
export const OFFERS_STORAGE_KEY = 'menyaemsya-offer-statuses-v1'
export const OUTGOING_STORAGE_KEY = 'menyaemsya-outgoing-offers-v1'

function loadOffers(): OffersState {
  let items = initialOffers
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(OFFERS_STORAGE_KEY) ?? '{}')
    if (saved && typeof saved === 'object') {
      const statuses = saved as Record<string, unknown>
      items = initialOffers.map(offer => {
        const status = statuses[String(offer.id)]
        return offer.direction === 'incoming' && offer.status === 'pending' && (status === 'accepted' || status === 'declined') ? { ...offer, status } : offer
      })
    }
  } catch { /* use initial offers */ }
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(OUTGOING_STORAGE_KEY) ?? '[]')
    if (Array.isArray(saved)) {
      const ids = new Set(items.map(offer => offer.id))
      const additions = saved.filter((value): value is ExchangeOffer => {
        if (!value || typeof value !== 'object') return false
        const offer = value as Partial<ExchangeOffer>
        if (typeof offer.id !== 'number' || !Number.isSafeInteger(offer.id) || offer.id <= 5 || ids.has(offer.id) || offer.direction !== 'outgoing' || offer.status !== 'pending' || typeof offer.ownLotId !== 'number' || typeof offer.otherLotId !== 'number' || typeof offer.person !== 'string' || typeof offer.date !== 'string' || typeof offer.payment !== 'number' || !Number.isSafeInteger(offer.payment) || offer.payment > 0 || (offer.message !== undefined && typeof offer.message !== 'string')) return false
        ids.add(offer.id)
        return true
      })
      items = [...items, ...additions]
    }
  } catch { /* use initial offers */ }
  return { items }
}

const offersSlice = createSlice({
  name: 'offers',
  initialState: loadOffers,
  reducers: {
    createOutgoingOffer(state, action: PayloadAction<Pick<ExchangeOffer, 'ownLotId' | 'otherLotId' | 'person' | 'payment' | 'message'>>) {
      const data = action.payload
      if (state.items.some(offer => offer.direction === 'outgoing' && offer.status === 'pending' && offer.ownLotId === data.ownLotId && offer.otherLotId === data.otherLotId)) return
      const id = Math.max(0, ...state.items.map(offer => offer.id)) + 1
      state.items.push({ ...data, id, direction: 'outgoing', status: 'pending', date: 'сегодня' })
    },
    respondToOffer(state, action: PayloadAction<{ id: number; status: 'accepted' | 'declined' }>) {
      const offer = state.items.find((item) => item.id === action.payload.id)
      if (offer?.direction === 'incoming' && offer.status === 'pending') offer.status = action.payload.status
    },
  },
})

export const { respondToOffer, createOutgoingOffer } = offersSlice.actions
export default offersSlice.reducer
