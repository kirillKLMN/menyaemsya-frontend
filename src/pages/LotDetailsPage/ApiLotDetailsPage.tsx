import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { useAppSelector } from '../../app/hooks'
import { getCategories } from '../../api/categories'
import { getLot, lotDate, lotStatus } from '../../api/lots'
import { useResource } from '../../api/useResource'
import './LotDetailsPage.css'

export function ApiLotDetailsPage() {
  const { id = '' } = useParams()
  return <LotDetails key={id} id={id} />
}
function LotDetails({ id }: { id: string }) {
  const user = useAppSelector(state => state.auth.user)
  const load = useCallback(async (signal: AbortSignal) => {
    const [lot, categories] = await Promise.all([getLot(id, signal), getCategories(signal)])
    return { lot, categories }
  }, [id])
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="lot-details-page"><div className="lot-details-page__container"><Link to="/catalog">← Каталог</Link><p role="status">{result.status === 'loading' ? 'Загрузка лота…' : 'Лот недоступен.'}</p></div></main>
  const { lot, categories } = result.data
  const own = user?.id === lot.ownerId
  if (lot.status !== 1 && !own) return <main className="lot-details-page"><div className="lot-details-page__container"><p>Лот не опубликован.</p><Link to="/catalog">В каталог</Link></div></main>
  return <main className="lot-details-page"><div className="lot-details-page__container">
    <nav className="lot-details-page__breadcrumbs"><Link to="/">Главная</Link><span>/</span><Link to="/catalog">Каталог</Link><span>/</span><span>{lot.title}</span></nav>
    <div className="lot-details-page__top-grid">
      <section className="lot-details-page__gallery"><div className="lot-details-page__main-image"><div className="lot-details-page__image-unavailable">Фотографии пока не подключены</div><span className="lot-details-page__type-badge">{lot.type === 0 ? 'Товар' : 'Услуга'}</span></div></section>
      <aside className="lot-details-page__right-column"><div className="lot-details-page__listing-card">
        <div className="lot-details-page__meta"><span>{lotDate(lot)} · {lotStatus(lot)}</span></div>
        <h1>{lot.title}</h1>
        <div className="lot-details-page__price-block"><span>Примерная стоимость</span><strong>{lot.estimatedValue === null ? 'Не указана' : `~${lot.estimatedValue.toLocaleString('ru-RU')} ₽`}</strong></div>
        <div className="lot-details-page__wanted"><span>Хочу взамен</span><strong>{lot.desiredExchange || 'Не указан'}</strong></div>
        {own ? <div className="lot-details-page__actions"><Link className="lot-details-page__offer" to={`/lots/${lot.id}/edit`}>Редактировать лот</Link></div> : <p>Предложения обмена пока не подключены.</p>}
      </div></aside>
    </div>
    <div className="lot-details-page__description-grid">
      <section className="lot-details-page__description-card"><h2>Описание</h2><p style={{whiteSpace:'pre-wrap'}}>{lot.description || 'Описание не указано'}</p></section>
      <section className="lot-details-page__description-card"><h2>Характеристики</h2><p>Категория: {categories.find(c => c.id === lot.categoryId)?.name ?? 'Не указана'}</p></section>
    </div>
  </div></main>
}
