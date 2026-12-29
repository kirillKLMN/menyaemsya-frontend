import "./App.css";
import { useLayoutEffect, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";

import { CallToAction } from "./components/CallToAction";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { Benefits } from "./components/Benefits";
import { PopularCategories } from "./components/PopularCategories";
import { FreshLots, ApiFreshLots } from "./components/FreshLots";
import { RequireDemoAuth } from "./features/auth/RequireDemoAuth";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { PreviewPage } from "./pages/DemoPages";
import { CatalogPage } from "./pages/CatalogPage/CatalogPage";
import { ApiFavoritesPage } from "./pages/FavoritesPage/ApiFavoritesPage";
import { FavoritesPage } from "./pages/FavoritesPage/FavoritesPage";
import { AuthPage } from "./pages/AuthPage/AuthPage";
import { LotDetailsPage } from "./pages/LotDetailsPage/LotDetailsPage";
import { CreateLotPage } from "./pages/CreateLotPage/CreateLotPage";
import { ProfilePage } from "./pages/ProfilePage/ProfilePage";
import { OfferDetailsPage } from "./pages/OfferDetailsPage/OfferDetailsPage";
import { CreateOfferPage } from "./pages/CreateOfferPage/CreateOfferPage";
import { EditLotPage } from "./pages/EditLotPage/EditLotPage";
import { ApiCatalogPage } from "./pages/CatalogPage/ApiCatalogPage";
import { ApiLotDetailsPage } from "./pages/LotDetailsPage/ApiLotDetailsPage";
import { ApiLotForm } from "./pages/CreateLotPage/ApiLotForm";
import { ApiCreateOfferPage } from "./pages/CreateOfferPage/ApiCreateOfferPage";
import { ApiOfferDetailsPage } from "./pages/OfferDetailsPage/ApiOfferDetailsPage";
import { ApiProfilePage } from "./pages/ProfilePage/ApiProfilePage";
import { apiMode } from "./api/mode";
import { getCurrentUser } from "./api/auth";
import { fetchApiFavorites } from "./features/favorites/favoritesSlice";
import { ApiError } from "./api/client";
import { setApiSession, sessionFailed } from "./features/auth/authSlice";

function ScrollOnNavigation() {
  const { pathname, search, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      target?.scrollIntoView();
      return;
    }

    window.scrollTo(0, 0);
  }, [pathname, search, hash]);

  return null;
}

function ApiSessionBootstrap() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);
  const userId = useAppSelector((state) => state.auth.user?.id);

  useEffect(() => {
    if (!apiMode) return;

    let controller: AbortController | undefined;

    function checkSession(initial = false, refreshFavorites = false) {
      controller?.abort();

      const request = new AbortController();
      controller = request;

      getCurrentUser(request.signal)
        .then((user) => {
          if (!request.signal.aborted) {
            dispatch(setApiSession(user));
            if (refreshFavorites) void dispatch(fetchApiFavorites(user.id));
          }
        })
        .catch((error: unknown) => {
          if (request.signal.aborted) return;

          if (error instanceof ApiError && error.status === 401) {
            dispatch(setApiSession(null));
          } else if (initial) {
            dispatch(sessionFailed());
          }
        });
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === "menyaemsya:logout" && event.newValue !== null) {
        controller?.abort();
        dispatch(setApiSession(null));
      } else if (event.key === "menyaemsya:session" && event.newValue !== null) {
        checkSession(false, true);
      }
    }

    function handleFocus() {
      checkSession(false, true);
    }

    if (status === "checking") {
      checkSession(true);
    }

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);

    return () => {
      controller?.abort();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
    };
  }, [dispatch, status, userId]);

  return null;
}

