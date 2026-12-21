import './App.css'
import { useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'

import { CallToAction } from './components/CallToAction'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { HowItWorks } from './components/HowItWorks'
import { Benefits } from './components/Benefits'
import { PopularCategories } from './components/PopularCategories'
import { FreshLots } from './components/FreshLots'
import { RequireDemoAuth } from './features/auth/RequireDemoAuth'
import { useAppSelector } from './app/hooks'
import { PreviewPage } from './pages/DemoPages'
import { CatalogPage } from './pages/CatalogPage/CatalogPage'
import { FavoritesPage } from './pages/FavoritesPage/FavoritesPage'
import { AuthPage } from './pages/AuthPage/AuthPage'
import { LotDetailsPage } from './pages/LotDetailsPage/LotDetailsPage'
import { CreateLotPage } from './pages/CreateLotPage/CreateLotPage'
import { ProfilePage } from './pages/ProfilePage/ProfilePage'
import { OfferDetailsPage } from './pages/OfferDetailsPage/OfferDetailsPage'
import { CreateOfferPage } from './pages/CreateOfferPage/CreateOfferPage'
import { EditLotPage } from './pages/EditLotPage/EditLotPage'

function ScrollOnNavigation() {
  const { pathname, search, hash } = useLocation()

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      target?.scrollIntoView()
      return
    }

    window.scrollTo(0, 0)
  }, [pathname, search, hash])

  return null
}

function App() {
  const location = useLocation()
  const signedIn = useAppSelector((state) => state.auth.signedIn)
  const lots = useAppSelector((state) => state.lots.items)
  const isProfilePage = location.pathname === '/profile' || location.pathname.startsWith('/profile/offers/') || /^\/lots\/[^/]+\/exchange$/.test(location.pathname)
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'
  const isCreateLotPage = location.pathname === '/lots/new'
  const isEditLotPage = /^\/lots\/[^/]+\/edit$/.test(location.pathname)

  return (
    <div className={isAuthPage ? 'auth-app' : location.pathname === '/' ? 'home-page' : isProfilePage ? 'profile-app' : location.pathname === '/favorites' ? 'catalog-app favorites-app' : location.pathname === '/catalog' ? 'catalog-app' : isCreateLotPage || isEditLotPage ? 'create-lot-app' : location.pathname.startsWith('/lots/') ? 'lot-details-app' : 'app-page'}>
      <ScrollOnNavigation />
      <Header />

      <Routes>
        <Route path="/" element={
          <main>
            <Hero />
            <HowItWorks />
            <Benefits />
            <PopularCategories />
            <FreshLots lots={lots.slice(0, 3)} />
            <CallToAction />
          </main>
        } />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/lots/:id" element={<LotDetailsPage />} />
        <Route element={<RequireDemoAuth />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/offers/:id" element={<OfferDetailsPage />} />
          <Route path="/lots/:id/exchange" element={<CreateOfferPage />} />
          <Route path="/lots/new" element={<CreateLotPage />} />
          <Route path="/lots/:id/edit" element={<EditLotPage />} />
        </Route>
        <Route path="/login" element={signedIn ? <Navigate to="/profile" replace /> : <AuthPage key="login" mode="login" />} />
        <Route path="/register" element={signedIn ? <Navigate to="/profile" replace /> : <AuthPage key="register" mode="register" />} />
        <Route path="/map" element={<PreviewPage title="Карта объявлений" description="Интерактивную карту подключим вместе с геоданными объявлений. Сейчас можно просмотреть предложения в каталоге." />} />
        <Route path="*" element={<PreviewPage title="Страница не найдена" description="Такого адреса пока нет в приложении." />} />
      </Routes>

      {!isAuthPage && <Footer />}
    </div>
  )
}

export default App
