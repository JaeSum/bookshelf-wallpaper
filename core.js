/** Small shared helpers: DOM lookup, colour maths, hashing, seeded randomness and easing. */

export const $ = (id) => document.getElementById(id);

export const KEY = 'bookshelf-wallpaper-maker.v1';

export const PAL = [
  '#b23a48',
  '#e07a5f',
  '#f2cc8f',
  '#e9c46a',
  '#81b29a',
  '#2a9d8f',
  '#3d5a80',
  '#264653',
  '#5e548e',
  '#9c6644',
  '#d4a373',
  '#efe6d2',
  '#1f1f24',
  '#c9184a',
];

/**
 * Small string hash used to give each book stable "random" traits (height, spine design, font).
 */
export const hash = (s) => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

/**
 * A book's spine colour: taken from its cover when known, otherwise a stable pick from the palette.
 */
export const colorOf = (b) => b.color || PAL[hash(b.id) % PAL.length];

export const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000;
};

/**
 * Readable ink colour (dark or light) for text printed on the given background.
 */
export const textOn = (hex) => (lum(hex) > 150 ? '#1d1d1f' : '#f7f2ea');

export const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/**
 * Width (from page count) and relative height of a book, in scene units before scaling.
 */
export const dims = (book) => {
  const h = hash(book.id + 'x'),
    p = +book.pages;
  return {
    w:
      p > 0
        ? Math.max(16, Math.min(72, 14 + 2.2 * Math.sqrt(p)))
        : 24 + Math.min(22, (book.title || '').length * 0.6) + (h % 11),
    h: 0.66 + (h % 34) / 100,
  };
};

export const coverUrl = (id, s) => `https://covers.openlibrary.org/b/id/${id}-${s}.jpg`;

export const FONTS = [
  {
    f: '"Barlow Condensed"',
    w: 600,
    up: 0,
  },
  {
    f: 'Oswald',
    w: 500,
    up: 1,
  },
  {
    f: '"Playfair Display"',
    w: 700,
    up: 0,
  },
  {
    f: '"Libre Baskerville"',
    w: 700,
    up: 1,
  },
  {
    f: '"Bebas Neue"',
    w: 400,
    up: 1,
  },
  {
    f: 'Inter',
    w: 600,
    up: 0,
  },
];

export const FONT_LOADS = [
  '500 20px Caveat',
  '600 20px Caveat',
  '600 20px "Barlow Condensed"',
  '500 20px "Barlow Condensed"',
  '500 20px Oswald',
  '700 20px "Playfair Display"',
  'italic 700 20px "Playfair Display"',
  '700 20px "Libre Baskerville"',
  '400 20px "Bebas Neue"',
  '600 20px Inter',
  '500 20px Inter',
  '400 20px "Young Serif"',
];

export const hue = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn;
  if (d < 0.08) return 400 + (1 - mx) * 50;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

export const BGS = {
  cream: ['#fffaf3', '#f1e4d3', '#4a3a30', '#9a8574'],
  linen: ['#fdfbf7', '#ebe5db', '#3e3630', '#8f857a'],
  butter: ['#fffbea', '#f3e6bd', '#4d4128', '#9b8a5e'],
  blush: ['#fff6f3', '#f4dcd6', '#5a3a3a', '#a8817c'],
  peach: ['#fff7ef', '#f7dcc6', '#5b3b2a', '#aa8268'],
  clay: ['#fbeee6', '#ebcfbe', '#5a3527', '#a57863'],
  sage: ['#f8faf3', '#dfe7d6', '#3d4a3a', '#7f8f79'],
  olive: ['#f6f6ec', '#dedfca', '#3b4030', '#7d826b'],
  sky: ['#f7fafd', '#dbe6ef', '#34465a', '#7a8ea3'],
  lavender: ['#fbf8fd', '#e6def0', '#463a5a', '#8d80a3'],
  charcoal: ['#3c3b3f', '#1f1e22', '#ece7e1', '#a7a19a'],
  ink: ['#2a2c30', '#111214', '#eceef1', '#9a9fa8'],
  midnight: ['#2c3649', '#151b27', '#e6ecf5', '#9aa8bd'],
  forest: ['#304037', '#18211c', '#e7efe8', '#9db3a3'],
  espresso: ['#45362f', '#221a16', '#f1e6dc', '#b9a593'],
  plum: ['#41313f', '#1f1620', '#f2e5ef', '#b39bae'],
};

export const SIZES = [
  ['Phone', '1179x2556'],
  ['Desktop', '2560x1440'],
  ['Full HD', '1920x1080'],
  ['4K', '3840x2160'],
  ['Tablet', '2048x2732'],
];

/**
 * Deterministic pseudo-random generator (mulberry32). Same seed, same sequence, so layouts are stable between frames.
 */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WEATHER = {
  none: 'None',
  snow: 'Snow',
  rain: 'Rain',
};

export const TIMES = {
  day: 'Day',
  night: 'Night',
};

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

/**
 * Modulo that is always positive, for wrapping particles around the screen.
 */
export const md = (v, m) => ((v % m) + m) % m;

/**
 * Lighten (amt > 0) or darken (amt < 0) a hex colour.
 */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Fisher-Yates shuffle, returning a new array. */
export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Cubic ease-in-out, 0..1 -> 0..1.
 */
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
