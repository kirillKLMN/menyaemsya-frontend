import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit'
import favoritesReducer, { FAVORITES_STORAGE_KEY, removeFavorite, fetchApiFavorites } from '../features/favorites/favoritesSlice'
import lotsReducer, { removeLot } from '../features/lots/lotsSlice'
import themeReducer, { THEME_STORAGE_KEY } from '../features/theme/themeSlice'

import { apiMode } from '../api/mode'
import authReducer, { setApiSession } from '../features/auth/authSlice'
import { DEMO_ALIAS_KEY, saveDemoSession } from '../features/auth/demoSession'
import profileReducer from '../features/profile/profileSlice'
import offersReducer, { OFFERS_STORAGE_KEY, OUTGOING_STORAGE_KEY } from '../features/offers/offersSlice'

const listenerMiddleware = createListenerMiddleware()

export const store = configureStore({
  reducer: {
    favorites: favoritesReducer,
    lots: lotsReducer,
    theme: themeReducer,
    profile: profileReducer,
    auth: authReducer,
    offers: offersReducer,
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

// Read account favorites only after the backend has confirmed the session.
startListening({
  actionCreator: setApiSession,
  effect: (action, api) => {
    if (!apiMode || !action.payload) return
    const { favorites } = api.getState()
    if (favorites.status === 'idle') void api.dispatch(fetchApiFavorites(action.payload.id))
  },
})

// Keep side effects outside the reducers, which must remain pure.
let previousFavorites = store.getState().favorites.ids
let previousTheme = store.getState().theme.mode
let previousAuth = store.getState().auth
let previousProfile = store.getState().profile
let previousOffers = store.getState().offers.items
store.subscribe(() => {
  const { favorites, theme, offers, auth, profile } = store.getState()
  if (auth !== previousAuth) {
    previousAuth = auth
    if (!apiMode) saveDemoSession(auth)
  }
  if (!apiMode && profile !== previousProfile) {
    previousProfile = profile
    try { localStorage.setItem(DEMO_ALIAS_KEY, JSON.stringify(profile)) } catch { /* session-only fallback */ }
  }
  if (offers.items !== previousOffers) {
    previousOffers = offers.items
    try {
      localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(Object.fromEntries(offers.items.map((offer) => [offer.id, offer.status]))))
      localStorage.setItem(OUTGOING_STORAGE_KEY, JSON.stringify(offers.items.filter(offer => offer.direction === 'outgoing' && offer.id > 5)))
    } catch { /* session-only fallback */ }
  }
  if (favorites.ids !== previousFavorites) {
    previousFavorites = favorites.ids
    try { localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites.ids)) } catch { /* session-only fallback */ }
  }
  if (theme.mode !== previousTheme) {
    previousTheme = theme.mode
    try { localStorage.setItem(THEME_STORAGE_KEY, theme.mode) } catch { /* session-only fallback */ }
  }
})
