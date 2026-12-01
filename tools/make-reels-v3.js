// Third round of Lofty Lanterns Reels: edited, with a point of view.
//   montage - "lantern merges, ranked": four beat-cut shots, a riser, then the biggest merge in slow motion on the drop
//   pip     - "this is Pip, the smallest lantern": the camera follows one tiny lantern as it merges and grows
//   onemore - three game-over screens: 11:04 pm, 2:17 am, 4:51 am, "one more run"
//   started - "how it started" (an empty sky) / "how it's going" (a packed one)
// usage: node make-reels-v3.js montage|pip|onemore|started
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { FPS, VW, VH, DSF, OUT, ICON, ffmpeg, chromium } = R;
const SEEDS = [11, 23, 37, 41, 59, 71, 83, 97, 101, 113, 127, 139, 151, 163];

// ---- page side ----
// lineage: every lantern gets an id when it first appears; a lantern made by a merge carries its parents' ids,
// so one small lantern can be followed through every merge it takes part in
function installLineage() {
  const T = window.__T; let next = 1, prev = new Set();
  window.__births = {}; window.__linEv = {};
  window.__lin = () => {
    const now = new Set(T.bodies), gone = [...prev].filter(b => !now.has(b));
    for (const b of T.bodies) {
      if (b._lids) continue;
      const parents = gone.filter(g => g._lids && g.tier < b.tier && Math.hypot(g.x - b.x, g.y - b.y) < g.r + b.r + 6);
      if (parents.length) {
        b._lids = new Set(); for (const g of parents) for (const l of g._lids) b._lids.add(l);
        for (const l of b._lids) (window.__linEv[l] = window.__linEv[l] || []).push([window.__vt, b.tier]);
      } else { b._lids = new Set([next]); window.__births[next++] = [window.__vt, b.tier]; }
    }
    prev = now;
  };
}

// camera: zoom on the pile, punch-in and shake on chains, or follow one lineage; shake uses no Math.random
function installCam3(cfg) {
  const f = document.getElementById('field'), T = window.__T;
  document.getElementById('stage').style.overflow = 'hidden';
  const st = { ox: null, oy: null, kick: 0, kx: 0, ky: 0 };
  window.__camCfg = cfg; window.__shake = 0; window.__extraZoom = 0;
  let mark = document.getElementById('reelMark');
  if (!mark) { mark = document.createElement('div'); mark.id = 'reelMark'; mark.style.cssText = 'position:fixed;z-index:99997;pointer-events:none;transform:translate(-50%,-100%);display:none;text-align:center;line-height:1'; document.body.appendChild(mark); }
  window.__cam = () => {
    const c = window.__camCfg, s = T.scale;
    for (const r of T.rings) if (!r._seen) {
      r._seen = 1;
      if (T.combo >= 2) { st.kick = Math.min(c.maxKick, st.kick + c.kick); st.kx = r.x * s; st.ky = r.y * s; }
      if (T.combo >= 3) window.__shake = Math.min(9, window.__shake + c.shake);
    }
    st.kick *= .9; window.__shake *= .8;
    const w = f.clientWidth, h = f.clientHeight;
    let tx = w / 2, ty = c.focusY * h, z = c.base, fb = null;
    if (c.followLid) {
      fb = T.bodies.filter(b => b._lids && b._lids.has(c.followLid)).sort((a, b) => b.tier - a.tier)[0];
      if (fb) { tx = fb.x * s; ty = Math.max(fb.y * s, h * .3); z = c.followZoom; }
    } else if (st.kick > .01) { tx = st.kx; ty = st.ky; }
    if (st.ox === null) { st.ox = tx; st.oy = ty; }
    st.ox += (tx - st.ox) * c.ease; st.oy += (ty - st.oy) * c.ease;
    window.__z = z + st.kick + window.__extraZoom;
    const k = window.__vt * 60, dx = Math.sin(k * 1.7) * window.__shake, dy = Math.cos(k * 2.3) * window.__shake;
    // the focus point stays put on screen, except when following: then it is brought to the middle
    const zz = window.__z, sx = fb ? w / 2 : st.ox, sy = fb ? h * .42 : st.oy;
    f.style.transformOrigin = '0 0'; f.style.transform = `translate(${sx - st.ox * zz + dx}px,${sy - st.oy * zz + dy}px) scale(${zz})`;
    if (fb && c.marker) {
      const rc = f.getBoundingClientRect(), zz = window.__z;
      mark.style.display = 'block';
      mark.innerHTML = `<span style="font:700 17px Figtree,system-ui;color:#1a1033;background:#ffd27a;padding:3px 9px;border-radius:12px">${c.marker}</span><div style="color:#ffd27a;font-size:16px;margin-top:-1px">▼</div>`;
      mark.style.left = rc.left + fb.x * s * zz + 'px'; mark.style.top = rc.top + (fb.y - fb.r) * s * zz - 4 + 'px';
    } else mark.style.display = 'none';
  };
}

