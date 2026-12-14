import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Lenis from 'lenis';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import { ARCHIVE_IMAGES, type Movie } from '../data/tfiData';
import { useArchive } from '../context/ArchiveContext';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';
import type { HoverAnchor, ScrollChoreographyState } from '../components/Home3DCanvas';
import { ArchivalArtwork } from '../components/ArchivalArtwork';
import { TrailerModal } from '../components/TrailerModal';
import { AudioWidget } from '../components/AudioWidget';

// Client-only dynamic import for React Three Fiber WebGL scene (zero SSR/hydration issues)
const Home3DCanvas = lazy(() => import('../components/Home3DCanvas'));

const SIX_ERAS = [
  { label: 'Classics', progressTarget: 0.455 },
  { label: 'Mass Era', progressTarget: 0.545 },
  { label: '2000s Wave', progressTarget: 0.635 },
  { label: 'New Indie', progressTarget: 0.725 },
  { label: 'Pan-India', progressTarget: 0.815 },
  { label: 'Global Epics', progressTarget: 0.905 },
] as const;

const RULER_TICKS = Array.from({ length: 28 }, (_, i) => i);

const CINEMA_CHAPTERS = [
  {
    index: '01',
    shortLabel: 'Baahubali',
    slug: 'baahubali-the-beginning',
    backdrop: ARCHIVE_IMAGES.baahubali,
    cropMargin: true,
  },
  {
    index: '02',
    shortLabel: 'RRR',
    slug: 'rrr',
    backdrop: ARCHIVE_IMAGES.rrr,
    cropMargin: false,
  },
  {
    index: '03',
    shortLabel: 'Kalki 2898 AD',
    slug: 'kalki-2898-ad',
    backdrop: ARCHIVE_IMAGES.kalki,
    cropMargin: false,
  },
] as const;

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function smoothRange(val: number, min: number, max: number): number {
  const x = clamp01((val - min) / (max - min));
  return x * x * (3 - 2 * x);
}

