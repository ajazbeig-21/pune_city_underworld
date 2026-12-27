import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useRapier } from '@react-three/rapier';
import type { RapierCollider, RapierContext, RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import AjazModel, { type AzazRig } from './AjazModel';
import { audio } from '../../game/audio';
import { PICKUPS, SPAWN, districtAt, groundYAt, WORLD_BOUND } from '../../game/city';
import { consumePress, keys, resetViewForSpawn, view } from '../../game/input';
import { combat, playerRuntime } from '../../game/runtime';
import { useGame } from '../../game/store';
import {
  VEHICLE_BY_ID,
  VEHICLE_DIMS,
  VEHICLES,
  findExitSpot,
  nearestParkedVehicle,
  vehicleHitsWorld,
  vehicleRuntime,
} from '../../game/vehicles';

type CharacterController = ReturnType<RapierContext['world']['createCharacterController']>;

const CAPSULE_HALF = 0.55;
const CAPSULE_RADIUS = 0.3;
const FOOT_OFFSET = CAPSULE_HALF + CAPSULE_RADIUS; // 0.85 — feet sit this far below body centre
const WALK_SPEED = 4.6;
const SPRINT_SPEED = 8.0;
const GRAVITY = 24;
const JUMP_SPEED = 7.7;
const PUNCH_TIME = 0.3;
const PUNCH_COOLDOWN = 0.4;
const PI = Math.PI;

/**
 * Dev-only helper used by automated smoke tests to move Ajaz around quickly.
 * It is a no-op outside the Vite dev server (`import.meta.env.DEV`).
 */
let devTeleportImpl: ((x: number, z: number) => void) | null = null;
export function devTeleportPlayer(x: number, z: number) {
  devTeleportImpl?.(x, z);
}

const DRIVE_STATS: Record<string, { top: number; accel: number }> = {
  auto: { top: 17, accel: 9.5 },
  hatch: { top: 23, accel: 12 },
  sedan: { top: 25, accel: 12.5 },
  suv: { top: 22, accel: 11 },
  muscle: { top: 30, accel: 15.5 },
};

function normAngle(a: number) {
  while (a > PI) a -= PI * 2;
  while (a < -PI) a += PI * 2;
  return a;
}

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  return current + normAngle(target - current) * (1 - Math.exp(-lambda * dt));
}

function approach(current: number, target: number, maxDelta: number) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return target;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

