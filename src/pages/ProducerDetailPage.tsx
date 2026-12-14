import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function ProducerDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getDirectorBySlug, getMoviesByProducer, getProducerBySlug } = useArchive();
  const studio = slug ? getProducerBySlug(slug) : undefined;

  const studioJsonLd = useMemo(
    () =>
      studio
        ? {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: studio.name,
            foundingDate: String(studio.foundedYear),
            founder: { '@type': 'Person', name: studio.founder },
            description: studio.bio,
          }
        : undefined,
    [studio]
  );

  useDocumentMetadata({
    title: studio ? `${studio.name} (Est. ${studio.foundedYear}) — TFI ARCHIVE` : 'Studio Not Found — TFI ARCHIVE',
    description: studio
      ? `${studio.name}, founded in ${studio.foundedYear} by ${studio.founder}. ${studio.legacy}`
      : 'Explore legendary Telugu cinema production banners in TFI ARCHIVE.',
    image: studio?.coverUrl,
    jsonLd: studioJsonLd,
  });

  if (!studio) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-[1440px] px-5 py-28 text-center sm:px-8 lg:px-12">
          <p className="text-xs tracking-[0.2em] text-[#E50914] tabular-mono">404 / NOT CATALOGED</p>
          <h1 className="display-tight mt-3 text-4xl font-extrabold text-white">Studio Not Found</h1>
          <Link
            to="/producers"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Producers Directory</span>
          </Link>
        </div>
      </PageTransition>
    );
  }

  const catalog = getMoviesByProducer(studio.slug);

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 lg:px-12">
        <Link
          to="/producers"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#9A9A9A] transition-colors hover:text-white tabular-mono"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>04 / BACK TO PRODUCERS</span>
        </Link>

        {/* Studio Legacy Hero */}
        <section className="mt-8 grid grid-cols-1 items-stretch gap-8 border-b border-[#1F1F1F] pb-14 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#2B2B2B] bg-[#0D0D0D] text-xl font-extrabold text-white tabular-mono">
                  {studio.logoMonogram}
                </div>
                <div className="text-xs tracking-[0.16em] text-[#888888] tabular-mono">
                  <span className="text-[#E50914]">BANNER NO. {studio.index}</span>
                  <span className="mx-2" aria-hidden="true">
                    /
                  </span>
                  <span>ESTABLISHED {studio.foundedYear}</span>
                </div>
              </div>

              <h1 className="display-tight mt-6 text-5xl font-extrabold leading-[0.95] text-white sm:text-6xl lg:text-7xl">
                {studio.name}
              </h1>

              <p className="mt-4 text-lg font-medium text-[#D4D4D4]">{studio.legacy}</p>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#A8A8A8] sm:text-lg">
                {studio.bio}
              </p>
            </div>

            {/* Studio Spec Grid */}
            <dl className="mt-10 grid grid-cols-1 gap-px border border-[#1F1F1F] bg-[#1F1F1F] sm:grid-cols-3">
              <div className="bg-[#0D0D0D] p-5">
                <dt className="text-[11px] tracking-[0.16em] text-[#777777] tabular-mono">
                  FOUNDER
                </dt>
                <dd className="mt-2 text-sm font-semibold text-white">{studio.founder}</dd>
              </div>
              <div className="bg-[#0D0D0D] p-5">
                <dt className="text-[11px] tracking-[0.16em] text-[#777777] tabular-mono">
                  HEADQUARTERS
                </dt>
                <dd className="mt-2 text-sm font-semibold text-white">{studio.headquarters}</dd>
              </div>
              <div className="bg-[#0D0D0D] p-5">
                <dt className="text-[11px] tracking-[0.16em] text-[#777777] tabular-mono">
                  FOUNDED
                </dt>
                <dd className="mt-2 text-sm font-semibold text-white tabular-mono">
                  {studio.foundedYear}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between overflow-hidden border border-[#1F1F1F] bg-[#0D0D0D]">
              <div className="relative min-h-[300px] flex-1">
                <ArchivalArtwork
                  src={studio.coverUrl}
                  alt={`${studio.name} studio archive visual`}
                  motif={studio.motif}
                  title={studio.name}
                  subtitle={`EST. ${studio.foundedYear}`}
                  monogram={studio.logoMonogram}
                  code={`STD-${studio.index}`}
                  cropMargin={studio.cropCoverMargin}
                  variant="studio"
                  className="h-full w-full"
                />
              </div>
              <div className="border-t border-[#1F1F1F] bg-[#0A0A0A] p-6">
                <p className="text-[11px] tracking-[0.18em] text-[#E50914] tabular-mono">
                  DEFINING TFI MILESTONE
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white">
                  {studio.milestoneAchievement}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Complete Produced Films Catalog */}
        <section className="pt-14">
          <div className="flex flex-col justify-between gap-2 pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#E50914] tabular-mono">
                PRODUCED FILMS CATALOG
              </p>
              <h2 className="display-tight mt-2 text-3xl font-bold text-white sm:text-4xl">
                Archived Releases
              </h2>
            </div>
            <span className="text-xs text-[#777777] tabular-mono">
              {catalog.length} CATALOGED {catalog.length === 1 ? 'RELEASE' : 'RELEASES'}
            </span>
          </div>

          <div className="divide-y divide-[#1F1F1F] border-y border-[#1F1F1F]">
            {catalog.map((movie, idx) => {
              const director = getDirectorBySlug(movie.directorSlug);
              return (
                <Link
                  key={movie.slug}
                  to={`/movies/${movie.slug}`}
                  className="group grid grid-cols-1 items-center gap-4 py-6 transition-colors duration-200 hover:bg-[#0D0D0D] sm:grid-cols-12 sm:px-4"
                >
                  <div className="flex items-center gap-4 sm:col-span-2">
                    <span className="text-xs text-[#555555] tabular-mono">0{idx + 1}</span>
                    <span className="display-tight text-2xl font-bold text-white tabular-mono transition-colors group-hover:text-[#E50914]">
                      {movie.year}
                    </span>
                  </div>

                  <div className="sm:col-span-4">
                    <h3 className="display-tight text-2xl font-bold text-white transition-colors group-hover:text-[#E50914]">
                      {movie.title}
                    </h3>
                    <p className="font-telugu mt-0.5 text-sm text-[#777777]">{movie.teluguTitle}</p>
                  </div>

                  <div className="sm:col-span-3">
                    <p className="text-[11px] tracking-[0.14em] text-[#666666] tabular-mono">
                      DIRECTOR
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      {director?.name ?? 'Unknown'}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-[11px] tracking-[0.14em] text-[#666666] tabular-mono">
                      THEATRICAL MILESTONE
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#D4D4D4] tabular-mono">
                      {movie.boxOffice}
                    </p>
                  </div>

                  <div className="flex items-center justify-end sm:col-span-1">
                    <ArrowUpRight className="h-5 w-5 text-[#555555] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </PageTransition>
  );
}
