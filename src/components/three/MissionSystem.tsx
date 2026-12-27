import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { audio } from '../../game/audio';
import {
  MISSIONS,
  getStepObjective,
  stepEntry,
} from '../../game/missions';
import { playerRuntime } from '../../game/runtime';
import { useGame } from '../../game/store';

/**
 * Runs the mission state machine each frame while playing:
 *  - watches proximity, vehicle, checkpoint and takedown objectives
 *  - ticks the delivery timer and handles failure / retry
 *  - advances chapters and triggers mission payouts
 */
const MissionSystem = () => {
  const timerRef = useRef<number | null>(null);
  const lastTimerPushRef = useRef(0);
  const respawnSeenRef = useRef(0);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const g = useGame.getState();
    if (g.phase !== 'playing') return;
    const { mission } = g;
    const def = MISSIONS[mission.index];
    if (!def) return; // all chapters complete — free roam
    const step = def.steps[mission.step];
    if (!step) return;

    // Timers restart cleanly after a hospital respawn.
    if (respawnSeenRef.current !== g.respawnToken) {
      respawnSeenRef.current = g.respawnToken;
      if (step.type === 'checkpoints') {
        timerRef.current = step.time;
        useGame.setState({ mission: { ...mission, timer: step.time } });
      } else {
        timerRef.current = null;
      }
    }

    const px = playerRuntime.x;
    const pz = playerRuntime.z;
    let completed = false;

    switch (step.type) {
      case 'goto': {
        const slack = g.inVehicle ? 0.8 : 0;
        completed = Math.hypot(px - step.x, pz - step.z) <= step.radius + slack;
        break;
      }
      case 'return': {
        const mustWalk = step.onFoot === true;
        if (mustWalk && g.inVehicle) {
          completed = false;
        } else {
          completed = Math.hypot(px - step.x, pz - step.z) <= step.radius;
        }
        break;
      }
      case 'vehicle': {
        completed = g.inVehicle !== null;
        break;
      }
      case 'defeat': {
        completed = mission.kills >= step.count;
        break;
      }
      case 'checkpoints': {
        const storeTimer = mission.timer ?? step.time;
        if (timerRef.current === null || Math.abs(timerRef.current - storeTimer) > 0.35) {
          timerRef.current = storeTimer;
        }
        const localTimer = timerRef.current - dt;

        if (localTimer <= 0) {
          timerRef.current = null;
          const entry = stepEntry(mission.index, 0);
          useGame.setState({ mission: entry.mission, objective: entry.objective });
          useGame
            .getState()
            .pushToast(
              "TIME'S UP",
              'The drop slipped away. Get back in a car and run it again.',
              'danger',
              4200,
            );
          audio.play('fail');
          return;
        }

        timerRef.current = localTimer;
        const now = state.clock.elapsedTime;
        if (now - lastTimerPushRef.current > 0.08) {
          lastTimerPushRef.current = now;
          useGame.setState({ mission: { ...mission, timer: localTimer } });
        }

        const target = step.targets[mission.checkpoint];
        if (target) {
          const reach = step.radius + (g.inVehicle ? 0.8 : 0);
          const hit = Math.hypot(px - target.x, pz - target.z) <= reach;
          if (hit) {
            if (mission.checkpoint < step.targets.length - 1) {
              const nextCheckpoint = mission.checkpoint + 1;
              useGame.setState({
                mission: {
                  ...useGame.getState().mission,
                  checkpoint: nextCheckpoint,
                  timer: localTimer,
                },
                objective: getStepObjective(mission.index, mission.step, nextCheckpoint),
              });
              useGame
                .getState()
                .pushToast(
                  null,
                  `Drop ${nextCheckpoint} of ${step.targets.length} cleared — keep moving!`,
                  'success',
                  2300,
                );
              audio.play('pickup');
            } else {
              completed = true;
            }
          }
        }
        break;
      }
    }

    if (!completed) return;

    if (mission.step + 1 < def.steps.length) {
      const entry = stepEntry(mission.index, mission.step + 1);
      useGame.setState({ mission: entry.mission, objective: entry.objective });
      timerRef.current = null;
      audio.play('mission');
      const nextStep = def.steps[mission.step + 1];
      const gs = useGame.getState();
      if (nextStep.type === 'defeat') {
        gs.pushToast(
          'TROUBLE',
          "Ravan's crew spotted you. Close the distance and strike with F.",
          'danger',
          4200,
        );
      } else if (nextStep.type === 'checkpoints') {
        gs.pushToast(
          "CLOCK'S TICKING",
          'Hit every drop before the timer runs out. W/S to drive, A/D to steer.',
          'info',
          3800,
        );
      } else if (nextStep.type === 'return') {
        gs.pushToast(
          'DELIVERY DONE',
          'Lose the heat and get back to Kale at Shaniwar Plaza — park up and step out.',
          'success',
          4200,
        );
      } else if (nextStep.type === 'vehicle') {
        gs.pushToast(
          'WHEELS UP',
          'Any parked car will do. Walk up and press E to get behind the wheel.',
          'info',
          3800,
        );
      }
    } else {
      useGame.getState().completeMission();
      timerRef.current = null;
    }
  });

  return null;
};

export default MissionSystem;
