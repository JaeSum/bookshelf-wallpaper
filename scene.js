/** Builds the two-shelf scene (layout + baked layers) and draws a frame of it. */

import { BGS, dims, hash, lum, rng, shade } from './core.js';
import { state } from './state.js';
import { oak, plaster } from './textures.js';
import { drawSpine } from './spines.js';
import { VASE_U } from './decor.js';
import { drawNote, layoutNotes } from './notes.js';
import { drawVase } from './vase.js';
import { LAMP_U, applyLight, lampLayer } from './lighting.js';
import { drawMagic, levitation, magicState } from './magic.js';
import { drawSplashes, drawWeather, snowCap, snowFill, snowRidge } from './weather.js';
import { drawThought } from './thought.js';
import { WINDOW_U, drawTrain, drawWindowView, windowFrontLayer } from './window.js';

const BOOKEND_U = 34;

/**
 * Splits books into exactly two shelves, balancing total spine width.
 */
function splitRows(list) {
  const U = list.map((b) => dims(b).w + 1),
    tot = U.reduce((a, c) => a + c, 0),
    rows = [[], []];
  let cum = 0;
  list.forEach((b, i) => {
    rows[list.length < 2 || cum + U[i] / 2 < tot / 2 ? 0 : 1].push(b);
    cum += U[i];
  });
  return rows;
}

/**
 * Lays out the two shelves for a canvas of W x H and pre-renders the static layers.
 *
 * `scale` is the size of one scene unit in pixels; everything is designed in units and multiplied by it.
 * Returns a scene object consumed by drawScene().
 * @param {object[]} list books in display order
 * @param {number} W canvas width in px
 * @param {number} H canvas height in px (ignored for the on-page shelf, which sizes itself)
 * @param {object} opts { page, live, bg, label, decor, weather, night, dpr }
 */
