import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Award } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function DirectorDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getDirectorBySlug, getDirectorCollaborators, getMoviesByDirector } = useArchive();
  const director = slug ? getDirectorBySlug(slug) : undefined;

  const directorJsonLd = useMemo(
    () =>
      director
        ? {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: director.name,
            jobTitle: 'Film Director',
            description: director.bio,
            image: director.portraitUrl,
          }
        : undefined,
    [director]
  );

  useDocumentMetadata({
    title: director ? `${director.name} — Director | TFI ARCHIVE` : 'Director Not Found — TFI ARCHIVE',
    description: director
      ? `${director.name} (${director.activeYears}) — ${director.bio.slice(0, 140)}`
      : 'Explore visionary Telugu film directors in TFI ARCHIVE.',
    image: director?.portraitUrl,
    ogType: 'profile',
    jsonLd: directorJsonLd,
  });

  if (!director) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-[1440px] px-5 py-28 text-center sm:px-8 lg:px-12">
          <p className="text-xs tracking-[0.2em] text-[#E50914] tabular-mono">404 / NOT CATALOGED</p>
          <h1 className="display-tight mt-3 text-4xl font-extrabold text-white">Director Not Found</h1>
          <Link
            to="/directors"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Directors Directory</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const films = getMoviesByDirector(director.slug);
  const collaborators = getDirectorCollaborators(director.slug);
  const heroArtMovie = films.find((f) => Boolean(f.posterUrl));

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 lg:px-12">
        <Link
          to="/directors"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#9A9A9A] transition-colors hover:text-white tabular-mono"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>03 / BACK TO DIRECTORS</span>
        </Link>

        {/* Editorial Portrait & Directing Philosophy Hero */}
        <section className="mt-8 grid grid-cols-1 items-stretch gap-10 border-b border-[#1F1F1F] pb-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[420px] w-full overflow-hidden border border-[#1F1F1F] bg-[#0D0D0D]">
              <ArchivalArtwork
                src={director.portraitUrl ?? heroArtMovie?.posterUrl}
                alt={`${director.name} archival dossier`}
                motif={director.motif}
                title={director.name}
                subtitle={director.activeYears}
                teluguLabel={director.teluguName}
                monogram={director.monogram}
                code={`DIR-${director.index}`}
                cropMargin={heroArtMovie?.cropPosterMargin}
                variant="portrait"
                className="h-full w-full"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-[0.16em] text-[#888888] tabular-mono">
                <span className="text-[#E50914]">AUTEUR NO. {director.index}</span>
                <span aria-hidden="true">/</span>
                <span>ACTIVE {director.activeYears}</span>
              </div>

              <h1 className="display-tight mt-4 text-5xl font-extrabold leading-[0.95] text-white sm:text-6xl lg:text-7xl">
                {director.name}
              </h1>
              <p className="font-telugu mt-3 text-xl text-[#9A9A9A]">{director.teluguName}</p>

              {/* Pull Quote framed with subtle top/bottom hairlines (zero thick left border) */}
              <blockquote className="mt-8 border-y border-[#1F1F1F] py-6">
                <p className="display-tight text-2xl font-medium italic leading-snug text-white sm:text-3xl">
                  "{director.quote}"
                </p>
              </blockquote>

              <p className="mt-7 max-w-2xl text-base leading-relaxed text-[#CCCCCC] sm:text-lg">
                {director.bio}
              </p>

              {/* Signature Craft */}
              <div className="mt-8">
                <p className="text-[11px] tracking-[0.18em] text-[#777777] tabular-mono">
                  SIGNATURE CINEMATIC LANGUAGE
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-medium text-white">
                  {director.signatureStyle.map((trait, idx) => (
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

            <div className="mt-10 border-t border-[#1F1F1F] pt-6">
              <p className="text-[11px] tracking-[0.18em] text-[#777777] tabular-mono">
                MAJOR HONORS
              </p>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {director.awards.map((award) => (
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

        {/* Numbered Directed Filmography Deck */}
        <section className="pt-14">
          <div className="flex flex-col justify-between gap-2 pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#E50914] tabular-mono">
                DIRECTED FILMOGRAPHY DECK
              </p>
              <h2 className="display-tight mt-2 text-3xl font-bold text-white sm:text-4xl">
                Curated Works
              </h2>
            </div>
            <span className="text-xs text-[#777777] tabular-mono">
              {films.length} ARCHIVED {films.length === 1 ? 'WORK' : 'WORKS'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {films.map((movie, idx) => (
              <Link
                key={movie.slug}
                to={`/movies/${movie.slug}`}
                className="group grid grid-cols-1 overflow-hidden border border-[#1F1F1F] bg-[#0D0D0D] transition-colors duration-200 hover:border-[#E50914] sm:grid-cols-12"
              >
                <div className="aspect-[3/4] sm:col-span-5 sm:aspect-auto">
                  <ArchivalArtwork
                    src={movie.posterUrl}
                    alt={`${movie.title} poster`}
                    motif={movie.motif}
                    title={movie.title}
                    teluguLabel={movie.teluguTitle}
                    code={`0${idx + 1}`}
                    cropMargin={movie.cropPosterMargin}
                    className="h-full w-full min-h-[220px]"
                  />
                </div>
                <div className="flex flex-col justify-between p-6 sm:col-span-7">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#888888] tabular-mono">
                      <span>0{idx + 1} / {movie.year}</span>
                      <span>{movie.runtime}</span>
                    </div>
                    <h3 className="display-tight mt-3 text-2xl font-bold text-white transition-colors group-hover:text-[#E50914]">
                      {movie.title}
                    </h3>
                    <p className="font-telugu mt-1 text-sm text-[#777777]">{movie.teluguTitle}</p>
                    <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-[#9A9A9A]">
                      {movie.synopsis}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-[#1F1F1F] pt-3.5 text-xs tabular-mono">
                    <span className="text-[#CCCCCC]">{movie.boxOffice}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#666666] group-hover:text-[#E50914]" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Frequent Cast & Producer Collaborators */}
        {(collaborators.actors.length > 0 || collaborators.producers.length > 0) && (
          <section className="mt-16 border-t border-[#1F1F1F] pt-12">
            <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
              CREATIVE NETWORK
            </p>
            <h2 className="display-tight mt-2 text-2xl font-bold text-white sm:text-3xl">
              Archived Collaborators
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
              {collaborators.actors.length > 0 && (
                <div>
                  <h3 className="mb-4 text-xs tracking-[0.16em] text-[#E50914] tabular-mono">
                    FEATURED ACTORS
                  </h3>
                  <div className="divide-y divide-[#1F1F1F] border border-[#1F1F1F] bg-[#0D0D0D]">
                    {collaborators.actors.map(({ actor, films: collabFilms }) => (
                      <Link
                        key={actor.slug}
                        to={`/actors/${actor.slug}`}
                        className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#141414]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white transition-colors group-hover:text-[#E50914]">
                            {actor.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#888888]">
                            {collabFilms.join(' · ')}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#555555] group-hover:text-[#E50914]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {collaborators.producers.length > 0 && (
                <div>
                  <h3 className="mb-4 text-xs tracking-[0.16em] text-[#E50914] tabular-mono">
                    PRODUCTION BANNERS
                  </h3>
                  <div className="divide-y divide-[#1F1F1F] border border-[#1F1F1F] bg-[#0D0D0D]">
                    {collaborators.producers.map(({ producer, films: collabFilms }) => (
                      <Link
                        key={producer.slug}
                        to={`/producers/${producer.slug}`}
                        className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#141414]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white transition-colors group-hover:text-[#E50914]">
                            {producer.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#888888]">
                            {collabFilms.join(' · ')}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#555555] group-hover:text-[#E50914]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
