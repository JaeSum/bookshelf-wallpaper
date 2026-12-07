/** Draws a single book spine: cover art when available, otherwise a typeset spine with bands and lettering. */

import { FONTS, colorOf, hash, lum, rgba, textOn } from './core.js';
import { noise } from './textures.js';

/**
 * Shrinks text until it fits maxLen (down to min size), then truncates with an ellipsis.
 */
function fit(ctx, txt, fontSpec, ital, size, min, maxLen) {
  let s = size;
  const set = () => {
    ctx.font = (ital ? 'italic ' : '') + fontSpec.w + ' ' + s + 'px ' + fontSpec.f;
  };
  set();
  while (s > min && ctx.measureText(txt).width > maxLen) {
    s -= 0.5;
    set();
  }
  let t = txt;
  while (t.length > 1 && ctx.measureText(t).width > maxLen) t = t.slice(0, -2).trimEnd() + '…';
  return {
    t,
    s,
    tw: ctx.measureText(t).width,
  };
}

function vtext(ctx, t, cx, y0, len, align) {
  ctx.save();
  ctx.translate(cx, y0);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(t).width;
  ctx.fillText(t, align === 'center' ? (len - tw) / 2 : align === 'end' ? len - tw : 0, 0);
  ctx.restore();
}

/**
 * Draws one book spine into ctx at (0, 0) with size w x h.
 * Uses the cover art when it has loaded; otherwise one of five typeset designs chosen by the book id.
 */
export function drawSpine(ctx, book, w, h, scale) {
  const c = colorOf(book),
    bible = book.author === 'The Bible',
    ac = book.accent || null,
    hv = hash(book.id + 'v');
  const v0 = bible ? 0 : hv % 5,
    v = w < 26 * scale && (v0 === 1 || v0 === 3) ? 0 : v0,
    fontSpec = bible
      ? FONTS[3]
      : v === 4
        ? {
            f: '"Playfair Display"',
            w: 700,
            up: 0,
          }
        : FONTS[hash(book.id + 'f') % FONTS.length];
  if (book.cover) {
    const e = coverImg(book.cover);
    if (e.ok) {
      drawCoverSpine(ctx, book, w, h, scale, e.im, fontSpec);
      return;
    }
  }
  const band = ac || rgba(textOn(c), 0.35);
  const tc = bible && ac ? ac : textOn(c);
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, w, h);
  let top = 18 * scale,
    bot = h - 18 * scale,
    auPos = 'end',
    emblem = false;
  const ital = v === 4,
    ttc = tc;
  if (v === 0) {
    ctx.fillStyle = band;
    ctx.fillRect(0, 11 * scale, w, 2.5 * scale);
    ctx.fillRect(0, h - 13.5 * scale, w, 2.5 * scale);
    top = 22 * scale;
    bot = h - 22 * scale;
  } else if (v === 1) {
    const bh = Math.round(h * 0.15);
    ctx.fillStyle = band;
    ctx.fillRect(0, h - bh, w, bh);
    ctx.fillRect(0, h - bh - 4 * scale, w, 1.2 * scale);
    ctx.fillRect(0, 12 * scale, w, 1.2 * scale);
    top = 20 * scale;
    bot = h - bh - 12 * scale;
  } else if (v === 2) {
    const bh = Math.round(h * 0.12);
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, w, bh);
    ctx.fillRect(0, bh + 3 * scale, w, 1.2 * scale);
    top = bh + 12 * scale;
    bot = h - 24 * scale;
    emblem = true;
  } else if (v === 3) {
    auPos = 'start';
    top = 14 * scale;
    bot = h - 24 * scale;
    emblem = true;
  } else {
    ctx.fillStyle = band;
    for (const y of [9, 13]) ctx.fillRect(0, y * scale, w, 1.2 * scale);
    for (const y of [10.2, 14.2]) ctx.fillRect(0, h - y * scale, w, 1.2 * scale);
    top = 22 * scale;
    bot = h - 22 * scale;
  }
  if (emblem) {
    ctx.fillStyle = rgba(tc.startsWith('#') ? tc : '#ffffff', 0.75);
    const ey = h - 12 * scale;
    if (hv % 2) {
      ctx.beginPath();
      ctx.arc(w / 2, ey, 3.2 * scale, 0, 7);
      ctx.fill();
    } else ctx.fillRect(w / 2 - 3 * scale, ey - 3 * scale, 6 * scale, 6 * scale);
  }
  let title = book.title || 'Untitled';
  if (fontSpec.up) title = title.toUpperCase();
  const len = bot - top,
    big = fontSpec.f.includes('Bebas') ? 1.2 : 1;
  let au = book.author ? book.author.split(' ').pop() : '';
  if (fontSpec.up) au = au.toUpperCase();
  let aFit = null;
  const gap = 8 * scale;
  if (au && w >= 22 * scale) {
    aFit = fit(
      ctx,
      au,
      fontSpec,
      ital,
      Math.min(10 * scale, (w - 8 * scale) * 0.5) * big,
      7 * scale,
      len * 0.34,
    );
    if (aFit.t !== au) aFit = null;
  }
  const ts = Math.max(7 * scale, Math.min(15 * scale * big, (w - 8 * scale) * 0.62)),
    tmin = Math.min(7.5 * scale, ts);
  let tFit = fit(ctx, title, fontSpec, ital, ts, tmin, len - (aFit ? aFit.tw + gap : 0));
  if (aFit && tFit.t !== title) {
    aFit = null;
    tFit = fit(ctx, title, fontSpec, ital, ts, tmin, len);
  }
  ctx.fillStyle = ttc;
  ctx.shadowColor = lum(c) > 140 ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.4)';
  ctx.shadowBlur = 0.6 * scale;
  ctx.shadowOffsetY = 0.6 * scale;
  if (aFit) {
    const af = (ital ? 'italic ' : '') + fontSpec.w + ' ' + aFit.s + 'px ' + fontSpec.f;
    if (auPos === 'start') {
      ctx.font = af;
      ctx.globalAlpha = 0.85;
      vtext(ctx, aFit.t, w / 2, top, aFit.tw, 'start');
      ctx.globalAlpha = 1;
      ctx.font = (ital ? 'italic ' : '') + fontSpec.w + ' ' + tFit.s + 'px ' + fontSpec.f;
      vtext(ctx, tFit.t, w / 2, top + aFit.tw + gap, len - aFit.tw - gap, 'center');
    } else {
      ctx.font = (ital ? 'italic ' : '') + fontSpec.w + ' ' + tFit.s + 'px ' + fontSpec.f;
      vtext(ctx, tFit.t, w / 2, top, len - aFit.tw - gap, 'center');
      ctx.font = af;
      ctx.globalAlpha = 0.85;
      vtext(ctx, aFit.t, w / 2, bot - aFit.tw, aFit.tw, 'start');
      ctx.globalAlpha = 1;
    }
  } else vtext(ctx, tFit.t, w / 2, top, len, 'center');
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  finish(ctx, w, h, scale);
}

