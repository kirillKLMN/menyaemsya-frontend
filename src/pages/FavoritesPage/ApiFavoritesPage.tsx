import { useCallback } from 'react'
import { Link } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { fetchApiFavorites } from '../../features/favorites/favoritesSlice'
import { getCategories } from '../../api/categories'
import { getFavoriteLotsWithImages } from '../../api/lots'
import { useResource } from '../../api/useResource'
import { FavoritesPage } from './FavoritesPage'

function LoadedFavorites({ ids }: { ids: string }) {
  // A new server favorite can appear while this page is open.
  const load = useCallback(async (signal: AbortSignal) => {
    const [categories, lots] = await Promise.all([getCategories(signal), getFavoriteLotsWithImages(signal)])
    return { categories, lots: lots.filter(lot => ids.split(',').includes(lot.id)) }
  }, [ids])
  const result = useResource(load)
  if (result.status !== 'ready') return <main className="catalog-page">
    <div className="catalog-page__container catalog-page__empty">
      <p role="status">{result.status === 'loading' ? 'Загрузка избранного…' : 'Не удалось загрузить сохранённые лоты.'}</p>
      {result.status === 'error' && <button onClick={() => window.location.reload()}>Повторить</button>}
    </div>
  </main>
  return <FavoritesPage apiData={result.data} />
}

export function ApiFavoritesPage() {
  const dispatch = useAppDispatch()
  const userId = useAppSelector(state => state.auth.user?.id)
  const { apiIds, status } = useAppSelector(state => state.favorites)
  if (!userId) return <main className="catalog-page"><div className="catalog-page__container catalog-page__empty">
    <h1>Избранное</h1><p>Войдите в аккаунт, чтобы сохранять лоты.</p>
    <Link className="profile-button" to="/login" state={{ from: '/favorites' }}>Войти</Link>
  </div></main>
  if (status !== 'ready') return <main className="catalog-page"><div className="catalog-page__container catalog-page__empty">
    <p role="status">{status === 'error' ? 'Не удалось загрузить избранное.' : 'Загрузка избранного…'}</p>
    {status === 'error' && <button type="button" onClick={() => void dispatch(fetchApiFavorites(userId))}>Повторить</button>}
  </div></main>
  return apiIds.length ? <LoadedFavorites key={userId} ids={apiIds.join(',')} /> : <FavoritesPage key={userId} apiData={{ categories: [], lots: [] }} />
}
