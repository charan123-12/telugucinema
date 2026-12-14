import * as THREE from 'three';
import { getDirectorBySlug, type Movie } from '../data/tfiData';

interface PosterPalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  glow: string;
  accent: string;
  secondary: string;
}

const PALETTES_BY_SLUG: Record<string, PosterPalette> = {
  mayabazar: {
    bgTop: '#1e2749',
    bgMid: '#0f1428',
    bgBottom: '#06070c',
    glow: '#c7d2fe',
    accent: '#f8fafc',
    secondary: '#6366f1',
  },
  'sagara-sangamam': {
    bgTop: '#5c260a',
    bgMid: '#261006',
    bgBottom: '#090504',
    glow: '#f59e0b',
    accent: '#fde047',
    secondary: '#ea580c',
  },
  swayamkrushi: {
    bgTop: '#522512',
    bgMid: '#24120a',
    bgBottom: '#080504',
    glow: '#fb923c',
    accent: '#fed7aa',
    secondary: '#c2410c',
  },
  shiva: {
    bgTop: '#7f0910',
    bgMid: '#2a0507',
    bgBottom: '#050505',
    glow: '#e50914',
    accent: '#ff4d57',
    secondary: '#991b1b',
  },
  pokiri: {
    bgTop: '#6b0816',
    bgMid: '#1c0921',
    bgBottom: '#050508',
    glow: '#f43f5e',
    accent: '#fda4af',
    secondary: '#e50914',
  },
  magadheera: {
    bgTop: '#633106',
    bgMid: '#2b1204',
    bgBottom: '#080503',
    glow: '#f59e0b',
    accent: '#fef08a',
    secondary: '#d97706',
  },
  eega: {
    bgTop: '#064e4b',
    bgMid: '#072233',
    bgBottom: '#04080c',
    glow: '#2dd4bf',
    accent: '#99f6e4',
    secondary: '#e50914',
  },
  'baahubali-the-beginning': {
    bgTop: '#59330c',
    bgMid: '#211308',
    bgBottom: '#070605',
    glow: '#f59e0b',
    accent: '#fde68a',
    secondary: '#b45309',
  },
  mahanati: {
    bgTop: '#6b1d45',
    bgMid: '#2c0d20',
    bgBottom: '#090508',
    glow: '#f472b6',
    accent: '#fef08a',
    secondary: '#ec4899',
  },
  rangasthalam: {
    bgTop: '#16422c',
    bgMid: '#291e0b',
    bgBottom: '#080705',
    glow: '#f59e0b',
    accent: '#fcd34d',
    secondary: '#10b981',
  },
  'co-kancharapalem': {
    bgTop: '#1d3575',
    bgMid: '#241e3b',
    bgBottom: '#07070c',
    glow: '#60a5fa',
    accent: '#fef08a',
    secondary: '#38bdf8',
  },
  'pushpa-the-rise': {
    bgTop: '#7a0d0d',
    bgMid: '#360a05',
    bgBottom: '#080404',
    glow: '#ef4444',
    accent: '#fdba74',
    secondary: '#e50914',
  },
  rrr: {
    bgTop: '#780b0b',
    bgMid: '#0c2340',
    bgBottom: '#05060a',
    glow: '#fb923c',
    accent: '#7dd3fc',
    secondary: '#e50914',
  },
  'kalki-2898-ad': {
    bgTop: '#5c2a07',
    bgMid: '#1a182b',
    bgBottom: '#060608',
    glow: '#f59e0b',
    accent: '#fde047',
    secondary: '#38bdf8',
  },
  sankarabharanam: {
    bgTop: '#542c0c',
    bgMid: '#241307',
    bgBottom: '#080504',
    glow: '#fbbf24',
    accent: '#fef3c7',
    secondary: '#b45309',
  },
  'jagadeka-veerudu-athiloka-sundari': {
    bgTop: '#1d3268',
    bgMid: '#3a1348',
    bgBottom: '#07060d',
    glow: '#f59e0b',
    accent: '#fde047',
    secondary: '#a855f7',
  },
  'kshana-kshanam': {
    bgTop: '#7a0e19',
    bgMid: '#2c1118',
    bgBottom: '#070506',
    glow: '#fb7185',
    accent: '#fde047',
    secondary: '#e50914',
  },
  'aditya-369': {
    bgTop: '#1e1b5e',
    bgMid: '#0e2847',
    bgBottom: '#04060d',
    glow: '#38bdf8',
    accent: '#a5f3fc',
    secondary: '#6366f1',
  },
  athadu: {
    bgTop: '#5c0a12',
    bgMid: '#18181f',
    bgBottom: '#050507',
    glow: '#e50914',
    accent: '#f8fafc',
    secondary: '#dc2626',
  },
  vikramarkudu: {
    bgTop: '#7c1709',
    bgMid: '#2d0c07',
    bgBottom: '#070404',
    glow: '#f97316',
    accent: '#fed7aa',
    secondary: '#e50914',
  },
  jalsa: {
    bgTop: '#6e0d2e',
    bgMid: '#1f1024',
    bgBottom: '#060509',
    glow: '#f43f5e',
    accent: '#fda4af',
    secondary: '#e11d48',
  },
  'baahubali-2-the-conclusion': {
    bgTop: '#6b3709',
    bgMid: '#291206',
    bgBottom: '#070504',
    glow: '#f59e0b',
    accent: '#fef08a',
    secondary: '#dc2626',
  },
  'arjun-reddy': {
    bgTop: '#7a060e',
    bgMid: '#1e0608',
    bgBottom: '#050404',
    glow: '#e50914',
    accent: '#fecaca',
    secondary: '#991b1b',
  },
  jersey: {
    bgTop: '#0d3b2e',
    bgMid: '#1b2618',
    bgBottom: '#060806',
    glow: '#f59e0b',
    accent: '#fef3c7',
    secondary: '#10b981',
  },
  'ala-vaikunthapurramuloo': {
    bgTop: '#613308',
    bgMid: '#2b1320',
    bgBottom: '#070507',
    glow: '#fbbf24',
    accent: '#fef08a',
    secondary: '#f43f5e',
  },
  'sita-ramam': {
    bgTop: '#1d364d',
    bgMid: '#3a2216',
    bgBottom: '#070606',
    glow: '#eab308',
    accent: '#fef9c3',
    secondary: '#60a5fa',
  },
  'salaar-part-1-ceasefire': {
    bgTop: '#3b0909',
    bgMid: '#141212',
    bgBottom: '#040404',
    glow: '#e50914',
    accent: '#fca5a5',
    secondary: '#7f1d1d',
  },
  'hanu-man': {
    bgTop: '#7c2d12',
    bgMid: '#2a1308',
    bgBottom: '#070403',
    glow: '#f97316',
    accent: '#fef08a',
    secondary: '#ea580c',
  },
  'devara-part-1': {
    bgTop: '#5c0b14',
    bgMid: '#0b1e2d',
    bgBottom: '#040608',
    glow: '#e50914',
    accent: '#bae6fd',
    secondary: '#dc2626',
  },
  'lucky-baskhar': {
    bgTop: '#4a3208',
    bgMid: '#132419',
    bgBottom: '#050706',
    glow: '#eab308',
    accent: '#fef08a',
    secondary: '#10b981',
  },
  'pushpa-2-the-rule': {
    bgTop: '#7f0c0c',
    bgMid: '#13264d',
    bgBottom: '#060405',
    glow: '#ef4444',
    accent: '#fde047',
    secondary: '#38bdf8',
  },
  'sankranthiki-vasthunam': {
    bgTop: '#6b3b09',
    bgMid: '#1e3523',
    bgBottom: '#070705',
    glow: '#f59e0b',
    accent: '#fef08a',
    secondary: '#22c55e',
  },
  'they-call-him-og': {
    bgTop: '#6e070e',
    bgMid: '#18090c',
    bgBottom: '#040405',
    glow: '#e50914',
    accent: '#fecaca',
    secondary: '#991b1b',
  },
  'nuvvu-naaku-nachav': {
    bgTop: '#5c3c0e',
    bgMid: '#261b12',
    bgBottom: '#080605',
    glow: '#fbbf24',
    accent: '#fef3c7',
    secondary: '#f59e0b',
  },
  indra: {
    bgTop: '#6e1909',
    bgMid: '#2d0c08',
    bgBottom: '#070404',
    glow: '#f97316',
    accent: '#fde68a',
    secondary: '#e50914',
  },
  okkadu: {
    bgTop: '#662b0b',
    bgMid: '#241826',
    bgBottom: '#070507',
    glow: '#fb923c',
    accent: '#fef08a',
    secondary: '#e11d48',
  },
  bommarillu: {
    bgTop: '#5e3810',
    bgMid: '#2c1721',
    bgBottom: '#080506',
    glow: '#fbbf24',
    accent: '#fef9c3',
    secondary: '#f472b6',
  },
  arundhati: {
    bgTop: '#5c0713',
    bgMid: '#1c0b1d',
    bgBottom: '#050406',
    glow: '#e50914',
    accent: '#fde047',
    secondary: '#9333ea',
  },
  khaleja: {
    bgTop: '#693c08',
    bgMid: '#26180a',
    bgBottom: '#070604',
    glow: '#f59e0b',
    accent: '#fef08a',
    secondary: '#ea580c',
  },
  'gabbar-singh': {
    bgTop: '#780b10',
    bgMid: '#30140a',
    bgBottom: '#070404',
    glow: '#ef4444',
    accent: '#fde047',
    secondary: '#f97316',
  },
  'attarintiki-daredi': {
    bgTop: '#59370b',
    bgMid: '#1f1624',
    bgBottom: '#060507',
    glow: '#eab308',
    accent: '#fef08a',
    secondary: '#e50914',
  },
  fidaa: {
    bgTop: '#16452b',
    bgMid: '#3b2410',
    bgBottom: '#070605',
    glow: '#f59e0b',
    accent: '#fef08a',
    secondary: '#10b981',
  },
};

