/** Night mode: dims the room and lights it from a table lamp on the top shelf. */

import { noise } from './textures.js';
import { layer } from './scene.js';

export const LAMP_U = 120;

function lampGeom(scene) {
  const scale = scene.scale,
    l = scene.lamp;
  return {
    x: l.x,
    by: l.base + 2 * scale,
    shadeTop: l.base + 2 * scale - 148 * scale,
    shadeBot: l.base + 2 * scale - 84 * scale,
    cy: l.base + 2 * scale - 116 * scale,
  };
}

/**
 * How strongly the lamp lights a point (0..1). Used to dim distant snow and rain.
 */
export function lightAt(scene, px, py) {
  if (!scene.night) return 1;
  const g = lampGeom(scene),
    d = Math.hypot(px - g.x, (py - g.cy) * 1.1) / scene.lightR;
  return Math.max(0, 1 - d);
}

/**
 * Darkens a layer for night mode and adds the lamp's warm glow. Composited onto existing pixels only.
 */
export function applyLight(ctx, scene, ox = 0, oy = 0) {
  if (!scene.night) return;
  const g = lampGeom(scene),
    R = scene.lightR;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.translate(-ox, -oy);
  const d = ctx.createRadialGradient(g.x, g.cy, 0, g.x, g.cy, R);
  d.addColorStop(0, 'rgba(14,10,22,0)');
  d.addColorStop(0.12, 'rgba(14,10,22,.04)');
  d.addColorStop(0.4, 'rgba(14,10,22,.28)');
  d.addColorStop(0.75, 'rgba(10,8,18,.5)');
  d.addColorStop(1, 'rgba(8,7,16,.62)');
  ctx.fillStyle = d;
  ctx.fillRect(ox - 10, oy - 10, scene.W + 20, scene.H + 20);
  const w = ctx.createRadialGradient(g.x, g.cy, 0, g.x, g.cy, R * 0.85);
  w.addColorStop(0, 'rgba(255,172,92,.34)');
  w.addColorStop(0.35, 'rgba(255,150,70,.16)');
  w.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = w;
  ctx.fillRect(ox - 10, oy - 10, scene.W + 20, scene.H + 20);
  ctx.restore();
}

/**
 * The table lamp itself: brass base, glowing fabric shade and the pool of light it casts.
 */
export function lampLayer(scene) {
  const [c, ctx] = layer(scene),
    scale = scene.scale,
    g = lampGeom(scene),
    snow = scene.o.weather === 'snow';
  // warm halo on the wall and a pool of light on the shelf
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const h = ctx.createRadialGradient(g.x, g.cy, 0, g.x, g.cy, 170 * scale);
  h.addColorStop(0, 'rgba(255,196,120,.42)');
  h.addColorStop(0.4, 'rgba(255,170,90,.14)');
  h.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = h;
  ctx.fillRect(g.x - 180 * scale, g.cy - 180 * scale, 360 * scale, 360 * scale);
  const p = ctx.createRadialGradient(g.x, g.by, 0, g.x, g.by, 120 * scale);
  p.addColorStop(0, 'rgba(255,200,130,.38)');
  p.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = p;
  ctx.save();
  ctx.scale(1, 0.22);
  ctx.beginPath();
  ctx.arc(g.x, g.by / 0.22, 120 * scale, 0, 7);
  ctx.restore();
  ctx.fill();
  ctx.restore();
  // base and stem (brass)
  const brass = ctx.createLinearGradient(g.x - 18 * scale, 0, g.x + 18 * scale, 0);
  brass.addColorStop(0, '#6e5326');
  brass.addColorStop(0.35, '#e6c27a');
  brass.addColorStop(0.6, '#b38a42');
  brass.addColorStop(1, '#5a421c');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.ellipse(g.x, g.by - 4 * scale, 17 * scale, 5 * scale, 0, 0, 7);
  ctx.fill();
  ctx.fillRect(g.x - 17 * scale, g.by - 9 * scale, 34 * scale, 5 * scale);
  ctx.beginPath();
  ctx.ellipse(g.x, g.by - 9 * scale, 17 * scale, 4.5 * scale, 0, 0, 7);
  ctx.fill();
  ctx.fillRect(
    g.x - 2.2 * scale,
    g.shadeBot - 2 * scale,
    4.4 * scale,
    g.by - 9 * scale - g.shadeBot + 2 * scale,
  );
  // glowing fabric shade
  const tw = 24 * scale,
    bw = 40 * scale;
  ctx.beginPath();
  ctx.moveTo(g.x - tw, g.shadeTop);
  ctx.lineTo(g.x + tw, g.shadeTop);
  ctx.lineTo(g.x + bw, g.shadeBot);
  ctx.lineTo(g.x - bw, g.shadeBot);
  ctx.closePath();
  const sgrad = ctx.createLinearGradient(g.x - bw, 0, g.x + bw, 0);
  sgrad.addColorStop(0, '#e9a75a');
  sgrad.addColorStop(0.3, '#ffe1ae');
  sgrad.addColorStop(0.55, '#fff0cf');
  sgrad.addColorStop(1, '#d9934a');
  ctx.fillStyle = sgrad;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = ctx.createPattern(noise(), 'repeat');
  ctx.fillRect(g.x - bw, g.shadeTop, bw * 2, g.shadeBot - g.shadeTop);
  ctx.globalAlpha = 1;
  const vgrad = ctx.createLinearGradient(0, g.shadeTop, 0, g.shadeBot);
  vgrad.addColorStop(0, 'rgba(120,60,10,.18)');
  vgrad.addColorStop(0.5, 'rgba(255,255,255,0)');
  vgrad.addColorStop(1, 'rgba(255,240,200,.25)');
  ctx.fillStyle = vgrad;
  ctx.fillRect(g.x - bw, g.shadeTop, bw * 2, g.shadeBot - g.shadeTop);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,246,220,.95)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.shadeBot, bw, 4 * scale, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,90,30,.55)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.shadeTop, tw, 2.6 * scale, 0, 0, 7);
  ctx.fill();
  if (snow) {
    ctx.fillStyle = '#f4f7fb';
    ctx.beginPath();
    ctx.ellipse(g.x, g.shadeTop - 1.2 * scale, tw * 0.96, 3.4 * scale, 0, Math.PI, 0);
    ctx.fill();
  }
  return c;
}