// ---- node side ----
async function openGame(browser, file, seed, bot, cam) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF, hasTouch: true, isMobile: false });
  await ctx.addInitScript(R.init, seed);
  const page = await ctx.newPage();
  await page.goto('file:///' + file.replace(/\\/g, '/'));
  await page.waitForFunction(() => window.__T && document.fonts && document.fonts.status === 'loaded', null, { timeout: 20000 });
  await page.evaluate(R.installBot, bot);
  await page.evaluate(installLineage);
  await page.evaluate(installCam3, cam);
  await page.evaluate(() => { window.__T.startRun('free'); window.__sfx = []; window.__ov = []; window.__aims = []; window.__overAt = null; });
  return { ctx, page };
}
async function playOut(page, frames) {
  for (let f = 0; f < frames; f += 150) {
    await page.evaluate(() => window.__tick(150));
    if (await page.evaluate(() => window.__overAt != null)) break;
  }
  return page.evaluate(() => ({ sfx: window.__sfx, ov: window.__ov, overAt: window.__overAt, score: window.__T.score, births: window.__births, linEv: window.__linEv }));
}
async function skipTo(page, seconds) {
  for (let left = Math.round(seconds * FPS); left > 0; left -= 300) await page.evaluate(n => window.__tick(n), Math.min(300, left));
}
function episodes(ov) {
  const out = []; let cur = null;
  for (const [t, v] of ov) { if (cur && t - cur.end < .05) { cur.end = t; cur.peak = Math.max(cur.peak, v); } else { cur = { start: t, end: t, peak: v }; out.push(cur); } }
  return out;
}

class Clip {
  constructor(dir) { this.dir = dir; this.idx = 0; this.t = 0; this.events = []; this.cuts = []; fs.mkdirSync(dir, { recursive: true }); }
  use(page) { this.page = page; this.shown = null; }
  async overlay(html) { if (html !== this.shown) { await this.page.evaluate(R.setOverlay, html); this.shown = html; } }
  async shot() { const p = path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg'); await this.page.screenshot({ path: p, type: 'jpeg', quality: 92 }); return p; }
  // ticks: whole game frames per video frame (fast motion stays exact); ms: game time per frame for slow motion
  async play(seconds, captionAt = () => '', { ticks = 1, ms = 1000 / 30 } = {}) {
    const vt0 = await this.page.evaluate(() => { window.__sfx = []; return window.__vt; });
    const t0 = this.t, rate = ticks * ms / (1000 / 30);
    for (let i = 0; i < Math.round(seconds * FPS); i++) {
      const vt = await this.page.evaluate(() => window.__vt);
      await this.overlay(captionAt(this.t, vt));
      await this.shot(); await this.page.evaluate(([n, m]) => window.__tick(n, m), [ticks, ms]); this.t += 1 / FPS;
    }
    const ev = await this.page.evaluate(() => window.__sfx);
    for (const e of ev) this.events.push([t0 + (e[0] - vt0) / rate, e[1], e[2]]);
  }
  async freeze(seconds) {
    const p = await this.shot(); this.t += 1 / FPS;
    for (let i = 1; i < Math.round(seconds * FPS); i++) { fs.copyFileSync(p, path.join(this.dir, String(this.idx++).padStart(5, '0') + '.jpg')); this.t += 1 / FPS; }
  }
  cut() { this.cuts.push(this.t); }
  async card(seconds) {
    const iconUri = 'data:image/png;base64,' + fs.readFileSync(ICON).toString('base64');
    await this.page.evaluate(() => { const m = document.getElementById('reelMark'); if (m) m.style.display = 'none'; });
    await this.overlay(R.endCard(iconUri, 'Free on iPhone', '')); await this.page.waitForTimeout(250);
    await this.freeze(seconds);
  }
  encode(name, wavBuf) {
    const wav = path.join(this.dir, 'audio.wav'); fs.writeFileSync(wav, wavBuf);
    fs.mkdirSync(OUT, { recursive: true });
    const mp4 = path.join(OUT, name + '.mp4');
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(this.dir, '%05d.jpg'), '-i', wav,
      '-vf', 'scale=1080:1920:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', mp4]);
    fs.writeFileSync(path.join(OUT, name + '.sound.json'), JSON.stringify({ seconds: this.idx / FPS, events: this.events, cuts: this.cuts }));
    console.log('wrote', mp4, (this.idx / FPS).toFixed(1) + 's');
  }
}

