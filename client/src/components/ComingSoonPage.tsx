import { FrontLayout } from "@/components/FrontLayout";
import { PageCover } from "@/components/Publication";
import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import type { ComingSoonPage as ComingSoonConfig } from "@/lib/pageAvailability";

export default function ComingSoonPage({ page }: { page: ComingSoonConfig }) {
  return (
    <FrontLayout>
      <PageCover
        banner={{ kicker: page.label + " / Próximamente", title: page.title, dek: page.message, image: page.image }}
      >
        <Link href={page.path === "/archivo" ? "/latest" : "/archivo"} className="front-read">
          {page.path === "/archivo" ? "Leer lo último" : "Explorar el archivo"} <ArrowUpRight size={16} />
        </Link>
      </PageCover>
      <div className="front-block press-tools">
        <h2>Mientras tanto</h2>
        <Link className="front-read" href="/">
          Volver a la portada <ArrowUpRight size={16} />
        </Link>
      </div>
      <nav className="front-block press-suggestions" aria-label="Seguir explorando">
        <Link href="/latest">
          <strong>Lo último</strong>
          <span>Historias recientes</span>
          <ArrowUpRight size={18} />
        </Link>
        <Link href="/#newsletter">
          <strong>Newsletter</strong>
          <span>LIGHT en tu correo</span>
          <ArrowUpRight size={18} />
        </Link>
      </nav>
    </FrontLayout>
  );
}
