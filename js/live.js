/** The animation loop behind the live wallpaper and its in-dialog preview. */

import { ease, shuffle } from './core.js';
import { magicOn } from './magic.js';
import { trainOn } from './window.js';
import { buildScene, drawScene } from './scene.js';

/**
 * Runs the live wallpaper on a canvas. Each cycle a random book lifts and its note appears as a thought.
 * Redraws only when something visible changed, or continuously while weather or a spell is animating.
 * @returns {{ rebuild(): void, stop(): void, restart(): void }}
 */
export function startLive(canvas, getList, opt) {
  const ctx = canvas.getContext('2d');
  let scene = null,
    bag = [],
    curCyc = -1,
    curId = null,
    lastW = 0,
    start = performance.now(),
    last = '',
    raf = 0,
    alive = true;
  const secs = () => Math.max(4, opt.secs() || 30);
  function build() {
    const dpr = Math.min(2, devicePixelRatio || 1),
      r = canvas.getBoundingClientRect();
    const W = Math.max(320, Math.round(r.width * dpr)),
      H = Math.max(320, Math.round(r.height * dpr));
    canvas.width = W;
    canvas.height = H;
    const list = getList();
    scene = buildScene(list, W, H, {
      bg: opt.bg(),
      label: opt.label(),
      live: true,
      decor: opt.decor ? opt.decor() : null,
      weather: opt.weather ? opt.weather() : 'none',
      night: opt.night ? opt.night() : false,
    });
    last = '';
  }
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (!scene || !scene.books.length) {
      return;
    }
    const T = secs(),
      el = (now - start) / 1000,
      cyc = Math.floor(el / T),
      t = el - cyc * T;
    if (cyc !== curCyc) {
      curCyc = cyc;
      if (!bag.length) {
        bag = shuffle(scene.books.map((it) => it.b.id));
        if (bag.length > 1 && bag[0] === curId) bag.push(bag.shift());
      }
      curId = bag.shift();
    }
    const it = scene.books.find((i) => i.b.id === curId) || scene.books[0];
    if (!it) return;
    const rise = Math.min(1.1, T * 0.08),
      fade = Math.min(1.4, T * 0.1),
      liftMax = 34 * scene.scale;
    let lift = t < rise ? ease(t / rise) : t > T - rise - 0.3 ? ease(Math.max(0, (T - 0.3 - t) / rise)) : 1;
    lift *= liftMax;
    const a =
      t < rise
        ? 0
        : t < rise + fade
          ? ease((t - rise) / fade)
          : t > T - rise - fade - 0.3
            ? ease(Math.max(0, (T - rise - 0.3 - t) / fade))
            : 1;
    const wx = (scene.o.weather && scene.o.weather !== 'none') || magicOn(scene, el) || trainOn(scene, el);
    if (wx) {
      if (now - lastW < 32) return;
      lastW = now;
    } else {
      const key = it.b.id + '|' + Math.round(lift) + '|' + Math.round(a * 60);
      if (key === last) return;
      last = key;
    }
    drawScene(ctx, scene, {
      lift: new Map([[it.b.id, lift]]),
      thought: {
        it,
        a,
        lift,
      },
      t: el,
    });
  }
  build();
  raf = requestAnimationFrame(frame);
  const ro = new ResizeObserver(() => {
    clearTimeout(ro.t);
    ro.t = setTimeout(build, 120);
  });
  ro.observe(canvas);
  return {
    rebuild: build,
    stop() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
    restart() {
      start = performance.now();
      last = '';
    },
  };
}
