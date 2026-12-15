import { originalStory } from "@shared/storyMetadata";
import SiteMenuOverlay from "@/components/SiteMenuOverlay";
import FollowLinks from "@/components/FollowLinks";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Mail,
  Menu,
  Search,
  X,
  } from "lucide-react";
import { Link } from "wouter";
import { fetchPublishedArticleSummaries, type EditorialArticle } from "@/lib/editorial";
import { useArchivePlacements } from "@/lib/archivePlacements";
import { subscribeToTable } from "@/lib/supabase";
import { safeHref } from "@/lib/utils";
import { subscribeToNewsletter } from "@/lib/newsletter";
import { useHomepageVoices } from "@/lib/homepageVoices";
import { getHomepageFeature, useHomepageFeature, type HomepageFeatureContent } from "@/lib/homepageContent";
import EditorialAccessLink from "@/components/EditorialAccessLink";

const images = {
  hero: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=90",
  silhouette: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=90",
  portrait: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1100&q=90",
  beauty: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1100&q=90",
  culture: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=90",
  minimal: "/images/GTA51.webp",
  detail: "https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=1000&q=90",
};

const navItems = ["Moda", "Belleza", "Eventos", "Living", "Runway"];

function SectionLabel({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <span className={`section-label ${light ? "section-label--light" : ""}`}>
      <span className="section-label__line" />
      {children}
    </span>
  );
}

