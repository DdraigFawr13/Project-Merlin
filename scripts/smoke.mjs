// Browser smoke test (P1.S1): build, serve, load at phone width, wait for the service worker,
// go offline and reload. Passes only if the title screen still renders offline.
// Uses the container's Chromium (WEB-05). Run: npm run build && npm run test:browser
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright');
const port = 4179;
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], {
  stdio: 'pipe',
  detached: true, // own process group, so stop() also ends the vite child that npx starts
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {}
};
const fail = (msg) => {
  console.error(`FAIL smoke: ${msg}`);
  stop();
  process.exit(1);
};
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => d.toString().includes(String(port)) && resolve());
  server.on('exit', () => reject(new Error('preview server exited')));
  setTimeout(() => reject(new Error('preview server did not start in 15 s')), 15000);
}).catch((e) => fail(e.message));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
// Security check F1: any Content-Security-Policy violation on any screen fails the smoke test.
page.on('console', (m) => /Content Security Policy/i.test(m.text()) && errors.push(m.text()));
await page.goto(`http://localhost:${port}/`);
await page.getByRole('heading', { name: 'Magus' }).waitFor({ timeout: 5000 });
const swReady = await Promise.race([
  page.evaluate(() => navigator.serviceWorker.ready.then(() => true)),
  new Promise((r) => setTimeout(() => r(false), 10000)),
]);
if (!swReady) fail('service worker not ready within 10 s');
await page.reload(); // let the active service worker control the page
await context.setOffline(true);
await page.reload();
const offlineOk = await page.getByRole('heading', { name: 'Magus' }).isVisible();
const offlineLabel = await page.getByText('Offline ·').isVisible();
const width = await page.evaluate(() => document.documentElement.scrollWidth);

// P1.S4: practice screen offline. Trace Ignis with its strokes swapped, cast, and expect Maren's
// line and the replay. Mouse drags fire the same pointer events as a finger.
// P5.S2: Practice lives in the Training yard, runes first.
await page.getByRole('button', { name: /Training yard/ }).click();
const pad = page.getByRole('img', { name: 'Trace the rune here' });
await pad.waitFor({ timeout: 5000 });
// P2.S5: every rune's guide draws itself when picked, not only the first one shown. Finish the
// drawing on screen, pick the next rune and expect its first stroke to be drawing again.
const templates = JSON.parse(readFileSync('src/data/runes.json', 'utf8')).runes;
const stillGuides = [];
// P6.S2: Ventus is taught in the Library, so the Training yard hides it until then.
const shownRunes = (await page.getByRole('radio').allTextContents()).map((t) => t.trim());
const ventusHidden = !shownRunes.includes('Ventus');
const shownTemplates = templates.filter((r) => shownRunes.includes(r.name));
for (const r of [...shownTemplates.slice(1), shownTemplates[0]]) {
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await page.getByRole('radio', { name: r.name }).click();
  const drawing = await page.evaluate(
    () => document.querySelector('.guide .ink')?.getAnimations()[0]?.playState === 'running',
  );
  if (!drawing) stillGuides.push(r.name);
}
const b = await pad.boundingBox();
const at = (x, y) => [b.x + b.width * (0.15 + (0.7 * x) / 100), b.y + b.height * (0.15 + (0.7 * y) / 100)];
// Ignis from its template, strokes swapped: the flame first, then the bowl.
const ignisStrokes = templates.find((r) => r.word === 'ignis').strokes;
for (const stroke of [ignisStrokes[1], ignisStrokes[0]]) {
  await page.mouse.move(...at(...stroke[0]));
  await page.mouse.down();
  for (const [x, y] of stroke.slice(1))
    await page.mouse.move(...at(x, y), { steps: Math.max(2, Math.ceil(40 / stroke.length)) });
  await page.mouse.up();
  await page.waitForTimeout(150);
}
await page.getByRole('button', { name: 'Cast', exact: true }).click();
const line = await page
  .locator('p.line')
  .textContent({ timeout: 5000 })
  .catch(() => '');
