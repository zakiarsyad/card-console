import { chromium } from 'playwright';
const sizes = [
  { w: 1920, h: 1080, name: '1920' },
  { w: 1440, h: 900,  name: '1440' },
  { w: 1280, h: 800,  name: '1280' },
  { w: 1024, h: 768,  name: '1024' },
  { w: 900,  h: 700,  name: '0900-min' },
];
const browser = await chromium.launch();
const errors = [];
for (const s of sizes) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${s.name}] ${m.text()}`); });
  page.on('pageerror', e => errors.push(`[${s.name}] ${e.message}`));
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `./.shots/${s.name}.png` });
  await ctx.close();
}
await browser.close();
console.log('shots done');
if (errors.length) { console.log('CONSOLE ERRORS:'); errors.forEach(e=>console.log('  '+e)); }
else console.log('no console/page errors');
