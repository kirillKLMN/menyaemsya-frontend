import type { Lot } from '../types/lot'
import { mockLots } from './mockLots'
import headphonesPhoto from '../assets/catalog/lot-headphones.png'
import coffeeMachinePhoto from '../assets/catalog/lot-coffee-machine.png'
import cameraPhoto from '../assets/catalog/lot-camera.png'
import consolePhoto from '../assets/profile/console.webp'
import airFryerPhoto from '../assets/profile/air-fryer.webp'
import scooterPhoto from '../assets/profile/scooter-xiaomi.webp'

export type CatalogLot = Lot & {
  category: string
  city: string
  publishedAt: 'сегодня' | 'вчера'
  condition: 'new' | 'like-new' | 'used'
  acceptsExtraPayment: boolean
  hasPhoto: boolean
  embeddedImageDecorations?: boolean
  offerOnly?: boolean
  ownerName?: string
  location?: { region: string; city: string; district: string }
  characteristics?: Record<string, string>
  formCondition?: 'new' | 'excellent' | 'good' | 'fair' | ''
  formEdited?: boolean
}

const featuredLots: CatalogLot[] = [
  {
    ...mockLots[0],
    category: 'sport',
    city: 'Москва',
    publishedAt: 'сегодня',
    condition: 'used',
    acceptsExtraPayment: false,
    hasPhoto: true,
  },
  {
    ...mockLots[1],
    category: 'services',
    city: 'Онлайн',
    publishedAt: 'сегодня',
    condition: 'new',
    acceptsExtraPayment: false,
    hasPhoto: true,
  },
  {
    ...mockLots[2],
    category: 'tools',
    city: 'Казань',
    publishedAt: 'сегодня',
    condition: 'like-new',
    acceptsExtraPayment: true,
    hasPhoto: true,
  },
  {
    id: 4,
    ownerId: 4,
    title: 'Беспроводные наушники',
    description: 'Беспроводные наушники в хорошем состоянии.',
    type: 'product',
    categoryId: 4,
    category: 'electronics',
    city: 'Москва',
    publishedAt: 'вчера',
    condition: 'used',
    acceptsExtraPayment: true,
    hasPhoto: true,
    imageUrls: [headphonesPhoto],
    embeddedImageDecorations: true,
    estimatedPrice: 8000,
    desiredExchange: 'портативную колонку',
  },
  {
    id: 5,
    ownerId: 5,
    title: 'Кофемашина с капучинатором',
    description: 'Кофемашина с функцией приготовления капучино.',
    type: 'product',
    categoryId: 5,
    category: 'home',
    city: 'Санкт-Петербург',
    publishedAt: 'вчера',
    condition: 'like-new',
    acceptsExtraPayment: true,
    hasPhoto: true,
    imageUrls: [coffeeMachinePhoto],
    embeddedImageDecorations: true,
    estimatedPrice: 18000,
    desiredExchange: 'робот-пылесос',
  },
  {
    id: 6,
    ownerId: 6,
    title: 'Зеркальный фотоаппарат с объективом',
    description: 'Зеркальная камера с объективом.',
    type: 'product',
    categoryId: 6,
    category: 'electronics',
    city: 'Екатеринбург',
    publishedAt: 'вчера',
    condition: 'used',
    acceptsExtraPayment: false,
    hasPhoto: true,
    imageUrls: [cameraPhoto],
    embeddedImageDecorations: true,
    estimatedPrice: 24000,
    desiredExchange: 'планшет',
  },
]

// Демо-набор содержит четыре страницы, как в макете. После подключения API
// сервер будет отдавать реальные лоты и их общее количество.
export const catalogLots: CatalogLot[] = Array.from({ length: 22 }, (_, index) => {
  const lot = featuredLots[index % featuredLots.length]

  return index < featuredLots.length
    ? lot
    : { ...lot, id: index + 1, ownerId: index + 1, publishedAt: 'вчера' }
})

// The two additional listings come from the final profile mockup.
catalogLots.push(
  { id: 23, ownerId: 1, title: 'Игровая приставка', description: 'Игровая приставка в хорошем состоянии.', type: 'product', categoryId: 4, category: 'electronics', city: 'Москва', publishedAt: 'сегодня', condition: 'used', acceptsExtraPayment: false, hasPhoto: true, imageUrls: [consolePhoto], estimatedPrice: 60000, desiredExchange: 'ноутбук' },
  { id: 24, ownerId: 1, title: 'Аэрогриль', description: 'Аэрогриль в хорошем состоянии.', type: 'product', categoryId: 5, category: 'home', city: 'Москва', publishedAt: 'сегодня', condition: 'used', acceptsExtraPayment: false, hasPhoto: true, imageUrls: [airFryerPhoto], estimatedPrice: 10000, desiredExchange: 'духовой шкаф' },
)

