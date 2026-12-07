/** Share links and live-wallpaper links: the shelf is compressed into the URL hash. */

import { $, BGS, WEATHER } from './core.js';
import { state } from './state.js';
import { copyText } from './ui.js';
import { cleanDecor } from './decor.js';

const b64u = {
  enc: (u8) => {
    let s = '';
    for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec: (s) => {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    const b = atob(s),
      u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  },
};

/**
 * Serialises the shelf (+ extra settings) into a compact, URL-safe string for share and live links.
 */
export async function packShelf(extra = {}) {
  const o = {
    n: state.shelfName,
    g: state.wpBg,
    ...extra,
    b: state.books.map((book) => [
      book.id,
      book.title,
      book.author || '',
      book.color || '',
      book.accent || '',
      book.pages || 0,
      book.note || '',
      book.finished || '',
      book.rating || 0,
      book.cover || 0,
      book.addedAt || 0,
    ]),
  };
  const raw = new TextEncoder().encode(JSON.stringify(o));
  try {
    if (window.CompressionStream) {
      const z = new Uint8Array(
        await new Response(
          new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw')),
        ).arrayBuffer(),
      );
      return 'z' + b64u.enc(z);
    }
  } catch {}
  return 'j' + b64u.enc(raw);
}

/**
 * Reverse of packShelf. Everything read from a link is validated, since links can be edited by anyone.
 */
export async function unpackShelf(s) {
  let u = b64u.dec(s.slice(1));
  if (s[0] === 'z')
    u = new Uint8Array(
      await new Response(
        new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')),
      ).arrayBuffer(),
    );
  const o = JSON.parse(new TextDecoder().decode(u)),
    hex = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : null);
  const dec = cleanDecor(o.d);
  return {
    night: o.t === 'night',
    weather: WEATHER[o.w] ? o.w : 'none',
    decor: dec,
    name: String(o.n || 'My Bookshelf').slice(0, 60),
    bg: BGS[o.g] ? o.g : 'cream',
    secs: +o.s || 30,
    label: o.l !== 0,
    books: (o.b || [])
      .filter((a) => Array.isArray(a) && typeof a[1] === 'string')
      .map((a) => ({
        id: String(a[0]).slice(0, 40),
        title: a[1].slice(0, 120),
        author: String(a[2]).slice(0, 80),
        color: hex(a[3]),
        accent: hex(a[4]),
        pages: +a[5] > 0 ? Math.min(5000, +a[5] | 0) : null,
        note: String(a[6]).slice(0, 400),
        finished: /^\d{4}-\d{2}$/.test(a[7]) ? a[7] : '',
        rating: Math.max(0, Math.min(5, a[8] | 0)),
        cover: Number.isInteger(a[9]) && a[9] > 0 ? a[9] : null,
        addedAt: +a[10] || 0,
      })),
  };
}

export const siteUrl = () => location.origin + location.pathname;

$('shareBtn').onclick = async () => {
  $('more').close();
  copyText(siteUrl() + '#shelf:' + (await packShelf()), 'Share link copied — send it to anyone');
};

$('ownBtn').onclick = () => {
  location.hash = '';
  location.reload();
};

addEventListener('hashchange', () => location.reload());
