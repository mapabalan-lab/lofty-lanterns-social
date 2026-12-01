// Put a licensed music track (lofty-lanterns/music/, see music/LICENSES.md) under a Reel's game sounds.
// Input: reels/<name>-nomusic.mp4 (game sounds only, from no-music.js). Output: reels/<name>-music.mp4.
// The track starts where it first reaches its normal level (quiet intros are skipped) unless a start is given,
// ducks a little under each merge so the game sounds stay on top, fades out over the last 0.8 s, and the result
// is levelled to about -14 LUFS, Instagram's usual loudness.
// usage: node add-music.js                  (every Reel in PICKS)
//        node add-music.js moon [track.mp3] [startSeconds]
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');

const MUSIC = path.join(R.OUT, '..', 'music');
const PICKS = {                         // chosen 1 Dec 2026
  'save-the-sky': 'light-adventure.mp3',          // post 01 (make-challenge.js)
  'watch-the-chain': 'chillhop-coffee-shop.mp3',  // post 02
  'two-shots': 'lilis-dream.mp3',                 // post 04
  'beat-this-score': 'happy-funny-adventure.mp3', // post 05
  'spark-to-moon': 'lilis-dream.mp3',             // post 06 (make-queue.js)
  'float-up': 'chillhop-coffee-shop.mp3',         // post 07
  'choose-your-sky': 'light-adventure.mp3',       // post 09
  'daily-2026-12-16': 'happy-funny-adventure.mp3', // post 10
  moon: 'lilis-dream.mp3',
  close: 'chillhop-coffee-shop.mp3',
  which: 'light-adventure.mp3',
  'which-answer': 'happy-funny-adventure.mp3',
  lost: 'lilis-dream.mp3'
};

function duration(file) {
  const o = (() => { try { return execFileSync(R.ffmpeg, ['-hide_banner', '-i', file], { stdio: 'pipe' }).toString(); } catch (e) { return String(e.stderr); } })();
  const m = o.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
}

// first point where the next 4 s run at no less than 80% of the track's typical (median) level
function musicStart(track) {
  const pcm = execFileSync(R.ffmpeg, ['-v', 'error', '-i', track, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  const win = 4000, rms = [];
  for (let i = 0; i + win * 2 <= pcm.length; i += win * 2) {
    let s = 0; for (let j = 0; j < win; j++) { const v = pcm.readInt16LE(i + j * 2) / 32768; s += v * v; }
    rms.push(Math.sqrt(s / win));
  }
  const med = [...rms].sort((a, b) => a - b)[rms.length >> 1];
  for (let k = 0; k + 8 <= rms.length; k++) {
    const avg = rms.slice(k, k + 8).reduce((a, b) => a + b) / 8;
    if (avg >= .8 * med) return k * .5;
  }
  return 0;
}

function mix(name, trackName, start) {
  const video = path.join(R.OUT, name + '-nomusic.mp4'), track = path.join(MUSIC, trackName);
  const len = duration(video);
  if (start == null) start = musicStart(track);
  const fc = [
    `[1:a]atrim=start=${start},asetpts=PTS-STARTPTS,aresample=44100,loudnorm=I=-22:TP=-4,afade=t=in:d=0.3,afade=t=out:st=${(len - .8).toFixed(2)}:d=0.8[m]`,
    `[0:a]aresample=44100,asplit[s1][s2]`,
    `[m][s1]sidechaincompress=threshold=0.06:ratio=3:attack=10:release=300[md]`,
    `[md][s2]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5,aresample=44100[a]`
  ].join(';');
  const out = path.join(R.OUT, name + '-music.mp4');
  execFileSync(R.ffmpeg, ['-y', '-loglevel', 'error', '-i', video, '-i', track, '-filter_complex', fc,
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(len), '-movflags', '+faststart', out]);
  console.log(`${name}: ${trackName} from ${start}s -> ${out}`);
}

const [name, track, start] = process.argv.slice(2);
if (name) mix(name, track || PICKS[name], start != null ? +start : null);
else for (const [n, t] of Object.entries(PICKS)) mix(n, t, null);
