/** Wand spells for the live wallpaper: light charm, spell bolt, levitation and light butterflies. */

import { ease, hexA, md, rng } from './core.js';

const MAGIC_EVERY = 10;

const MAGIC_LEN = 4.2;

const SPELLS = ['light', 'bolt', 'levitate', 'butterflies'];

const SPELL_COLS = ['#ff5d5d', '#7dffb0', '#7ec8ff', '#ffd36b', '#d8a8ff'];

/**
 * Which spell (if any) is happening at time t. Spells start every MAGIC_EVERY seconds from a random wand.
 */
export function magicState(scene, t, avoid) {
  if (!(scene.wands && scene.wands.length && scene.o.live)) return null;
  const tt = t - 2;
  if (tt < 0) return null;
  const cyc = Math.floor(tt / MAGIC_EVERY),
    age = tt - cyc * MAGIC_EVERY;
  if (age > MAGIC_LEN) return null;
  const rand = rng(cyc * 7919 + 13),
    w = scene.wands[Math.floor(rand() * scene.wands.length)],
    kind = SPELLS[md(cyc + Math.floor(rand() * 4), 4)],
    col = SPELL_COLS[Math.floor(rand() * SPELL_COLS.length)];
  let book = null;
  if (kind === 'levitate') {
    const bs = scene.books.filter((b) => b.b.id !== avoid);
    book = bs.length ? bs[Math.floor(rand() * bs.length)] : null;
  }
  return {
    kind,
    w,
    age,
    cyc,
    col,
    book,
    A: Math.min(1, age / 0.3) * Math.min(1, (MAGIC_LEN - age) / 0.8),
    seed: cyc * 131 + 7,
  };
}

export const magicOn = (scene, t) => !!magicState(scene, t);

/**
 * How high the levitated book floats at this moment of the spell, in px.
 */
export function levitation(spell, scale) {
  if (!spell || spell.kind !== 'levitate' || !spell.book) return 0;
  const a = spell.age,
    up = Math.min(1, a / 1.1),
    down = Math.min(1, Math.max(0, (MAGIC_LEN - 0.2 - a) / 1));
  return 74 * scale * ease(Math.min(up, down)) + Math.sin(a * 3.2) * 4 * scale * Math.min(up, down);
}

function star(ctx, px, py, sz) {
  ctx.beginPath();
  ctx.moveTo(px, py - sz * 2.2);
  ctx.lineTo(px + sz * 0.5, py - sz * 0.5);
  ctx.lineTo(px + sz * 2.2, py);
  ctx.lineTo(px + sz * 0.5, py + sz * 0.5);
  ctx.lineTo(px, py + sz * 2.2);
  ctx.lineTo(px - sz * 0.5, py + sz * 0.5);
  ctx.lineTo(px - sz * 2.2, py);
  ctx.lineTo(px - sz * 0.5, py - sz * 0.5);
  ctx.closePath();
  ctx.fill();
}

/**
 * Renders the current spell with additive blending so it glows over the scene.
 */
