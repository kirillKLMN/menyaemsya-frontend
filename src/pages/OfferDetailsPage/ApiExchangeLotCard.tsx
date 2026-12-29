import { Link } from 'react-router'
import { lotDate } from '../../api/lots'
import type { ApiLot } from '../../api/lots'
import './OfferDetailsPage.css'

export function AiWorth({ lot }: { lot: ApiLot }) {
  const value = lot.aiEstimatedWorth
  return <small className="exchange-detail-card__meta">Оценка ИИ: {value != null && Number.isFinite(value) && value > 0
    ? value.toLocaleString('ru-RU') + ' ₽'
    : 'пока недоступна'}</small>
}

export function ApiExchangeLotCard({ lot, receive }: { lot: ApiLot | null; receive: boolean }) {
  return <article className="exchange-detail-card">
    <h2>{receive ? 'Вы получаете' : 'Вы отдаёте'}</h2>
    <div className="exchange-detail-card__photo">
      {lot?.imageUrls?.[0] ? <img src={lot.imageUrls[0]} alt={lot.title} /> : <div className="exchange-detail-card__empty">Нет фотографии</div>}
      {lot && <span>{lot.type === 0 ? 'Товар' : 'Услуга'}</span>}
    </div>
    {lot ? <><h3>{lot.title}</h3><p className="exchange-detail-card__meta">{lotDate(lot)}</p>
      <div>
        <span className="exchange-detail-card__meta">Оценка владельца</span>
        <strong className="exchange-detail-card__price">{lot.estimatedValue === null ? 'Не указана' : `~${lot.estimatedValue.toLocaleString('ru-RU')} ₽`}</strong>
        <AiWorth lot={lot} />
      </div>
      <p className="exchange-detail-card__wanted">Хочу: {lot.desiredExchange || 'Не указан'}</p><Link className="offer-link" to={`/lots/${lot.id}`}>Открыть лот →</Link></> : <h3>Лот недоступен</h3>}
  </article>
}
