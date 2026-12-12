import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit'
import favoritesReducer, { FAVORITES_STORAGE_KEY, removeFavorite } from '../features/favorites/favoritesSlice'
import lotsReducer, { removeLot } from '../features/lots/lotsSlice'
import themeReducer, { THEME_STORAGE_KEY } from '../features/theme/themeSlice'

const listenerMiddleware = createListenerMiddleware()

export const store = configureStore({
  reducer: {
    favorites: favoritesReducer,
    lots: lotsReducer,
    theme: themeReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listenerMiddleware.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

const startListening = listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()

startListening({
  actionCreator: removeLot,
  effect: (action, api) => { api.dispatch(removeFavorite(action.payload)) },
})

// Keep side effects outside the reducers, which must remain pure.
let previousFavorites = store.getState().favorites.ids
let previousTheme = store.getState().theme.mode
store.subscribe(() => {
  const { favorites, theme } = store.getState()
  if (favorites.ids !== previousFavorites) {
    previousFavorites = favorites.ids
    try { localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites.ids)) } catch { /* session-only fallback */ }
  }
  if (theme.mode !== previousTheme) {
    previousTheme = theme.mode
    try { localStorage.setItem(THEME_STORAGE_KEY, theme.mode) } catch { /* session-only fallback */ }
  }
})
