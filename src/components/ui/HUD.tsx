import { useEffect, useRef, useState } from 'react';
import {
  Car,
  Check,
  Clock,
  Coins,
  Flag,
  Gauge,
  HeartPulse,
  IndianRupee,
  Info,
  MapPin,
  Package,
  Pause,
  Swords,
  Target,
  TriangleAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audio } from '../../game/audio';
import { clearInput } from '../../game/input';
import { MISSIONS } from '../../game/missions';
import type { StepDef } from '../../game/missions';
import { useGame } from '../../game/store';
import type { Toast, ToastTone } from '../../game/store';
import { VEHICLE_BY_ID } from '../../game/vehicles';
import Minimap from './Minimap';
import ThemeToggle from './ThemeToggle';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/* ------------------------------------------------------------------ */
/* Vignette + damage flash                                             */
/* ------------------------------------------------------------------ */

const HudVignette = () => {
  const health = useGame((s) => s.health);
  const prev = useRef(health);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (health < prev.current) {
      setFlash(true);
      const id = window.setTimeout(() => setFlash(false), 190);
      prev.current = health;
      return () => window.clearTimeout(id);
    }
    prev.current = health;
    return undefined;
  }, [health]);

  const low = health <= 30;
  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(4,2,10,0.48)_100%)]" />
      {low && (
        <div className="animate-low-health pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_34%,rgba(255,20,55,0.52)_100%)]" />
      )}
      {flash && <div className="pointer-events-none absolute inset-0 bg-[#ff1f45]/20" />}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Top-left brand + mission tracker                                    */
/* ------------------------------------------------------------------ */

const StepIcon = ({ type }: { type: StepDef['type'] }) => {
  if (type === 'vehicle') return <Car size={15} />;
  if (type === 'checkpoints') return <Package size={15} />;
  if (type === 'defeat') return <Swords size={15} />;
  if (type === 'return') return <Flag size={15} />;
  return <Target size={15} />;
};

