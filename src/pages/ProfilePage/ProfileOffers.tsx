import { Link } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { respondToOffer } from '../../features/offers/offersSlice'
import type { ExchangeOffer } from '../../features/offers/offersSlice'
import { paymentLabel, statusLabels } from '../../features/offers/offerPresentation'
import './ProfileOffers.css'

function ExchangeArrows() {
  return <svg className="offer-arrows" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10h29m-7-7 7 7-7 7M33 26H4m7-7-7 7 7 7" /></svg>
}

function OfferRow({ offer }: { offer: ExchangeOffer }) {
  const dispatch = useAppDispatch()
  const own = useAppSelector((state) => state.lots.items.find((lot) => lot.id === offer.ownLotId))
  const other = useAppSelector((state) => state.lots.items.find((lot) => lot.id === offer.otherLotId))
  const incoming = offer.direction === 'incoming'
  const canAccept = incoming && offer.status === 'pending' && Boolean(own && other)
  const ownSide = <div className="offer-row__item"><h4>Ваш: {own?.title ?? 'Лот недоступен'}</h4></div>
  const otherSide = <div className="offer-row__item"><h4>{other?.title ?? 'Лот недоступен'}</h4><p>{paymentLabel(offer.payment)}</p></div>
  return <li className="offer-row">
    <div className="offer-row__meta"><span>{incoming ? 'От' : 'Для'} {offer.person} · {offer.date}</span><span className={`offer-status offer-status--${offer.status}`}>{statusLabels[offer.status]}</span></div>
    <div className="offer-row__exchange">
      {incoming ? otherSide : ownSide}<ExchangeArrows />{incoming ? ownSide : otherSide}
      <div className="offer-row__actions">
        {canAccept && <button className="profile-button" type="button" onClick={() => dispatch(respondToOffer({ id: offer.id, status: 'accepted' }))}>Принять</button>}
        <Link className="offer-link" to={`/profile/offers/${offer.id}`}>Посмотреть →</Link>
      </div>
    </div>
  </li>
}

function ProfileOffers() {
  const offers = useAppSelector((state) => state.offers.items)
  return <section className="profile-lots profile-offers" aria-labelledby="offers-title">
    <h2 id="offers-title">Предложения обмена</h2>
    {(['incoming', 'outgoing'] as const).map((direction) => {
      const items = offers.filter((offer) => offer.direction === direction)
      return <section className="offer-group" key={direction} aria-labelledby={`offer-group-${direction}`}>
        <h3 id={`offer-group-${direction}`}>{direction === 'incoming' ? 'Входящие' : 'Исходящие'} <span className={`offer-group__count${direction === 'incoming' ? ' is-incoming' : ''}`}>{items.length}</span></h3>
        <ul className="offer-group__list">{items.map((offer) => <OfferRow key={offer.id} offer={offer} />)}</ul>
        {items.length === 0 && <p className="offer-group__empty">Пока нет предложений</p>}
      </section>
    })}
  </section>
}

export { ProfileOffers, ExchangeArrows }
