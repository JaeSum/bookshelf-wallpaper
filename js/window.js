/** A window on the top-left of the wall: the view outside, a Victorian street lamp, and a steam train that passes now and then. */

import { rng, shade } from './core.js';
import { applyLight } from './lighting.js';

/** Width reserved on the top shelf for the window, in scene units. */
export const WINDOW_U = 225;

/** The live wallpaper's train: first pass after TRAIN_FIRST seconds, then every TRAIN_EVERY seconds. */
const TRAIN_FIRST = 25,
  TRAIN_EVERY = 180,
  TRAIN_LEN = 11;

/** Window geometry (outer frame and glass) for a scene that has one. */
export function windowGeom(scene) {
  const s = scene.scale,
    w = scene.win;
  const frame = 9 * s,
    glass = { x1: w.x1 + frame, y1: w.y1 + frame, x2: w.x2 - frame, y2: w.y2 - frame };
  return { ...w, frame, glass, gw: glass.x2 - glass.x1, gh: glass.y2 - glass.y1 };
}

const isNight = (scene) => !!scene.night;

/** Sky, distant hills, trees and the railway embankment. Baked into the wall layer. */
export function drawWindowView(ctx, scene) {
  const g = windowGeom(scene),
    { glass, gw, gh } = g,
    s = scene.scale,
    night = isNight(scene),
    weather = scene.o.weather,
    rand = rng(311);
  ctx.save();
  ctx.beginPath();
  ctx.rect(glass.x1, glass.y1, gw, gh);
  ctx.clip();

  // sky
  const sky = ctx.createLinearGradient(0, glass.y1, 0, glass.y2);
  if (night) {
    sky.addColorStop(0, '#0c1630');
    sky.addColorStop(0.7, '#1d2d55');
    sky.addColorStop(1, '#2c3a62');
  } else if (weather === 'rain') {
    sky.addColorStop(0, '#9fadb9');
    sky.addColorStop(1, '#cfd6db');
  } else {
    sky.addColorStop(0, '#9cc4e4');
    sky.addColorStop(1, '#e6eff4');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(glass.x1, glass.y1, gw, gh);

  if (night) {
    // stars and a crescent moon
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,240,${0.35 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(glass.x1 + rand() * gw, glass.y1 + rand() * gh * 0.5, (0.5 + rand() * 0.9) * s, 0, 7);
      ctx.fill();
    }
    const mx = glass.x1 + gw * 0.24,
      my = glass.y1 + gh * 0.17,
      mr = 9 * s;
    const halo = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 4);
    halo.addColorStop(0, 'rgba(255,248,220,.35)');
    halo.addColorStop(1, 'rgba(255,248,220,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#1a2a50';
    ctx.beginPath();
    ctx.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, 0, 7);
    ctx.fill();
  } else if (weather !== 'rain') {
    // a couple of soft clouds
    for (const [cx, cy, r] of [
      [0.25, 0.2, 14],
      [0.7, 0.12, 11],
    ]) {
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(
          glass.x1 + gw * cx + (i - 1.5) * r * 0.9 * s,
          glass.y1 + gh * cy + (i % 2) * -r * 0.35 * s,
          r * s,
          0,
          7,
        );
        ctx.fill();
      }
    }
  }

  // two layers of hills
  const hill = (base, amp, color, seed) => {
    const r = rng(seed);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(glass.x1, glass.y2);
    const n = 6,
      pts = Array.from({ length: n + 1 }, () => r());
    for (let i = 0; i <= n; i++) {
      const x = glass.x1 + (gw * i) / n,
        y = glass.y1 + gh * base - pts[i] * amp * s;
      if (i === 0) ctx.lineTo(x, y);
      else {
        const px = glass.x1 + (gw * (i - 0.5)) / n,
          py = glass.y1 + gh * base - ((pts[i - 1] + pts[i]) / 2) * amp * s - 6 * s;
        ctx.quadraticCurveTo(px, py, x, y);
      }
    }
    ctx.lineTo(glass.x2, glass.y2);
    ctx.closePath();
    ctx.fill();
  };
  const snow = weather === 'snow';
  hill(0.5, 26, night ? '#1a2440' : snow ? '#e8eef4' : '#8fa8a0', 5);
  hill(0.6, 18, night ? '#141c33' : snow ? '#dbe4ec' : '#6f8e74', 9);

  // a row of trees along the embankment
  for (let i = 0; i < 9; i++) {
    const tx = glass.x1 + (i + 0.3 + rand() * 0.4) * (gw / 9),
      th = (14 + rand() * 12) * s,
      ty = glass.y1 + gh * 0.66;
    ctx.fillStyle = night ? '#0f1528' : snow ? '#b9c8c4' : '#4f6e52';
    ctx.beginPath();
    ctx.moveTo(tx - th * 0.32, ty);
    ctx.lineTo(tx, ty - th);
    ctx.lineTo(tx + th * 0.32, ty);
    ctx.closePath();
    ctx.fill();
  }

  // embankment and rails
  const trackY = glass.y1 + gh * 0.68;
  ctx.fillStyle = night ? '#121a2e' : snow ? '#eef2f6' : '#7a8f6c';
  ctx.fillRect(glass.x1, trackY - 1 * s, gw, glass.y2 - trackY + 1 * s);
  ctx.fillStyle = night ? '#2a3350' : '#5b5048';
  ctx.fillRect(glass.x1, trackY, gw, 1.4 * s);
  // the street in front
  ctx.fillStyle = night ? '#0d1322' : snow ? '#f4f7fa' : '#9a9a90';
  ctx.fillRect(glass.x1, glass.y1 + gh * 0.86, gw, gh * 0.14);
  ctx.restore();
}

