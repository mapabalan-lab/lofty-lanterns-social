// Rebuild Reels with only the game's own sounds (drops, merges, chimes) and no music, so a song from Instagram's
// music library can go on top in the Instagram app. Uses the saved <name>.sound.json; the picture is not re-recorded.
// Writes lofty-lanterns/reels/<name>-nomusic.mp4 next to the original (which is left as it is).
// usage: node no-music.js close which lost ...
const R = require('./make-reel.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');

const names = process.argv.slice(2).filter(a => !a.startsWith('-'));
if (!names.length) throw new Error('usage: node no-music.js <reel name> ...');
for (const name of names) {
  const mp4 = path.join(R.OUT, name + '.mp4');
  const snd = JSON.parse(fs.readFileSync(path.join(R.OUT, name + '.sound.json'), 'utf8'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nomusic-'));
  const wav = path.join(tmp, 'audio.wav');
  fs.writeFileSync(wav, R.renderAudio(snd.events, snd.seconds, snd.gameEnd ?? snd.seconds, { music: 0, sfx: 1 }));
  const out = path.join(R.OUT, name + '-nomusic.mp4');
  // a little below full level, so the song added in Instagram has room
  execFileSync(R.ffmpeg, ['-y', '-loglevel', 'error', '-i', mp4, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-af', 'volume=0.7', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', '-movflags', '+faststart', out]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('game sounds only:', out);
}
