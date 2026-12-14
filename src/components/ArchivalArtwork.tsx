import { useEffect, useState } from 'react';
import type { ArtworkMotif } from '../data/tfiData';

interface ArchivalArtworkProps {
  src?: string;
  alt: string;
  motif: ArtworkMotif;
  title: string;
  subtitle?: string;
  teluguLabel?: string;
  code?: string;
  monogram?: string;
  cropMargin?: boolean;
  grayscaleHover?: boolean;
  className?: string;
  variant?: 'poster' | 'portrait' | 'backdrop' | 'studio';
}

function MotifGeometry({ motif }: { motif: ArtworkMotif }) {
  switch (motif) {
    case 'classical-rhythm':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-55" aria-hidden="true">
          <defs>
            <radialGradient id="rhythmGlow" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stopColor="#D4A373" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill="url(#rhythmGlow)" />
          <circle cx="150" cy="175" r="96" fill="none" stroke="#303030" strokeWidth="1" />
          <circle cx="150" cy="175" r="70" fill="none" stroke="#444444" strokeWidth="1" strokeDasharray="3 5" />
          <circle cx="150" cy="175" r="42" fill="none" stroke="#D4A373" strokeOpacity="0.55" strokeWidth="1" />
          <path d="M54 275 Q150 215 246 275" fill="none" stroke="#3A3A3A" strokeWidth="1" />
          <path d="M54 295 Q150 235 246 295" fill="none" stroke="#262626" strokeWidth="1" />
          <line x1="150" y1="40" x2="150" y2="335" stroke="#1F1F1F" strokeWidth="1" />
        </svg>
      );
    case 'craft-anvil':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-55" aria-hidden="true">
          <defs>
            <linearGradient id="anvilGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C08552" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="300" height="400" fill="url(#anvilGrad)" />
          <rect x="44" y="60" width="212" height="250" fill="none" stroke="#262626" strokeWidth="1" />
          <polygon points="150,95 225,215 75,215" fill="none" stroke="#C08552" strokeOpacity="0.55" strokeWidth="1" />
          <line x1="44" y1="240" x2="256" y2="240" stroke="#383838" strokeWidth="1" />
          <line x1="90" y1="260" x2="210" y2="260" stroke="#2B2B2B" strokeWidth="1" />
        </svg>
      );
    case 'urban-kinetic':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-70" aria-hidden="true">
          <defs>
            <linearGradient id="shivaBeam" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E50914" stopOpacity="0.3" />
              <stop offset="55%" stopColor="#050505" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="300" height="400" fill="url(#shivaBeam)" />
          <line x1="20" y1="340" x2="275" y2="55" stroke="#E50914" strokeOpacity="0.6" strokeWidth="1.5" />
          <line x1="45" y1="355" x2="285" y2="85" stroke="#333333" strokeWidth="1" />
          <circle cx="150" cy="185" r="52" fill="none" stroke="#404040" strokeWidth="1.5" strokeDasharray="10 6" />
          <circle cx="150" cy="185" r="24" fill="none" stroke="#E50914" strokeOpacity="0.5" strokeWidth="1" />
        </svg>
      );
    case 'noir-crosshair':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-70" aria-hidden="true">
          <defs>
            <radialGradient id="noirPulse" cx="50%" cy="44%" r="50%">
              <stop offset="0%" stopColor="#E50914" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill="url(#noirPulse)" />
          <circle cx="150" cy="175" r="82" fill="none" stroke="#2D2D2D" strokeWidth="1" />
          <circle cx="150" cy="175" r="18" fill="none" stroke="#E50914" strokeWidth="1.2" />
          <line x1="150" y1="55" x2="150" y2="295" stroke="#2C2C2C" strokeWidth="1" />
          <line x1="35" y1="175" x2="265" y2="175" stroke="#2C2C2C" strokeWidth="1" />
          <rect x="65" y="90" width="170" height="170" fill="none" stroke="#1E1E1E" strokeWidth="1" />
        </svg>
      );
    case 'warrior-crest':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-60" aria-hidden="true">
          <defs>
            <radialGradient id="crestGold" cx="50%" cy="40%" r="52%">
              <stop offset="0%" stopColor="#B8860B" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill="url(#crestGold)" />
          <polygon points="150,62 232,140 150,275 68,140" fill="none" stroke="#B8860B" strokeOpacity="0.5" strokeWidth="1" />
          <polygon points="150,86 210,145 150,245 90,145" fill="none" stroke="#363636" strokeWidth="1" />
          <line x1="150" y1="40" x2="150" y2="320" stroke="#262626" strokeWidth="1" />
        </svg>
      );
    case 'macro-wings':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-60" aria-hidden="true">
          <ellipse cx="105" cy="170" rx="58" ry="26" transform="rotate(-28 105 170)" fill="none" stroke="#666666" strokeWidth="1" />
          <ellipse cx="195" cy="170" rx="58" ry="26" transform="rotate(28 195 170)" fill="none" stroke="#666666" strokeWidth="1" />
          <ellipse cx="115" cy="215" rx="44" ry="18" transform="rotate(20 115 215)" fill="none" stroke="#333333" strokeWidth="1" />
          <ellipse cx="185" cy="215" rx="44" ry="18" transform="rotate(-20 185 215)" fill="none" stroke="#333333" strokeWidth="1" />
          <circle cx="150" cy="180" r="6" fill="#E50914" fillOpacity="0.7" />
        </svg>
      );
    case 'biopic-spotlight':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-65" aria-hidden="true">
          <defs>
            <radialGradient id="spotGold" cx="50%" cy="34%" r="54%">
              <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill="url(#spotGold)" />
          <polygon points="150,24 255,330 45,330" fill="none" stroke="#333333" strokeWidth="1" />
          <circle cx="150" cy="150" r="62" fill="none" stroke="#D4AF37" strokeOpacity="0.5" strokeWidth="1" />
          <circle cx="150" cy="150" r="88" fill="none" stroke="#242424" strokeWidth="1" />
        </svg>
      );
    case 'coastal-lanes':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-55" aria-hidden="true">
          <rect x="46" y="64" width="96" height="118" fill="none" stroke="#353535" strokeWidth="1" />
          <rect x="158" y="64" width="96" height="118" fill="none" stroke="#2A2A2A" strokeWidth="1" />
          <rect x="46" y="198" width="96" height="118" fill="none" stroke="#2A2A2A" strokeWidth="1" />
          <rect x="158" y="198" width="96" height="118" fill="none" stroke="#A8A29E" strokeOpacity="0.45" strokeWidth="1" />
        </svg>
      );
    case 'red-sandalwood':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-70" aria-hidden="true">
          <defs>
            <linearGradient id="sandalRed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E50914" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="300" height="400" fill="url(#sandalRed)" />
          {[56, 94, 132, 170, 208, 246].map((x) => (
            <line key={x} x1={x} y1="44" x2={x - 16} y2="340" stroke="#292929" strokeWidth="1" />
          ))}
          <path d="M40 250 L260 120" stroke="#E50914" strokeOpacity="0.65" strokeWidth="1.5" />
          <rect x="75" y="110" width="150" height="165" fill="none" stroke="#3D3D3D" strokeWidth="1" />
        </svg>
      );
    case 'director-lens':
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-60" aria-hidden="true">
          <circle cx="150" cy="180" r="98" fill="none" stroke="#262626" strokeWidth="1" />
          <circle cx="150" cy="180" r="68" fill="none" stroke="#3A3A3A" strokeWidth="1" />
          <circle cx="150" cy="180" r="38" fill="none" stroke="#E50914" strokeOpacity="0.5" strokeWidth="1" />
          <line x1="36" y1="180" x2="264" y2="180" stroke="#1F1F1F" strokeWidth="1" />
          <line x1="150" y1="56" x2="150" y2="304" stroke="#1F1F1F" strokeWidth="1" />
        </svg>
      );
    case 'studio-vault':
      return (
        <svg viewBox="0 0 400 260" className="h-full w-full opacity-55" aria-hidden="true">
          <rect x="28" y="28" width="344" height="204" fill="none" stroke="#242424" strokeWidth="1" />
          <rect x="46" y="46" width="308" height="168" fill="none" stroke="#333333" strokeWidth="1" />
          <line x1="200" y1="28" x2="200" y2="232" stroke="#1D1D1D" strokeWidth="1" />
          <line x1="28" y1="130" x2="372" y2="130" stroke="#1D1D1D" strokeWidth="1" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 300 400" className="h-full w-full opacity-60" aria-hidden="true">
          <defs>
            <radialGradient id="portraitSpot" cx="50%" cy="35%" r="58%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.11" />
              <stop offset="65%" stopColor="#E50914" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#050505" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="300" height="400" fill="url(#portraitSpot)" />
          <rect x="32" y="32" width="236" height="336" fill="none" stroke="#232323" strokeWidth="1" />
          <line x1="32" y1="286" x2="268" y2="286" stroke="#232323" strokeWidth="1" />
          <circle cx="150" cy="156" r="64" fill="none" stroke="#343434" strokeWidth="1" />
        </svg>
      );
  }
}

