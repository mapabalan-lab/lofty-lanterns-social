// Instagram posts 06-10 from the "Lofty Lanterns Instagram Handover" (1 Dec 2026), recorded from the real game
// (lantern-rise.html, the same build as the App Store version) with the recorder's seeded clock and bot.
//   moon   06 From spark to Moon   (Reel): one run sped up, the size trail filling, ends on the biggest lantern
//   float  07 Lanterns float up    (Reel): real speed, lanterns rising from the launcher into the pile
//   first  08 Your first merge     (carousel, 3 images 1080x1350): aim with the dotted path, launch, merge
//   skies  09 Choose your sky      (Reel): the same moment in Festival night, Sunrise, Deep sea and Snowfall
//   daily  10 Daily Run            (Reel): the Daily Run for DAILY_DATE (the day it posts), its first launches
// usage: node make-queue.js moon|float|first|skies|daily     (then node add-music.js <name>)
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { FPS, VW, VH, DSF, OUT, ffmpeg, chromium } = R;
const CAROUSEL = path.join(OUT, '..', 'carousels');
const DAILY_DATE = process.env.DAILY_DATE || '2026-12-16';
const MOON_SEED = +(process.env.MOON_SEED || 0);

// the game with the recorder's hooks, plus a way to change the sky
function game(dir) {
  const file = R.gameHtml(dir);
  let src = fs.readFileSync(file, 'utf8');
  const end = src.lastIndexOf('})();');
  src = src.slice(0, end) + `
  window.__T.setTheme = k => { save.theme = k; applyTheme(); };
  window.__T.themeName = k => THEMES[k].name;
  Object.defineProperty(window.__T, 'launched', { get: () => launched });
` + src.slice(end);
  fs.writeFileSync(file, src);
  return file;
}

async function open(browser, file, { seed = 7, mode = 'free', date = null, theme = null, vh = VH, bot = { skill: .97, wait: 13, aim: 10 }, cam = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: vh }, deviceScaleFactor: DSF, hasTouch: true, isMobile: false });
  await ctx.addInitScript(R.init, seed);
  const page = await ctx.newPage();
  await page.goto('file:///' + file.replace(/\\/g, '/') + (date ? '?date=' + date : ''));
  await page.waitForFunction(() => window.__T && document.fonts && document.fonts.status === 'loaded', null, { timeout: 20000 });
  if (theme) await page.evaluate(k => window.__T.setTheme(k), theme);
  if (bot) await page.evaluate(R.installBot, bot);
  if (cam) await page.evaluate(R.installCam, { base: 1.04, focusY: .4, kick: .04, maxKick: .12 });
  await page.evaluate(m => { window.__T.startRun(m); window.__sfx = []; }, mode);
  return { ctx, page };
}
const skip = async (page, seconds) => { for (let left = Math.round(seconds * FPS); left > 0; left -= 300) await page.evaluate(n => window.__tick(n), Math.min(300, left)); };

