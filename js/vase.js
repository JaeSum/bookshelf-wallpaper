/** The vase on the bottom shelf: flowers or wizard wands. */

import { rng, shade } from './core.js';
import { noise } from './textures.js';

/* flowers */
const FCOL = {
  tulip: ['#e44d5c', '#f49ab0', '#f5cf55', '#fff3e3', '#b46fd0', '#f0874a'],
  rose: ['#b81f37', '#ee9bb0', '#fbe1e6', '#f3be4f', '#d94a5f'],
  daisy: ['#ffffff'],
  sunflower: ['#f2b705'],
  lavender: ['#8f7cc6', '#a28ed9', '#7d69b5'],
};

function tulipHead(ctx, r, c) {
  const grad = ctx.createLinearGradient(-r, 0, r, 0);
  grad.addColorStop(0, shade(c, -0.1));
  grad.addColorStop(0.45, c);
  grad.addColorStop(1, shade(c, -0.18));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, -r * 0.2);
  ctx.quadraticCurveTo(-r * 0.95, -r * 1.6, -r * 0.35, -r * 2);
  ctx.lineTo(-r * 0.05, -r * 1.55);
  ctx.lineTo(r * 0.3, -r * 2.05);
  ctx.quadraticCurveTo(r * 0.98, -r * 1.6, r * 0.85, -r * 0.2);
  ctx.quadraticCurveTo(0, r * 0.55, -r * 0.85, -r * 0.2);
  ctx.fill();
  ctx.strokeStyle = shade(c, -0.25);
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.moveTo(-r * 0.05, -r * 1.55);
  ctx.quadraticCurveTo(-r * 0.1, -r * 0.6, 0, r * 0.2);
  ctx.stroke();
}

function roseHead(ctx, r, c) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28;
    ctx.fillStyle = shade(c, -0.12);
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.45 - r * 0.2, r * 0.62, r * 0.48, a, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(0, -r * 0.25, r * 0.78, 0, 7);
  ctx.fill();
  ctx.strokeStyle = shade(c, -0.28);
  ctx.lineWidth = r * 0.08;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(r * 0.06 * i, -r * 0.25 - r * 0.04 * i, r * (0.62 - i * 0.14), i * 1.3, i * 1.3 + 4.2);
    ctx.stroke();
  }
}

function daisyHead(ctx, r) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.28;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = 'rgba(120,110,90,.25)';
    ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.62, r * 0.16, r * 0.5, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const grad = ctx.createRadialGradient(-r * 0.08, -r * 0.08, 0, 0, 0, r * 0.3);
  grad.addColorStop(0, '#f7cf3d');
  grad.addColorStop(1, '#d39a12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, 7);
  ctx.fill();
}

function sunHead(ctx, r) {
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 20; i++) {
      const a = ((i + j * 0.5) / 20) * 6.28;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = j ? '#f5c21b' : '#e0a400';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.7, r * 0.15, r * 0.42, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.45);
  grad.addColorStop(0, '#3e2410');
  grad.addColorStop(1, '#6b4319');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,150,.25)';
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      d = Math.sqrt(i / 30) * r * 0.4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.03, 0, 7);
    ctx.fill();
  }
}

const WAND_WOODS = [
  '#3a2a1f',
  '#5b3d27',
  '#2a211c',
  '#6e4b2d',
  '#4a3324',
  '#8a6a4a',
  '#7b5a3a',
  '#d8cbb2',
  '#211a17',
];

/**
 * A straight wizard wand from p0 (inside the vase) to tip, with a carved handle and metal collar.
 */
