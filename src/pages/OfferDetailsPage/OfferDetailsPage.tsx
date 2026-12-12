import { Link, useNavigate, useParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import type { CatalogLot } from '../../data/catalogLots'
import { respondToOffer } from '../../features/offers/offersSlice'
import { statusLabels } from '../../features/offers/offerPresentation'
import { ExchangeArrows } from '../ProfilePage/ProfileOffers'
import bikePhoto from '../../assets/figma/lot-bike-raw.png'
import './OfferDetailsPage.css'

const backPath = '/profile?tab=offers'
function priceLabel(price: number | null) {
  return price === null ? 'Не указана' : `~${price.toLocaleString('ru-RU')} ₽`
}

function ExchangeLotCard({ lot, receive }: { lot: CatalogLot; receive: boolean }) {
  const photo = lot.id === 1 && !lot.formEdited ? bikePhoto : lot.imageUrls[0]
  return <article className="exchange-detail-card">
    <h2>{receive ? 'Вы получаете' : 'Вы отдаёте'}</h2>
    <div className="exchange-detail-card__photo">
      {photo ? <img src={photo} alt={lot.title} className={lot.id === 25 ? 'exchange-detail-card__scooter' : undefined} /> : <div className="exchange-detail-card__empty">Нет фотографии</div>}
      <span>{lot.type === 'product' ? 'Товар' : 'Услуга'}</span>
    </div>
    <h3>{lot.title}</h3>
    <p className="exchange-detail-card__meta">{lot.city} · {lot.publishedAt} · {receive ? lot.ownerName ?? 'Пользователь' : 'Вы'}{lot.id === 25 ? ' · ★ 5,0' : ''}</p>
    <strong className="exchange-detail-card__price">{priceLabel(lot.estimatedPrice)}</strong>
    <p className="exchange-detail-card__wanted">Хочу: {lot.desiredExchange}</p>
    <Link className="offer-link" to={`/lots/${lot.id}`}>Открыть лот →</Link>
  </article>
}

function OfferDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const offer = useAppSelector((state) => state.offers.items.find((item) => String(item.id) === id))
  const own = useAppSelector((state) => state.lots.items.find((lot) => lot.id === offer?.ownLotId))
  const other = useAppSelector((state) => state.lots.items.find((lot) => lot.id === offer?.otherLotId))
  if (!offer || !own || !other) return <main className="profile-page"><h1>Предложение недоступно</h1><Link className="offer-link" to={backPath}>Вернуться к предложениям</Link></main>
  const canRespond = offer.direction === 'incoming' && offer.status === 'pending'
  const difference = own.estimatedPrice !== null && other.estimatedPrice !== null ? Math.abs(own.estimatedPrice - other.estimatedPrice) : null
  function respond(status: 'accepted' | 'declined') {
    if (!offer || !canRespond) return
    dispatch(respondToOffer({ id: offer.id, status }))
    navigate(backPath)
  }
  return <main className="profile-page exchange-detail">
    <nav className="profile-page__breadcrumbs" aria-label="Хлебные крошки"><Link to="/profile">Личный кабинет</Link><span aria-hidden="true">/</span><span aria-current="page">Предложение обмена</span></nav>
    <div className="exchange-detail__heading"><h1>Предложение обмена</h1><Link className="exchange-detail__close" aria-label="Вернуться к предложениям" to={backPath}>×</Link></div>
    <div className="exchange-detail__lots"><ExchangeLotCard lot={other} receive /><ExchangeArrows /><ExchangeLotCard lot={own} receive={false} /></div>
    <section className="exchange-detail__info">
      <h2>Информация об обмене</h2>
      <div className="exchange-detail__panel">
        <p className="exchange-detail__payment">{offer.payment === 0 ? 'Доплата не нужна' : offer.payment > 0 ? 'Доплата вам' : 'Доплата с вашей стороны'}</p>
        <strong className="exchange-detail-card__price">{priceLabel(Math.abs(offer.payment))}</strong>
        {difference !== null && difference > 0 && <p className="exchange-detail__note">Разница ориентировочной стоимости лотов: {difference.toLocaleString('ru-RU')} ₽. Условия доплаты указаны в предложении.</p>}
        <h3>Сообщение от пользователя</h3>
        <p className="exchange-detail__message">{offer.message ?? 'Без сообщения'}</p>
      </div>
    </section>
    <div className="exchange-detail__actions">
      <Link to={backPath} className="exchange-detail__back">{canRespond ? 'Отмена' : 'К предложениям'}</Link>
      {canRespond ? <><button type="button" className="profile-button profile-button--outline exchange-detail__decline" onClick={() => respond('declined')}>Отклонить<span> предложение</span></button><button type="button" className="profile-button exchange-detail__accept" onClick={() => respond('accepted')}>Принять предложение</button></> : <span className={`offer-status offer-status--${offer.status}`}>{statusLabels[offer.status]}</span>}
    </div>
  </main>
}

export { OfferDetailsPage, ExchangeLotCard }
