// Browser smoke test (P1.S1): build, serve, load at phone width, wait for the service worker,
// go offline and reload. Passes only if the title screen still renders offline.
// Uses the container's Chromium (WEB-05). Run: npm run build && npm run test:browser
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';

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
await page.goto(`http://localhost:${port}/`);
await page.getByRole('heading', { name: 'Ember Archive' }).waitFor({ timeout: 5000 });
const swReady = await Promise.race([
  page.evaluate(() => navigator.serviceWorker.ready.then(() => true)),
  new Promise((r) => setTimeout(() => r(false), 10000)),
]);
if (!swReady) fail('service worker not ready within 10 s');
await page.reload(); // let the active service worker control the page
await context.setOffline(true);
await page.reload();
const offlineOk = await page.getByRole('heading', { name: 'Ember Archive' }).isVisible();
const offlineLabel = await page.getByText('Offline ·').isVisible();
const width = await page.evaluate(() => document.documentElement.scrollWidth);

// P1.S4: practice screen offline. Trace Ignis with its strokes swapped, cast, and expect Maren's
// line and the replay. Mouse drags fire the same pointer events as a finger.
await page.getByRole('button', { name: /Practice runes/ }).click();
const pad = page.getByRole('img', { name: 'Trace the rune here' });
await pad.waitFor({ timeout: 5000 });
const b = await pad.boundingBox();
const at = (x, y) => [b.x + (b.width * x) / 100, b.y + (b.height * y) / 100];
for (const stroke of [
  [
    [50, 15],
    [85, 85],
  ],
  [
    [50, 15],
    [15, 85],
    [85, 85],
  ],
]) {
  await page.mouse.move(...at(...stroke[0]));
  await page.mouse.down();
  for (const [x, y] of stroke.slice(1)) await page.mouse.move(...at(x, y), { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(150);
}
await page.getByRole('button', { name: 'Cast', exact: true }).click();
const line = await page
  .locator('p.line')
  .textContent({ timeout: 5000 })
  .catch(() => '');
const replayShown = await page.getByRole('img', { name: 'Your trace over the ideal rune' }).isVisible();
const practiceWidth = await page.evaluate(() => document.documentElement.scrollWidth);
await browser.close();
stop();
if (errors.length) fail(`page errors: ${errors.join('; ')}`);
if (!offlineOk) fail('title screen did not render offline');
if (!offlineLabel) fail('offline status not shown');
if (width > 390) fail(`horizontal scroll at 390 px (scrollWidth ${width})`);
if (!/out of turn/.test(line ?? '')) fail(`practice: expected a stroke-order line, got "${line}"`);
if (!replayShown) fail('practice: replay not shown');
if (practiceWidth > 390) fail(`practice: horizontal scroll at 390 px (scrollWidth ${practiceWidth})`);
console.log(
  'smoke ok: renders, service worker ready, works offline, practice names a fault with replay, no sideways scroll at 390 px',
);
process.exit(0);
