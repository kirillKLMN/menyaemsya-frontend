import { Link } from 'react-router'
import { useAppSelector } from '../../app/hooks'
import { getInitials } from '../../features/profile/profileSlice'
import './ProfilePage.css'

export function ApiProfilePage() {
  const user = useAppSelector(state => state.auth.user)
  if (!user) return null

  return <main className="profile-page">
    <nav className="profile-page__breadcrumbs" aria-label="Хлебные крошки">
      <Link to="/">Главная</Link><span aria-hidden="true">/</span><span aria-current="page">Личный кабинет</span>
    </nav>
    <h1>Личный кабинет</h1>
    <div className="profile-page__layout">
      <aside className="profile-card" aria-label="Профиль пользователя">
        <div className="profile-card__identity">
          <div className="profile-card__avatar">{getInitials(user.userName)}</div>
          <div className="profile-card__identity-text"><h2>{user.userName}</h2><p>Локальный аккаунт API</p></div>
        </div>
        <div className="profile-card__contacts">
          <p>Почта: {user.email}</p>
          <p>Дата регистрации: {new Date(user.createdAt).toLocaleDateString('ru-RU')}</p>
        </div>
        <button className="profile-button profile-button--outline" type="button" disabled>Выход пока недоступен</button>
        <p>Сервер пока не поддерживает выход из аккаунта. Для тестирования другой учётной записи откройте новое приватное окно браузера.</p>
      </aside>
      <section className="profile-lots profile-lots--pending">
        <h2>Мои лоты</h2>
        <p>Лоты, обмены и редактирование профиля ещё не подключены к API.</p>
      </section>
    </div>
  </main>
}