const COV = new Map();

/**
 * Loads (and caches) an Open Library cover. Fires a "covers" event when images arrive so views can redraw.
 */
function coverImg(id) {
  let e = COV.get(id);
  if (!e) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    e = {
      im: img,
      ok: false,
      done: false,
    };
    e.p = new Promise((r) => {
      img.onload = () => {
        e.ok = img.naturalWidth > 20 && img.naturalHeight > 20;
        e.done = true;
        r();
      };
      img.onerror = () => {
        e.done = true;
        r();
      };
    });
    e.p.then(() => {
      clearTimeout(coverImg.t);
      coverImg.t = setTimeout(() => dispatchEvent(new Event('covers')), 120);
    });
    img.src = 'https://covers.openlibrary.org/b/id/' + id + '-L.jpg?default=false';
    COV.set(id, e);
  }
  return e;
}

export const coversReady = (list) =>
  Promise.race([
    Promise.all(list.filter((book) => book.cover).map((book) => coverImg(book.cover).p)),
    new Promise((r) => setTimeout(r, 8000)),
  ]);

/**
 * Fills the spine with a centred strip cut from the front cover (spines are not available online).
 */
function drawCoverSpine(ctx, b, w, h, scale, img, fontSpec) {
  const iw = img.naturalWidth,
    ih = img.naturalHeight;
  let sx, sy, sw, sh;
  if (w / h > iw / ih) {
    sw = iw;
    sh = (iw * h) / w;
    sx = 0;
    sy = (ih - sh) / 2;
  } else {
    sh = ih;
    sw = (ih * w) / h;
    sy = 0;
    sx = (iw - sw) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  finish(ctx, w, h, scale);
}

/**
 * Adds paper grain, rounded-spine shading and worn edges on top of a drawn spine.
 */
function finish(ctx, w, h, scale) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = ctx.createPattern(noise(), 'repeat');
  ctx.fillRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(0,0,0,.40)');
  grad.addColorStop(0.1, 'rgba(255,255,255,.08)');
  grad.addColorStop(0.28, 'rgba(255,255,255,.17)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(0.86, 'rgba(0,0,0,.14)');
  grad.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.fillRect(0, 0, w, Math.max(1, scale));
  const bg = ctx.createLinearGradient(0, h - 8 * scale, 0, h);
  bg.addColorStop(0, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,.22)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, h - 8 * scale, w, 8 * scale);
}
