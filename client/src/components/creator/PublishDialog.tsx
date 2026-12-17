import { useState } from "react";
import type { EditorialArticle } from "@/lib/editorial";
import { publicationProblem } from "@/lib/pageBlocks";
import { isDemoMode } from "@/lib/supabase";
import { Check, Circle, AlertCircle } from "lucide-react";
import CreatorDialog from "./CreatorDialog";

export default function PublishDialog({
  article,
  close,
  submit,
}: {
  article: EditorialArticle;
  close: () => void;
  submit: (date?: string) => void;
}) {
  const [later, setLater] = useState(!!article.scheduledAt);
  const [date, setDate] = useState(article.scheduledAt ? localDate(new Date(article.scheduledAt)) : "");
  const problem = publicationProblem(article.blocks);
  const issue = !article.title.trim() ? "Falta el título." : !article.author.trim() ? "Falta la autoría." : problem;
  const invalid = later && !(new Date(date).getTime() > Date.now());
  const publish = article.status === "published" ? "Actualizar artículo" : "Publicar ahora";
  const items = [
    ["Título", article.title.trim()],
    ["Autoría", article.author.trim()],
    ["Contenido", !problem],
    ["Portada", article.image],
    ["Bajada", article.excerpt.trim()],
  ];
  return (
    <CreatorDialog title="Revisión final" close={close}>
      <p>
        {article.category} · {article.title || "Sin título"}
      </p>
      <div className="ac-checks">
        {items.map(([name, ok], i) => (
          <div key={String(name)}>
            {ok ? <Check size={16} /> : i < 3 ? <AlertCircle size={16} /> : <Circle size={16} />}
            {name}
            {!ok && i >= 3 && <small>Opcional</small>}
          </div>
        ))}
      </div>
      {issue && <p role="alert">{issue}</p>}
      {!article.isVisible && (
        <p role="alert">Este artículo está oculto. Activa «Mostrar» en Artículos para que aparezca en la web.</p>
      )}
      {isDemoMode && article.status === "draft" && (
        <>
          <label className="ac-check">
            <input type="checkbox" checked={later} onChange={e => setLater(e.target.checked)} />
            Programar publicación
          </label>
          {later && (
            <>
              <label>
                Fecha y hora local
                <input
                  type="datetime-local"
                  value={date}
                  min={localDate(new Date())}
                  onChange={e => setDate(e.target.value)}
                />
              </label>
              <p>Prueba en este navegador. Si lo cierras, se publicará al volver a abrir la prueba.</p>
              {invalid && <p role="alert">Elige una hora futura.</p>}
            </>
          )}
        </>
      )}
      <footer>
        <button onClick={close}>Volver al editor</button>
        <button
          className="ac-solid"
          disabled={!!issue || invalid}
          onClick={() => submit(later ? new Date(date).toISOString() : undefined)}
        >
          {later ? "Programar" : publish}
        </button>
      </footer>
    </CreatorDialog>
  );
}
function localDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