const replayShown = await page.getByRole('img', { name: 'Your trace over the ideal rune' }).isVisible();
// P2.S5: the replay's ideal draws itself stroke by stroke too.
const idealDrawing = await page.evaluate(
  () => document.querySelector('figure path[pathLength]')?.getAnimations()[0]?.playState === 'running',
);
// P3.S1 (D-020): once the replay has played, the out-of-turn stroke is marked on the ink with its
// cost; a tap on the mark gives Maren's line for it.
await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
const mark = page.getByRole('button', { name: /^Lost 20 points\. Show Maren's line/ });
const marked = await mark
  .waitFor({ timeout: 8000 })
  .then(() => true)
  .catch(() => false);
if (marked) await mark.click();
const markLine = await page
  .locator('.tap .said')
  .first()
  .textContent()
  .catch(() => '');
if (process.env.SMOKE_SHOTS) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/practice-replay.png`, fullPage: true });
}
const practiceWidth = await page.evaluate(() => document.documentElement.scrollWidth);

// P4.S2: Practice wand offline. With no gyroscope, drag the motions: Orbit alone is read and
// graded, then Ignis (Rise) and Sphaera (Orbit) cast as one spell through the casting engine.
// Then the motion path: fake DeviceOrientation events swing an Orbit while Hold to swing is held.
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: /Training yard/ }).click();
await page.getByRole('tab', { name: 'Wand' }).click();
await page.getByRole('region', { name: 'Practice wand' }).waitFor({ timeout: 5000 });
await page.getByRole('button', { name: 'Drag instead' }).click();
async function dragMotion(points) {
  const padEl = page.getByRole('img', { name: 'Drag a motion here' });
  await padEl.scrollIntoViewIfNeeded();
  const box = await padEl.boundingBox();
  const pt = ([x, y]) => [
    box.x + box.width * (0.15 + (0.7 * x) / 100),
    box.y + box.height * (0.85 - (0.7 * y) / 100),
  ];
  await page.mouse.move(...pt(points[0]));
  await page.mouse.down();
  for (const p of points.slice(1)) {
    await page.mouse.move(...pt(p), { steps: 3 });
    await page.waitForTimeout(12);
  }
  await page.mouse.up();
}
const wandGestures = JSON.parse(readFileSync('src/data/wand.json', 'utf8')).gestures;
const motionOf = (w) => wandGestures.find((g) => g.word === w).points;
await dragMotion(motionOf('sphaera'));
const wandRead = await page
  .locator('.verdict .name')
  .textContent({ timeout: 5000 })
  .catch(() => '');
const wandLine = await page
  .locator('.verdict p.line')
  .textContent()
  .catch(() => '');
await page.getByRole('button', { name: 'Undo last' }).click();
await dragMotion([
  [50, 0],
  [50, 25],
  [50, 50],
  [50, 75],
  [50, 100],
]);
await dragMotion(motionOf('sphaera'));
await page.getByRole('button', { name: 'Cast spell' }).click();
const wandSpell = await page
  .locator('.verdict.spell .name')
  .textContent({ timeout: 5000 })
  .catch(() => '');
const wandWidth = await page.evaluate(() => document.documentElement.scrollWidth);
if (process.env.SMOKE_SHOTS) {
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/wand-spell.png`, fullPage: true });
}
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: /Training yard/ }).click();
await page.getByRole('tab', { name: 'Wand' }).click();
await page.getByRole('region', { name: 'Practice wand' }).waitFor({ timeout: 5000 });
// A phone held still as a wand's handle (screen up, top edge level, facing north-east): orientation
// arrives, so Ready wand finds it. Then an Orbit, clockwise from the top, its 30 cm wand's tip
// circling 6 cm in radius: each sample turns the phone by the smallest rotation that brings the
// tip to that point, and reports the Z-X'-Y' angles DeviceOrientationEvent would.
await page.evaluate(() => {
  const D = Math.PI / 180;
  const mul = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
  const rx = (d) => [
    [1, 0, 0],
    [0, Math.cos(d * D), -Math.sin(d * D)],
    [0, Math.sin(d * D), Math.cos(d * D)],
  ];
  const rz = (d) => [
    [Math.cos(d * D), -Math.sin(d * D), 0],
    [Math.sin(d * D), Math.cos(d * D), 0],
    [0, 0, 1],
  ];
  const base = rz(-45);
  const apply = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const ahead = apply(base, [0, 1, 0]);
  const right = [ahead[1], -ahead[0], 0].map((q) => q / Math.hypot(ahead[0], ahead[1]));
  const up = [0, 0, 1];
  const turnTo = (a, b) => {
    const n = Math.hypot(...b);
    const v = b.map((q) => q / n);
    const k = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
    const s = Math.hypot(...k);
    const c = a[0] * v[0] + a[1] * v[1] + a[2] * v[2];
    if (s < 1e-9) return rx(0);
    const [x, y, z] = k.map((q) => q / s);
    const t = 1 - c;
    return [
      [c + x * x * t, x * y * t - z * s, x * z * t + y * s],
      [y * x * t + z * s, c + y * y * t, y * z * t - x * s],
      [z * x * t - y * s, z * y * t + x * s, c + z * z * t],
    ];
  };
  const fire = (r) =>
    dispatchEvent(
      new DeviceOrientationEvent('deviceorientation', {
        alpha: Math.atan2(-r[0][1], r[1][1]) / D,
        beta: Math.asin(r[2][1]) / D,
        gamma: Math.atan2(-r[2][0], r[2][2]) / D,
      }),
    );
  window.__still = setInterval(() => fire(base), 16);
  window.__orbit = () =>
    new Promise((done) => {
      clearInterval(window.__still);
      const ms = 1500;
      const t0 = performance.now();
      const id = setInterval(() => {
        const u = Math.min(1, (performance.now() - t0) / ms);
        const tx = (6 * Math.sin(2 * Math.PI * u)) / 30;
        const ty = (6 * Math.cos(2 * Math.PI * u) - 6) / 30;
        const tz = Math.sqrt(1 - tx * tx - ty * ty);
        fire(
          mul(
            turnTo(
              ahead,
              [0, 1, 2].map((i) => tz * ahead[i] + tx * right[i] + ty * up[i]),
            ),
            base,
          ),
        );
        if (u >= 1) {
          clearInterval(id);
          done();
        }
      }, 16);
    });
});
// Chromium answers requestPermission from the site's sensor permissions, as an Android phone would.
await context.grantPermissions(['accelerometer', 'gyroscope']);
await page.getByRole('button', { name: 'Ready wand' }).click();
const hold = page.getByRole('button', { name: 'Hold to swing' });
const wandReady = await hold
  .waitFor({ timeout: 4000 })
  .then(() => true)
  .catch(() => false);
