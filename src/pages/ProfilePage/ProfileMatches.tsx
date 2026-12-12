import { Link } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { toggleFavorite } from '../../features/favorites/favoritesSlice'
import { DEMO_USER_ID } from '../../features/profile/profileSlice'
import type { CatalogLot } from '../../data/catalogLots'
import { matchGroups } from '../../features/lots/demoMatches'
import './ProfileMatches.css'

function MatchCard({ lot, ownId }: { lot: CatalogLot; ownId: number }) {
  const dispatch = useAppDispatch()
  const favorite = useAppSelector(state => state.favorites.ids.includes(lot.id))
  return <article className="match-card">
    <div className="match-card__photo">
      <span className="match-card__badge">{lot.type === 'product' ? 'Товар' : 'Услуга'}</span>
      <button className="match-card__favorite" type="button" aria-pressed={favorite} aria-label={`${favorite ? 'Убрать из избранного' : 'В избранное'}: ${lot.title}`} onClick={() => dispatch(toggleFavorite(lot.id))}>
        <svg viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>
      </button>
    </div>
    <div className="match-card__body">
      <h4>{lot.title}</h4><p>Хочу: {lot.desiredExchange}</p>
      <strong>{lot.estimatedPrice === null ? 'Не указана' : `~${lot.estimatedPrice.toLocaleString('ru-RU')} ₽`}</strong>
      <small>{lot.city} · {lot.ownerName ?? 'Пользователь'}</small>
      <div className="match-card__actions"><Link className="profile-button" to={`/lots/${lot.id}/exchange?own=${ownId}`}>Предложить обмен</Link><Link className="match-card__open" to={`/lots/${lot.id}`} aria-label={`Открыть лот: ${lot.title}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M14 3h7v7M21 3 10 14" /></svg></Link></div>
    </div>
  </article>
}

function ProfileMatches() {
  const lots = useAppSelector(state => state.lots.items)
  const groups = matchGroups.flatMap(group => {
    const own = lots.find(lot => lot.id === group.ownId && lot.ownerId === DEMO_USER_ID)
    const candidates = group.candidateIds.flatMap(id => { const lot = lots.find(item => item.id === id); return lot && lot.ownerId !== DEMO_USER_ID ? [lot] : [] })
    return own && candidates.length ? [{ own, candidates }] : []
  })
  return <section className="profile-lots profile-matches" aria-labelledby="matches-heading">
    <div className="profile-matches__heading"><h2 id="matches-heading">Подборка лотов для обмена</h2><p>Варианты подбирает система для ваших опубликованных лотов. Их список обновляется, когда появляются новые лоты.</p></div>
    {groups.map(({own, candidates}) => <section key={own.id} className="match-group" aria-labelledby={`match-group-${own.id}`}>
      <div className="match-group__heading"><h3 id={`match-group-${own.id}`}>Для лота “{own.title}”</h3><span>{candidates.length} {candidates.length === 1 ? 'вариант' : 'варианта'}</span></div>
      <div className="match-group__cards">{candidates.map(lot => <MatchCard key={lot.id} lot={lot} ownId={own.id} />)}</div>
    </section>)}
    {!groups.length && <p className="profile-matches__empty">Пока нет подходящих лотов.</p>}
  </section>
}
export { ProfileMatches }