export function buildScene(list, W, H, opts) {
  const P = BGS[opts.bg] || BGS.cream,
    rows = splitRows(list);
  const mx = opts.page ? Math.round(W * 0.012) : W * 0.07,
    innerW = W - mx * 2;
  const decorForScene = opts.page ? null : opts.decor,
    vaseOn = !!decorForScene?.vase?.on,
    hasNotes = !!decorForScene?.notes?.length;
  const lampOn = !opts.page && !!opts.night;
  const winOn = !opts.page && !!decorForScene?.window?.on;
  const maxU =
    Math.max(
      70,
      ...rows.map(
        (r, i) =>
          r.reduce((a, b) => a + dims(b).w + 1, 0) +
          (i === 1 ? BOOKEND_U + (vaseOn ? VASE_U : 0) : 0) +
          (i === 0 && lampOn ? LAMP_U : 0) +
          (i === 0 && winOn ? WINDOW_U : 0),
      ),
    ) + (hasNotes ? 2 * 150 : 0);
  const UNIT = 532,
    kMax = opts.page ? opts.dpr : Math.min(W, H) / 400;
  let top = 0,
    avail = Infinity;
  if (!opts.page) {
    if (opts.live) {
      top = H * (W > H ? 0.4 : 0.42);
      avail = H * (W > H ? 0.54 : 0.48);
    } else {
      top = H * (opts.label ? 0.17 : 0.08);
      avail = H * (opts.label ? 0.76 : 0.84);
    }
  }
  const scale = Math.min(kMax, innerW / (maxU + 70), avail / UNIT);
  const blockH = UNIT * scale;
  const y0 = opts.page ? 16 * scale : top + (avail - blockH) / 2;
  if (opts.page) H = Math.ceil(y0 + blockH + 40 * scale);
  const scene = {
    W,
    H,
    scale,
    P,
    mx,
    rows: [],
    books: [],
    o: opts,
    thoughtTop: opts.label ? H * 0.17 : H * 0.05,
    night: lampOn,
    lightR: Math.hypot(W, H) * 0.62,
  };
  scene.dark = lampOn || (!opts.page && lum(P[1]) < 110);
  const L = mx,
    R = W - mx;
  rows.forEach((r, ri) => {
    const base = y0 + 214 * scale + ri * 284 * scale;
    const rowW =
      r.reduce((a, b) => a + (dims(b).w + 1) * scale, 0) +
      (ri === 1 ? (BOOKEND_U + (vaseOn ? VASE_U : 0)) * scale : 0) +
      (ri === 0 && lampOn ? LAMP_U * scale : 0) +
      (ri === 0 && winOn ? WINDOW_U * scale : 0);
    let x = W / 2 - rowW / 2;
    const row = {
      base,
      L,
      R,
      x0: x,
      items: [],
    };
    if (ri === 0 && winOn) {
      // the window hangs on the wall at the left end of the top shelf, before the books
      const x1 = x + 12 * scale,
        y2 = base - 36 * scale;
      scene.win = { x1, x2: x1 + (WINDOW_U - 30) * scale, y1: y2 - 225 * scale, y2 };
      row.winStart = x1 - 8 * scale;
      x += WINDOW_U * scale;
    }
    if (ri === 1 && vaseOn) {
      row.vase = {
        x: x + VASE_U * scale * 0.42,
      };
      x += VASE_U * scale;
    }
    for (const b of r) {
      const d = dims(b),
        w = d.w * scale,
        h = d.h * 200 * scale;
      const it = {
        b,
        x,
        w,
        h,
        base,
        row: ri,
      };
      row.items.push(it);
      scene.books.push(it);
      x += w + scale;
    }
    if (ri === 1)
      row.bookend = {
        x: x + 6 * scale,
        w: 26 * scale,
        h: 104 * scale,
      };
    if (ri === 0 && lampOn) {
      scene.lamp = {
        x: x + LAMP_U * scale * 0.5,
        base,
      };
      row.lampEnd = x + LAMP_U * scale * 0.5 + 42 * scale;
    }
    scene.rows.push(row);
  });
  if (hasNotes) scene.notes = layoutNotes(scene);
  // bake layers
  scene.wall = opts.page ? null : wallLayer(scene);
  if (scene.notes && scene.notes.length) {
    const [nc, nx] = layer(scene);
    for (const N of scene.notes) drawNote(nx, N, scene.scale);
    applyLight(nx, scene);
    scene.noteL = nc;
  }
  if (scene.win) scene.winL = windowFrontLayer(scene, layer);
  scene.shelf = shelfLayer(scene);
  scene.front = frontLayer(scene);
  for (const it of scene.books) it.cv = bookCanvas(it, scale, scene);
  if (lampOn) scene.lampL = lampLayer(scene);
  return scene;
}

export function layer(scene) {
  const c = document.createElement('canvas');
  c.width = scene.W;
  c.height = scene.H;
  return [c, c.getContext('2d')];
}

/**
 * Bakes the wall: palette gradient, plaster, vignette, lamp lighting and the shelf title.
 */
