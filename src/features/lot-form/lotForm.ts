import type { CatalogLot } from '../../data/catalogLots'
import { allDemoLots } from '../../data/catalogLots'
import type { LocationValues } from './location'
import { validLocation } from './location'

export type LotType = 'product' | 'service'
export type CategoryId = 'services' | 'home' | 'electronics' | 'tools' | 'children' | 'sport'
export type Condition = 'new' | 'excellent' | 'good' | 'fair'
export type FormValues = { type: LotType; category: CategoryId | ''; title: string; description: string; condition: Condition | ''; price: string; desiredExchange: string; characteristics: Record<string,string>; location: LocationValues }
export type FormErrors = Partial<Record<'category' | 'title' | 'description' | 'condition' | 'desiredExchange' | 'region' | 'city' | 'price', string>>
export const categories: { id: CategoryId; label: string }[] = [
  { id: 'services', label: 'Услуги' }, { id: 'home', label: 'Дом и сад' }, { id: 'electronics', label: 'Электроника' }, { id: 'tools', label: 'Инструменты' }, { id: 'children', label: 'Детские вещи' }, { id: 'sport', label: 'Спорт и отдых' },
]
export const conditions: { id: Condition; label: string }[] = [ { id: 'new', label: 'Новое' }, { id: 'excellent', label: 'Отличное' }, { id: 'good', label: 'Хорошее' }, { id: 'fair', label: 'Удовлетворительное' } ]
export const categoryFields: Record<CategoryId, string[]> = { services: ['Формат услуги', 'Продолжительность'], home: ['Тип', 'Материал'], electronics: ['Тип', 'Бренд', 'Модель'], tools: ['Тип', 'Бренд'], children: ['Возраст', 'Размер'], sport: ['Тип', 'Бренд', 'Размер', 'Материал'] }
export function validateLot(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  if (!values.category) errors.category = 'Выберите категорию'
  if (values.title.trim().length < 3) errors.title = 'Введите название не короче 3 символов'
  if (values.description.trim().length < 10) errors.description = 'Добавьте описание не короче 10 символов'
  if (values.type === 'product' && !values.condition) errors.condition = 'Укажите состояние товара'
  if (values.desiredExchange.trim().length < 3) errors.desiredExchange = 'Укажите желаемый обмен'
  if (!values.location.region) errors.region = 'Выберите регион'
  if (!values.location.city || !validLocation(values.location)) errors.city = 'Выберите город'
  if (values.price && (!/^\d+$/.test(values.price) || !Number.isSafeInteger(Number(values.price)))) errors.price = 'Укажите корректную стоимость'
  return errors
}
export function toCatalogLot(values: FormValues, imageUrls: string[], identity: Pick<CatalogLot,'id'|'ownerId'|'ownerName'>, previous?: CatalogLot): CatalogLot {
  const categoryId = allDemoLots.find(lot => lot.category === values.category)?.categoryId ?? 0
  return { ...identity, title:values.title.trim(), description:values.description.trim(), type:values.type, category:values.category, categoryId, city:values.location.city, location:values.location, condition:values.condition === 'excellent' ? 'like-new' : values.condition === 'new' || values.type === 'service' ? 'new' : 'used', formCondition:values.type === 'product' ? values.condition : '', characteristics:values.type === 'product' ? Object.fromEntries(Object.entries(values.characteristics).filter(([key,value])=>key.trim() && value.trim())) : {}, estimatedPrice:values.price ? Number(values.price) : null, desiredExchange:values.desiredExchange.trim(), imageUrls, hasPhoto:imageUrls.length>0, publishedAt:previous?.publishedAt ?? 'сегодня', acceptsExtraPayment:previous?.acceptsExtraPayment ?? false, formEdited:true }
}
export const DRAFT_STORAGE_KEY = 'menyaemsya-create-lot-draft-v1'
export function readDraft(): (Partial<FormValues> & { imageUrls?: string[] }) | null | undefined {
  try { const raw=localStorage.getItem(DRAFT_STORAGE_KEY); if(raw===null)return undefined; const data:unknown=JSON.parse(raw); return data===null?null:data && typeof data==='object' ? data as Partial<FormValues> & {imageUrls?:string[]} : undefined } catch {return undefined}
}
// JPEG compression limits localStorage use. File objects and blob URLs never enter Redux.
export async function persistablePhoto(photo: { file?: File; url: string }): Promise<string> {
  if (!photo.file) return photo.url
  const bitmap=await createImageBitmap(photo.file)
  try {
    const canvas=document.createElement('canvas')
    const context=canvas.getContext('2d')
    if(!context)throw new Error('Не удалось обработать фото')
    for (const max of [1200,900,640,400]) {
      const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height)); canvas.width=Math.max(1,Math.round(bitmap.width*scale)); canvas.height=Math.max(1,Math.round(bitmap.height*scale)); context.fillStyle='#fff'; context.fillRect(0,0,canvas.width,canvas.height); context.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const url=canvas.toDataURL('image/jpeg',0.72); if(url.length<=230000)return url
    }
    throw new Error('Не удалось уменьшить фото')
  } finally {bitmap.close()}
}