const DEFAULT_PALETTE: PosterPalette = {
  bgTop: '#4c080d',
  bgMid: '#140c10',
  bgBottom: '#050505',
  glow: '#e50914',
  accent: '#ffffff',
  secondary: '#991b1b',
};

const textureCache = new Map<string, THREE.CanvasTexture>();

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawFilmGrain(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.globalAlpha = 0.055;
  for (let i = 0; i < 600; i++) {
    const x = (i * 73) % w;
    const y = (i * 197 + Math.floor(i / 7) * 31) % h;
    const s = (i % 3) + 1;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();
}

function drawProceduralArtwork(
  ctx: CanvasRenderingContext2D,
  movie: Movie,
  palette: PosterPalette,
  w: number,
  h: number
) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, palette.bgTop);
  bg.addColorStop(0.55, palette.bgMid);
  bg.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const radial = ctx.createRadialGradient(w * 0.5, h * 0.36, 16, w * 0.5, h * 0.38, w * 0.85);
  radial.addColorStop(0, `${palette.glow}aa`);
  radial.addColorStop(0.45, `${palette.secondary}44`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  const beam = ctx.createLinearGradient(0, 0, w * 0.9, h * 0.7);
  beam.addColorStop(0, `${palette.accent}2b`);
  beam.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  beam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.68, 0);
  ctx.lineTo(w, h * 0.65);
  ctx.lineTo(w * 0.25, h * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = `${palette.accent}aa`;
  ctx.lineWidth = 2;

  const cx = w * 0.5;
  const cy = h * 0.4;

  switch (movie.motif) {
    case 'classical-rhythm': {
      for (let r = 46; r <= 176; r += 26) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = r === 98 ? palette.accent : `${palette.glow}77`;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(48, cy + 120);
      ctx.quadraticCurveTo(cx, cy + 30, w - 48, cy + 120);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
    case 'urban-kinetic':
    case 'noir-crosshair': {
      ctx.strokeStyle = '#E50914';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(36, h * 0.66);
      ctx.lineTo(w - 36, h * 0.16);
      ctx.stroke();

      ctx.strokeStyle = `${palette.accent}dd`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 118, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 155);
      ctx.lineTo(cx, cy + 155);
      ctx.moveTo(cx - 155, cy);
      ctx.lineTo(cx + 155, cy);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.stroke();
      break;
    }
    case 'warrior-crest':
    case 'craft-anvil': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 148);
      ctx.lineTo(cx + 132, cy);
      ctx.lineTo(cx, cy + 152);
      ctx.lineTo(cx - 132, cy);
      ctx.closePath();
      ctx.fillStyle = `${palette.glow}2e`;
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - 96);
      ctx.lineTo(cx + 84, cy);
      ctx.lineTo(cx, cy + 96);
      ctx.lineTo(cx - 84, cy);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.stroke();
      break;
    }
    case 'macro-wings': {
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.save();
      ctx.translate(cx - 64, cy - 10);
      ctx.rotate(-0.48);
      ctx.beginPath();
      ctx.ellipse(0, 0, 96, 42, 0, 0, Math.PI * 2);
      ctx.fillStyle = `${palette.glow}2c`;
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx + 64, cy - 10);
      ctx.rotate(0.48);
      ctx.beginPath();
      ctx.ellipse(0, 0, 96, 42, 0, 0, Math.PI * 2);
      ctx.fillStyle = `${palette.glow}2c`;
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#E50914';
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'biopic-spotlight': {
      const cone = ctx.createLinearGradient(cx, 60, cx, h * 0.72);
      cone.addColorStop(0, `${palette.accent}77`);
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx, 60);
      ctx.lineTo(w - 50, h * 0.72);
      ctx.lineTo(50, h * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy - 10, 98, 0, Math.PI * 2);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }
    case 'red-sandalwood': {
      for (let i = 0; i < 8; i++) {
        const x = 66 + i * 54;
        ctx.strokeStyle = i % 2 === 0 ? `${palette.glow}88` : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = i === 3 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(x, 86);
        ctx.lineTo(x - 24, h * 0.68);
        ctx.stroke();
      }
      ctx.strokeStyle = '#E50914';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(46, h * 0.56);
      ctx.lineTo(w - 46, h * 0.25);
      ctx.stroke();
      break;
    }
    default: {
      ctx.strokeStyle = `${palette.accent}99`;
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 110, w - 144, h * 0.48);
      ctx.beginPath();
      ctx.arc(cx, cy, 112, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawPosterTypography(
  ctx: CanvasRenderingContext2D,
  movie: Movie,
  palette: PosterPalette,
  w: number,
  h: number
) {
  const director = getDirectorBySlug(movie.directorSlug);

  const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  topScrim.addColorStop(0, 'rgba(5,5,5,0.84)');
  topScrim.addColorStop(1, 'rgba(5,5,5,0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, h * 0.24);

  const botScrim = ctx.createLinearGradient(0, h * 0.52, 0, h);
  botScrim.addColorStop(0, 'rgba(5,5,5,0)');
  botScrim.addColorStop(0.58, 'rgba(5,5,5,0.82)');
  botScrim.addColorStop(1, 'rgba(5,5,5,0.96)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, h * 0.52, w, h * 0.48);

  // Subtle top-left index and top-right year
  ctx.fillStyle = '#E5E5E5';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(`TFI // ${movie.index}`, 30, 28);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accent;
  ctx.fillText(String(movie.year), w - 30, 28);

  // Era micro-label above title
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E50914';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(movie.era.toUpperCase(), 30, h - 196);

  // Bold movie display title
  ctx.fillStyle = '#FFFFFF';
  const titleFontSize = movie.title.length > 16 ? 38 : 48;
  ctx.font = `800 ${titleFontSize}px "Inter Tight", sans-serif`;
  const lines = wrapText(ctx, movie.title.toUpperCase(), w - 60).slice(0, 2);
  let y = h - 170;
  for (const line of lines) {
    ctx.fillText(line, 30, y);
    y += titleFontSize * 1.02;
  }

  // Telugu script subtitle
  ctx.fillStyle = '#D4D4D4';
  ctx.font = '600 22px "Noto Serif Telugu", serif';
  ctx.fillText(movie.teluguTitle, 30, y + 6);

  // Bottom hairline & director credit
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(30, h - 58);
  ctx.lineTo(w - 30, h - 58);
  ctx.stroke();

  ctx.fillStyle = '#B0B0B0';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText(`DIR. ${(director?.name ?? 'TFI AUTEUR').toUpperCase()}`, 30, h - 42);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(movie.runtime.toUpperCase(), w - 30, h - 42);
  ctx.textAlign = 'left';

  drawFilmGrain(ctx, w, h);
}

function isWikimediaUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'wikimedia.org' ||
      host.endsWith('.wikimedia.org') ||
      host === 'wikipedia.org' ||
      host.endsWith('.wikipedia.org')
    );
  } catch {
    return false;
  }
}

