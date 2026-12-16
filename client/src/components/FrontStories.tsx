import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { originalStory } from "@shared/storyMetadata";
import type { EditorialArticle } from "@/lib/editorial";
import type { HomepageFeatureContent } from "@/lib/homepageContent";
import type { HomepageVoicesContent } from "@/lib/homepageVoices";
import { safeHref, safeImageUrl } from "@/lib/utils";

const storyHref = (article: EditorialArticle) => `/historias/${article.slug || article.id}`;
type Edit<T> = { field: (key: keyof T) => ReactNode; image: ReactNode };

export function StoryCard({ article }: { article: EditorialArticle }) {
  const title = article.title || "Sin título";
  return (
    <article className="front-story">
      <Link href={storyHref(article)} className="story-card__image-wrap" aria-label={`Leer “${title}”`}>
        {article.image ? (
          <img className="story-card__image" src={article.image} alt="" loading="lazy" />
        ) : (
          <span className="story-card__image story-card__image--empty">LIGHT</span>
        )}
        <span className="image-hover-overlay" aria-hidden="true">
          <strong>{title}</strong>
          <small>
            Leer historia <ArrowUpRight size={14} />
          </small>
        </span>
      </Link>
      <div>
        <p>{article.category}</p>
        <h3>
          <Link href={storyHref(article)}>{title}</Link>
        </h3>
      </div>
    </article>
  );
}

/** The editor inserts controls into the same layout as the public page. */
export function Latest({
  lead,
  stories,
  feature,
  edit,
}: {
  lead?: EditorialArticle;
  stories: EditorialArticle[];
  feature: HomepageFeatureContent;
  edit?: Edit<HomepageFeatureContent>;
}) {
  const href = safeHref(feature.ctaHref) || (lead ? storyHref(lead) : originalStory.path);
  const image = safeImageUrl(lead?.image || feature.image);
  const summary = lead?.excerpt || lead?.lead || (!lead && feature.excerpt);
  const field = (key: keyof HomepageFeatureContent) => (edit ? edit.field(key) : feature[key]);
  const content = (
    <>
      {edit && !lead ? edit.image : image && <img src={image} alt="" loading="lazy" />}
      <div className="front-lead__body">
        <h3>{lead?.title || field("title")}</h3>
        {(summary || (edit && !lead)) && <p>{lead ? summary : field("excerpt")}</p>}
        {(edit || ((!lead || feature.updatedAt) && feature.asideQuote)) && (
          <blockquote>“{field("asideQuote")}”</blockquote>
        )}
        <small>
          {lead?.author || field("author")} · {lead?.readingTime || field("readingTime")}
        </small>
        <div>
          <span>{lead?.category || field("eyebrow")}</span>
          <span className="front-read">
            {edit ? field("ctaLabel") : feature.ctaLabel || "Leer historia"} <ArrowUpRight size={15} />
          </span>
        </div>
      </div>
    </>
  );
  return (
    <section className="front-block" id="seleccion">
      <div className="front-heading">
        <h2>
          <Link href="/latest">Lo último</Link>
        </h2>
        <Link href="/latest">
          Ver todo <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="front-latest" data-count={stories.length}>
        {edit ? (
          <div className="front-lead">{content}</div>
        ) : href.startsWith("/") ? (
          <Link className="front-lead" data-article-source="home_feature" href={href}>
            {content}
          </Link>
        ) : (
          <a
            className="front-lead"
            data-article-source="home_feature"
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            {content}
          </a>
        )}
        {stories.length > 0 && (
          <div className="front-pairs">
            {stories.map(article => (
              <StoryCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Voices({ voices, edit }: { voices: HomepageVoicesContent; edit?: Edit<HomepageVoicesContent> }) {
  const href = safeHref(voices.ctaHref) || "/sobre-moda";
  const field = (key: keyof HomepageVoicesContent) => (edit ? edit.field(key) : voices[key]);
  return (
    <section id="revista" className="front-block front-voices">
      {voices.image && <img loading="lazy" src={voices.image} alt={voices.imageAlt} />}
      <div>
        <small>{field("label")}</small>
        <h2>
          {field("title")} <em>{field("titleEmphasis")}</em>
        </h2>
        {(edit || voices.quote) && (
          <blockquote>
            “{field("quote")}” {(edit || voices.quoteAuthor) && <cite>— {field("quoteAuthor")}</cite>}
          </blockquote>
        )}
      </div>
      <div>
        <small>{field("sideEyebrow")}</small>
        <h3>{field("sideTitle")}</h3>
        <p>{field("sideText")}</p>
        {edit ? (
          <span className="front-read">
            {field("ctaLabel")} <ArrowUpRight size={16} />
          </span>
        ) : (
          voices.ctaLabel && (
            <a className="front-read" href={href}>
              {voices.ctaLabel} <ArrowUpRight size={16} />
            </a>
          )
        )}
      </div>
      {edit?.image}
    </section>
  );
}
