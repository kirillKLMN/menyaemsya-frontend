import { useState, useCallback } from 'react'
import { Link } from 'react-router'
import { useAppSelector } from '../../app/hooks'
import { useApiFavorite } from '../../features/favorites/useApiFavorite'
import { getMyLots, getMatches, lotDate } from '../../api/lots'
import type { ApiLot } from '../../api/lots'
import { useResource } from '../../api/useResource'
import './ProfileMatches.css'

function MatchCard({ lot, ownId }: { lot: ApiLot; ownId: string }) {
  const favorite = useAppSelector(state => state.favorites.apiIds.includes(lot.id))
  const action = useApiFavorite(lot.id)
  return <article className="match-card">
    <div className="match-card__photo">
      {lot.imageUrls?.[0] ? <img src={lot.imageUrls[0]} alt={lot.title} loading="lazy" /> : <span>{lot.imagesUnavailable ? "Фото недоступно" : "Нет фото"}</span>}
      <span className="match-card__badge">{lot.type === 0 ? 'Товар' : 'Услуга'}</span>
      <button className="match-card__favorite" type="button" disabled={action.disabled} aria-pressed={favorite} aria-label={favorite ? 'Убрать из избранного' : 'В избранное'} onClick={() => void action.toggle()}>
        <svg viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>
      </button>
    </div>
    <div className="match-card__body"><h4>{lot.title}</h4><p>Хочу: {lot.desiredExchange || 'Не указан'}</p><strong>{lot.estimatedValue == null ? 'Не указана' : `~${lot.estimatedValue.toLocaleString('ru-RU')} ₽`}</strong><small>{lotDate(lot)}</small>
      {action.message && <p role="alert">{action.message}</p>}
      <div className="match-card__actions"><Link className="profile-button" to={`/lots/${lot.id}/exchange?own=${ownId}`}>Предложить обмен</Link><Link className="match-card__open" to={`/lots/${lot.id}`} aria-label={`Открыть лот: ${lot.title}`}>↗</Link></div>
    </div>
  </article>
}

const plural = new Intl.PluralRules('ru')
function offerCount(n: number) {
  const form = plural.select(n)
  return n + ' ' + (form === 'one' ? 'предложение' : form === 'few' ? 'предложения' : 'предложений')
}

function MatchGroup({ own }: { own: ApiLot }) {
  const price = own.estimatedValue ?? 0
  const limit = price <= 10000 ? 100 : price <= 30000 ? 70 : price <= 50000 ? 50 : price <= 100000 ? 30 : 20
  const [unit, setUnit] = useState<0 | 1>(1)
  const [input, setInput] = useState('20')
  const [revision, setRevision] = useState(0)
  const delta = Number(input)
  const amount = unit ? price * delta / 100 : delta
  const max = unit ? limit : price * limit / 100
  const suffix = unit ? '%' : '₽'
  const format = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
  const error = !Number.isFinite(delta) || delta < 1 ? 'Введите значение от 1 ' + suffix
    : delta > max ? 'Максимум ' + format(max) + ' ' + suffix
    : price - amount < 1 ? 'Сервер принимает диапазон от 1 ₽. Уменьшите разницу.' : ''
  function switchUnit(next: 0 | 1) {
    if (unit === next) return
    setInput(input === '' ? '' : String(Number((next ? amount * 100 / price : amount).toFixed(2))))
    setUnit(next)
  }
  return <section className="match-group">
    <div className="match-group__heading"><h3>Для лота «{own.title}» · {format(price)} ₽</h3></div>
    <div className="api-match-delta">
      <label>Допустимая разница ± <input aria-label={'Разница для ' + own.title + ' в ' + suffix} type="number" step="any" min={1} max={max} value={input} aria-invalid={!!error} onChange={e => setInput(e.target.value)} /></label>
      <div className="api-match-delta__units" role="group" aria-label="Единицы измерения">
        {([0, 1] as const).map(value => <button key={value} type="button" aria-pressed={unit === value} onClick={() => switchUnit(value)}>{value ? '%' : '₽'}</button>)}
      </div>
      <span role="status">{error || format(price - amount) + ' – ' + format(price + amount) + ' ₽'}</span>
    </div>
    {!error && <GroupResults key={revision} own={own} delta={delta} unit={unit} retry={() => setRevision(n => n + 1)} />}
  </section>
}

function GroupResults({ own, delta, unit, retry }: { own: ApiLot; delta: number; unit: 0 | 1; retry: () => void }) {
  const load = useCallback((signal: AbortSignal) => getMatches(own, delta, signal, unit), [own, delta, unit])
  const result = useResource(load)
  return <>
    {result.status === 'ready' && <span>{offerCount(result.data.length)}</span>}
    {result.status === 'loading' && <p role="status">Подбираем лоты…</p>}
    {result.status === 'error' && <div><p role="alert">Сервер не смог подобрать лоты.</p><button className="profile-button profile-button--outline" type="button" onClick={retry}>Повторить</button></div>}
    {result.status === 'ready' && (result.data.length ? <div className="match-group__cards">{result.data.map(lot => <MatchCard key={lot.id} lot={lot} ownId={own.id}/>)}</div> : <p className="profile-matches__empty">Пока нет подходящих лотов.</p>)}
  </>
}

export function ApiProfileMatches() {
  const result = useResource(getMyLots)
  const lots = result.status === 'ready' ? result.data.filter(lot => lot.status === 1 && lot.estimatedValue != null && lot.estimatedValue > 0) : []
  return <section className="profile-lots profile-matches">
    <div className="profile-matches__heading"><h2>Подборка лотов для обмена</h2><p>Сервер подбирает варианты для ваших опубликованных лотов по желаемому обмену и примерной стоимости.</p>
    </div>
    {result.status === 'loading' && <p role="status">Загрузка ваших лотов…</p>}
    {result.status === 'error' && <p role="alert">Не удалось загрузить ваши лоты.</p>}
    {result.status === 'ready' && (lots.length ? lots.map(own => <MatchGroup key={own.id} own={own}/>) : <p className="profile-matches__empty">Опубликуйте лот и укажите его стоимость, чтобы получить подборку.</p>)}
  </section>
}
