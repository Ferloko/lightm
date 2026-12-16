import { Search, X } from "lucide-react";
import type { EditorialArticle } from "@/lib/editorial";

export const emptyFilters = { query: "", status: "", category: "", author: "" };
type Filters = typeof emptyFilters;
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function filterArticles(articles: EditorialArticle[], filters: Filters) {
  const term = normalize(filters.query);
  return articles.filter(
    a =>
      (!filters.status || a.status === filters.status) &&
      (!filters.category || a.category === filters.category) &&
      (!filters.author || a.author === filters.author) &&
      (!term || normalize([a.title, a.excerpt, a.author, a.slug, a.category].join(" ")).includes(term))
  );
}

export default function StudioArchive({
  articles,
  filters,
  change,
  count,
}: {
  articles: EditorialArticle[];
  filters: Filters;
  change: (filters: Filters) => void;
  count: number;
}) {
  const options = (field: "author" | "category") =>
    Array.from(new Set(articles.map(a => a[field]).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, "es"))
      .map(value => <option key={value}>{value}</option>);
  const update = (field: keyof Filters) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    change({ ...filters, [field]: event.target.value });
  return (
    <>
      <div className="studio-filters">
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label="Buscar artículos"
            placeholder="Buscar artículos…"
            value={filters.query}
            onChange={update("query")}
          />
        </label>
        <select aria-label="Estado" value={filters.status} onChange={update("status")}>
          <option value="">Todos los estados</option>
          <option value="published">Publicados</option>
          <option value="draft">Borradores</option>
        </select>
        <select aria-label="Categoría" value={filters.category} onChange={update("category")}>
          <option value="">Todas las categorías</option>
          {options("category")}
        </select>
        <select aria-label="Autor" value={filters.author} onChange={update("author")}>
          <option value="">Todos los autores</option>
          {options("author")}
        </select>
      </div>
      <div className="studio-count">
        <span role="status">
          {count} de {articles.length} artículos
        </span>
        {Object.values(filters).some(Boolean) && (
          <button onClick={() => change(emptyFilters)}>
            <X size={14} /> Limpiar filtros
          </button>
        )}
      </div>
      {!count && articles.length > 0 && <p className="studio-empty">Ningún artículo coincide con estos filtros.</p>}
    </>
  );
}
