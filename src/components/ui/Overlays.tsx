import {
  Coins,
  Crown,
  HeartPulse,
  Play,
  RotateCcw,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import { audio } from '../../game/audio';
import { clearInput } from '../../game/input';
import { useGame } from '../../game/store';
import ThemeToggle from './ThemeToggle';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/* ------------------------------------------------------------------ */
/* Paused                                                              */
/* ------------------------------------------------------------------ */

const PauseOverlay = () => {
  const cash = useGame((s) => s.cash);
  const district = useGame((s) => s.district);
  const mission = useGame((s) => s.mission);
  const resume = useGame((s) => s.resume);
  const restartRun = useGame((s) => s.restartRun);

  return (
    <div className="animate-fade-in absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#06040d]/70 p-6 backdrop-blur-md">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <div className="animate-rise-in w-full max-w-[760px] text-center">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.34em] text-[#ffd23f]">
          Game paused
        </div>
        <h2 className="mt-1 font-display text-[clamp(5rem,12vw,9.5rem)] uppercase leading-[0.8] tracking-[0.02em] text-[#fbf5e8] [text-shadow:0_6px_0_rgba(0,0,0,0.4),0_0_50px_rgba(255,160,90,0.16)]">
          Paused
        </h2>
        <p className="mt-2 text-[13px] font-semibold uppercase tracking-[0.24em] text-white/50">
          The city waits. Ajaz doesn't.
        </p>

        <div className="mx-auto mt-6 grid max-w-[560px] grid-cols-3 gap-2.5">
          <div className="hud-panel rounded-xl px-3 py-2.5">
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">Cash</div>
            <div className="mt-0.5 font-display text-[25px] leading-none text-[#8dffb0]">{inr(cash)}</div>
          </div>
          <div className="hud-panel rounded-xl px-3 py-2.5">
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">Chapter</div>
            <div className="mt-0.5 font-display text-[25px] leading-none text-[#ffd23f]">
              {Math.min(mission.index + 1, 3)} / 3
            </div>
          </div>
          <div className="hud-panel rounded-xl px-3 py-2.5">
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/40">Location</div>
            <div className="mt-1 truncate text-[12.5px] font-bold uppercase tracking-[0.08em] text-white/80">
              {district}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              audio.play('click');
              clearInput();
              resume();
            }}
          >
            <Play size={19} fill="currentColor" />
            Resume the rise
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              audio.play('click');
              restartRun();
            }}
          >
            <RotateCcw size={15} />
            Restart run
          </button>
        </div>

        <div className="mx-auto mt-6 flex max-w-[650px] flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">
          <span className="flex items-center gap-1.5">
            <span className="kbd">W</span>
            <span className="kbd">A</span>
            <span className="kbd">S</span>
            <span className="kbd">D</span>
            Move / drive
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">Shift</span> Sprint
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">Space</span> Jump / handbrake
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">E</span> Vehicle
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">F</span> Strike
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">Mouse</span> Drag to look
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">T</span> Day / Night
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">Esc</span> Resume
          </span>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Wasted                                                              */
/* ------------------------------------------------------------------ */

const WastedOverlay = () => {
  const cash = useGame((s) => s.cash);
  const respawn = useGame((s) => s.respawn);
  const restartRun = useGame((s) => s.restartRun);
  const bill = Math.min(2000, cash);

  return (
    <div className="animate-fade-in absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_center,rgba(86,10,28,0.7),rgba(5,2,10,0.95))] p-6 backdrop-blur-[3px]">
      <div className="animate-rise-in w-full max-w-[820px] text-center">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.34em] text-[#ff8a8f]">
          Flatlined in Pune
        </div>
        <h2 className="mt-1 bg-gradient-to-b from-[#ffd0d0] via-[#ff3b55] to-[#7a0c24] bg-clip-text font-display text-[clamp(6rem,16vw,13rem)] uppercase leading-[0.8] tracking-[0.02em] text-transparent [filter:drop-shadow(0_7px_0_rgba(0,0,0,0.45))_drop-shadow(0_0_38px_rgba(255,30,60,0.35))]">
          Wasted
        </h2>
        <p className="mx-auto mt-3 max-w-[480px] text-[14px] font-medium leading-relaxed text-white/62">
          The streets don't forgive. But the mission isn't over — the clinic patches you up and
          drops you back at Shaniwar Plaza with your chapter progress intact.
        </p>

        <div className="mx-auto mt-4 inline-flex items-center gap-2.5 rounded-full border border-[#ff4d5e]/30 bg-[#ff4d5e]/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffc0c5]">
          <HeartPulse size={14} className="text-[#ff6b7a]" />
          Clinic bill −{inr(bill)}
          <span className="h-1 w-1 rounded-full bg-white/25" />
          Chapter progress kept
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              audio.init();
              audio.play('click');
              clearInput();
              respawn();
            }}
          >
            <HeartPulse size={19} />
            Patch up &amp; return
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              audio.play('click');
              restartRun();
            }}
          >
            <RotateCcw size={15} />
            Restart run
          </button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Victory                                                             */
