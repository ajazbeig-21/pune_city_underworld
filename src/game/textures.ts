import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finish(key: string, canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/** Soft radial glow used by street lamps, headlights and pickups. */
export function getGlowTexture(): THREE.CanvasTexture {
  const key = 'glow';
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(key, canvas);
}

/** Neon-style shop sign (4:1 aspect). Text glows in the supplied colour. */
export function getSignTexture(text: string, color: string, small?: string): THREE.CanvasTexture {
  const key = `sign|${text}|${color}|${small ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(768, 192);

  const bg = ctx.createLinearGradient(0, 0, 768, 192);
  bg.addColorStop(0, '#0a0612');
  bg.addColorStop(0.55, '#181024');
  bg.addColorStop(1, '#0d0916');
  ctx.fillStyle = bg;
  roundRect(ctx, 0, 0, 768, 192, 26);
  ctx.fill();

  // faint diagonal sheen
  ctx.save();
  roundRect(ctx, 0, 0, 768, 192, 26);
  ctx.clip();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, 192);
  ctx.lineTo(160, 0);
  ctx.lineTo(280, 0);
  ctx.lineTo(80, 192);
  ctx.fill();
  ctx.restore();

  // neon border
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  roundRect(ctx, 10, 10, 748, 172, 20);
  ctx.stroke();
  ctx.restore();

  // side accents
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(30, 88, 34, 6);
  ctx.fillRect(704, 88, 34, 6);
  ctx.globalAlpha = 1;

  // main text
  const label = text.toUpperCase();
  let size = 112;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${size}px "Bebas Neue", Impact, "Arial Narrow", sans-serif`;
  while (ctx.measureText(label).width > 610 && size > 48) {
    size -= 4;
    ctx.font = `400 ${size}px "Bebas Neue", Impact, "Arial Narrow", sans-serif`;
  }
  if (small) {
    ctx.font = `600 ${Math.round(size * 0.24)}px "Rajdhani", Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.75;
    ctx.fillText(small.toUpperCase(), 384, 34);
    ctx.globalAlpha = 1;
  }
  const textY = small ? 110 : 100;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = color;
  ctx.fillText(label, 384, textY);
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#fff6e8';
  ctx.globalAlpha = 0.9;
  ctx.fillText(label, 384, textY);
  ctx.restore();

  return finish(key, canvas);
}

/** Small dark pill label used above NPCs and at landmark entrances. */
export function getLabelTexture(text: string, color: string, bg = 'rgba(10,6,18,0.86)'): THREE.CanvasTexture {
  const key = `label|${text}|${color}|${bg}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bg;
  roundRect(ctx, 6, 20, 500, 88, 22);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 4;
  roundRect(ctx, 6, 20, 500, 88, 22);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.font = '400 68px "Bebas Neue", Impact, "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5e4';
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillText(text.toUpperCase(), 256, 66);
  return finish(key, canvas);
}

/** Transparent 3D lettering used on landmark gate signboards (4:1). */
export function getGateTexture(text: string, color: string, sub?: string): THREE.CanvasTexture {
  const key = `gate|${text}|${color}|${sub ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(1024, 256);
  ctx.clearRect(0, 0, 1024, 256);

  let size = 172;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${size}px "Bebas Neue", Impact, "Arial Narrow", sans-serif`;
  while (ctx.measureText(text.toUpperCase()).width > 940 && size > 70) {
    size -= 6;
    ctx.font = `400 ${size}px "Bebas Neue", Impact, "Arial Narrow", sans-serif`;
  }
  const y = sub ? 112 : 132;
  ctx.save();
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(8,4,16,0.92)';
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.strokeText(text.toUpperCase(), 512, y);
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.fillText(text.toUpperCase(), 512, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff7e6';
  ctx.globalAlpha = 0.82;
  ctx.fillText(text.toUpperCase(), 512, y);
  ctx.restore();

  if (sub) {
    ctx.font = '700 34px "Rajdhani", Arial, sans-serif';
    ctx.fillStyle = '#fff1dc';
    ctx.globalAlpha = 0.85;
    ctx.fillText(sub.toUpperCase(), 512, 222);
    ctx.globalAlpha = 1;
  }
  return finish(key, canvas);
}

export function getAwningTexture(colorA: string, colorB: string, repeats: number): THREE.CanvasTexture {
  const key = `awning|${colorA}|${colorB}|${repeats}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(128, 32);
  const stripes = 2;
  const stripeW = 128 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * stripeW, 0, stripeW, 32);
  }
  // soft shading so the cloth reads as folded
  const shade = ctx.createLinearGradient(0, 0, 0, 32);
  shade.addColorStop(0, 'rgba(0,0,0,0.25)');
  shade.addColorStop(0.4, 'rgba(255,255,255,0.08)');
  shade.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 128, 32);
  const tex = finish(key, canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeats, 1);
  return tex;
}

/** Corrugated shipping-container cladding with grime and rust. */
export function getContainerTexture(base: string): THREE.CanvasTexture {
  const key = `container|${base}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x + 8, 0, 4, 256);
  }
  for (let i = 0; i < 14; i++) {
    const rx = (i * 97 + 31) % 256;
    const ry = (i * 61 + 17) % 256;
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, 24 + (i % 3) * 12);
    g.addColorStop(0, 'rgba(70,32,14,0.5)');
    g.addColorStop(1, 'rgba(70,32,14,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 242, 256, 14);
  ctx.fillRect(0, 0, 10, 256);
  ctx.fillRect(246, 0, 10, 256);
  return finish(key, canvas);
}

/** Saffron-and-ink turf flag with an original "A" crest. */
export function getFlagTexture(): THREE.CanvasTexture {
  const key = 'flag';
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#ff8a1f';
  ctx.fillRect(0, 0, 256, 80);
  ctx.fillStyle = '#17111f';
  ctx.fillRect(0, 80, 256, 80);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 76, 256, 8);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, 246, 150);
  ctx.font = '400 104px "Bebas Neue", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#17111f';
  ctx.fillText('A', 128, 84);
  ctx.fillStyle = '#fff3dc';
  ctx.fillText('A', 128, 80);
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(214, 36, 13, 0, Math.PI * 2);
  ctx.fill();
  return finish(key, canvas);
}

/** Soft circular contact shadow decal (black with feathered edge). */
export function getShadowBlobTexture(): THREE.CanvasTexture {
  const key = 'blob';
  const hit = cache.get(key);
  if (hit) return hit as THREE.CanvasTexture;
  const [canvas, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(key, canvas);
}
