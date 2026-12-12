import { AiEstimateField } from '../../features/ai-estimation/AiEstimateField'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { store } from '../../app/store'
import { DEMO_USER_ID } from '../../features/profile/profileSlice'
import { updateLot, removeLot } from '../../features/lots/lotsSlice'
import { persistLots } from '../../features/lots/lotStorage'
import { LocationFields } from '../../features/lot-form/LocationFields'
import { locationForCity } from '../../features/lot-form/location'
import { categories, conditions, categoryFields, validateLot, toCatalogLot, persistablePhoto } from '../../features/lot-form/lotForm'
import type { CategoryId as Category, FormValues, FormErrors } from '../../features/lot-form/lotForm'
import type { CatalogLot } from '../../data/catalogLots'
import bikePhoto from '../../assets/figma/lot-bike-raw.png'
import bikeAnglePhoto from '../../assets/lot-details/bike-angle.png'
import bikeHandlebarPhoto from '../../assets/lot-details/bike-handlebar.png'
import bikeBoxPhoto from '../../assets/lot-details/bike-box.png'
import { PreviewPage } from '../DemoPages'
import '../CreateLotPage/CreateLotPage.css'
import './EditLotPage.css'

type ExtraCharacteristic = { id: string; name: string; value: string }
type EditValues = FormValues & { extraCharacteristics: ExtraCharacteristic[] }
type Photo = { id: string; url: string; file?: File }
const MAX_PHOTOS = 4
const MAX_PHOTO_SIZE = 10 * 1024 * 1024

const bikeDescription = 'Продаю горный велосипед с алюминиевой рамой размера M, колёса 27,5″. Ездил два сезона, в основном по городу и лесным дорогам. Рама без трещин и серьёзных вмятин, есть пара мелких царапин от эксплуатации. Переключатели работают чётко, цепь и кассета недавно обслужены, покрышки в хорошем состоянии.\nХочу обменять на электросамокат, рассмотрю модели с запасом хода от 25 км. Передача возможна в Москве: самовывоз или встреча в удобном для обоих месте. Перед обменом готов показать велосипед и дать проехаться.'

function getOriginalPhotos(lot: CatalogLot): Photo[] {
  if (lot.id === 1 && !lot.formEdited) {
    return [bikePhoto, bikeAnglePhoto, bikeHandlebarPhoto, bikeBoxPhoto].map((url, index) => ({
      id: `original-${index}`, url,
    }))
  }
  return lot.imageUrls.map((url, index) => ({ id: `original-${index}`, url }))
}

function getDefaultValues(lot: CatalogLot): EditValues {
  const category: Category = categories.some((item) => item.id === lot.category) ? lot.category as Category : 'home'
  const originalBike = lot.id === 1 && !lot.formEdited
  const characteristics = lot.characteristics ?? (originalBike ? { 'Тип':'Горный, хардтейл', 'Бренд':'Merida', 'Размер':'М, 27,5”', 'Материал':'Алюминий' } : {})
  return {
    type: lot.type,
    category,
    title: lot.title,
    description: originalBike ? bikeDescription : lot.description,
    condition: lot.formCondition ?? (lot.condition === 'new' ? 'new' : lot.condition === 'like-new' ? 'excellent' : 'good'),
    price: lot.estimatedPrice?.toString() ?? '',
    desiredExchange: originalBike ? 'Электросамокат' : lot.desiredExchange,
    characteristics,
    location: lot.location ?? locationForCity(lot.city),
    extraCharacteristics: Object.entries(characteristics).filter(([name])=>!categoryFields[category].includes(name)).map(([name,value],i)=>({id:`existing-${i}`,name,value})),
  }
}

