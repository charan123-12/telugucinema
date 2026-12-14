import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { DirectoryHeader } from '../components/DirectoryHeader';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function DirectorsPage() {
  const { directors, getMoviesByDirector } = useArchive();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEraFilter, setSelectedEraFilter] = useState<'All' | 'Classic' | 'Modern'>('All');

  useDocumentMetadata({
    title: 'Directors Directory — TFI ARCHIVE | Visionaries & Auteurs',
    description:
      'Explore Telugu cinema auteurs from K.V. Reddy and K. Viswanath to S.S. Rajamouli, Sukumar, Trivikram Srinivas, Prashanth Neel, Koratala Siva, and Sekhar Kammula.',
  });

  const filteredDirectors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directors.filter((director) => {
      const startYear = Number.parseInt(director.activeYears.slice(0, 4), 10);
      const matchesBucket =
        selectedEraFilter === 'All' ||
        (selectedEraFilter === 'Classic' && startYear < 1995) ||
        (selectedEraFilter === 'Modern' && startYear >= 1995);

      const matchesQuery =
        !q ||
        director.name.toLowerCase().includes(q) ||
        director.quote.toLowerCase().includes(q) ||
        director.signatureStyle.some((s) => s.toLowerCase().includes(q));

      return matchesBucket && matchesQuery;
    });
  }, [directors, searchQuery, selectedEraFilter]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <DirectoryHeader
          indexLabel="03 / THE DIRECTORS"
          title="Visionaries & Auteurs"
          description="Filmmakers whose distinct visual signatures, mythic ambition, and narrative discipline reshaped the grammar of Telugu and Indian cinema."
          countLabel={`SHOWING ${String(filteredDirectors.length).padStart(2, '0')} OF ${String(directors.length).padStart(2, '0')} DIRECTORS`}
        />

        {/* Search & Era Filter Bar */}
        <section className="flex flex-col gap-4 border-b border-[#1F1F1F] py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#666666]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filmmaker or signature style..."
              aria-label="Search directors"
              className="h-11 w-full border border-[#1F1F1F] bg-[#0D0D0D] pr-10 pl-10 text-sm text-white placeholder-[#666666] transition-colors focus:border-[#E50914] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#777777] hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Classic', 'Modern'] as const).map((bucket) => {
              const active = selectedEraFilter === bucket;
              return (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => setSelectedEraFilter(bucket)}
                  className={[
                    'h-9 px-4 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer',
                    active
                      ? 'border-[#E50914] bg-[#E50914] text-white'
                      : 'border-[#1F1F1F] bg-[#0D0D0D] text-[#9A9A9A] hover:border-[#3A3A3A] hover:text-white',
                  ].join(' ')}
                >
                  {bucket === 'All'
                    ? 'All Generations'
                    : bucket === 'Classic'
                      ? 'Pioneers (Pre-1995)'
                      : 'Contemporary (1995+)'}
                </button>
              );
            })}
          </div>
        </section>

        {/* Filmmakers Editorial Portrait Grid */}
        <section className="py-10">
          {filteredDirectors.length === 0 ? (
            <div className="border border-[#1F1F1F] bg-[#0D0D0D] px-6 py-20 text-center">
              <p className="display-tight text-2xl font-bold text-white">No directors found.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedEraFilter('All');
                }}
                className="mt-6 inline-flex h-10 items-center rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white hover:bg-[#ff1924] cursor-pointer"
              >
                Show All Directors
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {filteredDirectors.map((director) => {
                const directedFilms = getMoviesByDirector(director.slug);
                const fallbackFilm = directedFilms.find((f) => Boolean(f.posterUrl));

                return (
                  <Link
                    key={director.slug}
                    to={`/directors/${director.slug}`}
                    className="group grid grid-cols-1 overflow-hidden border border-[#1F1F1F] bg-[#0D0D0D] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E50914]/70 sm:grid-cols-12"
                  >
                    {/* Editorial Director Portrait Plate */}
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-[#1F1F1F] bg-[#050505] sm:col-span-4 sm:aspect-auto sm:min-h-[250px] sm:border-r sm:border-b-0">
                      <ArchivalArtwork
                        src={director.portraitUrl ?? fallbackFilm?.posterUrl}
                        alt={`${director.name} portrait`}
                        motif={director.motif}
                        title={director.name}
                        subtitle={director.activeYears}
                        teluguLabel={director.teluguName}
                        monogram={director.monogram}
                        code={`DIR-${director.index}`}
                        cropMargin={!director.portraitUrl ? fallbackFilm?.cropPosterMargin : false}
                        grayscaleHover
                        variant="portrait"
                        className="h-full w-full"
                      />
                      <div className="pointer-events-none absolute top-3 left-3 bg-[#050505]/90 px-2.5 py-1 text-[11px] text-white tabular-mono">
                        {director.index}
                      </div>
                    </div>

                    {/* Editorial Bio, Quote & Filmography Count */}
                    <div className="flex flex-col justify-between p-6 sm:col-span-8">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[11px] tracking-[0.18em] text-[#888888] tabular-mono">
                              ACTIVE {director.activeYears}
                            </p>
                            <h2 className="display-tight mt-1 text-2xl font-bold text-white transition-colors group-hover:text-[#E50914] sm:text-3xl">
                              {director.name}
                            </h2>
                            <p className="font-telugu text-sm text-[#777777]">
                              {director.teluguName}
                            </p>
                          </div>
                          <ArrowUpRight className="h-5 w-5 shrink-0 text-[#555555] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
                        </div>

                        <p className="mt-4 line-clamp-3 text-sm leading-relaxed italic text-[#B5B5B5]">
                          "{director.quote}"
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1F1F1F] pt-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#888888]">
                          {director.signatureStyle.slice(0, 2).map((style, idx) => (
                            <span key={style} className="flex items-center gap-2">
                              {idx > 0 && (
                                <span className="text-[#444444]" aria-hidden="true">
                                  ·
                                </span>
                              )}
                              <span>{style}</span>
                            </span>
                          ))}
                        </div>
                        <span className="shrink-0 text-xs font-medium text-white tabular-mono">
                          {directedFilms.length} ARCHIVED {directedFilms.length === 1 ? 'FILM' : 'FILMS'}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </PageTransition>
  );
}
