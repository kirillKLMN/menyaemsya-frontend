import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

import { readDemoAlias } from '../auth/demoSession'

export const DEMO_USER_ID = 1

type ProfileState = { name: string; city: string; email: string }
const initialState = (): ProfileState => readDemoAlias()

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setDemoAlias(state, action: PayloadAction<{ name: string; email: string }>) {
      state.name = action.payload.name
      state.email = action.payload.email
    },
    updateProfile(state, action: PayloadAction<Pick<ProfileState, 'name' | 'city'>>) {
      state.name = action.payload.name
      state.city = action.payload.city
    },
  },
})

export function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('')
}

export const { updateProfile, setDemoAlias } = profileSlice.actions
export default profileSlice.reducer
