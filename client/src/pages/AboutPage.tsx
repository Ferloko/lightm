import { FrontLayout } from "@/components/FrontLayout";
import { PageCover } from "@/components/Publication";
import { ArrowUpRight } from "lucide-react";
import { usePageBanner } from "@/lib/pageBanners";
import { Link } from "wouter";

const pillars: { number: string; title: string; body: string; href: string; cta: string }[] = [
  {
    number: "01",
    title: "Moda y Belleza",
    body: "Siluetas, oficios, rituales y gestos que definen cómo nos vemos y cómo queremos ser vistos.",
    href: "/moda",
    cta: "Leer Moda",
  },
  {
    number: "02",
    title: "Eventos y Living",
    body: "Los encuentros, los lugares y las formas de habitar que marcan el pulso de la temporada.",
    href: "/eventos",
    cta: "Ver Eventos",
  },
  {
    number: "03",
    title: "Runway",
    body: "Un directorio de casas y marcas para seguir de cerca lo que sube a la pasarela.",
    href: "/runway",
    cta: "Explorar Runway",
  },
  {
    number: "04",
    title: "La revista",
    body: "Ediciones digitales que reúnen cada número como una pieza para leer de principio a fin.",
    href: "/sobre-moda",
    cta: "Ver ediciones",
  },
];

const principles: { title: string; body: string }[] = [
  {
    title: "Criterio",
    body: "Elegimos menos y miramos mejor. Cada historia tiene que ganarse su lugar en la página.",
  },
  {
    title: "Curiosidad",
    body: "Preguntamos antes de afirmar. Nos interesa lo que empieza, no solo lo que ya es tendencia.",
  },
  { title: "Cuidado", body: "Con las imágenes, con las palabras y con las personas que aparecen en ellas." },
];

export default function AboutPage() {
  const banner = usePageBanner("about");
  return (
    <FrontLayout>
      <PageCover banner={banner} />
      <section className="front-block press-manifesto">
        <h2>Manifiesto</h2>
        <p>
          Creemos que la moda es una forma de leer el presente. Por eso hacemos una revista que mira despacio y
          encuentra la historia detrás de una prenda, el oficio detrás de una imagen y la conversación detrás de
          cada temporada.
        </p>
      </section>
      <section className="front-block press-ruled">
        <div className="front-heading">
          <h2>Cuatro maneras de mirar</h2>
        </div>
        <div className="press-columns">
          {pillars.map(item => (
            <Link href={item.href} key={item.number}>
              <small>{item.number}</small>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <span className="front-read">
                {item.cta} <ArrowUpRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="front-block press-ruled">
        <div className="front-heading">
          <h2>Cómo trabajamos</h2>
        </div>
        <div className="press-columns">
          {principles.map(item => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>
      <nav className="front-block press-suggestions" aria-label="Más sobre LIGHT">
        <Link href="/masthead">
          <strong>Masthead</strong>
          <span>Las personas detrás de la revista</span>
          <ArrowUpRight size={18} />
        </Link>
        <Link href="/business">
          <strong>Business</strong>
          <span>Colaboraciones y proyectos con LIGHT</span>
          <ArrowUpRight size={18} />
        </Link>
      </nav>
    </FrontLayout>
  );
}
