import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { catalogLots } from '../../data/catalogLots'
import type { CatalogLot } from '../../data/catalogLots'

type LotsState = { items: CatalogLot[] }
const initialState: LotsState = { items: catalogLots }

const lotsSlice = createSlice({
  name: 'lots',
  initialState,
  reducers: {
    addLot(state, action: PayloadAction<CatalogLot>) {
      if (!state.items.some((lot) => lot.id === action.payload.id)) {
        state.items.unshift(action.payload)
      }
    },
    updateLot(state, action: PayloadAction<CatalogLot>) {
      const index = state.items.findIndex((lot) => lot.id === action.payload.id)
      if (index !== -1) state.items[index] = action.payload
    },
    removeLot(state, action: PayloadAction<number>) {
      state.items = state.items.filter((lot) => lot.id !== action.payload)
    },
  },
})

export const { addLot, updateLot, removeLot } = lotsSlice.actions
export default lotsSlice.reducer
