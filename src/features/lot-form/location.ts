export type LocationValues = { region: string; city: string; district: string }
export const emptyLocation: LocationValues = { region: '', city: '', district: '' }
// Local demo directory; replace with the server directory during API integration.
export const regions: Record<string, Record<string, string[]>> = {
  'Москва': { 'Москва': ['Центральный', 'Северный', 'Южный', 'Западный', 'Восточный'], 'Зеленоград': [] },
  'Московская область': { 'Химки': [], 'Подольск': [], 'Балашиха': [], 'Мытищи': [] },
  'Санкт-Петербург': { 'Санкт-Петербург': ['Центральный', 'Приморский', 'Московский', 'Выборгский'] },
  'Свердловская область': { 'Екатеринбург': ['Верх-Исетский', 'Железнодорожный', 'Кировский', 'Ленинский', 'Октябрьский', 'Орджоникидзевский', 'Чкаловский', 'Академический'], 'Нижний Тагил': [], 'Первоуральск': [] },
  'Республика Татарстан': { 'Казань': ['Вахитовский', 'Советский', 'Приволжский'], 'Набережные Челны': [] },
  'Новосибирская область': { 'Новосибирск': [] },
  'Краснодарский край': { 'Краснодар': [], 'Сочи': [] },
}
export function locationForCity(city: string): LocationValues {
  const region = Object.keys(regions).find(key => Object.hasOwn(regions[key], city))
  return region ? { region, city, district: '' } : { ...emptyLocation }
}
export function validLocation(value: LocationValues) {
  const cities = regions[value.region]
  return Boolean(cities && Object.hasOwn(cities, value.city) && (!value.district || cities[value.city].includes(value.district)))
}