// ---- sound ----
const SR = 44100;
function wavToFloat(buf) { const n = (buf.length - 44) / 2, out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = buf.readInt16LE(44 + i * 2) / 32767; return out; }
function floatToWav(f) {
  let peak = 0; for (const v of f) peak = Math.max(peak, Math.abs(v)); const g = peak ? .9 / peak : 1, n = f.length;
  const w = Buffer.alloc(44 + n * 2);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVE', 8); w.write('fmt ', 12); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22);
  w.writeUInt32LE(SR, 24); w.writeUInt32LE(SR * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) w.writeInt16LE(Math.round(Math.tanh(f[i] * g * 1.1) / Math.tanh(1.1) * 32000), 44 + i * 2);
  return w;
}
// game sounds only (normalised), from the shared renderer
function sfxOnly(events, seconds) { return wavToFloat(R.renderAudio(events, seconds, seconds, { music: 0, sfx: 1 })); }

// a punchy 120 bpm track for the montage: three bars of groove, a riser, a drop at `drop`, then half time
function beatTrack(seconds, drop, cuts) {
  const n = Math.ceil(seconds * SR), out = new Float32Array(n), beat = .5, hz = m => 440 * 2 ** ((m - 69) / 12);
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (t0, len, fn) => { const i0 = Math.max(0, Math.floor(t0 * SR)); for (let i = 0; i < len * SR && i0 + i < n; i++) out[i0 + i] += fn(i / SR); };
  const kick = (t, v = .5, len = .35) => add(t, len, x => Math.sin(2 * Math.PI * (48 * x + 110 * .03 * (1 - Math.exp(-x / .03)))) * Math.exp(-x / (len * .45)) * v);
  const noise = (t, len, v, decay, bright, sweep = 0) => { let lp = 0, pr = 0; add(t, len, x => { const b = Math.min(.95, bright + sweep * x / len); lp += (rnd() * 2 - 1 - lp) * b; const hp = lp - pr; pr = lp; return hp * v * (decay ? Math.exp(-x / decay) : Math.min(1, x / len) ** 2); }); };
  const ep = (t, m, v, len = .7) => { const f = hz(m); add(t, len, x => v * Math.min(1, x / .004) * Math.exp(-x / .3) * Math.sin(2 * Math.PI * f * x + 1.5 * Math.exp(-x / .15) * Math.sin(2 * Math.PI * f * x))); };
  const bass = (t, m, len, v = .22) => { const f = hz(m); add(t, len, x => v * Math.min(1, x / .005) * Math.min(1, (len - x) / .03) * (Math.sin(2 * Math.PI * f * x) + .4 * Math.sin(4 * Math.PI * f * x))); };
  const CH = [[52, 56, 59, 63, 40], [49, 52, 56, 59, 37], [57, 61, 64, 68, 45], [47, 51, 54, 59, 47]];
  const bars = Math.floor(drop / (beat * 4));
  for (let b = 0; b < bars; b++) {
    const t0 = b * beat * 4, c = CH[b % 4];
    for (let k = 0; k < 4; k++) { kick(t0 + k * beat); noise(t0 + k * beat + beat / 2, .05, .05, .015, .7); }
    noise(t0 + beat, .2, .12, .06, .3); noise(t0 + 3 * beat, .2, .12, .06, .3);
    for (let k = 0; k < 8; k++) bass(t0 + k * beat / 2, c[4] + (k % 4 === 3 ? 12 : 0), beat / 2 - .02);
    for (const k of [1.5, 3.5]) for (const m of c.slice(0, 4)) ep(t0 + k * beat, m + 12, .035);
  }
  // riser into the drop and a short snare roll on its last beat
  noise(drop - 2 * beat, 2 * beat, .09, 0, .05, .85);
  for (let k = 0; k < 8; k++) noise(drop - beat + k * beat / 8, .06, .06 + k * .01, .03, .35);
  // the drop: sub boom, a crash, a wide chord, then half-time kicks under the slow motion
  kick(drop, .9, 1.4); noise(drop, 1.8, .1, .6, .9);
  for (const m of CH[0].slice(0, 4)) add(drop, seconds - drop, x => .03 * Math.min(1, x / .05) * Math.exp(-x / 2.2) * Math.sin(2 * Math.PI * hz(m + 12) * x));
  bass(drop, 28, 1.6, .3);
  for (let t = drop + 2 * beat; t < seconds - .8; t += 2 * beat) kick(t, .45);
  // a soft whoosh on every cut
  for (const t of cuts) if (Math.abs(t - drop) > .1) noise(t - .12, .18, .05, 0, .1, .8);
  for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / SR / .05, (seconds - i / SR) / .4);
  return out;
}
function mixTo(a, b, ga, gb) { const n = Math.max(a.length, b.length), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = (a[i] || 0) * ga + (b[i] || 0) * gb; return o; }

