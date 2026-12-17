import { FrontLayout } from "@/components/FrontLayout";
import DevicePreview from "./creator/DevicePreview";
import PublicArticleView from "@/components/PublicArticleView";
import { Subscribe } from "@/components/Publication";
import type { EditorialArticle } from "@/lib/editorial";

export default function CleanArticlePreview({
  article,
  onClose,
}: {
  article: EditorialArticle;
  onClose: () => void;
}) {
  return (
    <DevicePreview close={onClose}>
      <FrontLayout hasMain className="press-reading dynamic-article">
        <PublicArticleView article={article} preview />
        <Subscribe />
      </FrontLayout>
    </DevicePreview>
  );
}
