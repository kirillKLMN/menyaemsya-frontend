import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { Provider } from 'react-redux'
import { store } from './app/store'
import './index.css'
import App from './App.tsx'

// The store is the source of truth; the root attribute also themes portals.
function applyTheme() {
  const mode = store.getState().theme.mode
  if (document.documentElement.dataset.theme !== mode) {
    document.documentElement.dataset.theme = mode
  }
}

applyTheme()
store.subscribe(applyTheme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <HashRouter>
        <App />
      </HashRouter>
    </Provider>
  </StrictMode>,
)