function StoryLink({ children, href = originalStory.path }: { children: React.ReactNode; href?: string }) {
  const external = /^https?:\/\//i.test(href);
  const content = <>{children}<ArrowUpRight size={16} strokeWidth={1.5} /></>;
  return external ? <a className="story-link" href={href} target="_blank" rel="noreferrer">{content}</a> : <Link className="story-link" href={href}>{content}</Link>;
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterError, setNewsletterError] = useState("");
  const [publishedArticles, setPublishedArticles] = useState<EditorialArticle[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [homepageHeroArticle, setHomepageHeroArticle] = useState<EditorialArticle | null>(null);
  const [homepageFeatureArticle, setHomepageFeatureArticle] = useState<EditorialArticle | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [homepageFeatureContent, setHomepageFeatureContent] = useState<HomepageFeatureContent>(getHomepageFeature());
  const heroSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // El contenido editorial ya no se lee del navegador: Supabase es la única fuente.
    localStorage.removeItem("moda.editorial.articles");
    localStorage.removeItem("moda.editorial.deleted");
  }, []);

  useEffect(() => {
    const section = heroSectionRef.current;
    if (!section) return;
    let frame = 0;
    const updateScrollParallax = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      const distance = window.innerHeight / 2 - (bounds.top + bounds.height / 2);
      const offset = Math.max(-28, Math.min(28, distance * 0.075));
      section.style.setProperty("--hero-parallax", `${offset}px`);
      section.style.setProperty("--hero-copy-parallax", `${offset * -0.28}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(updateScrollParallax);
    };
    const onPointerMove = (event: PointerEvent) => {
      const bounds = section.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      section.style.setProperty("--hero-pointer-x", `${Math.max(-1, Math.min(1, x)) * 8}px`);
      section.style.setProperty("--hero-pointer-y", `${Math.max(-1, Math.min(1, y)) * 6}px`);
    };
    const resetPointer = () => {
      section.style.setProperty("--hero-pointer-x", "0px");
      section.style.setProperty("--hero-pointer-y", "0px");
    };
    updateScrollParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    section.addEventListener("pointermove", onPointerMove);
    section.addEventListener("pointerleave", resetPointer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", resetPointer);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const [visibleArticles, setVisibleArticles] = useState<EditorialArticle[]>([]);
  const [placements] = useArchivePlacements();
  const [sharedHomepageFeature] = useHomepageFeature();
  const [voices] = useHomepageVoices();
  useEffect(() => { setHomepageFeatureContent(sharedHomepageFeature); }, [sharedHomepageFeature]);

  useEffect(() => {
    let active = true;
    const refresh = () => { void fetchPublishedArticleSummaries().then((articles) => { if (active) setVisibleArticles(articles); }).finally(() => { if (active) setArticlesLoading(false); }); };
    refresh();
    const unsubscribe = subscribeToTable("articles", refresh);
    window.addEventListener("light:editorial-updated", refresh);
    return () => { active = false; unsubscribe(); window.removeEventListener("light:editorial-updated", refresh); };
  }, []);

  useEffect(() => {
    const visible = visibleArticles;
    const byOrder = (a: EditorialArticle, b: EditorialArticle) => (placements[a.id]?.order || 99) - (placements[b.id]?.order || 99);
    const explicitHero = visible.filter((article) => placements[article.id]?.homeHero).sort(byOrder)[0] || null;
    const featuredHero = visible.filter((article) => article.isFeatured).sort((a, b) => a.featuredOrder - b.featuredOrder)[0] || null;
    const homeHero = explicitHero || featuredHero || visible[0] || null;
    const homeFeature = visible.filter((article) => placements[article.id]?.homeFeature).sort(byOrder)[0] || null;
    const selected = visible.filter((article) => placements[article.id]?.homeSelection).sort(byOrder);
    const featured = selected.length ? selected : visible.filter((article) => article.isFeatured).sort((a, b) => a.featuredOrder - b.featuredOrder);
    setHomepageHeroArticle(homeHero); setHomepageFeatureArticle(homeFeature); setPublishedArticles(featured.length ? featured : visible);
  }, [visibleArticles, placements]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleBackToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const hero = homepageHeroArticle ? { eyebrow: `${homepageHeroArticle.category} / HOMEPAGE`, title: homepageHeroArticle.title || "Historia destacada", dek: homepageHeroArticle.excerpt || homepageHeroArticle.lead || "Una historia seleccionada por el equipo editorial.", href: `/historias/${homepageHeroArticle.slug || homepageHeroArticle.id}`, image: homepageHeroArticle.image || images.silhouette, alt: homepageHeroArticle.title || "Historia destacada", credit: homepageHeroArticle.author || "LIGHT" } : null;


  const handleSubscribe = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || newsletterSubmitting) return;
    setNewsletterSubmitting(true);
    setNewsletterError("");
    const result = await subscribeToNewsletter(email);
    if (result.ok) setSubscribed(true);
    else setNewsletterError("No pudimos guardar tu correo. Inténtalo de nuevo.");
    setNewsletterSubmitting(false);
  };

  return (
    <div className="site-shell home-page">
      <header className="site-header">
        <div className="topline">
          <button className="header-action header-action--menu" type="button" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}>
            <Menu size={20} strokeWidth={1.4} />
            <span>Menú</span>
          </button>
          <p>Antes de que esté de moda, está en Light</p>
          <span className="topline__actions"><EditorialAccessLink /><button className="header-action" type="button" aria-label="Buscar" onClick={() => window.dispatchEvent(new Event("light:open-search"))}>
            <Search size={19} strokeWidth={1.4} />
            <span>Buscar</span>
          </button></span>
        </div>
        <div className="brand-row">
          <Link href="/" className="wordmark" aria-label="LIGHT inicio">LIGHT</Link>
        </div>
        <nav className="main-nav" aria-label="Navegación principal">
              {navItems.map((item) => (
                <Link href={`/${item.toLowerCase()}`} key={item}>
                  {item}
                </Link>
              ))}
          <Link href="/sobre-moda">La revista</Link>
        </nav>
      </header>

      {menuOpen && <SiteMenuOverlay onClose={() => setMenuOpen(false)} />}


      <button
        className={`home-back-to-top ${showBackToTop ? "is-visible" : ""}`}
        type="button"
        onClick={handleBackToTop}
        aria-label="Volver arriba"
        tabIndex={showBackToTop ? 0 : -1}
      >
        <ArrowUp size={16} strokeWidth={1.4} />
      </button>

      <main id="top">
        {articlesLoading ? <section className="hero-section hero-section--loading" aria-label="Cargando portada"><div className="hero-skeleton-copy"><span /><span /><span /></div><div className="hero-skeleton-visual" /></section> : hero ? <section className="hero-section" ref={heroSectionRef} aria-label="Portada destacada"><div className="hero-copy hero-slide"><SectionLabel>{hero.eyebrow} / </SectionLabel><h1>{hero.title}</h1><p className="hero-dek">{hero.dek}</p><StoryLink href={hero.href}>Descubrir la portada</StoryLink></div><div className="hero-visual hero-slide"><img src={hero.image} alt={hero.alt} /><div className="hero-caption"><span>01 — 01</span><span>{hero.credit}</span></div></div></section> : null}

        <section className="intro-band" id="moda">
          <p className="intro-band__number">06—26</p>
          <div className="intro-band__copy">
            <SectionLabel>El número</SectionLabel>
            <p>De la sastrería silenciosa a las voces que abren nuevas conversaciones, este número mira hacia lo esencial: lo que perdura, lo que transforma, lo que merece espacio.</p>
          </div>
          <div className="intro-band__mark">↘</div>
        </section>

        <section className="feature-grid" id="belleza">
          <div className="feature-grid__lead">
            <div className="feature-grid__image-wrap"><img src={homepageFeatureArticle?.image || homepageFeatureContent.image || images.silhouette} alt={homepageFeatureArticle?.title || homepageFeatureContent.title} /></div>
            <div className="feature-grid__lead-caption"><span>02</span><span>{homepageFeatureArticle?.title || homepageFeatureContent.title}</span></div>
          </div>
          <article className="feature-grid__story">
            <SectionLabel>{homepageFeatureArticle?.category || homepageFeatureContent.eyebrow}</SectionLabel>
            <h2>{homepageFeatureArticle ? homepageFeatureArticle.title : homepageFeatureContent.title}</h2>
            <p>{homepageFeatureArticle?.excerpt || homepageFeatureContent.excerpt}</p>
            <div className="story-meta"><span>Por {homepageFeatureArticle?.author || homepageFeatureContent.author}</span><span>{homepageFeatureArticle?.readingTime || homepageFeatureContent.readingTime}</span></div>
            <StoryLink href={safeHref(homepageFeatureContent.ctaHref) || (homepageFeatureArticle ? `/historias/${homepageFeatureArticle.slug || homepageFeatureArticle.id}` : originalStory.path)}>{homepageFeatureContent.ctaLabel || "Leer el artículo"}</StoryLink>
          </article>
          <div className="feature-grid__aside">
            <span className="vertical-note">ESTUDIO / 2026</span>
            <p>“{homepageFeatureContent.asideQuote}”</p>
          </div>
        </section>

        <section className="editorial-section" id="seleccion">
          <div className="section-heading">
            <div>
              <SectionLabel>Selección LIGHT</SectionLabel>
              <h2>Historias para<br /><em>quedarse.</em></h2>
            </div>
            <Link className="all-link" href="/archivo">Ver archivo <ArrowUpRight size={16} strokeWidth={1.4} /></Link>
          </div>
          <div className="story-grid">
            {publishedArticles.map((article) => (
              <article className="story-card story-card--published" key={article.id}>
                <Link className="story-card__image-wrap" href={`/historias/${article.slug || article.id}`} aria-label={`Leer “${article.title || "Sin título"}”`}>
                  {article.image ? <img className="story-card__image" src={article.image} alt="" /> : <div className="story-card__image story-card__image--empty">LIGHT</div>}
                  <span className="story-card__index">{article.isFeatured ? "FEATURED" : "NEW"}</span>
                  <span className="image-hover-overlay" aria-hidden="true">
                    <strong>{article.title || "Sin título"}</strong>
                    <small>Leer historia <ArrowUpRight size={14} /></small>
                  </span>
                </Link>
                <div className="story-card__body">
                  <p className="eyebrow">{article.category}</p>
                  <h3><Link href={`/historias/${article.slug || article.id}`}>{article.title || "Sin título"}</Link></h3>
                  {article.excerpt && <p className="story-card__excerpt">{article.excerpt}</p>}
                  <StoryLink href={`/historias/${article.slug || article.id}`}>Leer historia</StoryLink>
                </div>
              </article>
            ))}
            {articlesLoading && <div className="article-skeleton-grid" role="status" aria-label="Cargando historias">{[1, 2, 3].map((item) => <div className="article-skeleton-card" key={item}><div className="article-skeleton-card__image" /><div className="article-skeleton-card__line article-skeleton-card__line--short" /><div className="article-skeleton-card__line article-skeleton-card__line--title" /><div className="article-skeleton-card__line article-skeleton-card__line--title article-skeleton-card__line--medium" /><div className="article-skeleton-card__line article-skeleton-card__line--link" /></div>)}</div>} {!articlesLoading && !publishedArticles.length && <p className="editorial-empty-state">No hay historias publicadas todavía.</p>}
          </div>
        </section>

        <section className="trend-section" id="sociedad">
          <div className="trend-section__header">
            <SectionLabel light>Tendencias</SectionLabel>
            <span className="trend-section__issue">ISSUE 06 / 2026</span>
          </div>
          <div className="trend-section__content">
            <div className="trend-section__title">
              <p className="trend-kicker">La guía</p>
              <h2>Lo que<br />está <em>por venir.</em></h2>
              <p>Una lectura rápida de las señales que están cambiando el paisaje visual.</p>
            </div>
            <div className="trend-list">
              {["El color de la pausa", "Objetos con memoria", "La textura como lenguaje"].map((trend, index) => (
                <button type="button" className="trend-item" key={trend}>
                  <span>0{index + 1}</span>
                  <strong>{trend}</strong>
                  <ArrowDownRight size={20} strokeWidth={1.2} />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="voices-section" id="revista">
          <div className="voices-section__heading">
            <SectionLabel>{voices.label}</SectionLabel>
            <h2>{voices.title}{voices.titleEmphasis && <><br /><em>{voices.titleEmphasis}</em></>}</h2>
          </div>
          <div className="voices-section__main">
            {voices.image && <img src={voices.image} alt={voices.imageAlt} />}
            {voices.quote && <div className="voices-section__quote"><span>“</span><p>{voices.quote}</p>{voices.quoteAuthor && <small>— {voices.quoteAuthor}</small>}</div>}
          </div>
          <div className="voices-section__side">
            <p className="eyebrow">{voices.sideEyebrow}</p>
            <h3>{voices.sideTitle}</h3>
            <p>{voices.sideText}</p>
            {voices.ctaLabel && <StoryLink href={safeHref(voices.ctaHref) || "/sobre-moda"}>{voices.ctaLabel}</StoryLink>}
          </div>
        </section>

        <section className="newsletter-section" id="newsletter">
          <div className="newsletter-section__copy"><SectionLabel>Correspondencia LIGHT</SectionLabel><h2>Lo mejor de la semana,<br /><em>en tu bandeja.</em></h2></div>
          <div className="newsletter-section__form-wrap">
            {subscribed ? (
              <div className="newsletter-success"><span>Gracias por estar aquí.</span><small>Tu correo ha quedado registrado para recibir las novedades de LIGHT.</small></div>
            ) : (
              <form onSubmit={handleSubscribe} className="newsletter-form">
                <label htmlFor="email">Tu correo electrónico</label>
                <div><input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@correo.com" required /><button type="submit" aria-label="Suscribirme" disabled={newsletterSubmitting}><ArrowUpRight size={20} strokeWidth={1.4} /></button></div>
                <p>Una carta editorial. Sin ruido. Puedes salir cuando quieras.</p>
                {newsletterError && <small className="newsletter-form__error">{newsletterError}</small>}
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer__top"><Link href="/" className="wordmark wordmark--footer">LIGHT</Link><p>Una revista sobre lo que nos mueve.</p></div>
        <div className="site-footer__columns">
          <div><p className="footer-heading">Explora</p><Link href="/moda">Moda</Link><Link href="/belleza">Belleza</Link><Link href="/eventos">Eventos</Link><Link href="/living">Living</Link></div>
          <div><p className="footer-heading">La revista</p><Link href="/archivo">Archivo</Link><Link href="/masthead">Masthead</Link><Link href="/business">Business</Link><Link href="/about">About Us</Link><Link href="/business#colaboraciones">Colaboraciones</Link></div>
          <div><p className="footer-heading">Síguenos</p><FollowLinks /><Link href="/business#colaboraciones"><Mail size={15} /> Correo</Link></div>
          <div className="footer-signoff"><p>Hecho para mirar<br /><em>más de cerca.</em></p><span>© LIGHT 2026</span></div>
        </div>
        <div className="site-footer__bottom"><Link href="/privacidad">Privacidad</Link><Link href="/terminos">Términos</Link><Link href="/cookies">Cookies</Link><span className="footer-bottom__right">San Andreas, United States</span></div>
      </footer>
    </div>
  );
}