export function HomePage() {
  const navigate = useNavigate();
  const { movies, actors, directors, producers, getActorBySlug, getDirectorBySlug } = useArchive();

  const homeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'TFI ARCHIVE',
      description:
        'A luxury dark-cinema digital museum archive celebrating the Telugu Film Industry from 1957 classics to global Pan-India epics.',
    }),
    []
  );

  useDocumentMetadata({
    title: 'TFI ARCHIVE — Telugu Cinema Digital Museum (1957–2026)',
    description:
      'Explore landmark Telugu films, legendary actors, visionary directors, and historic production studios inside an interactive 3D dark-cinema museum archive.',
    image: ARCHIVE_IMAGES.rrr,
    jsonLd: homeJsonLd,
  });

  const filmstripMovies = useMemo(() => {
    const featuredSlugs = [
      'mayabazar',
      'pokiri',
      'baahubali-2-the-conclusion',
      'rrr',
      'salaar-part-1-ceasefire',
      'kalki-2898-ad',
      'devara-part-1',
      'pushpa-2-the-rule',
      'sankranthiki-vasthunam',
      'they-call-him-og',
    ];
    const bySlug = new Map(movies.map((m) => [m.slug, m]));
    const curated = featuredSlugs
      .map((slug) => bySlug.get(slug))
      .filter((m): m is Movie => Boolean(m));
    return curated.length >= 6 ? curated : movies.slice(0, 10);
  }, [movies]);

  // Shared mutable refs synced at 60fps with Lenis & R3F (ZERO per-frame React state updates)
  const scrollStateRef = useRef<ScrollChoreographyState>({
    progress: 0,
    mouseX: 0,
    mouseY: 0,
    activeEraIndex: 0,
  });
  const hoverAnchorRef = useRef<HoverAnchor>({ x: 0, y: 0, visible: false });

  const choreographyRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Direct DOM refs for 60fps opacity/transform updates without React re-renders
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);
  const scene1KickerRef = useRef<HTMLDivElement>(null);
  const scene1FooterRef = useRef<HTMLDivElement>(null);
  const scene2OverlayRef = useRef<HTMLDivElement>(null);
  const scene2InteractiveRef = useRef<HTMLDivElement>(null);
  const scene3OverlayRef = useRef<HTMLDivElement>(null);
  const scene3InteractiveRef = useRef<HTMLDivElement>(null);
  const hoverBadgeRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const rulerTickRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Discrete UI state (changes only on era boundary or explicit hover/clicks)
  const [activeEraIndex, setActiveEraIndex] = useState(0);
  const activeEraIndexRef = useRef(0);
  const [hovered3DMovie, setHovered3DMovie] = useState<Movie | null>(null);

  const handleHover3DMovie = useCallback((movie: Movie | null) => {
    setHovered3DMovie(movie);
  }, []);

  const handleSelect3DMovie = useCallback(
    (movie: Movie) => {
      navigate(`/movies/${movie.slug}`);
    },
    [navigate]
  );

  // Section 01: Interactive Movie Archive Deck state
  const [deckIndex, setDeckIndex] = useState(0);
  const selectedMovie = filmstripMovies[deckIndex] ?? movies[0];
  const selectedDirector = getDirectorBySlug(selectedMovie.directorSlug);

  // Section 02: Full-Bleed Atmospheric Cinema Banner state
  const [chapterIndex, setChapterIndex] = useState(1);
  const activeChapter = CINEMA_CHAPTERS[chapterIndex];
  const activeChapterMovie =
    movies.find((m) => m.slug === activeChapter.slug) ?? movies[0];
  const activeChapterBackdrop = activeChapterMovie.backdropUrl ?? activeChapter.backdrop;
  const activeChapterCrop =
    activeChapterBackdrop === activeChapter.backdrop ? activeChapter.cropMargin : false;

  // Trailer Modal state
  const [trailerState, setTrailerState] = useState<{
    open: boolean;
    title: string;
    year: number;
    youtubeId: string;
  }>({
    open: false,
    title: '',
    year: 2022,
    youtubeId: '',
  });

  const openTrailer = (title: string, year: number, youtubeId: string) => {
    setTrailerState({ open: true, title, year, youtubeId });
  };

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    const updateChoreography = () => {
      const container = choreographyRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const scrollableDistance = Math.max(1, container.offsetHeight - window.innerHeight);
      const scrolled = clamp01(-rect.top / scrollableDistance);
      scrollStateRef.current.progress = scrolled;

      // 1. WebGL Canvas opacity fade at progress 0.95 -> 1.00 (interactive while visible)
      const canvasFade = 1 - smoothRange(scrolled, 0.95, 1.0);
      if (canvasWrapperRef.current) {
        canvasWrapperRef.current.style.opacity = String(canvasFade);
        canvasWrapperRef.current.style.visibility = canvasFade <= 0.005 ? 'hidden' : 'visible';
        canvasWrapperRef.current.style.pointerEvents = canvasFade > 0.08 ? 'auto' : 'none';
      }

      // Moody atmospheric crimson hero backdrop fades gracefully after Scene 1
      if (heroBgRef.current) {
        const bgOpacity = 1 - smoothRange(scrolled, 0.16, 0.34);
        heroBgRef.current.style.opacity = String(bgOpacity);
      }

      // 2. Scene 1 Top Kicker & Bottom Hero Footer Bar fade out 0.13 -> 0.22
      const scene1Opacity = 1 - smoothRange(scrolled, 0.13, 0.22);
      if (scene1KickerRef.current) {
        scene1KickerRef.current.style.opacity = String(scene1Opacity);
      }
      if (scene1FooterRef.current) {
        scene1FooterRef.current.style.opacity = String(scene1Opacity);
        scene1FooterRef.current.style.pointerEvents = scene1Opacity > 0.1 ? 'auto' : 'none';
      }

      // 3. Scene 2 Right 50% Overlay ("Every era. Another world.") fades in 0.26->0.32, out 0.39->0.44
      const scene2In = smoothRange(scrolled, 0.26, 0.32);
      const scene2Out = 1 - smoothRange(scrolled, 0.39, 0.44);
      const scene2Opacity = scene2In * scene2Out;
      if (scene2OverlayRef.current) {
        scene2OverlayRef.current.style.opacity = String(scene2Opacity);
        scene2OverlayRef.current.style.transform = `translate3d(0, ${(1 - scene2In) * 28}px, 0)`;
      }
      if (scene2InteractiveRef.current) {
        scene2InteractiveRef.current.style.pointerEvents = scene2Opacity > 0.15 ? 'auto' : 'none';
      }

      // 4. Scene 3 Left 45% 6-Era Typography List fades in 0.41->0.46, out 0.94->0.99
      const scene3In = smoothRange(scrolled, 0.41, 0.46);
      const scene3Out = 1 - smoothRange(scrolled, 0.94, 0.99);
      const scene3Opacity = scene3In * scene3Out;
      if (scene3OverlayRef.current) {
        scene3OverlayRef.current.style.opacity = String(scene3Opacity);
      }
      if (scene3InteractiveRef.current) {
        scene3InteractiveRef.current.style.pointerEvents = scene3Opacity > 0.15 ? 'auto' : 'none';
      }

      // 5. Right-edge minimal scroll tick ruler
      if (rulerRef.current) {
        rulerRef.current.style.opacity = String(canvasFade);
      }
      const activeTick = Math.round(scrolled * (RULER_TICKS.length - 1));
      for (let t = 0; t < RULER_TICKS.length; t++) {
        const el = rulerTickRefs.current[t];
        if (!el) continue;
        const dist = Math.abs(t - activeTick);
        if (dist === 0) {
          el.style.width = '18px';
          el.style.backgroundColor = '#E50914';
          el.style.opacity = '1';
        } else if (dist === 1) {
          el.style.width = '11px';
          el.style.backgroundColor = '#E50914';
          el.style.opacity = '0.65';
        } else {
          el.style.width = t % 5 === 0 ? '9px' : '5px';
          el.style.backgroundColor = '#555555';
          el.style.opacity = '0.45';
        }
      }

      // 6. Position anchored 3D hover badge right at bottom-right corner of the hovered 3D card!
      if (hoverBadgeRef.current) {
        const anchor = hoverAnchorRef.current;
        if (anchor.visible && canvasFade > 0.1) {
          const clampedX = Math.min(window.innerWidth - 175, Math.max(16, anchor.x - 28));
          const clampedY = Math.min(window.innerHeight - 86, Math.max(76, anchor.y - 26));
          hoverBadgeRef.current.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
          hoverBadgeRef.current.style.opacity = '1';
        } else {
          hoverBadgeRef.current.style.opacity = '0';
        }
      }

      if (scrolled >= 0.96) {
        setHovered3DMovie((prev) => (prev ? null : prev));
      }

      if (scrolled >= 0.41 && scrolled <= 0.98) {
        const eraProgress = clamp01((scrolled - 0.42) / 0.53);
        const nextEra = Math.min(5, Math.floor(eraProgress * 6));
        scrollStateRef.current.activeEraIndex = nextEra;
        if (nextEra !== activeEraIndexRef.current) {
          activeEraIndexRef.current = nextEra;
          setActiveEraIndex(nextEra);
        }
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = (event.clientY / window.innerHeight) * 2 - 1;
      scrollStateRef.current.mouseX = nx;
      scrollStateRef.current.mouseY = ny;
    };

    const handleScrollTopEvent = (event: Event) => {
      event.preventDefault();
      lenis.scrollTo(0, { duration: 2.2 });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('tfi-scroll-top', handleScrollTopEvent);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      updateChoreography();
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    updateChoreography();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('tfi-scroll-top', handleScrollTopEvent);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToEra = (eraIdx: number) => {
    const container = choreographyRef.current;
    const lenis = lenisRef.current;
    if (!container || !lenis) return;

    const targetProgress = SIX_ERAS[eraIdx].progressTarget;
    const containerTop = container.getBoundingClientRect().top + window.scrollY;
    const scrollableDistance = Math.max(1, container.offsetHeight - window.innerHeight);
    const targetY = containerTop + targetProgress * scrollableDistance;

    lenis.scrollTo(targetY, { duration: 1.15 });
  };

  const prevDeckMovie = () => {
    setDeckIndex((prev) => (prev - 1 + filmstripMovies.length) % filmstripMovies.length);
  };

  const nextDeckMovie = () => {
    setDeckIndex((prev) => (prev + 1) % filmstripMovies.length);
  };

  const DIRECTORY_PORTALS = [
    { index: '01', label: 'MOVIES', to: '/movies', count: movies.length },
    { index: '02', label: 'ACTORS', to: '/actors', count: actors.length },
    { index: '03', label: 'DIRECTORS', to: '/directors', count: directors.length },
    { index: '04', label: 'PRODUCERS', to: '/producers', count: producers.length },
  ];

  return (
    <div className="relative bg-[#050505] text-white">
      {/* Screen-reader accessible H1 mirroring the 3D TELUGU CINEMA hero plane */}
      <h1 className="sr-only">TELUGU CINEMA — THE TFI ARCHIVE (1957–2026)</h1>

      {/* MOODY ATMOSPHERIC DARK-CRIMSON BACKDROP STAGE (z-0: BEHIND WEBGL CANVAS) */}
      <div
        ref={heroBgRef}
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
        aria-hidden="true"
      >
        <img
          src="/assets/aistudio/download__2__8ec8511e.jpg"
          alt=""
          className="h-full w-full scale-[1.03] object-cover object-center opacity-60 brightness-[0.82] contrast-[1.08]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 68% at 50% 48%, rgba(12, 8, 6, 0.28) 0%, rgba(10, 6, 6, 0.62) 60%, rgba(5, 5, 5, 0.94) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/70 via-transparent to-[#050505]/85" />
      </div>

      {/* FIXED FULL-SCREEN WEBGL CANVAS (z-20): CONTAINS BOTH THE Z=0 TELUGU CINEMA PLANE & 24 INTERACTIVE POSTERS */}
      <div
        ref={canvasWrapperRef}
        className="fixed inset-0 z-20"
        aria-label="Interactive 3D Telugu Cinema Poster Vault"
      >
        <Suspense fallback={<div className="h-full w-full bg-transparent" />}>
          <Home3DCanvas
            movies={movies}
            scrollStateRef={scrollStateRef}
            hoverAnchorRef={hoverAnchorRef}
            onHoverMovie={handleHover3DMovie}
            onSelectMovie={handleSelect3DMovie}
          />
        </Suspense>
      </div>

      {/* ANCHORED 3D HOVER BADGE (MATCHES REFERENCE BOTTOM-RIGHT CARD TAG, E.G. "05 · 2006 / Pokiri") */}
      <div
        ref={hoverBadgeRef}
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-0 left-0 z-40 min-w-[148px] rounded-md border border-[#333333] bg-[#0B0B0B]/95 px-3.5 py-2.5 shadow-2xl transition-opacity duration-150 will-change-transform"
      >
        {hovered3DMovie && (
          <>
            <div className="flex items-center gap-2 text-[10px] tracking-[0.14em] tabular-mono">
              <span className="font-semibold text-[#E50914]">{hovered3DMovie.index}</span>
              <span className="text-[#555555]">·</span>
              <span className="text-[#9A9A9A]">{hovered3DMovie.year}</span>
            </div>
            <p className="display-tight mt-0.5 text-sm font-bold text-white">
              {hovered3DMovie.title}
            </p>
          </>
        )}
      </div>

      {/* RIGHT-EDGE VERTICAL SCROLL PROGRESS TICK RULER (z-30) */}
      <div
        ref={rulerRef}
        className="pointer-events-none fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-[7px] sm:flex"
        aria-hidden="true"
      >
        {RULER_TICKS.map((tick) => (
          <span
            key={tick}
            ref={(el) => {
              rulerTickRefs.current[tick] = el;
            }}
            className="block h-[1.5px] transition-all duration-150"
            style={{ width: tick % 5 === 0 ? '9px' : '5px', backgroundColor: '#555555', opacity: 0.45 }}
          />
        ))}
      </div>

      {/* ========================================================================
          PART A: SCROLL-CHOREOGRAPHED 3D WEBGL ZONE (~560vh)
          ======================================================================== */}
      <div ref={choreographyRef} className="pointer-events-none relative h-[560vh] w-full bg-transparent">
        {/* Sticky Viewport Stage holding Scene 1, Scene 2, and Scene 3 DOM Overlays */}
        <div className="pointer-events-none sticky top-0 h-screen w-full overflow-hidden">
          {/* SCENE 1 CENTERED TOP CRIMSON MONOSPACE KICKER (z-30) */}
          <div
            ref={scene1KickerRef}
            className="pointer-events-none absolute top-22 right-0 left-0 z-30 flex justify-center px-5"
          >
            <p className="text-[11px] font-medium tracking-[0.26em] text-[#E50914]/90 tabular-mono">
              THE TFI ARCHIVE / 1957–2026
            </p>
          </div>

          {/* SCENE 1 BOTTOM HERO FOOTER BAR (z-30) */}
          <div
            ref={scene1FooterRef}
            className="absolute right-0 bottom-0 left-0 z-30 px-5 py-5 sm:px-8 lg:px-12"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-2 text-xs text-[#9A9A9A] sm:grid-cols-3 sm:items-center">
              <p className="hidden font-medium text-white/80 sm:block">
                From classics. To global epics.
              </p>
              <p className="text-center text-[#9A9A9A]">
                From the golden studios to the Pan-India wave.
              </p>
              <p className="text-right text-[11px] tracking-[0.16em] text-[#888888] uppercase tabular-mono">
                SCROLL TO ENTER THE ARCHIVE
              </p>
            </div>
          </div>

          {/* SCENE 2 RIGHT 50% DOM OVERLAY (z-30) */}
          <div
            ref={scene2OverlayRef}
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-30 flex items-center"
          >
            <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
              <div className="hidden lg:col-span-6 lg:block" />
              <div
                ref={scene2InteractiveRef}
                style={{ pointerEvents: 'none' }}
                className="lg:col-span-6 lg:pl-10"
              >
                <h2 className="display-tight text-6xl leading-[0.94] font-bold tracking-tighter text-white md:text-8xl">
                  Every era.
                  <br />
                  Another
                  <br />
                  world.
                </h2>

                <div className="mt-8 grid max-w-xl grid-cols-1 gap-5 text-sm leading-relaxed text-[#9A9A9A] sm:grid-cols-2">
                  <p>Different stories. Different icons. The same unmistakable cinema.</p>
                  <p>Move through the archive. Find the era that feels like yours.</p>
                </div>

                <div className="mt-9">
                  <Link
                    to="/movies"
                    className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#E50914] px-7 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-200 hover:bg-[#ff1924]"
                  >
                    <span>Explore the movies</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* SCENE 3 LEFT 45% STICKY 6-ERA VERTICAL TYPOGRAPHY LIST (z-30) */}
          <div
            ref={scene3OverlayRef}
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 z-30 flex items-center"
          >
            <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
              <div
                ref={scene3InteractiveRef}
                style={{ pointerEvents: 'none' }}
                className="lg:col-span-5"
              >
                <p className="mb-5 text-[11px] tracking-[0.2em] text-[#E50914] tabular-mono">
                  0{activeEraIndex + 1} / 06 — ARCHIVE FORMATIONS
                </p>
                <nav aria-label="Telugu Cinema Eras" className="flex flex-col items-start">
                  {SIX_ERAS.map((era, idx) => {
                    const isActive = idx === activeEraIndex;
                    return (
                      <button
                        key={era.label}
                        type="button"
                        onClick={() => scrollToEra(idx)}
                        className={[
                          'group flex items-center gap-4 text-left text-4xl leading-[1.08] font-bold tracking-tight transition-colors duration-200 sm:text-5xl md:text-7xl cursor-pointer',
                          isActive ? 'text-white' : 'text-[#444444] hover:text-[#888888]',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'inline-flex items-center overflow-hidden transition-all duration-300',
                            isActive ? 'w-9 opacity-100 sm:w-12' : 'w-0 opacity-0',
                          ].join(' ')}
                          aria-hidden="true"
                        >
                          <ArrowRight className="h-7 w-7 text-white sm:h-10 sm:w-10" />
                        </span>
                        <span className="display-tight whitespace-nowrap">{era.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
              <div className="hidden lg:col-span-7 lg:block" />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================
          PART B: CRISP EDITORIAL DOM SECTIONS BELOW 3D WRAPPER ON #050505 (z-30)
          ======================================================================== */}
      <div className="relative z-30 bg-[#050505]">
        {/* SECTION 01 / THE MOVIES — INTERACTIVE ARCHIVE DECK */}
        <section className="border-t border-[#1F1F1F] py-20 sm:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            {/* Top Hairline Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1F1F1F] pb-4 text-xs tracking-[0.18em] tabular-mono">
              <span className="font-medium text-white">01 / THE MOVIES</span>
              <span className="text-[#888888]">SELECT A FILM — 1957–2025</span>
            </div>

            {/* Main 2-Column Showcase */}
            <div className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
              {/* Left: Large Framed High-Res Poster */}
              <div className="lg:col-span-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedMovie.slug}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Link
                      to={`/movies/${selectedMovie.slug}`}
                      className="group relative block aspect-[3/4] w-full max-w-[460px] overflow-hidden border border-[#262626] bg-[#0D0D0D]"
                    >
                      <ArchivalArtwork
                        src={selectedMovie.posterUrl}
                        alt={`${selectedMovie.title} (${selectedMovie.year})`}
                        motif={selectedMovie.motif}
                        title={selectedMovie.title}
                        subtitle={selectedMovie.era}
                        teluguLabel={selectedMovie.teluguTitle}
                        code={`TFI-${selectedMovie.index}`}
                        cropMargin={selectedMovie.cropPosterMargin}
                        className="h-full w-full"
                      />
                    </Link>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Right: Editorial Movie Details & Controls */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedMovie.slug}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="flex flex-wrap items-center gap-3 text-xs tracking-[0.16em] tabular-mono">
                      <span className="text-white">{selectedMovie.year}</span>
                      <span className="text-[#444444]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#E50914] uppercase">{selectedMovie.era}</span>
                      <span className="text-[#444444]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#888888]">
                        {String(deckIndex + 1).padStart(2, '0')} /{' '}
                        {String(filmstripMovies.length).padStart(2, '0')}
                      </span>
                    </div>

                    <h2 className="display-tight mt-4 text-4xl font-extrabold leading-[0.96] text-white sm:text-6xl lg:text-7xl">
                      {selectedMovie.title}
                    </h2>

                    <p className="font-telugu mt-2.5 text-lg text-[#888888] sm:text-xl">
                      {selectedMovie.teluguTitle}
                    </p>

                    <p className="mt-5 max-w-2xl line-clamp-3 text-base leading-relaxed text-[#B5B5B5] sm:text-lg">
                      {selectedMovie.tagline} {selectedMovie.synopsis}
                    </p>

                    {/* Clickable Director & Lead Cast */}
                    <div className="mt-7 grid grid-cols-1 gap-4 border-y border-[#1F1F1F] py-5 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] tracking-[0.16em] text-[#666666] tabular-mono">
                          DIRECTOR
                        </p>
                        {selectedDirector ? (
                          <Link
                            to={`/directors/${selectedDirector.slug}`}
                            className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-white transition-colors hover:text-[#E50914]"
                          >
                            <span>{selectedDirector.name}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <span className="mt-1 block text-sm text-white">Archive Credit</span>
                        )}
                      </div>

                      <div>
                        <p className="text-[11px] tracking-[0.16em] text-[#666666] tabular-mono">
                          PRINCIPAL CAST
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                          {selectedMovie.cast.slice(0, 3).map((member, idx) => {
                            const linkedActor = member.actorSlug
                              ? getActorBySlug(member.actorSlug)
                              : undefined;
                            return (
                              <span key={member.actorName} className="inline-flex items-center gap-2">
                                {idx > 0 && (
                                  <span className="text-[#444444]" aria-hidden="true">
                                    ·
                                  </span>
                                )}
                                {linkedActor ? (
                                  <Link
                                    to={`/actors/${linkedActor.slug}`}
                                    className="font-medium text-white transition-colors hover:text-[#E50914]"
                                  >
                                    {linkedActor.name}
                                  </Link>
                                ) : (
                                  <span className="text-[#A3A3A3]">{member.actorName}</span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Action Controls Row */}
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={`/movies/${selectedMovie.slug}`}
                          className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#E50914] px-7 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#ff1924]"
                        >
                          <span>Explore the film</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>

                        <button
                          type="button"
                          onClick={() =>
                            openTrailer(
                              selectedMovie.title,
                              selectedMovie.year,
                              selectedMovie.trailerYoutubeId
                            )
                          }
                          className="inline-flex h-12 items-center gap-2 rounded-full border border-[#2B2B2B] bg-[#0D0D0D] px-6 text-sm font-medium text-white whitespace-nowrap transition-colors hover:border-white cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Watch trailer</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={prevDeckMovie}
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#262626] bg-[#0D0D0D] text-white transition-colors hover:border-white cursor-pointer"
                          aria-label="Previous film"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={nextDeckMovie}
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#262626] bg-[#0D0D0D] text-white transition-colors hover:border-white cursor-pointer"
                          aria-label="Next film"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom Horizontal Filmstrip Selector (10 Numbered Cards) */}
            <div className="mt-14 overflow-x-auto pb-2">
              <div className="grid min-w-[960px] grid-cols-10 gap-3">
                {filmstripMovies.map((movie, idx) => {
                  const isActive = idx === deckIndex;
                  return (
                    <button
                      key={movie.slug}
                      type="button"
                      onClick={() => setDeckIndex(idx)}
                      className={[
                        'group relative flex flex-col border bg-[#0D0D0D] text-left transition-all duration-200 hover:-translate-y-2 cursor-pointer',
                        isActive
                          ? 'border-white shadow-[0_0_24px_rgba(255,255,255,0.16)]'
                          : 'border-[#1F1F1F] opacity-70 hover:border-[#E50914] hover:opacity-100',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'block h-[2px] w-full transition-colors duration-200',
                          isActive ? 'bg-white' : 'bg-transparent group-hover:bg-[#E50914]',
                        ].join(' ')}
                      />
                      <div className="aspect-[3/4] w-full overflow-hidden">
                        <ArchivalArtwork
                          src={movie.posterUrl}
                          alt={movie.title}
                          motif={movie.motif}
                          title={movie.title}
                          code={movie.index}
                          cropMargin={movie.cropPosterMargin}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="p-2.5">
                        <span className="block text-[10px] text-[#888888] tabular-mono">
                          {String(idx + 1).padStart(2, '0')} · {movie.year}
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-semibold text-white">
                          {movie.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02 / THE CINEMA — FULL-BLEED ATMOSPHERIC BANNER */}
        <section className="relative flex min-h-[85vh] w-full flex-col justify-between overflow-hidden border-t border-[#1F1F1F] bg-[#050505]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeChapter.slug}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <img
                src={activeChapterBackdrop}
                alt={`${activeChapterMovie.title} cinematic backdrop`}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${activeChapterCrop ? 'scale-[1.16]' : ''}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/45 to-[#050505]/70" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/85 via-transparent to-[#050505]/55" />
            </motion.div>
          </AnimatePresence>

          {/* Top Bar inside Full-Bleed Banner */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 pt-10 text-xs tracking-[0.18em] tabular-mono sm:px-8 lg:px-12">
            <span className="font-medium text-white">02 / THE CINEMA</span>
            <span className="text-[#CCCCCC]">TFI ARCHIVE / VISUAL SHOWCASE</span>
          </div>

          {/* Bottom Content + 3 Chapter Switcher Tabs */}
          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pt-24 pb-10 sm:px-8 lg:px-12">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs tracking-[0.2em] text-[#E50914] uppercase tabular-mono">
                  {activeChapterMovie.era} · {activeChapterMovie.year}
                </p>
                <h2 className="display-tight mt-3 text-5xl font-extrabold leading-[0.94] text-white sm:text-7xl lg:text-8xl">
                  {activeChapterMovie.title}
                </h2>
                <p className="mt-3 max-w-xl text-sm text-[#D4D4D4] sm:text-base">
                  {activeChapterMovie.tagline}
                </p>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    openTrailer(
                      activeChapterMovie.title,
                      activeChapterMovie.year,
                      activeChapterMovie.trailerYoutubeId
                    )
                  }
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#E50914] px-7 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#ff1924] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Play trailer</span>
                </button>
              </div>
            </div>

            {/* 3 Chapter Tabs */}
            <div className="mt-12 grid grid-cols-1 gap-px border-t border-[#2A2A2A] pt-5 sm:grid-cols-3 sm:gap-6">
              {CINEMA_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === chapterIndex;
                return (
                  <button
                    key={chapter.slug}
                    type="button"
                    onClick={() => setChapterIndex(idx)}
                    className={[
                      'flex items-center justify-between border-t-2 pt-3 text-left transition-colors cursor-pointer',
                      isActive
                        ? 'border-[#E50914] text-white'
                        : 'border-transparent text-[#888888] hover:text-white',
                    ].join(' ')}
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-xs tabular-mono">{chapter.index}</span>
                      <span className="display-tight text-lg font-bold">{chapter.shortLabel}</span>
                    </span>
                    <span className="text-[11px] tracking-[0.14em] tabular-mono">
                      {isActive ? 'ACTIVE' : 'SELECT'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 03 / THE ARCHIVE — 4-COLUMN DIRECTORY PORTALS + 50/50 SPLIT SPOTLIGHT */}
        <section className="border-t border-[#1F1F1F] bg-[#050505]">
          {/* 4-Column Brutalist Index Bar */}
          <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-16 sm:px-8 lg:px-12">
            <div className="mb-6 flex items-center justify-between text-xs tracking-[0.18em] tabular-mono">
              <span className="text-white">03 / THE ARCHIVE</span>
              <span className="text-[#888888]">DIRECT DIRECTORY PORTALS</span>
            </div>

            <div className="grid grid-cols-1 gap-px border border-[#1F1F1F] bg-[#1F1F1F] sm:grid-cols-2 lg:grid-cols-4">
              {DIRECTORY_PORTALS.map((portal) => (
                <Link
                  key={portal.to}
                  to={portal.to}
                  className="group flex items-center justify-between bg-[#0D0D0D] px-6 py-7 transition-colors duration-200 hover:bg-[#141414]"
                >
                  <div>
                    <p className="text-xs tracking-[0.16em] text-[#888888] tabular-mono">
                      {portal.index} / {portal.label}
                    </p>
                    <p className="display-tight mt-2 text-3xl font-extrabold text-white tabular-mono">
                      {String(portal.count).padStart(2, '0')}
                    </p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-[#666666] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
                </Link>
              ))}
            </div>
          </div>

          {/* 50/50 Split Spotlight: BEYOND BORDERS. */}
          <div className="grid grid-cols-1 border-t border-[#1F1F1F] lg:grid-cols-2">
            {/* Left 50%: Pure Black Editorial Copy */}
            <div className="flex flex-col justify-center bg-[#050505] px-6 py-20 sm:px-12 lg:px-16 xl:px-24">
              <p className="text-xs font-medium tracking-[0.2em] text-[#E50914] tabular-mono">
                03 / THE NEXT CHAPTER
              </p>
              <h2 className="display-tight mt-5 text-5xl font-extrabold leading-[0.92] text-white uppercase sm:text-7xl">
                BEYOND
                <br />
                BORDERS.
              </h2>
              <p className="mt-6 max-w-md text-base leading-relaxed text-[#9A9A9A] sm:text-lg">
                From Madras soundstages to packed theaters in Tokyo, London, and Los Angeles,
                Telugu directors transformed regional folklore into world cinema’s most electrifying
                spectacle.
              </p>
              <div className="mt-10">
                <Link
                  to="/directors"
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#E50914] px-7 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#ff1924]"
                >
                  <span>Explore Directors</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right 50%: Full-Bleed Dramatic Cinema Visual Edge-to-Edge */}
            <div className="relative min-h-[420px] overflow-hidden border-t border-[#1F1F1F] lg:min-h-[600px] lg:border-t-0 lg:border-l">
              <img
                src={ARCHIVE_IMAGES.heroVault}
                alt="35mm Cinema Vault Light Beam"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/70 via-transparent to-[#050505]/25" />
            </div>
          </div>
        </section>
      </div>

      {/* Floating Bottom-Left Audio Mini-Player Pill */}
      <AudioWidget />

      {/* Shared Trailer Screening Modal */}
      <TrailerModal
        isOpen={trailerState.open}
        onClose={() => setTrailerState((prev) => ({ ...prev, open: false }))}
        title={trailerState.title}
        year={trailerState.year}
        youtubeId={trailerState.youtubeId}
      />
    </div>
  );
}
