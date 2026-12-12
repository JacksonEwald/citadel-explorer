// Smoke test in headless Chromium. Usage:
//   PLAYWRIGHT=/path/to/node_modules/playwright node tests/smoke.mjs http://127.0.0.1:8490/ [shots-dir]
// The site itself has no dependencies; I borrow playwright from another project for this test.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');

const URL = process.argv[2] || 'http://127.0.0.1:8490/';
const SHOTS = process.argv[3];
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); };

const browser = await chromium.launch();
for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport: vp });
  const errors = [];
  const requests = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(URL);
  await page.waitForSelector('.tiles');
  ok(await page.isVisible('text=This is an interactive simulation of Citadel'), `${label}: disclaimer visible`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-1-command-centre.png`, fullPage: true });

  // Architecture: click a node, apply a lens.
  await page.click('.tabs a[data-tab=architecture]');
  await page.click('.node[aria-label="Warden"]');
  ok((await page.textContent('.detail h2')) === 'Warden', `${label}: clicking Warden opens its detail`);
  await page.click('.lens:has-text("Protect")');
  ok((await page.locator('.node.lit').count()) === 3, `${label}: Protect lens lights 3 components`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-2-architecture.png`, fullPage: true });

  // Terminal: every documented command answers without "command not found".
  await page.click('.tabs a[data-tab=terminal]');
  const cmds = ['help', 'status', 'system info', 'network status', 'security audit', 'storage report', 'service list', 'watchtower status', 'coalmine status', 'logs', 'events 5', 'alerts', 'miners', 'inspect broker', 'lens execute', 'scenario list', 'decisions D-005', 'whoami', 'history'];
  for (const c of cmds) {
    await page.fill('#term-input', c);
    await page.press('#term-input', 'Enter');
  }
  const termText = await page.textContent('#term');
  ok(!termText.includes('command not found'), `${label}: all ${cmds.length} commands recognised`);
  await page.fill('#term-input', 'rm -rf /');
  await page.press('#term-input', 'Enter');
  ok((await page.textContent('#term')).includes('Nothing to delete'), `${label}: rm is refused politely`);
  await page.fill('#term-input', 'frobnicate');
  await page.press('#term-input', 'Enter');
  ok((await page.textContent('#term')).includes('command not found: frobnicate'), `${label}: unknown command gets an error`);
  await page.fill('#term-input', 'serv');
  await page.press('#term-input', 'Tab');
  ok((await page.inputValue('#term-input')).startsWith('service list'), `${label}: tab completes`);
  await page.fill('#term-input', '');
  await page.press('#term-input', 'ArrowUp');
  ok((await page.inputValue('#term-input')) === 'frobnicate', `${label}: arrow-up recalls history`);
  await page.fill('#term-input', 'scenario run suspicious');
  await page.press('#term-input', 'Enter');
  ok((await page.textContent('#overall')) === 'Alert', `${label}: suspicious scenario raises the overall state to Alert`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-3-terminal.png` });
  await page.fill('#term-input', 'clear');
  await page.press('#term-input', 'Enter');
  ok((await page.locator('#term .tl').count()) <= 1, `${label}: clear empties the terminal`);

  // Scenarios: step through recovery in the UI.
  await page.click('.tabs a[data-tab=scenarios]');
  await page.click('.scard:has-text("System recovery")');
  for (let i = 0; i < 5; i++) await page.click('#v-scenarios .actions .btn:not(.ghost)');
  ok((await page.locator('.narr-i').count()) === 5, `${label}: recovery shows 5 phases`);
  ok((await page.textContent('#overall')) === 'Nominal', `${label}: recovery returns the overall state to Nominal`);
  for (const s of ['Service failure', 'Network anomaly', 'Security audit']) {
    await page.click(`.scard:has-text("${s}")`);
    await page.click('#v-scenarios .actions .btn.ghost:has-text("Run to the end")');
    ok((await page.locator('.narr-i').count()) === 5, `${label}: ${s} runs all 5 phases`);
  }
  ok((await page.locator('table.audit tbody tr').count()) === 13, `${label}: audit report has 13 checks`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-4-scenarios.png`, fullPage: true });

  // Activity log and reset.
  await page.click('.tabs a[data-tab=activity]');
  const rows = await page.locator('table.act tbody tr').count();
  ok(rows > 20, `${label}: activity log recorded ${rows} entries`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-5-activity.png`, fullPage: true });
  await page.click('#reset');
  ok((await page.locator('table.act tbody tr').count()) === 1, `${label}: reset leaves only the reset entry`);
  ok((await page.textContent('#clock')) === '14:12:02', `${label}: reset restores the sim clock`);

  await page.click('.tabs a[data-tab=about]');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-6-about.png`, fullPage: true });

  // Town view: the real town interface on simulated data.
  await page.click('#town-btn');
  await page.waitForSelector('#town .bld');
  ok((await page.locator('#town .bld').count()) === 12, `${label}: town draws 12 buildings`);
  await page.waitForTimeout(400);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-7-town.png` });
  ok(await page.evaluate(() => document.fonts.check('16px "Holtwood One SC"')), `${label}: town sign font loaded`);
  await page.click('#town .back-btn');
  ok(await page.isHidden('#town'), `${label}: back button closes the town`);
  await page.click('.tabs a[data-tab=terminal]');
  await page.fill('#term-input', 'scenario run suspicious');
  await page.press('#term-input', 'Enter');
  await page.click('#town-btn');
  ok((await page.textContent('#town .bld[data-id=sheriff] .flag')) === 'ALERT', `${label}: sheriff shows ALERT after the scenario`);
  ok((await page.textContent('#town .bld[data-id=jail] .flag')) === 'LOCKED UP', `${label}: jail shows LOCKED UP`);
  await page.click('#town .bld[data-id=jail]', { force: true });
  await page.waitForTimeout(800);
  ok((await page.textContent('#town .ledger h2')) === 'JAIL', `${label}: clicking the jail opens its ledger`);
  ok((await page.textContent('#town .ledger')).includes('miner-07'), `${label}: jail ledger lists miner-07`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${label}-8-town-jail.png` });
  await page.click('#town .lg-nav button:last-child');
  ok((await page.textContent('#town .ledger h2')) !== 'JAIL', `${label}: walk the street to the next building`);
  await page.click('#town .back-btn');
  await page.click('#reset');
  await page.goto(URL + '#town');
  await page.waitForSelector('#town .bld');
  ok(await page.isVisible('#town'), `${label}: #town link opens the town`);
  ok(!(await page.locator('#town .flag:visible').count()), `${label}: fresh town has no flags`);
  await page.click('#town .back-btn');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(overflow <= 0, `${label}: no horizontal page scroll (${overflow}px)`);
  const foreign = requests.filter((u) => !u.startsWith(new globalThis.URL(URL).origin) && !u.startsWith('data:'));
  ok(foreign.length === 0, `${label}: no outside network requests (${foreign.join(', ') || 'none'})`);
  ok(errors.length === 0, `${label}: no page errors ${errors.join(' | ')}`);
  await page.close();
}
await browser.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
process.exit(fails.length ? 1 : 0);
