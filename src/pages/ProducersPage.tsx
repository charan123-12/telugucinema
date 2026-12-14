import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { PageTransition } from '../components/PageTransition';
import { DirectoryHeader } from '../components/DirectoryHeader';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

type StudioEraFilter = 'All' | 'Heritage' | 'TurnOfCentury' | 'Contemporary';

export function ProducersPage() {
  const { producers, getMoviesByProducer } = useArchive();
  const [searchQuery, setSearchQuery] = useState('');
  const [eraFilter, setEraFilter] = useState<StudioEraFilter>('All');

  useDocumentMetadata({
    title: 'Producers & Studios — TFI ARCHIVE | Legacy Banners',
    description:
      'Discover the historic production banners and studios behind Telugu cinema from Vijaya Productions and Vyjayanthi Movies to Arka Mediaworks and Mythri.',
  });

  const filteredProducers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return producers.filter((studio) => {
      const matchesEra =
        eraFilter === 'All' ||
        (eraFilter === 'Heritage' && studio.foundedYear < 1980) ||
        (eraFilter === 'TurnOfCentury' && studio.foundedYear >= 1980 && studio.foundedYear <= 2010) ||
        (eraFilter === 'Contemporary' && studio.foundedYear > 2010);

      const matchesQuery =
        !q ||
        studio.name.toLowerCase().includes(q) ||
        studio.founder.toLowerCase().includes(q) ||
        studio.headquarters.toLowerCase().includes(q) ||
        studio.milestoneAchievement.toLowerCase().includes(q);

      return matchesEra && matchesQuery;
    });
  }, [producers, searchQuery, eraFilter]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <DirectoryHeader
          indexLabel="04 / THE PRODUCERS"
          title="Studios & Legacy Banners"
          description="The visionary production houses and studio empires that built soundstages, financed audacious experiments, and scaled Telugu cinema worldwide."
          countLabel={`SHOWING ${String(filteredProducers.length).padStart(2, '0')} OF ${String(producers.length).padStart(2, '0')} BANNERS`}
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
              placeholder="Search studio, founder, city, or milestone..."
              aria-label="Search producers and studios"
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
            {(
              [
                { id: 'All', label: 'All Banners' },
                { id: 'Heritage', label: 'Heritage (Pre-1980)' },
                { id: 'TurnOfCentury', label: '1980 — 2010' },
                { id: 'Contemporary', label: 'New Powerhouses (2011+)' },
              ] as const
            ).map((opt) => {
              const active = eraFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEraFilter(opt.id)}
                  className={[
                    'h-9 px-3.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer',
                    active
                      ? 'border-[#E50914] bg-[#E50914] text-white'
                      : 'border-[#1F1F1F] bg-[#0D0D0D] text-[#9A9A9A] hover:border-[#3A3A3A] hover:text-white',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Studios & Producers Archive Grid */}
        <section className="py-10">
          {filteredProducers.length === 0 ? (
            <div className="border border-[#1F1F1F] bg-[#0D0D0D] px-6 py-20 text-center">
              <p className="display-tight text-2xl font-bold text-white">No studios match your filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setEraFilter('All');
                }}
                className="mt-6 inline-flex h-10 items-center rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white hover:bg-[#ff1924] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducers.map((studio) => {
                const catalog = getMoviesByProducer(studio.slug);
                return (
                  <Link
                    key={studio.slug}
                    to={`/producers/${studio.slug}`}
                    className="group flex flex-col justify-between border border-[#1F1F1F] bg-[#0D0D0D] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E50914]/70"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-[#2A2A2A] bg-[#050505] text-lg font-extrabold tracking-tight text-white tabular-mono transition-colors group-hover:border-[#E50914] group-hover:text-[#E50914]">
                          {studio.logoMonogram}
                        </div>
                        <div className="text-right">
                          <span className="block text-[11px] tracking-[0.16em] text-[#666666] tabular-mono">
                            EST. {studio.foundedYear}
                          </span>
                          <span className="mt-1 block text-[11px] text-[#888888] tabular-mono">
                            {catalog.length} {catalog.length === 1 ? 'CATALOG FILM' : 'CATALOG FILMS'}
                          </span>
                        </div>
                      </div>

                      <h2 className="display-tight mt-6 text-2xl font-bold text-white transition-colors group-hover:text-[#E50914]">
                        {studio.name}
                      </h2>
                      <p className="mt-1 text-xs text-[#888888]">
                        Founded by {studio.founder} · {studio.headquarters}
                      </p>

                      <p className="mt-5 text-sm leading-relaxed text-[#B5B5B5]">
                        {studio.milestoneAchievement}
                      </p>
                    </div>

                    <div className="mt-8 flex items-center justify-between border-t border-[#1F1F1F] pt-4 text-xs">
                      <span className="truncate pr-3 text-[#777777]">{studio.legacy}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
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
