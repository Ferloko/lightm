import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { adKey, defaults, playlist, type Area, type AdSettings } from "@/lib/ads";
import { record } from "@/lib/adStats";
import { useContentSetting } from "@/lib/contentSettings";
import "@/styles/sponsor.css";

function useMedia(query: string) {
  const [matches, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => set(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

// A scheduled campaign can start or end while a reader stays on the same page.
function useSchedule(settings: AdSettings) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const dates = settings.ads.flatMap(ad => [Date.parse(ad.start), Date.parse(ad.end)]).filter(t => t > now);
    const timer = dates.length
      ? setTimeout(update, Math.min(2147483647, Math.max(0, Math.min(...dates) - Date.now())))
      : undefined;
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [settings, now]);
  return now;
}

export default function SponsorSlot({ area }: { area: Area }) {
  const [path] = useLocation();
  const [settings, loading] = useContentSetting(adKey, defaults);
  if (loading || !settings.enabled || path.startsWith("/admin")) return null;
  return <Rotation key={path} settings={settings} area={area} />;
}

function Rotation({ settings, area }: { settings: AdSettings; area: Area }) {
  const now = useSchedule(settings);
  const mobile = useMedia("(max-width: 640px)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [failed, setFailed] = useState<string[]>([]);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [selected, select] = useState("");
  const [hovered, hover] = useState(false);
  const [focused, focus] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(!document.hidden);
  const box = useRef<HTMLDivElement>(null);
  const slides = playlist(settings, area, now)
    .map(ad => ({
      ...ad,
      src: mobile && ad.mobile && !failed.includes(ad.mobile) ? ad.mobile : ad.image,
    }))
    .filter(ad => !failed.includes(ad.src));
  const index = Math.max(
    0,
    slides.findIndex(ad => ad.id === selected)
  );
  const current = slides[index];
  const id = current?.id;
  const ready = Boolean(ratios[current?.src]);
  const seen = visible && foreground && ready;
  const rotating = slides.length > 1 && !reduced;
  const shown = useRef("");

  useEffect(() => {
    const target = box.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.5), {
      threshold: 0.5,
    });
    observer.observe(target);
    const update = () => setForeground(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [Boolean(id)]);

  useEffect(() => {
    shown.current = "";
  }, [id]);
  useEffect(() => {
    if (!seen || !id || shown.current === id) return;
    const timer = setTimeout(() => {
      shown.current = id;
      record(id, area, mobile, "impressions");
    }, 1000);
    return () => clearTimeout(timer);
  }, [id, area, mobile, seen]);

  if (!current) return null;
  const next = slides[(index + 1) % slides.length];
  const running = seen && !hovered && !focused;
  const previous = slides[(index + slides.length - 1) % slides.length];
  const mobileFormat = mobile && slides.some(ad => ad.src === ad.mobile);
  // A tall slot permits 4:1 artwork, but a 6:1 campaign needs no extra blank bands.
  // Share the tallest loaded format so the page stays still between slides.
  const limit = mobileFormat ? 3 : settings.tall ? 4 : 6;
  const ratio = Math.max(limit, Math.min(6, ...slides.map(ad => ratios[ad.src] || 6)));
  const images = slides
    .filter(ad => ad === current || (rotating && (ad === previous || ad === next)))
    .map(ad => (
      <img
        key={ad.id}
        src={ad.src}
        alt={ad.id === id ? ad.alt : ""}
        aria-hidden={ad.id !== id || Boolean(ad.link)}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={({ currentTarget }) => {
          const value = currentTarget.naturalWidth / currentTarget.naturalHeight;
          setRatios(prev => (prev[ad.src] === value ? prev : { ...prev, [ad.src]: value }));
        }}
        onError={() => setFailed(list => [...list, ad.src])}
        style={{ opacity: ad.id === id ? 1 : 0, transitionDuration: reduced ? "0s" : settings.fade + "s" }}
      />
    ));

  return (
    <aside className="sponsor" aria-label="Publicidad">
      <span>Publicidad</span>
      <div
        ref={box}
        className="sponsor-frame"
        style={{ aspectRatio: ready ? ratio : limit }}
        onPointerEnter={e => hover(e.pointerType === "mouse")}
        onPointerLeave={() => hover(false)}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
      >
        {images}
        {current.link && (
          <a
            href={current.link}
            aria-label={current.alt}
            rel="sponsored noopener noreferrer"
            target={current.link.startsWith("/") ? undefined : "_blank"}
            onClick={() => record(id, area, mobile, "clicks")}
          />
        )}
        {rotating && (
          <i
            key={id}
            aria-hidden="true"
            style={{
              animationDuration: settings.seconds + "s",
              animationPlayState: running ? "running" : "paused",
              opacity: settings.progress ? 1 : 0,
            }}
            onAnimationEnd={() => select(next.id)}
          />
        )}
      </div>
    </aside>
  );
}
