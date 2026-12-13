import { Navigate, Outlet, useLocation } from 'react-router'
import { useAppSelector } from '../../app/hooks'

export function RequireDemoAuth() {
  const signedIn = useAppSelector(state => state.auth.signedIn)
  const { pathname, search } = useLocation()
  return signedIn ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname + search }} />
}
