import FlipbookReader from "@/components/FlipbookReader";
import { hasFlipbook } from "@/lib/flipbook";
import { useMagazineEditions } from "@/lib/magazineCatalog";
import { editionPath } from "@shared/editionMetadata";
import "./embeddedEdition.css";

// The whole iframe belongs to the reader. Keep the magazine site and its
// navigation outside the frame, even when the host blocks third-party cookies.
export default function EmbeddedEdition({ number }: { number: string }) {
  const [catalog, loading] = useMagazineEditions();
  const edition = catalog.find(item => item.number === number);
  return (
    <main className="embedded-edition">
      {loading && !hasFlipbook(edition) ? (
        <span role="status">Cargando revista…</span>
      ) : edition && hasFlipbook(edition) ? (
        <FlipbookReader key={number} title={edition.title} volume={number} flipbook={edition.flipbook} />
      ) : (
        <a href={edition ? editionPath(number) + "#leer" : "/sobre-moda"} target="_blank" rel="noopener noreferrer">
          {edition ? "Abrir edición en LIGHT" : "Ver las ediciones de LIGHT"}
        </a>
      )}
    </main>
  );
}
