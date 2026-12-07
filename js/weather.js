/** Falling snow and rain, rain splashes, and snow that settles on shelves and books. */

import { md, rng } from './core.js';
import { lightAt } from './lighting.js';

function flakeSprite(soft) {
  const key = soft ? 's' : 'h';
  flakeSprite.c = flakeSprite.c || {};
  if (flakeSprite.c[key]) return flakeSprite.c[key];
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const ctx = c.getContext('2d');
  if (soft) {
    const grad = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    grad.addColorStop(0, 'rgba(255,255,255,.9)');
    grad.addColorStop(0.35, 'rgba(255,255,255,.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 48, 48);
  } else {
    ctx.shadowColor = 'rgba(80,70,60,.35)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    const grad = ctx.createRadialGradient(24, 24, 0, 24, 24, 9);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.75, 'rgba(255,255,255,.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(24, 24, 9, 0, 7);
    ctx.fill();
  }
  return (flakeSprite.c[key] = c);
}

function streakSprite(dark) {
  const key = dark ? 'd' : 'l';
  streakSprite.c = streakSprite.c || {};
  if (streakSprite.c[key]) return streakSprite.c[key];
  const c = document.createElement('canvas');
  c.width = 6;
  c.height = 96;
  const ctx = c.getContext('2d'),
    col = dark ? '215,228,240' : '92,116,140';
  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, `rgba(${col},0)`);
  grad.addColorStop(0.75, `rgba(${col},.55)`);
  grad.addColorStop(1, `rgba(${col},.95)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(1.5, 0, 3, 96, 1.5) : ctx.rect(1.5, 0, 3, 96);
  ctx.fill();
  return (streakSprite.c[key] = c);
}

function makeParts(scene) {
  const rand = rng(97),
    area = (scene.W * scene.H) / (1600 * 900),
    n = Math.round((scene.o.weather === 'rain' ? 300 : 230) * Math.min(2.5, Math.max(0.6, area))),
    a = [];
  for (let i = 0; i < n; i++)
    a.push({
      x: rand() * scene.W,
      y: rand() * scene.H,
      z: Math.pow(rand(), 1.6),
      ph: rand() * 6.28,
      q: rand(),
    });
  return a;
}

/**
 * Falling snow or rain for time t. Particles are seeded once, so motion is deterministic.
 */
export function drawWeather(ctx, scene, t) {
  const { W, H } = scene,
    u = Math.min(W, H) / 1000;
  if (!scene.parts) scene.parts = makeParts(scene);
  const gust = Math.sin(t * 0.17) * 0.6 + Math.sin(t * 0.071 + 1.3) * 0.4;
  if (scene.o.weather === 'snow') {
    const hard = flakeSprite(false),
      soft = flakeSprite(true);
    for (const p of scene.parts) {
      const near = p.z > 0.82 && p.ph < 2.1,
        sz = near ? (9 + p.q * 9) * u : (1.4 + p.z * 5) * u,
        vy = (13 + p.z * 42) * u * (near ? 1.2 : 1);
      const drift = (10 + 20 * gust) * u * (0.3 + p.z) * t,
        wob = Math.sin(t * (0.5 + p.z * 0.9) + p.ph) * (5 + 16 * p.z) * u;
      const y = md(p.y + vy * t, H + 60 * u) - 30 * u,
        xx = md(p.x + drift + wob, W + 40 * u) - 20 * u;
      const lit = scene.night ? 0.25 + 0.75 * lightAt(scene, xx, y) : 1;
      ctx.globalAlpha = (near ? 0.32 : 0.45 + 0.5 * p.z) * lit;
      ctx.drawImage(near ? soft : hard, xx - sz * 2, y - sz * 2, sz * 4, sz * 4);
    }
    ctx.globalAlpha = 1;
  } else if (scene.o.weather === 'rain') {
    const sp = streakSprite(scene.dark),
      ang = 0.12 + gust * 0.08,
      E = Math.hypot(W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(ang);
    for (const p of scene.parts) {
      const vy = (1300 + p.z * 1100) * u,
        len = (26 + p.z * 60) * u,
        wd = (0.8 + p.z * 1.8) * u * 1.2;
      const y = md((p.y * E) / H + vy * t, E + len) - E / 2 - len,
        xx = (p.x * E) / W - E / 2;
      const lit = scene.night ? 0.3 + 0.7 * lightAt(scene, W / 2 + xx, H / 2 + y) : 1;
      ctx.globalAlpha = (0.22 + 0.5 * p.z) * lit;
      ctx.drawImage(sp, xx - wd / 2, y, wd, len);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

/**
 * Short-lived rain splashes along the shelf edges.
 */
export function drawSplashes(ctx, scene, t) {
  if (scene.o.weather !== 'rain') return;
  const scale = scene.scale,
    col = scene.dark ? '215,228,240' : '110,130,150';
  for (const [ri, row] of scene.rows.entries()) {
    const n = Math.round((row.R - row.L) / (60 * scale));
    for (let i = 0; i < n; i++) {
      const per = 0.55 + ((i * 7 + ri * 3) % 10) / 10,
        ph = (((i * 13 + ri * 29) % 17) / 17) * per,
        cyc = Math.floor((t + ph) / per),
        age = t + ph - cyc * per;
      if (age > 0.32) continue;
      const rand = rng(i * 977 + ri * 131 + cyc * 7919),
        px = row.L + rand() * (row.R - row.L),
        py = row.base + 5 * scale,
        a = 1 - age / 0.32;
      const lit = scene.night ? 0.3 + 0.7 * lightAt(scene, px, py) : 1;
      ctx.strokeStyle = `rgba(${col},${0.55 * a * lit})`;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.ellipse(px, py, (3 + age * 34) * scale, (1 + age * 6) * scale, 0, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = `rgba(${col},${0.6 * a * lit})`;
      for (let j = 0; j < 3; j++) {
        const dx = (j - 1) * (4 + age * 26) * scale,
          dy = -Math.sin((age / 0.32) * Math.PI) * (5 + j * 2) * scale;
        ctx.beginPath();
        ctx.arc(px + dx, py + dy, 0.9 * scale, 0, 7);
        ctx.fill();
      }
    }
  }
}

/* snow that has settled on the shelves and books */
/**
 * Path through the given heights using quadratic curves, for smooth snow shapes.
 */
function mound(ctx, x1, x2, yBase, hs) {
  const n = hs.length - 1,
    P = hs.map((h, i) => [x1 + ((x2 - x1) * i) / n, yBase - h]);
  ctx.beginPath();
  ctx.moveTo(x1, yBase);
  ctx.lineTo(P[0][0], P[0][1]);
  for (let i = 1; i < n; i++)
    ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
  ctx.lineTo(P[n][0], P[n][1]);
  ctx.quadraticCurveTo(x2 + ((x2 - x1) / n) * 0.15, yBase, x2, yBase);
  ctx.closePath();
}

export function snowFill(ctx, top, bot) {
  const grad = ctx.createLinearGradient(0, top, 0, bot);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#f6f8fc');
  grad.addColorStop(1, '#dfe6f0');
  return grad;
}

/**
 * A soft drift of settled snow along a shelf, built from smoothed random heights.
 */
export function snowRidge(ctx, x1, x2, yBase, hMax, scale, seed) {
  const rand = rng(seed),
    n = Math.max(4, Math.round((x2 - x1) / (38 * scale))),
    raw = [];
  for (let i = 0; i <= n; i++) raw.push(0.62 + 0.38 * rand());
  const hs = raw.map((v, i) => {
    const avg = (v + (raw[i - 1] ?? v) + (raw[i + 1] ?? v)) / 3,
      t = i / n,
      edge = Math.min(1, Math.min(t, 1 - t) * n * 0.9 + 0.35);
    return hMax * avg * edge;
  });
  mound(ctx, x1, x2, yBase, hs);
  ctx.fillStyle = snowFill(ctx, yBase - hMax, yBase);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.fillRect(x1, yBase - hMax, x2 - x1, Math.max(1, 0.8 * scale));
  ctx.restore();
}

/**
 * A small mound of snow on top of a book.
 */
export function snowCap(ctx, w, cap, scale, seed) {
  const rand = rng(seed),
    hs = [
      cap * 0.32,
      cap * (0.78 + 0.22 * rand()),
      cap * (0.85 + 0.15 * rand()),
      cap * (0.7 + 0.3 * rand()),
      cap * 0.32,
    ];
  ctx.save();
  ctx.shadowColor = 'rgba(90,110,140,.30)';
  ctx.shadowBlur = 2 * scale;
  ctx.shadowOffsetY = 0.8 * scale;
  mound(ctx, -1.2 * scale, w + 1.2 * scale, cap + 1.5 * scale, hs);
  ctx.fillStyle = snowFill(ctx, 0, cap + 1.5 * scale);
  ctx.fill();
  ctx.restore();
}
