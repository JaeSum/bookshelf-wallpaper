/** Saving and loading the shelf (localStorage), sorting books and fetching missing page counts. */

import { $, KEY, colorOf, hue } from './core.js';
import { state } from './state.js';
import { toast } from './ui.js';
import { biblePages } from './bible.js';
import { render } from './shelf-view.js';

export function removeBook(id) {
  const i = state.books.findIndex((b) => b.id === id);
  if (i < 0) return;
  const [gone] = state.books.splice(i, 1);
  after();
  toast(`Removed “${gone.title}”`, 'Undo', () => {
    state.books.splice(Math.min(i, state.books.length), 0, gone);
    after();
    toast('Put back on the shelf');
  });
}

export function savePhotos() {
  try {
    localStorage.setItem(KEY + '.photos', JSON.stringify(state.photos));
    return true;
  } catch {
    toast('That photo is too big to keep — try a smaller one');
    return false;
  }
}

/**
 * Persists the shelf to localStorage (no-op on a read-only shared shelf).
 */
export function save() {
  if (state.readOnly) return;
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        name: state.shelfName,
        books: state.books,
        bg: state.wpBg,
        decor: state.decor,
        weather: state.wpWeather,
        time: state.wpTime,
      }),
    );
  } catch {
    $('note').textContent =
      'This browser isn’t saving your books. Use “Back up books” before closing the page.';
  }
}

export function after() {
  save();
  render();
}

/**
 * Looks up page counts for books added before page-based thickness existed.
 */
export async function backfill() {
  if (state.readOnly) return;
  let changed = false;
  for (const book of state.books) {
    if (book.pages || book.pagesTried) continue;
    if (book.author === 'The Bible') {
      const p = biblePages(book.title);
      if (p) {
        book.pages = p;
        changed = true;
        continue;
      }
    }
    try {
      const r = await fetch(
        `https://openlibrary.org/search.json?title=${encodeURIComponent(book.title)}${book.author ? '&author=' + encodeURIComponent(book.author) : ''}&fields=number_of_pages_median&limit=3`,
      );
      const j = await r.json(),
        p = (j.docs || []).map((d) => d.number_of_pages_median).find((n) => n > 0);
      book.pagesTried = true;
      if (p) {
        book.pages = p;
      }
      changed = true;
    } catch {
      break;
    }
  }
  if (changed) after();
}

/**
 * Books in the order chosen in the "Sorted by" menu.
 */
export function sorted() {
  const s = $('sort').value,
    a = [...state.books];
  if (s === 'colour') a.sort((x, y) => hue(colorOf(x)) - hue(colorOf(y)));
  else if (s === 'author') a.sort((x, y) => (x.author || '').localeCompare(y.author || ''));
  else if (s === 'title') a.sort((x, y) => (x.title || '').localeCompare(y.title || ''));
  else if (s === 'pages') a.sort((x, y) => (y.pages || 0) - (x.pages || 0));
  else if (s === 'rating') a.sort((x, y) => (y.rating || 0) - (x.rating || 0));
  else
    a.sort(
      (x, y) =>
        (x.finished || '9999').localeCompare(y.finished || '9999') || (x.addedAt || 0) - (y.addedAt || 0),
    );
  return a;
}
