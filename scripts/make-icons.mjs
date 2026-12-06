// Renders public/icons/icon.svg to the PNG sizes the manifest and iOS need.
// Run by hand after changing the SVG: node scripts/make-icons.mjs (uses the container's Playwright).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

// Playwright is preinstalled globally in cloud containers (WEB-05), not a project dependency.
const globalRoot = execSync('npm root -g').toString().trim();
const { chromium } = createRequire(`${globalRoot}/`)('playwright');

const svg = readFileSync('public/icons/icon.svg', 'utf8');
const jobs = [
  ['icon-192.png', 192, 0],
  ['icon-512.png', 512, 0],
  ['apple-touch-icon.png', 180, 0],
  ['icon-maskable-512.png', 512, 0.1], // 10% safe padding each side for maskable crops
];
const browser = await chromium.launch();
for (const [name, size, pad] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const inset = Math.round(size * pad);
  await page.setContent(
    `<body style="margin:0;background:#121a30"><div style="padding:${inset}px">${svg.replace('<svg ', `<svg width="${size - 2 * inset}" height="${size - 2 * inset}" `)}</div></body>`,
  );
  await page.screenshot({ path: `public/icons/${name}`, clip: { x: 0, y: 0, width: size, height: size } });
  await page.close();
}
await browser.close();
