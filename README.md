# Lofty Lanterns social media

Public files for Lofty Lanterns posts (Buffer needs public addresses), plus the tools that make them.

- `lofty-lanterns/` – still images (4:5 crops of the App Store screenshots, event art)
- `lofty-lanterns/reels/` – Reels (1080x1920 MP4) and their `*.sound.json` (logged game sounds, for re-mixing)
- `tools/` – the Reel recorder

Use a file in a post as `https://raw.githubusercontent.com/mapabalan-lab/lofty-lanterns-social/main/<path>`.

## Making Reels

Needs Microsoft Edge and Node. Once: `cd tools` then `npm install` (on this PC prefix npm with `$env:NODE_USE_SYSTEM_CA='1'; $env:npm_config_cache='C:\Users\mapab\.npm-cache-eas';` because of Norton).

```
node make-reel.js combo|combo2|daily|moon     # calm gameplay Reels (round 1)
node make-reels-v2.js close|which|lost        # tension Reels (round 2); which also writes which-answer
node make-reel.js <name> --audio              # rebuild only the sound of a round-1 Reel
node no-music.js <name> ...                   # any Reel again with game sounds only: reels/<name>-nomusic.mp4
node make-challenge.js save|chain|poll|story  # posts 01-03 (five-launch challenge), recorded from the browser demo
node add-music.js [name [track.mp3 [start]]]  # put a licensed track (music/, see LICENSES.md) under a Reel
```

Posts 01-03 (captions, sticker text, tracking links): `lofty-lanterns/posts-01-03.md`. They are recorded from the game repo's `dist/playable/try-preview.html` (run `node tools/make-playable.js` there first), so the footage is the same board the demo gives every visitor.

**Music (since 1 Dec 2026):** the music bed written in code wasn't good enough, so Reels now go out with the game's own sounds only and a song from **Instagram's music library** is added in the Instagram app. All recorders leave the music out unless given `--music`. Because Buffer can't add Instagram music, schedule these Reels in Buffer as **reminders** (`schedulingType: notification`): at the time, Buffer notifies the phone, you open the Reel in Instagram, tap the music button, pick a song, and post.

How it works:
1. The game file (`C:/Users/mapab/Latern Rise/lantern-rise.html`, or `GAME_HTML`) is loaded in headless Edge with a small hook that exposes game state and logs every sound effect.
2. `Math.random` is seeded and animation frames only advance when the recorder says so, so any run can be replayed exactly.
3. A bot (from the game's tuning harness) plays like a person: uneven pauses, now and then a long think, aim that sometimes overshoots and is pulled back.
4. The recorder plays many seeds fast to find the moment it wants (biggest chain, a near-miss over the danger line, a game over), then replays that run frame by frame and screenshots it at 1080x1920.
5. A gentle camera zooms a little on the lantern pile and punches in on each merge of a chain (round 2).
6. Sound: the game's own merge, drop and game-over sounds rebuilt from its recipe, Nothing is sampled or licensed. (With `--music`, also a lo-fi bed written in code: E major, 84 bpm, electric piano, pad, bass, soft drums, tape hiss.)
7. ffmpeg (from `ffmpeg-static`) encodes H.264 + AAC with fast start, ready for Instagram.

Rules: captions say only what is true, and the Reels are played by a bot, so posts never claim a person played. On-screen text is plain white on a dark box. Instagram library music can't be added through Buffer.

Run without phone emulation: with `isMobile` the game page lays out 980 px wide and the field shrinks.