// ---- reels ----
async function montage(browser, file, tmp) {
  const bot = { skill: .9, wait: 13 }, cam = { base: 1.06, focusY: .38, kick: .06, maxKick: .2, shake: 2.5, ease: .18 };
  const chains = [], bigs = [], saves = [];
  for (const seed of SEEDS) {
    const { ctx, page } = await openGame(browser, file, seed, bot, cam);
    const r = await playOut(page, 3600); await ctx.close();
    let chain0 = 0, maxc = 0;
    for (const [t, , [nt, c]] of r.sfx.filter(e => e[1] === 'merge')) {
      if (c === 1) { if (maxc >= 5) chains.push({ seed, t: chain0, c: maxc }); chain0 = t; maxc = 0; }
      maxc = Math.max(maxc, c);
      if (nt >= 6 && t > 3) bigs.push({ seed, t, nt });
    }
    for (const ep of episodes(r.ov)) if (ep.peak > .5 && ep.start > 4 && (r.overAt == null || r.overAt > ep.end + 2)) saves.push({ seed, ep });
    console.log(`seed ${seed}: chains ${chains.length}, big merges ${bigs.length}, saves ${saves.length}`);
  }
  // three chains from different runs, smallest first; one near-miss save; the biggest merge as the hero
  const used = new Set(), pickChains = [];
  for (const c of chains.sort((a, b) => b.c - a.c)) if (!used.has(c.seed) && c.t > 2) { used.add(c.seed); pickChains.push(c); if (pickChains.length === 3) break; }
  pickChains.sort((a, b) => a.c - b.c);
  const save = saves.sort((a, b) => b.ep.peak - a.ep.peak)[0];
  const hero = bigs.sort((a, b) => b.nt - a.nt || a.t - b.t)[0];
  console.log('chains', pickChains.map(c => c.c), 'save', save && save.ep.peak.toFixed(2), 'hero tier', hero.nt);

  const clip = new Clip(path.join(tmp, 'montage'));
  const header = t => `<div style="position:absolute;top:57%;left:0;right:0;text-align:center"><span style="font:700 20px Figtree,system-ui;color:#fff;background:rgba(0,0,0,.62);padding:5px 11px;border-radius:7px">lantern merges, ranked</span></div>`;
  const label = (n, text) => header() + R.caption(`${n}. ${text}`, 65, 28);
  const shots = [
    ...pickChains.map((c, i) => ({ seed: c.seed, start: c.t - .25, text: ['good', 'better', 'great'][i] })),
    save && { seed: save.seed, start: save.ep.end - 1.1, text: 'close call' }
  ].filter(Boolean);
  let n = shots.length + 1;
  for (const s of shots) {
    const { ctx, page } = await openGame(browser, file, s.seed, bot, cam);
    await skipTo(page, s.start); clip.use(page); clip.cut();
    const lab = label(n--, s.text);
    await clip.play(1.5, () => lab, { ticks: s.text === 'close call' ? 1 : 2 });
    await ctx.close();
  }
  // hero: lead in at normal speed, then slow motion with a zoom and shake on the merge
  const drop = clip.t + .45;
  { const { ctx, page } = await openGame(browser, file, hero.seed, bot, cam);
    await skipTo(page, hero.t - .45); clip.use(page); clip.cut();
    const lab = label(1, '…');
    await clip.play(.45, () => lab);
    await page.evaluate(() => { window.__extraZoom = .22; window.__shake = 9; });
    await clip.play(2.4, () => label(1, 'this'), { ms: 1000 / 30 / 3.5 });
    await clip.card(1.4);
    await ctx.close(); }
  const seconds = clip.idx / FPS;
  const music = beatTrack(seconds, drop, clip.cuts);
  const sfx = sfxOnly(clip.events, seconds);
  // the beat track only with --music (see make-reel.js); otherwise game sounds alone, for Instagram's music library
  clip.encode('montage', floatToWav(process.argv.includes('--music') ? mixTo(music, sfx, .85, .55) : mixTo(music, sfx, 0, .7)));
}

