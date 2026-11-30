// Screenshots of the line countdown in the current game: plays a weak bot until a lantern hangs below the line,
// then captures a few frames while the countdown runs. usage: node snap-line-timer.js <out-dir>
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'snap-'));
  const browser = await R.chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: R.VW, height: R.VH }, deviceScaleFactor: 2, isMobile: false });
  await ctx.addInitScript(R.init, +(process.argv[3] || 59));
  const page = await ctx.newPage();
  await page.goto('file:///' + R.gameHtml(tmp).replace(/\\/g, '/'));
  await page.waitForFunction(() => window.__T && document.fonts.status === 'loaded');
  await page.evaluate(R.installBot, { skill: .5, wait: 10 });
  await page.evaluate(() => { window.__T.startRun('free'); window.__ov = []; });
  let shots = 0;
  for (let f = 0; f < 9000 && shots < 6; f++) {
    await page.evaluate(() => window.__tick(1));
    const ov = await page.evaluate(() => Math.max(0, ...window.__T.bodies.map(b => b.over || 0)));
    if (ov > .2 && f % 8 === 0) { await page.screenshot({ path: path.join(out, `timer-${shots++}.png`) }); }
    if (await page.evaluate(() => window.__T.state !== 'play')) break;
  }
  console.log('shots', shots);
  await browser.close(); fs.rmSync(tmp, { recursive: true, force: true });
})();
