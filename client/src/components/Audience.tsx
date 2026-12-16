import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { audienceCounts, totals, type Count } from "@/lib/audience";
import { useMagazineEditions } from "@/lib/magazineCatalog";
import { supabase } from "@/lib/supabase";
import "@/styles/audience.css";

const labels: Record<string, string> = {
  mobile: "Móvil",
  tablet: "Tableta",
  desktop: "Escritorio",
  search: "Buscadores",
  direct: "Directo o desconocido",
  social: "Redes sociales",
  internal: "Desde LIGHT",
  other: "Otros sitios",
};
const number = (value: number) => value.toLocaleString("es-ES");
function Ranking({
  title,
  rows,
  metric,
  part = 0,
}: {
  title: string;
  rows: Count[];
  metric: "visit" | "page" | "sample";
  part?: number;
}) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.metric !== metric) continue;
    const key = row.detail.split("/")[part];
    counts.set(key, (counts.get(key) || 0) + row.amount);
  }
  const top = Array.from(counts)
    .sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))
    .slice(0, 6);
  return (
    <section>
      <h3>{title}</h3>
      {!top.length && <p>Sin datos en este período.</p>}
      {top.map(([key, value]) => (
        <div className="aud-bar" key={key}>
          <span>{labels[key] || (metric === "page" ? "Pág. " : "Muestra ") + key}</span>
          <div>
            <i style={{ width: (100 * value) / top[0][1] + "%" }} />
          </div>
          <strong>{number(value)}</strong>
        </div>
      ))}
    </section>
  );
}

export default function Audience() {
  const [catalog] = useMagazineEditions();
  const [volume, select] = useState("");
  const [days, period] = useState(30);
  const [version, refresh] = useState(0);
  const [data, setData] = useState<Count[] | null>(null);
  const [error, fail] = useState(false);
  useEffect(() => {
    let active = true;
    setData(null);
    fail(false);
    void audienceCounts(days)
      .then(rows => {
        if (active) setData(rows);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [version, days]);
  const rows = (data || []).filter(row => !volume || row.volume === volume);
  const stats = totals(rows);
  const volumes = Array.from(
    new Set([...catalog.map(e => e.number), ...(data || []).map(row => row.volume).filter(Boolean)])
  ).sort((a, b) => Number(a) - Number(b));
  const values = [
    [volume ? "Visitas al volumen" : "Visitas a LIGHT", number(stats.visits)],
    ["Aperturas del lector", number(stats.opens)],
    [
      "Tiempo medio visible",
      stats.seconds === null ? "—" : Math.floor(stats.seconds / 60) + " min " + (stats.seconds % 60) + " s",
    ],
    ["Llegaron al final", stats.completion === null ? "—" : stats.completion + " %"],
  ];
  return (
    <div className="audience">
      <div className="aud-tools">
        <select aria-label="Volumen" value={volume} onChange={e => select(e.target.value)}>
          <option value="">Todo LIGHT</option>
          {volumes.map(v => (
            <option key={v} value={v}>
              Vol. {v} · {catalog.find(e => e.number === v)?.title || "Archivo"}
            </option>
          ))}
        </select>
        <select aria-label="Período" value={days} onChange={e => period(+e.target.value)}>
          {[7, 30, 90].map(d => (
            <option key={d} value={d}>
              Últimos {d} días
            </option>
          ))}
        </select>
        <button type="button" onClick={() => refresh(version + 1)}>
          <RefreshCw size={14} />
          Actualizar
        </button>
      </div>
      {!supabase && <p>Demostración · Actividad de este navegador.</p>}
      {error ? (
        <p role="alert">
          No se pudo consultar Audiencia. Revisa la conexión, los permisos y la migración de Supabase.
        </p>
      ) : !data ? (
        <p role="status">Cargando estadísticas…</p>
      ) : (
        <>
          <div className="aud-kpis">
            {values.map(([label, value]) => (
              <div key={label}>
                {label}
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <h2>Ediciones digitales</h2>
          <div className="aud-catalog">
            {volumes.map(v => {
              const edition = catalog.find(e => e.number === v);
              const item = totals(data.filter(row => row.volume === v));
              return (
                <button
                  type="button"
                  key={v}
                  aria-pressed={volume === v}
                  onClick={() => select(volume === v ? "" : v)}
                >
                  {edition?.coverImage && <img src={edition.coverImage} alt="" />}
                  <span>
                    Vol. {v}
                    <strong>{edition?.title || "Archivo"}</strong>
                    {number(item.visits)} visitas · {number(item.opens)} aperturas
                    <br />
                    {number(item.samples)} ampliaciones
                  </span>
                </button>
              );
            })}
          </div>
          <p>
            {number(stats.own)} aperturas en LIGHT · {number(stats.external)} en visores externos. El tiempo
            medio y el porcentaje que llegó a la última página solo incluyen el lector de LIGHT.
          </p>
          <div className="aud-panels">
            <Ranking title="Dispositivos" rows={rows} metric="visit" />
            <Ranking title="Procedencia de las visitas" rows={rows} metric="visit" part={1} />
            {volume && (
              <>
                <Ranking title="Páginas más vistas" rows={rows} metric="page" />
                <Ranking title="Muestras más ampliadas" rows={rows} metric="sample" />
              </>
            )}
          </div>
          <p>
            {volume
              ? "Cada página cuenta una vez por apertura. Las muestras son las imágenes de presentación del volumen."
              : "Selecciona un volumen para ver sus páginas y muestras más vistas."}{" "}
            El dispositivo se estima por el ancho de pantalla. Los períodos incluyen hoy y se calculan en UTC.
          </p>
        </>
      )}
    </div>
  );
}
