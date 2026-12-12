import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export const DEMO_USER_ID = 1

type ProfileState = { name: string; city: string }
const initialState: ProfileState = { name: 'Алексей С.', city: 'Москва' }

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    updateProfile(state, action: PayloadAction<ProfileState>) {
      state.name = action.payload.name
      state.city = action.payload.city
    },
  },
})

export function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('')
}

export const { updateProfile } = profileSlice.actions
export default profileSlice.reducer
