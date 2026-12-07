/** Tiny UI helpers used across the app: toasts, file downloads and clipboard. */

import { $ } from './core.js';
import { state } from './state.js';

export const toast = (m, label, fn) => {
  const t = $('toast'),
    sp = document.createElement('span');
  sp.textContent = m;
  t.replaceChildren(sp);
  if (label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => {
      t.classList.remove('on');
      fn();
    };
    t.append(b);
  }
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), label ? 6000 : 3200);
};

export const fileBase = () => state.shelfName.replace(/[^\w\- ]+/g, '').trim() || 'bookshelf';

export function download(data, name, type) {
  const blob =
    data instanceof Blob
      ? data
      : new Blob([data], {
          type,
        });
  const u = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
}

export async function copyText(t, msg) {
  try {
    await navigator.clipboard.writeText(t);
    toast(msg);
  } catch {
    prompt?.('Copy this link:', t);
  }
}
