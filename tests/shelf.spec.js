import { test, expect, openWith, clickVisible, STORAGE_KEY, SAMPLE_BOOKS } from './fixtures.js';

const books = (page) => page.locator('#hot .hotb');

test('an empty shelf invites you to add the first book', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#emptyState')).toBeVisible();
  await expect(page.locator('#count')).toHaveText('No books yet');
});

test('adds a book by typing its details', async ({ page }) => {
  await page.goto('/');
  await page.locator('#firstBtn').click();
  await page.locator('#man summary').click();
  await page.locator('#t').fill('The Hobbit');
  await page.locator('#a').fill('J.R.R. Tolkien');
  await page.locator('#pg').fill('310');
  await page.locator('#stars button').nth(4).click();
  await page.locator('#f button[type=submit]').click();

  await expect(books(page)).toHaveCount(1);
  await expect(books(page).first()).toHaveAttribute('aria-label', 'The Hobbit by J.R.R. Tolkien');
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), STORAGE_KEY);
  expect(saved.books[0]).toMatchObject({ title: 'The Hobbit', pages: 310, rating: 5 });
});

test('finds Bible books offline, by name or abbreviation', async ({ page }) => {
  await page.goto('/');
  await clickVisible(page, ['addBtn', 'addBtn2']);
  for (const [query, expected] of [
    ['first john', '1 John'],
    ['song of solomon', 'Song of Songs'],
    ['revelations', 'Revelation'],
  ]) {
    await page.locator('#q').fill(query);
    await expect(page.locator('#res .hit b').first()).toHaveText(expected);
  }
});

test('renders a saved shelf, and every book opens its details', async ({ page }) => {
  await openWith(page);
  await expect(books(page)).toHaveCount(SAMPLE_BOOKS.length);
  await expect(page.locator('#count')).toHaveText(`${SAMPLE_BOOKS.length} books read`);

  await books(page).filter({ hasText: '' }).nth(1).click();
  await expect(page.locator('#view')).toBeVisible();
  await expect(page.locator('#vT')).not.toBeEmpty();
});

test('removing a book can be undone', async ({ page }) => {
  await openWith(page);
  await books(page).first().click();
  await page.locator('#vDel').click();
  await expect(books(page)).toHaveCount(SAMPLE_BOOKS.length - 1);
  await page.locator('#toast button', { hasText: 'Undo' }).click();
  await expect(books(page)).toHaveCount(SAMPLE_BOOKS.length);
});

test('sorting by length puts the longest book first', async ({ page }) => {
  await openWith(page);
  await page.locator('#sort').selectOption('pages');
  await expect(books(page).first()).toHaveAttribute('aria-label', 'Project Hail Mary by Andy Weir');
});

test('a backup can be restored into an empty browser', async ({ page }) => {
  await openWith(page);
  await clickVisible(page, ['moreBtn', 'moreBtn2']);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#bkBtn').click()]);
  const file = await download.path();

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(books(page)).toHaveCount(0);

  await clickVisible(page, ['moreBtn', 'moreBtn2']);
  const chooser = page.waitForEvent('filechooser');
  await page.locator('#rsBtn').click();
  await (await chooser).setFiles(file);
  await expect(books(page)).toHaveCount(SAMPLE_BOOKS.length);
});

test('a broken backup file is rejected without changing the shelf', async ({ page }) => {
  await openWith(page);
  await clickVisible(page, ['moreBtn', 'moreBtn2']);
  const chooser = page.waitForEvent('filechooser');
  await page.locator('#rsBtn').click();
  await (
    await chooser
  ).setFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') });
  await expect(page.locator('#toast')).toContainText('isn’t a bookshelf backup');
  await expect(books(page)).toHaveCount(SAMPLE_BOOKS.length);
});