const MissionTimer = ({ time, total, current }: { time: number; total: number; current: number }) => {
  const timer = useGame((s) => s.mission.timer);
  const remaining = Math.max(0, timer ?? time);
  const pct = Math.max(0, Math.min(1, remaining / time));
  const urgent = remaining <= 15;
  return (
    <div className="mt-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
          <Clock size={12} className={urgent ? 'text-[#ff5a6a]' : 'text-[#62ecff]'} />
          Time left
        </span>
        <span
          className={`font-display text-[24px] leading-none tracking-[0.04em] ${
            urgent ? 'animate-soft-pulse text-[#ff5a6a]' : 'text-[#62ecff]'
          }`}
        >
          {Math.ceil(remaining)}s
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${
            urgent
              ? 'bg-gradient-to-r from-[#ff2e55] to-[#ff8a2f]'
              : 'bg-gradient-to-r from-[#62ecff] to-[#ffd23f]'
          }`}
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <div className="mt-1.5 flex gap-1">
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full ${
              i < current ? 'bg-[#8dffb0]' : i === current ? 'bg-[#62ecff]' : 'bg-white/12'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

const MissionTracker = () => {
  const mission = useGame((s) => s.mission);
  const objective = useGame((s) => s.objective);

  if (mission.index >= MISSIONS.length) {
    return (
      <div className="hud-panel w-[336px] rounded-xl p-3.5">
        <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#8dffb0]">
          All chapters complete
        </div>
        <div className="mt-1 font-display text-[30px] leading-none tracking-[0.03em] text-[#fff6e8]">
          King of Pune
        </div>
        <p className="mt-1.5 text-[12.5px] leading-snug text-white/58">
          The city answers to you now. Keep cruising, collect the rest of the street cash, and enjoy
          the view from the top.
        </p>
      </div>
    );
  }

  const def = MISSIONS[mission.index];
  const step = def.steps[mission.step];

  return (
    <div className="hud-panel w-[336px] rounded-xl p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#ffd23f]">
          Chapter {mission.index + 1} / {MISSIONS.length}
        </span>
        <div className="flex gap-1">
          {def.steps.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i < mission.step
                  ? 'w-4 bg-[#8dffb0]'
                  : i === mission.step
                    ? 'w-6 bg-[#ffd23f]'
                    : 'w-4 bg-white/15'
              }`}
            />
          ))}
        </div>
      </div>
      <div className="mt-1 font-display text-[31px] leading-none tracking-[0.03em] text-[#fff6e8]">
        {def.title}
      </div>
      <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-white/52">{def.brief}</p>
      <div className="my-2.5 h-px bg-gradient-to-r from-white/18 via-white/8 to-transparent" />

      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#ffd23f]/14 text-[#ffd23f]">
          <StepIcon type={step.type} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold leading-snug text-[#fff3df]">{step.text}</div>

          {step.type === 'checkpoints' && (
            <>
              {objective && (
                <div className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.15em] text-[#62ecff]">
                  Next: {objective.label}
                </div>
              )}
              <MissionTimer
                time={step.time}
                total={step.targets.length}
                current={mission.checkpoint}
              />
            </>
          )}

          {step.type === 'defeat' && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
                <span>Crew taken down</span>
                <span className="font-display text-[21px] leading-none tracking-[0.04em] text-[#ff8a8f]">
                  {Math.min(mission.kills, step.count)} / {step.count}
                </span>
              </div>
              <div className="mt-1.5 flex gap-1">
                {Array.from({ length: step.count }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full ${
                      i < mission.kills ? 'bg-[#ff5a6a]' : 'bg-white/12'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {step.type === 'vehicle' && (
            <div className="mt-1.5 text-[10.5px] font-bold uppercase tracking-[0.15em] text-[#62ecff]">
              Follow the cyan marker to a parked car
            </div>
          )}
          {step.type === 'return' && step.onFoot && mission.timer === null && (
            <div className="mt-1.5 text-[10.5px] font-bold uppercase tracking-[0.15em] text-[#8dffb0]">
              Step out of the car to check in
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const HudLeft = () => {
  const district = useGame((s) => s.district);
  return (
    <div className="absolute left-5 top-5 flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="emblem-sm">PC</div>
        <div>
          <div className="font-display text-[23px] leading-none tracking-[0.06em] text-[#fff6e8] [text-shadow:0_2px_12px_rgba(0,0,0,0.7)]">
            PUNE CITY <span className="text-[#ffd23f]">:</span> UNDERWORLD
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#ffe2bd] [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
            <MapPin size={12} className="text-[#ff9a3c]" />
            {district}
          </div>
        </div>
      </div>
      <MissionTracker />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Top-right cash, health and game buttons                             */
/* ------------------------------------------------------------------ */

const HudRight = () => {
  const cash = useGame((s) => s.cash);
  const health = useGame((s) => s.health);
  const maxHealth = useGame((s) => s.maxHealth);
  const muted = useGame((s) => s.muted);
  const toggleMute = useGame((s) => s.toggleMute);
  const pct = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const low = health <= 30;

  return (
    <div className="absolute right-5 top-5 flex flex-col items-end gap-2.5">
      <div className="hud-panel flex items-center gap-3 rounded-xl py-2.5 pl-4 pr-3">
        <div className="text-right">
          <div className="text-[9.5px] font-bold uppercase tracking-[0.24em] text-white/42">
            Cash in hand
          </div>
          <div className="font-display text-[33px] leading-none tracking-[0.02em] text-[#8dffb0] [text-shadow:0_0_22px_rgba(141,255,176,0.25)]">
            {inr(cash)}
          </div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#8dffb0]/12 text-[#8dffb0]">
          <IndianRupee size={17} />
        </div>
      </div>

      <div className="hud-panel w-[242px] rounded-xl px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/55">
            <HeartPulse
              size={13}
              className={low ? 'animate-soft-pulse text-[#ff5a6a]' : 'text-[#ff7a8f]'}
            />
            Ajaz • 28
          </span>
          <span
            className={`text-[11px] font-bold tracking-[0.08em] ${
              low ? 'text-[#ff6b7a]' : 'text-white/72'
            }`}
          >
            {Math.ceil(health)} / {maxHealth}
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-[width] duration-200 ease-out ${
              low
                ? 'bg-gradient-to-r from-[#ff2e55] to-[#ff8a2f]'
                : 'bg-gradient-to-r from-[#ff4d6d] via-[#ff8a3c] to-[#ffd23f]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          className="icon-btn"
          aria-label="Pause game"
          title="Pause (Esc)"
          onClick={() => {
            audio.play('click');
            clearInput();
            useGame.getState().pause();
          }}
        >
          <Pause size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          title={muted ? 'Unmute sound' : 'Mute sound'}
          onClick={toggleMute}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
        <ThemeToggle variant="icon" />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

const TOAST_STYLES: Record<
  ToastTone,
  { icon: typeof Info; text: string; border: string; iconBg: string; iconColor: string }
> = {
  info: { icon: Info, text: 'text-[#9fe9ff]', border: 'border-[#62ecff]/30', iconBg: 'bg-[#62ecff]/14', iconColor: 'text-[#62ecff]' },
  success: { icon: Check, text: 'text-[#ffd88a]', border: 'border-[#8dffb0]/30', iconBg: 'bg-[#8dffb0]/14', iconColor: 'text-[#8dffb0]' },
  danger: { icon: TriangleAlert, text: 'text-[#ff8a8f]', border: 'border-[#ff4d5e]/35', iconBg: 'bg-[#ff4d5e]/16', iconColor: 'text-[#ff6b7a]' },
  cash: { icon: Coins, text: 'text-[#8dffb0]', border: 'border-[#8dffb0]/35', iconBg: 'bg-[#8dffb0]/14', iconColor: 'text-[#8dffb0]' },
};

const ToastCard = ({ toast }: { toast: Toast }) => {
  const style = TOAST_STYLES[toast.tone];
  const Icon = style.icon;
  return (
    <div className={`hud-panel animate-toast-in flex w-full items-start gap-3 rounded-xl px-3.5 py-2.5 ${style.border}`}>
      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconColor}`}>
        <Icon size={15} />
      </div>
      <div className="min-w-0 flex-1">
        {toast.title && (
          <div className={`font-display text-[19px] leading-none tracking-[0.05em] ${style.text}`}>
            {toast.title}
          </div>
        )}
        <div className={`text-[12.5px] font-medium leading-snug text-white/76 ${toast.title ? 'mt-1' : ''}`}>
          {toast.text}
        </div>
      </div>
    </div>
  );
};

const Toasts = () => {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="pointer-events-none absolute left-1/2 top-5 flex w-[min(440px,42vw)] -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} />
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Bottom-left controls legend                                         */
/* ------------------------------------------------------------------ */

const ControlsHint = () => {
  const inVehicle = useGame((s) => s.inVehicle);
  return (
    <div className="absolute bottom-5 left-5">
      <div className="hud-panel flex max-w-[520px] flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl px-3.5 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">
        {inVehicle ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="kbd">W</span>
              <span className="kbd">S</span>
              Drive
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">A</span>
              <span className="kbd">D</span>
              Steer
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Space</span>
              Handbrake
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd !border-[#ffd23f]/50 !text-[#ffe38a]">E</span>
              Exit
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Mouse</span>
              Look
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">T</span>
              Day / Night
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Esc</span>
              Pause
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1.5">
              <span className="kbd">W</span>
              <span className="kbd">A</span>
              <span className="kbd">S</span>
              <span className="kbd">D</span>
              Move
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Shift</span>
              Sprint
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Space</span>
              Jump
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd !border-[#ffd23f]/50 !text-[#ffe38a]">E</span>
              Vehicle
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">F</span>
              Strike
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Mouse</span>
              Look
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">T</span>
              Day / Night
            </span>
            <span className="flex items-center gap-1.5">
              <span className="kbd">Esc</span>
              Pause
            </span>
          </>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Bottom-centre prompt + speedometer                                  */
/* ------------------------------------------------------------------ */

const Speedometer = () => {
  const speed = useGame((s) => s.speedKmh);
  const vehicleId = useGame((s) => s.inVehicle);
  const def = vehicleId ? VEHICLE_BY_ID[vehicleId] : null;
  if (!def) return null;
  return (
    <div className="hud-panel flex items-end gap-3 rounded-xl px-4 py-2">
      <Gauge size={19} className="mb-1.5 text-[#62ecff]" />
      <div className="min-w-[62px] text-right font-display text-[42px] leading-[0.78] tracking-[0.02em] text-[#fff6e8] tabular-nums">
        {String(speed).padStart(3, '0')}
      </div>
      <div className="mb-0.5">
        <div className="text-[8.5px] font-bold uppercase tracking-[0.22em] text-white/42">km/h</div>
        <div className="font-display text-[18px] leading-none tracking-[0.05em] text-[#62ecff]">
          {def.name}
        </div>
      </div>
    </div>
  );
};

const CenterPrompts = () => {
  const prompt = useGame((s) => s.prompt);
  const inVehicle = useGame((s) => s.inVehicle);
  const fightActive = useGame((s) => s.mission.index === 2 && s.mission.step === 1);

  return (
    <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      {inVehicle && <Speedometer />}
      {prompt ? (
        <div className="hud-panel animate-toast-in flex items-center gap-2.5 rounded-xl border-[#ffd23f]/30 px-4 py-2">
          <span className="kbd !border-[#ffd23f]/60 !bg-[#ffd23f]/15 !text-[#ffe38a]">E</span>
          <span className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-white/90">
            {prompt}
          </span>
        </div>
      ) : fightActive && !inVehicle ? (
        <div className="hud-panel animate-hint-bob flex items-center gap-2.5 rounded-xl border-[#ff4d5e]/45 px-4 py-2">
          <span className="kbd !border-[#ff4d5e]/65 !bg-[#ff4d5e]/20 !text-[#ffd7d9]">F</span>
          <span className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#ffd7d9]">
            Strike
          </span>
        </div>
      ) : null}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* HUD root                                                            */
/* ------------------------------------------------------------------ */

export const HUD = () => (
  <div className="pointer-events-none absolute inset-0 z-30 select-none overflow-hidden">
    <HudVignette />
    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />

    <HudLeft />
    <HudRight />
    <Toasts />
    <ControlsHint />
    <CenterPrompts />

    <div className="absolute bottom-5 right-5">
      <Minimap />
    </div>
  </div>
);

export default HUD;
