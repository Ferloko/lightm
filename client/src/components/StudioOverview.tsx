import { ArrowUpRight, ChevronRight, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchPageViewSummary, type PageViewSummary } from "@/lib/analytics";
import type { EditorialArticle } from "@/lib/editorial";
import { utcTodayKey, type CalendarEvent } from "@/lib/calendar";

type Props = {
  articles: EditorialArticle[];
  events: CalendarEvent[];
  visits: Record<string, { views: number }> | null;
  statsError: boolean;
  open: (article: EditorialArticle) => void;
  showArticles: (status?: EditorialArticle["status"]) => void;
  showReports: () => void;
  showCalendar?: () => void;
  showStats: () => void;
  create: () => void;
};

const number = new Intl.NumberFormat("es-ES", { useGrouping: true });
const shortDate = (date: string) => {
  const value = new Date(date);
  return Number.isFinite(value.getTime())
    ? value.toLocaleDateString("es-ES", { day: "numeric", month: "short" }).replace(".", "")
    : "";
};
const publishedAt = (item: EditorialArticle) => item.publishedAt || item.updatedAt;

function StoryImage({ item }: { item: EditorialArticle }) {
  const [failed, setFailed] = useState(false);
  return item.image && !failed ? (
    <img src={item.image} alt="" onError={() => setFailed(true)} />
  ) : (
    <FileText size={22} />
  );
}

export default function StudioOverview({
  articles,
  events,
  visits,
  statsError,
  open,
  showArticles,
  showReports,
  showCalendar,
  showStats,
  create,
}: Props) {
  const [summary, setSummary] = useState<PageViewSummary | null>();
  useEffect(() => {
    let active = true;
    fetchPageViewSummary(30)
      .then(value => {
        if (active) setSummary(value);
      })
      .catch(() => {
        if (active) setSummary(null);
      });
    return () => {
      active = false;
    };
  }, []);
  const published = articles
    .filter(a => a.status === "published")
    .sort((a, b) => publishedAt(b).localeCompare(publishedAt(a)));
  const drafts = articles.filter(a => a.status === "draft").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const latest = published.find(a => a.isVisible);
  const top = published
    .map(item => ({ item, count: visits?.[item.id]?.views || 0 }))
    .filter(row => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const now = new Date().toISOString().slice(0, 16);
  const agenda = events
    .filter(e => (e.allDay ? (e.endAt || e.startAt).slice(0, 10) >= utcTodayKey() : (e.endAt || e.startAt) >= now))
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 3);
  const metrics = [
    {
      label: "Visitas hoy",
      value: summary ? number.format(summary.todayViews) : summary === null ? "—" : "…",
      action: showReports,
    },
    {
      label: "Visitas · 30 días",
      value: summary ? number.format(summary.views) : summary === null ? "—" : "…",
      action: showReports,
    },
    { label: "Publicados", value: published.length, action: () => showArticles("published") },
    { label: "Borradores", value: drafts.length, action: () => showArticles("draft") },
  ];
  return (
    <div className="studio-home">
      <div className="studio-metrics">
        {metrics.map(({ label, value, action }) => (
          <button key={label} onClick={action}>
            <span>{label}</span>
            <ArrowUpRight size={15} />
            <strong>{value}</strong>
          </button>
        ))}
      </div>
      {summary === null && <p role="status">No se pudieron cargar las visitas.</p>}
      <div className="studio-grid">
        <div>
          <section>
            <header>
              <h2>Última publicación</h2>
              <button onClick={() => showArticles()}>
                Ver artículos <ArrowUpRight size={14} />
              </button>
            </header>
            {latest ? (
              <button className="studio-lead" key={latest.id} onClick={() => open(latest)}>
                <StoryImage item={latest} />
                <span>
                  <small>
                    {latest.category} · {shortDate(publishedAt(latest))}
                  </small>
                  <strong>{latest.title || "Sin título"}</strong>
                  <span>Por {latest.author || "LIGHT"}</span>
                </span>
                <ArrowUpRight size={24} />
              </button>
            ) : (
              <button className="studio-empty" onClick={create}>
                Todavía no hay publicaciones visibles. Crear artículo ↗
              </button>
            )}
          </section>
          <section>
            <header>
              <h2>Más leídos</h2>
              <button onClick={showStats}>
                Estadísticas <ArrowUpRight size={14} />
              </button>
            </header>
            <div className="studio-caption">
              <span>Últimos 30 días</span>
              <span>Visitas</span>
            </div>
            {top.map(({ item, count }, i) => (
              <button className="studio-line studio-rank" key={item.id} onClick={() => open(item)}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <StoryImage item={item} />
                <strong>{item.title || "Sin título"}</strong>
                <b>{number.format(count)}</b>
              </button>
            ))}
            {!top.length && (
              <p className="studio-empty">
                {statsError
                  ? "Estadísticas no disponibles."
                  : published.length && !visits
                    ? "Cargando visitas…"
                    : "Aún no se registraron visitas en este periodo."}
              </p>
            )}
          </section>
        </div>
        <div>
          <section>
            <header>
              <h2>En edición</h2>
              <button onClick={() => showArticles("draft")}>
                Ver borradores <ArrowUpRight size={14} />
              </button>
            </header>
            {drafts.slice(0, 3).map(item => (
              <button className="studio-line studio-draft" key={item.id} onClick={() => open(item)}>
                <StoryImage item={item} />
                <span>
                  <small>
                    {item.category || "Artículo"} · {shortDate(item.updatedAt)}
                  </small>
                  <strong>{item.title || "Sin título"}</strong>
                  <span>{item.author || "LIGHT"}</span>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!drafts.length && <p className="studio-empty">No hay borradores pendientes.</p>}
          </section>
          {showCalendar && (
            <section>
              <header>
                <h2>Agenda</h2>
                <button onClick={showCalendar}>
                  Calendario <ArrowUpRight size={14} />
                </button>
              </header>
              {agenda.map(e => (
                <button className="studio-line studio-event" key={e.id} onClick={showCalendar}>
                  <time dateTime={e.startAt.slice(0, 10)}>
                    {e.startAt.slice(8, 10)}
                    <small>
                      {new Date(e.startAt.slice(0, 10) + "T12:00")
                        .toLocaleDateString("es-ES", { month: "short" })
                        .replace(".", "")}
                    </small>
                  </time>
                  <span>
                    <strong>{e.title}</strong>
                    <span>{e.allDay ? "Todo el día" : e.startAt.slice(11, 16) + " UTC"}</span>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
              {!agenda.length && <p className="studio-empty">Sin eventos próximos.</p>}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
