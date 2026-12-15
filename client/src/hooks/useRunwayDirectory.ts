import { useEffect, useState } from "react";
import { fetchRemoteRunwayBrands, getRunwayBrands, runwayEventName, type RunwayBrand } from "@/lib/runway";
import { subscribeToTable, supabase } from "@/lib/supabase";

export function runwaySlug(item: RunwayBrand) {
  return (
    item.slug ||
    item.brand
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
  );
}

/** Wait for the public list before showing a sample brand or a missing page. */
export function useRunwayDirectory() {
  const [brands, setBrands] = useState<RunwayBrand[]>(() => (supabase ? [] : getRunwayBrands()));
  const [loading, setLoading] = useState(Boolean(supabase));
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await fetchRemoteRunwayBrands();
        if (active) setBrands(result);
      } catch {
        if (active) setBrands(getRunwayBrands());
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    window.addEventListener(runwayEventName, refresh);
    const unsubscribe = subscribeToTable("runway_brands", refresh);
    return () => {
      active = false;
      window.removeEventListener(runwayEventName, refresh);
      unsubscribe();
    };
  }, []);
  return { brands, loading };
}
