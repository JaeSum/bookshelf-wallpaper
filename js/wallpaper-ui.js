/** The "Make wallpaper" dialog: still image export, live preview, look options and decorations. */

import { $, BGS, FONT_LOADS, SIZES, WEATHER } from './core.js';
import { state } from './state.js';
import { copyText, download, fileBase, toast } from './ui.js';
import { coversReady } from './spines.js';
import { save, savePhotos, sorted } from './store.js';
import { FLOWERS, NOTE_COLORS, VASES, decorReady, sceneDecor } from './decor.js';
import { buildScene, drawScene } from './scene.js';
import { startLive } from './live.js';
import { render } from './shelf-view.js';
import { packShelf, siteUrl } from './share.js';

function paint(canvas, W, H, withLabel) {
  const scene = buildScene(sorted(), W, H, {
    bg: state.wpBg,
    label: withLabel,
    decor: sceneDecor(state.decor, state.photos),
    weather: state.wpWeather,
    night: state.wpTime === 'night',
  });
  canvas.width = W;
  canvas.height = H;
  drawScene(canvas.getContext('2d'), scene, {
    t: 7.3,
  });
}

let wpBlob = null;

let wpURL = null;

let wpName = '';

let wpSize = null;

const size = () => wpSize.split('x').map(Number);

function drawChips() {
  $('sizes').replaceChildren(
    ...SIZES.map(([l, v]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = l;
      b.setAttribute('aria-pressed', String(v === wpSize));
      b.onclick = () => {
        wpSize = v;
        drawChips();
        prepare();
      };
      return b;
    }),
  );
  $('bgs').replaceChildren(
    ...Object.entries(BGS).map(([n, p]) => {
      const book = document.createElement('button');
      book.type = 'button';
      book.className = 'swatch';
      book.style.background = `linear-gradient(135deg,${p[0]},${p[1]})`;
      book.setAttribute('aria-label', n[0].toUpperCase() + n.slice(1));
      book.title = book.getAttribute('aria-label');
      book.setAttribute('aria-pressed', String(n === state.wpBg));
      book.onclick = () => {
        state.wpBg = n;
        save();
        drawChips();
        prepare();
        state.live?.rebuild();
        render();
      };
      return book;
    }),
  );
  $('secs').replaceChildren(
    ...[
      ['10 sec', 10],
      ['30 sec', 30],
      ['1 min', 60],
    ].map(([l, v]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = l;
      b.setAttribute('aria-pressed', String(v === liveSecs));
      b.onclick = () => {
        liveSecs = v;
        drawChips();
      };
      return b;
    }),
  );
}

let liveSecs = 30;

let wpMode = 'still';

function setMode(m) {
  wpMode = m;
  $('tStill').setAttribute('aria-pressed', String(m === 'still'));
  $('tLive').setAttribute('aria-pressed', String(m === 'live'));
  $('prevImg').hidden = $('stillPane').hidden = $('stillFoot').hidden = m !== 'still';
  $('livePrev').hidden = $('livePane').hidden = $('liveFoot').hidden = m !== 'live';
  if (m === 'live') {
    if (!state.live)
      state.live = startLive($('livePrev'), () => sorted(), {
        secs: () => 6,
        bg: () => state.wpBg,
        label: () => $('wpLabel').checked,
        decor: () => sceneDecor(state.decor, state.photos),
        weather: () => state.wpWeather,
        night: () => state.wpTime === 'night',
      });
    else {
      state.live.rebuild();
      state.live.restart();
    }
  } else {
    state.live?.stop();
    state.live = null;
  }
}

$('tStill').onclick = () => setMode('still');

$('tLive').onclick = () => setMode('live');

const liveLink = async () => {
  const d = {
    seed: state.decor.seed,
    vase: state.decor.vase,
    window: state.decor.window,
    notes: await Promise.all(
      state.decor.notes.map(async (n) => ({
        id: n.id,
        color: n.color,
        text: n.text || '',
        photo: !!n.photo,
        src: n.photo && state.photos[n.id] ? await shrinkImg(state.photos[n.id], 320, 0.72) : null,
      })),
    ),
  };
  return (
    siteUrl() +
    '#live:' +
    (await packShelf({
      s: liveSecs,
      l: $('wpLabel').checked ? 1 : 0,
      d,
      w: state.wpWeather,
      t: state.wpTime,
    }))
  );
};

$('liveOpen').onclick = async () => {
  const u = await liveLink();
  window.open(u, '_blank') || (location.href = u);
};

$('liveCopy').onclick = async () => copyText(await liveLink(), 'Live wallpaper link copied');

let photoTarget = null;

