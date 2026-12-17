import { useLayoutEffect, useRef, useState } from "react";
import { Bold, Italic, Highlighter, Link2, List, ListOrdered, RemoveFormatting } from "lucide-react";
import type { TextRun, PageBlock } from "@/lib/pageBlocks";
import { safeLink } from "@/lib/creator";
import { textRuns } from "./FormattedText";
import CreatorDialog from "./CreatorDialog";

// Keep legacy plain text searchable. Only serialise the supported marks, never HTML.
function collect(root: HTMLElement) {
  const runs: TextRun[] = [];
  function walk(n: Node, style: Omit<TextRun, "text">) {
    if (n.nodeType === Node.TEXT_NODE) {
      if (n.textContent) runs.push({ ...style, text: n.textContent });
      return;
    }
    if (!(n instanceof HTMLElement)) return;
    if (n.tagName === "BR") {
      if (n.nextSibling) runs.push({ text: "\n" });
      return;
    }
    const mark = { ...style };
    if (["STRONG", "B"].includes(n.tagName)) mark.bold = true;
    if (["EM", "I"].includes(n.tagName)) mark.italic = true;
    if (n.tagName === "MARK" || n.style.backgroundColor) mark.highlight = true;
    if (n.tagName === "A") mark.link = safeLink(n.getAttribute("href") || "");
    if (["P", "DIV"].includes(n.tagName) && n.previousSibling) runs.push({ text: "\n" });
    n.childNodes.forEach(child => walk(child, mark));
  }
  root.childNodes.forEach(n => walk(n, {}));
  return {
    content: runs.map(r => r.text).join(""),
    runs: runs.some(r => r.bold || r.italic || r.link || r.highlight) ? runs : undefined,
  };
}
function show(root: HTMLElement, runs: TextRun[]) {
  root.replaceChildren();
  for (const r of runs) {
    let node: Node = document.createTextNode(r.text);
    for (const [active, tag] of [
      [r.bold, "b"],
      [r.italic, "i"],
      [r.highlight, "mark"],
    ] as const) {
      if (active) {
        const el = document.createElement(tag);
        el.append(node);
        node = el;
      }
    }
    const link = safeLink(r.link);
    if (link) {
      const a = document.createElement("a");
      a.href = link;
      a.append(node);
      node = a;
    }
    root.append(node);
  }
}
export default function RichBlock({
  block,
  label,
  placeholder,
  change,
}: {
  block: PageBlock;
  label: string;
  placeholder?: string;
  change: (patch: Partial<PageBlock>) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef("");
  const savedRange = useRef<Range | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const signature = JSON.stringify([block.content, block.runs]);
  useLayoutEffect(() => {
    if (last.current !== signature) show(ref.current!, textRuns(block));
    last.current = signature;
  }, [signature, block]);
  function sync() {
    const patch = collect(ref.current!);
    last.current = JSON.stringify([patch.content, patch.runs]);
    if (signature !== last.current) change(patch);
  }
  function run(cmd: string, value?: string) {
    ref.current?.focus();
    document.execCommand(cmd, false, value);
    sync();
  }
  function openLink() {
    const sel = window.getSelection();
    const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
    if (!range || range.collapsed || !ref.current?.contains(range.commonAncestorContainer)) {
      setError("Selecciona el texto que quieres enlazar.");
      return;
    }
    savedRange.current = range.cloneRange();
    setUrl(range.startContainer.parentElement?.closest("a")?.getAttribute("href") || "");
  }
  function applyLink(remove = false) {
    const href = safeLink(url?.trim());
    if (!remove && !href) return;
    setUrl(null);
    requestAnimationFrame(() => {
      if (!ref.current || !savedRange.current) return;
      ref.current.focus();
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(savedRange.current);
      run(remove ? "unlink" : "createLink", href);
    });
  }
  const tools = [
    { name: "Negrita", Icon: Bold, action: () => run("bold") },
    { name: "Cursiva", Icon: Italic, action: () => run("italic") },
    { name: "Destacar texto", Icon: Highlighter, action: () => run("hiliteColor", "#e0db9e") },
    { name: "Enlace", Icon: Link2, action: openLink },
    ...(block.type === "paragraph"
      ? (
          [
            { name: "Lista con viñetas", Icon: List, kind: "bullets" },
            { name: "Lista numerada", Icon: ListOrdered, kind: "numbers" },
          ] as const
        ).map(({ name, Icon, kind }) => ({
          name,
          Icon,
          active: block.list === kind,
          action: () => change({ list: block.list === kind ? undefined : kind }),
        }))
      : []),
    {
      name: "Quitar formato",
      Icon: RemoveFormatting,
      action: () => {
        run("unlink");
        run("removeFormat");
      },
    },
  ];
  return (
    <div className="ac-rich">
      <div className="ac-format" role="group" aria-label="Formato de texto">
        {tools.map(t => (
          <button
            key={t.name}
            title={t.name}
            aria-label={t.name}
            aria-pressed={"active" in t ? t.active : undefined}
            onMouseDown={e => e.preventDefault()}
            onClick={t.action}
          >
            <t.Icon size={16} />
          </button>
        ))}
        {block.list && <small>Una línea por elemento</small>}
      </div>
      {error && <p role="status">{error}</p>}
      <div
        ref={ref}
        role="textbox"
        aria-label={label}
        aria-multiline
        contentEditable
        suppressContentEditableWarning
        className="ac-write creator-formatted"
        data-placeholder={placeholder}
        data-list={block.list}
        onInput={sync}
        onSelect={() => setError("")}
        onDrop={e => e.preventDefault()}
        onPaste={e => {
          e.preventDefault();
          run("insertText", e.clipboardData.getData("text/plain"));
        }}
        onKeyDown={e => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            run("insertLineBreak");
          }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            openLink();
          }
        }}
      />
      {url !== null && (
        <CreatorDialog title="Enlace" close={() => setUrl(null)}>
          <form
            onSubmit={e => {
              e.preventDefault();
              applyLink();
            }}
          >
            <label>
              Dirección del enlace
              <input
                autoFocus
                type="url"
                value={url}
                placeholder="https://…"
                onChange={e => setUrl(e.target.value)}
              />
            </label>
            <footer>
              <button type="button" onClick={() => applyLink(true)}>
                Quitar enlace
              </button>
              <button className="ac-solid" disabled={!safeLink(url)}>
                Aplicar
              </button>
            </footer>
          </form>
        </CreatorDialog>
      )}
    </div>
  );
}