/** Seconds into the current train pass, or -1 when no train is passing. */
export function trainAge(scene, t) {
  if (!scene.win || !scene.o.live || t < TRAIN_FIRST) return -1;
  const age = (t - TRAIN_FIRST) % TRAIN_EVERY;
  return age < TRAIN_LEN ? age : -1;
}
export const trainOn = (scene, t) => trainAge(scene, t) >= 0;

/** A vintage green-and-brass steam train crossing the view from left to right. */
export function drawTrain(ctx, scene, t) {
  const age = trainAge(scene, t);
  if (age < 0) return;
  const g = windowGeom(scene),
    { glass, gw, gh } = g,
    s = scene.scale * 0.75,
    night = isNight(scene);
  const carW = 46 * s,
    engW = 54 * s,
    total = engW + 4 * (carW + 3 * s);
  const head = glass.x1 - 20 * s + (age / TRAIN_LEN) * (gw + total + 60 * s);
  const base = glass.y1 + gh * 0.68;
  ctx.save();
  ctx.beginPath();
  ctx.rect(glass.x1, glass.y1, gw, gh);
  ctx.clip();

  const green = '#2f5a3c',
    dark = '#1e2a22',
    brass = '#c9a24e',
    cream = '#e9dfc6';
  const wheel = (x, r) => {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(x, base - r, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = shade(brass, -0.1);
    ctx.lineWidth = 0.7 * s;
    ctx.stroke();
  };

  // carriages
  for (let i = 0; i < 4; i++) {
    const x2 = head - engW - 3 * s - i * (carW + 3 * s),
      x1 = x2 - carW,
      top = base - 22 * s;
    ctx.fillStyle = green;
    ctx.fillRect(x1, top + 3 * s, carW, 15 * s);
    ctx.fillStyle = cream;
    ctx.fillRect(x1, top + 3 * s, carW, 6 * s);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(x1 - 1 * s, top + 3.5 * s);
    ctx.quadraticCurveTo((x1 + x2) / 2, top - 1 * s, x2 + 1 * s, top + 3.5 * s);
    ctx.closePath();
    ctx.fill();
    for (let w = 0; w < 5; w++) {
      ctx.fillStyle = night ? '#ffd98a' : '#5d6f7c';
      ctx.fillRect(x1 + 3 * s + w * 8.6 * s, top + 4.2 * s, 5.6 * s, 3.6 * s);
    }
    if (night) {
      const glow = ctx.createLinearGradient(0, top, 0, top + 14 * s);
      glow.addColorStop(0, 'rgba(255,210,120,.25)');
      glow.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x1, top + 7 * s, carW, 10 * s);
    }
    ctx.fillStyle = brass;
    ctx.fillRect(x1, top + 17 * s, carW, 0.8 * s);
    wheel(x1 + 8 * s, 3 * s);
    wheel(x2 - 8 * s, 3 * s);
  }

  // locomotive
  const ex2 = head,
    ex1 = head - engW;
  ctx.fillStyle = green;
  ctx.fillRect(ex1, base - 26 * s, 16 * s, 20 * s); // cab
  ctx.fillStyle = dark;
  ctx.fillRect(ex1 - 1 * s, base - 28 * s, 18 * s, 3 * s); // cab roof
  ctx.fillStyle = night ? '#ffcf7a' : '#5d6f7c';
  ctx.fillRect(ex1 + 4 * s, base - 22 * s, 6 * s, 5 * s);
  ctx.fillStyle = green;
  ctx.beginPath();
  ctx.roundRect
    ? ctx.roundRect(ex1 + 15 * s, base - 20 * s, engW - 17 * s, 12 * s, [0, 6 * s, 6 * s, 0])
    : ctx.rect(ex1 + 15 * s, base - 20 * s, engW - 17 * s, 12 * s);
  ctx.fill(); // boiler
  for (const bx of [0.35, 0.62, 0.86]) {
    ctx.fillStyle = brass;
    ctx.fillRect(ex1 + 15 * s + (engW - 17 * s) * bx, base - 20 * s, 1 * s, 12 * s);
  }
  ctx.fillStyle = dark;
  ctx.fillRect(ex2 - 12 * s, base - 28 * s, 5 * s, 9 * s); // chimney
  ctx.fillRect(ex2 - 13 * s, base - 29.5 * s, 7 * s, 2 * s);
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.arc(ex2 - 24 * s, base - 21 * s, 2.6 * s, Math.PI, 0); // dome
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.fillRect(ex1, base - 8 * s, engW, 3 * s); // frame
  for (const wx of [0.2, 0.45, 0.7]) wheel(ex1 + engW * wx + 4 * s, 4.6 * s);
  wheel(ex2 - 3 * s, 2.6 * s);
  if (night) {
    const lamp = ctx.createRadialGradient(ex2 + 1 * s, base - 11 * s, 0, ex2 + 1 * s, base - 11 * s, 20 * s);
    lamp.addColorStop(0, 'rgba(255,236,190,.85)');
    lamp.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(ex2 - 19 * s, base - 31 * s, 40 * s, 40 * s);
  }

  // steam: puffs leave the chimney and drift back and up
  for (let i = 0; i < 14; i++) {
    const born = age - i * 0.28;
    if (born < 0) continue;
    const life = i * 0.28,
      px = ex2 - 9.5 * s - life * 22 * s * (1 + i * 0.05),
      py = base - 31 * s - life * 10 * s - Math.sin(i * 1.7) * 2 * s,
      r = (3.5 + life * 5.5) * s,
      a = Math.max(0, 0.55 - life * 0.12);
    ctx.fillStyle = night ? `rgba(190,200,220,${a * 0.7})` : `rgba(245,245,245,${a})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The window's foreground: the street lamp outside, glass reflections, mullions, frame and sill.
 * The lamp's light is added after night lighting so it stays bright.
 */
export function windowFrontLayer(scene, makeLayer) {
  const [c, ctx] = makeLayer(scene),
    g = windowGeom(scene),
    { glass, gw, gh } = g,
    s = scene.scale,
    night = isNight(scene),
    snow = scene.o.weather === 'snow';
  const lx = glass.x1 + gw * 0.7,
    lampTop = glass.y1 + gh * 0.3,
    ground = glass.y2 + 2 * s;
  const iron = '#1c1f22';

  // street lamp (clipped to the glass)
  ctx.save();
  ctx.beginPath();
  ctx.rect(glass.x1, glass.y1, gw, gh);
  ctx.clip();
  ctx.fillStyle = iron;
  ctx.fillRect(lx - 2.4 * s, lampTop + 22 * s, 4.8 * s, ground - lampTop - 22 * s); // post
  ctx.fillRect(lx - 4 * s, ground - 22 * s, 8 * s, 22 * s); // base
  ctx.fillRect(lx - 11 * s, lampTop + 34 * s, 22 * s, 2 * s); // ladder bar
  ctx.beginPath();
  ctx.moveTo(lx - 3.5 * s, lampTop + 24 * s);
  ctx.lineTo(lx + 3.5 * s, lampTop + 24 * s);
  ctx.lineTo(lx + 2.4 * s, lampTop + 30 * s);
  ctx.lineTo(lx - 2.4 * s, lampTop + 30 * s);
  ctx.closePath();
  ctx.fill();
  // lantern: tapered glass box, roof and finial
  const lw1 = 13 * s,
    lw2 = 8 * s,
    lh = 17 * s,
    ly = lampTop + 6 * s;
  const lantern = () => {
    ctx.beginPath();
    ctx.moveTo(lx - lw1 / 2, ly);
    ctx.lineTo(lx + lw1 / 2, ly);
    ctx.lineTo(lx + lw2 / 2, ly + lh);
    ctx.lineTo(lx - lw2 / 2, ly + lh);
    ctx.closePath();
  };
  lantern();
  ctx.fillStyle = night ? '#ffd27a' : '#c9d4da';
  ctx.fill();
  ctx.strokeStyle = iron;
  ctx.lineWidth = 1.3 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(lx, ly + lh);
  ctx.stroke();
  ctx.fillStyle = iron;
  ctx.beginPath();
  ctx.moveTo(lx - lw1 / 2 - 2 * s, ly + 0.5 * s);
  ctx.lineTo(lx + lw1 / 2 + 2 * s, ly + 0.5 * s);
  ctx.lineTo(lx, ly - 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lx, ly - 9.5 * s, 1.6 * s, 0, 7);
  ctx.fill();
  ctx.fillRect(lx - 3 * s, ly + lh, 6 * s, 2 * s);
  if (snow) {
    ctx.fillStyle = '#f4f7fb';
    ctx.beginPath();
    ctx.ellipse(lx, ly - 2.5 * s, lw1 / 2 + 1 * s, 2.2 * s, 0, Math.PI, 0);
    ctx.fill();
  }

  // glass: a faint cool tint and a diagonal reflection
  const refl = ctx.createLinearGradient(glass.x1, glass.y1, glass.x2, glass.y2);
  refl.addColorStop(0, 'rgba(255,255,255,.10)');
  refl.addColorStop(0.35, 'rgba(255,255,255,0)');
  refl.addColorStop(0.55, 'rgba(255,255,255,.07)');
  refl.addColorStop(0.62, 'rgba(255,255,255,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(glass.x1, glass.y1, gw, gh);
  ctx.restore();

  // frame, mullions and sill (painted wood)
  const paint = '#efe8dc',
    edge = shade(paint, -0.16);
  const bar = (x, y, w, h) => {
    ctx.fillStyle = paint;
    ctx.fillRect(x, y, w, h);
  };
  ctx.save();
  ctx.shadowColor = 'rgba(60,40,20,.28)';
  ctx.shadowBlur = 8 * s;
  ctx.shadowOffsetY = 3 * s;
  ctx.beginPath();
  ctx.rect(g.x1, g.y1, g.x2 - g.x1, g.y2 - g.y1);
  ctx.rect(glass.x1, glass.y1, gw, gh);
  ctx.fillStyle = paint;
  ctx.fill('evenodd');
  ctx.restore();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1 * s;
  ctx.strokeRect(glass.x1, glass.y1, gw, gh);
  bar(glass.x1 + gw / 2 - 2.5 * s, glass.y1, 5 * s, gh); // vertical mullion
  bar(glass.x1, glass.y1 + gh * 0.42 - 2.5 * s, gw, 5 * s); // horizontal mullion
  ctx.fillStyle = 'rgba(0,0,0,.08)';
  ctx.fillRect(glass.x1 + gw / 2 + 2.5 * s, glass.y1, 1 * s, gh);
  ctx.fillRect(glass.x1, glass.y1 + gh * 0.42 + 2.5 * s, gw, 1 * s);
  // sill
  ctx.save();
  ctx.shadowColor = 'rgba(60,40,20,.3)';
  ctx.shadowBlur = 5 * s;
  ctx.shadowOffsetY = 3 * s;
  bar(g.x1 - 7 * s, g.y2 - 1 * s, g.x2 - g.x1 + 14 * s, 7 * s);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.fillRect(g.x1 - 7 * s, g.y2 - 1 * s, g.x2 - g.x1 + 14 * s, 0.8 * s);
  if (snow) {
    ctx.fillStyle = '#f6f9fc';
    ctx.beginPath();
    ctx.ellipse((g.x1 + g.x2) / 2, glass.y2 - 0.5 * s, gw * 0.48, 3.2 * s, 0, Math.PI, 0);
    ctx.fill();
  }

  applyLight(ctx, scene);

  // the lamp's light, added after night lighting so it glows
  if (night) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(glass.x1, glass.y1, gw, gh);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const cy = ly + lh / 2;
    let halo = ctx.createRadialGradient(lx, cy, 0, lx, cy, 60 * s);
    halo.addColorStop(0, 'rgba(255,214,140,.75)');
    halo.addColorStop(0.25, 'rgba(255,190,100,.25)');
    halo.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(lx - 60 * s, cy - 60 * s, 120 * s, 120 * s);
    halo = ctx.createRadialGradient(lx, ground - 4 * s, 0, lx, ground - 4 * s, 46 * s);
    halo.addColorStop(0, 'rgba(255,200,120,.35)');
    halo.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = halo;
    ctx.save();
    ctx.translate(0, ground - 4 * s);
    ctx.scale(1, 0.28);
    ctx.beginPath();
    ctx.arc(lx, 0, 46 * s, 0, 7);
    ctx.restore();
    ctx.fill();
    ctx.restore();
    lantern();
    ctx.fillStyle = 'rgba(255,226,160,.9)';
    ctx.fill();
    // a soft spill of street light through the window onto the wall
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const spill = ctx.createRadialGradient(lx, g.y2, 0, lx, g.y2, 110 * s);
    spill.addColorStop(0, 'rgba(255,200,130,.10)');
    spill.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = spill;
    ctx.fillRect(lx - 110 * s, g.y2 - 110 * s, 220 * s, 220 * s);
    ctx.restore();
  }
  return c;
}
