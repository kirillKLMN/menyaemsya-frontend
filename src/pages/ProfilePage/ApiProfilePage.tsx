import { useProfileTabs } from "./useProfileTabs";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ApiProfileMatches } from "./ApiProfileMatches";
import { ApiProfileOffers } from "./ApiProfileOffers";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { getInitials } from "../../features/profile/profileSlice";
import { setApiSession } from "../../features/auth/authSlice";
import { logoutUser } from "../../api/auth";
import { getMyLots, lotStatus } from "../../api/lots";
import { useResource } from "../../api/useResource";
import { store } from "../../app/store";
import { ApiError } from "../../api/client";
import "./ProfilePage.css";
import { ApiProfileEdit } from "./ApiProfileEdit";

export function ApiProfilePage() {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const [params] = useSearchParams();
  const tab =
    params.get("tab") === "offers"
      ? "offers"
      : params.get("tab") === "matches"
        ? "matches"
        : "lots";

  const tabsRef = useProfileTabs(tab, Boolean(user));

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      try {
        await logoutUser();
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) {
          throw error;
        }
      }

      dispatch(setApiSession(null));

      try {
        localStorage.setItem("menyaemsya:logout", crypto.randomUUID());
      } catch {
        // Выход выполнен, даже если хранилище недоступно.
      }

      navigate("/", { replace: true });
    } catch {
      setLogoutError("Не удалось выйти из аккаунта. Попробуйте ещё раз.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (!user) return null;

  return (
    <main className="profile-page">
      <nav className="profile-page__breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">Главная</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Личный кабинет</span>
      </nav>
      <h1>Личный кабинет</h1>
      <div className="profile-page__layout">
        <aside className="profile-card" aria-label="Профиль пользователя">
          <div className="profile-card__identity">
            <div className="profile-card__avatar">
              {getInitials(user.userName)}
            </div>
            <div className="profile-card__identity-text">
              <h2>{user.userName}</h2>
            </div>
          </div>
          <div className="profile-card__contacts">
            <p>Почта: {user.email}</p>
            <p>
              Дата регистрации:{" "}
              {new Date(user.createdAt).toLocaleDateString("ru-RU")}
            </p>
          </div>

          {editing ? (
            <ApiProfileEdit
              user={user}
              onSaved={(updatedUser) => {
                if (store.getState().auth.user?.id !== user.id || updatedUser.id !== user.id) return;
                dispatch(setApiSession(updatedUser));
                try { localStorage.setItem("menyaemsya:session", crypto.randomUUID()); } catch { /* focus check still works */ }
                setEditing(false);
                setProfileNotice("Профиль успешно обновлён.");
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <button
              className="profile-button profile-button--outline"
              type="button"
              disabled={isLoggingOut}
              onClick={() => {
                setProfileNotice("");
                setEditing(true);
              }}
            >
              Редактировать профиль
            </button>
          )}

          {profileNotice && (
            <p className="profile-card__notice" role="status">
              {profileNotice}
            </p>
          )}

          <button
            className="profile-card__logout"
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut || editing}
          >
            {isLoggingOut ? "Выходим…" : "Выйти из аккаунта"}
          </button>

          {logoutError && <p role="alert">{logoutError}</p>}
        </aside>
        <div className="profile-page__content">
          <nav ref={tabsRef} className="profile-tabs" aria-label="Разделы личного кабинета">
            <Link
              to="/profile"
              className={tab === "lots" ? "is-active" : undefined}
              aria-current={tab === "lots" ? "page" : undefined}
            >
              Мои лоты
            </Link>
            <Link
              to="/profile?tab=offers"
              className={tab === "offers" ? "is-active" : undefined}
              aria-current={tab === "offers" ? "page" : undefined}
            >
              Предложения обмена
            </Link>
            <Link
              to="/profile?tab=matches"
              className={tab === "matches" ? "is-active" : undefined}
              aria-current={tab === "matches" ? "page" : undefined}
            >
              Подходящие лоты
            </Link>
          </nav>
          {tab === "lots" ? (
            <MyLots />
          ) : tab === "offers" ? (
            <ApiProfileOffers />
          ) : (
            <ApiProfileMatches />
          )}
        </div>
      </div>
    </main>
  );
}

function MyLots() {
  const result = useResource(getMyLots);
  return (
    <section className="profile-lots profile-lots--pending">
      <div className="profile-lots__header">
        <div>
          <h2>Мои лоты</h2>
          {result.status === "ready" && <p>Лотов: {result.data.length}</p>}
        </div>
        <Link className="profile-button" to="/lots/new">
          + Создать лот
        </Link>
      </div>
      <div className="profile-lots__divider" />
      {result.status === "loading" && <p role="status">Загрузка лотов…</p>}
      {result.status === "error" && (
        <p role="alert">Не удалось загрузить лоты. Обновите страницу.</p>
      )}
      {result.status === "ready" &&
        (result.data.length === 0 ? (
          <p>У вас пока нет лотов.</p>
        ) : (
          <ul className="profile-lots__list">
            {result.data.map((lot) => (
              <li key={lot.id} className="profile-lot">
                <div className="profile-lot__info">
                  {lot.imageUrls?.[0] ? (
                    <img
                      className="profile-lot__photo"
                      src={lot.imageUrls[0]}
                      alt=""
                    />
                  ) : (
                    <div className="profile-lot__photo profile-lot__photo--empty">
                      {lot.imagesUnavailable ? "Фото недоступно" : "Нет фото"}
                    </div>
                  )}
                  <div className="profile-lot__text">
                    <h3>
                      <Link
                        className="offer-link"
                        style={{
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                        }}
                        to={`/lots/${lot.id}${lot.status === 2 ? "/edit" : ""}`}
                      >
                        {lot.title}
                      </Link>
                    </h3>
                    <p>Хочу: {lot.desiredExchange || "Не указан"}</p>
                    <p>{lotStatus(lot)}</p>
                  </div>
                </div>
                <div className="profile-lot__price">
                  {lot.estimatedValue === null
                    ? "Не указана"
                    : `~${lot.estimatedValue.toLocaleString("ru-RU")} ₽`}
                </div>
                <Link className="offer-link" to={`/lots/${lot.id}/edit`}>
                  Изменить
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
