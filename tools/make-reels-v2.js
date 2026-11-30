// Second round of Lofty Lanterns Reels, built around tension rather than calm play:
//   close  - the pile hangs over the red danger line, then a merge saves it
//   which  - "where would you drop it?" freeze frame with three numbered spots, ends abruptly
//            (also writes which-answer: the same moment, the right spot lit, then the drop and what follows)
//   lost   - the last seconds of a run, ending on the game-over screen
// usage: node make-reels-v2.js close|which|lost
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { FPS, VW, VH, DSF, OUT, ICON, ffmpeg, chromium } = R;

const CAM = { base: 1.06, focusY: .38, kick: .05, maxKick: .16 };
const MIX = { music: .5, sfx: .95 };

async function openGame(browser, file, seed, bot) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, hasTouch: true, isMobile: false });
  await ctx.addInitScript(R.init, seed);
  const page = await ctx.newPage();
  await page.goto('file:///' + file.replace(/\\/g, '/'));
  await page.waitForFunction(() => window.__T && document.fonts && document.fonts.status === 'loaded', null, { timeout: 20000 });
  await page.evaluate(R.installBot, bot);
  await page.evaluate(R.installCam, CAM);
  await page.evaluate(() => { window.__T.startRun('free'); window.__sfx = []; window.__ov = []; window.__aims = []; window.__overAt = null; });
  return { ctx, page };
}

async function playOut(page, frames) {
  for (let f = 0; f < frames; f += 150) {
    await page.evaluate(() => window.__tick(150));
    if (await page.evaluate(() => window.__overAt != null)) break;
  }
  return page.evaluate(() => ({ sfx: window.__sfx, ov: window.__ov, aims: window.__aims, overAt: window.__overAt, score: window.__T.score }));
}

// danger episodes: stretches of frames with a lantern over the line
function episodes(ov) {
  const out = []; let cur = null;
  for (const [t, v] of ov) {
    if (cur && t - cur.end < .05) { cur.end = t; cur.peak = Math.max(cur.peak, v); }
    else { cur = { start: t, end: t, peak: v }; out.push(cur); }
  }
  return out;
}

// a recorder that keeps clip time and game time apart, so freeze frames shift the sound correctly
class Clip {
  constructor(page, dir) { this.page = page; this.dir = dir; this.idx = 0; this.t = 0; this.events = []; fs.mkdirSync(dir, { recursive: true }); this.shown = null; }
  async overlay(html) { if (html !== this.shown) { await this.page.evaluate(R.setOverlay, html); this.shown = html; } }
  async shot() { const p = path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg'); await this.page.screenshot({ path: p, type: 'jpeg', quality: 92 }); return p; }
  async play(seconds, captionAt = () => '') {
    await this.page.evaluate(() => { window.__sfx = []; window.__seg0 = window.__vt; });
    const t0 = this.t;
    for (let i = 0; i < Math.round(seconds * FPS); i++) {
      await this.overlay(captionAt(this.t));
      await this.shot(); await this.page.evaluate(() => window.__tick(1)); this.t += 1 / FPS;
    }
    const ev = await this.page.evaluate(() => window.__sfx.map(e => [e[0] - window.__seg0, e[1], e[2]]));
    for (const e of ev) this.events.push([t0 + e[0], e[1], e[2]]);
  }
  async freeze(seconds) {
    const p = await this.shot(); this.t += 1 / FPS;
    for (let i = 1; i < Math.round(seconds * FPS); i++) { fs.copyFileSync(p, path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg')); this.t += 1 / FPS; }
  }
  async card(seconds, line1, line2) {
    await this.page.evaluate(() => { const s = document.getElementById('reelSpots'); if (s) s.innerHTML = ''; });
    const iconUri = 'data:image/png;base64,' + fs.readFileSync(ICON).toString('base64');
    await this.overlay(R.endCard(iconUri, line1, line2)); await this.page.waitForTimeout(250);
    await this.freeze(seconds);
  }
  encode(name, gameEnd, extra = []) {
    const seconds = this.idx / FPS, events = this.events.concat(extra);
    const wav = path.join(this.dir, 'audio.wav');
    fs.writeFileSync(wav, R.renderAudio(events, seconds, gameEnd, MIX));
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, name + '.sound.json'), JSON.stringify({ seconds, gameEnd, events, mix: MIX }));
    const mp4 = path.join(OUT, name + '.mp4');
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(this.dir, '%05d.jpg'), '-i', wav,
      '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', mp4]);
    console.log('wrote', mp4, seconds.toFixed(1) + 's');
  }
}

async function skipTo(page, seconds) {
  for (let left = Math.round(seconds * FPS); left > 0; left -= 300) await page.evaluate(n => window.__tick(n), Math.min(300, left));
}

const SEEDS = [11, 23, 37, 41, 59, 71, 83, 97, 101, 113, 127, 139, 151, 163, 179, 191, 211, 223];

