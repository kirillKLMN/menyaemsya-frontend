import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { readDemoSession } from './demoSession'
import { apiMode } from '../../api/mode'
import type { ApiUser } from '../../api/auth'

type AuthState = {
  signedIn: boolean
  remember: boolean
  user: ApiUser | null
  status: 'checking' | 'ready' | 'error'
}

const initialState = (): AuthState => ({
  ...(apiMode ? { signedIn: false, remember: false } : readDemoSession()),
  user: null,
  status: apiMode ? 'checking' : 'ready',
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signIn(state, action: PayloadAction<{ remember: boolean }>) {
      if (apiMode) return
      state.signedIn = true
      state.remember = action.payload.remember
    },
    signOut(state) {
      if (apiMode) return
      state.signedIn = false
      state.remember = false
    },
    setApiSession(state, action: PayloadAction<ApiUser | null>) {
      state.user = action.payload
      state.signedIn = action.payload !== null
      state.status = 'ready'
    },
    sessionFailed(state) {
      state.user = null
      state.signedIn = false
      state.status = 'error'
    },
  },
})

export const { signIn, signOut, setApiSession, sessionFailed } = authSlice.actions
export default authSlice.reducer
