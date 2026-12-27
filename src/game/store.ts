import { create } from 'zustand';
import { PICKUPS } from './city';
import { audio } from './audio';
import {
  readStoredTheme,
  storeTheme,
  type ThemeName,
} from './themes';
import {
  MISSIONS,
  missionEntry,
  missionNumber,
  type MissionState,
  type Objective,
} from './missions';

export type Phase = 'menu' | 'playing' | 'paused' | 'wasted' | 'victory';
export type ToastTone = 'info' | 'success' | 'danger' | 'cash';

export interface Toast {
  id: number;
  title: string | null;
  text: string;
  tone: ToastTone;
}

export interface RunStats {
  missionsDone: number;
  enemiesDown: number;
  pickupsFound: number;
  punches: number;
}

export interface GameState {
  phase: Phase;
  cash: number;
  health: number;
  maxHealth: number;
  inVehicle: string | null;
  district: string;
  objective: Objective | null;
  mission: MissionState;
  toasts: Toast[];
  prompt: string | null;
  pickups: string[];
  muted: boolean;
  speedKmh: number;
  respawnToken: number;
  stats: RunStats;
  theme: ThemeName;

  startRun: () => void;
  pause: () => void;
  resume: () => void;
  setPhase: (phase: Phase) => void;
  damage: (amount: number) => void;
  respawn: () => void;
  restartRun: () => void;
  enterVehicle: (id: string) => void;
  exitVehicle: () => void;
  setPrompt: (prompt: string | null) => void;
  setDistrict: (district: string) => void;
  setSpeed: (kmh: number) => void;
  pushToast: (
    title: string | null,
    text: string,
    tone?: ToastTone,
    duration?: number,
  ) => void;
  dismissToast: (id: number) => void;
  collectPickup: (id: string) => void;
  registerKill: () => void;
  completeMission: () => void;
  toggleMute: () => void;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;
}

let toastSeq = 0;
const INITIAL_MISSION: MissionState = { index: 0, step: 0, checkpoint: 0, timer: null, kills: 0 };