let gyroRead = '';
let aimShown = false;
if (wandReady) {
  // Between swings a dot shows where the phone aims, so a wrong mapping shows at once.
  aimShown = await page
    .locator('circle.aim')
    .waitFor({ timeout: 3000 })
    .then(() => true)
    .catch(() => false);
  await hold.scrollIntoViewIfNeeded();
  const hb = await hold.boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.evaluate(() => window.__orbit());
  await page.mouse.up();
  gyroRead = await page
    .locator('.verdict .name')
    .textContent({ timeout: 5000 })
    .catch(() => '');
  if (process.env.SMOKE_SHOTS) {
    await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/wand-gyro-orbit.png`, fullPage: true });
  }
}

// P1.S5: the Prologue offline. Light the hearth with Ignis Sphaera, take the non-magical way in
// scene 2, then hit the Ash Wraith with Aqua Sphaera. Runes are drawn from their templates.
// P3.S2 (D-020): the heart (the first rune) is traced small in the middle, the vessel full size
// around it.
async function traceRune(word, size = 1) {
  const padEl = page.getByRole('img', { name: 'Trace a rune here' });
  await padEl.scrollIntoViewIfNeeded(); // mouse coordinates are viewport coordinates
  const box = await padEl.boundingBox();
  const pt = ([x, y]) => [
    box.x + box.width * (0.5 + (0.7 * size * (x - 50)) / 100),
    box.y + box.height * (0.5 + (0.7 * size * (y - 50)) / 100),
  ];
  for (const stroke of templates.find((r) => r.word === word).strokes) {
    await page.mouse.move(...pt(stroke[0]));
    await page.mouse.down();
    for (const p of stroke.slice(1))
      await page.mouse.move(...pt(p), { steps: Math.max(2, Math.ceil(40 / stroke.length)) });
    await page.mouse.up();
    await page.waitForTimeout(120);
  }
}
async function castRunes(...words) {
  for (const [i, w] of words.entries()) {
    await traceRune(w, i === 0 ? 0.4 : 1);
    if (i < words.length - 1) await page.getByRole('button', { name: 'Next part' }).click({ timeout: 5000 });
  }
  await page.getByRole('button', { name: 'Cast', exact: true }).click();
}
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: /Begin the Prologue/ }).click();
// P5.S3b: Maren's three welcome cards come first on the first launch.
const welcomeShown = await page
  .getByRole('heading', { name: 'What casting is' })
  .waitFor({ timeout: 5000 })
  .then(() => true)
  .catch(() => false);
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(600);
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/welcome.png`, fullPage: true });
await page.getByRole('button', { name: 'Next' }).click();
await page.getByRole('button', { name: 'Next' }).click();
await page.getByRole('button', { name: 'Begin', exact: true }).click();
await page.getByRole('heading', { name: 'The Cold Hearth' }).waitFor({ timeout: 5000 });
// P2.S1: the Show rune toggle lays the chosen rune under the pad; tracing still works through it.
await page.getByRole('switch', { name: 'Show rune' }).check();
await page.getByRole('radio', { name: 'Ignis' }).click();
const guideShown = await page.getByRole('img', { name: 'Ignis to trace over' }).isVisible();
if (process.env.SMOKE_SHOTS) {
  await page.getByRole('img', { name: 'Trace a rune here' }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(2200); // let the strokes finish drawing
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/prologue-show-rune.png` });
}
await castRunes('ignis', 'sphaera');
const lit = await page.getByText('The hearth wakes').isVisible();
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('button', { name: 'Beat it out with your cloak' }).click();
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('heading', { name: 'Ash Wraith', exact: true }).waitFor({ timeout: 5000 });
await castRunes('aqua', 'sphaera');
const hit = await page.getByText(/Aqua Sphaera strikes the Wraith for \d+/).isVisible();
const fightLine = await page
  .locator('p.line')
  .textContent()
  .catch(() => '');
const prologueWidth = await page.evaluate(() => document.documentElement.scrollWidth);

// P4.S1: Practice voice opens offline, says the voice stays on the phone, lists every word to
// teach, and keeps Speak shut until an element and a form are taught. The microphone itself is
// tested with a fake device outside this smoke test (PR notes); here no mic is asked for.
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: /Training yard/ }).click();
await page.getByRole('tab', { name: 'Voice' }).click();
await page.getByRole('region', { name: 'Practice voice' }).waitFor({ timeout: 5000 });
const voicePrivacy = await page.getByText('Your voice stays on this phone').isVisible();
const voiceWords = await page.getByRole('button', { name: /^Teach / }).count();
const speakShut = await page.getByRole('button', { name: 'Speak' }).isDisabled();
const voiceWidth = await page.evaluate(() => document.documentElement.scrollWidth);

// P1.S6: the mage sheet offline. The practice rune and the four Prologue runes give a Precision;
// set dusk to the browser's own time, keep the ritual with Lux Sphaera, then reload and check the
// save kept it.
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: /Mage sheet/ }).click();
await page.getByRole('heading', { name: 'Mage sheet' }).waitFor({ timeout: 5000 });
const precisionShown = await page.locator('p.big').textContent();
const hhmm = await page.evaluate(() => new Date().toTimeString().slice(0, 5));
await page.getByLabel('Or my own dusk time').fill(hhmm);
await page.getByRole('button', { name: 'Set', exact: true }).click();
await page.getByRole('button', { name: 'Cast Lux' }).click();
await castRunes('lux', 'sphaera');
const duskKept = await page
  .getByText(/^Dusk kept/)
  .waitFor({ timeout: 5000 })
  .then(() => true)
  .catch(() => false);
// The dusk cast's runes count toward Precision too, so compare the save with the number after it.
const precisionBeforeReload = await page
  .locator('p.big')
  .textContent()
  .catch(() => '');
const sheetWidth = await page.evaluate(() => document.documentElement.scrollWidth);
if (process.env.SMOKE_SHOTS) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/mage-sheet.png`, fullPage: true });
}
await page.reload();
await page.getByRole('button', { name: /Mage sheet/ }).click();
const keptAfterReload = await page
  .getByText('Dusks kept: 1')
  .waitFor({ timeout: 5000 })
  .then(() => true)
  .catch(() => false);
