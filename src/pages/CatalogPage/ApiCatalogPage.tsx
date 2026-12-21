import { getCategories } from '../../api/categories'
import { getLots } from '../../api/lots'
import { useResource } from '../../api/useResource'
import { CatalogPage } from './CatalogPage'

async function loadCatalog(signal: AbortSignal) {
  const [categories, lots] = await Promise.all([getCategories(signal), getLots(signal)])
  return { categories, lots }
}
export function ApiCatalogPage() {
  const result = useResource(loadCatalog)
  if (result.status !== 'ready') return <main className="catalog-page"><div className="catalog-page__container catalog-page__empty">
    <p role="status">{result.status === 'loading' ? 'Загрузка каталога…' : 'Не удалось загрузить каталог.'}</p>
    {result.status === 'error' && <button onClick={() => window.location.reload()}>Повторить</button>}
  </div></main>
  return <CatalogPage apiData={result.data} />
}
