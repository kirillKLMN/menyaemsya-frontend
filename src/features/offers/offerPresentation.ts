import type { OfferStatus } from './offersSlice'

export const statusLabels: Record<OfferStatus, string> = {
  pending: 'Ждёт ответа', accepted: 'Принято', declined: 'Отклонено',
}

export function paymentLabel(payment: number) {
  const amount = Math.abs(payment).toLocaleString('ru-RU')
  if (payment > 0) return `Доплата вам: ${amount} ₽`
  if (payment < 0) return `Доплата с вашей стороны: ${amount} ₽`
  return 'Доплата не нужна'
}
