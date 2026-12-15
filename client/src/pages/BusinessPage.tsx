import { FrontLayout } from "@/components/FrontLayout";
import { PageCover } from "@/components/Publication";
import { ArrowUpRight } from "lucide-react";
import { usePageBanner } from "@/lib/pageBanners";
import ContactSubmissionForm from "@/components/ContactSubmissionForm";

const opportunities = [
  {
    number: "01",
    title: "Historias de marca",
    copy: "Ideas desarrolladas con sensibilidad editorial y una voz propia.",
  },
  {
    number: "02",
    title: "Presencia y colaboración",
    copy: "Formatos editoriales y digitales pensados en diálogo con LIGHT.",
  },
  {
    number: "03",
    title: "Encuentros y experiencias",
    copy: "Activaciones que acercan personas, cultura y conversación.",
  },
];

export default function BusinessPage() {
  const banner = usePageBanner("business");
  return (
    <FrontLayout>
      <PageCover banner={banner}>
        <a className="front-read" href="#colaboraciones">
          Conversar con LIGHT <ArrowUpRight size={16} />
        </a>
      </PageCover>
      <section className="front-block press-manifesto">
        <h2>Trabajar con LIGHT</h2>
        <p>
          LIGHT trabaja con marcas y organizaciones en propuestas que respetan su identidad y el punto de vista
          editorial de la revista. Cada proyecto se conversa y se construye a medida.
        </p>
      </section>
      <section className="front-block press-ruled">
        <div className="front-heading">
          <h2>Formas de colaborar</h2>
        </div>
        <div className="press-columns">
          {opportunities.map(item => (
            <article key={item.number}>
              <small>{item.number}</small>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>
      <ContactSubmissionForm />
    </FrontLayout>
  );
}
