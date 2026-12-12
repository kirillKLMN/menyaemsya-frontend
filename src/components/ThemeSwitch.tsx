import { useAppDispatch, useAppSelector } from '../app/hooks'
import { toggleTheme } from '../features/theme/themeSlice'
import './ThemeSwitch.css'

function ThemeSwitch() {
  const dark = useAppSelector((state) => state.theme.mode === 'dark')
  const dispatch = useAppDispatch()

  return (
    <button
      className="theme-switch"
      type="button"
      role="switch"
      aria-label="Тёмная тема"
      aria-checked={dark}
      title={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={() => dispatch(toggleTheme())}
    >
      <span className="theme-switch__thumb" aria-hidden="true" />
      <span className="theme-switch__sun" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5"/></svg></span>
      <span className="theme-switch__moon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.9 13.35A9 9 0 0 1 10.65 3.1a9 9 0 1 0 10.25 10.25Z"/></svg></span>
    </button>
  )
}

export { ThemeSwitch }
