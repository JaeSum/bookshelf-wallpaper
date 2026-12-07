import { test as base, expect } from '@playwright/test';

export const STORAGE_KEY = 'bookshelf-wallpaper-maker.v1';

/** A small, realistic shelf used by most tests. */
export const SAMPLE_BOOKS = [
  ['Norwegian Wood', 'Haruki Murakami', 389, 'Quietly devastating.'],
  ['Dune', 'Frank Herbert', 412, 'Read it in one weekend.'],
  ['The Midnight Library', 'Matt Haig', 304, ''],
  ['Project Hail Mary', 'Andy Weir', 476, 'Laughed out loud.'],
  ['Klara and the Sun', 'Kazuo Ishiguro', 303, ''],
  ['Genesis', 'The Bible', 70, ''],
  ['Educated', 'Tara Westover', 334, ''],
  ['Sapiens', 'Yuval Noah Harari', 443, ''],
].map(([title, author, pages, note], i) => ({
  id: `t${i}`,
  title,
  author,
  pages,
  note,
  rating: 4,
  finished: `2026-0${(i % 9) + 1}`,
  addedAt: i,
}));

export const test = base.extend({
  /** Fails the test on any uncaught page error, and keeps tests offline and deterministic. */
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/openlibrary\.org/, (route) => route.abort());
    await use(page);
    expect(errors, 'uncaught errors in the page').toEqual([]);
  },
});

/** Opens the app with the given saved data already in localStorage. */
export async function openWith(page, data = { name: 'My Bookshelf', books: SAMPLE_BOOKS }, hash = '') {
  await page.goto('/');
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, JSON.stringify(value)),
    [STORAGE_KEY, data],
  );
  await page.goto('/' + hash);
  await page.reload();
}

/** Replaces the clipboard so tests can read links the app "copies". */
export async function captureClipboard(page) {
  await page.evaluate(() => {
    navigator.clipboard.writeText = (text) => {
      window.__copied = text;
      return Promise.resolve();
    };
  });
  return () => page.evaluate(() => window.__copied);
}

/** Clicks the visible variant of a button (desktop header or phone bottom bar). */
export async function clickVisible(page, ids) {
  for (const id of ids) {
    const el = page.locator('#' + id);
    if (await el.isVisible()) return el.click();
  }
  throw new Error('none visible: ' + ids.join(', '));
}

export { expect };