function resolveWebGLPosterUrl(url: string): string {
  if (isWikimediaUrl(url)) {
    return `/api/image-proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

/**
 * Generates an immediate, vibrant, high-resolution THREE.CanvasTexture for a movie poster,
 * and progressively upgrades it with the movie's extracted Wikimedia or curated posterUrl
 * (routing Wikimedia URLs through /api/image-proxy?url=... with crossOrigin="anonymous").
 */
export function getPosterTexture(
  movie: Movie,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const cacheKey = `${movie.slug}::${movie.posterUrl ?? 'procedural'}`;
  const existing = textureCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const width = 512;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  const palette = PALETTES_BY_SLUG[movie.slug] ?? DEFAULT_PALETTE;

  if (ctx) {
    drawProceduralArtwork(ctx, movie, palette, width, height);
    drawPosterTypography(ctx, movie, palette, width, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  textureCache.set(cacheKey, texture);

  if (movie.posterUrl && ctx) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const isWikiPoster = isWikimediaUrl(movie.posterUrl);
    img.onload = () => {
      try {
        ctx.clearRect(0, 0, width, height);
        const crop = !isWikiPoster && movie.cropPosterMargin ? 0.085 : 0;
        const sx = img.naturalWidth * crop;
        const sy = img.naturalHeight * (crop * 0.5);
        const sw = img.naturalWidth * (1 - crop * 2);
        const sh = img.naturalHeight * (1 - crop);

        const srcAspect = sw / sh;
        const dstAspect = width / height;
        let drawX = sx;
        let drawY = sy;
        let drawW = sw;
        let drawH = sh;

        if (srcAspect > dstAspect) {
          drawW = sh * dstAspect;
          drawX = sx + (sw - drawW) * 0.5;
        } else {
          drawH = sw / dstAspect;
          drawY = sy + (sh - drawH) * 0.5;
        }

        ctx.drawImage(img, drawX, drawY, drawW, drawH, 0, 0, width, height);
        // For official Wikimedia film posters, preserve original poster art cleanly with subtle grain;
        // for curated local plates, stamp our editorial typography overlay.
        if (isWikiPoster) {
          drawFilmGrain(ctx, width, height);
        } else {
          drawPosterTypography(ctx, movie, palette, width, height);
        }
        texture.needsUpdate = true;
      } catch {
        // Fallback procedural CanvasTexture remains intact
      }
    };
    img.onerror = () => {
      // Keep vivid procedural CanvasTexture fallback
    };
    img.src = resolveWebGLPosterUrl(movie.posterUrl);
  }

  return texture;
}

/**
 * Generates a razor-sharp transparent CanvasTexture containing the edge-to-edge
 * split hero headline ("TELUGU" flush left, "CINEMA" flush right) so it can sit
 * physically at Z=0 inside the Three.js scene — letting background posters scroll
 * BEHIND the letters while foreground/hovered posters burst IN FRONT of them.
 */
export function createHeroWordmarkTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const width = 2048;
  const height = 384;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const draw = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 226px "Inter Tight", ui-sans-serif, system-ui, sans-serif';
    ctx.textBaseline = 'middle';

    // Slight dark outer shadow for crisp separation when cards glide behind
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;

    // Flush Left: TELUGU
    ctx.textAlign = 'left';
    ctx.fillText('TELUGU', 26, height * 0.52);

    // Flush Right: CINEMA
    ctx.textAlign = 'right';
    ctx.fillText('CINEMA', width - 26, height * 0.52);
  };

  draw();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  // Redraw once Google Font Inter Tight finishes loading
  if (typeof document !== 'undefined' && document.fonts) {
    document.fonts.ready.then(() => {
      draw();
      texture.needsUpdate = true;
    });
  }

  return texture;
}

export function disposeAllPosterTextures() {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}
