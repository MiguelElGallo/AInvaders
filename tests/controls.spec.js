import { test, expect } from '@playwright/test';

async function openGame(page) {
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'title');
  await expect(page.getByRole('button', { name: /start game/i })).toBeEnabled();
}

test('loads the entire fleet and supports click, sound, pause and focus loss', async ({ page }) => {
  const logos = new Set();
  page.on('response', (response) => {
    const match = new URL(response.url()).pathname.match(/\/assets\/logos\/([a-z]+)\.svg$/);
    if (match && response.ok()) logos.add(match[1]);
  });
  await openGame(page);
  expect([...logos].sort()).toEqual([
    'anthropic',
    'claude',
    'cohere',
    'copilot',
    'deepseek',
    'gemini',
    'grok',
    'meta',
    'mistral',
    'nvidia',
    'openai',
    'perplexity',
    'qwen',
    'xai',
  ]);

  const sound = page.locator('#sound');
  await sound.click();
  await expect(sound).toHaveClass(/\bmuted\b/);
  await sound.click();
  await expect(sound).not.toHaveClass(/\bmuted\b/);

  await page.locator('#play').click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'playing');
  for (const pause of [
    () => page.keyboard.press('p'),
    () => page.evaluate(() => window.dispatchEvent(new Event('blur'))),
  ]) {
    await pause();
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'paused');
    await page.getByRole('button', { name: /resume/i }).click();
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'playing');
  }
});

test('Enter starts a run and a scored run resets on reload', async ({ page }) => {
  await openGame(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'playing');
  await page.keyboard.down('Space');
  await expect(page.locator('#score')).toHaveText(/[1-9]/);
  await page.keyboard.up('Space');

  await page.reload();
  await expect(page.locator('#play')).toBeEnabled();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'title');
  await expect(page.locator('#score')).toHaveText(/^0+$/);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
});

test.describe('touch controls', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('two fingers can move and fire, cancel and rotate', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Multi-touch input uses the Chrome DevTools Protocol.');
    await openGame(page);
    await page.locator('#play').tap();
    const left = page.locator('[data-control="left"]');
    const fire = page.locator('[data-control="fire"]');
    const client = await page.context().newCDPSession(page);
    const points = [];
    for (const control of [left, fire]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const { x, y, width, height } = await control.boundingBox();
      points.push({ id: points.length + 1, x: x + width / 2, y: y + height / 2 });
    }

    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
    await expect(left).toHaveClass(/\bpressed\b/);
    await expect(fire).toHaveClass(/\bpressed\b/);
    await expect(page.locator('#score')).toHaveText(/[1-9]/);
    await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await expect(page.locator('#pad .pressed')).toHaveCount(0);

    const pointsBefore = Number(await page.locator('#score').textContent());
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#action')).toHaveCSS('width', '844px');
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'playing');
    await expect(left).toBeInViewport({ ratio: 1 });
    await expect(fire).toBeInViewport({ ratio: 1 });
    expect(Number(await page.locator('#score').textContent())).toBeGreaterThanOrEqual(pointsBefore);
    await page.locator('#pause').tap();
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'paused');
  });
});

test('quick fire between frames, game over and restart', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  const now = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1000));
  await openGame(page);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.clock.runFor(950);
  await expect(page.locator('#score')).toHaveText('000100');
  await page.keyboard.down('Space');
  for (let second = 0; second < 40; second++) {
    await page.clock.runFor(1000);
    if ((await page.locator('body').getAttribute('data-mode')) === 'over') break;
  }
  await page.keyboard.up('Space');
  await expect(page.locator('#message')).toHaveText('Game over');
  await expect(page.locator('#lives .lost')).toHaveCount(3);
  await expect(page.getByRole('button', { name: /Play again/i })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('#lives .lost')).toHaveCount(0);
  await expect(page.locator('#score')).toHaveText('000000');
  await expect(page.locator('#wave')).toHaveText('01');
});

test('collapsing and restoring the field preserves input', async ({ page }) => {
  await openGame(page);
  await page.keyboard.press('Enter');
  const field = page.locator('#field');
  await field.evaluate((el) => {
    el.style.height = '0px';
  });
  await expect(page.locator('#action')).toHaveAttribute('height', '1');
  await field.evaluate((el) => {
    el.style.height = '';
  });
  await expect(page.locator('#action')).toHaveAttribute('height', '900');
  await page.keyboard.down('Space');
  await expect(page.locator('#score')).toHaveText(/[1-9]/);
});

test('keyboard play clears the first wave and carries points forward', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  const now = new Date('2026-01-01T10:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1000));
  await openGame(page);
  await page.keyboard.press('Enter');
  await page.keyboard.down('Space');
  for (let pass = 0; pass < 12; pass++) {
    const code = pass % 2 ? 'ArrowLeft' : 'ArrowRight';
    await page.keyboard.down(code);
    await page.clock.runFor(pass === 0 ? 1050 : 2020);
    await page.keyboard.up(code);
    if ((await page.locator('#wave').textContent()) !== '01') break;
  }
  await page.keyboard.up('Space');
  await expect(page.locator('#wave')).toHaveText('02');
  await expect(page.locator('#status')).toHaveText('Wave 2, 21 enemies');
  expect(Number(await page.locator('#score').textContent())).toBeGreaterThanOrEqual(1400);
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'playing');
});
