import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getCategories } from '../../api/categories'
import type { ApiCategory } from '../../api/categories'
import { createLot, deleteLot, editLot, getLot, publishLot } from '../../api/lots'
import type { ApiLot, LotInput } from '../../api/lots'
import { getImages, getImagesInfo, uploadImages, deleteAllImages } from '../../api/images'
import { ApiError } from '../../api/client'
import type { ApiImage } from '../../api/images'
import { useResource } from '../../api/useResource'
import { useAppSelector } from '../../app/hooks'
import { ApiAiEstimateField } from '../../features/ai-estimation/ApiAiEstimateField'
import './CreateLotPage.css'

export function ApiLotForm({ editing = false }: { editing?: boolean }) {
  const { id } = useParams()
  return <FormLoader key={editing ? id : 'new'} id={editing ? id : undefined} />
}
function FormLoader({ id }: { id?: string }) {
  const user = useAppSelector(state => state.auth.user)
  const load = useCallback(async (signal: AbortSignal) => {
    const [categories, lot, images, info] = await Promise.all([
      getCategories(signal),
      id ? getLot(id, signal) : Promise.resolve(undefined),
      id ? getImages(id, signal).catch(() => null) : Promise.resolve([]),
      id ? getImagesInfo(id, signal).catch(() => null) : Promise.resolve([]),
    ])
    return { categories, lot, images, info }
  }, [id])
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="create-lot-page"><div className="create-lot-page__container"><p role="status">{result.status === 'loading' ? 'Загрузка формы…' : 'Не удалось загрузить форму.'}</p><Link to="/profile">В личный кабинет</Link></div></main>
  const { categories, lot, images, info } = result.data
  if (lot && lot.ownerId !== user?.id) return <main className="create-lot-page"><div className="create-lot-page__container"><p>Редактировать можно только свои лоты.</p><Link to="/profile">В личный кабинет</Link></div></main>
  return <LotForm categories={categories} lot={lot} images={images ?? []} imageCount={info?.length ?? null} imagesUnavailable={images === null || (info !== null && images.length !== info.length)} />
}
function requestError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Необходимо войти в аккаунт (401).'
    if (error.status === 403) return 'Сервер отклонил действие (403).'
    if (error.status === 404) return 'Ресурс не найден (404).'
    if (error.status >= 500) return `Ошибка сервера (${error.status}).`
    return `Запрос не выполнен (HTTP ${error.status}).`
  }
  return 'Не удалось выполнить запрос. Проверьте соединение и работу сервера.'
}
type PendingPhoto = { id: string; url: string; file: File }
function LotForm({ categories, lot, images, imageCount, imagesUnavailable }: { categories: ApiCategory[]; lot?: ApiLot; images: ApiImage[]; imageCount: number | null; imagesUnavailable: boolean }) {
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
  const savedPrice = useRef(lot?.estimatedValue ?? null)
  const [saved, setSaved] = useState(Boolean(lot))
  const [serverPhotos, setServerPhotos] = useState(images)
  const [serverCount, setServerCount] = useState(imageCount)
  const [photoLoadFailed, setPhotoLoadFailed] = useState(imagesUnavailable)
  const [uploadUncertain, setUploadUncertain] = useState(false)
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([])
  const [photoError, setPhotoError] = useState('')
  const photoInput = useRef<HTMLInputElement>(null)
  const objectUrls = useRef(new Set<string>())
  useEffect(() => {
    const urls = objectUrls.current
    return () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.clear() }
  }, [])
  const photos = [...serverPhotos, ...pendingPhotos]
  const photoCount = Math.max(serverCount ?? 0, serverPhotos.length) + pendingPhotos.length
  const canAddPhotos = serverCount !== null && !uploadUncertain && photoCount < 4
  function addPhotos(files: FileList | File[]) {
    if (!canAddPhotos) return
    const next: PendingPhoto[] = []
    let error = ''
    for (const file of Array.from(files)) {
      if (!/\.(png|jpe?g)$/i.test(file.name) || !['image/jpeg', 'image/png'].includes(file.type) || file.size === 0 || file.size > 10_000_000) {
        error = 'Выберите JPG или PNG размером до 10 МБ.'; continue
      }
      if (photoCount + next.length >= 4) { error = 'Можно добавить не более четырёх фотографий.'; break }
      const url = URL.createObjectURL(file)
      objectUrls.current.add(url)
      next.push({ id: crypto.randomUUID(), file, url })
    }
    setPendingPhotos(current => [...current, ...next])
    setPhotoError(error)
  }
  function removePhoto(id: string) {
    const photo = pendingPhotos.find(item => item.id === id)
    if (photo) {
      URL.revokeObjectURL(photo.url)
      objectUrls.current.delete(photo.url)
      setPendingPhotos(current => current.filter(item => item.id !== id))
    } else setPhotoError('Удаление сохранённых фотографий пока недоступно.')
  }
  async function removeServerPhotos() {
    if (busyRef.current || !savedId.current || !serverCount || uploadUncertain) return
    if (!window.confirm('Удалить все сохранённые фотографии этого лота? Это действие необратимо. Повторная загрузка первой фотографии зависит от исправления API.')) return
    busyRef.current = true
    setBusy(true)
    setPhotoError('')
    try {
      await deleteAllImages(savedId.current)
      setServerPhotos([])
      setServerCount(0)
      setPhotoLoadFailed(false)
    } catch (error) {
      setPhotoError('Удаление фотографий: ' + requestError(error))
    } finally { busyRef.current = false; setBusy(false) }
  }
  const canPublish = lot?.status !== 1 && lot?.status !== 3
  async function save(publish: boolean) {
    if (busyRef.current) return
    if (pendingPhotos.length && (serverCount === null || uploadUncertain)) {
      setNotice('Статус фотографий не подтверждён. Откройте лот заново перед повторной загрузкой.'); return
    }
    const amount = price.trim() === '' ? null : Number(price)
    if (!title.trim() || !categoryId || !description.trim() || (amount !== null && (!Number.isFinite(amount) || amount < 1))) {
      setNotice('Заполните название, категорию, описание. Если указана стоимость, она должна быть не меньше 1 ₽.'); return
    }
    if (savedPrice.current != null && amount === null) {
      setNotice('Сервер пока не позволяет очистить ранее указанную стоимость. Укажите новое значение.'); return
    }
    const input: LotInput = { title: title.trim(), description: description.trim(), categoryId, lotType: type, estimatedValue: amount, desiredExchange: wanted.trim() }
    busyRef.current = true; setBusy(true); setNotice('')
    let expectedPhotoCount = serverCount ?? 0
    let action = savedId.current ? 'Сохранение изменений' : 'Создание лота'
    try {
      if (savedId.current) await editLot(savedId.current, input)
      else {
        const created = await createLot(input)
        savedId.current = created.id
        setSaved(true)
      }
      savedPrice.current = amount
      if (savedId.current) {
        action = 'Загрузка фотографий'
        if (pendingPhotos.length) {
          for (const photo of pendingPhotos) {
            const uploaded = await uploadImages(savedId.current, [photo.file])
            if (uploaded.length !== 1) {
              setUploadUncertain(true)
              throw new Error('Фотография не подтверждена')
            }
            expectedPhotoCount += 1
            setServerCount(expectedPhotoCount)
            setPendingPhotos(current => current.filter(item => item.id !== photo.id))
            URL.revokeObjectURL(photo.url)
            objectUrls.current.delete(photo.url)
          }
          try { const current = await getImages(savedId.current); setServerPhotos(current); setPhotoLoadFailed(current.length !== expectedPhotoCount) }
          catch { setPhotoLoadFailed(true) }
        }
        if (publish) {
          action = 'Публикация лота'
          await publishLot(savedId.current)
        }
      }
      navigate('/profile')
    } catch (error) {
      if (savedId.current && action === 'Загрузка фотографий') {
        try {
          const [current, info] = await Promise.all([getImages(savedId.current), getImagesInfo(savedId.current)])
          setServerPhotos(current)
          setServerCount(info.length)
          setPhotoLoadFailed(current.length !== info.length)
          if (info.length !== expectedPhotoCount) setUploadUncertain(true)
        } catch { setUploadUncertain(true); setPhotoLoadFailed(true) }
      }
      const suffix = savedId.current ? ' Лот уже сохранён на сервере. Можно убрать новые фото и продолжить без них либо проверить лот в личном кабинете.' : ''
      setNotice(action + ': ' + requestError(error) + suffix)
    } finally { busyRef.current = false; setBusy(false) }
  }
  async function remove() {
    if (busyRef.current || !savedId.current || !window.confirm('Удалить этот лот?')) return
    busyRef.current = true; setBusy(true)
    try { await deleteLot(savedId.current); navigate('/profile') }
    catch (error) { setNotice('Удаление лота: ' + requestError(error)) }
    finally { busyRef.current = false; setBusy(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void save(false)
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
      <section className="create-lot-page__card create-lot-page__photos-card">
        <h2>Фотографии</h2>
        <p className="create-lot-page__section-note">До 4 фото, JPG или PNG до 10 МБ. Порядок сохранённых фото определяется сервером.</p>
        <input ref={photoInput} type="file" accept="image/jpeg,image/png" multiple className="create-lot-page__hidden-input" disabled={busy || !canAddPhotos} onChange={event => {
          if (event.target.files) addPhotos(event.target.files)
          event.target.value = ''
        }} />
        <div className="create-lot-page__dropzone" onDragOver={event => event.preventDefault()} onDrop={event => {
          event.preventDefault()
          if (!busy && canAddPhotos) addPhotos(event.dataTransfer.files)
        }}>
          <strong>Перетащите фотографии сюда</strong><button type="button" disabled={busy || !canAddPhotos} onClick={() => photoInput.current?.click()}>Выбрать файлы</button>
        </div>
        {photoError && <p role="alert">{photoError}</p>}
        {photoLoadFailed && <p role="alert">Не удалось загрузить сохранённые фотографии. Это не означает, что их нет.</p>}
        {serverCount === null && <p role="alert">Не удалось проверить количество фотографий. Загрузка временно недоступна.</p>}
        {uploadUncertain && <p role="alert">Не удалось подтвердить результат загрузки. Откройте лот заново, чтобы избежать дублей.</p>}
        {serverCount != null && serverCount > 0 && <div className="create-lot-page__field-group">
          <p className="create-lot-page__section-note">Сохранено фото: {serverCount}. Пока сервер не связывает файлы архива с их ID, удалить или заменить отдельное сохранённое фото безопасно нельзя.</p>
          <button type="button" className="create-lot-page__save" disabled={busy || uploadUncertain} onClick={() => void removeServerPhotos()}>Удалить все сохранённые фото</button>
        </div>}
        <div className="create-lot-page__photo-slots">
          {Array.from({ length: 4 }, (_, i) => <div className="create-lot-page__photo-slot" key={photos[i]?.id ?? i}>
            {photos[i] && <><img src={photos[i].url} alt={`Фото лота ${i + 1}`} />{pendingPhotos.some(photo => photo.id === photos[i].id) && <button type="button" disabled={busy} aria-label="Удалить фото" onClick={() => removePhoto(photos[i].id)}>×</button>}</>}
          </div>)}
        </div>
      </section>
      <section className="create-lot-page__card"><h2>Стоимость и обмен</h2>
        <ApiAiEstimateField input={{ title, description, lotType: type, categoryName: categories.find(c => c.id === categoryId)?.name ?? '' }} price={price} onPriceChange={setPrice} disabled={busy} previousEstimate={title === lot?.title && description === lot?.description && type === lot?.type && categoryId === lot?.categoryId ? lot.aiEstimatedWorth : null} />
        <div className="create-lot-page__field-group"><label className="create-lot-page__label" htmlFor={formId+'-wanted'}>Желаемый обмен</label><input id={formId+'-wanted'} value={wanted} onChange={e => setWanted(e.target.value)} disabled={busy}/></div>
        <p className="create-lot-page__section-note">Характеристики и местоположение пока не поддерживаются сервером.</p>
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
