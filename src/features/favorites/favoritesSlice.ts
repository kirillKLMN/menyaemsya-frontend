import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export const FAVORITES_STORAGE_KEY = 'menyaemsya-favorites-v1'

type FavoritesState = { ids: number[] }

function loadFavorites(): FavoritesState {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]')
    if (Array.isArray(raw)) {
      return { ids: [...new Set(raw.filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0))] }
    }
  } catch {
    // Storage may be unavailable or contain invalid data.
  }
  return { ids: [] }
}

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: loadFavorites(),
  reducers: {
    toggleFavorite(state, action: PayloadAction<number>) {
      const index = state.ids.indexOf(action.payload)
      if (index === -1) state.ids.push(action.payload)
      else state.ids.splice(index, 1)
    },
    removeFavorite(state, action: PayloadAction<number>) {
      state.ids = state.ids.filter((id) => id !== action.payload)
    },
  },
})

export const { toggleFavorite, removeFavorite } = favoritesSlice.actions
export default favoritesSlice.reducer
