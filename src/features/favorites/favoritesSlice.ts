import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { getFavoriteLots } from '../../api/lots'
import { addFavorite, removeFavorite as deleteApiFavorite } from '../../api/favorites'
import { setApiSession, sessionFailed } from '../auth/authSlice'

export const FAVORITES_STORAGE_KEY = 'menyaemsya-favorites-v1'

type FavoritesState = {
  ids: number[]
  apiIds: string[]
  userId: string | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  pendingIds: Record<string, string>
  requestId: string | null
  error: string | null
}

type FavoritesRootState = {
  favorites: FavoritesState
  auth: {
    user: { id: string } | null
  }
}

function loadFavorites(): number[] {
  try {
    const raw: unknown = JSON.parse(
      localStorage.getItem(FAVORITES_STORAGE_KEY) ?? '[]',
    )

    return Array.isArray(raw)
      ? [...new Set(raw.filter(
          (id): id is number =>
            typeof id === 'number' &&
            Number.isSafeInteger(id) &&
            id > 0,
        ))]
      : []
  } catch {
    return []
  }
}

const initialState: FavoritesState = {
  ids: loadFavorites(),
  apiIds: [],
  userId: null,
  status: 'idle',
  pendingIds: {},
  requestId: null,
  error: null,
}

export const fetchApiFavorites = createAsyncThunk<
  string[],
  string,
  { state: FavoritesRootState }
>(
  'favorites/fetchApiFavorites',
  async (_, { signal }) => {
    const lots = await getFavoriteLots(signal)
    return lots.map(lot => lot.id)
  },
  {
    condition: (userId, { getState }) => {
      const { auth, favorites } = getState()

      return (
        auth.user?.id === userId &&
        favorites.status !== 'loading' &&
        Object.keys(favorites.pendingIds).length === 0
      )
    },
  },
)

export const toggleApiFavorite = createAsyncThunk<
  { lotId: string; added: boolean },
  string,
  { state: FavoritesRootState }
>(
  'favorites/toggleApiFavorite',
  async (lotId, { getState, signal }) => {
    const exists = getState().favorites.apiIds.includes(lotId)

    if (exists) {
      await deleteApiFavorite(lotId, signal)
    } else {
      await addFavorite(lotId, signal)
    }

    return { lotId, added: !exists }
  },
  {
    condition: (lotId, { getState }) => {
      const { auth, favorites } = getState()

      return (
        auth.user !== null &&
        auth.user.id === favorites.userId &&
        favorites.status === 'ready' &&
        !favorites.pendingIds[lotId]
      )
    },
  },
)

function resetApiFavorites(
  state: FavoritesState,
  userId: string | null,
) {
  state.apiIds = []
  state.userId = userId
  state.status = 'idle'
  state.pendingIds = {}
  state.requestId = null
  state.error = null
}

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    toggleFavorite(state, action: PayloadAction<number>) {
      const index = state.ids.indexOf(action.payload)

      if (index === -1) state.ids.push(action.payload)
      else state.ids.splice(index, 1)
    },

    removeFavorite(state, action: PayloadAction<number>) {
      state.ids = state.ids.filter(id => id !== action.payload)
    },
  },

  extraReducers: builder => {
    builder
      .addCase(setApiSession, (state, action) => {
        const userId = action.payload?.id ?? null

        if (state.userId !== userId) {
          resetApiFavorites(state, userId)
        }
      })

      .addCase(sessionFailed, state => {
        resetApiFavorites(state, null)
      })

      .addCase(fetchApiFavorites.pending, (state, action) => {
        state.status = 'loading'
        state.requestId = action.meta.requestId
        state.error = null
      })

      .addCase(fetchApiFavorites.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return

        state.apiIds = [...new Set(action.payload)]
        state.status = 'ready'
        state.requestId = null
      })

      .addCase(fetchApiFavorites.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return

        state.status = action.meta.aborted ? 'idle' : 'error'
        state.requestId = null

        if (!action.meta.aborted) {
          state.error = 'Не удалось загрузить избранное'
        }
      })

      .addCase(toggleApiFavorite.pending, (state, action) => {
        state.pendingIds[action.meta.arg] = action.meta.requestId
        state.error = null
      })

      .addCase(toggleApiFavorite.fulfilled, (state, action) => {
        const { lotId, added } = action.payload

        if (state.pendingIds[lotId] !== action.meta.requestId) return

        delete state.pendingIds[lotId]

        if (added) {
          if (!state.apiIds.includes(lotId)) {
            state.apiIds.push(lotId)
          }
        } else {
          state.apiIds = state.apiIds.filter(id => id !== lotId)
        }
      })

      .addCase(toggleApiFavorite.rejected, (state, action) => {
        const lotId = action.meta.arg

        if (state.pendingIds[lotId] !== action.meta.requestId) return

        delete state.pendingIds[lotId]

        if (!action.meta.aborted) {
          state.error = 'Не удалось изменить избранное'
        }
      })
  },
})

export const { toggleFavorite, removeFavorite } =
  favoritesSlice.actions

export default favoritesSlice.reducer