const precisionAfterReload = await page.locator('p.big').textContent();
// P5.S2: back on the title, Continue opens the Prologue at its first unfinished scene (the two
// scenes passed above are saved), and a setting turned off in Settings stays off after a reload.
await page.getByRole('button', { name: /Back to the title/ }).click();
const continueAt = await page
  .getByRole('button', { name: /Continue the Prologue/ })
  .textContent({ timeout: 5000 })
  .catch(() => '');
await page.getByRole('button', { name: /Continue the Prologue/ }).click();
const resumedWraith = await page
  .getByRole('heading', { name: 'Ash Wraith', exact: true })
  .waitFor({ timeout: 5000 })
  .then(() => true)
  .catch(() => false);
await page.getByRole('button', { name: /Back to the title/ }).click();
// P6.S1: the tower shows the dust the two finished scenes paid, the Library rebuilt, and its spell
// book lists every word with its rune.
await page.getByRole('button', { name: /The tower/ }).click();
const towerDust = await page
  .locator('.where')
  .textContent({ timeout: 5000 })
  .catch(() => '');
const libraryBuilt = await page.locator('#room-library .chip').textContent();
const hearthHallShut = await page.getByRole('button', { name: /Rebuild for 30 ember dust/ }).isDisabled();
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(600); // let the screen fade in
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/tower.png`, fullPage: true });
const towerWidth = await page.evaluate(() => document.documentElement.scrollWidth);
await page.getByRole('button', { name: 'Open the spell book' }).click();
const bookWords = await page.locator('.words li').count();
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(600); // let the screen fade in
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/spell-book.png`, fullPage: true });
const bookWidth = await page.evaluate(() => document.documentElement.scrollWidth);
await page.getByRole('button', { name: 'Back to the tower' }).click();
// P6.S2: learn Ventus in the Library with three good traces; it then joins the spell book.
const lessonsOffered = (
  await page.getByRole('button', { name: /^Learn \w+ with Maren$/ }).allTextContents()
).map((t) => t.trim());
if (process.env.SMOKE_SHOTS) {
  // D-025: Terra and Umbra lessons, for their rune guides.
  for (const w of ['Terra', 'Umbra']) {
    await page.getByRole('button', { name: `Learn ${w} with Maren` }).click();
    await page.waitForTimeout(3500); // let the guide draw itself
    await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/${w.toLowerCase()}-lesson.png` });
    await page.getByRole('button', { name: 'Back to the tower' }).click();
  }
}
await page.getByRole('button', { name: 'Learn Ventus with Maren' }).click();
const lessonPad = page.getByRole('img', { name: 'Trace the rune here' });
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(600);
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/ventus-lesson.png`, fullPage: true });
for (let n = 0; n < 3; n++) {
  await lessonPad.scrollIntoViewIfNeeded();
  const lb = await lessonPad.boundingBox();
  const lat = (x, y) => [
    lb.x + lb.width * (0.15 + (0.7 * x) / 100),
    lb.y + lb.height * (0.15 + (0.7 * y) / 100),
  ];
  for (const stroke of templates.find((r) => r.word === 'ventus').strokes) {
    await page.mouse.move(...lat(...stroke[0]));
    await page.mouse.down();
    for (const [x, y] of stroke.slice(1))
      await page.mouse.move(...lat(x, y), { steps: Math.max(2, Math.ceil(40 / stroke.length)) });
    await page.mouse.up();
    await page.waitForTimeout(120);
  }
  await page.getByRole('button', { name: 'Cast' }).click();
  if (n < 2) await page.getByRole('button', { name: 'Trace again' }).click({ timeout: 5000 });
}
const ventusLearned = await page
  .getByText('Ventus is yours')
  .waitFor({ timeout: 5000 })
  .then(() => true)
  .catch(() => false);
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(600);
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/ventus-learned.png`, fullPage: true });
await page.getByRole('button', { name: 'Open the spell book' }).click();
const bookWordsAfter = await page.locator('.words li').count();
await page.getByRole('button', { name: 'Back to the tower' }).click();
// P6.S3: do the first of today's chores. Which chores come depends on the day, so read what it
// asks for and cast that (any heart is Ignis, any vessel is Sphaera).
const firstChore = page.locator('.chore').first();
const choreAsk = (await firstChore.locator('.ask').textContent()) ?? '';
const askMatch = choreAsk.match(/^(?:any heart|(\w+))(?: in (\w+)|, any vessel)$/);
const choreHeart = (askMatch?.[1] ?? 'Ignis').toLowerCase();
const choreVessel = (askMatch?.[2] ?? 'Sphaera').toLowerCase();
await firstChore.click();
await castRunes(choreHeart, choreVessel);
const choreLine = await page
  .locator('.line.result')
  .textContent({ timeout: 5000 })
  .catch(() => '');
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(1600);
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/chore-done.png`, fullPage: true });
await page.getByRole('button', { name: 'Back to the tower' }).first().click();
const choresDone = await page.locator('.chores .count').textContent();
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(600);
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/tower-chores.png`, fullPage: true });
// P6.S4: 2027-03-01 rolls an Ash mite as its last chore. Fix the clock on that day, reopen the
// tower and put the mite out with Aqua Sphaera, a turn at a time.
await page.clock.setFixedTime(new Date('2027-03-01T12:00:00'));
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: /The tower/ }).click();
const miteChore = page.locator('.chore').last();
const miteAsk = await miteChore.locator('.ask').textContent();
await miteChore.click();
let miteWon = false;
let miteTurns = 0;
for (; miteTurns < 6 && !miteWon; miteTurns++) {
  await castRunes('aqua', 'sphaera');
  miteWon = await page
    .getByText(/^Done\. \+\d+ ember dust\.$/)
    .waitFor({ timeout: 1500 })
    .then(() => true)
    .catch(() => false);
}
const miteLog = await page.locator('.log').textContent();
if (process.env.SMOKE_SHOTS) await page.waitForTimeout(1600);
if (process.env.SMOKE_SHOTS)
  await page.screenshot({ path: `${process.env.SMOKE_SHOTS}/mite-won.png`, fullPage: true });
await page.getByRole('button', { name: 'Back to the tower' }).first().click();
await page.getByRole('button', { name: /Back to the title/ }).click();
await page.getByRole('button', { name: 'Settings' }).click();
await page.getByRole('switch', { name: 'Sound' }).uncheck();
await page.reload();
await page.getByRole('button', { name: 'Settings' }).click();
const soundKeptOff = !(await page.getByRole('switch', { name: 'Sound' }).isChecked());
const settingsWidth = await page.evaluate(() => document.documentElement.scrollWidth);
await browser.close();
stop();
if (errors.length) fail(`page errors: ${errors.join('; ')}`);
if (!offlineOk) fail('title screen did not render offline');
if (!offlineLabel) fail('offline status not shown');
if (width > 390) fail(`horizontal scroll at 390 px (scrollWidth ${width})`);
if (!/out of turn/.test(line ?? '')) fail(`practice: expected a stroke-order line, got "${line}"`);
if (!replayShown) fail('practice: replay not shown');
if (stillGuides.length)
  fail(`practice: these rune guides did not draw themselves: ${stillGuides.join(', ')}`);
if (!idealDrawing) fail('practice: the replay ideal did not draw itself');
if (!marked) fail('practice: the out-of-turn stroke was not marked with its 20 points');
if (!/out of turn/.test(markLine ?? '')) fail(`practice: tapping the mark gave "${markLine}"`);
if (practiceWidth > 390) fail(`practice: horizontal scroll at 390 px (scrollWidth ${practiceWidth})`);
if (wandRead !== 'Orbit') fail(`wand: a dragged Orbit read as "${wandRead}" (Maren: "${wandLine}")`);
if (!/^Maren:/.test(wandLine?.trim() ?? '')) fail(`wand: no Maren line after a swing, got "${wandLine}"`);
if (wandSpell !== 'Ignis Sphaera') fail(`wand: Rise then Orbit cast "${wandSpell}", not Ignis Sphaera`);
if (wandWidth > 390) fail(`wand: horizontal scroll at 390 px (scrollWidth ${wandWidth})`);
if (!wandReady) fail('wand: Ready wand did not find the (faked) orientation sensor');
if (wandReady && !aimShown) fail('wand: no aim dot between swings');
if (gyroRead !== 'Orbit') fail(`wand: a motion-sensor Orbit read as "${gyroRead}"`);
if (!welcomeShown) fail("prologue: Maren's welcome did not come before the first scene");
if (!guideShown) fail('prologue: Show rune did not lay Ignis under the pad');
if (!lit) fail('prologue: Ignis Sphaera did not light the hearth');
if (!hit) fail(`prologue: Aqua Sphaera did not strike the Wraith (Maren: "${fightLine}")`);
if (prologueWidth > 390) fail(`prologue: horizontal scroll at 390 px (scrollWidth ${prologueWidth})`);
if (!voicePrivacy) fail('voice: the voice-stays-on-the-phone line is missing');
if (voiceWords !== 7) fail(`voice: expected 7 words to teach, found ${voiceWords}`);
if (!speakShut) fail('voice: Speak is open before any word is taught');
if (voiceWidth > 390) fail(`voice: horizontal scroll at 390 px (scrollWidth ${voiceWidth})`);
if (!/^\d+$/.test(precisionShown ?? '')) fail(`sheet: expected a Precision number, got "${precisionShown}"`);
if (!duskKept) fail('sheet: a Lux Sphaera cast at the set dusk time did not keep the ritual');
if (sheetWidth > 390) fail(`sheet: horizontal scroll at 390 px (scrollWidth ${sheetWidth})`);
if (!keptAfterReload) fail('sheet: the kept dusk was not saved across a reload');
if (precisionAfterReload !== precisionBeforeReload)
  fail(`sheet: Precision changed across a reload (${precisionBeforeReload} to ${precisionAfterReload})`);
if (!/Scene 3 of 3/.test(continueAt ?? ''))
  fail(`title: Continue should name scene 3 of 3, got "${continueAt}"`);
if (!resumedWraith) fail('title: Continue did not open the Prologue at the Ash Wraith');
if (towerDust !== 'Ember dust: 10') fail(`tower: two finished scenes should pay 10 dust, got "${towerDust}"`);
if (libraryBuilt !== 'Rebuilt') fail(`tower: the Library should start rebuilt, got "${libraryBuilt}"`);
if (!hearthHallShut) fail('tower: Rebuild the Hearth hall is open with 10 of 30 dust');
if (lessonsOffered.join(', ') !== 'Learn Ventus with Maren, Learn Terra with Maren, Learn Umbra with Maren')
  fail(`tower: the Library should offer Ventus, Terra and Umbra lessons, got "${lessonsOffered.join(', ')}"`);
if (!ventusHidden) fail('training yard: Ventus is offered before its lesson');
if (!ventusLearned) fail('tower: three traced Ventus runes did not finish the lesson');
if (bookWordsAfter !== 8)
  fail(`tower: after the lesson the spell book should list 8 words, found ${bookWordsAfter}`);
if (!askMatch) fail(`tower: could not read the chore's ask "${choreAsk}"`);
if (!/^Done\. \+\d+ ember dust\.$/.test(choreLine ?? ''))
  fail(`tower: casting ${choreHeart} in ${choreVessel} for "${choreAsk}" gave "${choreLine}"`);
