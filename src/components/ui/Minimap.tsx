import { useEffect, useRef } from 'react';
import { BLOCKS, PICKUPS, ROAD_CENTERS, ROAD_HALF } from '../../game/city';
import { combat, playerRuntime } from '../../game/runtime';
import { useGame } from '../../game/store';
import { VEHICLES, vehicleRuntime } from '../../game/vehicles';
import type { ObjectiveKind } from '../../game/missions';

const SIZE = 188;
const PI = Math.PI;
const RANGE = 70; // metres from centre to rim

const OBJECTIVE_COLORS: Record<ObjectiveKind, string> = {
  main: '#ffd23f',
  vehicle: '#62ecff',
  drive: '#62ecff',
  return: '#8dffb0',
};

const BLOCK_FILL: Record<string, string> = {
  city: '#241d38',
  plaza: '#6b4d2a',
  garden: '#1f4d39',
  turf: '#553f2f',
  market: '#532a52',
};

const Minimap = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;

    const draw = (now: number) => {
      const t = now / 1000;
      const g = useGame.getState();
      const px = playerRuntime.x;
      const pz = playerRuntime.z;
      const yaw = playerRuntime.yaw;
      const c = SIZE / 2;
      const R = c - 2;
      const scale = (R - 3) / RANGE;

      const mx = (x: number) => c + (x - px) * scale;
      const mz = (z: number) => c + (z - pz) * scale;

      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, R, 0, PI * 2);
      ctx.clip();

      // background
      const bg = ctx.createRadialGradient(c, c, 8, c, c, R);
      bg.addColorStop(0, '#181027');
      bg.addColorStop(1, '#090612');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, SIZE, SIZE);

      // city blocks
      for (const b of BLOCKS) {
        ctx.fillStyle = BLOCK_FILL[b.kind] ?? BLOCK_FILL.city;
        ctx.fillRect(mx(b.minX), mz(b.minZ), b.w * scale, b.d * scale);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.strokeRect(mx(b.minX) + 0.5, mz(b.minZ) + 0.5, b.w * scale - 1, b.d * scale - 1);
      }

      // roads
      const roadW = ROAD_HALF * 2 * scale;
      ctx.fillStyle = '#4b4468';
      for (const rc of ROAD_CENTERS) {
        ctx.fillRect(0, mz(rc) - roadW / 2, SIZE, roadW);
        ctx.fillRect(mx(rc) - roadW / 2, 0, roadW, SIZE);
      }
      // dashed centre lines
      ctx.strokeStyle = 'rgba(255,210,63,0.32)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      for (const rc of ROAD_CENTERS) {
        ctx.beginPath();
        ctx.moveTo(0, mz(rc));
        ctx.lineTo(SIZE, mz(rc));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx(rc), 0);
        ctx.lineTo(mx(rc), SIZE);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // uncollected cash pickups
      for (const pk of PICKUPS) {
        if (g.pickups.includes(pk.id)) continue;
        const x = mx(pk.x);
        const y = mz(pk.z);
        ctx.fillStyle = '#8dffb0';
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, PI * 2);
        ctx.fill();
      }

      // vehicles
      const activeVeh = g.inVehicle;
      for (const def of VEHICLES) {
        if (def.id === activeVeh) continue;
        const rt = vehicleRuntime[def.id];
        if (!rt) continue;
        const x = mx(rt.x);
        const y = mz(rt.z);
        const dims = def.model === 'auto' ? [3.2, 5.6] : [3.6, 7.6];
        const color = def.kind === 'traffic' ? 'rgba(216,211,228,0.85)' : 'rgba(98,236,255,0.9)';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(PI - rt.yaw);
        ctx.fillStyle = color;
        ctx.fillRect(-dims[0] / 2, -dims[1] / 2, dims[0], dims[1]);
        ctx.restore();
      }

      // hostile crew
      for (const e of combat.enemies) {
        if (!e.isAlive() || !e.isHostile()) continue;
        const p = e.getPos();
        const x = mx(p.x);
        const y = mz(p.z);
        const pulse = 0.6 + 0.4 * Math.sin(t * 6);
        ctx.fillStyle = `rgba(255,59,78,${0.22 * pulse})`;
        ctx.beginPath();
        ctx.arc(x, y, 7.5, 0, PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff3b4e';
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, PI * 2);
        ctx.fill();
      }

      // objective marker (clamped to rim when off-map)
      const obj = g.objective;
      if (obj) {
        const col = OBJECTIVE_COLORS[obj.kind];
        const dx = (obj.x - px) * scale;
        const dy = (obj.z - pz) * scale;
        const dist = Math.hypot(dx, dy);
        const maxD = R - 13;
        const clamped = dist > maxD && dist > 0.001;
        const ex = clamped ? c + (dx / dist) * maxD : c + dx;
        const ey = clamped ? c + (dy / dist) * maxD : c + dy;
        const pulse = 1 + 0.16 * Math.sin(t * 3.6);
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ex, ey, 9.5 * pulse, 0, PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.translate(ex, ey);
        ctx.rotate(PI / 4);
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
        ctx.fillRect(-4.2 * pulse, -4.2 * pulse, 8.4 * pulse, 8.4 * pulse);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(10,6,20,0.75)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-4.2 * pulse, -4.2 * pulse, 8.4 * pulse, 8.4 * pulse);
        ctx.restore();
        if (clamped) {
          const ang = Math.atan2(dy, dx);
          ctx.save();
          ctx.translate(c + Math.cos(ang) * (R - 5), c + Math.sin(ang) * (R - 5));
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(5, 0);
          ctx.lineTo(-3, -4);
          ctx.lineTo(-3, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // player marker at centre
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(PI - yaw);
      if (g.inVehicle) {
        ctx.shadowColor = '#62ecff';
        ctx.shadowBlur = 9;
        ctx.fillStyle = '#62ecff';
        ctx.beginPath();
        ctx.roundRect(-4.4, -7.5, 8.8, 15, 2.5);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0a1a25';
        ctx.fillRect(-3, -2.8, 6, 4.2);
      } else {
        ctx.shadowColor = '#ffd23f';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#fff0b8';
        ctx.strokeStyle = '#100a1c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -9.5);
        ctx.lineTo(6.6, 7.2);
        ctx.lineTo(0, 4.2);
        ctx.lineTo(-6.6, 7.2);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="relative h-[188px] w-[188px]">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Minimap of Pune City"
        style={{ width: SIZE, height: SIZE }}
        className="block rounded-full"
      />
      <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/15 shadow-[0_0_0_4px_rgba(9,6,18,0.62),0_16px_44px_rgba(0,0,0,0.5)]" />
      <div className="pointer-events-none absolute left-1/2 top-1.5 -translate-x-1/2 rounded-full border border-white/10 bg-[#0b0816]/90 px-1.5 py-0.5 text-[8.5px] font-bold tracking-[0.18em] text-[#ffd23f]">
        N
      </div>
      <div className="pointer-events-none absolute inset-x-0 -bottom-0.5 flex justify-center">
        <span className="rounded-full border border-white/10 bg-[#0b0816]/92 px-2.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.18em] text-white/55">
          Pune City
        </span>
      </div>
    </div>
  );
};

export default Minimap;
