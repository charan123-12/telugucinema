import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight } from 'lucide-react';

const FOOTER_LINKS = [
  { label: 'Movies', to: '/movies' },
  { label: 'Actors', to: '/actors' },
  { label: 'Directors', to: '/directors' },
  { label: 'Producers', to: '/producers' },
];

export function Footer() {
  const scrollToBeginning = () => {
    const handled = new CustomEvent('tfi-scroll-top', { cancelable: true });
    const notPrevented = window.dispatchEvent(handled);
    if (notPrevented) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="relative z-30 border-t border-[#1F1F1F] bg-[#050505]">
      <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-10 sm:px-8 lg:px-12">
        {/* Top Row: Emblem + Tagline (Left) and Vertical Directory Links (Right) */}
        <div className="flex flex-col justify-between gap-12 pb-16 md:flex-row md:items-start">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center border border-[#2B2B2B] bg-[#0D0D0D]">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="7" y1="4" x2="7" y2="20" stroke="#E50914" strokeWidth="1.5" />
                  <line x1="17" y1="4" x2="17" y2="20" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </span>
              <span className="text-xs tracking-[0.2em] text-[#888888] tabular-mono">
                TFI ARCHIVE · 1957—2026
              </span>
            </Link>
            <p className="display-tight mt-6 text-2xl font-bold leading-snug text-white sm:text-3xl">
              From the first classics to the global stage.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#777777]">
              Permanent digital cinema museum preserving the films, icons, auteurs, and studios of
              the Telugu Film Industry.
            </p>
          </div>

          <nav aria-label="Footer directory links" className="flex flex-col gap-3 md:min-w-[220px]">
            {FOOTER_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center justify-between border-b border-[#1A1A1A] pb-3 text-lg font-medium text-[#D4D4D4] transition-colors hover:border-[#E50914] hover:text-white"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="h-4 w-4 text-[#666666] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E50914]" />
              </Link>
            ))}
          </nav>
        </div>

        {/* Colossal Edge-to-Edge Wordmark */}
        <div className="overflow-hidden border-t border-[#1F1F1F] pt-6">
          <p
            className="display-tight w-full text-center text-[13.5vw] leading-[0.84] font-extrabold tracking-[-0.05em] text-white select-none lg:text-[12.2vw]"
            aria-label="TFI ARCHIVE"
          >
            TFI ARCHIVE
          </p>
        </div>

        {/* Bottom Utility Row with Smooth Rewind to 0 */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#1F1F1F] pt-6 sm:flex-row">
          <span className="text-xs tracking-[0.14em] text-[#666666] tabular-mono">
            TELUGU CINEMA PERMANENT DIGITAL COLLECTION
          </span>
          <button
            type="button"
            onClick={scrollToBeginning}
            className="inline-flex items-center gap-2 rounded-full border border-[#262626] bg-[#0D0D0D] px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors duration-200 hover:border-[#E50914] hover:text-[#E50914] cursor-pointer"
          >
            <span>Back to the beginning</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