if (choresDone !== '1 of 3 done') fail(`tower: after one chore the count reads "${choresDone}"`);
if (miteAsk !== 'a fight: Ash mite') fail(`creature: the last chore on 2027-03-01 reads "${miteAsk}"`);
if (!miteWon) fail(`creature: the Ash mite was not put out in ${miteTurns} Aqua casts; log "${miteLog}"`);
if (miteTurns < 2 || !/strikes the mite/.test(miteLog ?? ''))
  fail(`creature: the mite fell in ${miteTurns} turns; log "${miteLog}"`);
if (bookWords !== 7) fail(`tower: the spell book should list 7 words, found ${bookWords}`);
if (towerWidth > 390 || bookWidth > 390)
  fail(`tower: horizontal scroll at 390 px (tower ${towerWidth}, spell book ${bookWidth})`);
if (!soundKeptOff) fail('settings: Sound turned off did not stay off after a reload');
if (settingsWidth > 390) fail(`settings: horizontal scroll at 390 px (scrollWidth ${settingsWidth})`);
console.log(
  'smoke ok: renders, service worker ready, works offline, every rune guide draws itself, practice names a fault with replay and marks its points on the ink, practice wand reads dragged and motion-sensor swings and shows its aim dot and casts Ignis Sphaera, prologue shows a rune guide and lights the hearth and hits the Wraith, practice voice opens with Speak shut, mage sheet keeps dusk and survives a reload, the welcome comes first, Continue resumes the Prologue, the tower pays quest dust and opens the spell book, Ventus is learned in three traces, a daily chore pays dust, an Ash mite falls to Aqua in a few turns, settings are kept, no sideways scroll at 390 px',
);
process.exit(0);
