import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { readDemoSession } from './demoSession'

const authSlice = createSlice({
  name: 'auth',
  initialState: readDemoSession,
  reducers: {
    signIn(state, action: PayloadAction<{ remember: boolean }>) {
      state.signedIn = true
      state.remember = action.payload.remember
    },
    signOut(state) {
      state.signedIn = false
      state.remember = false
    },
  },
})

export const { signIn, signOut } = authSlice.actions
export default authSlice.reducer