/* ------------------------------------------------------------------ */

const VictoryOverlay = () => {
  const cash = useGame((s) => s.cash);
  const stats = useGame((s) => s.stats);
  const setPhase = useGame((s) => s.setPhase);
  const restartRun = useGame((s) => s.restartRun);

  const cards = [
    { label: 'Total cash', value: inr(cash), icon: Coins, color: 'text-[#8dffb0]' },
    { label: 'Chapters ruled', value: '3 / 3', icon: Trophy, color: 'text-[#ffd23f]' },
    { label: 'Crew dropped', value: String(stats.enemiesDown), icon: Swords, color: 'text-[#ff8a8f]' },
    { label: 'Street finds', value: String(stats.pickupsFound), icon: Target, color: 'text-[#62ecff]' },
  ];

  return (
    <div className="animate-fade-in absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_50%_28%,rgba(255,170,45,0.24),rgba(7,4,14,0.93)_62%)] p-6 backdrop-blur-[3px]">
      <div className="animate-rise-in w-full max-w-[900px] text-center">
        <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.34em] text-[#ffd23f]">
          <Crown size={15} />
          The city is yours
        </div>
        <h2 className="mt-2 font-display uppercase leading-[0.8] tracking-[0.01em]">
          <span className="block bg-gradient-to-b from-[#fff6d8] via-[#ffd23f] to-[#ff8a2f] bg-clip-text text-[clamp(4.2rem,11vw,9.5rem)] text-transparent [filter:drop-shadow(0_7px_0_rgba(0,0,0,0.4))_drop-shadow(0_0_42px_rgba(255,180,60,0.32))]">
            Underworld
          </span>
          <span className="-mt-1 block bg-gradient-to-b from-[#fff6e8] via-[#ffb36b] to-[#ff2e88] bg-clip-text text-[clamp(3.2rem,8.4vw,7rem)] text-transparent [filter:drop-shadow(0_4px_0_rgba(0,0,0,0.35))]">
            King
          </span>
        </h2>
        <p className="mt-4 font-display text-[clamp(1.2rem,2vw,1.65rem)] uppercase tracking-[0.2em] text-[#ffe9c9]">
          Rule the streets. <span className="text-[#ffd23f]">Own the city.</span>
        </p>
        <p className="mx-auto mt-3 max-w-[590px] text-[14px] font-medium leading-relaxed text-white/60">
          Kale's dues are collected, the consignment landed, and Ravan's crew is off Janta Maidan.
          Your saffron-and-ink flag is flying over the dirt. Pune knows the name Ajaz.
        </p>

        <div className="mx-auto mt-6 grid max-w-[740px] grid-cols-2 gap-3 md:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="hud-panel rounded-xl px-4 py-3.5">
              <c.icon size={18} className={`mx-auto ${c.color}`} />
              <div className={`mt-1.5 font-display text-[29px] leading-none tracking-[0.03em] ${c.color}`}>
                {c.value}
              </div>
              <div className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/42">
                {c.label}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              audio.play('click');
              clearInput();
              useGame.setState({ health: 100 });
              setPhase('playing');
              useGame
                .getState()
                .pushToast(
                  'FREE ROAM UNLOCKED',
                  'The city is yours, Ajaz. Collect the remaining street cash or just go for a drive.',
                  'success',
                  5000,
                );
            }}
          >
            <Crown size={20} />
            Keep ruling
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              audio.play('click');
              restartRun();
            }}
          >
            <RotateCcw size={15} />
            Restart run
          </button>
        </div>

        <div className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/32">
          Story mode complete • Free roam continues • {stats.punches} punches thrown
        </div>
      </div>
    </div>
  );
};

export const Overlays = () => {
  const phase = useGame((s) => s.phase);
  if (phase === 'paused') return <PauseOverlay />;
  if (phase === 'wasted') return <WastedOverlay />;
  if (phase === 'victory') return <VictoryOverlay />;
  return null;
};

export default Overlays;
