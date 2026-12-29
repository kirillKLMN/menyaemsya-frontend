import { useCallback, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getOffer, offerStatusLabel, respondToApiOffer } from '../../api/offers'
import { getLotWithImages } from '../../api/lots'
import { ApiError } from '../../api/client'
import { useResource } from '../../api/useResource'
import { useAppSelector } from '../../app/hooks'
import { ExchangeArrows } from '../ProfilePage/ProfileOffers'
import { ApiExchangeLotCard } from './ApiExchangeLotCard'
import './OfferDetailsPage.css'

const backPath = '/profile?tab=offers'

export function ApiOfferDetailsPage() {
  const { id = '' } = useParams()
  const userId = useAppSelector(state => state.auth.user?.id)
  return <Details key={`${userId}:${id}`} id={id} userId={userId}/>
}

function Details({ id, userId }: { id: string; userId?: string }) {
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const load = useCallback(async (signal: AbortSignal) => {
    const offer = await getOffer(id, signal)
    if (offer.receiverId !== userId && offer.senderId !== userId) throw new Error('Нет доступа')
    const [offered, target] = await Promise.all([getLotWithImages(offer.offerLotId, signal).catch(() => null), getLotWithImages(offer.targetLotId, signal).catch(() => null)])
    return { offer, offered, target }
  }, [id, userId])
  return <DetailsContent key={`${id}:${revision}`} load={load} userId={userId} busy={busy} error={error} respond={async action => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const updated = await respondToApiOffer(id, action)
      if (offerStatusLabel(updated.status) !== (action === 'accept' ? 'Принято' : 'Отклонено')) throw new Error('Статус не подтверждён')
      setRevision(n => n + 1)
    } catch (error) {
      setError(error instanceof ApiError ? `Не удалось изменить статус (HTTP ${error.status}).` : 'Сервер не подтвердил изменение статуса. Обновите страницу.')
    } finally { inFlight.current = false; setBusy(false) }
  }}/>
}

function DetailsContent({ load, userId, busy, error, respond }: { load: (signal: AbortSignal) => ReturnType<ReturnTypeLoader>; userId?: string; busy: boolean; error: string; respond: (action: 'accept' | 'reject') => Promise<void> }) {
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="profile-page"><p role="status">{result.status === 'loading' ? 'Загрузка предложения…' : 'Предложение недоступно.'}</p><Link to={backPath}>К предложениям</Link></main>
  const { offer, offered, target } = result.data
  const incoming = offer.receiverId === userId
  const label = offerStatusLabel(offer.status)
  const canRespond = incoming && label === 'Ждёт ответа'
  const difference = offered?.estimatedValue != null && target?.estimatedValue != null ? Math.abs(offered.estimatedValue - target.estimatedValue) : null
  return <main className="profile-page exchange-detail">
    <nav className="profile-page__breadcrumbs"><Link to="/profile">Личный кабинет</Link><span>/</span><Link to={backPath}>Предложения</Link><span>/</span><span>Предложение обмена</span></nav>
    <div className="exchange-detail__heading"><h1>Предложение обмена</h1><Link className="exchange-detail__close" aria-label="Вернуться к предложениям" to={backPath}>×</Link></div>
    <div className="exchange-detail__lots"><ApiExchangeLotCard lot={incoming ? offered : target} receive/><ExchangeArrows/><ApiExchangeLotCard lot={incoming ? target : offered} receive={false}/></div>
    <section className="exchange-detail__info"><h2>Информация об обмене</h2><div className="exchange-detail__panel"><p>Статус: {label}</p><p className="exchange-detail__note">Разница по оценкам владельцев: {difference == null ? 'Не указана' : `${difference.toLocaleString('ru-RU')} ₽`}</p>{error && <p role="alert">{error}</p>}</div></section>
    <div className="exchange-detail__actions"><Link to={backPath} className="exchange-detail__back">К предложениям</Link>{canRespond && <><button type="button" className="profile-button profile-button--outline exchange-detail__decline" disabled={busy} onClick={() => void respond('reject')}>Отклонить<span> предложение</span></button><button type="button" className="profile-button exchange-detail__accept" disabled={busy} onClick={() => void respond('accept')}>Принять предложение</button></>}</div>
  </main>
}

type ReturnTypeLoader = () => Promise<{ offer: Awaited<ReturnType<typeof getOffer>>; offered: Awaited<ReturnType<typeof getLotWithImages>> | null; target: Awaited<ReturnType<typeof getLotWithImages>> | null }>
