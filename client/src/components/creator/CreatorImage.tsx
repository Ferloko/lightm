import { useConfirmation } from "./useConfirmation";
import { useEffect, useRef, useState } from "react";
import { Crop, Upload, Trash2 } from "lucide-react";
import { ImageUrlFrame } from "../InlineEditing";
import { uploadRemoteImage } from "@/lib/editorial";
import { isDemoMode } from "@/lib/supabase";
import CreatorDialog from "./CreatorDialog";

export function CreatorImage({
  articleId,
  src,
  change,
  cover = false,
}: {
  articleId: string;
  src: string;
  change: (url: string) => void;
  cover?: boolean;
}) {
  const {ask, confirmation} = useConfirmation();
  async function removeImage() {
    if (await ask({
      title: cover ? "¿Quitar la portada?" : "¿Quitar esta imagen?",
      description: "Se quitará del artículo. El archivo original se conservará.",
      image: src,
      destructive: true,
      action: "Quitar imagen",
    })) change("");
  }
  const picker = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState("");
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  function select(file?: File) {
    if (!file) return;
    if (!/^image\/(png|webp|jpeg|avif)$/i.test(file.type) || file.size > 24 * 1024 * 1024) {
      setError("Usa una imagen JPG, PNG, WebP o AVIF de hasta 24 MB.");
      return;
    }
    setError("");
    setSource(URL.createObjectURL(file));
  }
  useEffect(
    () => () => {
      if (source.startsWith("blob:")) URL.revokeObjectURL(source);
    },
    [source]
  );
  return (
    <div
      className={"ac-image" + (drag ? " ac-drag" : "")}
      onDragOver={e => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDrag(true);
        }
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={e => {
        e.preventDefault();
        setDrag(false);
        select(e.dataTransfer.files[0]);
      }}
    >
      <ImageUrlFrame
        className={cover ? "article-draft-hero__visual" : "draft-inline-image"}
        src={src}
        onChange={url => url ? change(url) : void removeImage()}
        emptyLabel={cover ? "Arrastra la portada o pega una URL" : "Arrastra una imagen o pega una URL"}
      />
      <input
        type="file"
        ref={picker}
        accept="image/jpeg,image/png,image/webp,image/avif"
        hidden
        onChange={e => {
          select(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="ac-image-tools">
        <button onClick={() => picker.current?.click()}>
          <Upload size={14} />
          Subir imagen
        </button>
        {src && (
          <>
            <button onClick={() => setSource(src)}>
              <Crop size={14} />
              Encuadrar
            </button>
            <button title="Quitar imagen" aria-label="Quitar imagen" onClick={removeImage}>
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {confirmation}
      {source && (
        <CropDialog
          articleId={articleId}
          src={source}
          close={() => setSource("")}
          apply={url => {
            change(url);
            setSource("");
          }}
        />
      )}
    </div>
  );
}

function CropDialog({
  src,
  articleId,
  close,
  apply,
}: {
  src: string;
  articleId: string;
  close: () => void;
  apply: (url: string) => void;
}) {
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [ratio, setRatio] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(50),
    [y, setY] = useState(50);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => setPhoto(image);
    image.onerror = () =>
      setError(
        "No se puede recortar esta imagen. Si el servidor externo bloquea la edición, sube el archivo desde tu dispositivo."
      );
    image.src = src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);
  function draw(target: HTMLCanvasElement, max: number) {
    if (!photo) return;
    const { naturalWidth: w, naturalHeight: h } = photo;
    const aspect = ratio || w / h;
    const cw = Math.min(w, h * aspect) / zoom,
      ch = cw / aspect;
    const scale = Math.min(1, max / Math.max(cw, ch));
    target.width = Math.max(1, Math.round(cw * scale));
    target.height = Math.max(1, Math.round(ch * scale));
    target
      .getContext("2d")!
      .drawImage(photo, ((w - cw) * x) / 100, ((h - ch) * y) / 100, cw, ch, 0, 0, target.width, target.height);
  }
  useEffect(() => {
    if (canvas.current) draw(canvas.current, 900);
  }, [photo, ratio, zoom, x, y]);
  async function save() {
    setBusy(true);
    try {
      const output = document.createElement("canvas");
      draw(output, isDemoMode ? 1440 : 2400);
      const blob = await new Promise<Blob>((res, rej) =>
        output.toBlob(b => (b ? res(b) : rej()), "image/webp", isDemoMode ? 0.78 : 0.92)
      );
      if (isDemoMode) {
        const data = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(String(reader.result));
          reader.onerror = rej;
          reader.readAsDataURL(blob);
        });
        apply(data);
      } else {
        const url = await uploadRemoteImage(new File([blob], "editorial.webp", { type: blob.type }), articleId);
        if (!url) throw Error();
        apply(url);
      }
    } catch {
      setError("No se pudo guardar la imagen. Comprueba el archivo y vuelve a intentarlo.");
      setBusy(false);
    }
  }
  return (
    <CreatorDialog
      title="Encuadre"
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="ac-crop">
        <canvas ref={canvas} />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="ac-ratios">
        {[
          ["Original", 0],
          ["3:2", 1.5],
          ["4:5", 0.8],
          ["1:1", 1],
          ["16:9", 16 / 9],
        ].map(([name, value]) => (
          <button key={name} aria-pressed={ratio === value} onClick={() => setRatio(Number(value))}>
            {name}
          </button>
        ))}
      </div>
      <label>
        Zoom · {Math.round(100 * zoom)} %
        <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={e => setZoom(+e.target.value)} />
      </label>
      <label>
        Horizontal
        <input type="range" value={x} onChange={e => setX(+e.target.value)} />
      </label>
      <label>
        Vertical
        <input type="range" value={y} onChange={e => setY(+e.target.value)} />
      </label>
      <footer>
        <button disabled={busy} onClick={close}>
          Cancelar
        </button>
        <button className="ac-solid" disabled={!photo || busy} onClick={save}>
          {busy ? "Guardando…" : "Usar imagen"}
        </button>
      </footer>
    </CreatorDialog>
  );
}
