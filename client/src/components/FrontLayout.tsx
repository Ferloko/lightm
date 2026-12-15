import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUp, Menu, Search } from "lucide-react";
import { Link, useLocation } from "wouter";
import SiteMenuOverlay from "@/components/SiteMenuOverlay";
import EditorialAccessLink from "@/components/EditorialAccessLink";
import { SiteFooter } from "@/components/EditorialPageLayout";
import { subscribeToNewsletter } from "@/lib/newsletter";
import { homeSections } from "@/lib/homeLayout";
import "@/styles/home.css";

function Header() {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  return <>
    <header className="front-mast">
      <button type="button" aria-label="Abrir menú" onClick={() => setMenuOpen(true)}><Menu size={24} strokeWidth={1.6} /></button>
      <Link href="/" aria-label="LIGHT inicio" className="front-logo">LIGHT</Link>
      <div><EditorialAccessLink /><button type="button" aria-label="Buscar" onClick={() => window.dispatchEvent(new Event("light:open-search"))}><Search size={22} strokeWidth={1.7} /></button></div>
    </header>
    <nav className="front-nav" aria-label="Navegación principal">
      <Link href="/latest" aria-current={location === "/latest" ? "page" : undefined}>Lo último</Link>
      {homeSections.map(label => <Link key={label} aria-current={location.split("/")[1] === label.toLowerCase() ? "page" : undefined} href={`/${label.toLowerCase()}`}>{label}</Link>)}
      <Link href="/sobre-moda">La revista</Link>
      <Link href="/archivo">Archivo</Link>
    </nav>
    {menuOpen && <SiteMenuOverlay onClose={() => setMenuOpen(false)} />}
  </>;
}

export function Newsletter({ bottom = false, subscribed, onSuccess }: {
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

export function FrontLayout({ children }: { children: ReactNode }) {
  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <div className="site-shell home-page front">
    <Header />
    <main id="top" className="front-main">{children}</main>
    <SiteFooter />
    <button className={`home-back-to-top ${showBackToTop ? "is-visible" : ""}`} type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Volver arriba" tabIndex={showBackToTop ? 0 : -1}>
      <ArrowUp size={16} />
    </button>
  </div>;
}
