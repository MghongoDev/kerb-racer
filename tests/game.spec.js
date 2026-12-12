// The game exposes window.__race for tests:
//   state()            -> snapshot { phase, lap, totalLaps, speed, x, y, angle, offroad, position, raceTime, bestTime, ai: [{x,y,lap}] }
//   step(dt, frames)   -> advance the simulation by hand (the real loop is paused with ?manual=1)
//   setInput({up,down,left,right})
//   setAutopilot(bool) -> the player car drives itself along the racing line
const { test, expect } = require('@playwright/test');

const state = (page) => page.evaluate(() => window.__race.state());
const step = (page, frames) => page.evaluate((n) => window.__race.step(1 / 60, n), frames);

async function startRace(page) {
  await page.keyboard.press('Enter');
  await step(page, 60 * 4); // let the 3-2-1 countdown finish
  expect((await state(page)).phase).toBe('racing');
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?manual=1');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('page loads with a canvas, a title screen and no errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await expect(page).toHaveTitle(/Racer/i);
  const canvas = page.locator('canvas#game');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box.width).toBeGreaterThan(600);
  expect((await state(page)).phase).toBe('title');
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test('Enter starts a countdown, then the race', async ({ page }) => {
  await page.keyboard.press('Enter');
  expect((await state(page)).phase).toBe('countdown');
  await step(page, 60);
  expect((await state(page)).phase).toBe('countdown');
  await step(page, 60 * 3);
  expect((await state(page)).phase).toBe('racing');
});

test('the car cannot move during the countdown', async ({ page }) => {
  await page.keyboard.press('Enter');
  const before = await state(page);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 60);
  const after = await state(page);
  expect(after.speed).toBe(0);
  expect(after.x).toBe(before.x);
});

test('holding up accelerates the car and moves it', async ({ page }) => {
  await startRace(page);
  const before = await state(page);
  await page.keyboard.down('ArrowUp');
  await step(page, 60);
  await page.keyboard.up('ArrowUp');
  const after = await state(page);
  expect(after.speed).toBeGreaterThan(50);
  const moved = Math.hypot(after.x - before.x, after.y - before.y);
  expect(moved).toBeGreaterThan(20);
});

test('WASD works too, and steering turns the car', async ({ page }) => {
  await startRace(page);
  await page.keyboard.down('w');
  await step(page, 30);
  const before = await state(page);
  await page.keyboard.down('d');
  await step(page, 30);
  await page.keyboard.up('d');
  await page.keyboard.up('w');
  const after = await state(page);
  expect(after.angle).not.toBeCloseTo(before.angle, 1);
});

test('braking slows the car down', async ({ page }) => {
  await startRace(page);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 90);
  const fast = (await state(page)).speed;
  await page.evaluate(() => window.__race.setInput({ down: true }));
  await step(page, 30);
  expect((await state(page)).speed).toBeLessThan(fast);
});

test('driving off the road caps the speed', async ({ page }) => {
  await startRace(page);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 120);
  const onRoad = await state(page);
  // steer hard left until we leave the road
  await page.evaluate(() => window.__race.setInput({ up: true, left: true }));
  let s = onRoad;
  for (let i = 0; i < 40 && !s.offroad; i++) {
    await step(page, 5);
    s = await state(page);
  }
  expect(s.offroad).toBe(true);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 90);
  s = await state(page);
  if (s.offroad) expect(s.speed).toBeLessThan(onRoad.speed * 0.6);
});

test('AI cars drive during the race', async ({ page }) => {
  await startRace(page);
  const before = (await state(page)).ai;
  expect(before.length).toBeGreaterThanOrEqual(3);
  await step(page, 120);
  const after = (await state(page)).ai;
  after.forEach((car, i) => {
    expect(Math.hypot(car.x - before[i].x, car.y - before[i].y)).toBeGreaterThan(50);
  });
});

test('a full race on autopilot counts 3 laps, finishes and saves the best time', async ({ page }) => {
  await startRace(page);
  await page.evaluate(() => window.__race.setAutopilot(true));
  let s = await state(page);
  expect(s.lap).toBe(1);
  let sawLap2 = false;
  for (let i = 0; i < 400 && s.phase === 'racing'; i++) {
    await step(page, 60);
    s = await state(page);
    if (s.lap === 2) sawLap2 = true;
  }
  expect(sawLap2).toBe(true);
  expect(s.phase).toBe('finished');
  expect(s.position).toBeGreaterThanOrEqual(1);
  expect(s.position).toBeLessThanOrEqual(4);
  expect(s.raceTime).toBeGreaterThan(10);
  const saved = await page.evaluate(() => Number(localStorage.getItem('racer.bestTime')));
  expect(saved).toBeCloseTo(s.raceTime, 2);

  // Enter restarts
  await page.keyboard.press('Enter');
  s = await state(page);
  expect(s.phase).toBe('countdown');
  expect(s.lap).toBe(1);
  expect(s.bestTime).toBeCloseTo(saved, 2);
});

