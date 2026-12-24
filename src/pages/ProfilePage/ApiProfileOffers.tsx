import { useState } from 'react'
import { Link } from 'react-router'
import { getOffers, offerStatusLabel } from '../../api/offers'
import type { ApiOffer, OfferDirection } from '../../api/offers'
import { useResource } from '../../api/useResource'
import { ExchangeArrows } from './ProfileOffers'
import './ProfileOffers.css'

const loadIncoming = (signal: AbortSignal) => getOffers('incoming', signal)
const loadOutgoing = (signal: AbortSignal) => getOffers('outgoing', signal)

function OfferLot({ id, title, own }: { id: string; title: string | null; own: boolean }) {
  return <div className="offer-row__item">
    <h4>{own && 'Ваш лот: '}{title ? <Link className="offer-link" style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }} to={`/lots/${id}`}>{title}</Link> : 'Лот недоступен'}</h4>
  </div>
}

function OfferRow({ offer, direction }: { offer: ApiOffer; direction: OfferDirection }) {
  const incoming = direction === 'incoming'
  const label = offerStatusLabel(offer.status)
  const statusClass = label === 'Ждёт ответа' ? 'pending' : label === 'Принято' ? 'accepted' : label === 'Отклонено' ? 'declined' : ''
  return <li className="offer-row">
    <div className="offer-row__meta">
      <span>{new Date(offer.createdAt).toLocaleDateString('ru-RU')}</span>
      <span className={statusClass ? `offer-status offer-status--${statusClass}` : ''}>{label}</span>
    </div>
    <div className="offer-row__exchange api-offer-row__exchange">
      <OfferLot id={offer.offerLotId} title={offer.offerTitle} own={!incoming} />
      <ExchangeArrows />
      <OfferLot id={offer.targetLotId} title={offer.targetTitle} own={incoming} />
    </div>
    <div className="offer-row__actions"><Link className="profile-button profile-button--outline" to={`/profile/offers/${offer.id}`}>Подробнее</Link></div>
  </li>
}

function OfferGroup({ direction }: { direction: OfferDirection }) {
  const result = useResource(direction === 'incoming' ? loadIncoming : loadOutgoing)
  return <section className="offer-group">
    <h3>{direction === 'incoming' ? 'Входящие' : 'Исходящие'} {result.status === 'ready' && <span className={`offer-group__count${direction === 'incoming' ? ' is-incoming' : ''}`}>{result.data.length}</span>}</h3>
    {result.status === 'loading' && <p role="status">Загрузка предложений…</p>}
    {result.status === 'error' && <p role="alert">Не удалось загрузить список предложений.</p>}
    {result.status === 'ready' && (result.data.length > 0
      ? <ul className="offer-group__list">{result.data.map(offer => <OfferRow key={offer.id} offer={offer} direction={direction}/>)}</ul>
      : <p className="offer-group__empty">Пока нет предложений.</p>)}
  </section>
}

export function ApiProfileOffers() {
  const [revision, setRevision] = useState(0)
  return <section className="profile-lots profile-offers">
    <div className="profile-lots__header">
      <h2>Предложения обмена</h2>
      <button type="button" className="profile-button" onClick={() => setRevision(n => n + 1)}>Обновить</button>
    </div>
    <OfferGroup key={`incoming-${revision}`} direction="incoming" />
    <OfferGroup key={`outgoing-${revision}`} direction="outgoing" />
  </section>
}
