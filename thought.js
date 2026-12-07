/** The "thought bubble" that shows a book's note in the live wallpaper. */

export function wrapLines(ctx, text, maxW, maxLines) {
  const words = text.split(/\s+/).filter(Boolean),
    lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW) cur = t;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let l = lines[maxLines - 1];
    while (l.length > 1 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
    lines[maxLines - 1] = l.trimEnd() + '…';
  }
  return lines;
}

function thoughtText(book) {
  const when = book.finished
    ? new Date(book.finished + '-01').toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : '';
  const stars = book.rating ? '★'.repeat(book.rating) : '';
  if (book.note)
    return {
      main: book.note,
      quote: true,
      by: [book.title, book.author].filter(Boolean).join('  ·  '),
      extra: stars,
    };
  return {
    main: book.title || 'Untitled',
    quote: false,
    by: book.author || '',
    extra: [when && 'Finished ' + when, stars].filter(Boolean).join('  ·  '),
  };
}

/**
 * The thought bubble above the shelves showing the lifted book's note (or title and date).
 */
export function drawThought(ctx, scene, thoughtFrame) {
  const { W, H, P, scale } = scene,
    slot = thoughtFrame.it,
    T = thoughtText(slot.b),
    f0 = Math.min(W, H) * (W > H ? 0.03 : 0.042);
  const zoneTop = scene.thoughtTop,
    zoneBot = scene.rows[0].base - 214 * scale - 20 * scale,
    zoneH = Math.max(f0 * 4, zoneBot - zoneTop);
  const bw = Math.min(W * 0.78, f0 * 24);
  let fs = f0,
    lines,
    inner;
  ctx.save();
  ctx.globalAlpha = thoughtFrame.a;
  for (let i = 0; i < 12; i++) {
    ctx.font = `italic 400 ${fs}px "Young Serif",Georgia,serif`;
    inner = bw - fs * 3.2;
    lines = wrapLines(ctx, T.quote ? `“${T.main}”` : T.main, inner, 5);
    if (lines.length * fs * 1.32 + fs * 2.4 <= zoneH * 0.86) break;
    fs *= 0.9;
  }
  const textH = lines.length * fs * 1.32 + (T.by ? fs * 1.15 : 0) + (T.extra ? fs * 0.95 : 0);
  const bh = textH + fs * 2.4,
    leftLimit = scene.win ? scene.win.x2 + bw / 2 + 16 * scene.scale : bw / 2 + W * 0.04,
    cx = Math.max(leftLimit, Math.min(W - bw / 2 - W * 0.04, slot.x + slot.w / 2)),
    cy = zoneTop + zoneH / 2;
  // cloud
  ctx.save();
  ctx.shadowColor = scene.dark ? 'rgba(0,0,0,.25)' : 'rgba(110,70,35,.12)';
  ctx.shadowBlur = fs * 1.6;
  ctx.shadowOffsetY = fs * 0.3;
  ctx.fillStyle = scene.dark ? 'rgba(36,28,30,.55)' : 'rgba(255,253,249,.6)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, bw / 2, bh / 2, 0, 0, 7);
  const n = Math.max(10, Math.round(bw / (fs * 2.2)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      r = bh * (0.22 + 0.06 * Math.sin(i * 2.3));
    ctx.moveTo(cx + ((Math.cos(a) * bw) / 2) * 0.93 + r, cy + ((Math.sin(a) * bh) / 2) * 0.9);
    ctx.arc(cx + ((Math.cos(a) * bw) / 2) * 0.93, cy + ((Math.sin(a) * bh) / 2) * 0.9, r, 0, 7);
  }
  ctx.fill();
  // trail of little bubbles down to the book
  const bx = slot.x + slot.w / 2,
    by = slot.base - slot.h - (thoughtFrame.lift || 0) - 8 * scale,
    ex = cx + (bx - cx) * 0.35,
    ey = cy + bh / 2 + fs * 0.2;
  [
    [0.28, 0.16],
    [0.56, 0.26],
    [0.82, 0.38],
  ].forEach(([t, r]) => {
    ctx.beginPath();
    ctx.arc(bx + (ex - bx) * t, by + (ey - by) * t, fs * r, 0, 7);
    ctx.fill();
  });
  ctx.restore();
  // words
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let y = cy - textH / 2 + fs;
  ctx.fillStyle = scene.dark ? '#f4e7d6' : P[2];
  ctx.font = `italic 400 ${fs}px "Young Serif",Georgia,serif`;
  for (const l of lines) {
    ctx.fillText(l, cx, y);
    y += fs * 1.32;
  }
  if (T.by) {
    y += fs * 0.05;
    ctx.fillStyle = scene.dark ? '#cbb79f' : P[3];
    ctx.font = `500 ${fs * 0.5}px Inter,sans-serif`;
    ctx.fillText(T.by.toUpperCase(), cx, y);
    y += fs * 0.95;
  }
  if (T.extra) {
    ctx.fillStyle = '#d49a2e';
    ctx.font = `500 ${fs * 0.5}px Inter,sans-serif`;
    ctx.fillText(T.extra, cx, y);
  }
  ctx.restore();
}
