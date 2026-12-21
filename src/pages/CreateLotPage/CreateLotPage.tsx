import { AiEstimateField } from '../../features/ai-estimation/AiEstimateField'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { store } from '../../app/store'
import { DEMO_USER_ID } from '../../features/profile/profileSlice'
import { addLot } from '../../features/lots/lotsSlice'
import { persistLots } from '../../features/lots/lotStorage'
import { LocationFields } from '../../features/lot-form/LocationFields'
import { emptyLocation, locationForCity } from '../../features/lot-form/location'
import { categories, conditions, categoryFields as characteristicsByCategory, validateLot, toCatalogLot, readDraft, persistablePhoto, DRAFT_STORAGE_KEY } from '../../features/lot-form/lotForm'
import type { CategoryId, FormValues as Draft, FormErrors as Errors } from '../../features/lot-form/lotForm'
import airFryerPhoto from '../../assets/profile/air-fryer.webp'
import './CreateLotPage.css'

type Photo = { id: string; file?: File; url: string }
const MAX_PHOTOS = 4
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const initialDraft: Draft = { type: 'product', category: '', title: '', description: '', condition: '', price: '', desiredExchange: '', characteristics: {}, location: emptyLocation }
const exampleDraft: Draft = { ...initialDraft, category:'home', title:'Аэрогриль', description:'Аэрогриль в хорошем состоянии.', condition:'good', price:'10000', desiredExchange:'духовой шкаф', location:locationForCity('Москва') }
function loadDraft(resume: boolean): Draft {
  if (!resume) return initialDraft
  const data = readDraft()
  if (data === undefined) return exampleDraft
  if (data === null) return initialDraft
  return { ...initialDraft, type: data.type === 'service' ? 'service' : 'product', category: categories.some(item=>item.id===data.category) ? data.category! : '', title: typeof data.title==='string' ? data.title : '', description: typeof data.description==='string' ? data.description.slice(0,1000):'', condition:conditions.some(item=>item.id===data.condition)?data.condition!:'', price:typeof data.price==='string'?data.price:'', desiredExchange:typeof data.desiredExchange==='string'?data.desiredExchange:'', characteristics:data.characteristics && typeof data.characteristics==='object'?data.characteristics:{}, location:data.location && typeof data.location.region==='string' && typeof data.location.city==='string' && typeof data.location.district==='string'?data.location:emptyLocation }
}
function loadDraftPhotos(resume: boolean): Photo[] {
  if (!resume) return []
  const data = readDraft()
  const urls = data === undefined ? [airFryerPhoto] : data?.imageUrls ?? []
  return Array.isArray(urls) ? urls.filter(url=>typeof url==='string').slice(0,MAX_PHOTOS).map((url,i)=>({id:`draft-${i}`,url})) : []
}

