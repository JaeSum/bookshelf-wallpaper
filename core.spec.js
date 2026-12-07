import { test, expect } from './fixtures.js';

// Pure helpers, tested in the browser by importing the real module.
test.describe('core helpers', () => {
  test.beforeEach(async ({ page }) => page.goto('/'));

  test('rng is deterministic per seed', async ({ page }) => {
    const [a, b, c] = await page.evaluate(async () => {
      const { rng } = await import('/js/core.js');
      const take = (seed) => Array.from({ length: 5 }, rng(seed));
      return [take(42), take(42), take(7)];
    });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  test('shuffle keeps every item exactly once', async ({ page }) => {
    const out = await page.evaluate(async () => {
      const { shuffle } = await import('/js/core.js');
      return shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    });
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test('thicker books for more pages, within limits', async ({ page }) => {
    const widths = await page.evaluate(async () => {
      const { dims } = await import('/js/core.js');
      return [50, 300, 900, 4000].map((pages) => dims({ id: 'x', title: 'x', pages }).w);
    });
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(16);
    expect(Math.max(...widths)).toBeLessThanOrEqual(72);
  });

  test('text colour stays readable on light and dark spines', async ({ page }) => {
    const [onLight, onDark] = await page.evaluate(async () => {
      const { textOn } = await import('/js/core.js');
      return [textOn('#f5f0e6'), textOn('#1f2a44')];
    });
    expect(onLight).toBe('#1d1d1f');
    expect(onDark).toBe('#f7f2ea');
  });

  test('decorations from untrusted sources are sanitised', async ({ page }) => {
    const clean = await page.evaluate(async () => {
      const { cleanDecor } = await import('/js/decor.js');
      return cleanDecor({
        vase: { on: 1, type: '<script>', count: 99, style: 'gold' },
        notes: [
          { id: 'a"><img>', color: 'neon', text: 'x'.repeat(500), photo: true, src: 'javascript:alert(1)' },
        ],
      });
    });
    expect(clean.vase).toEqual({ on: true, type: 'tulip', count: 15, style: 'ceramic' });
    expect(clean.notes[0]).toMatchObject({ id: 'aimg', color: 'yellow', photo: true, src: null });
    expect(clean.notes[0].text.length).toBe(90);
    expect(clean.window).toEqual({ on: false });
  });

  test('the train passes rarely, and only in the live wallpaper', async ({ page }) => {
    const seen = await page.evaluate(async () => {
      const { trainAge } = await import('/js/window.js');
      const live = { win: {}, o: { live: true } },
        still = { win: {}, o: { live: false } };
      let on = 0;
      for (let t = 0; t < 600; t += 0.5) if (trainAge(live, t) >= 0) on += 0.5;
      return { share: on / 600, still: trainAge(still, 30), first: trainAge(live, 30) >= 0 };
    });
    expect(seen.first).toBe(true);
    expect(seen.share).toBeLessThan(0.1);
    expect(seen.still).toBe(-1);
  });
});
