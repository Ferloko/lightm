import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
export default function CreatorDialog({
  title,
  children,
  close,
  wide = false,
  descriptionId,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  descriptionId?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector<HTMLButtonElement>("[data-cancel]")?.focus();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog
      ref={dialog}
      aria-label={title}
      aria-describedby={descriptionId}
      className={"ac-dialog" + (wide ? " ac-wide" : "")}
      onCancel={e => {
        e.preventDefault();
        close();
      }}
      onClick={e => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="ac-dialog-body">
        <header>
          <h2>{title}</h2>
          <button aria-label="Cerrar" onClick={close}>
            <X size={19} />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body
  );
}
