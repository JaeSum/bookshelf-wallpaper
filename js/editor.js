/** The add / edit / view book dialogs, including Open Library search and cover-colour extraction. */

import { $, PAL, coverUrl, dims, hash } from './core.js';
import { state } from './state.js';
import { toast } from './ui.js';
import { drawSpine } from './spines.js';
import { after, removeBook, save } from './store.js';
import { bibleHits, biblePages } from './bible.js';
import { render } from './shelf-view.js';

function fillView(book) {
  $('vT').textContent = book.title || 'Untitled';
  $('vA').textContent = book.author ? `by ${book.author}` : '';
  const when = book.finished
    ? new Date(book.finished + '-01').toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : '';
  $('vM').textContent = [when && `Finished ${when}`, book.pages && `${book.pages} pages`]
    .filter(Boolean)
    .join(' · ');
  $('vR').textContent = book.rating ? '★'.repeat(book.rating) + '☆'.repeat(5 - book.rating) : '';
  $('vN').textContent = book.note || '';
  const img = $('vC');
  if (book.cover) {
    img.src = coverUrl(book.cover, 'M');
    img.hidden = false;
    img.onerror = () => {
      img.hidden = true;
    };
  } else img.hidden = true;
}

export function showBook(b) {
  fillView(b);
  $('vEdit').hidden = $('vDel').hidden = state.readOnly;
  $('vEdit').onclick = () => {
    $('view').close();
    openEdit(b);
  };
  $('vDel').onclick = () => {
    $('view').close();
    removeBook(b.id);
  };
  $('view').showModal();
}

function drawStars() {
  const s = $('stars');
  s.replaceChildren();
  for (let i = 1; i <= 5; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = '★';
    b.className = i <= state.rating ? 'on' : '';
    b.setAttribute('aria-label', `${i} star${i > 1 ? 's' : ''}`);
    b.onclick = () => {
      state.rating = state.rating === i ? 0 : i;
      drawStars();
    };
    s.append(b);
  }
}

function drawSw() {
  const s = $('sw');
  s.replaceChildren();
  const opts = (state.coverColor ? [[state.coverColor, state.coverAccent, 'Suggested colour']] : []).concat(
    PAL.map((c) => [c, null, 'Colour ' + c]),
  );
  opts.forEach(([c, ac, label], i) => {
    const book = document.createElement('button');
    book.type = 'button';
    book.style.background = ac ? `linear-gradient(${ac} 0 30%,${c} 30%)` : c;
    book.title = label;
    book.setAttribute('aria-label', label);
    book.setAttribute(
      'aria-pressed',
      String(state.pickColor === c && (state.pickAccent || null) === (ac || null)),
    );
    book.onclick = () => {
      state.pickColor = c;
      state.pickAccent = ac;
      drawSw();
      drawPick();
    };
    s.append(book);
  });
}

const pagesVal = () => {
  const n = Math.round(+$('pg').value);
  return n > 0 && n <= 5000 ? n : null;
};

function draft() {
  return {
    id: state.formId,
    title: $('t').value.trim(),
    author: $('a').value.trim(),
    color: state.pickColor,
    accent: state.pickAccent,
    pages: pagesVal(),
  };
}

export function drawPick() {
  const d = draft();
  $('pick').hidden = !d.title;
  if (!d.title) return;
  $('pT').textContent = d.title;
  $('pA').textContent = [d.author, d.pages && d.pages + ' pages'].filter(Boolean).join(' · ');
  const pv = $('pv'),
    scale = 0.62,
    decorForScene = dims(d),
    w = Math.round(decorForScene.w * scale),
    h = Math.round(decorForScene.h * 200 * scale),
    r = Math.min(2, devicePixelRatio || 1),
    c = document.createElement('canvas');
  c.width = w * r;
  c.height = h * r;
  c.style.cssText = `width:${w}px;height:${h}px;display:block;box-shadow:2px 3px 6px rgba(70,45,20,.3)`;
  const ctx = c.getContext('2d');
  ctx.scale(r, r);
  drawSpine(ctx, d, w, h, scale);
  pv.replaceChildren(c);
  const img = $('pc');
  if (state.pickCover) {
    img.src = coverUrl(state.pickCover, 'M');
    img.hidden = false;
    img.onerror = () => {
      img.hidden = true;
    };
  } else img.hidden = true;
}

