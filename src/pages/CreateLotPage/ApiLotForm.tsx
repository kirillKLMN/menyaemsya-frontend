import { useCallback, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getCategories } from '../../api/categories'
import type { ApiCategory } from '../../api/categories'
import { createLot, deleteLot, editLot, getLot, publishLot } from '../../api/lots'
import type { ApiLot, LotInput } from '../../api/lots'
import { useResource } from '../../api/useResource'
import { useAppSelector } from '../../app/hooks'
import './CreateLotPage.css'

export function ApiLotForm({ editing = false }: { editing?: boolean }) {
  const { id } = useParams()
  return <FormLoader key={editing ? id : 'new'} id={editing ? id : undefined} />
}
function FormLoader({ id }: { id?: string }) {
  const user = useAppSelector(state => state.auth.user)
  const load = useCallback(async (signal: AbortSignal) => {
    const [categories, lot] = await Promise.all([getCategories(signal), id ? getLot(id, signal) : Promise.resolve(undefined)])
    return { categories, lot }
  }, [id])
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="create-lot-page"><div className="create-lot-page__container"><p role="status">{result.status === 'loading' ? 'Загрузка формы…' : 'Не удалось загрузить форму.'}</p><Link to="/profile">В личный кабинет</Link></div></main>
  const { categories, lot } = result.data
  if (lot && lot.ownerId !== user?.id) return <main className="create-lot-page"><div className="create-lot-page__container"><p>Редактировать можно только свои лоты.</p><Link to="/profile">В личный кабинет</Link></div></main>
  return <LotForm categories={categories} lot={lot} />
}
function LotForm({ categories, lot }: { categories: ApiCategory[]; lot?: ApiLot }) {
  const formId = useId()
  const navigate = useNavigate()
  const [title, setTitle] = useState(lot?.title ?? '')
  const [description, setDescription] = useState(lot?.description ?? '')
  const [categoryId, setCategoryId] = useState(lot?.categoryId ?? '')
  const [type, setType] = useState<0 | 1>(lot?.type ?? 0)
  const [price, setPrice] = useState(lot?.estimatedValue?.toString() ?? '')
  const [wanted, setWanted] = useState(lot?.desiredExchange ?? '')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const savedId = useRef<string | undefined>(lot?.id)
  const [saved, setSaved] = useState(Boolean(lot))
  const canPublish = lot?.status !== 1 && lot?.status !== 3
  async function save(publish: boolean) {
    if (busyRef.current) return
    const amount = price.trim() === '' ? null : Number(price)
    if (!title.trim() || !categoryId || !description.trim() || (amount !== null && (!Number.isFinite(amount) || amount < 0))) {
      setNotice('Заполните название, категорию, описание и проверьте стоимость.'); return
    }
    const input: LotInput = { title: title.trim(), description: description.trim(), categoryId, lotType: type, estimatedValue: amount, desiredExchange: wanted.trim() }
    busyRef.current = true; setBusy(true); setNotice('')
    try {
      if (savedId.current) await editLot(savedId.current, input)
      else {
        const created = await createLot(input)
        savedId.current = created.id
        setSaved(true)
      }
      if (publish && savedId.current) await publishLot(savedId.current)
      navigate('/profile')
    } catch {
      setNotice(savedId.current ? 'Не удалось завершить действие. Лот мог сохраниться — проверьте личный кабинет или повторите попытку.' : 'Не удалось сохранить лот. Проверьте сервер.')
    } finally { busyRef.current = false; setBusy(false) }
  }
  async function remove() {
    if (busyRef.current || !savedId.current || !window.confirm('Удалить этот лот?')) return
    busyRef.current = true; setBusy(true)
    try { await deleteLot(savedId.current); navigate('/profile') }
    catch { setNotice('Не удалось удалить лот.') }
    finally { busyRef.current = false; setBusy(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void save(!lot)
  }
  return <main className="create-lot-page"><div className="create-lot-page__container">
    <nav className="create-lot-page__breadcrumbs"><Link to="/profile">Личный кабинет</Link><span>/</span><span>{lot ? 'Редактировать лот' : 'Создать лот'}</span></nav>
    <h1 className="create-lot-page__title">{lot ? 'Редактировать лот' : 'Создать лот'}</h1>
    <form onSubmit={submit} noValidate aria-busy={busy}>
      <section className="create-lot-page__card create-lot-page__main-card">
        <h2>Основное</h2>
        <div className="create-lot-page__field-group"><span className="create-lot-page__label">Тип предложения</span><div className="create-lot-page__type-control">
          {([0,1] as const).map(value => <button key={value} type="button" disabled={busy} className={value === type ? 'is-selected' : ''} aria-pressed={value === type} onClick={() => setType(value)}>{value === 0 ? 'Товар' : 'Услуга'}</button>)}
        </div></div>
        <div className="create-lot-page__field-group"><span className="create-lot-page__label">Категория</span><div className="create-lot-page__chips">
          {categories.map(c => <button key={c.id} type="button" disabled={busy} className={categoryId === c.id ? 'is-selected' : ''} aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)}>{c.name ?? 'Без названия'}</button>)}
        </div></div>
        <div className="create-lot-page__field-group"><label className="create-lot-page__label" htmlFor={formId+'-title'}>Название лота</label><input id={formId+'-title'} required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} disabled={busy}/></div>
        <div className="create-lot-page__field-group"><label className="create-lot-page__label" htmlFor={formId+'-desc'}>Описание</label><textarea id={formId+'-desc'} required rows={5} maxLength={1000} value={description} onChange={e => setDescription(e.target.value)} disabled={busy}/></div>
      </section>
      <section className="create-lot-page__card"><h2>Стоимость и обмен</h2>
        <div className="create-lot-page__field-group"><label className="create-lot-page__label" htmlFor={formId+'-price'}>Ориентировочная стоимость, ₽</label><input id={formId+'-price'} type="number" min="0" value={price} onChange={e => setPrice(e.target.value)} disabled={busy}/></div>
        <div className="create-lot-page__field-group"><label className="create-lot-page__label" htmlFor={formId+'-wanted'}>Желаемый обмен</label><input id={formId+'-wanted'} value={wanted} onChange={e => setWanted(e.target.value)} disabled={busy}/></div>
        <p className="create-lot-page__section-note">Фото, характеристики, местоположение и ИИ-оценка пока не подключены.</p>
      </section>
      {notice && <p className="create-lot-page__notice" role="status">{notice}</p>}
      <div className="create-lot-page__actions"><Link to="/profile" className="create-lot-page__cancel">Отмена</Link>
        <div className="create-lot-page__action-buttons">
          {saved && <button className="create-lot-page__save" type="button" disabled={busy} onClick={() => void remove()}>Удалить</button>}
          <button type="button" className="create-lot-page__save" disabled={busy} onClick={() => void save(false)}>{lot ? 'Сохранить изменения' : 'Сохранить черновик'}</button>
          {canPublish && <button type="button" className="create-lot-page__publish" disabled={busy} onClick={() => void save(true)}>{busy ? 'Сохранение…' : 'Опубликовать'}</button>}
        </div>
      </div>
    </form>
  </div></main>
}
