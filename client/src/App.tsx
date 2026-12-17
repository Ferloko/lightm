import { originalStory } from "@shared/storyMetadata";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Toaster } from "@/components/ui/sonner";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { trackPageView } from "@/lib/analytics";
import { startArticleTracking } from "@/lib/articleAnalytics";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch, useLocation, useRoute } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
const SiteSearch = lazy(() => import("./components/SiteSearch"));
import Home from "./pages/Home";
const LatestPage = lazy(() => import("./pages/LatestPage"));
const ArticlePage = lazy(() => import("./pages/ArticlePage"));
const InfoPage = lazy(() => import("./pages/InfoPage"));
const SectionPage = lazy(() => import("./pages/SectionPage"));
const RunwayPage = lazy(() => import("./pages/RunwayPage"));
const BrandPage = lazy(() => import("./pages/BrandPage"));
import ScrollAnimations from "./components/ScrollAnimations";
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const DynamicArticlePage = lazy(() => import("./pages/DynamicArticlePage"));
const EmbeddedEdition = lazy(() => import("./pages/EmbeddedEdition"));
const MagazineEditionPage = lazy(() => import("./pages/MagazineEditionPage"));
const ArchivePage = lazy(() => import("./pages/ArchivePage"));
const LivingPage = lazy(() => import("./pages/LivingPage"));
const LivingItemPage = lazy(() => import("./pages/LivingItemPage"));
const MastheadPage = lazy(() => import("./pages/MastheadPage"));
const MastheadPersonPage = lazy(() => import("./pages/MastheadPersonPage"));
const BusinessPage = lazy(() => import("./pages/BusinessPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
import ComingSoonGate from "./components/ComingSoonGate";

function PageViewTracker() {
  const [location] = useLocation();
  useEffect(() => startArticleTracking(), []);
  useEffect(() => {
    const targetId = window.location.hash.slice(1);
    if (targetId) {
      // Pages load lazily (a slow connection can take a while): wait until the anchor exists,
      // up to 10 s, and stop if the reader navigates away first.
      let frame = 0;
      const stop = () => { observer.disconnect(); window.clearTimeout(timeout); window.cancelAnimationFrame(frame); };
      const tryScroll = () => {
        const target = document.getElementById(targetId);
        if (!target) return false;
        stop();
        frame = window.requestAnimationFrame(() => target.scrollIntoView({ block: "start", behavior: "auto" }));
        return true;
      };
      const observer = new MutationObserver(() => { tryScroll(); });
      const timeout = window.setTimeout(stop, 10000);
      if (!tryScroll()) observer.observe(document.body, { childList: true, subtree: true });
      void trackPageView(location);
      return stop;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    void trackPageView(location);
  }, [location]);
  return null;
}

/** Fades each new page in (opacity only: a transform here would break fixed menus and dialogs) and draws a hairline progress bar. */
function PageTransition({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [inDashboard] = useRoute("/admin");
  const first = useRef(true);
  const [navigations, setNavigations] = useState(0);
  useEffect(() => { if (first.current) { first.current = false; return; } document.documentElement.classList.add("has-navigated"); setNavigations((count) => count + 1); }, [location]);
  return <>{navigations > 0 && <div className="route-progress" key={navigations} aria-hidden="true" />}<div className={inDashboard ? "page-transition" : "page-transition reader-page"} key={location}>{children}</div></>;
}

function GlobalSearchLayer() {
  const [inDashboard] = useRoute("/admin");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const openSearch = () => setOpen(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable) return;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if ((!typing && event.key === "/") || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("light:open-search", openSearch);
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("light:open-search", openSearch); window.removeEventListener("keydown", onKeyDown); };
  }, []);
  if (!open) return null;
  const search = <SiteSearch onClose={() => setOpen(false)} />;
  return <Suspense fallback={null}>
    {inDashboard ? search : <div className="reader-search" data-search-dialog>{search}</div>}
  </Suspense>;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/latest" component={LatestPage} />
      <Route path="/moda" component={() => <ComingSoonGate path="/moda"><SectionPage section="moda" /></ComingSoonGate>} />
      <Route path="/belleza" component={() => <ComingSoonGate path="/belleza"><SectionPage section="belleza" /></ComingSoonGate>} />
      <Route path="/eventos" component={() => <ComingSoonGate path="/eventos"><SectionPage section="eventos" /></ComingSoonGate>} />
      <Route path="/cultura" component={() => <Redirect to="/eventos" />} />
      <Route path="/sociedad" component={() => <Redirect to="/archivo" />} />
      <Route path="/living" component={() => <ComingSoonGate path="/living"><LivingPage /></ComingSoonGate>} />
      <Route path="/living/:slug" component={() => <ComingSoonGate path="/living"><LivingItemPage /></ComingSoonGate>} />
      <Route path="/masthead" component={MastheadPage} />
      <Route path="/masthead/:slug" component={MastheadPersonPage} />
      <Route path="/business" component={BusinessPage} />
      <Route path="/about" component={AboutPage} />
      <Route path="/runway" component={() => <ComingSoonGate path="/runway"><RunwayPage /></ComingSoonGate>} />
      <Route path="/runway/:brand" component={() => <ComingSoonGate path="/runway"><BrandPage /></ComingSoonGate>} />
      <Route path="/revista/:number" component={MagazineEditionPage} />
      <Route path="/archivo" component={() => <ComingSoonGate path="/archivo"><ArchivePage /></ComingSoonGate>} />
      <Route path="/sobre-moda" component={() => <ComingSoonGate path="/sobre-moda"><InfoPage kind="sobre-moda" /></ComingSoonGate>} />
      <Route path="/newsletter" component={() => <Redirect to="/#newsletter" />} />
      <Route path="/contacto" component={() => <Redirect to="/business#colaboraciones" />} />
      <Route path="/privacidad" component={() => <InfoPage kind="privacidad" />} />
      <Route path="/terminos" component={() => <InfoPage kind="terminos" />} />
      <Route path="/cookies" component={() => <InfoPage kind="cookies" />} />
      <Route path={originalStory.path} component={ArticlePage} />
      <Route path="/historias/:slug" component={DynamicArticlePage} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const [, embedded] = useRoute("/embed/revista/:number");
  if (embedded) return (
    <ErrorBoundary>
      <PageViewTracker />
      <Suspense fallback={<div aria-busy="true" aria-label="Cargando revista" />}>
        <EmbeddedEdition number={embedded.number} />
      </Suspense>
    </ErrorBoundary>
  );
  return <ErrorBoundary><ThemeProvider defaultTheme="light" switchable><TooltipProvider><Analytics mode="production" /><SpeedInsights /><Toaster /><PageViewTracker /><GlobalSearchLayer /><ScrollAnimations /><PageTransition><Suspense fallback={<div className="min-h-screen route-loading" aria-busy="true" aria-label="Cargando página" />}><Router /></Suspense></PageTransition></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
