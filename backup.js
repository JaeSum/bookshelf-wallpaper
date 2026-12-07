/** Back up and restore the shelf (books, decorations and photos) as a JSON file. */

import { $ } from './core.js';
import { state } from './state.js';
import { download, fileBase, toast } from './ui.js';
import { after, savePhotos } from './store.js';
import { cleanDecor, cleanPhotos } from './decor.js';

$('bkBtn').onclick = () => {
  $('more').close();
  download(
    JSON.stringify(
      {
        name: state.shelfName,
        books: state.books,
        decor: state.decor,
        photos: state.photos,
      },
      null,
      1,
    ),
    `${fileBase()} backup.json`,
    'application/json',
  );
  toast('Backup saved to your downloads');
};

$('rsBtn').onclick = () => {
  $('more').close();
  $('rsFile').click();
};

const hexOk = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : null);

$('rsFile').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (!Array.isArray(j.books)) throw new Error('not a bookshelf backup');
    state.books = j.books
      .filter((book) => book && typeof book.title === 'string')
      .map((book) => ({
        id: String(book.id || Math.random().toString(36).slice(2)).slice(0, 40),
        title: book.title.slice(0, 120),
        author: String(book.author || '').slice(0, 80),
        finished: /^\d{4}-\d{2}$/.test(book.finished) ? book.finished : '',
        rating: Math.max(0, Math.min(5, book.rating | 0)),
        color: hexOk(book.color),
        accent: hexOk(book.accent),
        cover: Number.isInteger(book.cover) ? book.cover : null,
        pages: Number.isInteger(book.pages) && book.pages > 0 && book.pages <= 5000 ? book.pages : null,
        note: String(book.note || '').slice(0, 400),
        addedAt: +book.addedAt || 0,
      }));
    if (j.decor) {
      state.decor = cleanDecor(j.decor);
      state.photos = cleanPhotos(j.photos);
      savePhotos();
    }
    if (typeof j.name === 'string' && j.name.trim()) state.shelfName = j.name.trim().slice(0, 60);
    toast(`Restored ${state.books.length} books`);
    after();
  } catch {
    toast('That file isn’t a bookshelf backup');
  }
  e.target.value = '';
};