function App() {
  const location = useLocation();
  const userId = useAppSelector(state => state.auth.user?.id);
  const signedIn = useAppSelector((state) => state.auth.signedIn);
  const status = useAppSelector((state) => state.auth.status);
  const lots = useAppSelector((state) => state.lots.items);
  const isProfilePage =
    location.pathname === "/profile" ||
    location.pathname.startsWith("/profile/offers/") ||
    /^\/lots\/[^/]+\/exchange$/.test(location.pathname);
  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";
  const isCreateLotPage = location.pathname === "/lots/new";
  const isEditLotPage = /^\/lots\/[^/]+\/edit$/.test(location.pathname);

  return (
    <div
      className={
        isAuthPage
          ? "auth-app"
          : location.pathname === "/"
            ? "home-page"
            : isProfilePage
              ? "profile-app"
              : location.pathname === "/favorites"
                ? "catalog-app favorites-app"
                : location.pathname === "/catalog"
                  ? "catalog-app"
                  : isCreateLotPage || isEditLotPage
                    ? "create-lot-app"
                    : location.pathname.startsWith("/lots/")
                      ? "lot-details-app"
                      : "app-page"
      }
    >
      <ApiSessionBootstrap />
      <ScrollOnNavigation />
      <Header />

      {apiMode && status !== "ready" ? (
        <main className="demo-page">
          <div className="demo-page__container">
            <p role="status">
              {status === "checking"
                ? "Проверяем сессию…"
                : "Не удалось проверить сессию. Проверьте backend и обновите страницу."}
            </p>
            {status === "error" && (
              <button
                className="demo-page__button"
                onClick={() => window.location.reload()}
              >
                Повторить
              </button>
            )}
          </div>
        </main>
      ) : (
        <Routes>
          <Route
            path="/"
            element={
              <main>
                <Hero />
                <HowItWorks />
                <Benefits />
                <PopularCategories />
                {apiMode ? (
                  <ApiFreshLots />
                ) : (
                  <FreshLots lots={lots.slice(0, 3)} />
                )}
                <CallToAction />
              </main>
            }
          />
          <Route
            path="/catalog"
            element={apiMode ? <ApiCatalogPage /> : <CatalogPage />}
          />
          <Route
            path="/favorites"
            element={apiMode ? <ApiFavoritesPage /> : <FavoritesPage />}
          />
          <Route
            path="/lots/:id"
            element={apiMode ? <ApiLotDetailsPage /> : <LotDetailsPage />}
          />
          <Route element={<RequireDemoAuth />}>
            <Route
              path="/profile"
              element={apiMode ? <ApiProfilePage key={userId} /> : <ProfilePage />}
            />
            <Route
              path="/profile/offers/:id"
              element={apiMode ? <ApiOfferDetailsPage key={userId} /> : <OfferDetailsPage />}
            />
            <Route
              path="/lots/:id/exchange"
              element={apiMode ? <ApiCreateOfferPage key={userId} /> : <CreateOfferPage />}
            />
            <Route
              path="/lots/new"
              element={apiMode ? <ApiLotForm key={userId} /> : <CreateLotPage />}
            />
            <Route
              path="/lots/:id/edit"
              element={apiMode ? <ApiLotForm key={userId} editing /> : <EditLotPage />}
            />
          </Route>
          <Route
            path="/login"
            element={
              signedIn ? (
                <Navigate to="/profile" replace />
              ) : (
                <AuthPage key="login" mode="login" />
              )
            }
          />
          <Route
            path="/register"
            element={
              signedIn ? (
                <Navigate to="/profile" replace />
              ) : (
                <AuthPage key="register" mode="register" />
              )
            }
          />
          <Route
            path="/map"
            element={
              <PreviewPage
                title="Карта объявлений"
                description="Интерактивную карту подключим вместе с геоданными объявлений. Сейчас можно просмотреть предложения в каталоге."
              />
            }
          />
          <Route
            path="*"
            element={
              <PreviewPage
                title="Страница не найдена"
                description="Такого адреса пока нет в приложении."
              />
            }
          />
        </Routes>
      )}

      {!isAuthPage && <Footer />}
    </div>
  );
}

export default App;