function openEdit(book) {
  state.editing = book || null;
  state.formId = book?.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  $('fTitle').textContent = book ? 'Edit book' : 'Add a book';
  clearTimeout(searchT);
  searchCtl?.abort();
  $('q').value = '';
  $('res').replaceChildren();
  $('t').value = book?.title || '';
  $('a').value = book?.author || '';
  $('d').value = book?.finished || new Date().toISOString().slice(0, 7);
  $('n').value = book?.note || '';
  $('pg').value = book?.pages || '';
  state.rating = book?.rating || 0;
  state.pickCover = book?.cover || null;
  state.coverColor = book?.cover ? book.color : null;
  state.coverAccent = book?.cover ? book.accent || null : null;
  state.pickColor = book?.color || PAL[hash(state.formId) % PAL.length];
  state.pickAccent = book?.accent || null;
  $('man').open = false;
  $('del').hidden = !book;
  drawStars();
  drawSw();
  drawPick();
  $('edit').showModal();
  if (!book) $('q').focus();
}

function latinName(doc) {
  const all = [...(doc.author_name || []).slice(0, 1), ...(doc.author_alternative_name || [])];
  const latin = all.filter((n) => /^[A-Za-z\u00c0-\u024f][A-Za-z\u00c0-\u024f.'’\- ]*$/.test(n));
  const nice = latin.find(
    (n) => n.includes(' ') && !n.split(/[ .]/).some((w) => w.length > 2 && w === w.toUpperCase()),
  );
  return nice || latin[0] || all[0] || '';
}

function hitBtn(h) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'hit';
  if (h.cover_i) {
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = '';
    img.src = coverUrl(h.cover_i, 'S');
    b.append(img);
  } else {
    const nc = document.createElement('div');
    nc.className = 'nocover';
    if (h.color) {
      nc.style.background = `linear-gradient(${h.accent} 0 3px,transparent 3px calc(100% - 3px),${h.accent} 0),${h.color}`;
    }
    b.append(nc);
  }
  const tx = document.createElement('div'),
    bt = document.createElement('b'),
    sp = document.createElement('span');
  bt.textContent = h.title;
  sp.textContent = h.bible
    ? h.sub
    : [h.au, h.first_publish_year, h.number_of_pages_median && h.number_of_pages_median + ' pages']
        .filter(Boolean)
        .join(' · ');
  tx.append(bt, sp);
  b.append(tx);
  b.onclick = () => choose(h);
  return b;
}

let searchCtl = null;

let searchT = null;

let pickToken = 0;

$('q').addEventListener('input', () => {
  clearTimeout(searchT);
  const v = $('q').value.trim();
  if (v.length < 2) {
    searchCtl?.abort();
    $('res').replaceChildren();
    return;
  }
  searchT = setTimeout(() => search(v), 350);
});

$('q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    clearTimeout(searchT);
    const v = $('q').value.trim();
    if (v.length > 1) search(v);
  }
});

/**
 * Searches Open Library (plus the built-in Bible list) as the user types.
 */
async function search(v) {
  searchCtl?.abort();
  searchCtl = new AbortController();
  const res = $('res'),
    local = bibleHits(v),
    msg = document.createElement('p');
  res.replaceChildren(...local.map(hitBtn));
  msg.textContent = 'Searching…';
  res.append(msg);
  try {
    const r = await fetch(
      `https://openlibrary.org/search.json?q=${encodeURIComponent(v)}&fields=key,title,author_name,author_alternative_name,cover_i,first_publish_year,number_of_pages_median&limit=15`,
      {
        signal: searchCtl.signal,
      },
    );
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(),
      seen = new Set(),
      hits = [];
    for (const doc of j.docs || []) {
      const au = latinName(doc),
        scale = (doc.title + '|' + au).toLowerCase();
      if (!doc.title || seen.has(scale)) continue;
      seen.add(scale);
      hits.push({
        ...doc,
        au,
      });
      if (hits.length >= 7) break;
    }
    if (searchCtl.signal.aborted) return;
    msg.remove();
    if (!hits.length && !local.length) {
      msg.textContent = 'No matches. Try fewer words, or type it in below.';
      res.append(msg);
      return;
    }
    for (const h of hits) res.append(hitBtn(h));
  } catch (e) {
    if (e.name === 'AbortError') return;
    if (local.length) {
      msg.remove();
      return;
    }
    msg.textContent = 'Search isn’t reachable right now. You can type the title and author below.';
    $('man').open = true;
  }
}

