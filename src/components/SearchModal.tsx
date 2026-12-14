import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Globe, Search, X } from 'lucide-react';
import { useArchive } from '../context/ArchiveContext';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LiveWikiResult {
  pageid: number;
  title: string;
  extract: string;
  thumbnail?: string;
}

interface MediaWikiLiveSearchResponse {
  query?: {
    pages?: Record<
      string,
      {
        pageid?: number;
        index?: number;
        title?: string;
        extract?: string;
        thumbnail?: { source?: string };
      }
    >;
  };
}

function isSafeWikimediaThumb(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'upload.wikimedia.org' || parsed.hostname.endsWith('.wikimedia.org'))
    );
  } catch {
    return false;
  }
}

function SearchThumb({
  src,
  alt,
  fallbackText,
  cropMargin = false,
}: {
  src?: string;
  alt: string;
  fallbackText: string;
  cropMargin?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <div className="h-12 w-9 shrink-0 overflow-hidden border border-[#262626] bg-[#111111]">
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${cropMargin ? 'scale-[1.16]' : ''}`}
        />
      </div>
    );
  }

  return (
    <div className="flex h-12 w-9 shrink-0 items-center justify-center border border-[#262626] bg-[#121212] text-[10px] font-bold tracking-wider text-[#9A9A9A] tabular-mono">
      {fallbackText}
    </div>
  );
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [wikiResults, setWikiResults] = useState<LiveWikiResult[]>([]);
  const [wikiLoading, setWikiLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { searchArchive, getDirectorBySlug } = useArchive();

  const results = useMemo(() => searchArchive(query), [query, searchArchive]);

  const totalCount =
    results.movies.length +
    results.actors.length +
    results.directors.length +
    results.producers.length;

  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.clearTimeout(timer);
      };
    } else {
      setQuery('');
      setWikiResults([]);
      setWikiLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Bonus Live Browser Search via Wikipedia's open CORS-enabled API (origin=*, zero API key)
  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || trimmed.length < 3) {
      setWikiResults([]);
      setWikiLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setWikiLoading(true);
      try {
        const searchTerm = `${trimmed} Telugu cinema`;
        const endpoint = new URL('https://en.wikipedia.org/w/api.php');
        endpoint.searchParams.set('action', 'query');
        endpoint.searchParams.set('generator', 'search');
        endpoint.searchParams.set('gsrsearch', searchTerm);
        endpoint.searchParams.set('gsrlimit', '4');
        endpoint.searchParams.set('prop', 'pageimages|extracts');
        endpoint.searchParams.set('exintro', '1');
        endpoint.searchParams.set('explaintext', '1');
        endpoint.searchParams.set('exchars', '180');
        endpoint.searchParams.set('piprop', 'thumbnail');
        endpoint.searchParams.set('pithumbsize', '300');
        endpoint.searchParams.set('format', 'json');
        endpoint.searchParams.set('origin', '*');

        const res = await fetch(endpoint.toString(), {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          setWikiResults([]);
          return;
        }

        const data = (await res.json()) as MediaWikiLiveSearchResponse;
        const pages = data.query?.pages ? Object.values(data.query.pages) : [];
        const parsed: LiveWikiResult[] = pages
          .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
          .filter(
            (p): p is { pageid: number; title: string; extract?: string; thumbnail?: { source?: string } } =>
              typeof p.pageid === 'number' && typeof p.title === 'string'
          )
          .map((p) => ({
            pageid: p.pageid,
            title: p.title,
            extract: (p.extract ?? '').trim(),
            thumbnail: isSafeWikimediaThumb(p.thumbnail?.source) ? p.thumbnail?.source : undefined,
          }));

        setWikiResults(parsed);
      } catch {
        if (!controller.signal.aborted) {
          setWikiResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setWikiLoading(false);
        }
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  const handleSelect = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/85 px-4 pt-14 pb-10 backdrop-blur-xl sm:pt-20"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Search TFI Archive"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden border border-[#1F1F1F] bg-black/85 shadow-2xl backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 border-b border-[#1F1F1F] px-5 py-4">
              <Search className="h-4 w-4 shrink-0 text-[#E50914]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search movies, actors, directors, studios, or any Telugu film..."
                className="w-full bg-transparent text-base text-white placeholder-[#666666] focus:outline-none"
              />
              <kbd className="hidden border border-[#262626] bg-[#0D0D0D] px-2 py-0.5 text-[10px] tracking-[0.12em] text-[#777777] tabular-mono sm:inline-block">
                ⌘K
              </kbd>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#1F1F1F] text-[#888888] transition-colors hover:border-[#E50914] hover:text-white cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Results Scroll Region */}
            <div className="overflow-y-auto px-5 py-5">
              <div className="mb-4 flex items-center justify-between text-[11px] tracking-[0.14em] text-[#777777] tabular-mono">
                <span>
                  {query.trim()
                    ? `${totalCount} ARCHIVE ${totalCount === 1 ? 'MATCH' : 'MATCHES'}`
                    : 'UNIVERSAL ARCHIVE INDEX'}
                </span>
                <span>ESC TO CLOSE</span>
              </div>

              {totalCount === 0 && !wikiLoading && wikiResults.length === 0 ? (
                <div className="border border-[#1F1F1F] bg-[#0D0D0D] px-6 py-10 text-center">
                  <p className="text-base font-medium text-white">
                    No local archive records match "{query}".
                  </p>
                  <p className="mt-1.5 text-sm text-[#888888]">
                    Try Mayabazar, Rajamouli, Prabhas, Savitri, or keep typing to search the Live TFI Web Archive.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 01 / MOVIES */}
                  {results.movies.length > 0 && (
                    <section>
                      <h3 className="mb-2.5 text-[11px] tracking-[0.18em] text-[#888888] tabular-mono">
                        01 / MOVIES ({results.movies.length})
                      </h3>
                      <div className="divide-y divide-[#1F1F1F] border border-[#1F1F1F] bg-[#0D0D0D]/90">
                        {results.movies.map((movie) => {
                          const director = getDirectorBySlug(movie.directorSlug);
                          return (
                            <button
                              key={movie.slug}
                              type="button"
                              onClick={() => handleSelect(`/movies/${movie.slug}`)}
                              className="group flex w-full items-center justify-between gap-4 px-3.5 py-2.5 text-left transition-colors hover:bg-[#151515] cursor-pointer"
                            >
                              <div className="flex min-w-0 items-center gap-3.5">
                                <SearchThumb
                                  src={movie.posterUrl}
                                  alt={`${movie.title} poster`}
                                  fallbackText={movie.index}
                                  cropMargin={movie.cropPosterMargin}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2.5">
                                    <span className="truncate font-semibold text-white transition-colors group-hover:text-[#E50914]">
                                      {movie.title}
                                    </span>
                                    <span className="font-telugu hidden text-xs text-[#777777] sm:inline">
                                      {movie.teluguTitle}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 truncate text-xs text-[#888888] tabular-mono">
                                    {movie.year} · DIR. {director?.name ?? 'TFI Archive'}
                                  </p>
                                </div>
                              </div>
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* 02 / ACTORS */}
                  {results.actors.length > 0 && (
                    <section>
                      <h3 className="mb-2.5 text-[11px] tracking-[0.18em] text-[#888888] tabular-mono">
                        02 / ACTORS ({results.actors.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {results.actors.map((actor) => (
                          <button
                            key={actor.slug}
                            type="button"
                            onClick={() => handleSelect(`/actors/${actor.slug}`)}
                            className="group flex items-center justify-between gap-3 border border-[#1F1F1F] bg-[#0D0D0D]/90 px-3 py-2.5 text-left transition-colors hover:border-[#383838] hover:bg-[#151515] cursor-pointer"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <SearchThumb
                                src={actor.portraitUrl}
                                alt={`${actor.name} portrait`}
                                fallbackText={actor.monogram}
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white transition-colors group-hover:text-[#E50914]">
                                  {actor.name}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[#888888] tabular-mono">
                                  {actor.era} · {actor.title}
                                </p>
                              </div>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 03 / DIRECTORS */}
                  {results.directors.length > 0 && (
                    <section>
                      <h3 className="mb-2.5 text-[11px] tracking-[0.18em] text-[#888888] tabular-mono">
                        03 / DIRECTORS ({results.directors.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {results.directors.map((director) => (
                          <button
                            key={director.slug}
                            type="button"
                            onClick={() => handleSelect(`/directors/${director.slug}`)}
                            className="group flex items-center justify-between gap-3 border border-[#1F1F1F] bg-[#0D0D0D]/90 px-3 py-2.5 text-left transition-colors hover:border-[#383838] hover:bg-[#151515] cursor-pointer"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <SearchThumb
                                src={director.portraitUrl}
                                alt={`${director.name} portrait`}
                                fallbackText={director.monogram}
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white transition-colors group-hover:text-[#E50914]">
                                  {director.name}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[#888888]">
                                  {director.signatureStyle.slice(0, 2).join(' · ')}
                                </p>
                              </div>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 04 / PRODUCERS */}
                  {results.producers.length > 0 && (
                    <section>
                      <h3 className="mb-2.5 text-[11px] tracking-[0.18em] text-[#888888] tabular-mono">
                        04 / PRODUCERS ({results.producers.length})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {results.producers.map((producer) => (
                          <button
                            key={producer.slug}
                            type="button"
                            onClick={() => handleSelect(`/producers/${producer.slug}`)}
                            className="group flex items-center justify-between gap-3 border border-[#1F1F1F] bg-[#0D0D0D]/90 px-3 py-2.5 text-left transition-colors hover:border-[#383838] hover:bg-[#151515] cursor-pointer"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#262626] bg-[#121212] text-xs font-extrabold tracking-wider text-white tabular-mono transition-colors group-hover:border-[#E50914]">
                                {producer.logoMonogram}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white transition-colors group-hover:text-[#E50914]">
                                  {producer.name}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[#888888] tabular-mono">
                                  EST. {producer.foundedYear} · {producer.founder}
                                </p>
                              </div>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* LIVE OPEN-WEB WIKIPEDIA LOOKUP (ZERO API KEY) */}
                  {query.trim().length >= 3 && (wikiLoading || wikiResults.length > 0) && (
                    <section className="border-t border-[#1F1F1F] pt-5">
                      <div className="mb-2.5 flex items-center justify-between text-[11px] tracking-[0.18em] text-[#888888] tabular-mono">
                        <span className="flex items-center gap-2">
                          <Globe className="h-3.5 w-3.5 text-[#E50914]" aria-hidden="true" />
                          <span>SEARCH LIVE TFI WEB ARCHIVE</span>
                        </span>
                        <span>{wikiLoading ? 'QUERYING WIKIPEDIA...' : 'OPEN-WEB PREVIEW'}</span>
                      </div>

                      {wikiLoading && wikiResults.length === 0 ? (
                        <div className="border border-[#1F1F1F] bg-[#0D0D0D]/70 px-4 py-5 text-xs text-[#777777] tabular-mono">
                          Fetching open-web Telugu cinema entries for "{query.trim()}"...
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {wikiResults.map((item) => (
                            <a
                              key={item.pageid}
                              href={`https://en.wikipedia.org/?curid=${item.pageid}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-start justify-between gap-3.5 border border-[#1F1F1F] bg-[#0D0D0D]/80 p-3 text-left transition-colors hover:border-[#383838] hover:bg-[#141414]"
                            >
                              <div className="flex min-w-0 items-start gap-3.5">
                                <SearchThumb
                                  src={item.thumbnail}
                                  alt={`${item.title} preview`}
                                  fallbackText="WIKI"
                                />
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-white transition-colors group-hover:text-[#E50914]">
                                    {item.title}
                                  </p>
                                  {item.extract && (
                                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9A9A9A]">
                                      {item.extract}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#555555] transition-colors group-hover:text-[#E50914]" />
                            </a>
                          ))}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