const NOTE_KEYS = ['yellow', 'pink', 'mint', 'blue', 'lavender', 'peach'];

function decorChanged(now) {
  save();
  clearTimeout(decorChanged.t);
  decorChanged.t = setTimeout(
    () => {
      prepare();
      state.live?.rebuild();
    },
    now ? 0 : 300,
  );
}

function chipsInto(el, map, cur, fn) {
  el.replaceChildren(
    ...Object.entries(map).map(([v, l]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = l;
      b.setAttribute('aria-pressed', String(v === cur));
      b.onclick = () => fn(v);
      return b;
    }),
  );
}

const vaseLabel = () =>
  state.decor.vase.on
    ? `· ${state.decor.vase.count} ${state.decor.vase.type === 'mixed' ? 'mixed' : state.decor.vase.type === 'wand' ? 'wands' : FLOWERS[state.decor.vase.type].toLowerCase()}`
    : '';

function drawDecorUI() {
  chipsInto($('weatherChips'), WEATHER, state.wpWeather, (v) => {
    state.wpWeather = v;
    drawDecorUI();
    save();
    prepare();
    state.live?.rebuild();
  });
  chipsInto(
    $('timeChips'),
    {
      day: '☀ Day',
      night: '☾ Night · lamp on',
    },
    state.wpTime,
    (v) => {
      state.wpTime = v;
      drawDecorUI();
      save();
      prepare();
      state.live?.rebuild();
    },
  );
  $('notesCount').textContent = state.decor.notes.length ? `· ${state.decor.notes.length}` : '';
  $('addNote').disabled = $('addPhoto').disabled = state.decor.notes.length >= 8;
  $('shuffle').hidden = !state.decor.notes.length && !state.decor.vase.on;
  $('addNote').title = state.decor.notes.length >= 8 ? 'Up to 8 notes' : '';
  $('noteList').replaceChildren(
    ...state.decor.notes.map((n) => {
      const row = document.createElement('div');
      row.className = n.photo ? 'nrow ph' : 'nrow';
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'ncol';
      c.style.background = NOTE_COLORS[n.color] || NOTE_COLORS.yellow;
      c.title = 'Change colour';
      c.setAttribute('aria-label', 'Change note colour');
      c.onclick = () => {
        n.color = NOTE_KEYS[(NOTE_KEYS.indexOf(n.color) + 1) % NOTE_KEYS.length];
        drawDecorUI();
        decorChanged(true);
      };
      row.append(c);
      if (n.photo) {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'nthumb';
        t.title = 'Change photo';
        t.setAttribute('aria-label', 'Change photo');
        if (state.photos[n.id]) t.style.background = `center/cover no-repeat url("${state.photos[n.id]}")`;
        t.onclick = () => {
          photoTarget = n.id;
          $('photoFile').click();
        };
        row.append(t);
      }
      const i = document.createElement('input');
      i.value = n.text || '';
      i.maxLength = n.photo ? 40 : 90;
      i.placeholder = n.photo ? 'Caption (optional)' : 'Write something…';
      i.setAttribute('aria-label', n.photo ? 'Photo caption' : 'Note text');
      i.oninput = () => {
        n.text = i.value;
        decorChanged();
      };
      row.append(i);
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'x';
      x.textContent = '×';
      x.setAttribute('aria-label', 'Remove note');
      x.onclick = () => {
        state.decor.notes = state.decor.notes.filter((q) => q !== n);
        delete state.photos[n.id];
        savePhotos();
        drawDecorUI();
        decorChanged(true);
      };
      row.append(x);
      return row;
    }),
  );
  $('vaseOn').checked = state.decor.vase.on;
  $('vaseOpts').hidden = !state.decor.vase.on;
  $('winOn').checked = !!state.decor.window?.on;
  $('winState').textContent = state.decor.window?.on ? '· on' : '';
  $('vaseState').textContent = vaseLabel();
  $('wandHint').hidden = state.decor.vase.type !== 'wand';
  const cap = state.decor.vase.type === 'wand' ? 5 : 15;
  $('flowerCount').max = cap;
  if (state.decor.vase.count > cap) state.decor.vase.count = cap;
  $('flowerCount').value = state.decor.vase.count;
  $('countVal').textContent = state.decor.vase.count;
  chipsInto($('flowerChips'), FLOWERS, state.decor.vase.type, (v) => {
    state.decor.vase.type = v;
    drawDecorUI();
    decorChanged(true);
  });
  chipsInto($('vaseChips'), VASES, state.decor.vase.style, (v) => {
    state.decor.vase.style = v;
    drawDecorUI();
    decorChanged(true);
  });
}

