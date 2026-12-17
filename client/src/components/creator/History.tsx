import { useConfirmation } from "./useConfirmation";
import { useEffect, useRef, useState } from "react";
import type { EditorialArticle } from "@/lib/editorial";
import { revisionContent } from "@/lib/creator";
import CreatorDialog from "./CreatorDialog";
import { History, Trash2 } from "lucide-react";

type Revision = { time: number; article: EditorialArticle; local: boolean };
const stamp = (t: number) =>
  new Date(t).toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
// One bounded timeline per account and story. IndexedDB avoids duplicating large photos in localStorage.
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("light-creator", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("versions");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function versions(user: string, id: string, append?: Revision, remove = false) {
  const db = await database();
  return new Promise<Revision[]>((resolve, reject) => {
    const key = [user, id],
      tx = db.transaction("versions", "readwrite"),
      store = tx.objectStore("versions");
    const req = store.get(key);
    let entries: Revision[] = [];
    req.onsuccess = () => {
      entries = req.result || [];
      if (remove) {
        store.delete(key);
        entries = [];
      } else if (append) {
        const first = entries[0];
        if (first?.local === append.local && JSON.stringify(first.article) === JSON.stringify(append.article))
          return;
        if (append.local && first?.local && append.time - first.time < 15000) entries.shift();
        entries = [append, ...entries].slice(0, 16);
        store.put(entries, key);
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve(entries);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}
export function useCreatorHistory(user: string, article: EditorialArticle, dirty: boolean) {
  const [items, setItems] = useState<Revision[]>([]);
  const [status, setStatus] = useState("");
  const [recover, setRecover] = useState(false);
  const [open, setOpen] = useState(false);
  const initial = useRef(article);
  const lastSaved = useRef(article.updatedAt);
  const latest = useRef(article);
  latest.current = article;
  const fail = () => setStatus("No se pudo guardar la copia local. Guarda manualmente.");
  useEffect(() => {
    let active = true;
    const a = initial.current;
    versions(user, a.id)
      .then(entries => {
        if (!active) return;
        setItems(entries);
        if (
          entries[0]?.local &&
          JSON.stringify(revisionContent(entries[0].article)) !== JSON.stringify(revisionContent(a))
        )
          setRecover(true);
        if (!entries.length && a.slug)
          void versions(user, a.id, { time: Date.now(), article: a, local: false }).then(setItems).catch(fail);
      })
      .catch(fail);
    return () => {
      active = false;
    };
  }, [user, article.id]);
  function store(value: EditorialArticle, local = true) {
    return versions(user, value.id, { time: Date.now(), article: value, local })
      .then(entries => {
        setItems(entries);
        if (latest.current === value) setStatus(local ? "Copia local guardada" : "");
        return true;
      })
      .catch(() => {
        fail();
        return false;
      });
  }
  useEffect(() => {
    if (lastSaved.current !== article.updatedAt) {
      lastSaved.current = article.updatedAt;
      setRecover(false);
      void store(article, false);
      return;
    }
    if (!dirty) {
      setStatus("");
      return;
    }
    setStatus("Guardando copia local…");
    const timer = setTimeout(() => void store(article), 850);
    const flush = () => {
      if (document.hidden) void store(article);
    };
    document.addEventListener("visibilitychange", flush);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", flush);
    };
  }, [article, dirty]);
  return { items, status, open, setOpen, recover, setRecover, store };
}
export function HistoryDialog({
  history,
  restore,
}: {
  history: ReturnType<typeof useCreatorHistory>;
  restore: (article: EditorialArticle) => void;
}) {
  return (
    <CreatorDialog title="Historial" close={() => history.setOpen(false)}>
      <p>
        Últimas 16 versiones en este navegador. Recuperar una copia deja los cambios en el editor hasta que decidas
        guardarlos.
      </p>
      {!history.items.length && <p>Las versiones aparecerán al editar.</p>}
      {history.items.map(({ time, article, local }, i) => (
        <button
          key={time + "-" + i}
          className="ac-version"
          onClick={() => {
            restore(article);
            history.setRecover(false);
            history.setOpen(false);
          }}
        >
          <span>
            <small>
              {stamp(time)} · {local ? "Copia local" : "Guardado"}
            </small>
            <strong>{article.title || "Sin título"}</strong>
            {article.excerpt || article.blocks.find(b => b.type === "paragraph")?.content}
          </span>
          <b>Restaurar</b>
        </button>
      ))}
    </CreatorDialog>
  );
}

export function LocalDrafts({
  user,
  resume,
  saved,
}: {
  user: string;
  resume: (article: EditorialArticle) => void;
  saved: EditorialArticle[];
}) {
  const { ask, confirmation } = useConfirmation();
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Revision[]>([]);
  useEffect(() => {
    let active = true;
    database()
      .then(db => {
        const tx = db.transaction("versions", "readonly");
        const req = tx.objectStore("versions").openCursor(IDBKeyRange.bound([user], [user, []]));
        const found: Revision[] = [];
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return;
          const first = cursor.value[0] as Revision;
          if (first?.local && !first.article.slug && !saved.some(a => a.id === first.article.id)) found.push(first);
          cursor.continue();
        };
        tx.oncomplete = () => {
          db.close();
          if (active) setDrafts(found.sort((a, b) => b.time - a.time));
        };
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, saved]);
  return (
    <>
      {confirmation}
      {error && <p role="alert">{error}</p>}
      {drafts.map(({ article, time }) => (
        <div className="ac-recover" key={article.id}>
          <button onClick={() => resume(article)}>
            <History size={16} />
            Continuar copia local · {article.title || "Sin título"} · {stamp(time)}
          </button>
          <button
            aria-label="Eliminar copia local"
            onClick={async () => {
              if (!(await ask({
                title: "¿Eliminar esta copia local?",
                excerpt: article.title || "Sin título",
                description: "Se borrarán el borrador y todo su historial en este navegador. Esta acción es permanente.",
                action: "Eliminar copia",
                destructive: true,
              }))) return;
              setError("");
              try {
                await versions(user, article.id, undefined, true);
                setDrafts(current => current.filter(d => d.article.id !== article.id));
              } catch {
                setError("No se pudo eliminar la copia local. Inténtalo de nuevo.");
              }
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </>
  );
}