export const useGame = create<GameState>((set, get) => ({
  phase: 'menu',
  cash: 5000,
  health: 100,
  maxHealth: 100,
  inVehicle: null,
  district: 'Shaniwar Plaza',
  objective: null,
  mission: INITIAL_MISSION,
  toasts: [],
  prompt: null,
  pickups: [],
  muted: false,
  speedKmh: 0,
  respawnToken: 0,
  stats: { missionsDone: 0, enemiesDown: 0, pickupsFound: 0, punches: 0 },
  theme: readStoredTheme(),

  startRun: () => {
    const entry = missionEntry(0);
    set({
      phase: 'playing',
      cash: 5000,
      health: 100,
      inVehicle: null,
      district: 'Shaniwar Plaza',
      objective: entry.objective,
      mission: entry.mission,
      toasts: [],
      prompt: null,
      pickups: [],
      speedKmh: 0,
      respawnToken: 0,
      stats: { missionsDone: 0, enemiesDown: 0, pickupsFound: 0, punches: 0 },
    });
    audio.startMusic();
    audio.play('mission');
    get().pushToast(
      'CHAPTER ONE — CHAI MONEY',
      MISSIONS[0].brief,
      'info',
      7000,
    );
  },

  pause: () => {
    if (get().phase !== 'playing') return;
    set({ phase: 'paused', prompt: null });
  },

  resume: () => {
    if (get().phase !== 'paused') return;
    set({ phase: 'playing' });
  },

  setPhase: (phase) => set({ phase }),

  damage: (amount) => {
    const s = get();
    if (s.phase !== 'playing') return;
    const health = Math.max(0, s.health - amount);
    if (health <= 0) {
      set({ health: 0, phase: 'wasted', prompt: null });
      audio.play('wasted');
    } else {
      set({ health });
    }
  },

  respawn: () => {
    const s = get();
    if (s.phase !== 'wasted') return;
    const bill = Math.min(2000, s.cash);
    set({
      phase: 'playing',
      health: 100,
      cash: s.cash - bill,
      inVehicle: null,
      prompt: null,
      speedKmh: 0,
      respawnToken: s.respawnToken + 1,
    });
    get().pushToast(
      'PATCHED UP',
      `The clinic took ₹${bill.toLocaleString('en-IN')}. The mission is still on.`,
      'info',
      4000,
    );
  },

  restartRun: () => {
    window.location.reload();
  },

  enterVehicle: (id) => set({ inVehicle: id, prompt: null }),
  exitVehicle: () => set({ inVehicle: null, prompt: null, speedKmh: 0 }),

  setPrompt: (prompt) => {
    if (get().prompt !== prompt) set({ prompt });
  },

  setDistrict: (district) => {
    if (get().district !== district) set({ district });
  },

  setSpeed: (kmh) => {
    const rounded = Math.round(kmh);
    if (Math.abs(get().speedKmh - rounded) >= 1) set({ speedKmh: rounded });
  },

  pushToast: (title, text, tone = 'info', duration = 4200) => {
    const id = ++toastSeq;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, title, text, tone }] }));
    window.setTimeout(() => get().dismissToast(id), duration);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  collectPickup: (id) => {
    const s = get();
    if (s.pickups.includes(id)) return;
    const pickup = PICKUPS.find((p) => p.id === id);
    if (!pickup) return;
    set({
      pickups: [...s.pickups, id],
      cash: s.cash + pickup.amount,
      stats: { ...s.stats, pickupsFound: s.stats.pickupsFound + 1 },
    });
    audio.play('pickup');
    get().pushToast(null, `+₹${pickup.amount.toLocaleString('en-IN')} found on the street`, 'cash', 2600);
  },

  registerKill: () => {
    const s = get();
    if (s.phase !== 'playing') return;
    const kills = s.mission.kills + 1;
    set({
      mission: { ...s.mission, kills },
      stats: { ...s.stats, enemiesDown: s.stats.enemiesDown + 1 },
    });
    if (s.mission.index === 2 && s.mission.step === 1) {
      const remaining = Math.max(0, 4 - kills);
      if (remaining > 0) {
        get().pushToast(null, `Crew down — ${remaining} still standing`, 'info', 2400);
      } else {
        get().pushToast('CREW WIPED', 'Plant your flag at the claim marker in Janta Maidan.', 'success', 3800);
      }
    }
  },

  completeMission: () => {
    const s = get();
    const index = s.mission.index;
    const def = MISSIONS[index];
    if (!def) return;
    const nextIndex = index + 1;
    const base = {
      cash: s.cash + def.reward,
      stats: { ...s.stats, missionsDone: s.stats.missionsDone + 1 },
    };

    if (nextIndex < MISSIONS.length) {
      const entry = missionEntry(nextIndex);
      set({ ...base, mission: entry.mission, objective: entry.objective, prompt: null });
      audio.play('mission');
      // Let the HUD react to the mission payout, then brief the next chapter.
      get().pushToast(
        `${def.title.toUpperCase()} — COMPLETE`,
        `+₹${def.reward.toLocaleString('en-IN')} in your pocket.`,
        'success',
        4600,
      );
      window.setTimeout(() => {
        if (useGame.getState().phase !== 'playing') return;
        if (useGame.getState().mission.index !== nextIndex) return;
        const next = MISSIONS[nextIndex];
        useGame
          .getState()
          .pushToast(
            `CHAPTER ${missionNumber(nextIndex)} — ${next.title.toUpperCase()}`,
            next.brief,
            'info',
            6500,
          );
      }, 1500);
    } else {
      set({
        ...base,
        phase: 'victory',
        mission: {
          index: MISSIONS.length,
          step: 0,
          checkpoint: 0,
          timer: null,
          kills: s.mission.kills,
        },
        objective: null,
        prompt: null,
        speedKmh: 0,
      });
      audio.play('victory');
    }
  },

  toggleMute: () => {
    const muted = !get().muted;
    set({ muted });
    audio.setMuted(muted);
  },

  setTheme: (theme) => {
    if (get().theme === theme) return;
    set({ theme });
    storeTheme(theme);
  },

  toggleTheme: () => {
    get().setTheme(get().theme === 'day' ? 'night' : 'day');
  },
}));
