import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import type { CatalogLot } from '../../data/catalogLots'
import { signOut } from '../../features/auth/authSlice'
import { DEMO_USER_ID, getInitials, updateProfile } from '../../features/profile/profileSlice'
import airFryerPhoto from '../../assets/profile/air-fryer.webp'
import './ProfilePage.css'
import { ProfileOffers } from './ProfileOffers'
import { ProfileMatches } from './ProfileMatches'
import { readDraft } from '../../features/lot-form/lotForm'
import { matchGroups } from '../../features/lots/demoMatches'

const tabs = [
  { key: 'lots', title: 'Мои лоты' },
  { key: 'offers', title: 'Предложения обмена', count: 0 },
  { key: 'matches', title: 'Подходящие лоты', count: 4 },
] as const
// Counters are the examples in the Figma design, not live analytics.
const demoStats: Record<number, string> = {
  1: '24 просмотра · 2 предложения',
  23: '37 просмотров · 1 предложение',
  24: '12 просмотров · 0 предложений',
}

function ActionIcon({ edit = false }: { edit?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {edit ? <><path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="m10 14 1-4 8-8 3 3-8 8-4 1Z"/></> : <><path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M14 3h7v7M21 3 10 14"/></>}
  </svg>
}

function ProfileCard() {
  const { name, city, email } = useAppSelector((state) => state.profile)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [nameInput, setNameInput] = useState(name)
  const [cityInput, setCityInput] = useState(city)
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!nameInput.trim() || !cityInput.trim()) return
    dispatch(updateProfile({ name: nameInput.trim(), city: cityInput.trim() }))
    setEditing(false)
  }
  return <aside className="profile-card" aria-label="Профиль пользователя">
    <div className="profile-card__identity">
      <div className="profile-card__avatar">{getInitials(name)}</div>
      <div className="profile-card__identity-text">
        <h2>{name}</h2><p>{city}</p>
        <div className="profile-card__rating"><svg viewBox="0 0 24 24" fill="#ffc700" aria-hidden="true"><path d="m12 1 3.4 6.9 7.6 1.1-5.5 5.4 1.3 7.6-6.8-3.6L5.2 22l1.3-7.6L1 9l7.6-1.1Z"/></svg><span><strong>4,9</strong> · 17 отзывов</span></div>
      </div>
    </div>
    <div className="profile-card__contacts"><p>Телефон: +7 ··· ··· 0123</p><p>Почта: {`${email.slice(0, 1)}······@${email.split('@')[1] ?? 'example.com'}`}</p></div>
    {editing ? <form className="profile-card__form" onSubmit={save}>
      <label>Имя<input required maxLength={50} value={nameInput} onChange={(event) => setNameInput(event.target.value)} /></label>
      <label>Город<input required maxLength={50} value={cityInput} onChange={(event) => setCityInput(event.target.value)} /></label>
      <button className="profile-button" type="submit">Сохранить</button>
      <button className="profile-button profile-button--outline" type="button" onClick={() => setEditing(false)}>Отмена</button>
    </form> : <button className="profile-button profile-button--outline" type="button" onClick={() => {setNameInput(name);setCityInput(city);setEditing(true)}}>Редактировать профиль</button>}
    <button className="profile-card__logout" type="button" onClick={() => { dispatch(signOut()); navigate('/', { replace: true }) }}>Выйти из демо-аккаунта</button>
  </aside>
}

type LotRowProps = { lot: Pick<CatalogLot, 'id' | 'title' | 'desiredExchange' | 'estimatedPrice' | 'imageUrls'>; draft?: boolean }
function LotRow({ lot, draft = false }: LotRowProps) {
  const editPath = draft ? '/lots/new?draft=1' : `/lots/${lot.id}/edit`
  return <li className={`profile-lot${draft ? ' profile-lot--draft' : ''}`}>
    <div className="profile-lot__info">
      {lot.imageUrls[0] ? <img className={`profile-lot__photo${lot.id !== 1 ? ' profile-lot__photo--wide' : ''}`} src={lot.imageUrls[0]} alt="" /> : <div className="profile-lot__photo profile-lot__photo--empty">Нет фото</div>}
      <div className="profile-lot__text">
        <h3>{lot.title}</h3><p>Хочу: {lot.desiredExchange}</p>
        {draft ? <strong className="profile-lot__draft-label">Черновик</strong> : <p>{demoStats[lot.id] ?? '0 просмотров · 0 предложений'}</p>}
      </div>
    </div>
    <div className="profile-lot__price">{lot.estimatedPrice === null ? 'Не указана' : `~${lot.estimatedPrice.toLocaleString('ru-RU')} ₽`}</div>
    <div className="profile-lot__actions">
      {!draft && <Link to={`/lots/${lot.id}`} aria-label={`Открыть лот: ${lot.title}`} title="Открыть лот"><ActionIcon /></Link>}
      <Link to={editPath} aria-label={`Редактировать ${draft ? 'черновик' : 'лот'}: ${lot.title}`} title="Редактировать"><ActionIcon edit /></Link>
    </div>
  </li>
}

