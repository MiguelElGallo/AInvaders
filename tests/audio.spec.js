import { test, expect } from '@playwright/test';

async function openWithMeter(page) {
  await page.addInitScript(() => {
    // Listen in parallel at the real Web Audio output. Keep the speaker path untouched.
    const meters = new Map();
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...args) {
      const result = connect.call(this, target, ...args);
      if (target === this.context.destination) {
        if (!meters.has(target)) meters.set(target, this.context.createAnalyser());
        connect.call(this, meters.get(target));
      }
      return result;
    };

    const samples = new Float32Array(2048);
    window.measureGameOutput = async (count) => {
      let audible = 0;
      let peak = 0;
      for (let i = 0; i < count; i++) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        let level = 0;
        for (const meter of meters.values()) {
          if (meter.context.state !== 'running') continue;
          meter.getFloatTimeDomainData(samples);
          for (const sample of samples) level = Math.max(level, Math.abs(sample));
        }
        if (level > 0.005) audible++;
        peak = Math.max(peak, level);
      }
      return { audible, peak };
    };
  });
  await page.goto('./');
  await expect(page.locator('#play')).toBeEnabled();
}

async function expectSoundtrack(page) {
  // A single start or resume chime must not pass as continuous playback.
  await expect
    .poll(() => page.evaluate(async () => (await window.measureGameOutput(25)).audible), { timeout: 8000 })
    .toBeGreaterThanOrEqual(18);
}

test('music starts on click, mute silences firing and music, and unmute restores playback', async ({
  page,
}) => {
  await openWithMeter(page);
  expect(await page.evaluate(async () => (await window.measureGameOutput(6)).peak)).toBe(0);
  await page.locator('#play').click();
  await expectSoundtrack(page);

  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveClass(/\bmuted\b/);
  await page.keyboard.down('Space');
  await expect(page.locator('#score')).toHaveText(/[1-9]/);
  expect(await page.evaluate(async () => (await window.measureGameOutput(12)).peak)).toBeLessThan(0.0001);
  await page.keyboard.up('Space');

  await page.keyboard.press('m');
  await expectSoundtrack(page);
});

test.describe('mobile audio', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('a tap on Start unlocks music and pause silences it until resume', async ({ page }) => {
    await openWithMeter(page);
    await page.locator('#play').tap();
    await expectSoundtrack(page);

    await page.locator('#pause').tap();
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'paused');
    // Let the pause effect decay, then require a full quiet window.
    await expect
      .poll(() => page.evaluate(async () => (await window.measureGameOutput(12)).peak))
      .toBeLessThan(0.0001);
    await page.locator('#play').tap();
    await expectSoundtrack(page);
  });
});

test('the laser is audible even when the soundtrack cannot load', async ({ page }) => {
  await page.route('**/assets/audio/rooftop.mp3', (route) => route.abort());
  await page.route('**/assets/audio/start.wav', (route) => route.abort());
  await openWithMeter(page);
  await page.keyboard.press('Enter');
  await page.keyboard.down('Space');
  await expect
    .poll(() => page.evaluate(async () => (await window.measureGameOutput(10)).peak))
    .toBeGreaterThan(0.02);
  await page.keyboard.up('Space');
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'playing');
});
