import { getCategories } from "../../api/categories";
import { useResource } from "../../api/useResource";
import { CatalogPage } from "./CatalogPage";

export function ApiCatalogPage() {
  const result = useResource(getCategories);

  if (result.status !== "ready") {
    return (
      <main className="catalog-page">
        <div className="catalog-page__container catalog-page__empty">
          <p role="status">
            {result.status === "loading"
              ? "Загрузка каталога…"
              : "Не удалось загрузить каталог."}
          </p>

          {result.status === "error" && (
            <button onClick={() => window.location.reload()}>Повторить</button>
          )}
        </div>
      </main>
    );
  }

  return <CatalogPage apiData={{ categories: result.data, lots: [] }} />;
}
