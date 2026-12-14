import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Award } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function ActorDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getActorBySlug, getMoviesByActor } = useArchive();
  const actor = slug ? getActorBySlug(slug) : undefined;

  const actorJsonLd = useMemo(
    () =>
      actor
        ? {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: actor.name,
            jobTitle: actor.title,
            description: actor.bio,
            image: actor.portraitUrl,
          }
        : undefined,
    [actor]
  );

  useDocumentMetadata({
    title: actor ? `${actor.name} (${actor.title}) — TFI ARCHIVE` : 'Actor Not Found — TFI ARCHIVE',
    description: actor
      ? `${actor.name} (${actor.activeYears}) — ${actor.bio.slice(0, 140)}`
      : 'Explore legendary Telugu cinema actors in TFI ARCHIVE.',
    image: actor?.portraitUrl,
    ogType: 'profile',
    jsonLd: actorJsonLd,
  });

  if (!actor) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-[1440px] px-5 py-28 text-center sm:px-8 lg:px-12">
          <p className="text-xs tracking-[0.2em] text-[#E50914] tabular-mono">404 / NOT CATALOGED</p>
          <h1 className="display-tight mt-3 text-4xl font-extrabold text-white">Actor Not Found</h1>
          <Link
            to="/actors"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Actors Directory</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const filmography = getMoviesByActor(actor.slug);
  const featuredFilmPoster = filmography.find((entry) => entry.movie.posterUrl)?.movie;

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 lg:px-12">
        <Link
          to="/actors"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#9A9A9A] transition-colors hover:text-white tabular-mono"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>02 / BACK TO ACTORS</span>
        </Link>

        {/* Dramatic 50/50 Split Hero */}
        <section className="mt-8 grid grid-cols-1 items-stretch gap-8 border-b border-[#1F1F1F] pb-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[420px] w-full overflow-hidden border border-[#1F1F1F] bg-[#0D0D0D] lg:min-h-[540px]">
              <ArchivalArtwork
                src={actor.portraitUrl ?? featuredFilmPoster?.posterUrl}
                alt={`${actor.name} portrait`}
                motif={actor.motif}
                title={actor.name}
                subtitle={actor.title}
                teluguLabel={actor.teluguName}
                monogram={actor.monogram}
                code={`ACTOR ${actor.index}`}
                cropMargin={featuredFilmPoster?.cropPosterMargin}
                variant="portrait"
                className="h-full w-full"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-7 lg:pl-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-[0.16em] text-[#888888] tabular-mono">
                <span className="text-[#E50914]">PERFORMER NO. {actor.index}</span>
                <span aria-hidden="true">/</span>
                <span>{actor.era}</span>
                <span aria-hidden="true">·</span>
                <span>{actor.activeYears}</span>
              </div>

              <h1 className="display-tight mt-4 text-5xl font-extrabold leading-[0.95] text-white sm:text-6xl lg:text-7xl">
                {actor.name}
              </h1>

              <p className="font-telugu mt-3 text-xl text-[#9A9A9A]">{actor.teluguName}</p>
              <p className="mt-2 text-sm font-semibold tracking-wide text-[#E50914]">
                {actor.title}
              </p>

              <p className="mt-7 max-w-2xl text-base leading-relaxed text-[#CCCCCC] sm:text-lg">
                {actor.bio}
              </p>

              {/* Signature Traits as clean unboxed typographic strip */}
              <div className="mt-8 border-t border-[#1F1F1F] pt-6">
                <p className="text-[11px] tracking-[0.18em] text-[#777777] tabular-mono">
                  SIGNATURE PERFORMANCE TRAITS
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-white">
                  {actor.signatureTraits.map((trait, idx) => (
                    <span key={trait} className="flex items-center gap-3">
                      {idx > 0 && (
                        <span className="text-[#444444]" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <span>{trait}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Awards Block */}
            <div className="mt-10 border-t border-[#1F1F1F] pt-6">
              <p className="text-[11px] tracking-[0.18em] text-[#777777] tabular-mono">
                SELECTED HONORS & AWARDS
              </p>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {actor.awards.map((award) => (
                  <li
                    key={award}
                    className="flex items-start gap-2.5 border border-[#1F1F1F] bg-[#0D0D0D] px-3.5 py-3 text-xs leading-relaxed text-[#E2E2E2]"
                  >
                    <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E50914]" aria-hidden="true" />
                    <span>{award}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Interactive Filmography Timeline */}
        <section className="pt-14">
          <div className="flex flex-col justify-between gap-2 pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#E50914] tabular-mono">
                ARCHIVAL FILMOGRAPHY TIMELINE
              </p>
              <h2 className="display-tight mt-2 text-3xl font-bold text-white sm:text-4xl">
                Cataloged Performances
              </h2>
            </div>
            <span className="text-xs text-[#777777] tabular-mono">
              {filmography.length} ARCHIVED {filmography.length === 1 ? 'MOTION PICTURE' : 'MOTION PICTURES'}
            </span>
          </div>

          <div className="divide-y divide-[#1F1F1F] border-y border-[#1F1F1F]">
            {filmography.map((entry, idx) => (
              <Link
                key={entry.movie.slug}
                to={`/movies/${entry.movie.slug}`}
                className="group grid grid-cols-1 items-center gap-4 py-6 transition-colors duration-200 hover:bg-[#0D0D0D] sm:grid-cols-12 sm:px-4"
              >
                <div className="flex items-center gap-4 sm:col-span-2">
                  <span className="text-xs text-[#555555] tabular-mono">0{idx + 1}</span>
                  <span className="display-tight text-2xl font-bold text-white tabular-mono group-hover:text-[#E50914] transition-colors">
                    {entry.movie.year}
                  </span>
                </div>

                <div className="sm:col-span-5">
                  <h3 className="display-tight text-2xl font-bold text-white transition-colors group-hover:text-[#E50914]">
                    {entry.movie.title}
                  </h3>
                  <p className="font-telugu mt-0.5 text-sm text-[#777777]">
                    {entry.movie.teluguTitle}
                  </p>
                </div>

                <div className="sm:col-span-4">
                  <p className="text-[11px] tracking-[0.14em] text-[#666666] tabular-mono">
                    CHARACTER ROLE
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">{entry.roleName}</p>
                  {entry.director && (
                    <p className="mt-0.5 text-xs text-[#888888]">Dir. {entry.director.name}</p>
                  )}
                </div>

                <div className="flex items-center justify-end sm:col-span-1">
                  <ArrowUpRight className="h-5 w-5 text-[#555555] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
