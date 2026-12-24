import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { useAppSelector } from "../../app/hooks";
import type { ApiLot } from "../../api/lots";
import { lotDate } from "../../api/lots";
import type { ApiCategory } from "../../api/categories";
import { LotCard } from "../../components/LotCard";
import "../CatalogPage/CatalogPage.css";
import "./FavoritesPage.css";

const categories = [
  { value: "sport", label: "Спорт и отдых" },
  { value: "home", label: "Дом и сад" },
  { value: "tools", label: "Инструменты" },
  { value: "services", label: "Услуги" },
  { value: "electronics", label: "Электроника" },
  { value: "children", label: "Детские вещи" },
];

const mobileQuery = "(max-width: 800px)";
function subscribeViewport(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function getPageSize() {
  return window.matchMedia(mobileQuery).matches ? 6 : 8;
}

type ApiData = { categories: ApiCategory[]; lots: ApiLot[] };

function FavoritesPage({ apiData }: { apiData?: ApiData }) {
  const ids = useAppSelector((state) => state.favorites.ids);
  const apiIds = useAppSelector((state) => state.favorites.apiIds);
  const lots = useAppSelector((state) => state.lots.items);
  const saved = useMemo(
    () =>
      apiData
        ? apiData.lots
            .filter((lot) => apiIds.includes(lot.id))
            .map((lot) => ({
              id: lot.id,
              title: lot.title,
              description: lot.description,
              category: lot.categoryId,
              type:
                lot.type === 0 ? ("product" as const) : ("service" as const),
              desiredExchange: lot.desiredExchange || "Не указан",
              estimatedPrice: lot.estimatedValue,
              imageUrls: lot.imageUrls ?? [], imagesUnavailable: lot.imagesUnavailable,
              city: "",
              publishedAt: lotDate(lot),
              sortDate: lot.publishedAt ?? lot.createdAt,
              embeddedImageDecorations: false,
            }))
        : lots
            .filter((lot) => ids.includes(lot.id) && !lot.offerOnly)
            .map((lot) => ({ ...lot, sortDate: "" })),
    [apiData, apiIds, lots, ids],
  );
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = useSyncExternalStore(subscribeViewport, getPageSize);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ru-RU");
    return saved
      .filter(
        (lot) =>
          (!category || lot.category === category) &&
          (!normalized ||
            `${lot.title} ${lot.description} ${lot.desiredExchange}`
              .toLocaleLowerCase("ru-RU")
              .includes(normalized)),
      )
      .sort((a, b) => {
        if (sort === "cheap")
          return (
            (a.estimatedPrice ?? Infinity) - (b.estimatedPrice ?? Infinity)
          );
        if (sort === "expensive")
          return (
            (b.estimatedPrice ?? -Infinity) - (a.estimatedPrice ?? -Infinity)
          );
        if (apiData) return b.sortDate.localeCompare(a.sortDate);
        return (
          Number(b.publishedAt === "сегодня") -
          Number(a.publishedAt === "сегодня")
        );
      });
  }, [saved, category, query, sort, apiData]);
  const pageCount = Math.ceil(filtered.length / pageSize);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const availableCategories = apiData
    ? apiData.categories.map((c) => ({
        value: c.id,
        label: c.name ?? "Без названия",
      }))
    : categories;
  const categoryOptions = availableCategories.filter(
    (item) =>
      item.value === category ||
      saved.some((lot) => lot.category === item.value),
  );

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(input);
    setPage(1);
  }

  function sortControl() {
    return (
      <label className="catalog-page__sort">
        <select
          value={sort}
          aria-label="Сортировка сохранённых лотов"
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
        >
          <option value="newest">Сначала новые</option>
          <option value="cheap">Сначала дешёвые</option>
          <option value="expensive">Сначала дорогие</option>
        </select>
        <span className="catalog-page__select-chevron" aria-hidden="true" />
      </label>
    );
  }

  function changeCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  const count = saved.length;
  const last = count % 10;
  const single = last === 1 && count % 100 !== 11;
  const few = last >= 2 && last <= 4 && (count % 100 < 12 || count % 100 > 14);

  return (
    <main className="catalog-page favorites-page">
      <section className="catalog-page__hero">
        <div className="catalog-page__container">
          <nav
            className="catalog-page__breadcrumbs"
            aria-label="Хлебные крошки"
          >
            <Link to="/">Главная</Link>
            <span aria-hidden="true">/</span>
            <span>Избранное</span>
          </nav>
          <h1>Избранное</h1>
          <p className="catalog-page__subtitle">
            {apiData
              ? "Сохранённые лоты вашего аккаунта"
              : "Сохранённые лоты, к которым можно вернуться позже"}
          </p>
          <div className="catalog-page__search-row">
            <form
              className="catalog-page__search"
              role="search"
              onSubmit={handleSearch}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle
                  cx="10.8"
                  cy="10.8"
                  r="6.9"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="m16 16 5 5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="search"
                aria-label="Поиск по избранному"
                placeholder="Что хотите найти?"
                value={input}
                onChange={(event) => {
                  const value = event.target.value;
                  setInput(value);
                  if (!value) {
                    setQuery("");
                    setPage(1);
                  }
                }}
              />
              <button type="submit">Найти</button>
            </form>
            <div className="favorites-page__desktop-sort">{sortControl()}</div>
          </div>
          <nav
            className="catalog-page__categories"
            aria-label="Категории избранного"
          >
            {[{ value: "", label: "Все категории" }, ...categoryOptions].map(
              (item) => (
                <button
                  key={item.value}
                  type="button"
                  className={category === item.value ? "is-active" : ""}
                  aria-pressed={category === item.value}
                  onClick={() => changeCategory(item.value)}
                >
                  {item.label}
                </button>
              ),
            )}
          </nav>
        </div>
      </section>
      <section
        className="favorites-page__body catalog-page__container"
        aria-label="Сохранённые лоты"
      >
        <div className="favorites-page__mobile-sort">
          <p>
            {count}{" "}
            {single
              ? "сохранённый лот"
              : few
                ? "сохранённых лота"
                : "сохранённых лотов"}
          </p>
          {sortControl()}
        </div>
        {visible.length > 0 ? (
          <div className="catalog-page__grid favorites-page__grid">
            {visible.map((lot) => (
              <LotCard
                key={lot.id}
                lot={lot}
                variant="catalog"
                meta={
                  apiData ? lot.publishedAt : `${lot.city} · ${lot.publishedAt}`
                }
                embeddedImageDecorations={lot.embeddedImageDecorations}
              />
            ))}
          </div>
        ) : (
          <div className="catalog-page__empty">
            <h3>
              {saved.length === 0
                ? "Пока нет сохранённых лотов"
                : "Ничего не найдено"}
            </h3>
            {saved.length === 0 ? (
              <>
                <p>Добавляйте понравившиеся объявления в избранное.</p>
                <Link className="favorites-page__empty-link" to="/catalog">
                  Перейти в каталог
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setInput("");
                  setQuery("");
                  changeCategory("");
                }}
              >
                Сбросить фильтры
              </button>
            )}
          </div>
        )}
        {pageCount > 0 && (
          <div className="catalog-page__pagination">
            <p>
              Показано {visible.length} из {filtered.length} лотов
            </p>
            <nav aria-label="Страницы избранного">
              {Array.from({ length: pageCount }, (_, index) => (
                <button
                  type="button"
                  key={index + 1}
                  className={index + 1 === currentPage ? "is-active" : ""}
                  aria-current={index + 1 === currentPage ? "page" : undefined}
                  onClick={() => setPage(index + 1)}
                >
                  {index + 1}
                </button>
              ))}
              <button
                type="button"
                className="catalog-page__pagination-next"
                disabled={currentPage >= pageCount}
                aria-label="Следующая страница"
                onClick={() => setPage(Math.min(currentPage + 1, pageCount))}
              >
                <span>Следующая</span>
                <span aria-hidden="true">❯</span>
              </button>
            </nav>
          </div>
        )}
      </section>
    </main>
  );
}

export { FavoritesPage };
