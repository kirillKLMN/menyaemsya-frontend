import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { getCurrentUser, updateCurrentUser } from "../../api/auth";
import type { ApiUser, UpdateUserRequest } from "../../api/auth";
import { ApiError } from "../../api/client";

type Props = {
  user: ApiUser;
  onSaved: (user: ApiUser) => void;
  onCancel: () => void;
};

export function ApiProfileEdit({ user, onSaved, onCancel }: Props) {
  const [name, setName] = useState(user.userName);
  const [email, setEmail] = useState(user.email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (inFlight.current) return;

    setError("");

    const nextName = name.trim();
    const nextEmail = email.trim();
    const data: UpdateUserRequest = {};

    if (nextName !== user.userName) {
      if (!/^[a-zA-ZА-Яа-яЁё][a-zA-Z0-9_А-Яа-яЁё]{6,30}$/.test(nextName)) {
        setError(
          "Имя должно содержать 7–31 символ, начинаться с русской или латинской буквы и содержать только русские или латинские буквы, цифры и _.",
        );
        return;
      }

      data.userName = nextName;
    }

    if (nextEmail !== user.email) {
      if (!nextEmail) {
        setError("Введите электронную почту.");
        return;
      }

      data.email = nextEmail;
    }

    if (Object.keys(data).length === 0) {
      onCancel();
      return;
    }

    inFlight.current = true;
    setBusy(true);

    try {
      await updateCurrentUser(data);
      const updatedUser = await getCurrentUser();
      if ((data.userName !== undefined && updatedUser.userName !== data.userName) ||
          (data.email !== undefined && updatedUser.email !== data.email)) {
        setError("Сервер не подтвердил сохранение всех изменений. Обновите страницу.");
        return;
      }
      onSaved(updatedUser);
    } catch (error) {
      if (error instanceof ApiError) {
        switch (error.status) {
          case 400:
          case 422:
            setError("Проверьте правильность введённых данных.");
            break;
          case 409:
            setError("Такое имя или почта уже используются.");
            break;
          case 401:
            setError("Сессия истекла. Войдите в аккаунт повторно.");
            break;
          case 403:
            setError("Сервер отклонил изменение профиля.");
            break;
          default:
            setError(`Ошибка сервера (${error.status}).`);
        }
      } else {
        setError("Не удалось сохранить профиль. Попробуйте ещё раз.");
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="profile-card__form" onSubmit={save} aria-busy={busy}>
      <label>
        Имя пользователя
        <input
          required
          maxLength={31}
          value={name}
          autoComplete="username"
          disabled={busy}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <p className="profile-card__notice">Для нового имени сервер требует 7–31 символ: первая буква русская или латинская, остальные — русские или латинские буквы, цифры или _.</p>

      <label>
        Электронная почта
        <input
          required
          type="email"
          value={email}
          autoComplete="email"
          disabled={busy}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>

      {error && (
        <p className="profile-card__error" role="alert">
          {error}
        </p>
      )}

      <button className="profile-button" type="submit" disabled={busy}>
        {busy ? "Сохранение…" : "Сохранить"}
      </button>

      <button
        className="profile-button profile-button--outline"
        type="button"
        disabled={busy}
        onClick={onCancel}
      >
        Отмена
      </button>
    </form>
  );
}