async function pip(browser, file, tmp) {
  const bot = { skill: .95, wait: 13 }, cam = { base: 1.06, focusY: .38, kick: .04, maxKick: .1, shake: 1.5, ease: .12, followZoom: 1.45 };
  let best = null;
  for (const seed of SEEDS) {
    const { ctx, page } = await openGame(browser, file, seed, bot, cam);
    const r = await playOut(page, 3000); await ctx.close();
    for (const [lid, [born, t0]] of Object.entries(r.births)) {
      if (t0 !== 0 || born < 3) continue;
      const ev = (r.linEv[lid] || []).filter(e => e[0] - born < 26);
      if (ev.length < 4) continue;
      const top = ev[ev.length - 1][1], dur = ev[ev.length - 1][0] - born;
      const s = top * 10 - dur;
      if (!best || s > best.s) best = { seed, lid: +lid, born, ev, s };
    }
    console.log(`seed ${seed}: best so far`, best && { tierUps: best.ev.length, top: best.ev[best.ev.length - 1][1] });
  }
  const { ev, born } = best, endT = ev[ev.length - 1][0] + 1.6;
  // normal speed around the birth and every merge, 3x through the quiet stretches
  const keys = [born, ...ev.map(e => e[0])], segs = [];
  let t = born - 1.6;
  while (t < endT - 1e-6) {
    const near = keys.some(k => t > k - .9 && t < k + 1.5);
    const nextKey = keys.filter(k => k - .9 > t).sort((a, b) => a - b)[0];
    const nextExit = Math.max(...keys.filter(k => t > k - .9 && t < k + 1.5).map(k => k + 1.5));
    const until = Math.min(endT, near ? nextExit : (nextKey != null ? nextKey - .9 : endT));
    segs.push({ from: t, until, ticks: near ? 1 : 3 }); t = until;
  }
  const lines = ['this is Pip, the smallest lantern', 'Pip found a friend', 'then another', 'Pip is getting big', 'look at Pip now'];
  const lineAt = vt => { const k = ev.filter(e => e[0] <= vt).length; return k === 0 ? lines[0] : k >= ev.length ? lines[4] : lines[Math.min(3, k)]; };
  const { ctx, page } = await openGame(browser, file, best.seed, bot, cam);
  await skipTo(page, born - 1.6);
  await page.evaluate(([lid]) => { window.__camCfg.followLid = lid; window.__camCfg.marker = 'Pip'; }, [best.lid]);
  const clip = new Clip(path.join(tmp, 'pip')); clip.use(page);
  for (const s of segs) {
    const secs = (s.until - s.from) / s.ticks;
    if (secs < 1 / FPS) continue;
    await clip.play(secs, (ct, vt) => R.caption(lineAt(vt), 72, 22), { ticks: s.ticks });
  }
  await clip.card(1.3);
  await ctx.close();
  const seconds = clip.idx / FPS;
  clip.encode('pip', R.renderAudio(clip.events.concat([[seconds - 1.25, 'win', []]]), seconds, seconds - 1.3, { music: .55, sfx: .95 }));
}