function EditLotForm({ lot }: { lot: CatalogLot }) {
  const inputId = useId()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const busyRef = useRef(false)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const previewUrls = useRef<Set<string>>(new Set())
  const [values, setValues] = useState<EditValues>(() => getDefaultValues(lot))
  const [photos, setPhotos] = useState<Photo[]>(() => getOriginalPhotos(lot))
  const [errors, setErrors] = useState<FormErrors>({})
  const [notice, setNotice] = useState('')
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    const urls = previewUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  function update<K extends keyof EditValues>(field: K, value: EditValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined, ...(field === 'location' ? { region: undefined, city: undefined } : {}) }))
    setNotice('')
  }

  function updateCategory(category: Category) {
    setValues((current) => ({ ...current, category, characteristics: {}, extraCharacteristics: [] }))
    setErrors((current) => ({ ...current, category: undefined }))
    setNotice('')
  }

  function addPhotos(files: FileList | null) {
    if (!files) return
    const additions: Photo[] = []
    let invalid = false
    let tooLarge = false
    let tooMany = false
    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) { invalid = true; continue }
      if (file.size > MAX_PHOTO_SIZE) { tooLarge = true; continue }
      if (photos.length + additions.length >= MAX_PHOTOS) { tooMany = true; continue }
      const url = URL.createObjectURL(file)
      previewUrls.current.add(url)
      additions.push({ id: `upload-${Date.now()}-${additions.length}`, url, file })
    }
    if (additions.length) setPhotos((current) => [...current, ...additions])
    setPhotoError([
      invalid ? 'Загрузите JPG или PNG.' : '',
      tooLarge ? 'Размер одного фото не должен превышать 10 МБ.' : '',
      tooMany ? 'Можно разместить не более четырёх фото.' : '',
    ].filter(Boolean).join(' '))
    setNotice('')
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    addPhotos(event.target.files)
    event.target.value = ''
  }

  function removePhoto(id: string) {
    const photo = photos.find((item) => item.id === id)
    if (photo?.file) {
      URL.revokeObjectURL(photo.url)
      previewUrls.current.delete(photo.url)
    }
    setPhotos((current) => current.filter((item) => item.id !== id))
    setPhotoError('')
    setNotice('')
  }

  function addCharacteristic() {
    const newItem = { id: `extra-${Date.now()}`, name: '', value: '' }
    update('extraCharacteristics', [...values.extraCharacteristics, newItem])
  }

  function editCharacteristic(id: string, field: 'name' | 'value', value: string) {
    update('extraCharacteristics', values.extraCharacteristics.map((item) => item.id === id ? { ...item, [field]: value } : item))
  }

  function removeCharacteristic(id: string) {
    update('extraCharacteristics', values.extraCharacteristics.filter((item) => item.id !== id))
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busyRef.current) return
    const nextErrors = validateLot(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) { setNotice('Проверьте обязательные поля и стоимость.'); return }
    busyRef.current = true; setBusy(true)
    try {
      const imageUrls = await Promise.all(photos.map(persistablePhoto))
      const items = store.getState().lots.items
      if (!items.some(item=>item.id===lot.id)) throw new Error('Лот удалён')
      const characteristics = { ...Object.fromEntries(Object.entries(values.characteristics).filter(([name])=>categoryFields[values.category || 'home'].includes(name))), ...Object.fromEntries(values.extraCharacteristics.filter(item=>item.name.trim()).map(item=>[item.name.trim(),item.value])) }
      const updated = toCatalogLot({ ...values, characteristics }, imageUrls, { id:lot.id, ownerId:lot.ownerId, ownerName:lot.ownerName }, lot)
      persistLots(items.map(item=>item.id===lot.id?updated:item))
      dispatch(updateLot(updated)); navigate('/profile')
    } catch { setNotice('Не удалось сохранить изменения. Проверьте фотографии и свободное место в браузере.') }
    finally { busyRef.current=false; setBusy(false) }
  }

  function handleDelete() {
    if (busyRef.current || !window.confirm(`Удалить лот «${lot.title}»?`)) return
    try {
      persistLots(store.getState().lots.items.filter(item=>item.id!==lot.id))
      dispatch(removeLot(lot.id)); navigate('/profile')
    } catch { setNotice('Не удалось удалить лот из локального хранилища.') }
  }

  return (
    <main className="create-lot-page edit-lot-page">
      <div className="create-lot-page__container">
        <nav className="create-lot-page__breadcrumbs" aria-label="Хлебные крошки">
          <Link to="/profile"><span className="lot-form__desktop-crumb">Личный кабинет</span><span className="lot-form__mobile-crumb">← Назад</span></Link> <span aria-hidden="true">/</span> <span aria-current="page">Редактировать лот</span>
        </nav>
        <h1 className="create-lot-page__title">Редактировать лот</h1>

        <form onSubmit={handleSave} noValidate aria-busy={busy}>
          <section className="create-lot-page__card create-lot-page__main-card" aria-labelledby="edit-main-title">
            <h2 id="edit-main-title">Основное</h2>
            <div className="create-lot-page__field-group">
              <span className="create-lot-page__label">Тип предложения</span>
              <div className="create-lot-page__type-control" role="group" aria-label="Тип предложения">
                <button type="button" className={values.type === 'product' ? 'is-selected' : ''} aria-pressed={values.type === 'product'} onClick={() => update('type', 'product')}>Товар</button>
                <button type="button" className={values.type === 'service' ? 'is-selected' : ''} aria-pressed={values.type === 'service'} onClick={() => update('type', 'service')}>Услуга</button>
              </div>
            </div>
            <div className="create-lot-page__field-group">
              <span className="create-lot-page__label">Категория</span>
              <div className="create-lot-page__chips" role="group" aria-label="Категория">
                {categories.map((category) => (
                  <button type="button" key={category.id} className={values.category === category.id ? 'is-selected' : ''} aria-pressed={values.category === category.id} onClick={() => updateCategory(category.id)}>{category.label}</button>
                ))}
              </div>
              {errors.category && <p className="create-lot-page__error" role="alert">{errors.category}</p>}
            </div>
            <div className="create-lot-page__field-group">
              <label className="create-lot-page__label" htmlFor={`${inputId}-title`}>Название лота</label>
              <input id={`${inputId}-title`} value={values.title} maxLength={120} onChange={(event) => update('title', event.target.value)} aria-invalid={Boolean(errors.title)} />
              {errors.title && <p className="create-lot-page__error" role="alert">{errors.title}</p>}
            </div>
            <div className="create-lot-page__field-group">
              <div className="create-lot-page__label-row">
                <label className="create-lot-page__label" htmlFor={`${inputId}-description`}>Описание</label>
                <span>{values.description.length} / 1000</span>
              </div>
              <textarea id={`${inputId}-description`} rows={5} maxLength={1000} value={values.description} onChange={(event) => update('description', event.target.value)} aria-invalid={Boolean(errors.description)} />
              {errors.description && <p className="create-lot-page__error" role="alert">{errors.description}</p>}
            </div>
            {values.type === 'product' && (
              <div className="create-lot-page__field-group">
                <span className="create-lot-page__label">Состояние</span>
                <div className="create-lot-page__chips" role="group" aria-label="Состояние товара">
                  {conditions.map((condition) => (
                    <button type="button" key={condition.id} className={values.condition === condition.id ? 'is-selected' : ''} aria-pressed={values.condition === condition.id} onClick={() => update('condition', condition.id)}>{condition.label}</button>
                  ))}
                </div>
                {errors.condition && <p className="create-lot-page__error" role="alert">{errors.condition}</p>}
              </div>
            )}
          </section>

          <section className="create-lot-page__card create-lot-page__photos-card" aria-labelledby="edit-photos-title">
            <h2 id="edit-photos-title">Фотографии</h2>
            <p className="create-lot-page__section-note">До 4 фото, JPG или PNG до 10 МБ. Первое фото станет главным</p>
            <input type="file" ref={fileInput} accept="image/png,image/jpeg" multiple className="create-lot-page__hidden-input" aria-label="Добавить фотографии" onChange={handleFileChange} />
            <div className="create-lot-page__photo-slots edit-lot-page__photos">
              {photos.map((photo, index) => (
                <div className="create-lot-page__photo-slot" key={photo.id}>
                  <img src={photo.url} alt={`Фото лота ${index + 1}`} />
                  <button type="button" aria-label={`Удалить фотографию ${index + 1}`} title="Удалить фотографию" onClick={() => removePhoto(photo.id)}>×</button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <button type="button" className="edit-lot-page__add-photo" onClick={() => fileInput.current?.click()}>
                  <span aria-hidden="true">+</span>Добавить
                </button>
              )}
            </div>
            {photoError && <p className="create-lot-page__error" role="alert">{photoError}</p>}
          </section>

          {values.type === 'product' && <section className="create-lot-page__card create-lot-page__characteristics-card" aria-labelledby="edit-characteristics-title">
            <h2 id="edit-characteristics-title">Характеристики</h2>
            <p className="create-lot-page__section-note">Набор полей зависит от выбранной категории</p>
            <div className="edit-lot-page__characteristics-grid">
              {categoryFields[values.category || 'home'].map((field) => (
                <label key={field}>
                  <span className="create-lot-page__label">{field}</span>
                  <input value={values.characteristics[field] ?? ''} onChange={(event) => update('characteristics', { ...values.characteristics, [field]: event.target.value })} />
                </label>
              ))}
              {values.extraCharacteristics.map((extra) => (
                <div className="edit-lot-page__extra-characteristic" key={extra.id}>
                  <label><span className="create-lot-page__label">Название характеристики</span><input value={extra.name} onChange={(event) => editCharacteristic(extra.id, 'name', event.target.value)} placeholder="Например, Цвет" /></label>
                  <label><span className="create-lot-page__label">Значение</span><input value={extra.value} onChange={(event) => editCharacteristic(extra.id, 'value', event.target.value)} placeholder="Укажите значение" /></label>
                  <button type="button" onClick={() => removeCharacteristic(extra.id)} aria-label="Удалить дополнительную характеристику">×</button>
                </div>
              ))}
            </div>
            <button type="button" className="edit-lot-page__add-characteristic" onClick={addCharacteristic}>+ Добавить характеристику</button>
          </section>}

          <LocationFields value={values.location} onChange={value => update('location', value)} errors={errors} />

          <section className="create-lot-page__card create-lot-page__price-card" aria-labelledby="edit-price-title">
            <h2 id="edit-price-title">Стоимость и обмен</h2>
            <p className="create-lot-page__section-note">Стоимость — ориентир, предлагайте равноценный обмен или договоритесь о доплате.</p>
            <AiEstimateField
              input={{ title: values.title, category: values.category, type: values.type, condition: values.type === 'product' ? values.condition : '', description: values.description, characteristics: { ...values.characteristics, ...Object.fromEntries(values.extraCharacteristics.filter((item) => item.name.trim()).map((item) => [item.name, item.value])) } }}
              price={values.price}
              onPriceChange={(price) => update('price', price)}
            />
            {errors.price && <p className="create-lot-page__error" role="alert">{errors.price}</p>}
            <div className="create-lot-page__field-group create-lot-page__last-field">
              <label className="create-lot-page__label" htmlFor={`${inputId}-wanted`}>Желаемый обмен</label>
              <input id={`${inputId}-wanted`} value={values.desiredExchange} onChange={(event) => update('desiredExchange', event.target.value)} aria-invalid={Boolean(errors.desiredExchange)} />
              {errors.desiredExchange && <p className="create-lot-page__error" role="alert">{errors.desiredExchange}</p>}
            </div>
          </section>

          {notice && <p className="create-lot-page__notice" role="status">{notice}</p>}
          <div className="create-lot-page__actions edit-lot-page__actions">
            <button type="button" className="edit-lot-page__delete" disabled={busy} onClick={handleDelete}>Удалить лот</button>
            <button type="submit" className="create-lot-page__publish edit-lot-page__save" disabled={busy}>{busy ? 'Сохранение…' : 'Сохранить изменения'}</button>
          </div>
        </form>
      </div>
    </main>
  )
}

function EditLotPage() {
  const { id } = useParams()
  const lot = useAppSelector((state) => state.lots.items.find((item) => String(item.id) === id))
  if (!lot) return <PreviewPage title="Лот не найден" description="Проверьте адрес или вернитесь в каталог." />
  if (lot.ownerId !== DEMO_USER_ID) return <PreviewPage title="Нет доступа" description="Редактировать можно только свои лоты." />
  return <EditLotForm key={lot.id} lot={lot} />
}

export { EditLotPage }
