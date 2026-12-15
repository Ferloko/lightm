import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Menu, Search } from "lucide-react";
import { Link } from "wouter";
import { originalStory } from "@shared/storyMetadata";
import SiteMenuOverlay from "@/components/SiteMenuOverlay";
import EditorialAccessLink from "@/components/EditorialAccessLink";
import { SiteFooter } from "@/components/EditorialPageLayout";
import { fetchPublishedArticleSummaries, type EditorialArticle } from "@/lib/editorial";
import { useArchivePlacements } from "@/lib/archivePlacements";
import { subscribeToTable } from "@/lib/supabase";
import { safeHref, safeImageUrl } from "@/lib/utils";
import { subscribeToNewsletter } from "@/lib/newsletter";
import { useHomepageVoices } from "@/lib/homepageVoices";
import { useHomepageFeature } from "@/lib/homepageContent";
import { useMagazineEditions } from "@/lib/magazineCatalog";
import { homeLayout, homeSections } from "@/lib/homeLayout";
import "@/styles/home.css";


const storyHref = (article: EditorialArticle) => `/historias/${article.slug || article.id}`;

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  return <>
    <header className="front-mast">
      <button type="button" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}><Menu size={24} strokeWidth={1.6} /></button>
      <Link href="/" aria-label="LIGHT inicio" className="front-logo">LIGHT</Link>
      <div><EditorialAccessLink /><button type="button" aria-label="Buscar" onClick={() => window.dispatchEvent(new Event("light:open-search"))}><Search size={22} strokeWidth={1.7} /></button></div>
    </header>
    <nav className="front-nav" aria-label="Navegación principal">
      <a href="#seleccion">Lo último</a>
      {homeSections.map(label => <Link key={label} href={`/${label.toLowerCase()}`}>{label}</Link>)}
      <Link href="/sobre-moda">La revista</Link>
      <Link href="/archivo">Archivo</Link>
    </nav>
    {menuOpen && <SiteMenuOverlay onClose={() => setMenuOpen(false)} />}
  </>;
}

function Cover({ article }: { article: EditorialArticle }) {
  const image = safeImageUrl(article.image) || "/images/GTA51.webp";
  return <Link href={storyHref(article)} className="front-cover" data-article-source="home_hero">
    <div className="front-cover__visual"><img src={image} alt="" fetchPriority="high" /></div>
    <div className="front-cover__copy">
      <img className="front-cover__wash" src={image} alt="" />
      <div>
        <span>{article.category}</span>
        <h1>{article.title}</h1>
        {(article.excerpt || article.lead) && <p>{article.excerpt || article.lead}</p>}
        <span className="front-read">Leer historia <ArrowUpRight size={16} /></span>
      </div>
    </div>
  </Link>;
}

function Newsletter({ bottom = false, subscribed, onSuccess }: {
  bottom?: boolean; subscribed: boolean; onSuccess: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const email = String(new FormData(event.currentTarget).get("email") || "");
    setError(false);
    setSending(true);
    try {
      const result = await subscribeToNewsletter(email);
      if (result.ok) onSuccess();
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  };
  return <section className="front-letter" id={bottom ? "suscripcion" : "newsletter"}>
    {subscribed ? <h2 role="status">Gracias por suscribirte a LIGHT.</h2> : <>
      <h2>Lo mejor de LIGHT en tu correo</h2>
      <form onSubmit={submit}>
        <input name="email" aria-label="Tu correo electrónico" placeholder="Tu correo electrónico" type="email" autoComplete="email" required />
        <button type="submit" disabled={sending}>{sending ? "Enviando…" : "Suscribirme"}</button>
      </form>
      {error && <p role="alert">No pudimos guardar tu suscripción. Inténtalo de nuevo.</p>}
      <p>Recibe nuestra selección semanal de moda, belleza y cultura.</p>
      <Link href="/privacidad">Política de privacidad</Link>
    </>}
  </section>;
}

function StoryCard({ article }: { article: EditorialArticle }) {
  const title = article.title || "Sin título";
  return <article className="front-story">
    <Link href={storyHref(article)} className="story-card__image-wrap" aria-label={`Leer “${title}”`}>
      {article.image ? <img className="story-card__image" src={article.image} alt="" loading="lazy" /> :
        <span className="story-card__image story-card__image--empty">LIGHT</span>}
      <span className="image-hover-overlay" aria-hidden="true">
        <strong>{title}</strong>
        <small>Leer historia <ArrowUpRight size={14} /></small>
      </span>
    </Link>
    <div>
      <p>{article.category}</p>
      <h3><Link href={storyHref(article)}>{title}</Link></h3>
    </div>
  </article>;
}

function Latest({ lead, stories }: { lead?: EditorialArticle; stories: EditorialArticle[] }) {
  const [feature] = useHomepageFeature();
  const href = safeHref(feature.ctaHref) || (lead ? storyHref(lead) : originalStory.path);
  const title = lead?.title || feature.title;
  const summary = lead?.excerpt || lead?.lead || (!lead && feature.excerpt);
  const image = safeImageUrl(lead?.image || feature.image);
  const content = <>
    {image && <img src={image} alt="" loading="lazy" />}
    <div className="front-lead__body">
      <h3>{title}</h3>
      {summary && <p>{summary}</p>}
      {(!lead || feature.updatedAt) && feature.asideQuote && <blockquote>“{feature.asideQuote}”</blockquote>}
      <small>{[lead?.author || feature.author, lead?.readingTime || feature.readingTime].filter(Boolean).join(" · ")}</small>
      <div><span>{lead?.category || feature.eyebrow}</span><span className="front-read">{feature.ctaLabel || "Leer historia"} <ArrowUpRight size={15} /></span></div>
    </div>
  </>;
  return <section className="front-block" id="seleccion">
    <div className="front-heading"><h2>Lo último</h2><Link href="/archivo">Ver archivo <ArrowUpRight size={16} /></Link></div>
    <div className="front-latest" data-count={stories.length}>
      {href.startsWith("/") ?
        <Link className="front-lead" data-article-source="home_feature" href={href}>{content}</Link> :
        <a className="front-lead" data-article-source="home_feature" href={href} target="_blank" rel="noreferrer">{content}</a>}
      {stories.length > 0 && <div className="front-pairs">
        {stories.map(article => <StoryCard key={article.id} article={article} />)}
      </div>}
    </div>
  </section>;
}

function Issues() {
  const [catalog, loading] = useMagazineEditions();
  const rail = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState({ left: false, right: false });
  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const update = () => setArrows({ left: list.scrollLeft > 1, right: list.scrollLeft + list.clientWidth < list.scrollWidth - 1 });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update);
    update();
    return () => { observer.disconnect(); list.removeEventListener("scroll", update); };
  }, [catalog, loading]);
  const scroll = (direction: number) => {
    const list = rail.current;
    if (list) list.scrollBy({ left: direction * list.clientWidth * 0.8, behavior: "smooth" });
  };
  if (loading || !catalog.length) return null;
  return <section className="front-block front-issues" id="ediciones">
    <div className="front-heading">
      <h2>La revista</h2>
      {(arrows.left || arrows.right) && <div>
        <button type="button" aria-label="Desplazar a la izquierda" disabled={!arrows.left} onClick={() => scroll(-1)}><ArrowLeft size={20} /></button>
        <button type="button" aria-label="Desplazar a la derecha" disabled={!arrows.right} onClick={() => scroll(1)}><ArrowRight size={20} /></button>
      </div>}
    </div>
    <div className="front-shelf" ref={rail} data-count={catalog.length}>
      {[...catalog].reverse().map(issue => <Link key={issue.number} href={`/revista/${issue.number}`}>
        {issue.coverImage ? <img src={issue.coverImage} alt="" loading="lazy" /> : <span>LIGHT</span>}
        <h3>{issue.title}</h3>
        <p>{issue.date}</p>
      </Link>)}
    </div>
    <Link className="front-catalog" href="/sobre-moda">Ver todas las ediciones</Link>
  </section>;
}

