import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Award, Play } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { TrailerModal } from '../components/TrailerModal';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function MovieDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getMovieWithRelations } = useArchive();
  const [trailerOpen, setTrailerOpen] = useState(false);

  const data = slug ? getMovieWithRelations(slug) : undefined;

  const movieJsonLd = useMemo(
    () =>
      data
        ? {
            '@context': 'https://schema.org',
            '@type': 'Movie',
            name: data.movie.title,
            datePublished: String(data.movie.year),
            description: data.movie.synopsis,
            genre: data.movie.genres,
            director: data.director ? { '@type': 'Person', name: data.director.name } : undefined,
            image: data.movie.posterUrl,
          }
        : undefined,
    [data]
  );

  useDocumentMetadata({
    title: data
      ? `${data.movie.title} (${data.movie.year}) — TFI ARCHIVE`
      : 'Film Not Found — TFI ARCHIVE',
    description: data
      ? `${data.movie.tagline} Directed by ${data.director?.name ?? 'TFI Auteur'} (${data.movie.year}). ${data.movie.synopsis.slice(0, 110)}`
      : 'Explore landmark Telugu films inside the TFI ARCHIVE permanent collection.',
    image: data?.movie.backdropUrl ?? data?.movie.posterUrl,
    ogType: 'video.movie',
    jsonLd: movieJsonLd,
  });

  if (!data) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-[1440px] px-5 py-28 text-center sm:px-8 lg:px-12">
          <p className="text-xs tracking-[0.2em] text-[#E50914] tabular-mono">404 / NOT CATALOGED</p>
          <h1 className="display-tight mt-3 text-4xl font-extrabold text-white">Film Not Found</h1>
          <p className="mt-3 text-sm text-[#888888]">
            This accession record does not exist in the permanent collection.
          </p>
          <Link
            to="/movies"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Movies Archive</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const { movie, director, producer, resolvedCast } = data;

  return (
    <PageTransition>
      {/* Full-Bleed Dark-Vignetted Cinematic Hero */}
      <section className="relative overflow-hidden border-b border-[#1F1F1F]">
        <div className="absolute inset-0">
          <ArchivalArtwork
            src={movie.backdropUrl}
            alt={`${movie.title} backdrop`}
            motif={movie.motif}
            title={movie.title}
            teluguLabel={movie.teluguTitle}
            code={`ACCESSION ${movie.index}`}
            cropMargin={movie.cropPosterMargin}
            variant="backdrop"
            className="h-full w-full opacity-45"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/75 to-[#050505]/50" />
        </div>

        <div className="relative mx-auto max-w-[1440px] px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20 lg:px-12">
          <Link
            to="/movies"
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#9A9A9A] transition-colors hover:text-white tabular-mono"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>01 / BACK TO MOVIES</span>
          </Link>

          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            {/* Poster Frame */}
            <div className="lg:col-span-4 xl:col-span-3">
              <div className="aspect-[3/4] w-full max-w-[320px] overflow-hidden border border-[#2A2A2A] bg-[#0D0D0D] shadow-2xl">
                <ArchivalArtwork
                  src={movie.posterUrl}
                  alt={`${movie.title} poster`}
                  motif={movie.motif}
                  title={movie.title}
                  subtitle={String(movie.year)}
                  teluguLabel={movie.teluguTitle}
                  code={`TFI-${movie.index}`}
                  cropMargin={movie.cropPosterMargin}
                  className="h-full w-full"
                />
              </div>
            </div>

            {/* Film Identity & Primary CTA */}
            <div className="lg:col-span-8 xl:col-span-9">
              <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-[0.14em] text-[#A3A3A3] tabular-mono">
                <span className="text-[#E50914]">ARCHIVE NO. {movie.index}</span>
                <span aria-hidden="true">/</span>
                <span>{movie.year}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.runtime}</span>
                <span aria-hidden="true">·</span>
                <span>{movie.era}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">{movie.rating}</span>
              </div>

              <h1 className="display-tight mt-4 text-4xl font-extrabold leading-[0.98] text-white sm:text-6xl lg:text-7xl">
                {movie.title}
              </h1>

              <p className="font-telugu mt-3 text-xl text-[#A8A8A8] sm:text-2xl">
                {movie.teluguTitle}
              </p>

              <p className="mt-4 max-w-2xl text-base italic text-[#C5C5C5] sm:text-lg">
                "{movie.tagline}"
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#888888] tabular-mono">
                {movie.genres.map((genre, idx) => (
                  <span key={genre} className="flex items-center gap-2">
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span>{genre}</span>
                  </span>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#E50914] px-7 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-200 hover:bg-[#ff1924] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Watch Trailer</span>
                </button>

                {director && (
                  <Link
                    to={`/directors/${director.slug}`}
                    className="inline-flex h-12 items-center gap-2 border border-[#262626] bg-[#0D0D0D] px-5 text-sm text-white whitespace-nowrap transition-colors hover:border-white"
                  >
                    <span className="text-[#888888]">Directed by</span>
                    <span className="font-semibold">{director.name}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Editorial Grid: Synopsis, Trivia, Specs & Awards */}
      <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left 7 Cols: Synopsis, Trivia, Awards */}
          <div className="space-y-12 lg:col-span-7">
            <section>
              <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
                CURATORIAL SYNOPSIS
              </p>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#D8D8D8]">
                {movie.synopsis}
              </p>
            </section>

            <section className="border-t border-[#1F1F1F] pt-10">
              <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
                ARCHIVAL TRIVIA & CULTURAL LEGACY
              </p>
              <ol className="mt-6 space-y-5">
                {movie.trivia.map((note, idx) => (
                  <li
                    key={note}
                    className="grid grid-cols-[2.2rem_1fr] gap-3 border-b border-[#161616] pb-5 last:border-b-0 last:pb-0"
                  >
                    <span className="pt-0.5 text-xs text-[#E50914] tabular-mono">
                      0{idx + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-[#B0B0B0] sm:text-base">{note}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="border-t border-[#1F1F1F] pt-10">
              <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
                HONORS & RECOGNITION
              </p>
              <ul className="mt-5 space-y-3">
                {movie.awards.map((award) => (
                  <li
                    key={award}
                    className="flex items-start gap-3 border border-[#1F1F1F] bg-[#0D0D0D] px-4 py-3.5 text-sm text-white"
                  >
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#E50914]" aria-hidden="true" />
                    <span>{award}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Right 5 Cols: Technical & Box Office Dossier */}
          <aside className="lg:col-span-5">
            <div className="border border-[#1F1F1F] bg-[#0D0D0D] p-6 sm:p-8">
              <p className="text-xs tracking-[0.18em] text-[#E50914] tabular-mono">
                TECHNICAL & THEATRICAL SPECS
              </p>
              <dl className="mt-6 divide-y divide-[#1F1F1F] text-sm">
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs tracking-[0.12em] text-[#888888] tabular-mono">YEAR</dt>
                  <dd className="text-right font-medium text-white tabular-mono">{movie.year}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs tracking-[0.12em] text-[#888888] tabular-mono">RUNTIME</dt>
                  <dd className="text-right font-medium text-white tabular-mono">{movie.runtime}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs tracking-[0.12em] text-[#888888] tabular-mono">MUSIC SCORE</dt>
                  <dd className="text-right font-medium text-white">{movie.musicDirector}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs tracking-[0.12em] text-[#888888] tabular-mono">CINEMATOGRAPHY</dt>
                  <dd className="text-right font-medium text-white">{movie.cinematographer}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs tracking-[0.12em] text-[#888888] tabular-mono">BUDGET</dt>
                  <dd className="text-right font-medium text-white tabular-mono">{movie.budget}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3.5">
                  <dt className="text-xs tracking-[0.12em] text-[#888888] tabular-mono">BOX OFFICE</dt>
                  <dd className="text-right font-semibold text-white tabular-mono">{movie.boxOffice}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* Clickable Director & Production Banner Cards */}
        <section className="mt-16 border-t border-[#1F1F1F] pt-12">
          <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
            CREATIVE LEADERSHIP & PRODUCTION BANNER
          </p>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {director && (
              <Link
                to={`/directors/${director.slug}`}
                className="group flex items-center justify-between gap-6 border border-[#1F1F1F] bg-[#0D0D0D] p-6 transition-colors duration-200 hover:border-[#E50914]"
              >
                <div className="flex items-center gap-5 min-w-0">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#262626] bg-[#050505] text-lg font-extrabold text-white display-tight group-hover:border-[#E50914]">
                    {director.monogram}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.16em] text-[#E50914] tabular-mono">
                      DIRECTOR
                    </p>
                    <h3 className="display-tight mt-1 truncate text-2xl font-bold text-white group-hover:text-[#E50914] transition-colors">
                      {director.name}
                    </h3>
                    <p className="mt-1 truncate text-xs text-[#888888]">
                      {director.signatureStyle.join(' · ')}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-[#666666] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
              </Link>
            )}

            {producer && (
              <Link
                to={`/producers/${producer.slug}`}
                className="group flex items-center justify-between gap-6 border border-[#1F1F1F] bg-[#0D0D0D] p-6 transition-colors duration-200 hover:border-[#E50914]"
              >
                <div className="flex items-center gap-5 min-w-0">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#262626] bg-[#050505] text-base font-extrabold text-white tabular-mono group-hover:border-[#E50914]">
                    {producer.logoMonogram}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.16em] text-[#E50914] tabular-mono">
                      PRODUCTION HOUSE · EST. {producer.foundedYear}
                    </p>
                    <h3 className="display-tight mt-1 truncate text-2xl font-bold text-white group-hover:text-[#E50914] transition-colors">
                      {producer.name}
                    </h3>
                    <p className="mt-1 truncate text-xs text-[#888888]">
                      Founded by {producer.founder}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-[#666666] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
              </Link>
            )}
          </div>
        </section>

        {/* Cast Ensemble Section */}
        <section className="mt-14 border-t border-[#1F1F1F] pt-12">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
                PRINCIPAL CAST & CHARACTERS
              </p>
              <h2 className="display-tight mt-2 text-2xl font-bold text-white sm:text-3xl">
                Featured Performances
              </h2>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {resolvedCast.map((member) =>
              member.actor ? (
                <Link
                  key={`${member.actorName}-${member.roleName}`}
                  to={`/actors/${member.actor.slug}`}
                  className="group flex flex-col justify-between border border-[#1F1F1F] bg-[#0D0D0D] p-5 transition-colors duration-200 hover:border-[#E50914]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center border border-[#262626] bg-[#050505] text-xs font-bold text-white tabular-mono group-hover:border-[#E50914]">
                      {member.actor.monogram}
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#555555] transition-colors group-hover:text-[#E50914]" />
                  </div>
                  <div className="mt-5">
                    <p className="display-tight text-xl font-bold text-white transition-colors group-hover:text-[#E50914]">
                      {member.actor.name}
                    </p>
                    <p className="mt-1 text-xs text-[#888888]">as {member.roleName}</p>
                    <p className="mt-3 text-[11px] text-[#666666] tabular-mono">
                      {member.actor.title}
                    </p>
                  </div>
                </Link>
              ) : (
                <div
                  key={`${member.actorName}-${member.roleName}`}
                  className="flex flex-col justify-between border border-[#1F1F1F] bg-[#0A0A0A] p-5"
                >
                  <div className="flex h-11 w-11 items-center justify-center border border-[#1F1F1F] bg-[#050505] text-xs font-bold text-[#777777] tabular-mono">
                    {member.actorName
                      .split(' ')
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div className="mt-5">
                    <p className="display-tight text-xl font-bold text-white">{member.actorName}</p>
                    <p className="mt-1 text-xs text-[#888888]">as {member.roleName}</p>
                    <p className="mt-3 text-[11px] text-[#555555] tabular-mono">ARCHIVAL CREDIT</p>
                  </div>
                </div>
              )
            )}
          </div>
        </section>
      </div>

      <TrailerModal
        isOpen={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title={movie.title}
        year={movie.year}
        youtubeId={movie.trailerYoutubeId}
      />
    </PageTransition>
  );
}
