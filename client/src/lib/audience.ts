import { useEffect, useRef, type RefObject } from "react";
import { supabase } from "./supabase";

export type Metric = "visit" | "open" | "external" | "page" | "sample" | "seconds" | "finish";
export type Count = { volume: string; metric: Metric; detail: string; amount: number };
type Daily = Count & { day: string };
const storage = "light.demo.audience";
const day = (offset = 0) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

function localRows(): Daily[] {
  try {
    return JSON.parse(localStorage.getItem(storage) || "[]");
  } catch {
    return [];
  }
}

export function source(referrer: string, host: string) {
  if (!referrer) return "direct";
  try {
    const from = new URL(referrer).hostname;
    if (from === host) return "internal";
    if (/(^|\.)(google|bing|duckduckgo|yahoo)\./i.test(from)) return "search";
    if (
      /(^|\.)(instagram\.com|facebook\.com|t\.co|x\.com|tiktok\.com|pinterest\.com|youtube\.com|reddit\.com)$/i.test(
        from
      )
    )
      return "social";
    return "other";
  } catch {
    return "direct";
  }
}

function send(volume: string, metric: Metric, detail = "", amount = 1) {
  if (!supabase) {
    const rows = localRows();
    const today = day();
    const match = rows.find(
      r => r.day === today && r.volume === volume && r.metric === metric && r.detail === detail
    );
    if (match) match.amount += amount;
    else rows.push({ day: today, volume, metric, detail, amount });
    try {
      localStorage.setItem(storage, JSON.stringify(rows.slice(-5000)));
    } catch {
      /* Demo storage is optional. */
    }
    return;
  }
  // Send coarse categories only. Keep the last seconds when the tab closes.
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  void fetch(import.meta.env.VITE_SUPABASE_URL + "/rest/v1/rpc/count_audience", {
    method: "POST",
    keepalive: true,
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_volume: volume, p_metric: metric, p_detail: detail, p_amount: amount }),
  }).catch(() => undefined);
}

let firstView = true;
export function audienceVisit(path: string) {
  const ref = firstView ? source(document.referrer, location.hostname) : "internal";
  firstView = false;
  const device = innerWidth < 700 ? "mobile" : innerWidth < 1050 ? "tablet" : "desktop";
  const number = /^\/(?:embed\/)?revista\/(\d{1,8})\/?$/.exec(path)?.[1];
  send(number || "", "visit", device + "/" + ref);
}

export async function audienceCounts(days: number): Promise<Count[]> {
  if (!supabase) return localRows().filter(row => row.day >= day(days - 1));
  const { data, error } = await supabase.rpc("audience_stats", { p_days: days });
  if (error) throw error;
  return data ?? [];
}

export function totals(rows: Count[]) {
  const sum = (metric: Metric) => rows.reduce((n, r) => n + (r.metric === metric ? r.amount : 0), 0);
  const own = sum("open");
  return {
    visits: sum("visit"),
    opens: own + sum("external"),
    own,
    external: sum("external"),
    seconds: own ? Math.round(sum("seconds") / own) : null,
    completion: own ? Math.round((100 * sum("finish")) / own) : null,
    samples: sum("sample"),
  };
}

export function useEditionEvents(volume: string | undefined, external: boolean, sample: number | null) {
  useEffect(() => {
    if (volume && external) send(volume, "external");
  }, [volume, external]);
  useEffect(() => {
    if (volume && sample !== null) send(volume, "sample", String(sample + 1));
  }, [volume, sample]);
}

export function spread(index: number, total: number, portrait: boolean) {
  return !portrait && index > 0 && index < total - 1 ? [index + 1, index + 2] : [index + 1];
}

export function useReading(
  volume: string | undefined,
  frame: RefObject<HTMLDivElement | null>,
  index: number,
  total: number,
  portrait: boolean
) {
  const seen = useRef(new Set<number>());
  const pages = useRef<number[]>([]);
  const record = useRef<() => void>(() => {});
  useEffect(() => {
    pages.current = spread(index, total, portrait);
    record.current();
  }, [index, total, portrait]);

  useEffect(() => {
    const element = frame.current;
    if (!volume || !element) return;
    seen.current.clear();
    let visible = false,
      active = false,
      since = 0,
      pending = 0;
    record.current = () => {
      if (!active) return;
      for (const page of pages.current) {
        if (seen.current.has(page)) continue;
        if (!seen.current.size) send(volume, "open");
        seen.current.add(page);
        send(volume, "page", String(page));
        if (page === total) send(volume, "finish");
      }
    };
    const flush = () => {
      if (!active) return;
      const now = performance.now();
      pending += Math.min(30000, now - since);
      since = now;
      const seconds = Math.floor(pending / 1000);
      if (seconds) {
        send(volume, "seconds", "", seconds);
        pending -= seconds * 1000;
      }
    };
    const sync = () => {
      flush();
      active = visible && !document.hidden;
      since = performance.now();
      record.current();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        sync();
      },
      { threshold: 0.5 }
    );
    observer.observe(element);
    const timer = window.setInterval(flush, 15000);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      record.current = () => {};
      observer.disconnect();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", flush);
    };
  }, [volume, frame, total]);
}
