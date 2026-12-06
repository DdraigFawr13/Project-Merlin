// WEB-06 first-load budget: gzipped JS and CSS that dist/index.html loads up front.
// Raise BUDGET_KB only on purpose, with the reason in the commit message.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 25; // first build measured 17.3 KB (2026-12-06)
const html = readFileSync('dist/index.html', 'utf8');
const refs = [...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
if (refs.length === 0) {
  console.error('FAIL bundle-budget: no assets found in dist/index.html');
  process.exit(1);
}
let total = 0;
for (const ref of refs) {
  const kb = gzipSync(readFileSync(`dist/${ref}`)).length / 1024;
  total += kb;
  console.log(`${ref} ${kb.toFixed(1)} KB gzip`);
}
console.log(`first load ${total.toFixed(1)} KB gzip (budget ${BUDGET_KB} KB)`);
if (total > BUDGET_KB) {
  console.error(`FAIL bundle-budget: ${total.toFixed(1)} KB > ${BUDGET_KB} KB`);
  process.exit(1);
}
