import SponsorSlot from "@/components/SponsorSlot";
import { FrontLayout } from "@/components/FrontLayout";
import { PageCover } from "@/components/Publication";
import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { usePageBanner } from "@/lib/pageBanners";
import { useMagazineEditions } from "@/lib/magazineCatalog";

type InfoKind = "sobre-moda" | "privacidad" | "terminos" | "cookies";

const content = {
  "sobre-moda": {
    label: "La revista",
    title: "Una revista para lo que viene.",
    dek: "LIGHT observa la cultura visual desde el presente: con curiosidad, criterio y una mirada abierta.",
    note: "Explora nuestras ediciones digitales. Cada número reúne historias sobre estilo, belleza, cultura y sociedad.",
  },
  privacidad: {
    label: "Privacidad",
    title: "Tu información merece cuidado.",
    dek: "Cómo LIGHT recopila, utiliza y protege los datos que compartes al leer, participar o suscribirte.",
    note: "Última actualización: 28 de octubre de 2026.",
  },
  terminos: {
    label: "Términos",
    title: "Las reglas de esta conversación.",
    dek: "Las condiciones que acompañan el uso de LIGHT, sus contenidos y sus espacios de participación.",
    note: "Última actualización: 28 de octubre de 2026.",
  },
  cookies: {
    label: "Cookies",
    title: "Una lectura más clara.",
    dek: "Qué son las cookies, para qué las usamos y cómo puedes decidir sobre ellas.",
    note: "Última actualización: 28 de octubre de 2026.",
  },
} as const;

const legalSections = {
  privacidad: [
    {
      title: "Qué datos podemos recibir",
      body: "LIGHT puede recibir la información que decides compartir, como tu correo electrónico al suscribirte a Correspondencia LIGHT, además de datos técnicos básicos necesarios para mantener el sitio seguro y medir visitas agregadas. No pedimos datos sensibles para leer la revista.",
    },
    {
      title: "Audiencia de la revista",
      body: "Contamos visitas por tipo de pantalla y origen general, aperturas de ediciones y ampliaciones de muestras. En el lector de LIGHT también contamos las páginas mostradas, el tiempo visible y las llegadas a la última página. Estos recuentos diarios se guardan sin nombres, correos ni direcciones de procedencia. Los visores externos pueden aplicar sus propias políticas de privacidad.",
    },
    {
      title: "Para qué los usamos",
      body: "Usamos los datos para prestar el servicio solicitado, enviarte la correspondencia cuando la pides, entender qué contenidos se consultan y mejorar la experiencia editorial. No vendemos listas de correo ni usamos tus datos para fines incompatibles con estas finalidades.",
    },
    {
      title: "Comentarios de invitados",
      body: "El nombre que elijas, tu comentario y la fecha serán públicos. Evita incluir datos personales. Guardamos una clave aleatoria en este navegador y su huella en la base de datos para gestionar tus comentarios, reacciones y denuncias. Puedes editar o borrar tu mensaje durante 15 minutos desde el mismo navegador. El equipo de LIGHT puede moderarlo.",
    },
    {
      title: "Participación y Me gusta",
      body: "Si marcas Me gusta, LIGHT genera un identificador aleatorio en este navegador para evitar contar dos veces el mismo navegador. Cuando Supabase está conectado, se conserva ese identificador junto a la historia y la fecha, sin asociarlo a tu nombre o correo. Puedes quitar el Me gusta desde el mismo navegador; si borras el almacenamiento del navegador, se tratará como una visita nueva.",
    },
    {
      title: "Conservación y derechos",
      body: "Conservamos la información mientras sea necesaria para la finalidad para la que fue recogida o mientras exista una obligación legal. Puedes solicitar acceso, rectificación o eliminación de los datos enviados mediante el formulario de Business. Los conteos de Me gusta quedan agregados a cada historia.",
    },
  ],
  terminos: [
    {
      title: "Uso del sitio",
      body: "Puedes leer, compartir y enlazar los contenidos de LIGHT para fines personales o informativos. El uso del sitio no permite copiar, revender o republicar de forma sistemática sus textos, imágenes, diseños o marcas sin autorización.",
    },
    {
      title: "Contenido editorial",
      body: "LIGHT procura mantener sus contenidos actualizados, pero una historia puede contener opiniones, referencias o enlaces de terceros. La presencia de un enlace externo no implica que LIGHT controle ni garantice ese sitio.",
    },
    {
      title: "Disponibilidad",
      body: "Trabajamos para que la revista esté disponible de forma continua, aunque pueden existir pausas por mantenimiento, actualizaciones o causas ajenas a LIGHT. Estos términos pueden actualizarse cuando cambien el servicio o la normativa aplicable.",
    },
  ],
  cookies: [
    {
      title: "Qué son",
      body: "Las cookies son pequeños archivos que un sitio guarda en tu navegador para recordar preferencias o entender cómo se utiliza una página. También pueden existir tecnologías equivalentes, como el almacenamiento local del navegador.",
    },
    {
      title: "Cómo las usa LIGHT",
      body: "LIGHT utiliza almacenamiento local para funciones de demostración y preferencias de la aplicación, y puede registrar visitas agregadas para el Dashboard editorial. Las integraciones externas, como el lector Heyzine, pueden establecer sus propias tecnologías según sus políticas.",
    },
    {
      title: "Cómo decidir",
      body: "Puedes borrar o bloquear cookies desde la configuración de tu navegador. Algunas funciones podrían dejar de recordar preferencias si desactivas el almacenamiento local, pero seguirás pudiendo consultar el contenido público de LIGHT.",
    },
  ],
} as const;