function wallLayer(scene) {
  const [c, ctx] = layer(scene),
    { W, H, P } = scene;
  const grad = ctx.createRadialGradient(W * 0.32, -H * 0.1, 0, W * 0.32, -H * 0.1, Math.hypot(W, H) * 1.05);
  grad.addColorStop(0, P[0]);
  grad.addColorStop(0.55, P[1]);
  grad.addColorStop(1, shade(P[1], -0.05));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const pat = ctx.createPattern(plaster(), 'repeat');
  const sc = Math.max(1, Math.min(W, H) / 900);
  pat.setTransform(new DOMMatrix().scale(sc));
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(
    W / 2,
    H / 2,
    Math.min(W, H) * 0.35,
    W / 2,
    H / 2,
    Math.hypot(W, H) * 0.62,
  );
  v.addColorStop(0, 'rgba(90,60,35,0)');
  v.addColorStop(1, 'rgba(90,60,35,.10)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  if (scene.win) drawWindowView(ctx, scene);
  applyLight(ctx, scene);
  if (scene.o.label) {
    const f = Math.min(W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = scene.night ? '#f0e0c8' : P[2];
    ctx.font = `400 ${f * 0.045}px "Young Serif",serif`;
    ctx.fillText(state.shelfName, W / 2, H * 0.085);
    ctx.font = `500 ${f * 0.017}px Inter,sans-serif`;
    ctx.fillStyle = scene.night ? 'rgba(240,224,200,.78)' : P[3];
    ctx.fillText(
      `${scene.books.length} book${scene.books.length === 1 ? '' : 's'} read`,
      W / 2,
      H * 0.085 + f * 0.038,
    );
  }
  return c;
}

/**
 * Bakes the shelf tops, wall shadows, contact shadows, settled snow and the vase/bookend.
 */
function shelfLayer(scene) {
  const [c, ctx] = layer(scene),
    scale = scene.scale,
    wood = oak(),
    sh = scene.dark ? '0,0,0' : '80,50,25',
    snow = scene.o.weather === 'snow';
  for (const r of scene.rows) {
    const { L, R, base } = r,
      PW = R - L,
      back = base - 12 * scale,
      front = base + 6 * scale,
      inset = Math.min(10 * scale, PW * 0.006);
    // shadow cast on the wall beneath the shelf (light from above)
    const OFF = scene.W + 500;
    ctx.save();
    ctx.shadowColor = `rgba(${sh},.34)`;
    ctx.shadowBlur = 34 * scale;
    ctx.shadowOffsetY = 22 * scale;
    ctx.shadowOffsetX = OFF;
    ctx.fillStyle = '#000';
    ctx.fillRect(L + 18 * scale - OFF, front, PW - 36 * scale, 24 * scale);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = `rgba(${sh},.30)`;
    ctx.shadowBlur = 8 * scale;
    ctx.shadowOffsetY = 5 * scale;
    ctx.shadowOffsetX = OFF;
    ctx.fillStyle = '#000';
    ctx.fillRect(L + 3 * scale - OFF, front, PW - 6 * scale, 26 * scale);
    ctx.restore();
    // book shadows thrown onto the wall behind them
    for (const slot of r.items) {
      ctx.save();
      ctx.shadowColor = `rgba(${sh},.22)`;
      ctx.shadowBlur = 14 * scale;
      ctx.shadowOffsetX = 7 * scale + OFF;
      ctx.shadowOffsetY = -2 * scale;
      ctx.fillStyle = '#000';
      ctx.fillRect(
        slot.x + 3 * scale - OFF,
        base - slot.h + 6 * scale,
        slot.w - 6 * scale,
        slot.h - 14 * scale,
      );
      ctx.restore();
    }
    if (r.bookend) {
      const e = r.bookend;
      ctx.save();
      ctx.shadowColor = `rgba(${sh},.22)`;
      ctx.shadowBlur = 12 * scale;
      ctx.shadowOffsetX = 6 * scale + OFF;
      ctx.fillStyle = '#000';
      ctx.fillRect(e.x + 3 * scale - OFF, base - e.h + 8 * scale, e.w - 6 * scale, e.h - 14 * scale);
      ctx.restore();
    }
    // top surface in slight perspective
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(L + inset, back);
    ctx.lineTo(R - inset, back);
    ctx.lineTo(R, front);
    ctx.lineTo(L, front);
    ctx.closePath();
    ctx.clip();
    const pat = ctx.createPattern(wood, 'repeat');
    pat.setTransform(new DOMMatrix().translate(L, back).scale(scale * 0.9, scale * 0.16));
    ctx.fillStyle = pat;
    ctx.fillRect(L, back, PW, front - back);
    const grad = ctx.createLinearGradient(0, back, 0, front);
    grad.addColorStop(0, 'rgba(70,40,15,.30)');
    grad.addColorStop(0.45, 'rgba(255,245,225,.10)');
    grad.addColorStop(1, 'rgba(255,250,235,.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(L, back, PW, front - back);
    // contact shadows under each book
    for (const slot of r.items) {
      const cgrad = ctx.createLinearGradient(0, base - 5 * scale, 0, base + 4 * scale);
      cgrad.addColorStop(0, 'rgba(40,22,8,0)');
      cgrad.addColorStop(0.6, 'rgba(40,22,8,.45)');
      cgrad.addColorStop(1, 'rgba(40,22,8,0)');
      ctx.fillStyle = cgrad;
      ctx.fillRect(slot.x - 1 * scale, base - 5 * scale, slot.w + 3 * scale, 9 * scale);
    }
    ctx.restore();
    if (snow)
      snowRidge(ctx, L + 2 * scale, R - 2 * scale, front + 1 * scale, 9 * scale, scale, Math.round(base));
    if (r.vase)
      drawVase(ctx, r.vase.x, base + 2 * scale, scale, scene.o.decor.vase, scene.o.decor.seed, scene);
    if (r.bookend) {
      const e = r.bookend,
        by = base + 2 * scale - e.h,
        egrad = ctx.createLinearGradient(e.x, 0, e.x + e.w, 0);
      egrad.addColorStop(0, '#dccab6');
      egrad.addColorStop(0.35, '#f7eee4');
      egrad.addColorStop(0.7, '#e6d4c2');
      egrad.addColorStop(1, '#cdb49b');
      ctx.fillStyle = egrad;
      ctx.beginPath();
      ctx.roundRect
        ? ctx.roundRect(e.x, by, e.w, e.h, [e.w / 2, e.w / 2, 1.5 * scale, 1.5 * scale])
        : ctx.rect(e.x, by, e.w, e.h);
      ctx.fill();
      const cgrad = ctx.createLinearGradient(0, base - 4 * scale, 0, base + 4 * scale);
      cgrad.addColorStop(0, 'rgba(40,22,8,0)');
      cgrad.addColorStop(0.6, 'rgba(40,22,8,.4)');
      cgrad.addColorStop(1, 'rgba(40,22,8,0)');
      ctx.fillStyle = cgrad;
      ctx.fillRect(e.x - 1 * scale, base - 3 * scale, e.w + 3 * scale, 6 * scale);
      if (snow) {
        ctx.fillStyle = '#f6f8fb';
        ctx.beginPath();
        ctx.ellipse(e.x + e.w / 2, by + 3 * scale, e.w * 0.42, 4 * scale, 0, Math.PI, 0);
        ctx.fill();
      }
    }
  }
  applyLight(ctx, scene);
  return c;
}

/**
 * Bakes the front edges of the shelves (drawn over the books' feet).
 */
function frontLayer(scene) {
  const [c, ctx] = layer(scene),
    scale = scene.scale,
    wood = oak();
  for (const r of scene.rows) {
    const { L, R } = r,
      PW = R - L,
      fy = r.base + 6 * scale,
      fh = 28 * scale;
    const pat = ctx.createPattern(wood, 'repeat');
    pat.setTransform(new DOMMatrix().translate(L, fy).scale(scale * 0.9, fh / 128));
    ctx.fillStyle = pat;
    ctx.fillRect(L, fy, PW, fh);
    const grad = ctx.createLinearGradient(0, fy, 0, fy + fh);
    grad.addColorStop(0, 'rgba(255,248,232,.55)');
    grad.addColorStop(0.06, 'rgba(255,248,232,.18)');
    grad.addColorStop(0.18, 'rgba(255,248,232,0)');
    grad.addColorStop(0.82, 'rgba(60,35,15,.06)');
    grad.addColorStop(0.96, 'rgba(60,35,15,.30)');
    grad.addColorStop(1, 'rgba(40,22,8,.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(L, fy, PW, fh);
    // rounded ends catch less light
    for (const [a, b] of [
      [L, L + 10 * scale],
      [R, R - 10 * scale],
    ]) {
      const egrad = ctx.createLinearGradient(a, 0, b, 0);
      egrad.addColorStop(0, 'rgba(50,28,10,.30)');
      egrad.addColorStop(1, 'rgba(50,28,10,0)');
      ctx.fillStyle = egrad;
      ctx.fillRect(Math.min(a, b), fy, 10 * scale, fh);
    }
    ctx.fillStyle = 'rgba(255,252,240,.65)';
    ctx.fillRect(L + 2 * scale, fy, PW - 4 * scale, Math.max(1, 0.9 * scale));
    if (scene.o.weather === 'snow') {
      ctx.save();
      ctx.shadowColor = 'rgba(90,110,140,.35)';
      ctx.shadowBlur = 3 * scale;
      ctx.shadowOffsetY = 1.5 * scale;
      snowRidge(ctx, L - 1 * scale, R + 1 * scale, fy + 3.5 * scale, 8 * scale, scale, Math.round(fy) + 3);
      const rr = rng(Math.round(fy));
      ctx.fillStyle = snowFill(ctx, fy, fy + 12 * scale);
      for (let px = L + 40 * scale; px < R - 40 * scale; px += (90 + rr() * 150) * scale) {
        const w = (22 + rr() * 34) * scale,
          d = (3 + rr() * 4.5) * scale,
          y0 = fy + 3 * scale;
        ctx.beginPath();
        ctx.moveTo(px - w, y0);
        ctx.bezierCurveTo(px - w * 0.55, y0 + d * 1.35, px + w * 0.55, y0 + d * 1.35, px + w, y0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
  applyLight(ctx, scene);
  return c;
}

/**
 * Pre-renders one book (plus its snow cap and lighting) so animation frames only blit images.
 */
function bookCanvas(slot, scale, scene) {
  const cap = scene && scene.o.weather === 'snow' ? 7 * scale : 0;
  slot.cap = cap;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(slot.w));
  c.height = Math.max(1, Math.ceil(slot.h + cap));
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(0, cap);
  drawSpine(ctx, slot.b, slot.w, slot.h, scale);
  ctx.restore();
  if (cap) snowCap(ctx, slot.w, cap, scale, hash(slot.b.id + 'snow'));
  if (scene) applyLight(ctx, scene, slot.x, slot.base + 2 * scale - slot.h - cap);
  return c;
}

/**
 * Draws one frame: wall, weather, notes, shelves, books (with lift), lamp, spells and the thought bubble.
 * @param {object} frame { t: seconds since start, lift: Map(bookId -> px), thought }
 */
export function drawScene(ctx, scene, frame = {}) {
  ctx.clearRect(0, 0, scene.W, scene.H);
  if (scene.wall) ctx.drawImage(scene.wall, 0, 0);
  if (scene.win) {
    drawTrain(ctx, scene, frame.t || 0);
    ctx.drawImage(scene.winL, 0, 0);
  }
  if (scene.o.weather && scene.o.weather !== 'none') drawWeather(ctx, scene, frame.t || 0);
  if (scene.noteL) ctx.drawImage(scene.noteL, 0, 0);
  const th = frame.thought && frame.thought.a > 0;
  if (th && !scene.night) drawThought(ctx, scene, frame.thought);
  ctx.drawImage(scene.shelf, 0, 0);
  const spell =
      scene.wands && scene.o.live
        ? magicState(scene, frame.t || 0, frame.thought && frame.thought.it.b.id)
        : null,
    lev = levitation(spell, scene.scale);
  for (const slot of scene.books) {
    const lift = Math.max(
        (frame.lift && frame.lift.get(slot.b.id)) || 0,
        spell && spell.book === slot ? lev : 0,
      ),
      cap = slot.cap || 0;
    ctx.drawImage(slot.cv, slot.x, slot.base + 2 * scene.scale - slot.h - cap - lift, slot.w, slot.h + cap);
  }
  ctx.drawImage(scene.front, 0, 0);
  if (scene.o.weather === 'rain') drawSplashes(ctx, scene, frame.t || 0);
  if (scene.lampL) ctx.drawImage(scene.lampL, 0, 0);
  if (spell) drawMagic(ctx, scene, spell, lev);
  if (th && scene.night) drawThought(ctx, scene, frame.thought);
}
