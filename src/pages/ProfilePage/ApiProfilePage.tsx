import { Link } from 'react-router'
import { useAppSelector } from '../../app/hooks'
import { getInitials } from '../../features/profile/profileSlice'
import { getMyLots, lotStatus } from '../../api/lots'
import { useResource } from '../../api/useResource'
import './ProfilePage.css'

export function ApiProfilePage() {
  const user = useAppSelector(state => state.auth.user)
  const result = useResource(getMyLots)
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
        <div className="profile-lots__header"><div><h2>Мои лоты</h2>{result.status === 'ready' && <p>{result.data.length} лотов</p>}</div><Link className="profile-button" to="/lots/new">+ Создать лот</Link></div>
        <div className="profile-lots__divider" />
        {result.status === 'loading' && <p role="status">Загрузка лотов…</p>}
        {result.status === 'error' && <p role="alert">Не удалось загрузить лоты. Обновите страницу.</p>}
        {result.status === 'ready' && (result.data.length === 0 ? <p>У вас пока нет лотов.</p> : <ul className="profile-lots__list">{result.data.map(lot => <li key={lot.id} className="profile-lot">
          <div className="profile-lot__info">{lot.imageUrls?.[0] && <img className="profile-lot__photo" src={lot.imageUrls[0]} alt="" />}<div className="profile-lot__text"><h3><Link to={`/lots/${lot.id}`}>{lot.title}</Link></h3><p>Хочу: {lot.desiredExchange || 'Не указан'}</p><p>{lotStatus(lot)}</p></div></div>
          <div className="profile-lot__price">{lot.estimatedValue === null ? 'Не указана' : `~${lot.estimatedValue.toLocaleString('ru-RU')} ₽`}</div>
          <Link to={`/lots/${lot.id}/edit`}>Изменить</Link>
        </li>)}</ul>)}
      </section>
    </div>
  </main>
}
