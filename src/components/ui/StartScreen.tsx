import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Car,
  Eye,
  Flame,
  MapPin,
  Play,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audio } from '../../game/audio';
import { clearInput } from '../../game/input';
import { useGame } from '../../game/store';
import CharacterShowcase from './CharacterShowcase';
import ThemeToggle from './ThemeToggle';

const StartScreen = () => {
  const startRun = useGame((s) => s.startRun);
  const muted = useGame((s) => s.muted);
  const toggleMute = useGame((s) => s.toggleMute);
  const theme = useGame((s) => s.theme);
  const day = theme === 'day';
  const startedRef = useRef(false);

  const handleStart = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    audio.init();
    audio.play('click');
    clearInput();
    startRun();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Enter') return;
      const active = document.activeElement as HTMLElement | null;
      if (active && active.tagName === 'BUTTON') return;
      e.preventDefault();
      handleStart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="absolute inset-0 z-30 overflow-y-auto overflow-x-hidden">
      {/* Left-weighted cinematic vignette so the city remains visible on the right.
          It also adapts: daytime lets more of the blue sky and skyline through. */}
      <div
        className={`absolute inset-0 transition-[background] duration-700 ${
          day
            ? 'bg-[linear-gradient(90deg,rgba(4,8,24,0.94)_0%,rgba(5,11,30,0.82)_32%,rgba(6,14,36,0.3)_58%,rgba(5,10,26,0.48)_100%)]'
            : 'bg-[linear-gradient(90deg,rgba(7,4,14,0.97)_0%,rgba(7,4,14,0.92)_32%,rgba(7,4,14,0.62)_58%,rgba(7,4,14,0.78)_100%)]'
        }`}
      />
      <div
        className={`absolute inset-0 transition-[background] duration-700 ${
          day
            ? 'bg-[radial-gradient(ellipse_at_78%_42%,rgba(255,214,140,0.16),transparent_55%)]'
            : 'bg-[radial-gradient(ellipse_at_78%_42%,rgba(255,110,45,0.2),transparent_52%)]'
        }`}
      />
      <div
        className={`absolute inset-x-0 top-0 h-32 bg-gradient-to-b to-transparent ${
          day ? 'from-[#050b1c]/80' : 'from-[#06030d]/90'
        }`}
      />
      <div
        className={`absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t to-transparent ${
          day ? 'from-[#050b1c]/92' : 'from-[#06030d]/95'
        }`}
      />

      {/* oversized Devanagari watermark for a sense of place */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-10 select-none text-[30rem] leading-none text-white/[0.022]"
        style={{
          fontFamily: '"Bebas Neue", "Nirmala UI", "Devanagari Sangam MN", "Kohinoor Devanagari", sans-serif',
          fontWeight: 700,
        }}
      >
        पुणे
      </div>
      {/* diagonal hazard stripe accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-[38%] h-3 w-[46vw] -rotate-[14deg] bg-[repeating-linear-gradient(90deg,rgba(255,210,63,0.55)_0_18px,transparent_18px_34px)] opacity-40"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-[40%] h-1.5 w-[42vw] -rotate-[14deg] bg-[repeating-linear-gradient(90deg,rgba(255,46,136,0.5)_0_12px,transparent_12px_28px)] opacity-35"
      />

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[1560px] flex-col px-[4.5vw] pb-6 pt-6">
        {/* ---------------------------------- top bar --------------------------------- */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="emblem">PC</div>
            <div>
              <div className="font-display text-[21px] leading-none tracking-[0.07em] text-[#fff7e8]">
                PUNE CITY <span className="text-[#ffd23f]">:</span> UNDERWORLD
              </div>
              <div className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.3em] text-white/45">
                An original open-world crime saga
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-white/50 xl:flex">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8dffb0] shadow-[0_0_10px_#8dffb0]" />
                Desktop browser
              </span>
              <span className="h-1 w-1 rounded-full bg-white/25" />
              <span>Free to play</span>
              <span className="h-1 w-1 rounded-full bg-white/25" />
              <span>No install</span>
            </div>
            <ThemeToggle />
            <button
              type="button"
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              title={muted ? 'Unmute sound' : 'Mute sound'}
              className="icon-btn"
              onClick={() => {
                audio.init();
                toggleMute();
              }}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </header>

        {/* ---------------------------------- hero --------------------------------- */}
        <div className="grid flex-1 grid-cols-1 items-center gap-8 py-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(330px,0.8fr)]">
          <div className="min-w-0">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#ffd23f]/35 bg-[#ffd23f]/10 px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd23f]">
              <Sparkles size={12} />
              GTA-inspired • 100% original world, assets &amp; code
            </div>

            <h1 className="font-display uppercase">
              <span className="block text-[clamp(4.2rem,8.6vw,8.8rem)] leading-[0.8] tracking-[0.01em] text-[#fbf5e8] [text-shadow:0_7px_0_rgba(0,0,0,0.4),0_0_50px_rgba(255,200,120,0.14)]">
                Pune City <span className="text-[#ffd23f]">:</span>
              </span>
              <span className="title-underworld block bg-gradient-to-r from-[#ffd23f] via-[#ff8a2f] to-[#ff2e88] bg-clip-text text-[clamp(4.5rem,9.4vw,9.8rem)] leading-[0.82] tracking-[0.01em] text-transparent">
                Underworld
              </span>
            </h1>

            <p className="mt-4 font-display text-[clamp(1.3rem,2.15vw,2.05rem)] uppercase leading-none tracking-[0.13em] text-[#ffe9c9]">
              Rule the streets, <span className="text-[#ffd23f]">Own the city</span>
            </p>

            <p className="mt-3.5 max-w-[590px] text-[14.5px] font-medium leading-relaxed text-white/62">
              Ajaz is back in Pune with a black jacket, white sleeves, rectangular specs, and a point
              to prove. Collect hafta across Deccan, move a consignment through four police-heavy
              drops, then take Janta Maidan from Ravan's crew. Three chapters, one city, no rules
              but yours.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button type="button" className="btn-primary" onClick={handleStart}>
                <Play size={21} fill="currentColor" />
                Start the rise
                <ArrowRight size={19} />
              </button>
              <div className="text-[10.5px] font-semibold uppercase leading-relaxed tracking-[0.2em] text-white/42">
                Keyboard + mouse
                <br />
                <span className="text-white/70">~2 min story • then free roam</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/45">
              <span className="flex items-center gap-1.5">
                <MapPin size={13} className="text-[#ff8a2f]" />
                Pune, Maharashtra
              </span>
              <span className="flex items-center gap-1.5">
                <Car size={13} className="text-[#62ecff]" />
                12 drivable cars &amp; autos
              </span>
              <span className="flex items-center gap-1.5">
                <Swords size={13} className="text-[#ff6f8f]" />
                3 chapters to rule
              </span>
              <span className="flex items-center gap-1.5">
                <Flame size={13} className="text-[#ffd23f]" />
                Playable in one sitting
              </span>
            </div>
          </div>

          {/* dossier card */}
          <aside className="hidden w-full max-w-[390px] rotate-[0.7deg] justify-self-end lg:block">
            <div className="hud-panel rounded-2xl p-3.5">
              <div className="mb-2.5 flex items-center justify-between px-0.5">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.26em] text-[#ffd23f]">
                  Dossier // 001
                </span>
                <span className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/40">
                  <Eye size={12} /> Wanted: too stylish
                </span>
              </div>
              <CharacterShowcase />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="dossier-chip">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffd23f]" />
                  Black jacket
                </div>
                <div className="dossier-chip">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-white" />
                  White sleeves
                </div>
                <div className="dossier-chip">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffd23f]" />
                  Yellow sleeve stripe
                </div>
                <div className="dossier-chip">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#62ecff]" />
                  Rectangular specs
                </div>
                <div className="dossier-chip">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-white/70" />
                  Black trousers
                </div>
                <div className="dossier-chip">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-white/40" />
                  Black sneakers
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between px-0.5 text-[9.5px] font-semibold uppercase tracking-[0.17em] text-white/38">
                <span className="flex items-center gap-1.5">
                  <Shield size={11} /> Original character
                </span>
                <span>No Rockstar assets</span>
              </div>
            </div>
          </aside>
        </div>

        {/* ---------------------------------- footer --------------------------------- */}
        <footer className="flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-4 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-white/45 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="flex items-center gap-1.5">
              <span className="kbd">W</span>
              <span className="kbd">A</span>
              <span className="kbd">S</span>
              <span className="kbd">D</span>
              Move
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Shift</span> Sprint
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Space</span> Jump
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">E</span> Enter / exit vehicle
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">F</span> Strike
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Drag</span> Look
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">T</span> Day / Night
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Esc</span> Pause
            </span>
          </div>
          <div className="text-[9.5px] tracking-[0.2em] text-white/30">
            React Three Fiber • Rapier • Zustand • Three.js
          </div>
        </footer>
      </div>
    </div>
  );
};

export default StartScreen;
