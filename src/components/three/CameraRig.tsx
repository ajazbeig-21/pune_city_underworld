import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { groundYAt, isBlockedAt } from '../../game/city';
import { view } from '../../game/input';
import { playerRuntime } from '../../game/runtime';
import { useGame } from '../../game/store';
import { vehicleRuntime } from '../../game/vehicles';

const PI = Math.PI;

function normAngle(a: number) {
  while (a > PI) a -= PI * 2;
  while (a < -PI) a += PI * 2;
  return a;
}

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  return current + normAngle(target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Third-person orbit camera. Mouse drag orbits, wheel zooms, and the camera
 * automatically swings behind whatever car Ajaz is driving.
 */
const CameraRig = () => {
  const { camera, gl } = useThree();
  const camPos = useRef(new THREE.Vector3(30, 32, 46));
  const lookAtPos = useRef(new THREE.Vector3(0, 5, 0));
  const desired = useMemo(() => new THREE.Vector3(), []);
  const desiredLook = useMemo(() => new THREE.Vector3(), []);
  const shakeOffset = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const el = gl.domElement;
    let pointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (useGame.getState().phase !== 'playing') return;
      if (e.button !== 0 && e.button !== 2) return;
      pointerId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      view.dragging = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* pointer capture can fail on synthetic events */
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!view.dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      view.yaw -= dx * 0.0052;
      view.pitch = clamp(view.pitch + dy * 0.0038, 0.1, 1.12);
      view.lastDragAt = performance.now();
    };
    const endDrag = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      view.dragging = false;
      view.lastDragAt = performance.now();
    };
    const onWheel = (e: WheelEvent) => {
      if (useGame.getState().phase !== 'playing') return;
      e.preventDefault();
      view.zoomOffset = clamp(view.zoomOffset + e.deltaY * 0.006, -2.6, 4.5);
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('contextmenu', onContextMenu);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const time = state.clock.elapsedTime;
    const g = useGame.getState();
    const phase = g.phase;
    const cam = camera as THREE.PerspectiveCamera;

    if (phase === 'menu') {
      // Slow cinematic helicopter orbit above Shaniwar Plaza.
      const ang = time * 0.036 + 0.65;
      const radius = 50;
      desired.set(Math.sin(ang) * radius, 33 + Math.sin(time * 0.17) * 2.2, Math.cos(ang) * radius);
      desiredLook.set(0, 5.5, 0);
      const a = 1 - Math.exp(-1.4 * dt);
      camPos.current.lerp(desired, a);
      lookAtPos.current.lerp(desiredLook, a);
      cam.position.copy(camPos.current);
      cam.lookAt(lookAtPos.current);
      cam.fov = THREE.MathUtils.damp(cam.fov, 53, 2, dt);
      cam.updateProjectionMatrix();
      return;
    }

    const inVehicle = g.inVehicle;
    let tx: number;
    let ty: number;
    let tz: number;
    let baseDist: number;
    let targetYaw: number | null = null;

    if (inVehicle && vehicleRuntime[inVehicle]) {
      const rt = vehicleRuntime[inVehicle];
      tx = rt.x;
      ty = groundYAt(rt.x, rt.z) + 1.55;
      tz = rt.z;
      baseDist = 10.6;
      targetYaw = rt.yaw;
    } else {
      tx = playerRuntime.x;
      ty = playerRuntime.feetY + 1.45;
      tz = playerRuntime.z;
      baseDist = 7.0;
    }

    if (phase === 'wasted' || phase === 'victory') {
      view.yaw += dt * 0.16;
      view.pitch = THREE.MathUtils.damp(view.pitch, 0.4, 1.2, dt);
    } else if (targetYaw !== null && !view.dragging && performance.now() - view.lastDragAt > 900) {
      view.yaw = dampAngle(view.yaw, targetYaw, 2.7, dt);
      view.pitch = THREE.MathUtils.damp(view.pitch, 0.28, 1.4, dt);
    }

    const dist = clamp(baseDist + view.zoomOffset, 3.8, 15.5);
    const pitch = view.pitch;
    const horiz = Math.cos(pitch) * dist;
    const vert = Math.sin(pitch) * dist;
    const fx = Math.sin(view.yaw);
    const fz = Math.cos(view.yaw);

    // Pull the camera in if a building sits between it and the target.
    let factor = 1;
    for (let i = 1; i <= 12; i++) {
      const s = i / 12;
      const px = tx - fx * horiz * s;
      const py = ty + 0.2 + vert * s;
      const pz = tz - fz * horiz * s;
      if (isBlockedAt(px, py, pz, 0.4)) {
        factor = Math.max(0.14, (i - 1) / 12);
        break;
      }
    }

    const d = horiz * factor;
    const v = vert * factor;
    desired.set(tx - fx * d, Math.max(0.65, ty + 0.2 + v), tz - fz * d);
    desiredLook.set(tx, ty + 0.15, tz);

    const posAlpha = 1 - Math.exp(-(inVehicle ? 6.2 : 10) * dt);
    const lookAlpha = 1 - Math.exp(-13 * dt);
    camPos.current.lerp(desired, posAlpha);
    lookAtPos.current.lerp(desiredLook, lookAlpha);

    cam.position.copy(camPos.current);
    if (view.shake > 0.002) {
      const s = view.shake;
      shakeOffset.set((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      cam.position.add(shakeOffset);
      view.shake = Math.max(0, s - dt * 1.9);
    }
    cam.lookAt(lookAtPos.current);

    const speed = inVehicle ? g.speedKmh : 0;
    const targetFov = 55 + Math.min(9, speed / 10);
    cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 3.5, dt);
    cam.updateProjectionMatrix();
  });

  return null;
};

export default CameraRig;