function wandStick(ctx, s, vx, base, mouth, scale) {
  const p0 = s.p0,
    p1 = s.tip,
    N = 40,
    L = [],
    Rr = [],
    C = [];
  const at = (t) => [p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t, p1.x - p0.x, p1.y - p0.y];
  const st = s.style,
    G = s.G; // G = where the carved handle meets the shaft, above the vase mouth
  const width = (t) => {
    if (t < G) {
      let w = 8.6;
      if (st === 0) w += Math.sin(t * 90) * 0.5;
      if (st === 3) w += Math.sin(t * 55) * 1.1;
      if (t < 0.1) w += 1.6;
      return w * scale;
    } // carved handle
    if (t < G + 0.035) return 10.2 * scale; // guard / collar
    let w = 6.2 - 4.6 * Math.pow((t - G) / (1 - G), 0.85);
    if (st === 1) for (const n of [0.62, 0.74, 0.86]) w += 1.6 * Math.max(0, 1 - Math.abs(t - n) / 0.025); // knobbly nodes
    if (st === 3) w += Math.sin(t * 70) * 0.45; // twisting vine
    return Math.max(1.2, w) * scale;
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      [px, py, dx, dy] = at(t),
      l = Math.hypot(dx, dy) || 1,
      w = width(t) / 2;
    L.push([px - (dy / l) * w, py + (dx / l) * w]);
    Rr.push([px + (dy / l) * w, py - (dx / l) * w]);
    C.push([px, py, dx / l, dy / l, w]);
  }
  const poly = () => {
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (const q of L) ctx.lineTo(q[0], q[1]);
    for (const q of [...Rr].reverse()) ctx.lineTo(q[0], q[1]);
    ctx.closePath();
  };
  poly();
  ctx.fillStyle = s.col;
  ctx.fill();
  // shading: lit left edge, shadowed right edge, dark outline
  ctx.save();
  poly();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,240,220,.30)';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  L.forEach((q, i) => {
    const o = [q[0] + (C[i][0] - q[0]) * 0.35, q[1] + (C[i][1] - q[1]) * 0.35];
    i ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]);
  });
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.30)';
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  Rr.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.stroke();
  // carving on the handle
  const dark = shade(s.col, -0.18),
    light = shade(s.col, 0.16);
  for (let i = 0; i < N * G; i++) {
    const [px, py, ux, uy, w] = C[i];
    if (st === 0 && i % 2 === 0) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.moveTo(px - uy * w - ux * 2 * scale, py + ux * w - uy * 2 * scale);
      ctx.lineTo(px + uy * w + ux * 2 * scale, py - ux * w + uy * 2 * scale);
      ctx.stroke();
    } // spiral grooves
    if ((st === 1 || st === 3) && i % 4 === 0) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.1 * scale;
      ctx.beginPath();
      ctx.moveTo(px - uy * w, py + ux * w);
      ctx.lineTo(px + uy * w, py - ux * w);
      ctx.stroke();
    } // grip rings
    if (st === 2 && i % 3 === 0) {
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(px, py, 1 * scale, 0, 7);
      ctx.fill();
    } // studded
  }
  ctx.restore();
  poly();
  ctx.strokeStyle = 'rgba(18,10,4,.55)';
  ctx.lineWidth = 0.8 * scale;
  ctx.stroke();
  // collar band (brass or silver) between handle and shaft
  const gi = Math.round(N * (G + 0.017)),
    [gx, gy, gux, guy, gw] = C[gi];
  ctx.fillStyle = s.band;
  ctx.beginPath();
  ctx.ellipse(gx, gy, gw + 0.6 * scale, 2.2 * scale, Math.atan2(guy, gux) + Math.PI / 2, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.beginPath();
  ctx.ellipse(
    gx - guy * gw * 0.4,
    gy + gux * gw * 0.4,
    gw * 0.35,
    0.8 * scale,
    Math.atan2(guy, gux) + Math.PI / 2,
    0,
    7,
  );
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,.65)';
  ctx.beginPath();
  ctx.arc(p1.x, p1.y, 0.9 * scale, 0, 7);
  ctx.fill();
}

/**
 * Draws the vase and its contents (flowers or up to 5 wizard wands) standing on the bottom shelf.
 */