// Demo lots referenced by exchange offers. Unspecified prices and photos are not invented.
const exchangeLots: CatalogLot[] = [
  { id: 25, ownerId: 25, offerOnly: true, ownerName: 'Дмитрий К.', title: 'Электросамокат Xiaomi', description: 'Демонстрационный лот из предложения обмена.', type: 'product', categoryId: 1, category: 'sport', city: 'Москва', publishedAt: 'сегодня', condition: 'used', acceptsExtraPayment: false, hasPhoto: true, imageUrls: [scooterPhoto], estimatedPrice: 14000, desiredExchange: 'велосипед' },
  { id: 26, ownerId: 26, offerOnly: true, ownerName: 'Ирина М.', title: 'Планшет Samsung, 128 Гб', description: 'Демонстрационный лот из предложения обмена.', type: 'product', categoryId: 4, category: 'electronics', city: 'Москва', publishedAt: 'вчера', condition: 'used', acceptsExtraPayment: true, hasPhoto: false, imageUrls: [], estimatedPrice: null, desiredExchange: 'велосипед' },
  { id: 27, ownerId: 27, offerOnly: true, ownerName: 'Мария Л.', title: 'Ноутбук Huawei', description: 'Демонстрационный лот из предложения обмена.', type: 'product', categoryId: 4, category: 'electronics', city: 'Москва', publishedAt: 'вчера', condition: 'used', acceptsExtraPayment: false, hasPhoto: false, imageUrls: [], estimatedPrice: null, desiredExchange: 'игровую приставку' },
  { id: 28, ownerId: 28, offerOnly: true, ownerName: 'Екатерина Н.', title: 'Электросамокат Ninebot', description: 'Демонстрационный лот из предложения обмена.', type: 'product', categoryId: 1, category: 'sport', city: 'Москва', publishedAt: 'вчера', condition: 'used', acceptsExtraPayment: true, hasPhoto: false, imageUrls: [], estimatedPrice: null, desiredExchange: 'велосипед' },
  { id: 29, ownerId: 29, offerOnly: true, ownerName: 'Николай П.', title: 'Ноутбук Honor', description: 'Демонстрационный лот из предложения обмена.', type: 'product', categoryId: 4, category: 'electronics', city: 'Москва', publishedAt: 'вчера', condition: 'used', acceptsExtraPayment: false, hasPhoto: false, imageUrls: [], estimatedPrice: null, desiredExchange: 'игровую приставку' },
]
// The second Ninebot is a separate listing in the mockup (different owner).
const matchLots: CatalogLot[] = [
  { id: 30, ownerId: 30, ownerName: 'Ольга В.', offerOnly: true, title: 'Электросамокат Ninebot', description: 'Демонстрационный лот из подборки.', type: 'product', categoryId: 1, category: 'sport', city: 'Москва', publishedAt: 'сегодня', condition: 'used', acceptsExtraPayment: true, hasPhoto: false, imageUrls: [], estimatedPrice: 20000, desiredExchange: 'велосипед или доплата' },
  { id: 31, ownerId: 31, ownerName: 'Елена О.', offerOnly: true, title: 'Электросамокат Kugoo', description: 'Демонстрационный лот из подборки.', type: 'product', categoryId: 1, category: 'sport', city: 'Санкт-Петербург', publishedAt: 'сегодня', condition: 'used', acceptsExtraPayment: false, hasPhoto: false, imageUrls: [], estimatedPrice: 16000, desiredExchange: 'горный велосипед' },
  { id: 32, ownerId: 32, ownerName: 'Евгений К.', offerOnly: true, title: 'Ноутбук Asus', description: 'Демонстрационный лот из подборки.', type: 'product', categoryId: 4, category: 'electronics', city: 'Химки', publishedAt: 'сегодня', condition: 'used', acceptsExtraPayment: false, hasPhoto: false, imageUrls: [], estimatedPrice: 70000, desiredExchange: 'игровая приставка' },
]
// Keep the catalog's original demo pagination; these lots are accessible by ID.
export const allDemoLots = [...catalogLots, ...exchangeLots, ...matchLots]
