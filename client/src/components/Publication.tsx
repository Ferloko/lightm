import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { useState, type ReactNode } from "react";
import { Newsletter } from "./FrontLayout";
import HeroText from "./HeroText";
import { safeImageUrl } from "@/lib/utils";
import type { EditorialArticle } from "@/lib/editorial";
import type { PageBanner } from "@/lib/pageBanners";

type Cover = Pick<PageBanner, "image" | "kicker" | "title" | "dek"> & { position?: string; ready?: boolean };

/** Preserve the four banner fields and the photograph's vertical focal point. */
export function PageCover({
  banner,
  children,
  compact = false,
  fields,
}: {
  banner: Cover;
  children?: ReactNode;
  compact?: boolean;
  fields?: { title: ReactNode; dek: ReactNode };
}) {
  const image = safeImageUrl(banner.image);
  const pending = banner.ready === false;
  return (
    <section
      aria-busy={pending}
      className={`front-cover press-cover${compact ? " press-cover--compact" : ""}${image || pending ? "" : " press-cover--plain"}`}
    >
      <div className="front-cover__visual" data-edit-field="image">
        {image && <img src={image} alt="" style={{ objectPosition: banner.position }} fetchPriority="high" />}
      </div>
      <div className="front-cover__copy">
        {image && <img className="front-cover__wash" src={image} alt="" />}
        <div>
          <span data-edit-field="kicker">{banner.kicker.replace(/\s*\/\s*$/, "")}</span>
          <h1 data-edit-field="title">
            {fields?.title ?? <HeroText value={banner.title} />}
          </h1>
          <p data-edit-field="dek">{fields?.dek ?? banner.dek}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

export function StoryTile({ article, summary = true }: { article: EditorialArticle; summary?: boolean }) {
  const image = safeImageUrl(article.image);
  return (
    <Link href={`/historias/${article.slug || article.id}`} className="press-story">
      <div className="press-photo">{image ? <img src={image} alt="" loading="lazy" /> : <span>LIGHT</span>}</div>
      <div className="press-story-text">
        <small>{[article.category, article.date].filter(Boolean).join(" · ")}</small>
        <h3>{article.title || "Sin título"}</h3>
        {summary && (article.excerpt || article.lead) && <p>{article.excerpt || article.lead}</p>}
        {article.author && <span>Por {article.author}</span>}
      </div>
    </Link>
  );
}

export function Subscribe() {
  const [done, setDone] = useState(false);
  return <Newsletter bottom subscribed={done} onSuccess={() => setDone(true)} />;
}

export function Missing({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <section className="front-block press-missing">
      <h1>{title}</h1>
      <Link className="front-read" href={href}>
        {label} <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}