async function shrinkImg(src, max, q) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)),
    c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * sc));
  c.height = Math.max(1, Math.round(img.naturalHeight * sc));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}

$('addNote').onclick = () => {
  state.decor.notes.push({
    id: 'n' + Date.now().toString(36),
    color: NOTE_KEYS[state.decor.notes.length % NOTE_KEYS.length],
    text: '',
    photo: false,
  });
  drawDecorUI();
  decorChanged(true);
  setTimeout(() => {
    const ins = $('noteList').querySelectorAll('input');
    ins[ins.length - 1]?.focus();
  }, 0);
};

$('addPhoto').onclick = () => {
  photoTarget = 'new';
  $('photoFile').click();
};

$('photoFile').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let url;
  try {
    const o = URL.createObjectURL(f);
    url = await shrinkImg(o, 720, 0.82);
    URL.revokeObjectURL(o);
  } catch {
    toast('Couldn’t read that photo');
    return;
  }
  const isNew = photoTarget === 'new';
  let id = photoTarget;
  if (isNew) {
    id = 'n' + Date.now().toString(36);
    state.decor.notes.push({
      id,
      color: NOTE_KEYS[state.decor.notes.length % NOTE_KEYS.length],
      text: '',
      photo: true,
    });
  }
  const old = state.photos[id];
  state.photos[id] = url;
  if (!savePhotos()) {
    if (old) state.photos[id] = old;
    else delete state.photos[id];
    if (isNew) state.decor.notes = state.decor.notes.filter((n) => n.id !== id);
  }
  drawDecorUI();
  decorChanged(true);
};

$('shuffle').onclick = () => {
  state.decor.seed = (Math.random() * 1e9) | 0;
  decorChanged(true);
};

$('winOn').onchange = () => {
  state.decor.window = { on: $('winOn').checked };
  drawDecorUI();
  decorChanged(true);
};
$('vaseOn').onchange = () => {
  state.decor.vase.on = $('vaseOn').checked;
  drawDecorUI();
  decorChanged(true);
};

$('flowerCount').oninput = () => {
  state.decor.vase.count = +$('flowerCount').value;
  $('countVal').textContent = state.decor.vase.count;
  $('vaseState').textContent = vaseLabel();
  decorChanged();
};

let prepTok = 0;

/**
 * Renders the still wallpaper in the background so "Save" works instantly.
 * A token guards against a slower, older render overwriting a newer one.
 */
async function prepare() {
  const token = ++prepTok;
  $('wpSave').disabled = true;
  wpBlob = null;
  await coversReady(state.books);
  await decorReady(sceneDecor(state.decor, state.photos));
  if (token !== prepTok) return;
  const [W, H] = size(),
    canvas = document.createElement('canvas');
  paint(canvas, W, H, $('wpLabel').checked);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  if (token !== prepTok) return;
  if (!blob) {
    toast('Couldn’t draw the wallpaper — try a smaller size');
    return;
  }
  if (wpURL) URL.revokeObjectURL(wpURL);
  wpBlob = blob;
  wpURL = URL.createObjectURL(blob);
  wpName = `${fileBase()} wallpaper ${W}x${H}.png`;
  $('prevImg').src = wpURL;
  $('wpSave').disabled = false;
}

$('wpBtn').onclick = $('wpBtn2').onclick = async () => {
  if (!state.books.length) {
    toast('Add a book first');
    return;
  }
  if (!wpSize) wpSize = innerWidth > 640 ? '2560x1440' : '1179x2556';
  drawChips();
  drawDecorUI();
  $('wp').showModal();
  $('prevImg').removeAttribute('src');
  setMode(wpMode);
  try {
    await Promise.all(FONT_LOADS.map((f) => document.fonts.load(f)));
  } catch {}
  prepare();
};

$('wpLabel').onchange = () => {
  prepare();
  state.live?.rebuild();
};

$('wpClose').onclick = () => $('wp').close();

$('wp').addEventListener('close', () => {
  state.live?.stop();
  state.live = null;
});

$('wpSave').onclick = () => {
  if (!wpBlob) return;
  const file = new File([wpBlob], wpName, {
    type: 'image/png',
  });
  if (
    matchMedia('(pointer:coarse)').matches &&
    navigator.canShare?.({
      files: [file],
    })
  ) {
    navigator
      .share({
        files: [file],
      })
      .then(() => toast('Choose “Save Image”, then set it as your wallpaper'))
      .catch((e) => {
        if (e.name !== 'AbortError') {
          download(wpBlob, wpName);
          toast('Check your Downloads');
        }
      });
  } else {
    download(wpBlob, wpName);
    toast('Saved — check your Downloads folder');
  }
};