function Voices() {
  const [voices] = useHomepageVoices();
  const href = safeHref(voices.ctaHref) || "/sobre-moda";
  return <section id="revista" className="front-block front-voices">
    {voices.image && <img loading="lazy" src={voices.image} alt={voices.imageAlt} />}
    <div>
      <small>{voices.label}</small>
      <h2>{voices.title} <em>{voices.titleEmphasis}</em></h2>
      {voices.quote && <blockquote>“{voices.quote}” {voices.quoteAuthor && <cite>— {voices.quoteAuthor}</cite>}</blockquote>}
    </div>
    <div>
      <small>{voices.sideEyebrow}</small>
      <h3>{voices.sideTitle}</h3>
      <p>{voices.sideText}</p>
      {voices.ctaLabel && <a className="front-read" href={href}>{voices.ctaLabel} <ArrowUpRight size={16} /></a>}
    </div>
  </section>;
}

export default function Home() {
  const [articles, setArticles] = useState<EditorialArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribed, setSubscribed] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [placements, placing] = useArchivePlacements();

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await fetchPublishedArticleSummaries();
        if (active) setArticles(result);
      } catch (error) {
        console.warn("[LIGHT] No se pudo actualizar la portada", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    const unsubscribe = subscribeToTable("articles", refresh);
    window.addEventListener("light:editorial-updated", refresh);
    return () => { active = false; unsubscribe(); window.removeEventListener("light:editorial-updated", refresh); };
  }, []);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { hero, lead, stories, categories } = homeLayout(articles, placements);
  const newsletter = { subscribed, onSuccess: () => setSubscribed(true) };
  const busy = loading || placing;
  return <div className="site-shell home-page front">
    <Header />
    <main id="top" className="front-main">
      {busy ? <div className="front-cover sk" aria-label="Cargando portada" aria-busy="true" /> :
        hero && <Cover article={hero} />}
      <Newsletter {...newsletter} />
      {!busy && <Latest lead={lead} stories={stories} />}
      <Issues />
      {categories.map(({ label, stories }, index) => <div key={label}>
        <section className="front-block front-category" id={label.toLowerCase()}>
          <div className="front-heading"><h2>{label}</h2><Link href={`/${label.toLowerCase()}`}>Ver sección <ArrowUpRight size={16} /></Link></div>
          <div className="front-row">{stories.map(article => <StoryCard key={article.id} article={article} />)}</div>
        </section>
        {index === Math.min(1, categories.length - 1) && <Voices />}
      </div>)}
      {!categories.length && !busy && <Voices />}
      <Newsletter bottom {...newsletter} />
    </main>
    <SiteFooter />
    <button className={`home-back-to-top ${showBackToTop ? "is-visible" : ""}`} type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Volver arriba" tabIndex={showBackToTop ? 0 : -1}>
      <ArrowUp size={16} />
    </button>
  </div>;
}