async function choose(h) {
  const token = ++pickToken;
  clearTimeout(searchT);
  searchCtl?.abort();
  if (h.bible) {
    $('pg').value = biblePages(h.title) || '';
    $('t').value = h.title;
    $('a').value = 'The Bible';
    $('q').value = '';
    $('res').replaceChildren();
    state.pickCover = null;
    state.coverColor = h.color;
    state.coverAccent = h.accent;
    state.pickColor = h.color;
    state.pickAccent = h.accent;
    drawSw();
    drawPick();
    return;
  }
  $('pg').value = h.number_of_pages_median || '';
  $('t').value = h.title.slice(0, 120);
  $('a').value = (h.au || '').slice(0, 80);
  $('q').value = '';
  $('res').replaceChildren();
  state.pickCover = h.cover_i || null;
  state.coverColor = null;
  state.coverAccent = null;
  state.pickColor = PAL[hash(state.formId + h.title) % PAL.length];
  state.pickAccent = null;
  drawSw();
  drawPick();
  if (state.pickCover) {
    const c = await coverColors(state.pickCover);
    if (token !== pickToken || !c) return;
    state.coverColor = c.color;
    state.coverAccent = c.accent;
    state.pickColor = c.color;
    state.pickAccent = c.accent;
    drawSw();
    drawPick();
  }
}

/**
 * Picks the dominant and accent colours from a cover thumbnail for the spine and bands.
 */
function coverColors(id) {
  return new Promise((done) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const to = setTimeout(() => done(null), 8000);
    img.onload = () => {
      clearTimeout(to);
      try {
        const c = document.createElement('canvas');
        c.width = 24;
        c.height = 36;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 24, 36);
        const d = ctx.getImageData(0, 0, 24, 36).data,
          m = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const scale = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5),
            e = m.get(scale) || [0, 0, 0, 0];
          e[0] += d[i];
          e[1] += d[i + 1];
          e[2] += d[i + 2];
          e[3]++;
          m.set(scale, e);
        }
        const cols = [...m.values()].map((e) => {
          const r = e[0] / e[3],
            g = e[1] / e[3],
            b = e[2] / e[3],
            mx = Math.max(r, g, b),
            mn = Math.min(r, g, b);
          return {
            r,
            g,
            b,
            n: e[3],
            s: mx ? (mx - mn) / mx : 0,
            l: (mx + mn) / 510,
          };
        });
        if (!cols.length) return done(null);
        const score = (c) => c.n * (0.5 + c.s) * (c.l > 0.93 || c.l < 0.05 ? 0.35 : 1);
        cols.sort((a, b) => score(b) - score(a));
        const main = cols[0],
          dist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b),
          acc = cols.find((c) => dist(c, main) > 110 && c.n >= 6);
        const hex = (c) =>
          '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
        done({
          color: hex(main),
          accent: acc ? hex(acc) : null,
        });
      } catch {
        done(null);
      }
    };
    img.onerror = () => {
      clearTimeout(to);
      done(null);
    };
    img.src = coverUrl(id, 'S');
  });
}

$('t').addEventListener('input', drawPick);

$('pg').addEventListener('input', drawPick);

$('a').addEventListener('input', drawPick);

$('f').addEventListener('submit', (e) => {
  e.preventDefault();
  const body = {
    title: $('t').value.trim(),
    author: $('a').value.trim(),
    finished: $('d').value || '',
    rating: state.rating,
    color: state.pickColor,
    accent: state.pickAccent || null,
    cover: state.pickCover || null,
    pages: pagesVal(),
    note: $('n').value.trim(),
    addedAt: state.editing?.addedAt || Date.now(),
  };
  if (!body.title) {
    toast('Search for your book first, or type its title');
    $('man').open = true;
    $('t').focus();
    return;
  }
  if (state.editing) {
    Object.assign(state.books.find((b) => b.id === state.editing.id) || {}, body);
  } else
    state.books.push({
      id: state.formId,
      ...body,
    });
  $('edit').close();
  toast(state.editing ? 'Saved' : 'Added to your shelf');
  after();
});

$('del').onclick = () => {
  if (!state.editing) return;
  $('edit').close();
  removeBook(state.editing.id);
};

$('cancel').onclick = () => $('edit').close();

$('vClose').onclick = () => $('view').close();

$('addBtn').onclick = $('addBtn2').onclick = $('firstBtn').onclick = () => openEdit();

$('sort').onchange = render;

$('moreBtn').onclick = $('moreBtn2').onclick = () => $('more').showModal();

$('moreClose').onclick = () => $('more').close();

$('mRename').onclick = () => {
  $('more').close();
  $('name').click();
};

$('name').onclick = () => {
  if (state.readOnly) return;
  const n = $('name');
  n.contentEditable = 'true';
  n.focus();
  document.getSelection().selectAllChildren(n);
};

$('name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('name').blur();
  }
});

$('name').addEventListener('blur', () => {
  const n = $('name');
  if (n.contentEditable !== 'true') return;
  n.contentEditable = 'false';
  const v = n.textContent.trim().slice(0, 60) || 'My Bookshelf';
  if (v !== state.shelfName) {
    state.shelfName = v;
    save();
  }
  render();
});