function CreateLotPage() {
  const [searchParams] = useSearchParams()
  const isDemoDraft = searchParams.has('draft')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const profileName = useAppSelector(state => state.profile.name)
  const busyRef = useRef(false)
  const savedHere = useRef(false)
  const [busy, setBusy] = useState(false)
  const formId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const allocatedUrls = useRef<Set<string>>(new Set())
  const [draft, setDraft] = useState<Draft>(() => loadDraft(isDemoDraft))
  const [photos, setPhotos] = useState<Photo[]>(() => loadDraftPhotos(isDemoDraft))
  const [errors, setErrors] = useState<Errors>({})
  const [photoError, setPhotoError] = useState('')
  const [notice, setNotice] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const urls = allocatedUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  function update<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined, ...(field === 'location' ? { region: undefined, city: undefined } : {}) }))
    setNotice('')
  }

  function selectCategory(category: CategoryId) {
    setDraft((current) => ({ ...current, category, characteristics: {} }))
    setErrors((current) => ({ ...current, category: undefined }))
    setNotice('')
  }

  function addPhotos(files: FileList | File[]) {
    const existing = photos.flatMap((photo) => photo.file ? [`${photo.file.name}-${photo.file.size}-${photo.file.lastModified}`] : [])
    const next: Photo[] = []
    let invalid = 0
    let tooLarge = 0
    let tooMany = 0

    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) { invalid++; continue }
      if (file.size > MAX_PHOTO_BYTES) { tooLarge++; continue }
      const key = `${file.name}-${file.size}-${file.lastModified}`
      if (existing.includes(key) || next.some((photo) => photo.file && `${photo.file.name}-${photo.file.size}-${photo.file.lastModified}` === key)) continue
      if (photos.length + next.length >= MAX_PHOTOS) { tooMany++; continue }
      const url = URL.createObjectURL(file)
      allocatedUrls.current.add(url)
      next.push({ id: `${Date.now()}-${next.length}`, file, url })
    }

    if (next.length) setPhotos((current) => [...current, ...next])
    setPhotoError([
      invalid ? 'Разрешены только JPG и PNG.' : '',
      tooLarge ? 'Размер каждого файла должен быть до 10 МБ.' : '',
      tooMany ? 'Можно добавить не более четырёх фото.' : '',
    ].filter(Boolean).join(' '))
    setNotice('')
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addPhotos(event.target.files)
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    if (event.dataTransfer.files.length) addPhotos(event.dataTransfer.files)
  }

  function removePhoto(id: string) {
    const photo = photos.find((item) => item.id === id)
    if (photo?.file) {
      URL.revokeObjectURL(photo.url)
      allocatedUrls.current.delete(photo.url)
    }
    setPhotos((current) => current.filter((item) => item.id !== id))
    setPhotoError('')
  }

  async function saveDraft() {
    if (busyRef.current) return
    busyRef.current = true; setBusy(true)
    try {
      const imageUrls = await Promise.all(photos.map(persistablePhoto))
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ ...draft, imageUrls }))
      savedHere.current = true
      setNotice('Черновик сохранён в этом браузере, включая фотографии.')
    } catch { setNotice('Не удалось сохранить черновик. Проверьте объём свободного хранилища и фотографии.') }
    finally { busyRef.current = false; setBusy(false) }
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busyRef.current) return
    const nextErrors = validateLot(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) { setNotice('Проверьте обязательные поля формы и стоимость.'); return }
    busyRef.current = true; setBusy(true)
    try {
      const imageUrls = await Promise.all(photos.map(persistablePhoto))
      const items = store.getState().lots.items
      const id = Math.max(Date.now(), ...items.map(lot=>lot.id)) + 1
      const lot = toCatalogLot(draft, imageUrls, { id, ownerId: DEMO_USER_ID, ownerName: profileName })
      persistLots([lot, ...items])
      dispatch(addLot(lot))
      if (isDemoDraft || savedHere.current) { try { localStorage.setItem(DRAFT_STORAGE_KEY, 'null') } catch { /* published lot is already saved */ } }
      navigate('/profile')
    } catch { setNotice('Не удалось опубликовать лот локально. Проверьте фотографии и свободное место в браузере.') }
    finally { busyRef.current = false; setBusy(false) }
  }

  const categoryFields = draft.category ? characteristicsByCategory[draft.category] : []

  return (
    <main className="create-lot-page">
      <div className="create-lot-page__container">
        <nav className="create-lot-page__breadcrumbs" aria-label="Хлебные крошки">
          <Link to="/profile"><span className="lot-form__desktop-crumb">Личный кабинет</span><span className="lot-form__mobile-crumb">← Назад</span></Link> <span aria-hidden="true">/</span> <span aria-current="page">Создать лот</span>
        </nav>

        <h1 className="create-lot-page__title">Создать лот</h1>

        <form onSubmit={handlePublish} noValidate aria-busy={busy}>
          <section className="create-lot-page__card create-lot-page__main-card" aria-labelledby="create-main-heading">
            <h2 id="create-main-heading">Основное</h2>

            <div className="create-lot-page__field-group">
              <span className="create-lot-page__label">Тип предложения</span>
              <div className="create-lot-page__type-control" role="group" aria-label="Тип предложения">
                <button type="button" aria-pressed={draft.type === 'product'} className={draft.type === 'product' ? 'is-selected' : ''} onClick={() => update('type', 'product')}>Товар</button>
                <button type="button" aria-pressed={draft.type === 'service'} className={draft.type === 'service' ? 'is-selected' : ''} onClick={() => update('type', 'service')}>Услуга</button>
              </div>
            </div>

            <div className="create-lot-page__field-group">
              <span className="create-lot-page__label">Категория</span>
              <div className="create-lot-page__chips" role="group" aria-label="Категория">
                {categories.map((category) => (
                  <button key={category.id} type="button" className={draft.category === category.id ? 'is-selected' : ''} aria-pressed={draft.category === category.id} onClick={() => selectCategory(category.id)}>{category.label}</button>
                ))}
              </div>
              {errors.category && <p className="create-lot-page__error" role="alert">{errors.category}</p>}
            </div>

            <div className="create-lot-page__field-group">
              <label className="create-lot-page__label" htmlFor={`${formId}-title`}>Название лота</label>
              <input id={`${formId}-title`} value={draft.title} maxLength={120} placeholder="Например, Платье женское" onChange={(event) => update('title', event.target.value)} aria-invalid={Boolean(errors.title)} />
              {errors.title && <p className="create-lot-page__error" role="alert">{errors.title}</p>}
            </div>

            <div className="create-lot-page__field-group">
              <div className="create-lot-page__label-row">
                <label className="create-lot-page__label" htmlFor={`${formId}-description`}>Описание</label>
                <span>{draft.description.length} / 1000</span>
              </div>
              <textarea id={`${formId}-description`} rows={5} value={draft.description} maxLength={1000} placeholder="Расскажите о состоянии, сроке использования, комплектации и условиях обмена" onChange={(event) => update('description', event.target.value)} aria-invalid={Boolean(errors.description)} />
              {errors.description && <p className="create-lot-page__error" role="alert">{errors.description}</p>}
            </div>

            {draft.type === 'product' && (
              <div className="create-lot-page__field-group">
                <span className="create-lot-page__label">Состояние</span>
                <div className="create-lot-page__chips" role="group" aria-label="Состояние товара">
                  {conditions.map((condition) => (
                    <button key={condition.id} type="button" className={draft.condition === condition.id ? 'is-selected' : ''} aria-pressed={draft.condition === condition.id} onClick={() => update('condition', condition.id)}>{condition.label}</button>
                  ))}
                </div>
                {errors.condition && <p className="create-lot-page__error" role="alert">{errors.condition}</p>}
              </div>
            )}
          </section>

          <section className="create-lot-page__card create-lot-page__photos-card" aria-labelledby="create-photos-heading">
            <h2 id="create-photos-heading">Фотографии</h2>
            <p className="create-lot-page__section-note">До 4 фото, JPG или PNG до 10 МБ. Первое фото станет главным</p>
            <input ref={inputRef} type="file" accept="image/jpeg,image/png" multiple className="create-lot-page__hidden-input" onChange={handleFileChange} aria-label="Выбрать фотографии" />
            <div
              className={`create-lot-page__dropzone${isDragging ? ' is-dragging' : ''}`}
              onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }}
              onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragging(false) }}
              onDrop={handleDrop}
            >
              <p>Перетащите фотографии сюда</p>
              <button type="button" onClick={() => inputRef.current?.click()} disabled={photos.length >= MAX_PHOTOS}>Выбрать файлы</button>
            </div>
            {photoError && <p className="create-lot-page__error" role="alert">{photoError}</p>}
            <div className="create-lot-page__photo-slots" aria-label="Загруженные фотографии">
              {Array.from({ length: MAX_PHOTOS }, (_, index) => {
                const photo = photos[index]
                return (
                  <div className="create-lot-page__photo-slot" key={photo?.id ?? `empty-${index}`}>
                    {photo && (
                      <>
                        <img src={photo.url} alt={`Фото объявления ${index + 1}`} />
                        {index === 0 && <span className="create-lot-page__main-photo-badge">Главное</span>}
                        <button type="button" aria-label={`Удалить фотографию ${index + 1}`} title="Удалить фотографию" onClick={() => removePhoto(photo.id)}>×</button>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {draft.type === 'product' && <section className="create-lot-page__card create-lot-page__characteristics-card" aria-labelledby="create-characteristics-heading">
            <h2 id="create-characteristics-heading">Характеристики</h2>
            <p className="create-lot-page__section-note">Набор полей зависит от выбранной категории</p>
            {categoryFields.length ? (
              <div className="create-lot-page__characteristics-fields">
                {categoryFields.map((field) => (
                  <label key={field}>
                    <span>{field}</span>
                    <input value={draft.characteristics[field] ?? ''} placeholder={`Укажите: ${field.toLowerCase()}`} onChange={(event) => update('characteristics', { ...draft.characteristics, [field]: event.target.value })} />
                  </label>
                ))}
              </div>
            ) : (
              <div className="create-lot-page__hint">Выберите категорию — здесь появятся дополнительные характеристики, которые для нее предусмотрены.</div>
            )}
          </section>}

          <LocationFields value={draft.location} onChange={value => update('location', value)} errors={errors} />

          <section className="create-lot-page__card create-lot-page__price-card" aria-labelledby="create-price-heading">
            <h2 id="create-price-heading">Стоимость и обмен</h2>
            <p className="create-lot-page__section-note">Стоимость — ориентир, предлагайте равноценный обмен или договоритесь о доплате.</p>
            <AiEstimateField
              input={{ title: draft.title, category: draft.category, type: draft.type, condition: draft.type === 'product' ? draft.condition : '', description: draft.description, characteristics: draft.characteristics }}
              price={draft.price}
              onPriceChange={(price) => update('price', price)}
            />
            {errors.price && <p className="create-lot-page__error" role="alert">{errors.price}</p>}
            <div className="create-lot-page__field-group create-lot-page__last-field">
              <label className="create-lot-page__label" htmlFor={`${formId}-wanted`}>Желаемый обмен</label>
              <input id={`${formId}-wanted`} value={draft.desiredExchange} placeholder="Что хотите получить взамен" onChange={(event) => update('desiredExchange', event.target.value)} aria-invalid={Boolean(errors.desiredExchange)} />
              {errors.desiredExchange && <p className="create-lot-page__error" role="alert">{errors.desiredExchange}</p>}
            </div>
          </section>

          {notice && <p className="create-lot-page__notice" role="status">{notice}</p>}
          <div className="create-lot-page__actions">
            <Link to="/profile" className="create-lot-page__cancel">Отмена</Link>
            <div className="create-lot-page__action-buttons">
              <button type="button" className="create-lot-page__save" disabled={busy} onClick={saveDraft}>Сохранить</button>
              <button type="submit" className="create-lot-page__publish" disabled={busy}>{busy ? 'Сохранение…' : 'Опубликовать'}</button>
            </div>
          </div>
        </form>
      </div>
    </main>
  )
}

export { CreateLotPage }
