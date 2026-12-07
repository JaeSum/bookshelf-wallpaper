/** Entry point: loads saved data, then starts the page, the shared shelf view or the live wallpaper. */

import { $, BGS, FONT_LOADS, KEY, TIMES, WEATHER } from './core.js';
import { state } from './state.js';
import { toast } from './ui.js';
import { applyTextures } from './textures.js';
import { coversReady } from './spines.js';
import { backfill, sorted } from './store.js';
import { drawPick } from './editor.js';
import { cleanDecor, cleanPhotos, decorReady, sceneDecor } from './decor.js';
import { startLive } from './live.js';
import { render } from './shelf-view.js';
import { unpackShelf } from './share.js';
import './bible.js';
import './notes.js';
import './vase.js';
import './lighting.js';
import './magic.js';
import './weather.js';
import './scene.js';
import './thought.js';
import './backup.js';
import './wallpaper-ui.js';

addEventListener('covers', () => {
  if (!document.body.classList.contains('live')) {
    render();
    state.live?.rebuild();
    if ($('edit').open) drawPick();
  }
});

applyTextures();

try {
  const j = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (j) {
    state.books = Array.isArray(j.books) ? j.books : [];
    if (j.name) state.shelfName = j.name;
    if (j.bg && BGS[j.bg]) state.wpBg = j.bg;
    if (WEATHER[j.weather]) state.wpWeather = j.weather;
    if (TIMES[j.time]) state.wpTime = j.time;
    if (j.decor) state.decor = cleanDecor(j.decor);
  }
} catch {}

try {
  state.photos = cleanPhotos(JSON.parse(localStorage.getItem(KEY + '.photos') || '{}'));
} catch {
  state.photos = {};
}

const fontsReady = Promise.all(FONT_LOADS.map((f) => document.fonts.load(f).catch(() => {})));

(async () => {
  const h = decodeURIComponent(location.hash || '');
  if (h.startsWith('#live')) {
    let cfg = {
      books: state.books,
      name: state.shelfName,
      bg: state.wpBg,
      secs: 30,
      label: true,
      decor: sceneDecor(state.decor, state.photos),
      local: true,
      weather: state.wpWeather,
      night: state.wpTime === 'night',
    };
    if (h.length > 6) {
      try {
        cfg = await unpackShelf(h.slice(6));
      } catch {}
    }
    state.books = cfg.books;
    state.shelfName = cfg.name;
    document.body.classList.add('live');
    document.title = state.shelfName;
    const decorForScene = cfg.local ? cfg.decor : sceneDecor(cfg.decor, {});
    await fontsReady;
    await coversReady(state.books);
    await decorReady(decorForScene);
    const L = startLive($('live'), () => sorted(), {
      secs: () => cfg.secs,
      bg: () => cfg.bg,
      label: () => cfg.label,
      decor: () => decorForScene,
      weather: () => cfg.weather,
      night: () => cfg.night,
    });
    addEventListener('covers', () => L.rebuild());
    return;
  }
  if (h.startsWith('#shelf:')) {
    try {
      const cfg = await unpackShelf(h.slice(7));
      state.readOnly = true;
      state.books = cfg.books;
      state.shelfName = cfg.name;
      state.wpBg = cfg.bg;
    } catch {
      toast('That shelf link looks broken');
    }
    if (state.readOnly) {
      $('banner').hidden = false;
      $('bnName').textContent = state.shelfName;
      for (const id of ['addBtn', 'addBtn2', 'moreBtn', 'moreBtn2']) $(id).hidden = true;
      $('name').title = '';
    }
  }
  new ResizeObserver(() => {
    clearTimeout(render.t);
    render.t = setTimeout(render, 80);
  }).observe($('shelf'));
  render();
  backfill();
  await fontsReady;
  render();
})();
