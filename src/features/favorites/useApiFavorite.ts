import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { fetchApiFavorites, toggleApiFavorite } from './favoritesSlice'

export function useApiFavorite(lotId?: string) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const userId = useAppSelector(state => state.auth.user?.id)
  const status = useAppSelector(state => state.favorites.status)
  const pending = useAppSelector(state => !!(lotId && state.favorites.pendingIds[lotId]))
  const [message, setMessage] = useState('')
  const disabled = Boolean(userId && (pending || status === 'loading' || status === 'idle'))
  async function toggle() {
    if (!lotId || disabled) return
    setMessage('')
    if (!userId) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    if (status === 'error') {
      const result = await dispatch(fetchApiFavorites(userId))
      if (fetchApiFavorites.rejected.match(result)) {
        setMessage('Не удалось загрузить избранное. Попробуйте ещё раз.')
        return
      }
    }
    const result = await dispatch(toggleApiFavorite(lotId))
    if (toggleApiFavorite.rejected.match(result) && !result.meta.condition && !result.meta.aborted) {
      setMessage('Не удалось изменить избранное. Проверьте соединение и попробуйте ещё раз.')
    }
  }
  return { disabled, toggle, message }
}
