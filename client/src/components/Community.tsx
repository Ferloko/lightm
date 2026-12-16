import { useState } from "react";
import type { EditorialArticle } from "@/lib/editorial";
import { originalKey } from "@/lib/discussion";
import Discussion from "./Discussion";

export default function Community({
  articles,
  readOnly,
}: {
  articles: EditorialArticle[];
  readOnly: boolean;
}) {
  const [selected, set] = useState("");
  const story = selected || articles[0]?.id || originalKey;
  return (
    <div className="community">
      <label>
        Artículo
        <select value={story} onChange={e => set(e.target.value)}>
          {articles.map(article => (
            <option key={article.id} value={article.id}>
              {article.title}
            </option>
          ))}
          <option value={originalKey}>Vestirse de futuro</option>
        </select>
      </label>
      <Discussion key={story} staff story={story} readOnly={readOnly} />
    </div>
  );
}
