import { allDemoLots } from '../../data/catalogLots'
import type { CatalogLot } from '../../data/catalogLots'
const KEY = 'menyaemsya-lots-v1'
export function loadLots(): CatalogLot[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!raw || typeof raw !== 'object') return allDemoLots
    const data = raw as { changes?: unknown; removedIds?: unknown }
    if (!Array.isArray(data.changes) || !Array.isArray(data.removedIds)) return allDemoLots
    const changes = data.changes.filter((value): value is CatalogLot => Boolean(value && typeof value === 'object' && Number.isSafeInteger(value.id) && typeof value.title === 'string' && typeof value.ownerId === 'number' && typeof value.description === 'string' && Array.isArray(value.imageUrls) && value.imageUrls.every((url: unknown) => typeof url === 'string') && typeof value.city === 'string' && typeof value.desiredExchange === 'string' && typeof value.category === 'string'))
    const changed = new Map(changes.map(lot => [lot.id, lot]))
    const removed = new Set(data.removedIds)
    const defaults = new Set(allDemoLots.map(lot => lot.id))
    return [...changes.filter(lot => !defaults.has(lot.id)), ...allDemoLots.filter(lot => !removed.has(lot.id)).map(lot => changed.get(lot.id) ?? lot)]
  } catch { return allDemoLots }
}
// Write before dispatching so quota errors never look like successful saves.
export function persistLots(items: CatalogLot[]) {
  const defaults = new Map(allDemoLots.map(lot => [lot.id, lot]))
  const ids = new Set(items.map(lot => lot.id))
  const changes = items.filter(lot => JSON.stringify(lot) !== JSON.stringify(defaults.get(lot.id)))
  localStorage.setItem(KEY, JSON.stringify({ changes, removedIds: allDemoLots.filter(lot => !ids.has(lot.id)).map(lot => lot.id) }))
}
