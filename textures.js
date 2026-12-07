/** Procedural textures: paper noise, oak wood grain and wall plaster, generated once and cached. */

/**
 * Fine paper grain, generated once and reused as a repeating pattern.
 */
export function noise() {
  if (noise.c) return noise.c;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d'),
    img = ctx.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  ctx.putImageData(img, 0, 0);
  return (noise.c = c);
}

/**
 * Tileable value noise. Returns a function (x, y) -> 0..1 that wraps every px by py cells.
 */
function vnoise(px, py) {
  const P = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) P[i] = Math.random();
  const s = (t) => t * t * (3 - 2 * t),
    m = (a, p) => ((a % p) + p) % p;
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      u = s(x - xi),
      v = s(y - yi);
    const h = (a, b) => P[((m(a, px) * 92821) ^ (m(b, py) * 68917)) & 1023];
    const a = h(xi, yi),
      b = h(xi + 1, yi),
      c = h(xi, yi + 1),
      d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/**
 * Oak wood texture: warped growth rings plus fibre noise. Used for shelf tops and front edges.
 */
export function oak() {
  if (oak.c) return oak.c;
  const W = 1024,
    H = 128,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d'),
    img = ctx.createImageData(W, H),
    d = img.data,
    n1 = vnoise(8, 64),
    n2 = vnoise(16, 64),
    n3 = vnoise(256, 256),
    n4 = vnoise(4, 8);
  for (let y = 0; y < H; y++)
    for (let X = 0; X < W; X++) {
      const warp = n1(X / 128, y / 16) * 14 + n2(X / 64, y / 8) * 5;
      let g = (y + warp) / 6.5;
      g -= Math.floor(g);
      const line = Math.pow(1 - Math.abs(g - 0.5) * 2, 6);
      const fib = n3(X / 4, y * 1.3);
      const band = n4(X / 256, y / 24);
      const t = Math.min(1, line * 0.55 + fib * 0.16 + band * 0.32);
      const i = (y * W + X) * 4;
      d[i] = 214 - 58 * t;
      d[i + 1] = 176 - 52 * t;
      d[i + 2] = 128 - 44 * t;
      d[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return (oak.c = c);
}

/**
 * Soft, tileable plaster texture for the wall behind the shelves.
 */
export function plaster() {
  if (plaster.c) return plaster.c;
  const scene = 384,
    c = document.createElement('canvas');
  c.width = c.height = scene;
  const ctx = c.getContext('2d'),
    img = ctx.createImageData(scene, scene),
    d = img.data,
    a = vnoise(6, 6),
    b = vnoise(24, 24);
  for (let y = 0; y < scene; y++)
    for (let X = 0; X < scene; X++) {
      const v = a(X / 64, y / 64) * 0.6 + b(X / 16, y / 16) * 0.4,
        r = Math.random();
      const i = (y * scene + X) * 4;
      const dark = v < 0.5;
      d[i] = d[i + 1] = d[i + 2] = dark ? 70 : 255;
      d[i + 3] = Math.abs(v - 0.5) * 12 + r * 7;
    }
  ctx.putImageData(img, 0, 0);
  return (plaster.c = c);
}

export function applyTextures() {
  try {
    document.documentElement.style.setProperty('--plaster', `url(${plaster().toDataURL()})`);
  } catch {}
}
