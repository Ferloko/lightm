import { useContext } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import HeroText from "@/components/HeroText";
import { fmtScore, livingMeta } from "@/components/LivingCards";
import { livingHref, livingScoreOf, type GuideReview } from "@/lib/living";
import { BannerDraftContext, usePageBanner } from "@/lib/pageBanners";
import { safeImageUrl } from "@/lib/utils";

/** Un Pick abre la guía. Sin él se respeta la cabecera configurada en Banners. */
export default function LivingHeader({ pick }: { pick?: GuideReview }) {
  const banner = usePageBanner("living");
  const draft = useContext(BannerDraftContext);
  const item = draft ? undefined : pick?.item;
  const image = (item && safeImageUrl(item.image)) || banner.image;
  const media = <div className="front-cover__visual" data-edit-field="image">
    <img src={image} alt="" fetchPriority="high" style={{ objectPosition: item ? "center" : banner.position }} />
  </div>;
  const wash = <img className="front-cover__wash" src={image} alt="" />;
  if (item && pick) return <Link className="front-cover guide-cover" href={livingHref(item)}>
    {media}
    <div className="front-cover__copy">{wash}
      <div>
        <span>LIGHT Living <b className="guide-pick">LIGHT Pick</b></span>
        <h1>{item.name}</h1>
        {item.verdict && <p>{item.verdict}</p>}
        <div className="guide-cover-meta">{livingMeta(pick.category.singular, item.place)} · {fmtScore(livingScoreOf(item))} / 5</div>
        <span className="front-read">Leer reseña <ArrowUpRight size={16} /></span>
      </div>
    </div>
  </Link>;

  if (!draft && !banner.custom && !Object.keys(banner.textOverride).length) {
    return <h1 className="guide-title">LIGHT Living</h1>;
  }
  return <section className="front-cover guide-cover">
    {media}
    <div className="front-cover__copy">{wash}
      <div>
        <span data-edit-field="kicker">{banner.kicker}</span>
        <h1 data-edit-field="title"><HeroText value={banner.title} /></h1>
        <p data-edit-field="dek">{banner.dek || "Una guía de lugares elegidos y reseñados por LIGHT."}</p>
        <a href="#guia" className="front-read">Explorar la guía <ArrowDown size={16} /></a>
      </div>
    </div>
  </section>;
}