async function close(browser, file, tmp) {
  const bot = { skill: .85, wait: 13 };
  let best = null;
  for (const seed of SEEDS) {
    const { ctx, page } = await openGame(browser, file, seed, bot);
    const r = await playOut(page, 4500); await ctx.close();
    const merges = r.sfx.filter(e => e[1] === 'merge');
    for (const ep of episodes(r.ov)) {
      if (ep.peak < .5 || ep.start < 4) continue;
      if (r.overAt != null && r.overAt < ep.end + 2.5) continue;
      const chain = Math.max(0, ...merges.filter(m => m[0] > ep.end - 1 && m[0] < ep.end + .4).map(m => m[2][1]));
      const s = ep.peak * 10 + chain * 2;
      if (!best || s > best.s) best = { seed, ep, chain, s };
    }
    console.log(`seed ${seed}: best near-miss so far`, best && { peak: +best.ep.peak.toFixed(2), chain: best.chain });
  }
  const { ep } = best, start = ep.start - 2.2, len = Math.min(10, ep.end + 1.6 - start);
  const warnAt = ep.start - start, savedAt = ep.end - start;
  const { ctx, page } = await openGame(browser, file, best.seed, bot);
  await skipTo(page, start);
  const clip = new Clip(page, path.join(tmp, 'close'));
  await clip.play(len, t => t < savedAt ? R.caption(t < warnAt ? 'watch the dashed line' : 'one more and it’s over…', 50, 24) : t < savedAt + 1.2 ? R.caption('phew', 50, 26) : '');
  await clip.card(1.2, 'Free on iPhone', '');
  await ctx.close();
  clip.encode('close', len, [[len + .1, 'win', []]]);
}

async function which(browser, file, tmp) {
  const bot = { skill: .97, wait: 13 };
  let best = null;
  for (const seed of SEEDS.slice(0, 12)) {
    const { ctx, page } = await openGame(browser, file, seed, bot);
    const r = await playOut(page, 3000); await ctx.close();
    let chain0 = 0;
    for (const [t, , [, c]] of r.sfx.filter(e => e[1] === 'merge')) {
      if (c === 1) chain0 = t;
      const aim = r.aims.filter(a => a[0] < chain0 - .2).pop();
      if (!aim || aim[0] < 4) continue;
      if (!best || c > best.c) best = { seed, c, aim };
    }
    console.log(`seed ${seed}: best chain so far x${best && best.c}`);
  }
  const [ta, to] = best.aim;
  // two other plausible spots, well apart from the right one and from each other
  const xs = [to];
  while (xs.length < 3) { const x = 30 + Math.random() * 300; if (xs.every(o => Math.abs(o - x) > 60)) xs.push(x); }
  xs.sort((a, b) => a - b);
  const spots = xs.map((x, i) => [i + 1, x]), right = xs.indexOf(to) + 1;
  console.log('spots', spots.map(s => s[1] | 0), 'answer', right, 'chain', best.c);

  const { ctx, page } = await openGame(browser, file, best.seed, bot);
  const lead = 2.5;
  await skipTo(page, ta - lead - 1 / FPS);
  const q = new Clip(page, path.join(tmp, 'which'));
  await q.play(lead, () => '');
  await page.evaluate(R.showSpots, { spots, highlight: null });
  await q.overlay(R.caption('where would you drop it?', 34, 26));
  await q.freeze(4);
  q.encode('which', q.t);   // ends on the question: no end card

  const a = new Clip(page, path.join(tmp, 'which-answer'));
  await page.evaluate(R.showSpots, { spots, highlight: right });
  await a.overlay(R.caption(`it was ${right}`, 34, 26));
  await a.freeze(1.3);
  await page.evaluate(() => { document.getElementById('reelSpots').innerHTML = ''; });
  await a.play(4.5, () => '');
  await a.card(1.2, 'Free on iPhone', '');
  await ctx.close();
  a.encode('which-answer', a.t - 1.2, [[a.t - 1.1, 'win', []]]);
}

async function lost(browser, file, tmp) {
  const bot = { skill: .8, wait: 12 };
  let best = null;
  for (const seed of SEEDS) {
    const { ctx, page } = await openGame(browser, file, seed, bot);
    const r = await playOut(page, 5400); await ctx.close();
    if (r.overAt == null || r.overAt < 12) { console.log(`seed ${seed}: no loss`); continue; }
    console.log(`seed ${seed}: lost at ${r.overAt.toFixed(1)}s with ${r.score}`);
    if (!best || r.score > best.score) best = { seed, overAt: r.overAt, score: r.score };
  }
  const start = best.overAt - 6.5, over = 6.5;
  const { ctx, page } = await openGame(browser, file, best.seed, { skill: .8, wait: 12 });
  await skipTo(page, start);
  const clip = new Clip(page, path.join(tmp, 'lost'));
  await clip.play(over + 2.4, t => t < 3 ? R.caption('watch the dashed line', 50, 24) : t > over - 1.9 && t < over ? R.caption('one lantern too many', 50, 24) : '');
  await clip.card(1.2, 'Free on iPhone', '');
  await ctx.close();
  clip.encode('lost', over);
}

(async () => {
  const which_ = process.argv[2], jobs = { close, which, lost };
  if (!jobs[which_]) throw new Error('usage: node make-reels-v2.js ' + Object.keys(jobs).join('|'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel2-'));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try { await jobs[which_](browser, R.gameHtml(tmp), tmp); } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