export function ArchivalArtwork({
  src,
  alt,
  motif,
  title,
  subtitle,
  teluguLabel,
  code,
  monogram,
  cropMargin = false,
  grayscaleHover = false,
  className = '',
  variant = 'poster',
}: ArchivalArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !imgFailed;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#0A0A0A] ${className}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={[
            'h-full w-full object-cover transition-all duration-500 ease-out',
            cropMargin ? 'scale-[1.16] group-hover:scale-[1.21]' : 'group-hover:scale-[1.04]',
            grayscaleHover ? 'grayscale contrast-125 group-hover:grayscale-0 group-hover:contrast-105' : '',
          ].join(' ')}
        />
        <div
          className={
            variant === 'backdrop'
              ? 'pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-[#050505]/30'
              : 'pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/90 via-transparent to-[#050505]/25'
          }
        />
      </div>
    );
  }

  return (
    <div
      className={[
        'relative overflow-hidden bg-gradient-to-b from-[#111111] via-[#0B0B0B] to-[#050505] film-grain select-none',
        grayscaleHover ? 'transition-all duration-500 group-hover:from-[#171212]' : '',
        className,
      ].join(' ')}
      role="img"
      aria-label={alt}
    >
      {/* Bespoke geometric archival backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <MotifGeometry motif={motif} />
      </div>

      {/* Archival registration corners */}
      <span className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-[#333333]" />
      <span className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t border-r border-[#333333]" />
      <span className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-[#333333]" />
      <span className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-[#333333]" />

      {/* Center typographic plate */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-5">
        <div className="flex items-center justify-between text-[10px] tracking-[0.18em] text-[#777777] tabular-mono">
          <span>{code ?? 'TFI PLATE'}</span>
          <span>35MM</span>
        </div>

        <div className="my-auto flex flex-col items-center text-center">
          {monogram ? (
            <span className="display-tight text-5xl font-extrabold text-white/90 transition-colors duration-300 group-hover:text-white sm:text-6xl">
              {monogram}
            </span>
          ) : (
            <span className="display-tight max-w-[90%] text-2xl font-bold leading-tight text-white/95 sm:text-3xl">
              {title}
            </span>
          )}

          {teluguLabel && (
            <span className="font-telugu mt-2 text-sm text-[#A0A0A0] sm:text-base">
              {teluguLabel}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#1F1F1F] pt-3 text-[10px] tracking-[0.14em] text-[#888888] tabular-mono">
          <span className="truncate pr-2 uppercase">{subtitle ?? title}</span>
          <span className="shrink-0 text-[#E50914]">ARCHIVE</span>
        </div>
      </div>

      {variant === 'backdrop' && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/65 to-transparent" />
      )}
    </div>
  );
}
