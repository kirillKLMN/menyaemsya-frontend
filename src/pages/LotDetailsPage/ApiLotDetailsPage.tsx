import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAppSelector } from '../../app/hooks'
import { useApiFavorite } from '../../features/favorites/useApiFavorite'
import { getCategories } from '../../api/categories'
import { getLot, lotDate, lotStatus } from '../../api/lots'
import { getImages } from '../../api/images'
import { useResource } from '../../api/useResource'
import './LotDetailsPage.css'

export function ApiLotDetailsPage() {
  const { id = '' } = useParams()
  return <LotDetails key={id} id={id} />
}
function LotDetails({ id }: { id: string }) {
  const apiFavorite = useApiFavorite(id)
  const favorite = useAppSelector(state => state.favorites.apiIds.includes(id))
  const user = useAppSelector(state => state.auth.user)
  const [selected, setSelected] = useState(0)
  const load = useCallback(async (signal: AbortSignal) => {
    const [lot, categories, images] = await Promise.all([getLot(id, signal), getCategories(signal), getImages(id, signal).catch(() => null)])
    return { lot, categories, images }
  }, [id])
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="lot-details-page"><div className="lot-details-page__container"><Link to="/catalog">← Каталог</Link><p role="status">{result.status === 'loading' ? 'Загрузка лота…' : 'Лот недоступен.'}</p></div></main>
  const { lot, categories, images: loadedImages } = result.data
  const images = loadedImages ?? []
  const own = user?.id === lot.ownerId
  if (lot.status !== 1 && !own) return <main className="lot-details-page"><div className="lot-details-page__container"><p>Лот не опубликован.</p><Link to="/catalog">В каталог</Link></div></main>
  return <main className="lot-details-page"><div className="lot-details-page__container">
    <nav className="lot-details-page__breadcrumbs"><Link to="/">Главная</Link><span>/</span><Link to="/catalog">Каталог</Link><span>/</span><span>{lot.title}</span></nav>
    <div className="lot-details-page__top-grid">
      <section className="lot-details-page__gallery"><div className="lot-details-page__main-image">{images[selected] ? <img src={images[selected].url} alt={lot.title} /> : <div className="lot-details-page__image-unavailable">{loadedImages === null ? "Фото недоступно" : "Нет фотографии"}</div>}<span className="lot-details-page__type-badge">{lot.type === 0 ? 'Товар' : 'Услуга'}</span></div>{images.length > 1 && <div className="lot-details-page__thumbnails">{images.map((image, i) => <button key={image.id} type="button" className={`lot-details-page__thumbnail${selected === i ? ' is-selected' : ''}`} onClick={() => setSelected(i)} aria-label={`Фото ${i+1}`}><img src={image.url} alt="" /></button>)}</div>}</section>
      <aside className="lot-details-page__right-column"><div className="lot-details-page__listing-card">
        <div className="lot-details-page__meta"><span>{lotDate(lot)} · {lotStatus(lot)}</span></div>
        <h1>{lot.title}</h1>
        <div className="lot-details-page__price-block"><span>Примерная стоимость</span><strong>{lot.estimatedValue === null ? 'Не указана' : `~${lot.estimatedValue.toLocaleString('ru-RU')} ₽`}</strong></div>
        {lot.aiEstimatedWorth != null && lot.aiEstimatedWorth > 0 && <p>ИИ-оценка: {lot.aiEstimatedWorth.toLocaleString('ru-RU')} ₽</p>}
        <div className="lot-details-page__wanted"><span>Хочу взамен</span><strong>{lot.desiredExchange || 'Не указан'}</strong></div>
        <div className="lot-details-page__actions">
          {own && <Link className="lot-details-page__offer" to={`/lots/${lot.id}/edit`}>Редактировать лот</Link>}
          {!own && lot.status === 1 && <Link className="lot-details-page__offer" to={`/lots/${lot.id}/exchange`}>Предложить обмен</Link>}
          {lot.status === 1 && <button type="button" className={`lot-details-page__favorite${favorite ? ' is-active' : ''}`} aria-pressed={favorite} style={{ gap: 8 }} disabled={apiFavorite.disabled} onClick={() => void apiFavorite.toggle()}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill={favorite ? 'currentColor' : 'none'}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
            {favorite ? 'Убрать из избранного' : 'В избранное'}
          </button>}
          {apiFavorite.message && <p role="alert">{apiFavorite.message}</p>}
        </div>
      </div></aside>
    </div>
    <div className="lot-details-page__description-grid">
      <section className="lot-details-page__description-card"><h2>Описание</h2><p style={{whiteSpace:'pre-wrap'}}>{lot.description || 'Описание не указано'}</p></section>
      <section className="lot-details-page__description-card"><h2>Характеристики</h2><p>Категория: {categories.find(c => c.id === lot.categoryId)?.name ?? 'Не указана'}</p></section>
    </div>
  </div></main>
}
