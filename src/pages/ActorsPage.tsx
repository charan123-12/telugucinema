import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { DirectoryHeader } from '../components/DirectoryHeader';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { ERAS, type EraCategory } from '../data/tfiData';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function ActorsPage() {
  const { actors, getMoviesByActor } = useArchive();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEra, setSelectedEra] = useState<'All' | EraCategory>('All');

  useDocumentMetadata({
    title: 'Actors Directory — TFI ARCHIVE | Telugu Cinema Icons',
    description:
      'Discover legendary Telugu cinema performers from N.T. Rama Rao and Savitri to Chiranjeevi, Mahesh Babu, Prabhas, Allu Arjun, Jr NTR, and Ram Charan.',
  });

  const filteredActors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return actors.filter((actor) => {
      const matchesEra = selectedEra === 'All' || actor.era === selectedEra;
      const matchesQuery =
        !q ||
        actor.name.toLowerCase().includes(q) ||
        actor.title.toLowerCase().includes(q) ||
        actor.era.toLowerCase().includes(q) ||
        actor.signatureTraits.some((t) => t.toLowerCase().includes(q));
      return matchesEra && matchesQuery;
    });
  }, [actors, searchQuery, selectedEra]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedEra('All');
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <DirectoryHeader
          indexLabel="02 / THE ACTORS"
          title="Icons of the Silver Screen"
          description="From mythic sovereigns of the 1950s to pan-Indian stars redefining physical performance across global theatres."
          countLabel={`SHOWING ${String(filteredActors.length).padStart(2, '0')} OF ${String(actors.length).padStart(2, '0')} ACTORS`}
        />

        {/* Filter & Search Bar */}
        <section className="flex flex-col gap-4 border-b border-[#1F1F1F] py-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#666666]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actor name, sobriquet, trait..."
              aria-label="Search actors"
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
            {(['All', ...ERAS] as const).map((era) => {
              const active = selectedEra === era;
              return (
                <button
                  key={era}
                  type="button"
                  onClick={() => setSelectedEra(era)}
                  className={[
                    'h-9 px-3.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer',
                    active
                      ? 'border-[#E50914] bg-[#E50914] text-white'
                      : 'border-[#1F1F1F] bg-[#0D0D0D] text-[#9A9A9A] hover:border-[#3A3A3A] hover:text-white',
                  ].join(' ')}
                >
                  {era}
                </button>
              );
            })}
          </div>
        </section>

        {/* Actors Portrait Grid */}
        <section className="py-10">
          {filteredActors.length === 0 ? (
            <div className="border border-[#1F1F1F] bg-[#0D0D0D] px-6 py-20 text-center">
              <p className="display-tight text-2xl font-bold text-white">No actors match your search.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex h-10 items-center rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white hover:bg-[#ff1924] cursor-pointer"
              >
                Reset Directory Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredActors.map((actor) => {
                const filmography = getMoviesByActor(actor.slug);
                const leadFilmPoster = filmography.find((entry) => entry.movie.posterUrl)?.movie;

                return (
                  <Link
                    key={actor.slug}
                    to={`/actors/${actor.slug}`}
                    className="group flex flex-col border border-[#1F1F1F] bg-[#0D0D0D] transition-all duration-200 hover:-translate-y-1 hover:border-[#E50914]/65"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-[#1F1F1F]">
                      <ArchivalArtwork
                        src={actor.portraitUrl ?? leadFilmPoster?.posterUrl}
                        alt={`${actor.name} archival portrait plate`}
                        motif={actor.motif}
                        title={actor.name}
                        subtitle={actor.title}
                        teluguLabel={actor.teluguName}
                        monogram={actor.monogram}
                        code={`ACT-${actor.index}`}
                        cropMargin={leadFilmPoster?.cropPosterMargin}
                        grayscaleHover
                        variant="portrait"
                        className="h-full w-full"
                      />
                      <div className="pointer-events-none absolute top-3.5 left-3.5 bg-[#050505]/90 px-2.5 py-1 text-xs text-white tabular-mono">
                        {actor.index}
                      </div>
                      <div className="pointer-events-none absolute right-3.5 bottom-3.5 bg-[#050505]/90 px-2.5 py-1 text-[11px] text-[#CCCCCC] tabular-mono">
                        {filmography.length} {filmography.length === 1 ? 'FILM' : 'FILMS'}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#888888] tabular-mono">
                          <span className="truncate">{actor.era}</span>
                          <span className="shrink-0">{actor.activeYears}</span>
                        </div>
                        <h2 className="display-tight mt-2 text-2xl font-bold text-white transition-colors group-hover:text-[#E50914]">
                          {actor.name}
                        </h2>
                        <p className="mt-1 text-xs font-medium text-[#A3A3A3]">{actor.title}</p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#1F1F1F] pt-3.5 text-xs text-[#777777]">
                        <span className="truncate pr-2">{actor.signatureTraits[0]}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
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