export function drawMagic(ctx, scene, spell, lift) {
  if (!spell) return;
  const scale = scene.scale,
    { w, age, A, col } = spell,
    rand = rng(spell.seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = (px, py, rad, c, a) => {
    const grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
    grad.addColorStop(0, `rgba(255,252,240,${a})`);
    grad.addColorStop(0.25, hexA(c, a * 0.6));
    grad.addColorStop(1, hexA(c, 0));
    ctx.fillStyle = grad;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  };
  const pulse = 1 + 0.2 * Math.sin(age * 16);
  if (spell.kind === 'light') {
    glow(w.x, w.y, 150 * scale * pulse, '#fff1c9', 0.55 * A);
    glow(w.x, w.y, 34 * scale * pulse, '#ffffff', 0.95 * A);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283 + age * 0.6,
        len = (70 + 40 * Math.sin(age * 3 + i * 1.7)) * scale;
      const grad = ctx.createLinearGradient(w.x, w.y, w.x + Math.cos(a) * len, w.y + Math.sin(a) * len);
      grad.addColorStop(0, `rgba(255,250,225,${0.7 * A})`);
      grad.addColorStop(1, 'rgba(255,250,225,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = (i % 2 ? 1.2 : 2.4) * scale;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + Math.cos(a) * len, w.y + Math.sin(a) * len);
      ctx.stroke();
    }
  } else {
    glow(w.x, w.y, 28 * scale * pulse, col, 0.9 * A);
  }
  if (spell.kind === 'bolt') {
    const tx = Math.max(scene.W * 0.08, Math.min(scene.W * 0.92, w.x + (rand() - 0.25) * scene.W * 0.4)),
      ty = Math.max(scene.H * 0.06, w.y - (170 + rand() * 120) * scale),
      cx = (w.x + tx) / 2 + (rand() - 0.5) * 160 * scale,
      cy = Math.min(w.y, ty) - 40 * scale;
    const grow = Math.min(1, age / 0.45),
      beam = age < 1.8 ? 1 : Math.max(0, 1 - (age - 1.8) / 0.5),
      pt = (u) => {
        const m = 1 - u;
        return [m * m * w.x + 2 * m * u * cx + u * u * tx, m * m * w.y + 2 * m * u * cy + u * u * ty];
      };
    if (beam > 0) {
      for (const [lw, c, a] of [
        [9, col, 0.28],
        [4, col, 0.6],
        [1.8, '#ffffff', 0.95],
      ]) {
        ctx.strokeStyle = hexA(c, a * A * beam);
        ctx.lineWidth = lw * scale * (1 + 0.15 * Math.sin(age * 40));
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 30 * grow; i++) {
          const [px, py] = pt(i / 30);
          const j = Math.sin(i * 1.7 + age * 30) * 1.2 * scale;
          i ? ctx.lineTo(px + j, py + j) : ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
    }
    if (age > 0.45) {
      const ba = age - 0.45;
      glow(tx, ty, (40 + ba * 30) * scale, col, Math.max(0, 0.8 - ba * 0.25) * A);
      for (let i = 0; i < 44; i++) {
        const an = rand() * 6.283,
          sp = (50 + rand() * 150) * scale,
          life = 1.2 + rand() * 1.6;
        if (ba > life) continue;
        const e = 1 - Math.pow(1 - ba / life, 2),
          px = tx + Math.cos(an) * sp * e,
          py = ty + Math.sin(an) * sp * e + ba * ba * 30 * scale;
        ctx.fillStyle = hexA(i % 3 ? col : '#ffffff', (1 - ba / life) * A);
        if (i % 4 === 0) star(ctx, px, py, (1.2 + rand() * 1.6) * scale);
        else {
          ctx.beginPath();
          ctx.arc(px, py, (0.7 + rand() * 1.3) * scale, 0, 7);
          ctx.fill();
        }
      }
    }
  }
  if (spell.kind === 'levitate' && spell.book) {
    const b = spell.book,
      bx = b.x + b.w / 2,
      by = b.base - b.h / 2 - lift;
    glow(bx, by, Math.max(b.w, b.h) * 0.75, '#ffe7a8', 0.35 * A);
    for (let i = 0; i < 18; i++) {
      const u = md(i / 18 + age * 0.6, 1),
        m = 1 - u,
        cx = (w.x + bx) / 2,
        cy = Math.min(w.y, by) - 60 * scale,
        px = m * m * w.x + 2 * m * u * cx + u * u * bx,
        py = m * m * w.y + 2 * m * u * cy + u * u * by;
      ctx.fillStyle = `rgba(255,226,150,${0.8 * A * Math.sin(u * Math.PI)})`;
      star(ctx, px, py, (1 + Math.sin(u * Math.PI) * 1.2) * scale);
    }
    for (let i = 0; i < 14; i++) {
      const ph = rand() * 6.283,
        rad = b.w * 0.6 + 10 * scale,
        px = bx + Math.cos(age * 2 + ph) * rad,
        py = b.base - lift + 2 * scale - ((age * 40 * scale + i * 14 * scale) % (b.h + 30 * scale));
      ctx.fillStyle = `rgba(255,240,200,${0.7 * A})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.1 * scale, 0, 7);
      ctx.fill();
    }
  }
  if (spell.kind === 'butterflies') {
    for (let i = 0; i < 4; i++) {
      const a = age - i * 0.35;
      if (a < 0) continue;
      const lifeA = Math.min(1, a / 0.3) * A,
        fx = w.x + Math.sin(a * 1.6 + i * 1.9) * (30 + a * 36) * scale + (i - 1.5) * a * 22 * scale,
        fy = w.y - a * (62 + i * 10) * scale - Math.sin(a * 2.4 + i) * 10 * scale;
      for (let tr = 1; tr < 8; tr++) {
        const ta = a - tr * 0.08;
        if (ta < 0) break;
        const tx = w.x + Math.sin(ta * 1.6 + i * 1.9) * (30 + ta * 36) * scale + (i - 1.5) * ta * 22 * scale,
          ty = w.y - ta * (62 + i * 10) * scale - Math.sin(ta * 2.4 + i) * 10 * scale;
        ctx.fillStyle = `rgba(200,235,255,${lifeA * (1 - tr / 8) * 0.6})`;
        ctx.beginPath();
        ctx.arc(tx, ty, (1.4 - tr * 0.12) * scale, 0, 7);
        ctx.fill();
      }
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(a * 13 + i));
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.sin(a * 2 + i) * 0.35);
      for (const sd of [-1, 1]) {
        ctx.save();
        ctx.scale(sd * flap, 1);
        const grad = ctx.createRadialGradient(6 * scale, -3 * scale, 0, 6 * scale, -3 * scale, 12 * scale);
        grad.addColorStop(0, `rgba(255,255,255,${0.95 * lifeA})`);
        grad.addColorStop(0.5, `rgba(170,225,255,${0.6 * lifeA})`);
        grad.addColorStop(1, 'rgba(150,210,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(6 * scale, -4 * scale, 7 * scale, 9 * scale, 0.5, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(5 * scale, 5 * scale, 5 * scale, 6 * scale, -0.4, 0, 7);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = `rgba(255,255,255,${lifeA})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 1 * scale, 5 * scale, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }
  // a few drifting sparkles accompany every spell
  for (let i = 0; i < 22; i++) {
    const an = -Math.PI / 2 + (rand() - 0.5) * 2.2,
      sp = (30 + rand() * 80) * scale,
      dl = rand() * 1.2,
      life = 1.4 + rand() * 1.2,
      a2 = age - dl;
    if (a2 < 0 || a2 > life) continue;
    const e = 1 - Math.pow(1 - a2 / life, 2),
      px = w.x + Math.cos(an) * sp * e + Math.sin(a2 * 5 + i) * 5 * scale,
      py = w.y + Math.sin(an) * sp * e - a2 * 20 * scale;
    ctx.fillStyle = hexA(i % 2 ? col : '#fff6dc', (1 - a2 / life) * A * 0.8);
    if (i % 3 === 0) star(ctx, px, py, (1 + rand() * 1.4) * scale);
    else {
      ctx.beginPath();
      ctx.arc(px, py, (0.6 + rand()) * scale, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}