async function losses(browser, file, count) {
  const bot = { skill: .5, wait: 10 }, cam = { base: 1.05, focusY: .45, kick: .04, maxKick: .12, shake: 2, ease: .15 }, out = [];
  for (const seed of [...SEEDS, 179, 191, 211, 223, 233, 241, 251, 263]) {
    const { ctx, page } = await openGame(browser, file, seed, bot, cam);
    const r = await playOut(page, 5400); await ctx.close();
    if (r.overAt != null && r.overAt > 12) out.push({ seed, overAt: r.overAt, score: r.score });
    if (out.length >= count) break;
  }
  return { bot, cam, runs: out };
}

async function onemore(browser, file, tmp) {
  const { bot, cam, runs } = await losses(browser, file, 3);
  const times = ['11:04 pm', '2:17 am', '4:51 am'], words = ['one more run', 'ok one more', 'ONE more'];
  const clip = new Clip(path.join(tmp, 'onemore'));
  let best = 0;   // one player's night: the best score carries from run to run, so later screens say "Best ..."
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i], { ctx, page } = await openGame(browser, file, r.seed, bot, cam);
    await page.evaluate(b => { window.__T.save.best = b; }, best);
    best = Math.max(best, r.score);
    await skipTo(page, r.overAt - 1.2); clip.use(page); clip.cut();
    const cap = R.caption(`<span style="opacity:.75">${times[i]}</span> · ${words[i]}`, 22, 24);
    await clip.play(2.6, () => cap);
    await ctx.close();
  }
  const seconds = clip.idx / FPS;
  clip.encode('onemore', R.renderAudio(clip.events, seconds, seconds, { music: .5, sfx: .95 }));
}

async function started(browser, file, tmp) {
  const bot = { skill: .95, wait: 13 }, cam = { base: 1.06, focusY: .38, kick: .05, maxKick: .16, shake: 2, ease: .15 };
  // a long run with the biggest lanterns, filmed at its start and near its peak
  let best = null;
  for (const seed of SEEDS.slice(0, 8)) {
    const { ctx, page } = await openGame(browser, file, seed, bot, cam);
    const r = await playOut(page, 4500); await ctx.close();
    const big = r.sfx.filter(e => e[1] === 'merge').sort((a, b) => b[2][0] - a[2][0])[0];
    if (big && (!best || big[2][0] > best.nt)) best = { seed, nt: big[2][0], t: big[0] };
  }
  const clip = new Clip(path.join(tmp, 'started'));
  { const { ctx, page } = await openGame(browser, file, best.seed, bot, cam);
    await skipTo(page, .4); clip.use(page); clip.cut();
    await clip.play(2.6, () => R.caption('how it started', 22, 26));
    await skipTo(page, best.t - 2.4 - (await page.evaluate(() => window.__vt)));
    clip.cut();
    await clip.play(3.6, () => R.caption('how it’s going', 22, 26));
    await clip.card(1.2);
    await ctx.close(); }
  const seconds = clip.idx / FPS;
  clip.encode('started', R.renderAudio(clip.events, seconds, seconds - 1.2, { music: .55, sfx: .95 }));
}

(async () => {
  const name = process.argv[2], jobs = { montage, pip, onemore, started };
  if (!jobs[name]) throw new Error('usage: node make-reels-v3.js ' + Object.keys(jobs).join('|'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel3-'));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try { await jobs[name](browser, R.gameHtml(tmp), tmp); } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
