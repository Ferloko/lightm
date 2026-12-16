import SponsorSlot from "@/components/SponsorSlot";
import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { StoryCardsSkeleton } from "@/components/EditorialSkeleton";
import { FrontLayout } from "@/components/FrontLayout";
import { PageCover, StoryTile, Subscribe } from "@/components/Publication";
import { usePublishedStories } from "@/hooks/usePublishedStories";
import { newestFirst } from "@/lib/homeLayout";
import { usePageBanner } from "@/lib/pageBanners";

const labels = { moda: "Moda", belleza: "Belleza", eventos: "Eventos" };

export default function SectionPage({ section }: { section: keyof typeof labels }) {
  const banner = usePageBanner(section);
  const { articles, loading } = usePublishedStories();
  const stories = newestFirst(articles.filter(article => article.category.trim().toLowerCase() === section));
  const label = labels[section];
  return (
    <FrontLayout>
      <PageCover banner={banner}>
        <a className="front-read" href="#historias">
          Explorar historias <ArrowUpRight size={16} />
        </a>
      </PageCover>
      <section id="historias" className="front-block">
        <div className="front-heading">
          <h2>{label}</h2>
          <Link href="/archivo">
            Ver archivo <ArrowUpRight size={16} />
          </Link>
        </div>
        {loading ? (
          <StoryCardsSkeleton />
        ) : stories.length ? (
          <div className="press-grid press-section">
            {stories.slice(0, 6).map(article => <StoryTile key={article.id} article={article} />)}
            {stories.length > 6 && <SponsorSlot area={section} />}
            {stories.slice(6).map(article => <StoryTile key={article.id} article={article} />)}
          </div>
        ) : (
          <p>Estamos preparando las primeras historias de {label}.</p>
        )}
        {!loading && stories.length > 0 && stories.length <= 6 && <SponsorSlot area={section} />}
      </section>
      <Subscribe />
    </FrontLayout>
  );
}
