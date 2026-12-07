/** Places sticky notes on the wall around the shelves and draws them (text or photo). */

import { rng } from './core.js';
import { noise } from './textures.js';
import { NOTE_COLORS } from './decor.js';
import { wrapLines } from './thought.js';

/**
 * Finds spots for sticky notes on the wall beside the shelves (never in the middle, where the thought bubble goes).
 */
export function layoutNotes(scene) {
  const { W, H, scale } = scene,
    notes = scene.o.decor.notes,
    rects = [];
  for (const [ri, row] of scene.rows.entries()) {
    const first = row.items[0],
      last = row.items[row.items.length - 1];
    const start = row.winStart || (row.vase ? row.vase.x - 48 * scale : first ? first.x : W / 2),
      end = row.lampEnd || (row.bookend ? row.bookend.x + row.bookend.w : last ? last.x + last.w : W / 2);
    const y1 = row.base - 206 * scale,
      y2 = row.base - 8 * scale;
    rects.push(
      {
        x1: row.L + 10 * scale,
        x2: start - 14 * scale,
        y1,
        y2,
        p: ri,
      },
      {
        x1: end + 14 * scale,
        x2: row.R - 10 * scale,
        y1,
        y2,
        p: ri,
      },
    );
  }
  const topY2 = scene.rows[0].base - 220 * scale,
    topY1 = Math.max(scene.o.label ? H * 0.15 : H * 0.03, topY2 - 200 * scale);
  if (topY2 - topY1 > 60 * scale)
    rects.push(
      {
        x1: scene.mx,
        x2: W * 0.27,
        y1: topY1,
        y2: topY2,
        p: 2,
      },
      {
        x1: W * 0.73,
        x2: W - scene.mx,
        y1: topY1,
        y2: topY2,
        p: 2,
      },
    );
  const botY1 = scene.rows[scene.rows.length - 1].base + 70 * scale,
    botY2 = Math.min(H * 0.97, botY1 + 200 * scale);
  if (botY2 - botY1 > 60 * scale)
    rects.push(
      {
        x1: scene.mx,
        x2: W * 0.4,
        y1: botY1,
        y2: botY2,
        p: 3,
      },
      {
        x1: W * 0.6,
        x2: W - scene.mx,
        y1: botY1,
        y2: botY2,
        p: 3,
      },
    );
  let s = Math.min(118 * scale, W > H ? H * 0.14 : W * 0.22);
  // keep notes off the window
  if (scene.win) {
    const w = scene.win,
      pad = 20 * scale;
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      if (r.x2 > w.x1 - pad && r.x1 < w.x2 + pad && r.y2 > w.y1 - pad && r.y1 < w.y2 + pad)
        rects.splice(i, 1);
    }
  }
  for (let tryN = 0; tryN < 8; tryN++, s *= 0.88) {
    const rand = rng(scene.o.decor.seed),
      out = [],
      m = s * 0.62;
    let ok = true;
    const prim = rects.filter((R) => R.p < 2),
      sec = rects.filter((R) => R.p >= 2);
    for (const [ni, n] of notes.entries()) {
      let placed = null;
      const st = prim.length ? ni % prim.length : 0;
      for (const R of [...prim.slice(st), ...prim.slice(0, st), ...sec]) {
        if (R.x2 - R.x1 < 2 * m || R.y2 - R.y1 < 2 * m) continue;
        for (let t = 0; t < 30 && !placed; t++) {
          const cx = R.x1 + m + rand() * (R.x2 - R.x1 - 2 * m),
            cy = R.y1 + m + rand() * (R.y2 - R.y1 - 2 * m);
          if (out.every((o) => Math.abs(o.cx - cx) > s * 1.12 || Math.abs(o.cy - cy) > s * 1.12))
            placed = {
              n,
              cx,
              cy,
              s,
              rot: (rand() - 0.5) * 0.22,
              tape: rand(),
            };
        }
        if (placed) break;
      }
      if (!placed) {
        ok = false;
        break;
      }
      out.push(placed);
    }
    if (ok) return out;
  }
  return [];
}

/**
 * Draws one sticky note: paper with a lifted edge, then handwritten text or a taped-on photo.
 */
export function drawNote(ctx, N, scale) {
  const { n, cx, cy, s, rot } = N,
    col = NOTE_COLORS[n.color] || NOTE_COLORS.yellow;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  // paper with a lifted bottom edge
  ctx.save();
  ctx.shadowColor = 'rgba(70,45,20,.30)';
  ctx.shadowBlur = s * 0.07;
  ctx.shadowOffsetY = s * 0.035;
  ctx.shadowOffsetX = s * 0.01;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s / 2);
  ctx.lineTo(s / 2, -s / 2);
  ctx.lineTo(s / 2, s / 2 - s * 0.02);
  ctx.quadraticCurveTo(0, s / 2 + s * 0.025, -s / 2, s / 2 - s * 0.01);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const grad = ctx.createLinearGradient(0, -s / 2, 0, s / 2);
  grad.addColorStop(0, 'rgba(255,255,255,.18)');
  grad.addColorStop(0.14, 'rgba(255,255,255,.05)');
  grad.addColorStop(0.15, 'rgba(0,0,0,.025)');
  grad.addColorStop(0.78, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(90,60,20,.13)');
  ctx.fillStyle = grad;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = ctx.createPattern(noise(), 'repeat');
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.globalAlpha = 1;
  const m = s * 0.075,
    ink = '#3b332c',
    hasImg = n.img && n.img.ok;
  if (hasImg) {
    const img = n.img.im,
      bw = s - 2 * m,
      bh = n.text ? s * 0.64 : s - 2 * m - s * 0.04,
      iw = img.naturalWidth,
      ih = img.naturalHeight,
      sc = Math.max(bw / iw, bh / ih),
      sw = bw / sc,
      sh = bh / sc;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.18)';
    ctx.shadowBlur = s * 0.012;
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, -s / 2 + m, -s / 2 + m, bw, bh);
    ctx.restore();
    if (n.text) {
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const f = s * 0.115;
      ctx.font = `600 ${f}px Caveat,cursive`;
      let t = n.text;
      while (t.length > 1 && ctx.measureText(t).width > s - 2 * m) t = t.slice(0, -2) + '…';
      ctx.fillText(t, 0, -s / 2 + m + bh + (s / 2 - m - (-s / 2 + m + bh)) / 2 + s * 0.01);
    }
    // a strip of tape holding the photo
    ctx.save();
    ctx.rotate((N.tape - 0.5) * 0.25);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.shadowColor = 'rgba(0,0,0,.08)';
    ctx.shadowBlur = s * 0.01;
    ctx.fillRect(-s * 0.17, -s / 2 - s * 0.05, s * 0.34, s * 0.11);
    ctx.restore();
  } else {
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let f = s * 0.15,
      lines;
    for (let i = 0; i < 8; i++) {
      ctx.font = `500 ${f}px Caveat,cursive`;
      lines = wrapLines(ctx, n.text || '', s - 2 * m - s * 0.04, 6);
      if (lines.length * f * 1.08 <= s - 2 * m - s * 0.06) break;
      f *= 0.9;
    }
    let y = (-(lines.length - 1) * f * 1.08) / 2 + s * 0.02;
    ctx.globalAlpha = 0.92;
    for (const l of lines) {
      ctx.fillText(l, 0, y);
      y += f * 1.08;
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
