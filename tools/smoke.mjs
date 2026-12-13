// Smoke test: play the real game in headless Chromium — click start, move
// the active unit, end the turn, let an enemy act — and fail on any page
// error. Run: node tools/smoke.mjs  (from the repository root)
import { chromium } from '/home/hatch/.npm/_npx/705bc6b22212b352/node_modules/playwright-core/index.mjs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('..', import.meta.url));
const errors = [];

const browser = await chromium.launch({
  executablePath: '/opt/hatch/bin/hatch-chromium-sandbox',
  args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (err) => errors.push(`pageerror: ${String(err)}`));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });

await page.goto(`file://${join(here, 'game')}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(500);

const state = (expr) => page.evaluate(expr);

// Title screen is showing.
console.log('title phase:', await state(`window.__lanternGame.phase`));
// Click MULAI PETUALANGAN (button rect 440,560,400,56).
await page.mouse.click(640, 588);
await page.waitForTimeout(300);
console.log('after start:', await state(`window.__lanternGame.phase`), 'active:', await state(`window.__lanternGame.activeUnit().name`));
// Move Kirana (at 4,7) two tiles up to (4,5).
await page.mouse.click(339, 469);
await page.waitForTimeout(200);
console.log('kirana at:', await state(`(() => { const u = window.__lanternGame.units.find(u => u.name === 'Kirana'); return u.x + ',' + u.y + ' moved=' + u.moved; })()`));
// End the turn, let enemies act.
await page.mouse.click(1133, 748);
await page.waitForTimeout(1500);
console.log('after end turn: round', await state(`window.__lanternGame.round`), 'phase', await state(`window.__lanternGame.phase`), 'log lines', await state(`window.__lanternGame.logLines.length`));
// Press 1 (ability) on the next player turn if one is active.
await page.keyboard.press('1');
await page.waitForTimeout(200);
console.log('targeting after key 1:', await state(`window.__lanternGame.targeting`));
await browser.close();

if (errors.length > 0) {
  console.log('ERRORS:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('smoke: no page errors');
}
