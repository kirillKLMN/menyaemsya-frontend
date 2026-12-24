import { Link } from 'react-router'
import { lotDate } from '../../api/lots'
import type { ApiLot } from '../../api/lots'
import './OfferDetailsPage.css'

export function ApiExchangeLotCard({ lot, receive }: { lot: ApiLot | null; receive: boolean }) {
  return <article className="exchange-detail-card">
    <h2>{receive ? 'Вы получаете' : 'Вы отдаёте'}</h2>
    <div className="exchange-detail-card__photo">
      {lot?.imageUrls?.[0] ? <img src={lot.imageUrls[0]} alt={lot.title} /> : <div className="exchange-detail-card__empty">Нет фотографии</div>}
      {lot && <span>{lot.type === 0 ? 'Товар' : 'Услуга'}</span>}
    </div>
    {lot ? <><h3>{lot.title}</h3><p className="exchange-detail-card__meta">{lotDate(lot)}</p><strong className="exchange-detail-card__price">{lot.estimatedValue === null ? 'Не указана' : `~${lot.estimatedValue.toLocaleString('ru-RU')} ₽`}</strong><p className="exchange-detail-card__wanted">Хочу: {lot.desiredExchange || 'Не указан'}</p><Link className="offer-link" to={`/lots/${lot.id}`}>Открыть лот →</Link></> : <h3>Лот недоступен</h3>}
  </article>
}
