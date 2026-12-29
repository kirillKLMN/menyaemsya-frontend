import { useCallback, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAppSelector } from '../../app/hooks'
import { getLotWithImages, getMyLots } from '../../api/lots'
import type { ApiLot } from '../../api/lots'
import { createOffer, getOffers, offerStatusLabel } from '../../api/offers'
import type { ApiOffer } from '../../api/offers'
import { useResource } from '../../api/useResource'
import { ApiError } from '../../api/client'
import { AiWorth, ApiExchangeLotCard } from '../OfferDetailsPage/ApiExchangeLotCard'
import { ExchangeArrows } from '../ProfilePage/ProfileOffers'
import './CreateOfferPage.css'

function price(value: number | null | undefined) {
  return value == null ? 'Не указана' : `~${value.toLocaleString('ru-RU')} ₽`
}

function OfferForm({ other, ownLots, initial, outgoing }: { other: ApiLot; ownLots: ApiLot[]; initial?: string; outgoing: ApiOffer[] }) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState(ownLots.find(lot => lot.id === initial)?.id ?? ownLots[0]?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const own = ownLots.find(lot => lot.id === selectedId)
  const difference = own?.estimatedValue != null && other.estimatedValue != null ? Math.abs(other.estimatedValue - own.estimatedValue) : null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!own || inFlight.current) return
    if (outgoing.some(offer => offer.offerLotId === own.id && offer.targetLotId === other.id && offerStatusLabel(offer.status) === 'Ждёт ответа')) {
      setError('Такое предложение уже ожидает ответа.')
      return
    }
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const offer = await createOffer(own.id, other.id)
      navigate(`/profile/offers/${offer.id}`, { replace: true })
    } catch (error) {
      setError(error instanceof ApiError ? `Сервер не принял предложение (HTTP ${error.status}). Проверьте раздел «Исходящие» перед повторной отправкой.` : 'Не удалось отправить предложение. Проверьте раздел «Исходящие» перед повтором.')
    } finally { inFlight.current = false; setBusy(false) }
  }
  return <main className="profile-page exchange-detail create-offer">
    <nav className="profile-page__breadcrumbs"><Link to="/catalog">Каталог</Link><span>/</span><Link to={`/lots/${other.id}`}>{other.title}</Link><span>/</span><span>Предложить обмен</span></nav>
    <h1>Предложить обмен</h1>
    <form onSubmit={submit}>
      <div className="exchange-detail__lots create-offer__lots">
        <ApiExchangeLotCard lot={other} receive/><ExchangeArrows/>
        <section className="create-offer__choose"><h2>Вы отдаёте</h2><p>Выберите свой опубликованный лот</p>
          <fieldset disabled={busy}><legend className="create-offer__sr-only">Ваш лот</legend>
            {ownLots.map(lot => <label key={lot.id} className={`create-offer__option${selectedId === lot.id ? ' is-selected' : ''}`}>
              <input type="radio" name="ownLot" value={lot.id} checked={selectedId === lot.id} onChange={() => {setSelectedId(lot.id); setError('')}}/>
              {lot.imageUrls?.[0] ? <img src={lot.imageUrls[0]} alt=""/> : <span className="create-offer__placeholder" aria-hidden="true"/>}
              <span><strong>{lot.title}</strong><small>Оценка владельца: {price(lot.estimatedValue)}</small><AiWorth lot={lot} /></span>
            </label>)}
          </fieldset>
          {!ownLots.length && <p>У вас пока нет опубликованных лотов.</p>}
          <Link className="offer-link create-offer__new-lot" to="/lots/new">+ Создать новый лот</Link>
        </section>
      </div>
      <section className="exchange-detail__info"><h2>Информация об обмене</h2><div className="exchange-detail__panel">
        <div className="create-offer__prices"><div><p>Вы получаете</p><strong>{price(other.estimatedValue)}</strong></div><div><p>Вы отдаёте</p><strong>{price(own?.estimatedValue)}</strong></div><div><p>Разница по оценкам владельцев</p><strong>{price(difference)}</strong></div></div>
        <p className="exchange-detail__note">Доплата и комментарии пока не сохраняются сервером.</p>
        {error && <p className="create-offer__error" role="alert">{error}</p>}
      </div></section>
      <div className="exchange-detail__actions"><Link className="exchange-detail__back" to={`/lots/${other.id}`}>Отмена</Link><button className="profile-button" type="submit" disabled={!own || busy}>{busy ? 'Отправляем…' : 'Отправить предложение'}</button></div>
    </form>
  </main>
}

export function ApiCreateOfferPage() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const userId = useAppSelector(state => state.auth.user?.id)
  const load = useCallback(async (signal: AbortSignal) => {
    const [other, lots, outgoing] = await Promise.all([getLotWithImages(id, signal), getMyLots(signal), getOffers('outgoing', signal)])
    return { other, ownLots: lots.filter(lot => lot.status === 1 && lot.ownerId === userId && lot.id !== id), outgoing }
  }, [id, userId])
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="profile-page"><p role="status">{result.status === 'loading' ? 'Загрузка предложения…' : 'Не удалось загрузить данные для обмена.'}</p><Link to="/catalog">В каталог</Link></main>
  const { other, ownLots, outgoing } = result.data
  if (other.status !== 1 || other.ownerId === userId) return <main className="profile-page"><h1>Лот недоступен для обмена</h1><Link to="/catalog">В каталог</Link></main>
  return <OfferForm key={`${userId}:${id}`} other={other} ownLots={ownLots} initial={params.get('own') ?? undefined} outgoing={outgoing}/>
}