function MagazineCatalog({ note }: { note: string }) {
  const [editions, loading] = useMagazineEditions();
  return (
    <section id="ediciones" className="front-block press-editions">
      <div className="front-heading">
        <h2>Ediciones digitales</h2>
        <span>
          {editions.length} {editions.length === 1 ? "volumen" : "volúmenes"}
        </span>
      </div>
      <p className="press-note">{note}</p>
      <div className="press-grid press-catalog" aria-busy={loading}>
        {editions.map(edition => (
          <Link key={edition.number} href={`/revista/${edition.number}`} className="press-story">
            <div className="press-photo">
              {edition.coverImage ? <img src={edition.coverImage} loading="lazy" alt="" /> : <span>LIGHT</span>}
            </div>
            <div className="press-story-text">
              <small>
                Vol. {edition.number} · {edition.date}
              </small>
              <h3>{edition.title}</h3>
              {edition.dek && <p>{edition.dek}</p>}
            </div>
          </Link>
        ))}
      </div>
      {!loading && <SponsorSlot area="magazine" />}
    </section>
  );
}

export default function InfoPage({ kind }: { kind: InfoKind }) {
  const banner = usePageBanner(kind);
  const current = content[kind];
  const magazine = kind === "sobre-moda";
  return (
    <FrontLayout>
      <PageCover banner={banner} compact={!magazine}>
        {magazine && (
          <a href="#ediciones" className="front-read">
            Ver ediciones <ArrowUpRight size={16} />
          </a>
        )}
      </PageCover>
      {magazine ? (
        <MagazineCatalog note={current.note} />
      ) : (
        <div className="front-block press-legal">
          <aside>
            <p>{current.note}</p>
            <nav aria-label="Información legal">
              {(["privacidad", "terminos", "cookies"] as const).map(key => (
                <Link key={key} href={`/${key}`} aria-current={kind === key ? "page" : undefined}>
                  {content[key].label}
                </Link>
              ))}
            </nav>
          </aside>
          <article>
            {legalSections[kind].map(section => (
              <section key={section.title}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
              </section>
            ))}
          </article>
        </div>
      )}
    </FrontLayout>
  );
}
