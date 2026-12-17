import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
export default function CreatorDialog({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog
      ref={dialog}
      aria-label={title}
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
