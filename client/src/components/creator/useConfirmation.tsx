import { useEffect, useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import CreatorDialog from "./CreatorDialog";

type Confirmation = {
  title: string;
  description: string;
  action: string;
  excerpt?: string;
  image?: string;
  destructive?: boolean;
};

export function useConfirmation() {
  const [request, setRequest] = useState<Confirmation | null>(null);
  const pending = useRef<((accepted: boolean) => void) | null>(null);
  const descriptionId = useId();

  useEffect(() => () => pending.current?.(false), []);

  function ask(options: Confirmation) {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>(resolve => {
      pending.current = resolve;
      setRequest(options);
    });
  }

  function finish(accepted: boolean) {
    pending.current?.(accepted);
    pending.current = null;
    setRequest(null);
  }

  const confirmation = request && (
    <CreatorDialog
      title={request.title}
      close={() => finish(false)}
      descriptionId={descriptionId}
    >
      <div id={descriptionId}>
        {(request.excerpt || request.image) && (
          <div className="ac-sample">
            {request.image && <img src={request.image} alt="" />}
            {request.excerpt && <span>{request.excerpt}</span>}
          </div>
        )}
        <p>{request.description}</p>
      </div>
      <footer className="ac-confirm-actions">
        <button type="button" data-cancel onClick={() => finish(false)}>
          Cancelar
        </button>
        <button
          type="button"
          className={request.destructive ? "ac-solid ac-delete" : "ac-solid"}
          onClick={() => finish(true)}
        >
          {request.destructive && <Trash2 size={16} aria-hidden />}
          {request.action}
        </button>
      </footer>
    </CreatorDialog>
  );
  return { ask, confirmation };
}
