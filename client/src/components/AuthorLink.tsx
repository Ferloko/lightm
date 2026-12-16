import { useEffect, useState } from "react";
import { Link } from "wouter";
import { bylinePath, fetchMastheadTeam, onMastheadChange, type MastheadMember } from "@/lib/masthead";

export default function AuthorLink({ author }: { author: string }) {
  const [team, setTeam] = useState<MastheadMember[]>([]);
  useEffect(() => {
    let version = 0;
    const refresh = async () => {
      const current = ++version;
      const next = await fetchMastheadTeam().catch(() => []);
      if (version === current) setTeam(next);
    };
    void refresh();
    const unsubscribe = onMastheadChange(refresh);
    return () => {
      version++;
      unsubscribe();
    };
  }, []);
  const path = bylinePath(team, author);
  return path ? <Link className="article-byline" href={path} rel="author">{author}</Link> : <>{author}</>;
}
