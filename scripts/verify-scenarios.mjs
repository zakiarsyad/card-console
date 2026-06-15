import { chromium } from 'playwright';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const allErrors = [];
page.on('console', m => { if (m.type() === 'error') allErrors.push(m.text()); });
page.on('pageerror', e => allErrors.push(e.message));

await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: 'instant' }).click();

const names = await page.locator('.scenario-item').allInnerTexts();
const runEnabled = () => page.waitForFunction(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Run');
  return b && !b.disabled;
}, { timeout: 8000 });

const rows = [];
for (const name of names) {
  const before = allErrors.length;
  await page.locator('.scenario-item', { hasText: name }).first().click();
  // verify reset cleared the log before running
  const logsBefore = await page.locator('.log-row').count();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  let ok = true;
  try { await runEnabled(); } catch { ok = false; }
  const dlq = (await page.locator('.status-group', { hasText: 'DLQ' }).locator('.status-metric').textContent())?.trim();
  const cb = (await page.locator('.cb-pill').textContent())?.trim();
  const queue = (await page.locator('.status-group', { hasText: 'queue depth' }).locator('.status-metric').textContent())?.trim();
  const logs = await page.locator('.log-row').count();
  rows.push({ name: name.replace(/\n/g,' '), done: ok, resetOK: logsBefore === 0, dlq, cb, queue, logs, errs: allErrors.length - before });
}

await browser.close();
const pad = (s, n) => String(s).padEnd(n);
console.log(pad('scenario',34), pad('done',5), pad('reset',6), pad('dlq',4), pad('cb',10), pad('q',3), pad('logs',5), 'errs');
for (const r of rows) console.log(pad(r.name,34), pad(r.done?'ok':'FAIL',5), pad(r.resetOK?'ok':'BAD',6), pad(r.dlq,4), pad(r.cb,10), pad(r.queue,3), pad(r.logs,5), r.errs);
const fails = rows.filter(r => !r.done || r.errs > 0 || !r.resetOK);
console.log('\n' + (fails.length ? `FAILURES: ${fails.length}` : `ALL ${rows.length} PASSED`), '| total console errors:', allErrors.length);
