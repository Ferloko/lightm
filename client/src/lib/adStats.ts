import type { Area } from "./ads";
import { supabase } from "./supabase";

export type AdCount = { campaign: string; area: Area; mobile: boolean; impressions: number; clicks: number };
const key = "light.demo.ad-counts";

function readDemo(): AdCount[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export async function counts(): Promise<AdCount[]> {
  if (!supabase) return readDemo();
  const { data, error } = await supabase.from("ad_counts").select("*");
  if (error) throw error;
  return data || [];
}

export function record(campaign: string, area: Area, mobile: boolean, event: "impressions" | "clicks") {
  if (supabase) {
    void supabase
      .rpc("count_ad", {
        campaign_id: campaign,
        placement: area,
        small_screen: mobile,
        clicked: event === "clicks",
      })
      .then(({ error }) => {
        if (error) console.warn("[LIGHT] Estadísticas de anuncios no disponibles.");
      });
    return;
  }
  const rows = readDemo();
  let row = rows.find(r => r.campaign === campaign && r.area === area && r.mobile === mobile);
  if (!row) {
    row = { campaign, area, mobile, impressions: 0, clicks: 0 };
    rows.push(row);
  }
  row[event]++;
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    /* Storage is optional. */
  }
}
