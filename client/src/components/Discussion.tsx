import { useEffect, useState } from "react";
import { Heart, Flag, Pin, RefreshCw } from "lucide-react";
import { discussion, threads, type Feed, type Message, type Request } from "@/lib/discussion";
import "@/styles/discussion.css";

type Props = { story: string; staff?: boolean; readOnly?: boolean };
type Draft = { name: string; body: string; reply?: Message; edit?: Message };
const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short" });
export default function Discussion({ story, staff = false, readOnly = false }: Props) {
  const [feed, setFeed] = useState<Feed>();
  const [draft, compose] = useState<Draft>({ name: "", body: "" });
  const [error, warn] = useState("");
  const [busy, waiting] = useState(false);
  const [limit, setLimit] = useState(staff ? 50 : 5);
  const [reportsOnly, filter] = useState(false);
  const list = staff ? "moderate" : "list";
  async function run(request: Request) {
    if (busy) return;
    waiting(true);
    warn("");
    try {
      const result = await discussion(story, { limit, ...request });
      setFeed(result);
      if (request.limit) setLimit(request.limit);
      if (["edit", "post", "delete"].includes(request.action)) compose({ name: draft.name, body: "" });
    } catch (e) {
      warn(e instanceof Error ? e.message : "No se pudo completar la acción.");
    } finally {
      waiting(false);
    }
  }
  useEffect(() => {
    void run({ action: list });
  }, []);
  if (!feed && !error) return null;
  if (!staff && (!feed || feed.mode === "hidden")) return null;
  const open = feed?.mode === "open";
  const form = !staff && (open || draft.edit) && (
    <form
      onSubmit={e => {
        e.preventDefault();
        void run({
          action: draft.edit ? "edit" : "post",
          id: draft.edit?.id || draft.reply?.id,
          body: draft.body.trim(),
          name: draft.name.trim(),
        });
      }}
    >
      <div className="talk-row">
        <strong>
          {draft.edit
            ? "Editar comentario"
            : draft.reply
              ? "Responder a " + draft.reply.name
              : "Únete a la conversación"}
        </strong>
        {(draft.edit || draft.reply) && (
          <button
            type="button"
            onClick={() => {
              compose({ name: draft.name, body: "" });
              warn("");
            }}
          >
            Cancelar
          </button>
        )}
      </div>
      {!draft.edit && (
        <input
          aria-label="Nombre de invitado"
          placeholder="Tu nombre o seudónimo"
          required
          maxLength={40}
          minLength={2}
          value={draft.name}
          onChange={e => compose({ ...draft, name: e.target.value })}
        />
      )}
      <textarea
        aria-label="Comentario"
        rows={3}
        required
        maxLength={1500}
        placeholder="Escribe un comentario…"
        value={draft.body}
        onChange={e => compose({ ...draft, body: e.target.value })}
      />
      <div className="talk-row">
        <small>{draft.body.length} / 1500</small>
        <button
          className="talk-submit"
          disabled={busy || !draft.body.trim() || (!draft.edit && !draft.name.trim())}
        >
          {draft.edit ? "Guardar cambios" : draft.reply ? "Publicar respuesta" : "Publicar"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <small>
        Tu nombre y mensaje serán públicos. Podrás editar o borrar tu comentario durante 15 minutos desde este
        navegador.
      </small>
    </form>
  );
  function start(mode: "edit" | "reply", item: Message) {
    warn("");
    compose({
      name: draft.name,
      body: mode === "edit" ? item.body : draft.edit ? "" : draft.body,
      [mode]: item,
    });
    requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>(".talk textarea")?.focus());
  }
  function render(item: Message) {
    const { id } = item;
    const active = draft.edit?.id === id || draft.reply?.id === id;
    return (
      <div className={item.parent ? "talk-item talk-reply" : "talk-item"} key={id}>
        <div className="talk-heading">
          <span className="talk-avatar" aria-hidden>
            {item.name[0]?.toUpperCase() || "–"}
          </span>
          <strong>{item.removed ? "Comentario eliminado" : item.name}</strong>
          {!item.removed && <small>Invitado</small>}
          {item.pinned && (
            <small>
              <Pin size={12} /> Fijado
            </small>
          )}
          {item.hidden && <small>Oculto</small>}
          <time dateTime={item.posted}>
            {date.format(new Date(item.posted))}
            {item.edited ? " · Editado" : ""}
          </time>
        </div>
        {!item.removed && (
          <>
            <p>{item.body}</p>
            <div className="talk-actions">
              {staff ? (
                <>
                  <small>
                    {item.likes} Me gusta · {item.reports} denuncias
                  </small>
                  {!readOnly && (
                    <>
                      <button onClick={() => run({ action: item.hidden ? "restore" : "hide", id })}>
                        {item.hidden ? "Restaurar" : "Ocultar"}
                      </button>
                      {!item.parent && (
                        <button onClick={() => run({ action: item.pinned ? "unpin" : "pin", id })}>
                          {item.pinned ? "Desfijar" : "Fijar"}
                        </button>
                      )}
                      {!!item.reports && (
                        <button onClick={() => run({ action: "dismiss", id })}>Descartar denuncias</button>
                      )}
                      <button
                        onClick={() =>
                          confirm("¿Eliminar definitivamente este comentario?") &&
                          run({ action: "erase", id })
                        }
                      >
                        Eliminar
                      </button>
                    </>
                  )}
                </>
              ) : (
                <>
                  <button
                    disabled={!open}
                    aria-pressed={item.liked}
                    aria-label={"Me gusta de " + item.name}
                    onClick={() => run({ action: item.liked ? "unlike" : "like", id })}
                  >
                    <Heart size={15} fill={item.liked ? "currentColor" : "none"} /> {item.likes}
                  </button>
                  {open && !item.parent && <button onClick={() => start("reply", item)}>Responder</button>}
                  {item.editable ? (
                    <>
                      {open && <button onClick={() => start("edit", item)}>Editar</button>}
                      <button
                        onClick={() => confirm("¿Borrar tu comentario?") && run({ action: "delete", id })}
                      >
                        Borrar
                      </button>
                    </>
                  ) : (
                    <button
                      className="talk-report"
                      disabled={item.reported}
                      onClick={() =>
                        confirm("¿Enviar este comentario al equipo de moderación?") &&
                        run({ action: "report", id })
                      }
                    >
                      <Flag size={13} />
                      {item.reported ? "Denunciado" : "Denunciar"}
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
        {active && form}
      </div>
    );
  }
  return (
    <section id="comentarios" className="talk" aria-label="Comentarios" aria-busy={busy}>
      <div className="talk-row">
        <h2>Comentarios {feed && <span>({feed.total})</span>}</h2>
        <button aria-label="Actualizar comentarios" disabled={busy} onClick={() => run({ action: list })}>
          <RefreshCw size={15} />
        </button>
      </div>
      {staff && feed && (
        <div className="talk-row">
          <select
            disabled={readOnly || busy}
            aria-label="Estado de los comentarios"
            value={feed.mode}
            onChange={e => run({ action: e.target.value as Feed["mode"] })}
          >
            <option value="open">Abiertos</option>
            <option value="closed">Cerrados</option>
            <option value="hidden">Ocultos</option>
          </select>
          <label>
            <input type="checkbox" checked={reportsOnly} onChange={e => filter(e.target.checked)} /> Solo
            hilos denunciados
          </label>
        </div>
      )}
      {!staff && !open && <p>La conversación está cerrada.</p>}
      {!draft.edit && !draft.reply && form}
      {!form && error && <p role="alert">{error}</p>}
      {feed &&
        threads(feed.items)
          .filter(thread => !reportsOnly || thread.some(m => m.reports))
          .map(thread => (
            <div className="talk-thread" key={thread[0].id}>
              {thread.map(render)}
            </div>
          ))}
      {feed?.more && (
        <button
          className="talk-more"
          disabled={busy}
          onClick={() => run({ action: list, limit: limit + (staff ? 50 : 5) })}
        >
          Mostrar más
        </button>
      )}
    </section>
  );
}