class Clip {
  constructor(dir, page) { this.dir = dir; this.page = page; this.idx = 0; this.t = 0; this.events = []; this.shown = null; fs.mkdirSync(dir, { recursive: true }); }
  use(page) { this.page = page; this.shown = null; }
  async overlay(html) { if (html !== this.shown) { await this.page.evaluate(R.setOverlay, html); this.shown = html; } }
  async shot() { const p = path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg'); await this.page.screenshot({ path: p, type: 'jpeg', quality: 92 }); return p; }
  // ticks game frames per video frame: 1 is real speed; a sped-up clip keeps only the merge sounds
  async play(seconds, text = () => '', { ticks = 1, until = null } = {}) {
    const vt0 = await this.page.evaluate(() => { window.__sfx = []; return window.__vt; }), t0 = this.t;
    for (let i = 0; i < Math.round(seconds * FPS); i++) {
      await this.overlay(text(this.t));
      await this.shot(); await this.page.evaluate(n => window.__tick(n), ticks); this.t += 1 / FPS;
      if (until && await this.page.evaluate(until)) break;
    }
    for (const e of await this.page.evaluate(() => window.__sfx)) if (ticks === 1 || e[1] === 'merge') this.events.push([t0 + (e[0] - vt0) / ticks, e[1], e[2]]);
  }
  async hold(seconds, html) {
    await this.overlay(html); const p = await this.shot(); this.t += 1 / FPS;
    for (let i = 1; i < Math.round(seconds * FPS); i++) { fs.copyFileSync(p, path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg')); this.t += 1 / FPS; }
  }
  encode(name) {
    const seconds = this.idx / FPS, wav = path.join(this.dir, 'audio.wav');
    fs.writeFileSync(wav, R.renderAudio(this.events, seconds, seconds, { music: 0, sfx: 1 }));
    const mp4 = path.join(OUT, name + '-nomusic.mp4');
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(this.dir, '%05d.jpg'), '-i', wav,
      '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
      '-af', 'volume=0.7', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', mp4]);
    fs.writeFileSync(path.join(OUT, name + '.sound.json'), JSON.stringify({ seconds, events: this.events }));
    console.log('wrote', mp4, seconds.toFixed(1) + 's');
  }
}

const say = (text, size = 25) => R.caption(text, 12, size);
const tag = text => `<div style="position:absolute;top:20%;left:0;right:0;display:flex;justify-content:center"><span style="font:700 19px/1 Figtree,system-ui;` +
  `color:#1a1033;background:#fff;padding:7px 14px;border-radius:14px">${text}</span></div>`;
const SIZE_WORDS = ['spark', 'size 2', 'size 3', 'size 4', 'size 5', 'size 6', 'size 7', 'size 8', 'size 9', 'the Moon'];

// 06: a whole run sped up; the label follows the biggest lantern so far
async function moon(browser, file, tmp) {
  if (!MOON_SEED) throw new Error('set MOON_SEED (node find-moon.js finds one)');
  // first pass: how long the run takes to make its biggest lantern
  let { ctx, page } = await open(browser, file, { seed: MOON_SEED, cam: false });
  let f = 0, top = 0, at = 0;
  while (f < 30 * 60 * 25) { await page.evaluate(() => window.__tick(150)); f += 150; const t = await page.evaluate(() => window.__T.topTier); if (t > top) { top = t; at = f; } if (top >= 9 || await page.evaluate(() => window.__T.state !== 'play')) break; }
  await ctx.close();
  // squeeze the run up to 1 s after that moment into about 11 s
  const frames = at + 30, ticks = Math.max(1, Math.ceil(frames / (11 * FPS)));
  console.log(`seed ${MOON_SEED}: size ${top + 1} after ${(at / 30).toFixed(0)} s of play; ${ticks}x`);
  ({ ctx, page } = await open(browser, file, { seed: MOON_SEED }));
  const clip = new Clip(path.join(tmp, 'moon'), page), hook = 'From a tiny spark to the Moon.';
  let label = '';
  const text = () => say(hook) + (label ? tag(label) : '');
  for (let i = 0; i < Math.ceil(frames / ticks); i += 15) {
    const t = await page.evaluate(() => window.__T.topTier);
    label = 'Biggest so far: ' + SIZE_WORDS[t];
    await clip.play(15 / FPS, text, { ticks });
  }
  await clip.play(1.2, text);                    // the last merge at real speed
  const end = await page.evaluate(() => window.__T.topTier);
  label = end >= 9 ? 'The Moon!' : 'Biggest: ' + SIZE_WORDS[end];
  console.log('ends on', label);
  await clip.hold(1.8, text());
  clip.encode('spark-to-moon'); await ctx.close();
  return top;
}

// 07: real speed, a few lanterns rising into place
async function float(browser, file, tmp) {
  const { ctx, page } = await open(browser, file, { seed: 41 });
  await skip(page, 24);                                     // a pile to rise into
  const clip = new Clip(path.join(tmp, 'float'), page);
  await clip.play(8, () => say('What if a merge game went up?'));
  clip.encode('float-up'); await ctx.close();
}

// 08: three stills from one shot: aiming (dotted path), mid-rise, the merge. 4:5 for the feed.
async function first(browser, file, tmp) {
  const vh = Math.round(VW * 1350 / 1080);
  // dry run: the first launch that leads to a merge
  let { ctx, page } = await open(browser, file, { seed: 23, vh, cam: false });
  await skip(page, 60);
  const log = await page.evaluate(() => window.__sfx);
  await ctx.close();
  // a clear one: a lantern of size 4 or more, after the first few seconds, made straight from a launch (no chain), within 1.6 s of letting go
  const drops = log.filter(e => e[1] === 'drop');
  const m = log.find(e => e[1] === 'merge' && e[0] > 8 && e[2][0] >= 3 && e[2][1] === 1 && drops.some(x => x[0] < e[0] && e[0] - x[0] < 1.6));
  if (!m) throw new Error('no clear merge in the first 60 s');
  const d = drops.filter(x => x[0] < m[0]).pop();
  console.log(`launch at ${d[0].toFixed(2)} s, merge at ${m[0].toFixed(2)} s`);
  ({ ctx, page } = await open(browser, file, { seed: 23, vh, cam: false }));
  fs.mkdirSync(CAROUSEL, { recursive: true });
  await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '.boosters{visibility:hidden}'; document.head.appendChild(s); });
  const step = (n, text) => `<div style="position:absolute;left:0;right:0;bottom:3%;display:flex;justify-content:center"><span style="font:700 20px/1.2 Figtree,system-ui;` +
    `color:#fff;background:rgba(0,0,0,.66);padding:8px 14px;border-radius:10px;max-width:86%;text-align:center"><b style="color:#ffd27a">${n}</b>&nbsp; ${text}</span></div>`;
  const shots = [
    [d[0] - 2 / FPS, R.caption('How to land your first merge', 50, 25) + step(1, 'Slide to aim. The dotted path shows where it will go.')],
    [d[0] + (m[0] - d[0]) * .45, step(2, 'Let go to launch. It floats up.')],
    [m[0] + 3 / FPS, step(3, 'Two matching lanterns become one bigger lantern.')]
  ];
  // step the clock to each moment in turn and take the still
  let now = await page.evaluate(() => window.__vt);
  for (let i = 0; i < shots.length; i++) {
    const [t, html] = shots[i];
    const n = Math.max(0, Math.round((t - now) * FPS));
    if (n) await page.evaluate(k => window.__tick(k), n);
    now = await page.evaluate(() => window.__vt);
    await page.evaluate(R.setOverlay, html);
    const raw = path.join(tmp, `first-${i + 1}.png`), out = path.join(CAROUSEL, `08-first-merge-${i + 1}.jpg`);
    await page.screenshot({ path: raw });
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', raw, '-vf', 'scale=1080:1350:flags=lanczos', '-q:v', '2', out]);
    console.log('wrote', out);
  }
  await ctx.close();
}

// 09: the same moment of the same run in each sky
async function skies(browser, file, tmp) {
  const SKIES = ['festival', 'dawn', 'sea', 'snow'];
  let clip = null;
  for (const k of SKIES) {
    const { ctx, page } = await open(browser, file, { seed: 59, theme: k });
    const name = await page.evaluate(k => window.__T.themeName(k), k);
    await skip(page, 30);
    if (!clip) clip = new Clip(path.join(tmp, 'skies'), page); else clip.use(page);
    await clip.play(2.6, () => say('Which sky would you play in?') + tag(name));
    await ctx.close();
  }
  clip.encode('choose-your-sky');
}

// 10: the Daily Run for the day the post goes out, from its first launch
async function daily(browser, file, tmp) {
  const { ctx, page } = await open(browser, file, { seed: 5, mode: 'daily', date: DAILY_DATE });
  const clip = new Clip(path.join(tmp, 'daily'), page);
  const d = new Date(DAILY_DATE + 'T12:00:00'), day = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
  await clip.play(10, () => say('Everyone gets the same lanterns today.') + tag('Daily Run · ' + day));
  clip.encode('daily-' + DAILY_DATE); await ctx.close();
}

async function main() {
  const what = process.argv[2], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'queue-'));
  const file = game(tmp), browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const fn = { moon, float, first, skies, daily }[what];
    if (!fn) throw new Error('usage: node make-queue.js moon|float|first|skies|daily');
    await fn(browser, file, tmp);
  } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
}
main().catch(e => { console.error(e); process.exit(1); });
