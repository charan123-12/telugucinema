import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';

interface NavbarProps {
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { label: 'Movies', to: '/movies' },
  { label: 'Actors', to: '/actors' },
  { label: 'Directors', to: '/directors' },
  { label: 'Producers', to: '/producers' },
];

export function Navbar({ onOpenSearch }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-40 flex flex-col items-center px-4 pt-4">
      <div className="pointer-events-auto flex h-13 w-full max-w-[780px] items-center justify-between gap-4 rounded-full border border-[#242424] bg-[#0B0B0B]/95 px-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.75)] sm:gap-6 sm:px-3">
        {/* Zone 1: Minimalist Crimson-Bordered Archive Brand Capsule */}
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2 rounded-full border border-[#E50914]/70 bg-[#050505] px-3 py-1.5 whitespace-nowrap transition-colors duration-200 hover:border-[#E50914]"
          aria-label="TFI ARCHIVE Home"
        >
          <span className="display-tight text-xs font-extrabold tracking-tight text-white">
            TFI
          </span>
          <span className="text-[10px] text-[#555555]" aria-hidden="true">
            /
          </span>
          <span className="text-[10px] font-medium tracking-[0.14em] text-[#B5B5B5] tabular-mono">
            THE TFI ARCHIVE
          </span>
        </Link>

        {/* Zone 2: Clean Single-Line Directory Links */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Archive Directories">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                [
                  'relative py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-200',
                  isActive ? 'text-white' : 'text-[#888888] hover:text-white',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  <span
                    className={[
                      'absolute right-0 -bottom-1 left-0 h-[1.5px] bg-[#E50914] transition-transform duration-200 origin-left',
                      isActive ? 'scale-x-100' : 'scale-x-0',
                    ].join(' ')}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Crimson Pill Action & Mobile Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#E50914] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-all duration-200 hover:bg-[#ff1924] active:scale-[0.98] cursor-pointer"
          >
            <span>Explore</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#242424] bg-[#141414] text-white md:hidden cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileOpen && (
        <nav
          className="pointer-events-auto mt-2 w-full max-w-[780px] rounded-2xl border border-[#242424] bg-[#0A0A0A]/98 px-5 py-3 shadow-2xl md:hidden"
          aria-label="Mobile Archive Navigation"
        >
          <div className="flex flex-col divide-y divide-[#1F1F1F]">
            {NAV_ITEMS.map((item, idx) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between py-3 text-sm font-medium transition-colors',
                    isActive ? 'text-[#E50914]' : 'text-white hover:text-[#E50914]',
                  ].join(' ')
                }
              >
                <span>{item.label}</span>
                <span className="text-xs text-[#666666] tabular-mono">0{idx + 1}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
