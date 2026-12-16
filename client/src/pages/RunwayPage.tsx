import SponsorSlot from "@/components/SponsorSlot";
import { FrontLayout } from "@/components/FrontLayout";
import { PageCover } from "@/components/Publication";
import { Search } from "lucide-react";
import { safeImageUrl } from "@/lib/utils";
import { usePageBanner } from "@/lib/pageBanners";
import { useMemo, useState } from "react";
import { useRunwayCategories } from "@/lib/runway";
import { runwaySlug, useRunwayDirectory } from "@/hooks/useRunwayDirectory";
import { StoryCardsSkeleton } from "@/components/EditorialSkeleton";
import { Link } from "wouter";

const initial = (name: string) => name.trim().normalize("NFD")[0]?.toUpperCase().match(/[A-Z]/)?.[0] || "#";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("");

export default function RunwayPage() {
  const banner = usePageBanner("runway");
  const { brands, loading } = useRunwayDirectory();
  const [categories] = useRunwayCategories();
  // Solo las categorías con firmas; “todas” muestra también las firmas sin categoría.
  const usedCategories = useMemo(
    () => categories.filter(category => brands.some(brand => brand.categoryId === category.id)),
    [brands, categories]
  );
  const [categoryId, setCategoryId] = useState("todas");
  const activeCategory = usedCategories.find(category => category.id === categoryId) || null;
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState<string | null>(null);
  const filteredBrands = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return brands.filter(
      item =>
        (!activeCategory || item.categoryId === activeCategory.id) &&
        (!letter || initial(item.brand) === letter) &&
        (!normalized ||
          item.brand.toLowerCase().includes(normalized) ||
          item.city.toLowerCase().includes(normalized))
    );
  }, [activeCategory, brands, letter, query]);
  const brandDirectory = [
    ...new Set(
      brands.filter(item => !activeCategory || item.categoryId === activeCategory.id).map(item => item.brand)
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));
  const hasFilter = Boolean(query.trim() || letter);
  const clearFilters = () => {
    setQuery("");
    setLetter(null);
  };
  const primary = usedCategories.length === 1 ? usedCategories[0] : null;
  const title = activeCategory
    ? activeCategory.title || activeCategory.label
    : banner.title || primary?.title || primary?.label || "Runway";
  const dek =
    (activeCategory ? activeCategory.dek : banner.dek || primary?.dek) ||
    "La temporada vista desde la pasarela. Firmas, siluetas y momentos que definen lo que viene.";

  return (
    <FrontLayout>
      <PageCover
        compact
        banner={{
          ...banner,
          title,
          dek,
          kicker: activeCategory ? "Runway / " + activeCategory.label : banner.kicker,
        }}
      />
      <section className="front-block">
        <div className="press-tools">
          <h2>Runway</h2>
          <label className="press-search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Buscar marca"
              placeholder="Marca o ciudad"
              value={query}
              onChange={event => {
                setQuery(event.target.value);
                setLetter(null);
              }}
            />
          </label>
        </div>
        <nav className="press-filters" aria-label="Categorías de Runway">
          {[{ id: "todas", label: "Todas" }, ...usedCategories].map(category => (
            <button
              type="button"
              key={category.id}
              aria-pressed={(activeCategory?.id || "todas") === category.id}
              onClick={() => {
                setCategoryId(category.id);
                clearFilters();
              }}
            >
              {category.label}
            </button>
          ))}
          <span role="status">
            {filteredBrands.length} {filteredBrands.length === 1 ? "marca" : "marcas"}
          </span>
        </nav>
        <div className="press-letters" role="group" aria-label="Filtrar por letra">
          {alphabet.map(item => (
            <button
              key={item}
              type="button"
              aria-pressed={letter === item}
              disabled={!brandDirectory.some(name => initial(name) === item)}
              onClick={() => {
                setLetter(item === letter ? null : item);
                setQuery("");
              }}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="press-directory">
          <details>
            <summary>Directorio de firmas</summary>
            <div>
              {brandDirectory.map(name => (
                <button
                  type="button"
                  key={name}
                  onClick={() => {
                    setQuery(name);
                    setLetter(null);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </details>
          {hasFilter && (
            <button type="button" onClick={clearFilters}>
              Limpiar filtros ×
            </button>
          )}
        </div>
        <div className="press-grid press-runway">
          {filteredBrands.map(item => (
            <Link className="press-story" href={`/runway/${runwaySlug(item)}`} key={item.id}>
              <div className="press-photo">
                {safeImageUrl(item.image) ? (
                  <img src={safeImageUrl(item.image)} loading="lazy" alt="" />
                ) : (
                  <span>LIGHT</span>
                )}
              </div>
              <div className="press-story-text">
                <small>{[item.city, item.season].filter(Boolean).join(" · ")}</small>
                <h3>{item.brand}</h3>
              </div>
            </Link>
          ))}
        </div>
        {loading ? (
          <StoryCardsSkeleton label="Cargando marcas" />
        ) : (
          !filteredBrands.length && <p>No encontramos ninguna firma.</p>
        )}
      </section>
      {!loading && <SponsorSlot area="runway" />}
    </FrontLayout>
  );
}