test('driving backwards past the line does not count a lap', async ({ page }) => {
  await startRace(page);
  await page.evaluate(() => window.__race.setInput({ down: true }));
  await step(page, 60 * 6);
  const s = await state(page);
  expect(s.lap).toBe(1);
});

// view() -> { heading, sx, sy, w, h }: the player car's heading and position on screen
// (heading in radians, canvas convention: -PI/2 is straight up)
const view = (page) => page.evaluate(() => window.__race.view());
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

test('the camera turns with the car, so the car points up the screen at the start', async ({ page }) => {
  await startRace(page);
  const v = await view(page);
  expect(angleGap(v.heading, -Math.PI / 2)).toBeLessThan(0.05);
});

test('the car stays pointing up, near the bottom middle of the screen, after cornering', async ({ page }) => {
  await startRace(page);
  const start = await state(page);
  await page.evaluate(() => window.__race.setInput({ up: true, right: true }));
  await step(page, 60);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 45);
  const s = await state(page);
  const v = await view(page);
  expect(angleGap(s.angle, start.angle)).toBeGreaterThan(0.3);     // the car really turned in the world
  expect(angleGap(v.heading, -Math.PI / 2)).toBeLessThan(0.1);     // but still points up on screen
  expect(Math.abs(v.sx - v.w / 2)).toBeLessThan(v.w * 0.15);
  expect(v.sy).toBeGreaterThan(v.h * 0.5);
  expect(v.sy).toBeLessThan(v.h * 0.9);
});

// ---------- pause ----------
async function hideTab(page) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

test('P pauses mid-race: the cars and the clock stop, and P again resumes', async ({ page }) => {
  await startRace(page);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 60);
  await page.keyboard.press('p');
  const paused = await state(page);
  expect(paused.paused).toBe(true);
  expect(paused.phase).toBe('racing');
  await expect(page.locator('#pause')).toBeVisible();
  await step(page, 120);
  const later = await state(page);
  expect(later.x).toBe(paused.x);
  expect(later.raceTime).toBe(paused.raceTime);
  expect(later.ai).toEqual(paused.ai);

  await page.keyboard.press('p');
  expect((await state(page)).paused).toBe(false);
  await expect(page.locator('#pause')).toBeHidden();
  await step(page, 30);
  const resumed = await state(page);
  expect(resumed.raceTime).toBeGreaterThan(paused.raceTime);
  expect(resumed.x).not.toBe(paused.x);
});

test('the countdown can be paused too', async ({ page }) => {
  await page.keyboard.press('Enter');
  await page.keyboard.press('p');
  await step(page, 60 * 5);
  const s = await state(page);
  expect(s.phase).toBe('countdown');
  expect(s.paused).toBe(true);
});

test('Esc opens the pause menu instead of quitting; Resume continues the race', async ({ page }) => {
  await startRace(page);
  await page.keyboard.press('Escape');
  let s = await state(page);
  expect(s.phase).toBe('racing');
  expect(s.paused).toBe(true);
  await page.locator('#btn-resume').click();
  s = await state(page);
  expect(s.paused).toBe(false);
  expect(s.phase).toBe('racing');
});

test('Restart race from the pause menu starts a fresh countdown', async ({ page }) => {
  await startRace(page);
  await page.evaluate(() => window.__race.setInput({ up: true }));
  await step(page, 120);
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__race.setInput({}));
  await page.locator('#btn-restart').click();
  const s = await state(page);
  expect(s.paused).toBe(false);
  expect(s.phase).toBe('countdown');
  expect(s.raceTime).toBe(0);
  expect(s.speed).toBe(0);
});

test('Quit to title from the pause menu goes back to the title screen', async ({ page }) => {
  await startRace(page);
  await page.keyboard.press('Escape');
  await page.locator('#btn-quit').click();
  const s = await state(page);
  expect(s.paused).toBe(false);
  expect(s.phase).toBe('title');
  await expect(page.locator('#title')).toBeVisible();
});

test('switching tabs pauses the race', async ({ page }) => {
  await startRace(page);
  await hideTab(page);
  expect((await state(page)).paused).toBe(true);
});

test('pause does nothing on the title screen', async ({ page }) => {
  await page.keyboard.press('p');
  await hideTab(page);
  const s = await state(page);
  expect(s.paused).toBe(false);
  await expect(page.locator('#pause')).toBeHidden();
});
