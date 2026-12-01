// Plays free-play runs fast with the recorder's bot and reports how big each run's biggest lantern got,
// to find a seed that reaches the Moon (the last size) for post 06.  usage: node find-moon.js [seeds...]
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { VW, VH, DSF, chromium } = R;

(async () => {
  const seeds = process.argv.slice(2).map(Number).filter(Boolean);
  const list = seeds.length ? seeds : Array.from({ length: 24 }, (_, i) => 1000 + i * 37);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'moon-'));
  const file = R.gameHtml(tmp);
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const LAST = 9, out = [];
  await Promise.all([0, 1, 2, 3].map(async lane => {
    for (let k = lane; k < list.length; k += 4) {
      const seed = list[k];
      const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, isMobile: false });
      await ctx.addInitScript(R.init, seed);
      const page = await ctx.newPage();
      await page.goto('file:///' + file.replace(/\\/g, '/'));
      await page.waitForFunction(() => window.__T, null, { timeout: 20000 });
      await page.evaluate(R.installBot, { skill: .97, wait: 13, aim: 10 });
      await page.evaluate(() => { window.__T.startRun('free'); window.__sfx = []; window.__tops = []; });
      let f = 0, top = 0, at = null;
      while (f < 30 * 60 * 25) {           // up to 25 minutes of game time
        await page.evaluate(() => window.__tick(600)); f += 600;
        const s = await page.evaluate(() => ({ top: window.__T.topTier, state: window.__T.state }));
        if (s.top > top) { top = s.top; at = f / 30; }
        if (s.state !== 'play' || top >= LAST) break;
      }
      out.push({ seed, top, at: Math.round(at) });
      console.log(`seed ${seed}: biggest size ${top + 1} of 10${top >= LAST ? ' (MOON)' : ''} at ${Math.round(at)} s`);
      await ctx.close();
    }
  }));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  const best = out.sort((a, b) => b.top - a.top || a.at - b.at)[0];
  console.log('best:', JSON.stringify(best));
})();
