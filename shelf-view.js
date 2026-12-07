/** The interactive shelf on the page: hover to lift a book, tap to open it. */

import { $, ease } from './core.js';
import { state } from './state.js';
import { sorted } from './store.js';
import { showBook } from './editor.js';
import { buildScene, drawScene } from './scene.js';

let pageScene = null;

const pageLift = new Map();

/**
 * Redraws the on-page shelf and the invisible buttons that make each book hoverable and clickable.
 */
export function render() {
  $('name').textContent = state.shelfName;
  document.title = state.shelfName;
  $('count').textContent = state.books.length
    ? `${state.books.length} book${state.books.length > 1 ? 's' : ''} read`
    : 'No books yet';
  $('sortWrap').hidden = $('sortDot').hidden = state.books.length < 2;
  const host = $('shelf'),
    canvas = $('stage'),
    hot = $('hot');
  hot.replaceChildren();
  $('emptyState').hidden = !!state.books.length;
  const dpr = Math.min(2, devicePixelRatio || 1),
    Wc = host.clientWidth;
  if (!Wc) return;
  pageScene = buildScene(sorted(), Math.round(Wc * dpr), 0, {
    page: true,
    dpr,
    bg: state.wpBg,
  });
  canvas.width = pageScene.W;
  canvas.height = pageScene.H;
  canvas.style.height = pageScene.H / dpr + 'px';
  drawScene(canvas.getContext('2d'), pageScene, {
    lift: pageLift,
  });
  for (const slot of pageScene.books) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hotb';
    b.style.cssText = `left:${slot.x / dpr}px;top:${(slot.base - slot.h) / dpr}px;width:${slot.w / dpr}px;height:${slot.h / dpr}px`;
    b.setAttribute(
      'aria-label',
      (slot.b.title || 'Untitled') + (slot.b.author ? ' by ' + slot.b.author : ''),
    );
    b.onclick = () => showBook(slot.b);
    const on = () => liftTo(slot.b.id, 10 * pageScene.scale),
      off = () => liftTo(slot.b.id, 0);
    b.addEventListener('pointerenter', on);
    b.addEventListener('pointerleave', off);
    b.addEventListener('focus', on);
    b.addEventListener('blur', off);
    hot.append(b);
  }
}

function liftTo(id, target) {
  const t0 = performance.now(),
    from = pageLift.get(id) || 0;
  const step = (now) => {
    if (!pageScene) return;
    const p = Math.min(1, (now - t0) / 170),
      v = from + (target - from) * ease(p);
    if (v <= 0.01) pageLift.delete(id);
    else pageLift.set(id, v);
    drawScene($('stage').getContext('2d'), pageScene, {
      lift: pageLift,
    });
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
