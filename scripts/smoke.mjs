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
await page.getByRole('button', { name: /Practice runes/ }).click();
const pad = page.getByRole('img', { name: 'Trace the rune here' });
await pad.waitFor({ timeout: 5000 });
// P2.S5: every rune's guide draws itself when picked, not only the first one shown. Finish the
// drawing on screen, pick the next rune and expect its first stroke to be drawing again.
const templates = JSON.parse(readFileSync('src/data/runes.json', 'utf8')).runes;
const stillGuides = [];
for (const r of [...templates.slice(1), templates[0]]) {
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
await page.getByRole('button', { name: /Practice voice/ }).click();
await page.getByRole('heading', { name: 'Practice voice' }).waitFor({ timeout: 5000 });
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
console.log(
  'smoke ok: renders, service worker ready, works offline, every rune guide draws itself, practice names a fault with replay and marks its points on the ink, prologue shows a rune guide and lights the hearth and hits the Wraith, practice voice opens with Speak shut, mage sheet keeps dusk and survives a reload, no sideways scroll at 390 px',
);
process.exit(0);