function getDraftPreview(): LotRowProps['lot'] | null {
  const example = { id: -1, title: 'Аэрогриль', desiredExchange: 'духовой шкаф', estimatedPrice: 10000, imageUrls: [airFryerPhoto] }
  const draft = readDraft()
  if (draft === undefined) return example
  if (draft === null) return null
  const price = typeof draft.price === 'string' && draft.price.trim() ? Number(draft.price) : NaN
  return { id:-1, title:typeof draft.title==='string' && draft.title.trim()?draft.title:'Без названия', desiredExchange:typeof draft.desiredExchange==='string' && draft.desiredExchange.trim()?draft.desiredExchange:'Не указан', estimatedPrice:Number.isFinite(price)&&price>=0?price:null, imageUrls:Array.isArray(draft.imageUrls)?draft.imageUrls.filter(url=>typeof url==='string'):[] }
}

function ProfilePage() {
  const [params] = useSearchParams()
  const requestedTab = params.get('tab')
  const tab = requestedTab === 'offers' || requestedTab === 'matches' ? requestedTab : 'lots'
  const tabsRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const nav = tabsRef.current
    if (!nav) return
    if (tab === 'lots') {
      nav.scrollLeft = 0
      return
    }
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]')
    if (!active) return
    const bounds = nav.getBoundingClientRect()
    const item = active.getBoundingClientRect()
    if (item.left < bounds.left) nav.scrollLeft += item.left - bounds.left
    else if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right
  }, [tab])
  const lots = useAppSelector((state) => state.lots.items)
  const ownLots = lots.filter((lot) => lot.ownerId === DEMO_USER_ID)
  const offersCount = useAppSelector((state) => state.offers.items.length)
  const matchesCount = matchGroups.reduce((total, group) => total + (ownLots.some(lot => lot.id === group.ownId) ? group.candidateIds.filter(id => lots.some(lot => lot.id === id && lot.ownerId !== DEMO_USER_ID)).length : 0), 0)
  const count = ownLots.length
  const countLabel = new Intl.PluralRules('ru-RU').select(count)
  const draft = getDraftPreview()
  return <main className="profile-page">
    <nav className="profile-page__breadcrumbs" aria-label="Хлебные крошки"><Link to="/">Главная</Link><span aria-hidden="true">/</span><span aria-current="page">Личный кабинет</span></nav>
    <h1>Личный кабинет</h1>
    <div className="profile-page__layout">
      <ProfileCard />
      <div className="profile-page__content">
        <nav ref={tabsRef} className="profile-tabs" aria-label="Разделы личного кабинета">
          {tabs.map((item) => <Link key={item.key} to={item.key === 'lots' ? '/profile' : `/profile?tab=${item.key}`} aria-current={tab === item.key ? 'page' : undefined} className={tab === item.key ? 'is-active' : undefined}>{item.title}{'count' in item && <span className="profile-tabs__count">{item.key === 'offers' ? offersCount : matchesCount}</span>}</Link>)}
        </nav>
        {tab === 'lots' ? <>
          <section className="profile-lots" aria-labelledby="my-lots-heading">
            <div className="profile-lots__header"><div><h2 id="my-lots-heading">Мои лоты</h2><p>{count} {countLabel === 'one' ? 'лот' : countLabel === 'few' ? 'лота' : 'лотов'}</p></div><Link className="profile-button" to="/lots/new">+ Создать лот</Link></div>
            <div className="profile-lots__divider" />
            <ul className="profile-lots__list">{ownLots.map((lot) => <LotRow key={lot.id} lot={lot} />)}{draft && <LotRow lot={draft} draft />}</ul>
          </section>
          <section className="profile-match-banner"><h2>Найдите подходящие лоты для обмена</h2><Link className="profile-button" to="/profile?tab=matches">Смотреть подборку</Link></section>
        </> : tab === 'offers' ? <ProfileOffers /> : <ProfileMatches />}
      </div>
    </div>
  </main>
}

export { ProfilePage }
