import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, X } from 'lucide-react';

interface TrailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  year: number;
  youtubeId: string;
}

const VALID_YOUTUBE_ID = /^[a-zA-Z0-9_-]{6,20}$/;

export function TrailerModal({ isOpen, onClose, title, year, youtubeId }: TrailerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const safeYoutubeId = VALID_YOUTUBE_ID.test(youtubeId) ? youtubeId : '';
  const youtubeSearchHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${title} ${year} Telugu official trailer`
  )}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-xl sm:p-8"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} Official Trailer`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-5xl border border-[#1F1F1F] bg-[#050505] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1F1F1F] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 text-xs tracking-[0.16em] text-[#E50914] tabular-mono">
                  SCREENING ROOM
                </span>
                <span className="text-xs text-[#666666]" aria-hidden="true">
                  /
                </span>
                <h2 className="truncate text-sm font-semibold text-white">
                  {title} ({year})
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden text-[10px] tracking-[0.16em] text-[#666666] tabular-mono sm:inline">
                  ESC TO CLOSE
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center border border-[#1F1F1F] text-[#888888] transition-colors hover:border-[#E50914] hover:text-white cursor-pointer"
                  aria-label="Close trailer modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative aspect-video w-full bg-black">
              {safeYoutubeId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${safeYoutubeId}?autoplay=1&rel=0`}
                  title={`${title} Trailer`}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
                  <p className="text-xs tracking-[0.18em] text-[#888888] tabular-mono">
                    ARCHIVAL PRINT / NO EMBEDDABLE TRAILER ID
                  </p>
                  <p className="max-w-md text-sm text-[#B5B5B5]">
                    This classic Telugu release does not have a direct embedded trailer stream. Search official archival clips directly on YouTube.
                  </p>
                  <a
                    href={youtubeSearchHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#E50914] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#ff1924]"
                  >
                    <span>Search Trailer on YouTube</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            {safeYoutubeId && (
              <div className="flex items-center justify-between border-t border-[#1F1F1F] px-5 py-2.5 text-[11px] text-[#777777] tabular-mono">
                <span>16:9 THEATER FRAME</span>
                <a
                  href={youtubeSearchHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9A9A9A] transition-colors hover:text-[#E50914]"
                >
                  <span>Search Trailer on YouTube</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
