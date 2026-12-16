import { originalKey } from "@/lib/discussion";
import Discussion from "@/components/Discussion";
import AuthorLink from "@/components/AuthorLink";
import SponsorSlot from "@/components/SponsorSlot";
import { FrontLayout } from "@/components/FrontLayout";
import { Subscribe } from "@/components/Publication";
import { useStoryMetadata } from "@/hooks/useStoryMetadata";
import { originalStory } from "@shared/storyMetadata";
import ArticleEngagement from "@/components/ArticleEngagement";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

const hero = originalStory.image;
const detail = "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=90";

export default function ArticlePage() {
  useStoryMetadata(originalStory);
  const [heroImageWide, setHeroImageWide] = useState<boolean | null>(null);
  const [heroImageVertical, setHeroImageVertical] = useState(false);

  return (
    <FrontLayout hasMain className="press-reading article-page">
      <main>
        <div className="public-article-breadcrumb article-page__breadcrumb">
          <Link href="/archivo">
            <ArrowLeft size={14} /> Archivo
          </Link>
          <span>LIGHT / PORTADA</span>
        </div>
        <section
          className={`article-hero${heroImageWide ? " article-hero--wide" : ""}${heroImageVertical ? " article-hero--vertical" : ""}`}
        >
          <div>
            <p className="eyebrow">Moda / Portada</p>
            <h1>
              Vestirse
              <br />
              <em>de futuro.</em>
            </h1>
            <p className="article-dek">
              Las prendas ya no siguen una sola dirección. Un armario más libre mezcla memoria, tecnología y una
              nueva idea de lo que significa estar bien vestido.
            </p>
            <div className="article-meta">
              <span>Por <AuthorLink author="Inés Valdés" /></span>
              <span>12 min de lectura</span>
              <span>06.10.2026</span>
            </div>
          </div>
          <img
            src={hero}
            alt="Editorial de moda con prendas contemporáneas"
            onLoad={event => {
              const image = event.currentTarget;
              const ratio = image.naturalWidth / image.naturalHeight;
              setHeroImageWide(ratio > 4 / 3);
              setHeroImageVertical(ratio < 3 / 4);
            }}
          />
        </section>
        <section className="article-body">
          <p className="article-lead">
            El futuro no llega con una silueta única. Llega en capas, en decisiones pequeñas, en la libertad de usar
            lo que ya existe de una manera distinta.
          </p>
          <div className="article-columns">
            <div>
              <p>
                Durante años, la moda habló de temporadas como si fueran fronteras. Hoy, las fronteras se han vuelto
                porosas. Una chaqueta heredada convive con una fibra inteligente; un zapato de archivo se mueve por
                la ciudad con la misma naturalidad que una pieza recién salida del estudio.
              </p>
              <p>
                Lo nuevo no es olvidar el pasado, sino aprender a editarlo. La elegancia aparece en esa tensión: una
                prenda que guarda memoria y, al mismo tiempo, abre una posibilidad.
              </p>
            </div>
            <div>
              <img src={detail} alt="Silueta de moda en un editorial" />
              <span>La forma de lo nuevo / Estudio LIGHT</span>
            </div>
          </div>
          <blockquote>“La elegancia no es una respuesta: es una forma de hacer preguntas.”</blockquote>
          <SponsorSlot area="article" />
          <div className="article-end">
            <ArticleEngagement articleKey="legacy:vestirse-de-futuro" />
            <a href="/business#colaboraciones" aria-label="Contactar con LIGHT">
              <Mail size={15} />
            </a>
            <Link href="/archivo">
              Más historias <ArrowUpRight size={15} />
            </Link>
          </div>
        </section>
      </main>
      <Discussion key={originalKey} story={originalKey} />
      <Subscribe />
    </FrontLayout>
  );
}
