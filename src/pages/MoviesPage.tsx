import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { DirectoryHeader } from '../components/DirectoryHeader';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { TiltCard } from '../components/TiltCard';
import { ERAS, type EraCategory } from '../data/tfiData';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

export function MoviesPage() {
  const { movies, getAllGenres, getDirectorBySlug } = useArchive();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEra, setSelectedEra] = useState<'All' | EraCategory>('All');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');

  useDocumentMetadata({
    title: 'Movies Archive — TFI ARCHIVE | Telugu Cinema Collection',
    description:
      'Explore landmark Telugu feature films spanning Golden Classics, Mass Cinema, New Wave indies, and Pan-India epics inside TFI ARCHIVE.',
  });

  const genres = useMemo(() => getAllGenres(), [getAllGenres]);

  const filteredMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return movies.filter((movie) => {
      const matchesEra = selectedEra === 'All' || movie.era === selectedEra;
      const matchesGenre = selectedGenre === 'All' || movie.genres.includes(selectedGenre);
      const director = getDirectorBySlug(movie.directorSlug);
      const matchesQuery =
        !q ||
        movie.title.toLowerCase().includes(q) ||
        movie.teluguTitle.toLowerCase().includes(q) ||
        String(movie.year).includes(q) ||
        movie.era.toLowerCase().includes(q) ||
        (director?.name.toLowerCase().includes(q) ?? false);
      return matchesEra && matchesGenre && matchesQuery;
    });
  }, [movies, getDirectorBySlug, searchQuery, selectedEra, selectedGenre]);

  const hasFilters = searchQuery.trim() !== '' || selectedEra !== 'All' || selectedGenre !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedEra('All');
    setSelectedGenre('All');
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <DirectoryHeader
          indexLabel="01 / THE MOVIES"
          title="Motion Picture Archive"
          description="Landmark Telugu feature films spanning silver-gelatin myth, classical art cinema, kinetic urban thrillers, New Wave indie realism, and pan-Indian theatrical epics."
          countLabel={`SHOWING ${String(filteredMovies.length).padStart(2, '0')} OF ${String(movies.length).padStart(2, '0')} FILMS`}
        />

        {/* Filter & Search Toolbar */}
        <section className="space-y-4 border-b border-[#1F1F1F] py-6" aria-label="Filter movies">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Search input */}
            <div className="relative w-full lg:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#666666]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, director, year..."
                aria-label="Search movies"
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

            {/* Era filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              {(['All', ...ERAS] as const).map((era) => {
                const active = selectedEra === era;
                return (
                  <button
                    key={era}
                    type="button"
                    onClick={() => setSelectedEra(era)}
                    className={[
                      'h-9 px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer border',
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
          </div>

          {/* Genre selector row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-2 text-[11px] tracking-[0.14em] text-[#666666] tabular-mono">
                GENRE
              </span>
              <button
                type="button"
                onClick={() => setSelectedGenre('All')}
                className={[
                  'px-2.5 py-1 text-xs whitespace-nowrap transition-colors cursor-pointer',
                  selectedGenre === 'All'
                    ? 'bg-white font-semibold text-black'
                    : 'text-[#888888] hover:text-white',
                ].join(' ')}
              >
                All Genres
              </button>
              {genres.map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    className={[
                      'px-2.5 py-1 text-xs whitespace-nowrap transition-colors cursor-pointer',
                      active
                        ? 'bg-white font-semibold text-black'
                        : 'text-[#888888] hover:text-white',
                    ].join(' ')}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#E50914] hover:underline whitespace-nowrap cursor-pointer tabular-mono"
              >
                Reset Filters
              </button>
            )}
          </div>
        </section>

        {/* Movies Poster Grid */}
        <section className="py-10">
          {filteredMovies.length === 0 ? (
            <div className="border border-[#1F1F1F] bg-[#0D0D0D] px-6 py-20 text-center">
              <p className="display-tight text-2xl font-bold text-white">No films match these filters.</p>
              <p className="mt-2 text-sm text-[#888888]">
                Clear your search or select another era to explore the permanent collection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex h-10 items-center rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white hover:bg-[#ff1924] cursor-pointer"
              >
                Show All Films
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredMovies.map((movie) => {
                const director = getDirectorBySlug(movie.directorSlug);
                return (
                  <TiltCard key={movie.slug}>
                    <Link
                      to={`/movies/${movie.slug}`}
                      className="group block h-full border border-[#1F1F1F] bg-[#0D0D0D] transition-colors duration-200 hover:border-[#E50914]/60"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden border-b border-[#1F1F1F]">
                        <ArchivalArtwork
                          src={movie.posterUrl}
                          alt={`${movie.title} (${movie.year}) poster`}
                          motif={movie.motif}
                          title={movie.title}
                          subtitle={movie.era}
                          teluguLabel={movie.teluguTitle}
                          code={`TFI-${movie.index}`}
                          cropMargin={movie.cropPosterMargin}
                          className="h-full w-full"
                        />
                        <div className="pointer-events-none absolute top-3.5 left-3.5 bg-[#050505]/90 px-2.5 py-1 text-xs font-medium text-white tabular-mono">
                          {movie.index}
                        </div>
                        <div className="pointer-events-none absolute right-3.5 bottom-3.5 bg-[#050505]/90 px-2.5 py-1 text-[11px] text-[#B5B5B5] tabular-mono">
                          {movie.year}
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center gap-2 text-xs text-[#888888] tabular-mono">
                          <span>{movie.era}</span>
                          <span aria-hidden="true">·</span>
                          <span>{movie.runtime}</span>
                        </div>
                        <h2 className="display-tight mt-2 text-2xl font-bold text-white transition-colors duration-200 group-hover:text-[#E50914]">
                          {movie.title}
                        </h2>
                        <p className="font-telugu mt-1 text-sm text-[#7A7A7A]">
                          {movie.teluguTitle}
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-[#1F1F1F] pt-3.5 text-xs">
                          <span className="truncate text-[#9A9A9A]">
                            Dir. {director?.name ?? 'Unknown'}
                          </span>
                          <span className="shrink-0 text-[#666666] tabular-mono group-hover:text-white transition-colors">
                            {movie.rating}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </TiltCard>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </PageTransition>
  );
}