export function drawVase(ctx, vx, base, scale, cfg, seed, scene) {
  const rand = rng(seed * 31 + cfg.count),
    n = Math.max(1, Math.min(cfg.type === 'wand' ? 5 : 15, cfg.count | 0)),
    H = 100 * scale,
    mouth = base - H,
    maxRise = 120 * scale;
  const types =
    cfg.type === 'mixed'
      ? ['rose', 'tulip', 'daisy', 'lavender', 'tulip', 'rose', 'daisy', 'sunflower']
      : [cfg.type];
  const wands = cfg.type === 'wand';
  const stems = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1),
      type = types[i % types.length],
      a = -0.62 + t * 1.0 + (rand() - 0.5) * 0.18;
    let len =
      (type === 'wand' ? 132 : type === 'sunflower' ? 118 : type === 'lavender' ? 122 : 108) *
      scale *
      (0.84 + rand() * 0.26) *
      (1 - Math.abs(t - 0.55) * 0.3);
    len = Math.min(len, maxRise / Math.max(0.5, Math.cos(a)));
    const tip = {
      x: vx + Math.sin(a) * len * 0.75,
      y: Math.max(mouth - maxRise, mouth - Math.cos(a) * len),
    };
    const cols = type === 'wand' ? WAND_WOODS : FCOL[type];
    stems.push({
      type,
      a,
      len,
      tip,
      col: cols[Math.floor(rand() * cols.length)],
      leaf: rand(),
      sz: 0.85 + rand() * 0.3,
      style: Math.floor(rand() * 4),
      band: rand() > 0.5 ? '#c9a24e' : '#c7ccd3',
    });
  }
  if (wands) {
    // straight wands that pass through the vase opening, fanned out from the neck
    const neckW = (cfg.style === 'terracotta' ? 30 : 22) * scale;
    stems.length = 0;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1),
        a = (t - 0.5) * Math.min(0.62, 0.16 * (n - 1)) + (rand() - 0.5) * 0.05,
        dx = Math.sin(a),
        dy = -Math.cos(a);
      const mx = vx + (t - 0.5) * neckW * 0.5,
        inside = 46 * scale,
        vis = Math.min((96 + rand() * 22) * scale, maxRise / Math.cos(a));
      stems.push({
        type: 'wand',
        a,
        len: vis,
        p0: {
          x: mx - dx * inside,
          y: mouth - dy * inside,
        },
        tip: {
          x: mx + dx * vis,
          y: mouth + dy * vis,
        },
        G: inside / (inside + vis) + 0.2,
        col: WAND_WOODS[Math.floor(rand() * WAND_WOODS.length)],
        style: Math.floor(rand() * 4),
        band: rand() > 0.5 ? '#c9a24e' : '#c7ccd3',
      });
    }
  }
  stems.sort((p, q) => p.len - q.len);
  if (wands && scene)
    scene.wands = stems.map((s) => ({
      x: s.tip.x,
      y: s.tip.y,
      a: s.a,
    }));
  const stemPath = (s) => {
    ctx.beginPath();
    ctx.moveTo(vx + (s.tip.x - vx) * 0.08, base - 30 * scale);
    ctx.quadraticCurveTo(vx + (s.tip.x - vx) * 0.25, mouth - s.len * 0.35, s.tip.x, s.tip.y);
  };
  const drawStems = () => {
    for (const s of stems) {
      if (s.type === 'wand') {
        wandStick(ctx, s, vx, base, mouth, scale);
        continue;
      }
      ctx.strokeStyle = s.type === 'lavender' ? '#6f8a52' : '#58793c';
      ctx.lineWidth = (s.type === 'lavender' ? 1.4 : 2.4) * scale;
      ctx.lineCap = 'round';
      stemPath(s);
      ctx.stroke();
      if (s.type !== 'lavender') {
        const lx = vx + (s.tip.x - vx) * 0.45,
          ly = mouth - s.len * 0.42,
          ang = s.a + (s.leaf > 0.5 ? 0.9 : -0.9);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang);
        ctx.fillStyle = s.leaf > 0.5 ? '#6b8f47' : '#557a37';
        ctx.beginPath();
        ctx.ellipse(0, -9 * scale, 4 * scale, 13 * scale, 0, 0, 7);
        ctx.fill();
        ctx.restore();
      }
    }
  };
  // vase body shape
  const vw = cfg.style === 'glass' ? 50 * scale : 62 * scale,
    neck = cfg.style === 'terracotta' ? 30 * scale : 22 * scale;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(vx - neck / 2, mouth);
    ctx.bezierCurveTo(
      vx - neck / 2,
      mouth + 18 * scale,
      vx - vw / 2 - 8 * scale,
      mouth + 40 * scale,
      vx - vw / 2,
      base - 34 * scale,
    );
    ctx.quadraticCurveTo(vx - vw / 2 + 4 * scale, base, vx - vw * 0.32, base);
    ctx.lineTo(vx + vw * 0.32, base);
    ctx.quadraticCurveTo(vx + vw / 2 - 4 * scale, base, vx + vw / 2, base - 34 * scale);
    ctx.bezierCurveTo(
      vx + vw / 2 + 8 * scale,
      mouth + 40 * scale,
      vx + neck / 2,
      mouth + 18 * scale,
      vx + neck / 2,
      mouth,
    );
    ctx.closePath();
  };
  // contact shadow + wall shadow
  ctx.save();
  ctx.shadowColor = 'rgba(80,50,25,.25)';
  ctx.shadowBlur = 14 * scale;
  ctx.shadowOffsetX = 8 * scale + S_OFF;
  ctx.fillStyle = '#000';
  ctx.translate(-S_OFF, 0);
  body();
  ctx.fill();
  ctx.restore();
  const cgrad = ctx.createLinearGradient(0, base - 4 * scale, 0, base + 4 * scale);
  cgrad.addColorStop(0, 'rgba(40,22,8,0)');
  cgrad.addColorStop(0.6, 'rgba(40,22,8,.45)');
  cgrad.addColorStop(1, 'rgba(40,22,8,0)');
  ctx.fillStyle = cgrad;
  ctx.fillRect(vx - vw * 0.42, base - 3 * scale, vw * 0.84, 6 * scale);
  if (cfg.style === 'glass') {
    drawStems();
    if (wands) {
      ctx.fillStyle = 'rgba(60,70,70,.25)';
      ctx.beginPath();
      ctx.ellipse(vx, mouth, neck / 2, 2.4 * scale, 0, 0, 7);
      ctx.fill();
    }
    ctx.save();
    body();
    ctx.clip();
    ctx.fillStyle = 'rgba(205,228,222,.30)';
    ctx.fillRect(vx - vw, mouth, vw * 2, H);
    ctx.fillStyle = 'rgba(150,190,160,.25)';
    ctx.fillRect(vx - vw, base - H * 0.55, vw * 2, H * 0.55);
    const hl = ctx.createLinearGradient(vx - vw / 2, 0, vx + vw / 2, 0);
    hl.addColorStop(0, 'rgba(255,255,255,.05)');
    hl.addColorStop(0.22, 'rgba(255,255,255,.55)');
    hl.addColorStop(0.32, 'rgba(255,255,255,.06)');
    hl.addColorStop(0.85, 'rgba(255,255,255,.18)');
    hl.addColorStop(1, 'rgba(255,255,255,.02)');
    ctx.fillStyle = hl;
    ctx.fillRect(vx - vw, mouth, vw * 2, H);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 1.2 * scale;
    body();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,140,135,.35)';
    ctx.lineWidth = 0.8 * scale;
    body();
    ctx.stroke();
  } else {
    if (!wands) drawStems();
    const base1 = cfg.style === 'terracotta' ? '#c8714f' : '#efe6da',
      grad = ctx.createLinearGradient(vx - vw / 2, 0, vx + vw / 2, 0);
    grad.addColorStop(0, shade(base1, -0.12));
    grad.addColorStop(0.28, shade(base1, 0.06));
    grad.addColorStop(0.42, shade(base1, 0.02));
    grad.addColorStop(1, shade(base1, -0.22));
    ctx.fillStyle = grad;
    body();
    ctx.fill();
    ctx.save();
    body();
    ctx.clip();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = ctx.createPattern(noise(), 'repeat');
    ctx.fillRect(vx - vw, mouth, vw * 2, H);
    ctx.globalAlpha = 1;
    if (cfg.style === 'terracotta') {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(vx - vw, mouth + 10 * scale, vw * 2, 2 * scale);
    }
    ctx.restore();
    ctx.fillStyle = shade(base1, -0.3);
    ctx.beginPath();
    ctx.ellipse(vx, mouth, neck / 2, 2.6 * scale, 0, 0, 7);
    ctx.fill();
    if (wands) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(vx - 200 * scale, mouth - 400 * scale, 400 * scale, 400 * scale);
      ctx.ellipse(vx, mouth, neck / 2, 2.6 * scale, 0, 0, Math.PI);
      ctx.clip();
      drawStems();
      ctx.restore();
      ctx.strokeStyle = shade(base1, 0.04);
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.ellipse(vx, mouth, neck / 2, 2.6 * scale, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 0.6 * scale;
      ctx.beginPath();
      ctx.ellipse(vx, mouth + 0.6 * scale, neck / 2, 2.6 * scale, 0, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  }
  // flower heads
  for (const s of stems) {
    if (s.type === 'wand') continue;
    ctx.save();
    ctx.translate(s.tip.x, s.tip.y);
    if (s.type === 'lavender') {
      ctx.rotate(s.a);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 2 ? s.col : shade(s.col, -0.1);
        ctx.beginPath();
        ctx.ellipse(
          (i % 2 ? 1 : -1) * 2.2 * scale,
          i * 3.4 * scale,
          2.2 * scale,
          3.2 * scale,
          i % 2 ? 0.5 : -0.5,
          0,
          7,
        );
        ctx.fill();
      }
    } else {
      ctx.rotate(s.a * 0.6);
      const rr =
        (s.type === 'sunflower' ? 20 : s.type === 'daisy' ? 14 : s.type === 'rose' ? 12 : 12) * scale * s.sz;
      if (s.type === 'tulip') tulipHead(ctx, rr, s.col);
      else if (s.type === 'rose') roseHead(ctx, rr, s.col);
      else if (s.type === 'daisy') daisyHead(ctx, rr);
      else sunHead(ctx, rr);
    }
    ctx.restore();
  }
}

const S_OFF = 20000;
