/** Decoration settings (sticky notes, vase) and validation of decor coming from storage, backups and links. */

export const NOTE_COLORS = {
  yellow: '#fbeea0',
  pink: '#f8c9d4',
  mint: '#cdeedb',
  blue: '#cde3f5',
  lavender: '#e2d7f3',
  peach: '#fcd8bb',
};

export const FLOWERS = {
  tulip: 'Tulips',
  rose: 'Roses',
  daisy: 'Daisies',
  sunflower: 'Sunflowers',
  lavender: 'Lavender',
  mixed: 'Mixed',
  wand: 'Wizard wands ✨',
};

export const VASES = {
  ceramic: 'Ceramic',
  glass: 'Glass',
  terracotta: 'Terracotta',
};

export const VASE_U = 120;

const IMGS = new Map();

const DATA_IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

/**
 * Validates decoration settings from storage, backups or links; unknown values fall back to defaults.
 */
export function cleanDecor(d) {
  d = d && typeof d === 'object' ? d : {};
  const v = d.vase || {};
  return {
    seed: +d.seed | 0 || 7,
    vase: {
      on: !!v.on,
      type: FLOWERS[v.type] ? v.type : 'tulip',
      count: Math.max(1, Math.min(15, +v.count || 7)),
      style: VASES[v.style] ? v.style : 'ceramic',
    },
    window: { on: !!(d.window && d.window.on) },
    notes: (Array.isArray(d.notes) ? d.notes : []).slice(0, 8).map((n, i) => ({
      id:
        String((n && n.id) || 'n' + i)
          .replace(/[^\w-]/g, '')
          .slice(0, 20) || 'n' + i,
      color: NOTE_COLORS[n && n.color] ? n.color : 'yellow',
      text: String((n && n.text) || '').slice(0, 90),
      photo: !!(n && n.photo),
      src: typeof (n && n.src) === 'string' && DATA_IMG.test(n.src) ? n.src : null,
    })),
  };
}

export function cleanPhotos(p) {
  const o = {};
  if (p && typeof p === 'object')
    for (const [k, v] of Object.entries(p))
      if (typeof v === 'string' && DATA_IMG.test(v)) o[String(k).slice(0, 20)] = v;
  return o;
}

function photoImg(src) {
  if (!src) return null;
  let e = IMGS.get(src);
  if (!e) {
    const img = new Image();
    e = {
      im: img,
      ok: false,
    };
    e.p = new Promise((r) => {
      img.onload = () => {
        e.ok = true;
        r();
      };
      img.onerror = () => r();
    });
    img.src = src;
    IMGS.set(src, e);
  }
  return e;
}

export function sceneDecor(d, ph) {
  return {
    seed: d.seed,
    vase: d.vase,
    window: d.window,
    notes: d.notes.map((n) => {
      const src = n.photo ? ph[n.id] || n.src || null : null;
      return {
        ...n,
        img: src ? photoImg(src) : null,
      };
    }),
  };
}

export const decorReady = (decorForScene) =>
  Promise.race([
    Promise.all((decorForScene?.notes || []).filter((n) => n.img).map((n) => n.img.p)),
    new Promise((r) => setTimeout(r, 5000)),
  ]);