const Player = () => {
  const { world } = useRapier();
  const bodyRef = useRef<RapierRigidBody>(null);
  const colliderRef = useRef<RapierCollider>(null);
  const controllerRef = useRef<CharacterController | null>(null);
  const rigRef = useRef<AzazRig>(null);
  const visualRef = useRef<THREE.Group>(null);

  const posRef = useRef({ x: SPAWN.x, y: SPAWN.y, z: SPAWN.z });
  const vxRef = useRef(0);
  const vzRef = useRef(0);
  const vyRef = useRef(0);
  const groundedRef = useRef(true);
  const yawRef = useRef(SPAWN.yaw);
  const sprintBlendRef = useRef(0);
  const moveBlendRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const punchTimerRef = useRef(0);
  const punchHitDoneRef = useRef(true);
  const punchCooldownRef = useRef(0);
  const prevVehicleRef = useRef<string | null>(null);
  const respawnTokenRef = useRef(0);
  const lastPromptRef = useRef<string | null>(null);
  const lastDistrictCheckRef = useRef(0);
  const lastSpeedPushRef = useRef(0);

  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const teleport = (x: number, z: number) => {
      const body = bodyRef.current;
      if (!body) return;
      const y = groundYAt(x, z) + FOOT_OFFSET + 0.06;
      posRef.current = { x, y, z };
      vxRef.current = 0;
      vzRef.current = 0;
      vyRef.current = 0;
      groundedRef.current = true;
      body.setTranslation({ x, y, z }, true);
      body.setNextKinematicTranslation({ x, y, z });
      playerRuntime.x = x;
      playerRuntime.z = z;
    };
    devTeleportImpl = teleport;
    type DevWindow = {
      __puneDevTeleport?: (x: number, z: number) => void;
      __puneDevTeleportVehicle?: (id: string, x: number, z: number, yaw?: number) => void;
    };
    const w = window as unknown as DevWindow;
    w.__puneDevTeleport = teleport;
    w.__puneDevTeleportVehicle = (id, x, z, yaw) => {
      const rt = vehicleRuntime[id];
      if (!rt) return;
      rt.x = x;
      rt.z = z;
      if (yaw !== undefined) rt.yaw = yaw;
      rt.speed = 0;
    };
    return () => {
      devTeleportImpl = null;
      delete w.__puneDevTeleport;
      delete w.__puneDevTeleportVehicle;
    };
  }, []);

  useEffect(() => {
    const controller = world.createCharacterController(0.03);
    controller.enableAutostep(0.35, 0.2, true);
    controller.enableSnapToGround(0.3);
    controller.setApplyImpulsesToDynamicBodies(false);
    controller.setSlideEnabled(true);
    controller.setMaxSlopeClimbAngle((50 * PI) / 180);
    controller.setMinSlopeSlideAngle((32 * PI) / 180);
    controllerRef.current = controller;
    return () => {
      world.removeCharacterController(controller);
      controllerRef.current = null;
    };
  }, [world]);

  const setPromptIfChanged = (prompt: string | null) => {
    if (lastPromptRef.current !== prompt) {
      lastPromptRef.current = prompt;
      useGame.getState().setPrompt(prompt);
    }
  };

  const leaveVehicle = (
    body: RapierRigidBody,
    id: string,
    placeBeside: boolean,
    spotOverride?: { x: number; z: number },
  ) => {
    const rt = vehicleRuntime[id];
    if (!rt) return;
    rt.isPlayer = false;
    rt.speed = 0;
    rt.steer = 0;
    audio.stopEngine();
    if (placeBeside) {
      const spot = spotOverride ?? findExitSpot(id);
      const y = groundYAt(spot.x, spot.z) + FOOT_OFFSET + 0.05;
      posRef.current = { x: spot.x, y, z: spot.z };
      vxRef.current = 0;
      vzRef.current = 0;
      vyRef.current = 0;
      groundedRef.current = true;
      yawRef.current = rt.yaw;
      body.setTranslation({ x: spot.x, y, z: spot.z }, true);
      body.setNextKinematicTranslation({ x: spot.x, y, z: spot.z });
      if (visualRef.current) visualRef.current.visible = true;
    }
  };

  const enterVehicle = (id: string) => {
    const rt = vehicleRuntime[id];
    if (!rt) return;
    rt.isPlayer = true;
    prevVehicleRef.current = id;
    vxRef.current = 0;
    vzRef.current = 0;
    punchTimerRef.current = 0;
    if (visualRef.current) visualRef.current.visible = false;
    audio.setEngine(0, 0);
    useGame.getState().enterVehicle(id);
    setPromptIfChanged(null);
  };

  const doMeleeHit = (x: number, z: number, yaw: number) => {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    let hitAny = false;
    for (const enemy of combat.enemies) {
      if (!enemy.isAlive() || !enemy.isHostile()) continue;
      const p = enemy.getPos();
      const dx = p.x - x;
      const dz = p.z - z;
      const d = Math.hypot(dx, dz);
      if (d > 3.05) continue;
      const dot = d > 0.001 ? (dx * fx + dz * fz) / d : 1;
      if (dot < -0.1 && d > 1.1) continue;
      if (enemy.hit(34, x, z)) hitAny = true;
    }
    if (hitAny) {
      audio.play('hit');
      view.shake = Math.max(view.shake, 0.14);
    }
    return hitAny;
  };

  const collectPickupsNear = (x: number, z: number, radius: number) => {
    const state = useGame.getState();
    for (const pk of PICKUPS) {
      if (state.pickups.includes(pk.id)) continue;
      if (Math.hypot(pk.x - x, pk.z - z) < radius) state.collectPickup(pk.id);
    }
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const body = bodyRef.current;
    const collider = colliderRef.current;
    const controller = controllerRef.current;
    const rig = rigRef.current;
    if (!body || !collider || !controller || !rig) return;

    const g = useGame.getState();
    const playing = g.phase === 'playing';
    const elapsed = state.clock.elapsedTime;

    // Consume queued taps every frame (even while paused) so nothing buffers.
    const interactPressed = consumePress('KeyE');
    const attackPressed = consumePress('KeyF');
    const jumpPressed = consumePress('Space');

    // Forced exit (wasted → respawn) or respawn teleport.
    if (prevVehicleRef.current && !g.inVehicle) {
      leaveVehicle(body, prevVehicleRef.current, true);
      prevVehicleRef.current = null;
    }
    if (g.respawnToken !== respawnTokenRef.current) {
      respawnTokenRef.current = g.respawnToken;
      const y = SPAWN.y + 0.02;
      posRef.current = { x: SPAWN.x, y, z: SPAWN.z };
      vxRef.current = 0;
      vzRef.current = 0;
      vyRef.current = 0;
      groundedRef.current = true;
      yawRef.current = SPAWN.yaw;
      punchTimerRef.current = 0;
      punchCooldownRef.current = 0;
      body.setTranslation({ x: SPAWN.x, y, z: SPAWN.z }, true);
      body.setNextKinematicTranslation({ x: SPAWN.x, y, z: SPAWN.z });
      resetViewForSpawn();
      if (visualRef.current) visualRef.current.visible = true;
    }

    const vehicleId = g.inVehicle;

    /* ----------------------------- DRIVING ----------------------------- */
    if (vehicleId) {
      const def = VEHICLE_BY_ID[vehicleId];
      const rt = vehicleRuntime[vehicleId];
      if (!def || !rt) return;

      if (prevVehicleRef.current !== vehicleId) {
        // Entered from outside this component; keep runtime consistent.
        prevVehicleRef.current = vehicleId;
        rt.isPlayer = true;
        if (visualRef.current) visualRef.current.visible = false;
        audio.setEngine(0, 0);
      }

      if (!playing) {
        // Pause / wasted / victory freeze the car; silence the engine.
        audio.stopEngine();
        setPromptIfChanged(null);
        return;
      }

      if (interactPressed) {
        const spot = findExitSpot(vehicleId);
        leaveVehicle(body, vehicleId, true, spot);
        prevVehicleRef.current = null;
        g.exitVehicle();
        setPromptIfChanged(null);
        return;
      }

      const stats = DRIVE_STATS[def.model] ?? DRIVE_STATS.sedan;
      const throttle = playing
        ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
        : 0;
      const steerInput = playing
        ? (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0)
        : 0;
      const handbrake = playing && keys.has('Space');

      if (throttle > 0) {
        rt.speed += stats.accel * (1 - Math.max(0, rt.speed) / stats.top) * dt;
      } else if (throttle < 0) {
        if (rt.speed > 0.5) rt.speed -= 27 * dt;
        else rt.speed -= stats.accel * 0.62 * dt;
      } else {
        const sign = Math.sign(rt.speed);
        const drag = 2.1 + Math.abs(rt.speed) * 0.075;
        rt.speed -= sign * Math.min(Math.abs(rt.speed), drag * dt);
      }
      if (handbrake) {
        rt.speed -= Math.sign(rt.speed) * Math.min(Math.abs(rt.speed), 18 * dt);
      }
      rt.speed = clamp(rt.speed, -8.5, stats.top);

      const speedAbs = Math.abs(rt.speed);
      const speedFrac = Math.min(1, speedAbs / stats.top);
      const steerTarget = steerInput * (1 - 0.45 * speedFrac);
      rt.steer += (steerTarget - rt.steer) * (1 - Math.exp(-9 * dt));
      const turnRate =
        (handbrake ? 2.2 : 1.72) * Math.min(1, speedAbs / 3.2) * (1 - 0.3 * speedFrac);
      if (speedAbs > 0.15) {
        rt.yaw += rt.steer * turnRate * Math.sign(rt.speed) * (handbrake ? 1.25 : 1) * dt;
      }

      const fwdX = Math.sin(rt.yaw);
      const fwdZ = Math.cos(rt.yaw);
      const nx = rt.x + fwdX * rt.speed * dt;
      const nz = rt.z + fwdZ * rt.speed * dt;

      let collided = vehicleHitsWorld(vehicleId, nx, nz, rt.yaw);
      if (!collided) {
        const a = VEHICLE_DIMS[def.model];
        const cos = Math.cos(rt.yaw);
        const sin = Math.sin(rt.yaw);
        for (const other of VEHICLES) {
          if (other.id === vehicleId) continue;
          const ort = vehicleRuntime[other.id];
          if (!ort) continue;
          const dx = ort.x - nx;
          const dz = ort.z - nz;
          // Broad phase first, then a box test in the player's local frame.
          if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;
          const b = VEHICLE_DIMS[other.model];
          if (Math.abs(lx) < a.halfWid + b.halfWid - 0.12 && Math.abs(lz) < a.halfLen + b.halfLen - 0.2) {
            collided = true;
            if (ort.speed > 0) ort.speed = 0;
            break;
          }
        }
      }

      if (collided) {
        if (Math.abs(rt.speed) > 2.2) {
          audio.play('crash');
          view.shake = Math.max(view.shake, 0.38);
        }
        rt.speed *= -0.2;
      } else {
        rt.x = nx;
        rt.z = nz;
      }

      // Keep the hidden capsule riding with the car so exits and respawns stay sane.
      const bodyY = groundYAt(rt.x, rt.z) + FOOT_OFFSET + 0.05;
      body.setNextKinematicTranslation({ x: rt.x, y: bodyY, z: rt.z });
      posRef.current = { x: rt.x, y: bodyY, z: rt.z };

      playerRuntime.x = rt.x;
      playerRuntime.z = rt.z;
      playerRuntime.feetY = groundYAt(rt.x, rt.z);
      playerRuntime.yaw = rt.yaw;
      playerRuntime.speed = speedAbs;
      playerRuntime.moving = speedAbs > 0.3;
      playerRuntime.sprinting = false;

      if (visualRef.current) visualRef.current.visible = false;
      setPromptIfChanged(playing ? 'Exit vehicle' : null);

      if (state.clock.elapsedTime - lastSpeedPushRef.current > 0.08) {
        lastSpeedPushRef.current = state.clock.elapsedTime;
        g.setSpeed(speedAbs * 3.6);
        audio.setEngine(Math.min(1, speedAbs / stats.top), Math.abs(throttle) * 0.8 + (handbrake ? 0.1 : 0));
      }

      if (playing) {
        collectPickupsNear(rt.x, rt.z, 2.2);
        if (state.clock.elapsedTime - lastDistrictCheckRef.current > 0.25) {
          lastDistrictCheckRef.current = state.clock.elapsedTime;
          g.setDistrict(districtAt(rt.x, rt.z));
        }
      }
      return;
    }

    /* ------------------------------ ON FOOT ----------------------------- */
    if (visualRef.current) visualRef.current.visible = true;

    const p = posRef.current;
    if (playing && interactPressed) {
      const nearest = nearestParkedVehicle(p.x, p.z);
      if (nearest) {
        enterVehicle(nearest.def.id);
        return;
      }
    }

    const forwardInput = playing
      ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
      : 0;
    const strafeInput = playing
      ? (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
      : 0;

    let moveX = 0;
    let moveZ = 0;
    if (forwardInput !== 0 || strafeInput !== 0) {
      const fx = Math.sin(view.yaw);
      const fz = Math.cos(view.yaw);
      const rx = -Math.cos(view.yaw);
      const rz = Math.sin(view.yaw);
      moveX = fx * forwardInput + rx * strafeInput;
      moveZ = fz * forwardInput + rz * strafeInput;
      const len = Math.hypot(moveX, moveZ);
      if (len > 0.0001) {
        moveX /= len;
        moveZ /= len;
      }
    }
    const hasMoveInput = moveX !== 0 || moveZ !== 0;
    const sprinting = hasMoveInput && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
    const targetSpeed = hasMoveInput ? (sprinting ? SPRINT_SPEED : WALK_SPEED) : 0;
    const tvx = moveX * targetSpeed;
    const tvz = moveZ * targetSpeed;
    const accel = groundedRef.current ? 20 : 8;
    const decel = groundedRef.current ? 24 : 6;
    const rate = hasMoveInput ? accel : decel;
    vxRef.current = approach(vxRef.current, tvx, rate * dt);
    vzRef.current = approach(vzRef.current, tvz, rate * dt);

    if (jumpPressed && groundedRef.current && playing) {
      vyRef.current = JUMP_SPEED;
      groundedRef.current = false;
      audio.play('jump');
    }
    vyRef.current -= GRAVITY * dt;
    if (vyRef.current < -32) vyRef.current = -32;

    const desired = {
      x: vxRef.current * dt,
      y: vyRef.current * dt,
      z: vzRef.current * dt,
    };
    controller.computeColliderMovement(collider, desired);
    const mv = controller.computedMovement();
    groundedRef.current = controller.computedGrounded();
    if (groundedRef.current && vyRef.current < 0) vyRef.current = 0;

    let nx = p.x + mv.x;
    let nz = p.z + mv.z;
    nx = clamp(nx, -WORLD_BOUND, WORLD_BOUND);
    nz = clamp(nz, -WORLD_BOUND, WORLD_BOUND);
    const ny = p.y + mv.y;
    p.x = nx;
    p.y = ny;
    p.z = nz;
    body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });

    // If a wall stopped us, bleed off the blocked velocity so we don't keep pushing.
    if (hasMoveInput && dt > 0) {
      const movedX = mv.x / dt;
      const movedZ = mv.z / dt;
      if (Math.abs(movedX) < Math.abs(vxRef.current) * 0.25) vxRef.current = movedX;
      if (Math.abs(movedZ) < Math.abs(vzRef.current) * 0.25) vzRef.current = movedZ;
    }

    const horizontalSpeed = dt > 0 ? Math.hypot(mv.x, mv.z) / dt : 0;
    if (hasMoveInput) {
      const targetYaw = Math.atan2(moveX, moveZ);
      yawRef.current = dampAngle(yawRef.current, targetYaw, 15, dt);
    }

    const feetY = p.y - FOOT_OFFSET;
    playerRuntime.x = p.x;
    playerRuntime.z = p.z;
    playerRuntime.feetY = feetY;
    playerRuntime.yaw = yawRef.current;
    playerRuntime.speed = horizontalSpeed;
    playerRuntime.moving = hasMoveInput && horizontalSpeed > 0.3;
    playerRuntime.sprinting = sprinting && horizontalSpeed > WALK_SPEED + 0.5;

    /* ------------------------- punch & animation ------------------------ */
    punchCooldownRef.current = Math.max(0, punchCooldownRef.current - dt);
    if (playing && attackPressed && punchCooldownRef.current <= 0) {
      punchCooldownRef.current = PUNCH_COOLDOWN;
      punchTimerRef.current = PUNCH_TIME;
      punchHitDoneRef.current = false;
      audio.play('punch');
      useGame.setState((s) => ({
        stats: { ...s.stats, punches: s.stats.punches + 1 },
      }));
    }
    if (punchTimerRef.current > 0) {
      punchTimerRef.current = Math.max(0, punchTimerRef.current - dt);
      if (!punchHitDoneRef.current && punchTimerRef.current <= PUNCH_TIME * 0.62) {
        punchHitDoneRef.current = true;
        doMeleeHit(p.x, p.z, yawRef.current);
      }
    }

    const moving = hasMoveInput && horizontalSpeed > 0.25;
    const sprintTarget = sprinting && moving && horizontalSpeed > WALK_SPEED ? 1 : 0;
    sprintBlendRef.current = THREE.MathUtils.damp(sprintBlendRef.current, sprintTarget, 8, dt);
    const moveTarget = moving ? Math.min(1, horizontalSpeed / WALK_SPEED + 0.15) : 0;
    moveBlendRef.current = THREE.MathUtils.damp(moveBlendRef.current, moveTarget, 10, dt);
    if (moving) {
      walkPhaseRef.current += dt * (4.6 + horizontalSpeed * 1.25);
      if (walkPhaseRef.current > PI * 200) walkPhaseRef.current -= PI * 200;
    }
    const mb = moveBlendRef.current;
    const sb = sprintBlendRef.current;
    const swingAmp = 0.52 + 0.46 * Math.min(1, Math.max(0, (horizontalSpeed - WALK_SPEED) / 3));
    const swing = Math.sin(walkPhaseRef.current) * swingAmp * mb;
    const bob = Math.abs(Math.sin(walkPhaseRef.current)) * 0.045 * mb + Math.sin(elapsed * 1.8) * 0.008;

    rig.root.rotation.y = yawRef.current;
    rig.body.position.y = bob;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftLeg.rotation.z = 0;
    rig.rightLeg.rotation.z = 0;
    rig.leftArm.rotation.x = -swing * 0.85 - 0.08 * mb;
    rig.rightArm.rotation.x = swing * 0.85 - 0.08 * mb;
    rig.leftArm.rotation.z = 0.055 + 0.03 * mb;
    rig.rightArm.rotation.z = -0.055 - 0.03 * mb;
    rig.torso.rotation.x = 0.025 + 0.105 * sb * mb;
    rig.torso.rotation.y = Math.sin(walkPhaseRef.current) * 0.09 * mb;
    rig.torso.rotation.z = Math.sin(walkPhaseRef.current * 0.5) * 0.018 * mb;
    rig.head.rotation.y = -rig.torso.rotation.y * 0.55;
    rig.head.rotation.x = -0.02 - 0.06 * sb * mb;

    if (punchTimerRef.current > 0) {
      const progress = 1 - punchTimerRef.current / PUNCH_TIME;
      const jab = Math.sin(Math.min(1, progress * 1.08) * PI);
      rig.rightArm.rotation.x = -1.72 * jab + rig.rightArm.rotation.x * (1 - jab);
      rig.rightArm.rotation.z = -0.06 - 0.12 * jab;
      rig.leftArm.rotation.x = -0.55 * jab + rig.leftArm.rotation.x * (1 - jab);
      rig.torso.rotation.y = -0.3 * jab + rig.torso.rotation.y * (1 - jab);
      rig.torso.rotation.x += 0.08 * jab;
      rig.body.position.y += 0.02 * jab;
    }

    if (playing) {
      collectPickupsNear(p.x, p.z, 1.45);

      const nearest = nearestParkedVehicle(p.x, p.z);
      setPromptIfChanged(nearest ? `Enter ${nearest.def.name}` : null);

      if (elapsed - lastDistrictCheckRef.current > 0.25) {
        lastDistrictCheckRef.current = elapsed;
        g.setDistrict(districtAt(p.x, p.z));
      }
      if (g.inVehicle === null) g.setSpeed(0);
    } else {
      setPromptIfChanged(null);
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      type="kinematicPosition"
      colliders={false}
      position={[SPAWN.x, SPAWN.y, SPAWN.z]}
      canSleep={false}
      ccd
    >
      <CapsuleCollider
        ref={colliderRef}
        args={[CAPSULE_HALF, CAPSULE_RADIUS]}
        friction={0}
        restitution={0}
      />
      <group ref={visualRef} position={[0, -FOOT_OFFSET, 0]}>
        <AjazModel ref={rigRef} />
      </group>
    </RigidBody>
  );
};

export default Player;
