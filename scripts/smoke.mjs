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
await browser.close();
stop();
if (errors.length) fail(`page errors: ${errors.join('; ')}`);
if (!offlineOk) fail('title screen did not render offline');
if (!offlineLabel) fail('offline status not shown');
if (width > 390) fail(`horizontal scroll at 390 px (scrollWidth ${width})`);
console.log('smoke ok: renders, service worker ready, works offline, no sideways scroll at 390 px');
process.exit(0);
