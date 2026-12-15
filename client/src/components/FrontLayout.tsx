import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUp, Menu, Search } from "lucide-react";
import { Link, useLocation, useRoute } from "wouter";
import SiteMenuOverlay from "@/components/SiteMenuOverlay";
import EditorialAccessLink from "@/components/EditorialAccessLink";
import { createPortal } from "react-dom";
import { subscribeToNewsletter } from "@/lib/newsletter";
import { homeSections } from "@/lib/homeLayout";
import FollowLinks from "@/components/FollowLinks";
import "@/styles/home.css";
import "@/styles/public.css";

export function FrontHeader() {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = (path: string) =>
    location === path ||
    location.startsWith(path + "/") ||
    (path === "/sobre-moda" && location.startsWith("/revista/"))
      ? "page"
      : undefined;
  return (
    <>
      <header className="front-mast">
        <button type="button" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}>
          <Menu size={24} strokeWidth={1.6} />
        </button>
        <Link href="/" aria-label="LIGHT inicio" className="front-logo">
          LIGHT
        </Link>
        <div>
          <EditorialAccessLink />
          <button
            type="button"
            aria-label="Buscar"
            onClick={() => window.dispatchEvent(new Event("light:open-search"))}
          >
            <Search size={22} strokeWidth={1.7} />
          </button>
        </div>
      </header>
      <nav className="front-nav" aria-label="Navegación principal">
        <Link href="/latest" aria-current={location === "/latest" ? "page" : undefined}>
          Lo último
        </Link>
        {homeSections.map(label => (
          <Link key={label} aria-current={current("/" + label.toLowerCase())} href={`/${label.toLowerCase()}`}>
            {label}
          </Link>
        ))}
        <Link href="/sobre-moda" aria-current={current("/sobre-moda")}>
          La revista
        </Link>
        <Link href="/archivo" aria-current={current("/archivo")}>
          Archivo
        </Link>
      </nav>
      {menuOpen && createPortal(<SiteMenuOverlay onClose={() => setMenuOpen(false)} />, document.body)}
    </>
  );
}

export function Newsletter({
  bottom = false,
  subscribed,
  onSuccess,
}: {
  bottom?: boolean;
  subscribed: boolean;
  onSuccess: () => void;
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
  return (
    <section className="front-letter" id={bottom ? "suscripcion" : "newsletter"}>
      {subscribed ? (
        <h2 role="status">Gracias por suscribirte a LIGHT.</h2>
      ) : (
        <>
          <h2>Lo mejor de LIGHT en tu correo</h2>
          <form onSubmit={submit}>
            <input
              name="email"
              aria-label="Tu correo electrónico"
              placeholder="Tu correo electrónico"
              type="email"
              autoComplete="email"
              required
            />
            <button type="submit" disabled={sending}>
              {sending ? "Enviando…" : "Suscribirme"}
            </button>
          </form>
          {error && <p role="alert">No pudimos guardar tu suscripción. Inténtalo de nuevo.</p>}
          <p>Recibe nuestra selección semanal de moda, belleza y cultura.</p>
          <Link href="/privacidad">Política de privacidad</Link>
        </>
      )}
    </section>
  );
}

function ReaderFooter() {
  return (
    <footer className="press-footer">
      <Link href="/" className="press-mark" aria-label="LIGHT inicio">
        LIGHT
      </Link>
      <div>
        <FollowLinks />
      </div>
      <nav aria-label="Secciones de LIGHT">
        <Link href="/latest">Lo último</Link>
        {homeSections.map(label => (
          <Link key={label} href={`/${label.toLowerCase()}`}>
            {label}
          </Link>
        ))}
        <Link href="/archivo">Archivo</Link>
        <Link href="/sobre-moda">La revista</Link>
      </nav>
      <nav aria-label="Sobre LIGHT">
        <Link href="/about">About Us</Link>
        <Link href="/masthead">Masthead</Link>
        <Link href="/business">Business</Link>
        <a href="/business#colaboraciones">Contacto</a>
        <a href="/#newsletter">Newsletter</a>
      </nav>
      <nav aria-label="Información legal">
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/terminos">Términos</Link>
        <Link href="/cookies">Cookies</Link>
      </nav>
      <small>© LIGHT {new Date().getFullYear()} · San Andreas, United States</small>
    </footer>
  );
}

export function FrontLayout({
  children,
  hasMain = false,
  className = "",
}: {
  children: ReactNode;
  hasMain?: boolean;
  className?: string;
}) {
  const [inDashboard] = useRoute("/admin");
  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={`site-shell home-page front press ${className}`}>
      <FrontHeader />
      {hasMain ? (
        children
      ) : (
        <main id="top" className="front-main">
          {children}
        </main>
      )}
      <ReaderFooter />
      {!inDashboard && (
        <button
          className={`home-back-to-top ${showBackToTop ? "is-visible" : ""}`}
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Volver arriba"
          tabIndex={showBackToTop ? 0 : -1}
        >
          <ArrowUp size={16} />
        </button>
      )}
    </div>
  );
}
