import { apiRequest } from './client.ts'

export type ApiCategory = { id: string; name: string | null }

export async function getCategories(signal?: AbortSignal): Promise<ApiCategory[]> {
  const value = await apiRequest('/api/categories', { signal })
  if (!value || typeof value !== 'object' || !('categories' in value)) {
    throw new Error('Неожиданный формат списка категорий')
  }
  if (value.categories === null) return []
  if (!Array.isArray(value.categories)) throw new Error('Неожиданный формат списка категорий')

  return value.categories.map((category: unknown) => {
    if (
      !category || typeof category !== 'object' ||
      !('id' in category) || typeof category.id !== 'string' ||
      !('name' in category) || (typeof category.name !== 'string' && category.name !== null)
    ) {
      throw new Error('Неожиданный формат категории')
    }
    return { id: category.id, name: category.name }
  })
}
