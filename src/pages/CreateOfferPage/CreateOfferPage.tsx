import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { DEMO_USER_ID } from '../../features/profile/profileSlice'
import { createOutgoingOffer } from '../../features/offers/offersSlice'
import type { CatalogLot } from '../../data/catalogLots'
import { ExchangeLotCard } from '../OfferDetailsPage/OfferDetailsPage'
import { ExchangeArrows } from '../ProfilePage/ProfileOffers'
import './CreateOfferPage.css'

function price(value: number | null | undefined) {
  return value == null ? 'Не указана' : `~${value.toLocaleString('ru-RU')} ₽`
}

function OfferForm({ other, ownLots, initialOwnId }: { other: CatalogLot; ownLots: CatalogLot[]; initialOwnId: number }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const offers = useAppSelector(state => state.offers.items)
  const [selectedId, setSelectedId] = useState(initialOwnId)
  const [payment, setPayment] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const own = ownLots.find(lot => lot.id === selectedId)
  const difference = own?.estimatedPrice != null && other.estimatedPrice != null ? other.estimatedPrice - own.estimatedPrice : null
  useEffect(() => {
    if (sent && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal()
  }, [sent])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sent) return
    if (!own) { setError('Выберите опубликованный лот для обмена.'); return }
    const amount = payment.trim() ? Number(payment) : 0
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > 1000000000) { setError('Введите целую сумму доплаты от 0 до 1 000 000 000 ₽.'); return }
    if (offers.some(offer => offer.direction === 'outgoing' && offer.status === 'pending' && offer.ownLotId === own.id && offer.otherLotId === other.id)) { setError('Такое предложение уже ожидает ответа.'); return }
    dispatch(createOutgoingOffer({ ownLotId: own.id, otherLotId: other.id, person: other.ownerName ?? 'Пользователя', payment: -amount, message: message.trim() }))
    setError('')
    setSent(true)
  }
  return <main className="profile-page exchange-detail create-offer">
    <nav className="profile-page__breadcrumbs" aria-label="Хлебные крошки"><Link to="/catalog">Каталог</Link><span>/</span><Link to={`/lots/${other.id}`}>{other.title}</Link><span>/</span><span aria-current="page">Предложить обмен</span></nav>
    <h1>Предложить обмен</h1>
    <form onSubmit={submit}>
      <div className="exchange-detail__lots create-offer__lots">
        <ExchangeLotCard lot={other} receive /><ExchangeArrows />
        <section className="create-offer__choose"><h2>Вы отдаёте</h2><p>Выберите свой лот для обмена</p>
          <fieldset><legend className="create-offer__sr-only">Ваш опубликованный лот</legend>
            {ownLots.map(lot => <label className={`create-offer__option${selectedId === lot.id ? ' is-selected' : ''}`} key={lot.id}>
              <input type="radio" name="ownLot" value={lot.id} checked={selectedId === lot.id} onChange={() => {setSelectedId(lot.id);setError('')}} />
              {lot.imageUrls[0] ? <img src={lot.imageUrls[0]} alt="" /> : <span className="create-offer__placeholder" aria-hidden="true" />}
              <span><strong>{lot.title}</strong><small>{price(lot.estimatedPrice)}</small></span>
            </label>)}
          </fieldset>
          <small>Доступны только опубликованные лоты</small>
          {!ownLots.length && <Link className="offer-link" to="/lots/new">Создать лот</Link>}
        </section>
      </div>
      <section className="exchange-detail__info"><h2>Информация об обмене</h2><div className="exchange-detail__panel">
        <div className="create-offer__prices"><div><p>Вы получаете</p><strong>{price(other.estimatedPrice)}</strong></div><div><p>Вы отдаёте</p><strong>{price(own?.estimatedPrice)}</strong></div><div><p>Разница в оценке</p><strong>{price(difference === null ? null : Math.abs(difference))}</strong></div></div>
        <p className="exchange-detail__note">{difference === null ? 'Стоимость одного из лотов не указана. Условия обмена можно обсудить с владельцем.' : difference > 0 ? 'Вы отдаёте лот чуть дешевле. Можно предложить небольшую доплату, указав её ниже.' : difference < 0 ? 'Ваш лот оценён дороже. Условия обмена можно указать в сообщении.' : 'Ориентировочная стоимость лотов совпадает. Доплата необязательна.'}</p>
        <div className="create-offer__fields"><label>Доплата, ₽ (необязательно)<input type="number" min="0" max="1000000000" step="1" placeholder="Например, 2 000" value={payment} onChange={event => setPayment(event.target.value)} /></label><label>Сообщение владельцу (необязательно)<input type="text" maxLength={500} placeholder="Расскажите, когда и где вам удобно встретиться" value={message} onChange={event => setMessage(event.target.value)} /></label></div>
        {error && <p className="create-offer__error" role="alert">{error}</p>}
      </div></section>
      <div className="exchange-detail__actions"><Link className="exchange-detail__back" to={`/lots/${other.id}`}>Отмена</Link><button className="profile-button" type="submit" disabled={!own || sent}><span className="create-offer__desktop-label">Оформить предложение</span><span className="create-offer__mobile-label">Отправить предложение</span></button></div>
    </form>
    {sent && <dialog ref={dialogRef} className="create-offer__dialog" aria-labelledby="offer-success-title" onCancel={event => {event.preventDefault();navigate('/profile?tab=offers')}}>
      <div className="create-offer__success" aria-hidden="true">✓</div><h2 id="offer-success-title">Предложение отправлено</h2><p>Демонстрационное предложение сохранено в разделе «Исходящие». Уведомления будут отправляться после подключения сервера.</p><div className="create-offer__summary"><strong>{own?.title}</strong><ExchangeArrows /><strong>{other.title}</strong></div><div className="create-offer__dialog-actions"><Link className="profile-button" to="/profile?tab=offers">К моим предложениям</Link><Link className="profile-button profile-button--outline" to="/catalog">Вернуться в каталог</Link></div>
    </dialog>}
  </main>
}

function CreateOfferPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const lots = useAppSelector(state => state.lots.items)
  const other = lots.find(lot => String(lot.id) === id && lot.ownerId !== DEMO_USER_ID)
  const ownLots = lots.filter(lot => lot.ownerId === DEMO_USER_ID)
  const selected = ownLots.find(lot => String(lot.id) === params.get('own')) ?? ownLots[0]
  if (!other) return <main className="profile-page"><h1>Лот недоступен для обмена</h1><Link className="offer-link" to="/catalog">Вернуться в каталог</Link></main>
  return <OfferForm key={`${other.id}:${selected?.id ?? ''}`} other={other} ownLots={ownLots} initialOwnId={selected?.id ?? 0} />
}
export { CreateOfferPage }
