import { useEffect, useState } from "react";
import { Monitor, Plus, Save, Smartphone, Trash2 } from "lucide-react";
import {
  adKey,
  areaKeys,
  areas,
  defaults,
  newAd,
  status,
  validAd,
  type Ad,
  type Area,
  type AdSettings,
} from "@/lib/ads";
import { counts, type AdCount } from "@/lib/adStats";
import { saveContentSetting, useContentSetting } from "@/lib/contentSettings";
import { describeError, supabase } from "@/lib/supabase";
import { safeImageUrl } from "@/lib/utils";
import "@/styles/adsManager.css";

function Placements({ value, change }: { value: Area[]; change: (next: Area[]) => void }) {
  return (
    <div className="ads-places">
      {areaKeys.map(key => (
        <label key={key}>
          <input
            type="checkbox"
            checked={value.includes(key)}
            onChange={e => change(e.target.checked ? [...value, key] : value.filter(item => item !== key))}
          />
          {areas[key]}
        </label>
      ))}
    </div>
  );
}

function localTime(value: string) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Metrics({ id }: { id: string }) {
  const [stats, setStats] = useState<AdCount[] | null>([]);
  useEffect(() => {
    void counts()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);
  const rows = stats?.filter(row => row.campaign === id) || [];
  return (
    <details className="ads-metrics">
      <summary>Rendimiento{!supabase && " · Solo en este navegador"}</summary>
      {!stats ? (
        <p>Las estadísticas aún no están disponibles.</p>
      ) : !rows.length ? (
        <p>Sin actividad registrada.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Sección</th>
              <th>Pantalla</th>
              <th>Vistas</th>
              <th>Clics</th>
              <th>CTR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.area + row.mobile}>
                <td>{areas[row.area]}</td>
                <td>{row.mobile ? "Móvil" : "Escritorio"}</td>
                <td>{row.impressions}</td>
                <td>{row.clicks}</td>
                <td>{row.impressions ? ((100 * row.clicks) / row.impressions).toFixed(1) + "%" : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p>Se cuenta una vista cuando al menos la mitad del anuncio está visible durante un segundo.</p>
    </details>
  );
}

export default function AdsManager({ readOnly }: { readOnly: boolean }) {
  const [saved, loading] = useContentSetting(adKey, defaults);
  const [draft, setDraft] = useState<AdSettings | null>(null);
  const [selected, select] = useState("");
  const [mobile, setMobile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, message] = useState("");
  const settings = draft ?? saved;
  const ad = settings.ads.find(item => item.id === selected) ?? settings.ads[0];
  const [art, setArt] = useState({ src: "", ratio: 0 });
  const src = ad && safeImageUrl(mobile && ad.mobile ? ad.mobile : ad.image);
  const patch = (changes: Partial<AdSettings>) => {
    message("");
    setDraft({ ...settings, ...changes });
  };
  const edit = (changes: Partial<Ad>) =>
    patch({ ads: settings.ads.map(item => (item === ad ? { ...ad, ...changes } : item)) });
  const add = () => {
    const item = newAd();
    patch({ ads: [...settings.ads, item] });
    select(item.id);
  };
  const save = async () => {
    const bad = settings.ads.find(item => !validAd(item));
    if (bad) {
      select(bad.id);
      message(
        "Revisa el nombre, la imagen, el texto alternativo, las fechas y las secciones del anuncio. Usa rutas locales o enlaces http y https."
      );
      return;
    }
    setSaving(true);
    try {
      const mode = await saveContentSetting(adKey, settings);
      setDraft(null);
      message(mode === "local" ? "Prueba guardada en este navegador." : "Anuncios guardados.");
    } catch (error) {
      message("No se pudo guardar. " + describeError(error));
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <p role="status">Cargando anuncios…</p>;
  return (
    <form
      className="ads-studio"
      onSubmit={e => {
        e.preventDefault();
        if (!readOnly && draft) void save();
      }}
    >
      <div className="ads-bar">
        <label>
          <input
            type="checkbox"
            checked={settings.enabled}
            disabled={readOnly || saving}
            onChange={e => patch({ enabled: e.target.checked })}
          />
          Mostrar anuncios
        </label>
        {!readOnly && (
          <div>
            <button
              type="button"
              className="admin-secondary"
              onClick={() => {
                setDraft(null);
                message("");
              }}
              disabled={!draft || saving}
            >
              Descartar
            </button>
            <button type="submit" className="admin-primary" disabled={!draft || saving}>
              <Save size={14} /> {saving ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        )}
      </div>
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}
      <fieldset disabled={readOnly || saving}>
        <details className="ads-options">
          <summary>
            Configuración general · {settings.seconds} s · {settings.tall ? "4:1" : "6:1"} ·{" "}
            {settings.areas.length} secciones
          </summary>
          <div className="ads-fields">
            <label>
              Rotación en segundos
              <input
                type="number"
                required
                min="5"
                max="120"
                value={settings.seconds}
                onChange={e => patch({ seconds: +e.target.value })}
              />
            </label>
            <label>
              Fundido en segundos
              <input
                type="number"
                required
                min="0"
                max="2"
                step="0.1"
                value={settings.fade}
                onChange={e => patch({ fade: +e.target.value })}
              />
            </label>
            <label>
              Formato de escritorio
              <select
                value={settings.tall ? "4" : "6"}
                onChange={e => patch({ tall: e.target.value === "4" })}
              >
                <option value="6">Horizontal · 1800 × 300</option>
                <option value="4">Alto · 1800 × 450</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={settings.progress}
                onChange={e => patch({ progress: e.target.checked })}
              />
              Barra de progreso
            </label>
          </div>
          <Placements value={settings.areas} change={areas => patch({ areas })} />
          <p>
            Un espacio por página. Solo se muestran campañas en las secciones habilitadas aquí y en cada
            anuncio.
          </p>
        </details>
      </fieldset>
      <div className="ads-layout">
        <div className="ads-list">
          <div className="ads-bar">
            <h2>Campañas</h2>
            {!readOnly && (
              <button type="button" disabled={saving} className="admin-secondary" onClick={add}>
                <Plus size={14} /> Añadir
              </button>
            )}
          </div>
          {settings.ads.map(item => (
            <button
              type="button"
              className="ads-item"
              key={item.id}
              aria-pressed={ad === item}
              onClick={() => select(item.id)}
            >
              <strong>{item.name || "Nuevo anuncio"}</strong>
              <span>
                {status(item, Date.now())} · {item.advertiser || "LIGHT"}
              </span>
            </button>
          ))}
        </div>
        {!ad ? (
          <p>
            Añade una campaña para previsualizar el banner. Sin campañas activas, la página queda libre de
            publicidad.
          </p>
        ) : (
          <div className="ads-editor">
            <div className="ads-bar">
              <h2>Vista previa</h2>
              <div>
                <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>
                  <Monitor size={15} /> Escritorio
                </button>
                <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>
                  <Smartphone size={15} /> Móvil
                </button>
              </div>
            </div>
            <div
              className="ads-art"
              style={{
                maxWidth: mobile ? 380 : "100%",
                aspectRatio: Math.max(
                  mobile && ad.mobile ? 3 : settings.tall ? 4 : 6,
                  art.src === src ? Math.min(6, art.ratio) : 0
                ),
              }}
            >
              {src ? (
                <img
                  referrerPolicy="no-referrer"
                  src={src}
                  alt={ad.alt}
                  onLoad={({ currentTarget: image }) =>
                    setArt({ src, ratio: image.naturalWidth / image.naturalHeight })
                  }
                />
              ) : (
                "Añade la imagen del anuncio"
              )}
            </div>
            <fieldset disabled={readOnly || saving}>
              <div className="ads-bar">
                <label>
                  <input
                    type="checkbox"
                    checked={ad.active}
                    onChange={e => edit({ active: e.target.checked })}
                  />{" "}
                  Anuncio activo
                </label>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("¿Quitar este anuncio? El cambio se aplicará al guardar."))
                        patch({ ads: settings.ads.filter(item => item !== ad) });
                    }}
                  >
                    <Trash2 size={14} /> Eliminar
                  </button>
                )}
              </div>
              <div className="ads-fields">
                <label>
                  Campaña
                  <input required value={ad.name} onChange={e => edit({ name: e.target.value })} />
                </label>
                <label>
                  Anunciante
                  <input
                    placeholder="LIGHT"
                    value={ad.advertiser}
                    onChange={e => edit({ advertiser: e.target.value })}
                  />
                </label>
                <label>
                  Imagen · 1800 × {settings.tall ? 450 : 300}
                  <input
                    required
                    placeholder="https://…"
                    value={ad.image}
                    onChange={e => edit({ image: e.target.value.trim() })}
                  />
                </label>
                <label>
                  Imagen móvil · 1080 × 360
                  <input
                    placeholder="Opcional"
                    value={ad.mobile}
                    onChange={e => edit({ mobile: e.target.value.trim() })}
                  />
                </label>
                <label>
                  Texto alternativo
                  <input required value={ad.alt} onChange={e => edit({ alt: e.target.value })} />
                </label>
                <label>
                  Enlace de destino
                  <input
                    placeholder="Opcional"
                    value={ad.link}
                    onChange={e => edit({ link: e.target.value.trim() })}
                  />
                </label>
                <label>
                  Inicio local
                  <input
                    type="datetime-local"
                    value={localTime(ad.start)}
                    onChange={e =>
                      edit({ start: e.target.value ? new Date(e.target.value).toISOString() : "" })
                    }
                  />
                </label>
                <label>
                  Fin local
                  <input
                    type="datetime-local"
                    value={localTime(ad.end)}
                    onChange={e =>
                      edit({ end: e.target.value ? new Date(e.target.value).toISOString() : "" })
                    }
                  />
                </label>
                <label>
                  Prioridad de salida
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={ad.priority}
                    onChange={e => edit({ priority: +e.target.value })}
                  />
                </label>
              </div>
              <h2>Secciones del anuncio</h2>
              <Placements value={ad.areas} change={areas => edit({ areas })} />
              <p>
                Los anuncios de mayor prioridad aparecen primero. Los datos guardados son públicos, incluso
                mientras el anuncio está pausado.
              </p>
            </fieldset>
            <Metrics id={ad.id} />
          </div>
        )}
      </div>
    </form>
  );
}
