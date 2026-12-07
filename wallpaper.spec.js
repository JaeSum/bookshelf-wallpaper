import fs from 'node:fs';
import { test, expect, openWith, clickVisible, captureClipboard, SAMPLE_BOOKS } from './fixtures.js';

/** Reads width and height straight from a PNG file header. */
function pngSize(file) {
  const buf = fs.readFileSync(file);
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

async function openWallpaper(page) {
  await clickVisible(page, ['wpBtn', 'wpBtn2']);
  await expect(page.locator('#wp')).toBeVisible();
}

async function saveStill(page) {
  await expect(page.locator('#wpSave')).toBeEnabled({ timeout: 30_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#wpSave').click()]);
  return download.path();
}

for (const [size, width, height] of [
  ['Phone', 1179, 2556],
  ['Desktop', 2560, 1440],
]) {
  test(`saves a ${size.toLowerCase()} wallpaper at ${width}x${height}`, async ({ page }) => {
    await openWith(page);
    await openWallpaper(page);
    await page.locator('#sizes .chip', { hasText: size }).click();
    expect(pngSize(await saveStill(page))).toEqual({ width, height });
  });
}

test('every look option still produces a wallpaper', async ({ page }) => {
  await openWith(page);
  await openWallpaper(page);
  await page.locator('#bgs .swatch[aria-label="Midnight"]').click();
  await page.locator('#timeChips .chip', { hasText: 'Night' }).click();
  await page.locator('#weatherChips .chip', { hasText: 'Snow' }).click();
  pngSize(await saveStill(page));
  await page.locator('#weatherChips .chip', { hasText: 'Rain' }).click();
  pngSize(await saveStill(page));
});

test('decorations persist, and wizard wands are capped at five', async ({ page }) => {
  await openWith(page);
  await openWallpaper(page);
  await page.locator('details.deco summary', { hasText: 'Sticky notes' }).click();
  await page.locator('#addNote').click();
  await page.locator('#noteList input').last().fill('Read 30 books this year!');

  await page.locator('details.deco summary', { hasText: 'Flower vase' }).click();
  await page.locator('#vaseOn').check();
  await page.locator('#flowerChips .chip', { hasText: 'Wizard wands' }).click();
  await expect(page.locator('#flowerCount')).toHaveAttribute('max', '5');
  await expect(page.locator('#wandHint')).toBeVisible();
  pngSize(await saveStill(page));

  await page.reload();
  await openWallpaper(page);
  await expect(page.locator('#notesCount')).toHaveText('· 1');
  await expect(page.locator('#vaseState')).toContainText('wands');
});

test('a window with a street lamp can be added and is remembered', async ({ page }) => {
  await openWith(page);
  await openWallpaper(page);
  await page.locator('details.deco summary', { hasText: 'Window' }).click();
  await page.locator('#winOn').check();
  await page.locator('#timeChips .chip', { hasText: 'Night' }).click();
  pngSize(await saveStill(page));
  await page.reload();
  await openWallpaper(page);
  await expect(page.locator('#winState')).toHaveText('· on');
});

test('the live wallpaper link works in a browser with no saved data', async ({ page, browser }) => {
  await openWith(page);
  await openWallpaper(page);
  const copied = await captureClipboard(page);
  await page.locator('#tLive').click();
  await page.locator('#liveCopy').click();
  await expect.poll(copied).toContain('#live:');
  const link = await copied();

  const fresh = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const live = await fresh.newPage();
  const errors = [];
  live.on('pageerror', (e) => errors.push(e.message));
  await live.route(/openlibrary\.org/, (route) => route.abort());
  await live.goto(link);
  await expect(live.locator('body')).toHaveClass(/live/);
  // the canvas should have real pixels on it (not blank)
  await expect
    .poll(() =>
      live.evaluate(() => {
        const c = document.getElementById('live');
        const d = c.getContext('2d').getImageData(c.width / 2, c.height * 0.6, 1, 1).data;
        return d[3];
      }),
    )
    .toBe(255);
  expect(errors).toEqual([]);
  await fresh.close();
});

test('a share link opens a read-only copy of the shelf', async ({ page, browser }) => {
  await openWith(page);
  const copied = await captureClipboard(page);
  await clickVisible(page, ['moreBtn', 'moreBtn2']);
  await page.locator('#shareBtn').click();
  await expect.poll(copied).toContain('#shelf:');

  const fresh = await browser.newContext();
  const shared = await fresh.newPage();
  await shared.goto(await copied());
  await expect(shared.locator('#banner')).toBeVisible();
  await expect(shared.locator('#hot .hotb')).toHaveCount(SAMPLE_BOOKS.length);
  await expect(shared.locator('#addBtn')).toBeHidden();
  await fresh.close();
});

test('a tampered share link is handled gracefully', async ({ page }) => {
  await page.goto('/#shelf:jthis-is-not-valid');
  await expect(page.locator('#toast')).toContainText('looks broken');
});
