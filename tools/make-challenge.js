// Instagram posts 01-03 from the "Lofty Lanterns Instagram Handover" (1 Dec 2026), recorded from the browser demo
// itself (billbright.com.au/loftylanterns/try/), so the board, the line and the lanterns are exactly what a viewer
// gets when they tap through: the demo has one fixed board and lantern order on every phone.
//   save   01 Save the sky   (Reel): the crowded board, one real launch, the chain plays out, "Your turn..."
//   chain  02 Watch the chain (Reel): from the moment two lanterns touch, the whole chain at real speed
//   poll   03 Pick your shot (2 Story slides): the board before launch with Left gap / Right gap marked, then the
//          "try the shot you voted for" slide. The poll and link stickers are added in Instagram.
//   frame  one test frame, for checking layout
// Also writes <name>-story.mp4 for 01 and 02: the Reel scaled down with clear space for the link sticker.
// usage: node make-challenge.js save|chain|poll|frame        (then node add-music.js for the music)
// Needs: node tools/make-playable.js run in the game repo (dist/playable/try-preview.html).
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { FPS, VW, VH, DSF, OUT, ffmpeg, chromium } = R;
const DEMO = process.env.DEMO_HTML || 'C:/Users/mapab/Latern Rise/dist/playable/try-preview.html';
const STORY_OUT = path.join(OUT, '..', 'stories');

// the demo with the recorder's hooks (game state, logged sounds) and nothing of the ad's own UI on screen
function demoHtml(dir) {
  let src = fs.readFileSync(DEMO, 'utf8');
  const hook = `
  window.__T = { get state() { return state; }, get bodies() { return bodies; }, get rings() { return rings; },
    get combo() { return combo; }, get score() { return score; }, get scale() { return scale; }, get dangerY() { return dangerY; },
    get launchY() { return launchY; }, get H() { return H; }, get cur() { return cur; }, get lastMerge() { return lastMerge; }, get time() { return time; } };
  { const L = window.__adDebug.launch; window.__adDebug.launch = x => { window.__launchT = time; return L(x); }; }
  for (const k of Object.keys(sfx)) { const f = sfx[k]; sfx[k] = (...a) => { (window.__sfx = window.__sfx || []).push([window.__vt, k, a]); return f(...a); }; }
`;
  const end = src.lastIndexOf('})();');
  src = src.slice(0, end) + hook + src.slice(end);
  src = src.replace('</style>', '.adtip,.adget,#trail{display:none!important}.app{box-sizing:border-box;padding-bottom:78px!important}</style>');
  const file = path.join(dir, 'demo.html');
  fs.writeFileSync(file, src);
  return file;
}

async function open(browser, file) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, hasTouch: true, isMobile: false });
  await ctx.addInitScript(R.init, 7);
  await ctx.addInitScript(() => { window.__reel = true; });
  const page = await ctx.newPage();
  await page.goto('file:///' + file.replace(/\\/g, '/'));
  await page.waitForFunction(() => window.__adDebug && window.__T && document.fonts.status === 'loaded', null, { timeout: 20000 });
  await page.evaluate(() => window.__tick(15));           // let the first frames draw
  await page.evaluate(() => { window.__sfx = []; });
  return { ctx, page };
}

