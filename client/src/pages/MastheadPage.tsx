import { FrontLayout } from "@/components/FrontLayout";
import { PageCover } from "@/components/Publication";
import { UserRound } from "lucide-react";
import { usePageBanner } from "@/lib/pageBanners";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { defaultMastheadTeam, fetchMastheadTeam, onMastheadChange, type MastheadMember } from "@/lib/masthead";
import { safeImageUrl } from "@/lib/utils";

export default function MastheadPage() {
  const banner = usePageBanner("masthead");
  const [team, setTeam] = useState<MastheadMember[]>(defaultMastheadTeam);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const next = await fetchMastheadTeam();
        if (active) setTeam(next);
      } catch {
        if (active) setTeam(defaultMastheadTeam);
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    const unsubscribe = onMastheadChange(() => {
      void refresh();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Grouped by role, as in the LIGHT masthead; roles without people yet are left out.
  const staffed = team.filter(member => member.people.length > 0);
  const peopleCount = staffed.reduce((total, member) => total + member.people.length, 0);

  return (
    <FrontLayout>
      <PageCover banner={banner} />
      <section className="front-block" aria-labelledby="roster">
        <div className="front-heading">
          <h2 id="roster">Masthead</h2>
          <span>
            {loading ? "Cargando equipo…" : `${peopleCount} ${peopleCount === 1 ? "integrante" : "integrantes"}`}
          </span>
        </div>
        {staffed.map(member => (
          <section className="press-team" key={member.id}>
            <h3>{member.role}</h3>
            <div>
              {member.people.map(person => {
                const image = safeImageUrl(person.image) || safeImageUrl(person.coverImage);
                return (
                  <Link className="press-member" key={person.id} href={`/masthead/${person.slug}`}>
                    <div className="press-photo">
                      {image ? (
                        <img src={image} alt="" loading="lazy" />
                      ) : (
                        <UserRound size={36} strokeWidth={1.2} />
                      )}
                    </div>
                    <strong>{person.name}</strong>
                    {person.tagline && <p>{person.tagline}</p>}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
        {!loading && !staffed.length && <p>Integrantes por presentar.</p>}
      </section>
      {!!staffed.length && (
        <section className="front-block press-credits">
          <h2>Créditos</h2>
          {staffed.map(member => (
            <p key={member.id}>
              <strong>{member.role}</strong>
              <span>
                {member.people.map(person => (
                  <Link key={person.id} href={`/masthead/${person.slug}`}>
                    {person.name}
                  </Link>
                ))}
              </span>
            </p>
          ))}
        </section>
      )}
    </FrontLayout>
  );
}
