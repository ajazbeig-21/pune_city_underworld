import { CLAIM_POS, HERO_CAR_START, KALE_POS } from './city';

export type ObjectiveKind = 'main' | 'vehicle' | 'drive' | 'return';

export interface Objective {
  x: number;
  z: number;
  radius: number;
  label: string;
  kind: ObjectiveKind;
}

export type StepDef =
  | { type: 'goto'; text: string; x: number; z: number; radius: number }
  | { type: 'vehicle'; text: string }
  | {
      type: 'checkpoints';
      text: string;
      time: number;
      radius: number;
      targets: { x: number; z: number; name: string }[];
    }
  | { type: 'defeat'; text: string; count: number }
  | { type: 'return'; text: string; x: number; z: number; radius: number; onFoot?: boolean };

export interface MissionDef {
  id: string;
  title: string;
  brief: string;
  reward: number;
  steps: StepDef[];
}

export interface MissionState {
  /** Index into MISSIONS. Equal to MISSIONS.length once every chapter is done. */
  index: number;
  step: number;
  checkpoint: number;
  timer: number | null;
  kills: number;
}

export interface MissionEntry {
  mission: MissionState;
  objective: Objective | null;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'chai-money',
    title: 'Chai Money',
    brief:
      'The old guard is short on hafta. Collect three dues across Pune, then check in with Kale at the chai tapri.',
    reward: 12000,
    steps: [
      {
        type: 'goto',
        text: 'Collect the first hafta — Deccan Market',
        x: -60,
        z: -60,
        radius: 4.5,
      },
      {
        type: 'goto',
        text: 'Collect the second hafta — Sahyadri Garden',
        x: 60,
        z: -52,
        radius: 4.2,
      },
      {
        type: 'goto',
        text: 'Collect the third hafta — Janta Maidan',
        x: -60,
        z: 62,
        radius: 4.5,
      },
      {
        type: 'goto',
        text: 'Check in with Kale at Shaniwar Plaza',
        x: KALE_POS.x - 0.4,
        z: KALE_POS.z + 1.2,
        radius: 3.4,
      },
    ],
  },
  {
    id: 'wheels-of-trade',
    title: 'Wheels of the Trade',
    brief:
      'A consignment needs moving. Get behind the wheel, hit four drops across the city before the heat closes in, then park up and see Kale.',
    reward: 25000,
    steps: [
      { type: 'vehicle', text: 'Get behind the wheel of any parked vehicle' },
      {
        type: 'checkpoints',
        text: 'Deliver the consignment — hit all four drops',
        time: 95,
        radius: 6.2,
        targets: [
          { x: -60, z: 30, name: 'Laxmi Road' },
          { x: 30, z: 60, name: 'JM Road' },
          { x: 60, z: -30, name: 'Tilak Road' },
          { x: -30, z: -60, name: 'FC Road' },
        ],
      },
      {
        type: 'return',
        text: 'Return to Kale — park up and step out at Shaniwar Plaza',
        x: KALE_POS.x - 0.4,
        z: KALE_POS.z + 1.2,
        radius: 4.2,
        onFoot: true,
      },
    ],
  },
  {
    id: 'turf-war',
    title: 'Turf War',
    brief:
      "Ravan's crew runs Janta Maidan, and that ends tonight. Head to the dirt, drop his men, then claim the turf under your flag.",
    reward: 50000,
    steps: [
      {
        type: 'goto',
        text: "Head to Janta Maidan — Ravan's crew is waiting",
        x: -60,
        z: 62,
        radius: 7,
      },
      { type: 'defeat', text: "Take down Ravan's crew", count: 4 },
      {
        type: 'goto',
        text: 'Claim the turf — raise your flag at Janta Maidan',
        x: CLAIM_POS.x,
        z: CLAIM_POS.z,
        radius: 3.3,
      },
    ],
  },
];

export function getStepObjective(index: number, step: number, checkpoint: number): Objective | null {
  const mission = MISSIONS[index];
  if (!mission) return null;
  const def = mission.steps[step];
  if (!def) return null;
  switch (def.type) {
    case 'goto':
    case 'return':
      return {
        x: def.x,
        z: def.z,
        radius: def.radius,
        label: def.text,
        kind: def.type === 'return' ? 'return' : 'main',
      };
    case 'vehicle':
      return {
        x: HERO_CAR_START.x,
        z: HERO_CAR_START.z,
        radius: 3.2,
        label: 'Get behind the wheel of any parked car',
        kind: 'vehicle',
      };
    case 'checkpoints': {
      const target = def.targets[Math.min(checkpoint, def.targets.length - 1)];
      return {
        x: target.x,
        z: target.z,
        radius: def.radius,
        label: `Drop ${checkpoint + 1} of ${def.targets.length} — ${target.name}`,
        kind: 'drive',
      };
    }
    case 'defeat':
      return null;
  }
}

/** Build the state for entering a specific mission at its first step. */
export function missionEntry(index: number): MissionEntry {
  const mission: MissionState = { index, step: 0, checkpoint: 0, timer: null, kills: 0 };
  return { mission, objective: getStepObjective(index, 0, 0) };
}

/** Runtime state when advancing to another step of the same mission. */
export function stepEntry(index: number, step: number): MissionEntry {
  const def = MISSIONS[index].steps[step];
  const mission: MissionState = {
    index,
    step,
    checkpoint: 0,
    timer: def.type === 'checkpoints' ? def.time : null,
    kills: 0,
  };
  return { mission, objective: getStepObjective(index, step, 0) };
}

export function missionNumber(index: number): string {
  return ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'][index] ?? String(index + 1);
}
