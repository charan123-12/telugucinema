import { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { ARCHIVE_IMAGES } from '../data/tfiData';

interface ScoreTrack {
  id: string;
  film: string;
  title: string;
  composer: string;
  thumb: string;
  cropMargin?: boolean;
  rootHz: number;
  fifthHz: number;
  thirdHz: number;
  pulseBpm: number;
}

const TRACKS: ScoreTrack[] = [
  {
    id: 'rrr-score',
    film: 'RRR',
    title: 'Naatu Naatu / Dheevara — BGM Preview',
    composer: 'M.M. Keeravaani Motif',
    thumb: ARCHIVE_IMAGES.rrr,
    rootHz: 73.42, // D2
    fifthHz: 110.0, // A2
    thirdHz: 174.61, // F3
    pulseBpm: 96,
  },
  {
    id: 'baahubali-score',
    film: 'Baahubali',
    title: 'Mahishmati — Epic Choir Drone',
    composer: 'Symphonic Synth Suite',
    thumb: ARCHIVE_IMAGES.baahubali,
    cropMargin: true,
    rootHz: 65.41, // C2
    fifthHz: 98.0, // G2
    thirdHz: 155.56, // Eb3
    pulseBpm: 72,
  },
  {
    id: 'mayabazar-score',
    film: 'Mayabazar',
    title: 'Lahiri — Silver Moonlight Pad',
    composer: 'Golden Era Ambient',
    thumb: ARCHIVE_IMAGES.mayabazar,
    rootHz: 82.41, // E2
    fifthHz: 123.47, // B2
    thirdHz: 207.65, // G#3
    pulseBpm: 62,
  },
];

interface AudioEngine {
  ctx: AudioContext;
  masterGain: GainNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
}

export function AudioWidget() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const engineRef = useRef<AudioEngine | null>(null);

  const track = TRACKS[trackIndex];

  const stopEngine = () => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      const now = engine.ctx.currentTime;
      engine.masterGain.gain.cancelScheduledValues(now);
      engine.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
      const oldEngine = engine;
      window.setTimeout(() => {
        oldEngine.oscillators.forEach((osc) => {
          try {
            osc.stop();
          } catch {
            // already stopped
          }
        });
        try {
          oldEngine.lfo.stop();
        } catch {
          // already stopped
        }
        oldEngine.ctx.close().catch(() => {});
      }, 280);
    } catch {
      // ignore audio context cleanup error
    }
    engineRef.current = null;
  };

  const startEngine = (selectedTrack: ScoreTrack) => {
    stopEngine();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.65);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(460, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    // Subtle cinematic breathing LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(selectedTrack.pulseBpm / 240, ctx.currentTime);
    lfoGain.gain.setValueAtTime(160, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    const freqs: Array<{ hz: number; type: OscillatorType; detune: number; vol: number }> = [
      { hz: selectedTrack.rootHz, type: 'sawtooth', detune: -6, vol: 0.35 },
      { hz: selectedTrack.rootHz * 2, type: 'triangle', detune: 5, vol: 0.25 },
      { hz: selectedTrack.fifthHz, type: 'sine', detune: 3, vol: 0.25 },
      { hz: selectedTrack.thirdHz, type: 'sine', detune: -4, vol: 0.16 },
    ];

    const oscillators = freqs.map((cfg) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cfg.type;
      osc.frequency.setValueAtTime(cfg.hz, ctx.currentTime);
      osc.detune.setValueAtTime(cfg.detune, ctx.currentTime);
      gain.gain.setValueAtTime(cfg.vol, ctx.currentTime);
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
      return osc;
    });

    engineRef.current = { ctx, masterGain, oscillators, lfo };
  };

  useEffect(() => {
    return () => {
      stopEngine();
    };
  }, []);

  const togglePlay = () => {
    if (isPlaying) {
      stopEngine();
      setIsPlaying(false);
    } else {
      startEngine(track);
      setIsPlaying(true);
    }
  };

  const nextTrack = () => {
    const next = (trackIndex + 1) % TRACKS.length;
    setTrackIndex(next);
    if (isPlaying) {
      startEngine(TRACKS[next]);
    }
  };

  return (
    <div
      className="fixed bottom-5 left-5 z-40 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-full border border-[#262626] bg-[#0A0A0A]/94 py-2 pr-3 pl-2 shadow-2xl"
      role="region"
      aria-label="Archive soundtrack preview player"
    >
      {/* Film Thumbnail */}
      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#2A2A2A] bg-[#141414]">
        <img
          src={track.thumb}
          alt={`${track.film} soundtrack cover`}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${track.cropMargin ? 'scale-[1.2]' : ''}`}
        />
      </div>

      {/* Track Info */}
      <div className="min-w-0 pr-1">
        <p className="max-w-[180px] truncate text-xs font-semibold text-white sm:max-w-[235px]">
          {track.title}
        </p>
        <p className="truncate text-[10px] tracking-[0.1em] text-[#888888] tabular-mono">
          {track.film.toUpperCase()} · {isPlaying ? 'PLAYING' : 'PREVIEW'}
        </p>
      </div>

      {/* Equalizer Wave */}
      <div className="hidden items-end gap-[2px] px-1 sm:flex" aria-hidden="true">
        {[0, 1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={[
              'w-[2px] bg-[#E50914] transition-all duration-200',
              isPlaying ? 'tfi-eq-bar' : 'h-1.5 opacity-40',
            ].join(' ')}
            style={
              isPlaying
                ? {
                    animationDelay: `${bar * 0.14}s`,
                    height: `${8 + (bar % 3) * 4}px`,
                  }
                : undefined
            }
          />
        ))}
      </div>

      {/* Next Track */}
      <button
        type="button"
        onClick={nextTrack}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#242424] bg-[#111111] text-[#9A9A9A] transition-colors hover:border-[#444444] hover:text-white cursor-pointer"
        aria-label="Next soundtrack motif"
      >
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      {/* Play / Pause Button */}
      <button
        type="button"
        onClick={togglePlay}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E50914] text-white transition-colors hover:bg-[#ff1924] cursor-pointer"
        aria-label={isPlaying ? 'Pause soundtrack preview' : 'Play soundtrack preview'}
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        )}
      </button>
    </div>
  );
}