class Clip {
  constructor(dir, page) { this.dir = dir; this.page = page; this.idx = 0; this.t = 0; this.events = []; this.shown = null; fs.mkdirSync(dir, { recursive: true }); }
  async overlay(html) { if (html !== this.shown) { await this.page.evaluate(R.setOverlay, html); this.shown = html; } }
  async shot() { const p = path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg'); await this.page.screenshot({ path: p, type: 'jpeg', quality: 92 }); return p; }
  // play `seconds` of real game time, one game frame per video frame; `until` may end it early
  async play(seconds, text = () => '', until = null) {
    const vt0 = await this.page.evaluate(() => { window.__sfx = []; return window.__vt; }), t0 = this.t;
    for (let i = 0; i < Math.round(seconds * FPS); i++) {
      await this.overlay(text(this.t));
      await this.shot(); await this.page.evaluate(() => window.__tick(1)); this.t += 1 / FPS;
      if (until && await this.page.evaluate(until)) break;
    }
    for (const e of await this.page.evaluate(() => window.__sfx)) this.events.push([t0 + e[0] - vt0, e[1], e[2]]);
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

// on-screen text: plain white on a dark box, near the top, clear of Instagram's own buttons
const say = text => R.caption(text, 12, 25);
// the launch has merged and everything has stopped: no merge for 1.2 s and no lantern moving (positions are verlet: x - px)
const settled = () => { const T = window.__T; return T.lastMerge > window.__launchT && T.time - T.lastMerge > 1.2 && T.bodies.every(b => Math.hypot(b.x - b.px, b.y - b.py) * 120 < 30); };

async function save(browser, file, tmp) {
  const { ctx, page } = await open(browser, file), clip = new Clip(path.join(tmp, 'save'), page);
  const hook = 'Can you save this sky in five launches?', end = 'Your turn. Five launches on the same board.';
  await clip.play(3.2, () => say(hook));                                    // the crowded board and the red line
  await page.evaluate(() => window.__adDebug.launch(window.__adDebug.info.x));
  await clip.play(9, () => say(hook), settled);                             // the launch and everything it sets off
  await clip.play(.4);
  await clip.play(2.6, () => say(end));
  const info = await page.evaluate(() => window.__adDebug.info);
  console.log(`launch at x=${info.x}: ${info.score} points, line ${info.hanging ? 'NOT clear' : 'clear'}`);
  clip.encode('save-the-sky'); await ctx.close();
}

async function chain(browser, file, tmp) {
  // first a quiet run to find when the launched lantern first touches its match
  let { ctx, page } = await open(browser, file);
  await page.evaluate(() => { window.__adDebug.launch(window.__adDebug.info.x); window.__sfx = []; });
  for (let i = 0; i < 200 && !(await page.evaluate(() => (window.__sfx || []).some(e => e[1] === 'merge'))); i++) await page.evaluate(() => window.__tick(1));
  const vtMerge = await page.evaluate(() => window.__sfx.find(e => e[1] === 'merge')[0]);
  await ctx.close();
  // then the same run again (the clock and random numbers are the same), starting the clip just before that touch
  ({ ctx, page } = await open(browser, file));
  await page.evaluate(() => window.__adDebug.launch(window.__adDebug.info.x));
  const lead = 8;   // frames shown before the first merge: the two lanterns meeting
  const skip = Math.max(0, Math.round(vtMerge * FPS - (await page.evaluate(() => window.__vt)) * FPS) - lead);
  await page.evaluate(n => window.__tick(n), skip);
  const clip = new Clip(path.join(tmp, 'chain'), page);
  let merges = 0;
  const hook = 'How many merges can one launch start?', end = 'Can you set up a bigger chain?';
  await clip.play(10, () => say(hook), settled);
  merges = clip.events.filter(e => e[1] === 'merge').length;
  await clip.play(.3);
  await clip.play(2.4, () => say(end));
  console.log(`chain: ${merges} merges from one launch (first touch ${vtMerge.toFixed(2)} s in)`);
  clip.encode('watch-the-chain'); await ctx.close();
}

// a small label under the on-screen text, for "Shot 1" / "Shot 2"
const tag = (text, good) => `<div style="position:absolute;top:21%;left:0;right:0;display:flex;justify-content:center"><span style="font:700 19px/1 Figtree,system-ui;` +
  `color:#1a1033;background:${good == null ? '#fff' : good ? '#9be89b' : '#ffb3a8'};padding:7px 14px;border-radius:14px">${text}</span></div>`;

// 04 Two different shots: the same board twice; a launch that misses its match, then the one that lands
async function shots(browser, file, tmp) {
  let { ctx, page } = await open(browser, file);
  const r = await page.evaluate(() => { const d = window.__adDebug, o = []; for (let x = 140; x <= 200; x += 4) o.push({ x, ...d.trial(x) }); return o; });
  const miss = r.find(t => t.merges <= 1 && !t.clear) || r[0];
  const hit = await page.evaluate(() => window.__adDebug.info.x);
  console.log(`shot 1 at x=${miss.x} (${miss.merges} merge), shot 2 at x=${hit}`);
  const clip = new Clip(path.join(tmp, 'shots'), page), top = 'Same board. Two very different shots.';
  await clip.play(2.2, () => say(top) + tag('Shot 1'));
  await page.evaluate(x => window.__adDebug.launch(x), miss.x);
  await clip.play(3.2, () => say(top) + tag('Shot 1: missed its match', false));
  await ctx.close();
  ({ ctx, page } = await open(browser, file)); clip.page = page; clip.shown = null;
  await clip.play(1.2, () => say(top) + tag('Shot 2'));
  await page.evaluate(x => window.__adDebug.launch(x), hit);
  await clip.play(9, () => say(top) + tag('Shot 2: landed', true), settled);
  await clip.play(1.6, () => say(top) + tag('Shot 2: landed', true));
  clip.encode('two-shots'); await ctx.close();
}

// 05 Beat this score: a whole five-launch round on the challenge board and the real final score.
// The first launch goes where the hand points; after that, at the lowest lantern of the same size (a plain rule,
// no searching ahead), the way a casual player would.
async function score(browser, file, tmp) {
  const { ctx, page } = await open(browser, file), clip = new Clip(path.join(tmp, 'score'), page);
  const aim = () => {
    const T = window.__T, c = T.cur, same = T.bodies.filter(b => b.tier === c).sort((a, b) => (b.y + b.r) - (a.y + a.r));
    const up = T.bodies.filter(b => b.tier === c + 1).sort((a, b) => (b.y + b.r) - (a.y + a.r));
    const t = same[0] || up[0];
    return t ? Math.max(20, Math.min(380, t.x)) : 200;
  };
  const hook = 'Can you beat this score in five launches?';
  await clip.play(2.4, () => say(hook));
  for (let i = 0; i < 5; i++) {
    // wait until a lantern is ready, with a short human pause
    await clip.play(4, () => i === 0 ? say(hook) : '', () => window.__T.cur !== null);
    if (i > 0) await clip.play(.35);
    const x = i === 0 ? await page.evaluate(() => window.__adDebug.info.x) : await page.evaluate(aim);
    await page.evaluate(x => window.__adDebug.launch(x), x);
  }
  await clip.play(12, () => '', () => !document.getElementById('endcard').hidden);
  await clip.play(.6);
  const s = await page.evaluate(() => ({ score: window.__T.score, title: document.getElementById('endTitle').textContent }));
  await clip.play(2.6);
  console.log(`round: ${s.title} ${s.score} points`);
  fs.writeFileSync(path.join(OUT, 'beat-this-score.score.txt'), String(s.score));
  clip.encode('beat-this-score'); await ctx.close();
}

// two playable aim points, one each side: the launch that sets off the most merges and leaves the line clear
async function aimPoints(page) {
  return page.evaluate(() => {
    const d = window.__adDebug, r = [];
    for (let x = 24; x <= 376; x += 4) { const t = d.trial(x); r.push({ x, ...t }); }
    const good = r.filter(t => t.clear && t.merges >= 3);
    const best = side => good.filter(t => side(t.x)).sort((a, b) => b.merges - a.merges)[0] || null;
    return { left: best(x => x < 200), right: best(x => x >= 200), all: r.map(t => `${t.x}:${t.merges}${t.clear ? 'c' : ''}`).join(' ') };
  });
}

function marks(points) {
  // dashed aim lines from the launcher up to just above the red line, and a label for each
  return () => {
    const T = window.__T, f = document.getElementById('field'), rc = f.getBoundingClientRect(), s = T.scale;
    let el = document.getElementById('reelSpots');
    if (!el) { el = document.createElement('div'); el.id = 'reelSpots'; el.style.cssText = 'position:fixed;inset:0;z-index:99998;pointer-events:none'; document.body.appendChild(el); }
    const yTop = rc.top + (T.dangerY - 190) * s, yBot = rc.top + T.launchY * s;
    el.innerHTML = window.__marks.map(([label, x]) => {
      const sx = rc.left + x * s;
      return `<div style="position:absolute;left:${sx - 1.5}px;top:${yTop}px;height:${yBot - yTop}px;border-left:3px dashed rgba(255,255,255,.9)"></div>` +
        `<div style="position:absolute;left:${sx}px;top:${yTop - 34}px;transform:translateX(${x < 200 ? '-15%' : '-85%'});white-space:nowrap;` +
        `font:700 17px/1 Figtree,system-ui;color:#1a1033;background:#fff;padding:7px 11px;border-radius:14px">${label} ▼</div>`;
    }).join('');
  };
}

async function poll(browser, file) {
  const { ctx, page } = await open(browser, file);
  const pts = await aimPoints(page);
  console.log('aim trials (x:merges, c = line clear):\n' + pts.all);
  if (!pts.left || !pts.right) throw new Error('no playable aim point on one side');
  console.log(`Left gap x=${pts.left.x} (${pts.left.merges} merges), Right gap x=${pts.right.x} (${pts.right.merges} merges)`);
  await page.evaluate(m => { window.__marks = m; }, [['Left gap', pts.left.x], ['Right gap', pts.right.x]]);
  await page.evaluate(marks());
  fs.mkdirSync(STORY_OUT, { recursive: true });
  await page.evaluate(R.setOverlay, R.caption('Where would you aim?', 12, 25) + '<div style="position:absolute;left:0;right:0;bottom:3%;text-align:center;font:600 13px Figtree,system-ui;color:#a99bd0">(poll sticker goes here)</div>');
  const s1 = path.join(STORY_OUT, '03-pick-your-shot-1.jpg');
  await page.screenshot({ path: s1, type: 'jpeg', quality: 93 });
  await page.evaluate(() => { document.getElementById('reelSpots').innerHTML = ''; });
  await page.evaluate(R.setOverlay, R.caption('Try the shot you voted for.<br>You get five launches.', 12, 21));
  const s2 = path.join(STORY_OUT, '03-pick-your-shot-2.jpg');
  await page.screenshot({ path: s2, type: 'jpeg', quality: 93 });
  // the hint line under slide 1 is only a placement guide: take it out of the file that gets posted
  await page.evaluate(m => { window.__marks = m; }, [['Left gap', pts.left.x], ['Right gap', pts.right.x]]);
  await page.evaluate(marks());
  await page.evaluate(R.setOverlay, R.caption('Where would you aim?', 12, 25));
  await page.screenshot({ path: s1, type: 'jpeg', quality: 93 });
  for (const s of [s1, s2]) execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', s, '-vf', 'scale=1080:1920:flags=lanczos', '-q:v', '2', s + '.tmp.jpg']), fs.renameSync(s + '.tmp.jpg', s);
  console.log('wrote', s1, s2);
  await ctx.close();
}

// Story version of a Reel: the clip scaled to 82% at the top, the space below kept clear for the link sticker
function storyCut(name) {
  fs.mkdirSync(STORY_OUT, { recursive: true });
  const src = path.join(OUT, name + '-music.mp4'), out = path.join(STORY_OUT, name + '-story.mp4');
  if (!fs.existsSync(src)) return console.log('no', src, 'yet: run add-music.js first');
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=886:1574,pad=1080:1920:97:60:color=0x120e2b,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-c:a', 'copy', '-movflags', '+faststart', out]);
  console.log('wrote', out);
}

// a still Story slide as a 6 s video with a music track (faded in and out), for posting with sound
function slideVideo(jpg, track, start) {
  const out = jpg.replace(/\.jpg$/, '.mp4'), music = path.join(OUT, '..', 'music', track);
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', '30', '-i', jpg, '-ss', String(start), '-i', music,
    '-af', 'loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.4,afade=t=out:st=5.2:d=0.8', '-vf', 'format=yuv420p',
    '-c:v', 'libx264', '-tune', 'stillimage', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-t', '6', '-movflags', '+faststart', out]);
  console.log('wrote', out);
}

async function main() {
  const what = process.argv[2];
  if (what === 'story') {
    storyCut('save-the-sky'); storyCut('watch-the-chain'); storyCut('beat-this-score');
    slideVideo(path.join(STORY_OUT, '03-pick-your-shot-1.jpg'), 'lilis-dream.mp3', 16.5);
    slideVideo(path.join(STORY_OUT, '03-pick-your-shot-2.jpg'), 'happy-funny-adventure.mp3', 14);
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'challenge-'));
  const file = demoHtml(tmp);
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    if (what === 'save') await save(browser, file, tmp);
    else if (what === 'chain') await chain(browser, file, tmp);
    else if (what === 'shots') await shots(browser, file, tmp);
    else if (what === 'score') await score(browser, file, tmp);
    else if (what === 'poll') await poll(browser, file);
    else if (what === 'frame') {
      const { ctx, page } = await open(browser, file);
      await page.evaluate(R.setOverlay, say('Can you save this sky in five launches?'));
      const p = path.join(tmp, 'frame.png'); await page.screenshot({ path: p }); console.log('frame:', p); await ctx.close();
    } else throw new Error('usage: node make-challenge.js save|chain|poll|story|frame');
  } finally { await browser.close(); }
  if (what !== 'frame') fs.rmSync(tmp, { recursive: true, force: true });
}
main().catch(e => { console.error(e); process.exit(1); });
