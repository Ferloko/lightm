import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import type { EditorialArticle } from "@/lib/editorial";
import { safeImageUrl } from "@/lib/utils";

function Cover({ article, active = true }: { article: EditorialArticle; active?: boolean }) {
  const image = safeImageUrl(article.image) || "/images/GTA51.webp";
  const Title = active ? "h1" : "div";
  const content = (
    <>
      <div className="front-cover__visual">
        <img src={image} alt="" fetchPriority={active ? "high" : "low"} />
      </div>
      <div className="front-cover__copy">
        <img className="front-cover__wash" src={image} alt="" fetchPriority="low" />
        <div>
          <span>{article.category}</span>
          <Title className="cover-title">{article.title}</Title>
          {(article.excerpt || article.lead) && <p>{article.excerpt || article.lead}</p>}
          <span className="front-read">
            Leer historia <ArrowUpRight size={16} />
          </span>
        </div>
      </div>
    </>
  );
  // Only the visible story is a link, so hidden slides never count as impressions.
  return active ? (
    <Link
      href={`/historias/${article.slug || article.id}`}
      className="front-cover"
      data-article-source="home_hero"
    >
      {content}
    </Link>
  ) : (
    <div className="front-cover" aria-hidden="true" inert>
      {content}
    </div>
  );
}

export default function FrontHero({ articles, initialId }: { articles: EditorialArticle[]; initialId?: string }) {
  if (articles.length < 2) return articles.length ? <Cover article={articles[0]} /> : null;
  return <Rotation key={articles.map(a => a.id).join(",")} articles={articles} initialId={initialId} />;
}

function Rotation({ articles, initialId }: { articles: EditorialArticle[]; initialId?: string }) {
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      articles.findIndex(a => a.id === initialId)
    )
  );
  const [paused, setPaused] = useState(false);
  const [away, setAway] = useState(false);
  const [reading, setReading] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const root = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  // Manual navigation starts a new five-second cycle. Automatic turns share the CSS clock.
  const [cycle, setCycle] = useState(0);
  const move = (step: number) => {
    setCycle(c => c + 1);
    setIndex(i => (i + step + articles.length) % articles.length);
  };
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => setReduced(motion.matches);
    let visible = true;
    const sync = () => setAway(document.hidden || !visible);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(root.current!);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", changed);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", changed);
    };
  }, []);
  const running = !paused && !away && !reading && !reduced;
  return (
    <section
      ref={root}
      className="front-slider"
      aria-roledescription="carrusel"
      aria-label="Historias de portada"
      onFocus={e => setReading(e.target instanceof HTMLAnchorElement)}
      onBlur={() => setReading(false)}
      onTouchStart={e => {
        const point = e.touches[0];
        touch.current = { x: point.clientX, y: point.clientY };
      }}
      onTouchEnd={e => {
        const start = touch.current;
        if (!start) return;
        touch.current = null;
        const dx = e.changedTouches[0].clientX - start.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.y) * 1.5)
          move(dx < 0 ? 1 : -1);
      }}
    >
      {articles.map((article, i) => (
        <div key={article.id} className="front-slide" data-active={i === index}>
          <Cover article={article} active={i === index} />
        </div>
      ))}
      <div className="front-slider__controls">
        <button type="button" aria-label="Historia anterior" onClick={() => move(-1)}>
          <ArrowLeft size={18} />
        </button>
        <span aria-live={running ? "off" : "polite"}>
          {String(index + 1).padStart(2, "0")} / {String(articles.length).padStart(2, "0")}
        </span>
        <button type="button" aria-label="Historia siguiente" onClick={() => move(1)}>
          <ArrowRight size={18} />
        </button>
        {!reduced && (
          <button
            type="button"
            aria-label={paused ? "Reanudar carrusel" : "Pausar carrusel"}
            onClick={() => setPaused(p => !p)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
      <div className="front-slider__track" aria-hidden="true">
        {reduced ? (
          <span style={{ transform: `scaleX(${(index + 1) / articles.length})` }} />
        ) : (
          <span
            key={cycle}
            style={{ animationPlayState: running ? "running" : "paused" }}
            onAnimationIteration={() => setIndex(i => (i + 1) % articles.length)}
          />
        )}
      </div>
    </section>
  );
}
