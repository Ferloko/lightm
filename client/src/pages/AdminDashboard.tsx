import { useConfirmation } from "@/components/creator/useConfirmation";
import { LocalDrafts } from "@/components/creator/History";
import StudioOverview from "@/components/StudioOverview";
import StudioArchive, { emptyFilters, filterArticles } from "@/components/StudioArchive";
import Audience from "@/components/Audience";
import AdsManager from "@/components/AdsManager";
import {
  ChartNoAxesCombined,
  ChartColumn,
  PanelsTopLeft,
  ArrowUpRight,
  Images,
  Menu,
  BookOpen,
  CalendarDays,
  Clock3,
  Compass,
  Eye,
  FileText,
  LayoutDashboard,
  LayoutList,
  LogOut,
  Mail,
  Megaphone,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldCheck,
  Target,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import ArticleDraftEditor from "@/components/ArticleDraftEditor";
import ArticleCategoryDialog from "@/components/ArticleCategoryDialog";
import RunwayManager from "@/components/RunwayManager";
import LivingManager from "@/components/LivingManager";
import { useLivingGuide } from "@/lib/living";
import ComingSoonManager from "@/components/ComingSoonManager";
import HomepageFeatureManager from "@/components/HomepageFeatureManager";
import CalendarBoard from "@/components/CalendarBoard";
import CampaignBoard from "@/components/CampaignBoard";
import PerformanceOverview, { type OverviewTarget } from "@/components/PerformanceOverview";
import MagazineManager from "@/components/MagazineManager";
import ArchivePlacementDialog from "@/components/ArchivePlacementDialog";
import ArticleDeletionRequestDialog from "@/components/ArticleDeletionRequestDialog";
import ArticleDeletionRequestsManager from "@/components/ArticleDeletionRequestsManager";
import MastheadManager from "@/components/MastheadManager";
import CommentsManager from "@/components/CommentsManager";
import TeamManager from "@/components/TeamManager";
import { fetchArticleDeletionRequests, type ArticleDeletionRequest } from "@/lib/articleDeletion";
import { campaignStatus, fetchCampaigns, sortCampaigns, type Campaign } from "@/lib/campaigns";
import { fetchCalendarEvents, type CalendarEvent } from "@/lib/calendar";
import {
  createArticle,
  deleteRemoteArticle,
  fetchRemoteArticles,
  getEditorialUser,
  resolveArticleSlug,
  saveRemoteArticle,
  type EditorialArticle,
  type EditorialUser,
} from "@/lib/editorial";
import {
  deleteNewsletterSubscriber,
  fetchNewsletterSubscriberCount,
  fetchNewsletterSubscribers,
  type NewsletterSubscriber,
} from "@/lib/newsletter";
import { fetchMagazineEditions, getMagazineEditions } from "@/lib/magazineCatalog";
import type { MagazineEdition } from "@/lib/magazines";
import { removeArchivePlacement, type ArchivePlacement } from "@/lib/archivePlacements";
import { publicationProblem } from "@/lib/pageBlocks";
import { fetchRemoteRunwayBrands, getRunwayBrands, type RunwayBrand } from "@/lib/runway";
import { isDemoMode, describeError, subscribeToTable, supabase } from "@/lib/supabase";
import { fetchMyPermissions, type DashboardPermissions, type DashboardSection } from "@/lib/team";
import { resetEditorialAccess } from "@/components/EditorialAccessLink";
import BannersManager from "@/components/BannersManager";
import CleanArticlePreview from "@/components/CleanArticlePreview";
import ArticleStatsPanel from "@/components/ArticleStatsPanel";
import { useArticleStats } from "@/lib/articleAnalytics";
import { isAutoReadingTime, resolveReadingTime } from "@/lib/readingTime";

function SubscribersView({
  subscribers,
  canEdit,
  onDelete,
}: {
  subscribers: NewsletterSubscriber[];
  canEdit: boolean;
  onDelete: (subscriber: NewsletterSubscriber) => void;
}) {
  return (
    <section className="admin-subscribers">
      <div className="admin-section-heading">
        <div>
          <p>Correspondencia LIGHT</p>
          <h2>Personas suscritas.</h2>
        </div>
        <span className="admin-section-count">{subscribers.length} registros</span>
      </div>
      <p className="admin-subscribers__intro">
        Consulta los correos que dejaron sus datos desde la página de inicio y la fecha en que se incorporaron a las
        novedades.
      </p>
      {subscribers.length ? (
        <div className="subscriber-table">
          <div className="subscriber-table__row subscriber-table__row--head">
            <span>Correo electrónico</span>
            <span>Fecha de alta</span>
            <span>Origen</span>
            {canEdit && <span />}
          </div>
          {subscribers.map(subscriber => (
            <div className="subscriber-table__row" key={subscriber.id}>
              <strong>
                <Mail size={14} />
                {subscriber.email}
              </strong>
              <span>
                {new Date(subscriber.subscribedAt).toLocaleDateString("es-ES", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <span>
                {subscriber.source === "home"
                  ? "Página de inicio"
                  : subscriber.source === "newsletter"
                    ? "Página Newsletter"
                    : subscriber.source}
              </span>
              {canEdit && (
                <button
                  className="subscriber-table__delete"
                  type="button"
                  onClick={() => onDelete(subscriber)}
                  aria-label={`Eliminar ${subscriber.email}`}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-empty admin-empty--subscribers">
          <Mail size={24} />
          <p className="eyebrow">Todavía no hay suscriptores</p>
          <h2>La lista empieza aquí.</h2>
        </div>
      )}
    </section>
  );
}

function ReadOnlyBanner() {
  return (
    <p className="admin-readonly-banner" role="status">
      <Eye size={14} /> Modo lectura: puedes ver este apartado, pero tu rol no puede editarlo. Un Owner puede
      cambiarlo en Equipo.
    </p>
  );
}

const tabTitles: Record<string, string> = {
  overview: "Resumen",
  reports: "Informes",
  audience: "Audiencia",
  pages: "Artículos",
  editions: "Ediciones",
  runway: "Runway",
  living: "Living",
  masthead: "Masthead",
  "homepage-feature": "Destacado",
  banners: "Banners",
  ads: "Anuncios",
  "coming-soon": "Próximamente",
  calendar: "Calendario",
  campaigns: "Campañas",
  subscribers: "Suscriptores",
  comments: "Comentarios",
  "deletion-requests": "Solicitudes de borrado",
  team: "Equipo y permisos",
};

export default function AdminDashboard() {
  const { ask, confirmation } = useConfirmation();
  const [, navigate] = useLocation();
  const [session, setCurrentSession] = useState<EditorialUser | null>(null);
  const [previewArticle, setPreviewArticle] = useState<EditorialArticle | null>(null);
  const [articles, setArticles] = useState<EditorialArticle[]>([]);
  const [activeTab, setActiveTab] = useState<
    DashboardSection | "audience" | "ads" | "reports" | "pages" | "editor"
  >("pages");
  const [permissions, setPermissions] = useState<DashboardPermissions | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Mobile drawer: closes on any section change (nav, sidebar campaigns, "Crear página") and with Escape.
  useEffect(() => {
    setMobileNavOpen(false);
  }, [activeTab]);
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<EditorialArticle | null>(null);
  const [notice, setNotice] = useState("");
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [campaignFocus, setCampaignFocus] = useState<{ id: string | null; nonce: number } | null>(null);
  const [magazineEditions, setMagazineEditions] = useState<MagazineEdition[]>(getMagazineEditions());
  const [placementArticle, setPlacementArticle] = useState<EditorialArticle | null>(null);
  const [deletionRequestArticle, setDeletionRequestArticle] = useState<EditorialArticle | null>(null);
  const [pendingDeletionIds, setPendingDeletionIds] = useState<Set<string>>(new Set());
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [runwayBrands, setRunwayBrands] = useState<RunwayBrand[]>(getRunwayBrands());
  const [livingGuide] = useLivingGuide();

  const loadArticles = useCallback(async () => {
    const remoteArticles = await fetchRemoteArticles();
    setArticles(remoteArticles.map(normalizeArticle));
  }, []);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const current = await getEditorialUser();
      if (!current) {
        navigate("/");
        return;
      }
      const access = await fetchMyPermissions(current.role);
      if (!active) return;
      setCurrentSession(current);
      setPermissions(access);
      if (access.overview.view) setActiveTab("overview");
      const can = (section: DashboardSection) => access[section].view;
      const safe = <T,>(promise: Promise<T>, fallback: T) =>
        promise.catch(error => {
          console.warn("[LIGHT]", describeError(error));
          return fallback;
        });
      const [
        remoteArticles,
        subscriberTotal,
        subscriberRows,
        nextCampaigns,
        nextEvents,
        deletionRequests,
        editions,
        brands,
      ] = await Promise.all([
        fetchRemoteArticles(),
        can("subscribers") || can("overview") ? safe(fetchNewsletterSubscriberCount(), 0) : Promise.resolve(0),
        can("subscribers") || can("overview")
          ? safe(fetchNewsletterSubscribers(), [] as NewsletterSubscriber[])
          : Promise.resolve([] as NewsletterSubscriber[]),
        can("campaigns") || can("overview")
          ? safe(fetchCampaigns(), [] as Campaign[])
          : Promise.resolve([] as Campaign[]),
        can("calendar") || can("overview")
          ? safe(fetchCalendarEvents(), [] as CalendarEvent[])
          : Promise.resolve([] as CalendarEvent[]),
        safe(fetchArticleDeletionRequests(), [] as ArticleDeletionRequest[]),
        safe(fetchMagazineEditions(), getMagazineEditions()),
        safe(fetchRemoteRunwayBrands(), getRunwayBrands()),
      ]);
      if (!active) return;
      setArticles(remoteArticles.map(normalizeArticle));
      setSubscriberCount(subscriberTotal);
      setSubscribers(subscriberRows);
      setCampaigns(nextCampaigns);
      setCalendarEvents(nextEvents);
      setMagazineEditions(editions);
      setRunwayBrands(brands);
      setPendingDeletionIds(
        new Set(
          deletionRequests
            .filter(request => request.status === "pending" && request.articleId)
            .map(request => request.articleId as string)
        )
      );
    };
    void load();
    // Live updates from the rest of the team.
    const unsubscribers = [
      subscribeToTable("articles", () => {
        void loadArticles();
      }),
      subscribeToTable("campaigns", () => {
        void fetchCampaigns()
          .then(setCampaigns)
          .catch(() => undefined);
      }),
      subscribeToTable("calendar_events", () => {
        void fetchCalendarEvents()
          .then(setCalendarEvents)
          .catch(() => undefined);
      }),
      subscribeToTable("runway_brands", () => {
        void fetchRemoteRunwayBrands().then(setRunwayBrands);
      }),
      subscribeToTable(
        "site_settings",
        () => {
          void fetchMagazineEditions()
            .then(setMagazineEditions)
            .catch(() => undefined);
        },
        "key=eq.public:magazine-editions"
      ),
    ];
    return () => {
      active = false;
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [navigate, loadArticles]);
  useEffect(() => {
    if (!isDemoMode || !session) return;
    const scheduled = articles
      .filter(a => a.scheduledAt)
      .map(a => Date.parse(a.scheduledAt!))
      .filter(Number.isFinite);
    if (!scheduled.length) return;
    const next = Math.min(...scheduled);
    const timer = window.setTimeout(
      () => {
        void loadArticles();
        window.dispatchEvent(new Event("light:editorial-updated"));
      },
      Math.min(2147483647, Math.max(0, next - Date.now()) + 20)
    );
    return () => clearTimeout(timer);
  }, [session, articles, loadArticles]);
  const published = useMemo(() => articles.filter(article => article.status === "published"), [articles]);
  const [filters, setFilters] = useState(emptyFilters);
  const [showStats, setShowStats] = useState(false);
  const visibleArticles = useMemo(() => filterArticles(articles, filters), [articles, filters]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab]);
  const [statsDays, setStatsDays] = useState(30);
  const { result: statsResult, loading: statsLoading } = useArticleStats(
    published,
    activeTab === "overview" ? 30 : statsDays,
    Boolean(permissions?.overview?.view) &&
      published.length > 0 &&
      (activeTab === "overview" || (activeTab === "pages" && showStats))
  );
  if (!session || !permissions)
    return (
      <div className="admin-loading" aria-busy="true">
        <span>LIGHT</span>
        <small>Cargando el estudio…</small>
      </div>
    );
  const can = (section: DashboardSection | "audience" | "ads" | "reports") =>
    permissions[
      section === "audience" || section === "reports" ? "overview" : section === "ads" ? "banners" : section
    ].view;
  const canEdit = (section: DashboardSection | "audience" | "ads" | "reports") =>
    permissions[
      section === "audience" || section === "reports" ? "overview" : section === "ads" ? "banners" : section
    ].edit;
  // Sin id de autor (demo) se trata como propio; un Staff Writer ve los borradores de Owner/Admin en solo lectura.
  const isMine = (article: EditorialArticle) => !article.authorId || !session.id || article.authorId === session.id;

  const showArticles = (status: EditorialArticle["status"] | "" = "", stats = false) => {
    setFilters({ ...emptyFilters, status });
    setShowStats(stats);
    setActiveTab("pages");
  };
  const beginArticle = () => {
    setMobileNavOpen(false);
    setCategoryDialogOpen(true);
  };
  const createArticleInCategory = (category: string) => {
    setCategoryDialogOpen(false);
    const article = normalizeArticle({
      ...createArticle(session.displayName),
      category,
      eyebrow: `${category} / HISTORIA`,
    });
    setEditing(article);
    setActiveTab("editor");
    setNotice("");
  };
  const openArticle = (article: EditorialArticle) => {
    setEditing(normalizeArticle(article));
    setActiveTab("editor");
    setNotice("");
  };
  const reviewArticle = (article: EditorialArticle) => {
    if (session.canPublish || (article.status === "draft" && isMine(article))) openArticle(article);
    else setPreviewArticle(article);
  };
  const update = (patch: Partial<EditorialArticle>) => {
    setNotice("");
    setEditing(current => (current ? { ...current, ...patch } : current));
  };
  const save = async (status: EditorialArticle["status"], scheduledAt?: string) => {
    if (saving) return;
    if (!editing?.title.trim()) {
      setNotice("Añade un título antes de guardar.");
      return;
    }
    if (session.canPublish && !editing.author.trim()) {
      setNotice("Escribe el nombre del autor antes de guardar.");
      return;
    }
    if (!session.canPublish && editing.status === "published") {
      setNotice("Solo Owner y Admin pueden editar un artículo ya publicado.");
      return;
    }
    if (scheduledAt && (!isDemoMode || !(Date.parse(scheduledAt) > Date.now()))) {
      setNotice("Elige una hora futura.");
      return;
    }
    if ((status === "published" || scheduledAt) && !session.canPublish) {
      setNotice("Solo Owner y Admin pueden publicar artículos.");
      return;
    }
    if (status === "published" || scheduledAt) {
      const problem = publicationProblem(editing.blocks);
      if (problem) {
        setNotice(problem);
        return;
      }
    }
    const wasPublished = Boolean(editing.publishedAt || editing.status === "published");
    const next = {
      ...editing,
      readingTime: resolveReadingTime(editing),
      readingTimeAuto: isAutoReadingTime(editing),
      slug: resolveArticleSlug(editing, wasPublished),
      status,
      scheduledAt,
      updatedAt: new Date().toISOString(),
    };
    try {
      setSaving(true);
      const saved = await saveRemoteArticle(next, editing.slug ? editing.updatedAt : undefined);
      if (!saved) {
        setNotice(status === "published" ? "No se pudo publicar el artículo." : "No se pudo guardar la edición.");
        return;
      }
      setArticles(current => [saved, ...current.filter(article => article.id !== saved.id)]);
      setEditing(saved);
      setNotice(
        scheduledAt
          ? "Publicación programada para " + new Date(scheduledAt).toLocaleString("es-ES")
          : supabase
            ? status === "published"
              ? `Artículo publicado en /historias/${saved.slug}.`
              : "Borrador guardado. Owner y Admin ya pueden verlo."
            : status === "published"
              ? "Artículo publicado en este navegador de demostración."
              : "Edición guardada en este navegador de demostración."
      );
    } catch (error) {
      setNotice(`No se pudo guardar: ${describeError(error)}`);
    } finally {
      setSaving(false);
    }
  };
  const remove = async (id: string) => {
    const target = articles.find(article => article.id === id);
    if (!target || !session.canPublish) return;
    if (!(await ask({
      title: "¿Eliminar este artículo?",
      excerpt: target.title || "Sin título",
      image: target.image,
      description: "Se eliminará definitivamente de LIGHT. Esta acción no se puede deshacer.",
      action: "Eliminar artículo",
      destructive: true,
    }))) return;
    try {
      await deleteRemoteArticle(id);
      void removeArchivePlacement(id).catch(() => undefined);
      setArticles(current => current.filter(article => article.id !== id));
      if (editing?.id === id) {
        setEditing(null);
        setActiveTab("pages");
      }
      setPendingDeletionIds(current => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
      setNotice("Artículo eliminado.");
    } catch (error) {
      setNotice(`No se pudo eliminar: ${describeError(error)}`);
    }
  };
  const updateArticleFlags = async (
    id: string,
    patch: Partial<Pick<EditorialArticle, "isVisible" | "isFeatured" | "featuredOrder">>
  ) => {
    const previous = articles;
    const changed = articles.find(article => article.id === id);
    if (!changed) return;
    const next = { ...changed, ...patch, updatedAt: new Date().toISOString() };
    setArticles(articles.map(article => (article.id === id ? next : article)));
    try {
      if (!(await saveRemoteArticle(next, changed.updatedAt))) throw new Error("Sesión no disponible.");
    } catch (error) {
      setArticles(previous);
      setNotice(`No se pudo actualizar “${changed.title || "Sin título"}”: ${describeError(error)}`);
    }
  };
  const removeSubscriber = async (subscriber: NewsletterSubscriber) => {
    if (!(await ask({
      title: "¿Eliminar esta suscripción?",
      excerpt: subscriber.email,
      description: "Esta dirección dejará de recibir la newsletter de LIGHT.",
      action: "Eliminar suscripción",
      destructive: true,
    }))) return;
    try {
      await deleteNewsletterSubscriber(subscriber.id);
      setSubscribers(current => current.filter(item => item.id !== subscriber.id));
      setSubscriberCount(count => Math.max(0, count - 1));
    } catch (error) {
      setNotice(`No se pudo eliminar: ${describeError(error)}`);
    }
  };
  const navButton = (
    section: DashboardSection | "audience" | "ads" | "reports" | "pages",
    label: string,
    icon: React.ReactNode,
    badge?: React.ReactNode
  ) => (
    <button
      key={section}
      title={label}
      aria-label={label}
      aria-current={activeTab === section ? "page" : undefined}
      className={activeTab === section ? "is-active" : ""}
      onClick={() => {
        if (section === "pages") showArticles();
        else setActiveTab(section);
        setMobileNavOpen(false);
      }}
    >
      {icon}
      <span>{label}</span>
      {badge !== undefined && <b>{badge}</b>}
    </button>
  );

  // Sidebar groups up to three campaigns: active ones first, then the next scheduled ones.
  const sidebarCampaigns = sortCampaigns(campaigns.filter(campaign => campaignStatus(campaign) !== "ended"));
  const sidebarActiveCount = sidebarCampaigns.filter(campaign => campaignStatus(campaign) === "active").length;
  const openCampaign = (campaign: Campaign | null) => {
    if (!can("campaigns")) return;
    setCampaignFocus({ id: campaign?.id ?? null, nonce: Date.now() });
    setActiveTab("campaigns");
  };
  const overviewTargets: Record<OverviewTarget, DashboardSection | "pages"> = {
    campaigns: "campaigns",
    subscribers: "subscribers",
    calendar: "calendar",
    pages: "pages",
  };
  const canOpen = (target: OverviewTarget) => target === "pages" || can(target);
  const formatSidebarDate = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString("es-ES", { day: "2-digit", month: "short" }).replace(".", "");
  const onPlacementSaved = (placement: ArchivePlacement) => {
    if (!placementArticle) return;
    const active =
      placement.spotlight ||
      placement.mustRead ||
      placement.latest ||
      placement.homeHero ||
      placement.homeFeature ||
      placement.homeSelection;
    void updateArticleFlags(placementArticle.id, { isFeatured: active, featuredOrder: placement.order });
  };
  // While writing, the only in-app exit is the editor's guarded Back action.
  if (activeTab === "editor") {
    if (!editing) return null;
    return (
      <div className="admin-shell studio-editor">
        <main className="admin-main">
          <ArticleDraftEditor
            article={editing}
            user={session.id || "demo"}
            canPublish={session.canPublish}
            notice={notice}
            onChange={update}
            saving={saving}
            onSave={() => save(editing.status)}
            onPublish={date => save(date ? "draft" : "published", date)}
            onWithdraw={() => save("draft")}
            onBack={() => {
              setActiveTab("pages");
              setNotice("");
            }}
          />
        </main>
      </div>
    );
  }
  return (
    <div
      className={`admin-shell studio${sidebarCollapsed ? " admin-shell--collapsed" : ""}${mobileNavOpen ? " admin-shell--nav-open" : ""}`}
    >
      {confirmation}
      <div className="admin-mobilebar">
        <button
          type="button"
          className="admin-mobilebar__menu"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Abrir navegación"
          aria-expanded={mobileNavOpen}
        >
          <Menu size={19} />
        </button>
        <Link className="admin-mobilebar__brand" href="/">
          LIGHT <small>Studio</small>
        </Link>
        <span className="admin-mobilebar__section">{tabTitles[activeTab]}</span>
      </div>
      <button
        type="button"
        className="admin-mobile-scrim"
        aria-label="Cerrar navegación"
        onClick={() => setMobileNavOpen(false)}
        tabIndex={mobileNavOpen ? 0 : -1}
      />
      <aside className="admin-sidebar">
        <div className="admin-sidebar__top">
          <Link className="admin-brand" href="/" aria-label="LIGHT Studio">
            <img className="studio-monogram" src="/icon-192.png" alt="" width={36} height={36} />
            <span>LIGHT</span>
            <small>Studio</small>
          </Link>
          <button
            className="admin-collapse"
            type="button"
            onClick={() => setSidebarCollapsed(value => !value)}
            aria-label={sidebarCollapsed ? "Expandir menú" : "Colapsar menú"}
            aria-expanded={!sidebarCollapsed}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>
        <div className="admin-user">
          <span className="admin-avatar">{session.displayName.slice(0, 1)}</span>
          <div>
            <strong>{session.displayName}</strong>
            <small>{isDemoMode ? "Demostración" : session.role}</small>
          </div>
        </div>
        <nav aria-label="Secciones del estudio" className="admin-nav">
          {(can("overview") || can("calendar")) && <p className="admin-nav-label">General</p>}
          {can("overview") && navButton("overview", "Resumen", <LayoutDashboard size={16} />)}
          {can("calendar") && navButton("calendar", "Calendario", <CalendarDays size={16} />)}
          <p className="admin-nav-label">Editorial</p>
          {navButton("pages", "Artículos", <LayoutList size={16} />, articles.length)}
          {can("editions") && navButton("editions", "Ediciones", <BookOpen size={16} />, magazineEditions.length)}
          {can("runway") && navButton("runway", "Runway", <Target size={16} />, runwayBrands.length)}
          {can("living") && navButton("living", "Living", <Compass size={16} />, livingGuide.items.length)}
          {can("masthead") && navButton("masthead", "Masthead", <Users size={16} />)}
          {can("homepage-feature") && navButton("homepage-feature", "Destacado", <ArrowUpRight size={16} />)}
          {(can("audience") || can("subscribers") || can("comments")) && (
            <p className="admin-nav-label">Comunidad</p>
          )}
          {can("audience") && navButton("audience", "Audiencia", <ChartColumn size={16} />)}
          {can("subscribers") && navButton("subscribers", "Suscriptores", <Mail size={16} />, subscriberCount)}
          {can("comments") && navButton("comments", "Comentarios", <MessageSquareText size={16} />)}
          {(can("ads") || can("campaigns") || can("reports")) && <p className="admin-nav-label">Comercial</p>}
          {can("ads") && navButton("ads", "Anuncios", <PanelsTopLeft size={16} />)}
          {can("campaigns") && navButton("campaigns", "Campañas", <Megaphone size={16} />, campaigns.length)}
          {can("banners") && navButton("banners", "Banners", <Images size={16} />)}
          {can("reports") && navButton("reports", "Informes", <ChartNoAxesCombined size={16} />)}
          {(can("team") || can("deletion-requests") || can("coming-soon")) && (
            <p className="admin-nav-label">Administración</p>
          )}
          {can("team") && navButton("team", "Equipo", <ShieldCheck size={16} />)}
          {can("deletion-requests") &&
            navButton(
              "deletion-requests",
              "Solicitudes",
              <Trash2 size={16} />,
              pendingDeletionIds.size || undefined
            )}
          {can("coming-soon") && navButton("coming-soon", "Próximamente", <Clock3 size={16} />)}
        </nav>
        {sidebarCampaigns.length > 0 && (
          <div className="admin-sidebar__campaigns">
            <small>
              {sidebarActiveCount === 1
                ? "Campaña activa"
                : sidebarActiveCount > 1
                  ? `${sidebarActiveCount} campañas activas`
                  : "Próximas campañas"}
            </small>
            {sidebarCampaigns.slice(0, 3).map(campaign => {
              const status = campaignStatus(campaign);
              return (
                <button
                  type="button"
                  key={campaign.id}
                  className={`admin-sidebar__campaign admin-sidebar__campaign--${campaign.color}${status === "scheduled" ? " is-scheduled" : ""}`}
                  onClick={() => openCampaign(campaign)}
                  title={can("campaigns") ? `Abrir “${campaign.name}”` : campaign.name}
                >
                  <strong>{campaign.name}</strong>
                  <span>
                    <i /> {status === "scheduled" ? "Empieza" : "Hasta"}{" "}
                    {formatSidebarDate(status === "scheduled" ? campaign.startDate : campaign.endDate)}
                  </span>
                </button>
              );
            })}
            {sidebarCampaigns.length > 3 && can("campaigns") && (
              <button
                type="button"
                className="admin-sidebar__campaigns-more"
                onClick={() => setActiveTab("campaigns")}
              >
                +{sidebarCampaigns.length - 3} más
              </button>
            )}
          </div>
        )}
        <button
          className="admin-logout"
          onClick={() => {
            try {
              localStorage.removeItem("light.demo.editorial-auth");
            } catch {
              /* ignore */
            }
            const done = () => {
              resetEditorialAccess();
              navigate("/");
            };
            if (supabase) void supabase.auth.signOut().finally(done);
            else done();
          }}
        >
          <LogOut size={15} />
          <span>Salir</span>
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="eyebrow">
              {isDemoMode ? "LIGHT Studio · Prueba" : "LIGHT Studio"}
              <span className="studio-date">
                {" "}
                · {new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}
              </span>
            </p>
            <h1>{tabTitles[activeTab]}</h1>
          </div>
          <div className="studio-actions">
            <Link href="/" className="admin-back">
              Ver revista <ArrowUpRight size={15} />
            </Link>
            <button className="admin-primary" onClick={beginArticle}>
              <Plus size={17} />
              Crear artículo
            </button>
          </div>
        </header>
        {activeTab !== "pages" && !can(activeTab) && (
          <p className="admin-notice">No tienes acceso a este apartado.</p>
        )}
        {activeTab !== "pages" && activeTab !== "team" && can(activeTab) && !canEdit(activeTab) && (
          <ReadOnlyBanner />
        )}
        {activeTab === "audience" && can("audience") && <Audience />}
        {activeTab === "overview" && can("overview") && (
          <StudioOverview
            articles={articles}
            events={calendarEvents}
            visits={!statsLoading && statsResult?.status === "ok" ? statsResult.stats : null}
            statsError={!!statsResult && statsResult.status !== "ok"}
            open={reviewArticle}
            showArticles={showArticles}
            showReports={() => setActiveTab("reports")}
            showStats={() => {
              setStatsDays(30);
              showArticles("", true);
            }}
            showCalendar={can("calendar") ? () => setActiveTab("calendar") : undefined}
            create={beginArticle}
          />
        )}
        {activeTab === "reports" && can("reports") && (
          <PerformanceOverview
            canEditSocial={session.canPublish}
            editorName={session.displayName}
            articles={articles}
            subscriberCount={subscriberCount}
            subscribers={subscribers}
            campaigns={campaigns}
            calendarEvents={calendarEvents}
            canOpen={canOpen}
            onNavigate={target => (target === "pages" ? showArticles() : setActiveTab(overviewTargets[target]))}
            onOpenCampaign={openCampaign}
            onOpenArticle={reviewArticle}
            onNew={beginArticle}
          />
        )}
        {activeTab === "campaigns" && can("campaigns") && (
          <CampaignBoard
            campaigns={campaigns}
            onChange={setCampaigns}
            readOnly={!canEdit("campaigns")}
            focus={campaignFocus}
            onFocusHandled={() => setCampaignFocus(null)}
          />
        )}
        {activeTab === "calendar" && can("calendar") && (
          <CalendarBoard
            readOnly={!canEdit("calendar")}
            events={calendarEvents}
            onEventsChange={setCalendarEvents}
            campaigns={campaigns}
            onOpenCampaign={can("campaigns") ? openCampaign : undefined}
          />
        )}
        {activeTab === "subscribers" && can("subscribers") && (
          <SubscribersView
            subscribers={subscribers}
            canEdit={canEdit("subscribers")}
            onDelete={subscriber => void removeSubscriber(subscriber)}
          />
        )}
        {activeTab === "comments" && can("comments") && <CommentsManager canDelete={canEdit("comments")} />}
        {activeTab === "team" && can("team") && (
          <TeamManager
            canEdit={canEdit("team")}
            currentUserId={session.id || null}
            isOwner={session.role === "Owner"}
          />
        )}
        {activeTab === "deletion-requests" && can("deletion-requests") && (
          <ArticleDeletionRequestsManager
            canResolve={session.canPublish && canEdit("deletion-requests")}
            onArticleDeleted={id => {
              setArticles(current => current.filter(article => article.id !== id));
              setPendingDeletionIds(current => {
                const next = new Set(current);
                next.delete(id);
                return next;
              });
            }}
          />
        )}
        {activeTab === "editions" && can("editions") && (
          <MagazineManager
            editions={magazineEditions}
            onChange={setMagazineEditions}
            readOnly={!canEdit("editions")}
          />
        )}
        {activeTab === "runway" && can("runway") && (
          <RunwayManager brands={runwayBrands} onChange={setRunwayBrands} readOnly={!canEdit("runway")} />
        )}
        {activeTab === "living" && can("living") && <LivingManager readOnly={!canEdit("living")} />}
        {activeTab === "masthead" && can("masthead") && (
          <MastheadManager authors={articles.map(article => article.author)} readOnly={!canEdit("masthead")} />
        )}
        {activeTab === "homepage-feature" && can("homepage-feature") && (
          <HomepageFeatureManager
            readOnly={!canEdit("homepage-feature")}
            onPlace={session.canPublish && canEdit("homepage-feature") ? setPlacementArticle : undefined}
          />
        )}
        {activeTab === "ads" && can("ads") && <AdsManager readOnly={!canEdit("ads")} />}
        {activeTab === "banners" && can("banners") && <BannersManager readOnly={!canEdit("banners")} />}
        {activeTab === "coming-soon" && can("coming-soon") && (
          <ComingSoonManager readOnly={!canEdit("coming-soon")} />
        )}
        {activeTab === "pages" && (
          <section className="admin-articles">
            {can("overview") && (
              <div className="studio-tabs">
                <button aria-pressed={!showStats} onClick={() => setShowStats(false)}>
                  Artículos
                </button>
                <button aria-pressed={showStats} onClick={() => setShowStats(true)}>
                  Estadísticas
                </button>
              </div>
            )}
            {notice && (
              <p className="admin-notice" role="status">
                {notice}
              </p>
            )}
            {can("overview") && showStats ? (
              published.length > 0 ? (
                <ArticleStatsPanel
                  articles={published}
                  result={statsResult}
                  loading={statsLoading}
                  days={statsDays}
                  onDaysChange={setStatsDays}
                />
              ) : (
                <p className="studio-empty">Todavía no hay artículos publicados.</p>
              )
            ) : (
              <>
                <LocalDrafts user={session.id || "demo"} saved={articles} resume={openArticle} />
                <StudioArchive
                  articles={articles}
                  count={visibleArticles.length}
                  filters={filters}
                  change={setFilters}
                />
                {articles.length === 0 ? (
                  <div className="admin-empty">
                    <FileText size={24} />
                    <p className="eyebrow">Todavía no hay artículos</p>
                    <h2>Crea tu primer artículo.</h2>
                    <button className="admin-primary" onClick={beginArticle}>
                      Abrir borrador <ArrowUpRight size={15} />
                    </button>
                  </div>
                ) : (
                  <div className="admin-article-list">
                    {visibleArticles.map(article => (
                      <article className="admin-page-row" key={article.id}>
                        <div className="studio-thumbnail">
                          {article.image ? (
                            <img loading="lazy" src={article.image} alt="" />
                          ) : (
                            <FileText size={20} />
                          )}
                        </div>
                        <div className="admin-page-row__copy">
                          <div className="studio-meta">
                            <span className={`status-pill status-pill--${article.status}`}>
                              {article.scheduledAt
                                ? "Programado · " + new Date(article.scheduledAt).toLocaleString("es-ES")
                                : article.status === "published"
                                  ? "Publicado"
                                  : "Borrador"}
                            </span>
                            {article.category}
                            {!article.isVisible && " · Oculto"}
                            {article.isFeatured && " · Destacado"}
                          </div>
                          <h2>{article.title || "Sin título"}</h2>
                          <small>
                            Por {article.author || "LIGHT"} ·{" "}
                            {new Date(article.updatedAt).toLocaleDateString("es-ES", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </small>
                        </div>
                        <div className="admin-article-actions">
                          {article.status === "published" && (
                            <a
                              className="admin-article-actions__link"
                              href={`/historias/${article.slug || article.id}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Abrir artículo publicado"
                            >
                              <ArrowUpRight size={14} />
                            </a>
                          )}
                          {session.canPublish && canEdit("homepage-feature") && (
                            <button onClick={() => setPlacementArticle(article)}>
                              <Target size={14} /> {article.isFeatured ? "Editar destacada" : "Destacar"}
                            </button>
                          )}
                          {session.canPublish && (
                            <button
                              onClick={() => void updateArticleFlags(article.id, { isVisible: !article.isVisible })}
                            >
                              {article.isVisible ? "Ocultar" : "Mostrar"}
                            </button>
                          )}
                          {session.canPublish || (article.status === "draft" && isMine(article)) ? (
                            <button onClick={() => openArticle(article)}>
                              <FileText size={14} /> Editar
                            </button>
                          ) : (
                            <button onClick={() => setPreviewArticle(article)} title="Solo lectura">
                              <Eye size={14} /> Ver
                            </button>
                          )}
                          {session.canPublish ? (
                            pendingDeletionIds.has(article.id) && article.status === "draft" ? (
                              <button
                                onClick={() => setActiveTab("deletion-requests")}
                                aria-label="Revisar solicitud de borrado"
                              >
                                <Clock3 size={14} /> Revisar solicitud
                              </button>
                            ) : (
                              <button onClick={() => void remove(article.id)} aria-label="Eliminar artículo">
                                <Trash2 size={15} />
                              </button>
                            )
                          ) : article.status === "draft" && isMine(article) ? (
                            <button
                              onClick={() => setDeletionRequestArticle(article)}
                              disabled={pendingDeletionIds.has(article.id)}
                              title={
                                pendingDeletionIds.has(article.id)
                                  ? "Solicitud pendiente"
                                  : "Solicitar borrado del borrador"
                              }
                              aria-label={
                                pendingDeletionIds.has(article.id)
                                  ? "Solicitud de borrado pendiente"
                                  : "Solicitar borrado del borrador"
                              }
                            >
                              {pendingDeletionIds.has(article.id) ? <Clock3 size={15} /> : <Trash2 size={15} />}
                              {pendingDeletionIds.has(article.id) && <span>Solicitado</span>}
                            </button>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>
      {categoryDialogOpen && (
        <ArticleCategoryDialog onClose={() => setCategoryDialogOpen(false)} onCreate={createArticleInCategory} />
      )}
      {previewArticle && <CleanArticlePreview article={previewArticle} onClose={() => setPreviewArticle(null)} />}
      {placementArticle && (
        <ArchivePlacementDialog
          article={placementArticle}
          onClose={() => setPlacementArticle(null)}
          onSaved={onPlacementSaved}
        />
      )}
      {deletionRequestArticle && (
        <ArticleDeletionRequestDialog
          article={deletionRequestArticle}
          onClose={() => setDeletionRequestArticle(null)}
          onSubmitted={(request: ArticleDeletionRequest) => {
            const articleId = request.articleId || deletionRequestArticle.id;
            setPendingDeletionIds(current => new Set([...current, articleId]));
            setDeletionRequestArticle(null);
            setNotice("Solicitud enviada a Owner/Admin.");
          }}
        />
      )}
    </div>
  );
}

function normalizeArticle(article: EditorialArticle): EditorialArticle {
  return {
    ...article,
    eyebrow: article.eyebrow || `${article.category || "Moda"} / PORTADA`,
    lead: article.lead || "",
    readingTime: article.readingTime || "",
    date: article.date || new Date().toISOString().slice(0, 10),
    imageCaption: article.imageCaption || "",
    isVisible: article.isVisible !== false,
    isFeatured: article.isFeatured === true,
    featuredOrder: article.featuredOrder ?? 99,
    blocks: article.blocks ?? [],
  };
}
