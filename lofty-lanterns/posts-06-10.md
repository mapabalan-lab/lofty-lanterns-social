# Instagram posts 06 to 10 (from "Lofty Lanterns Instagram Handover", 1 Dec 2026)

Recorded from the real game (`lantern-rise.html`, the same build as the App Store version 1.1.1) by `tools/make-queue.js`, played by the bot. Music: the Pixabay tracks in `music/LICENSES.md`, mixed in by `add-music.js`. Every caption ends with:

    Play it in your browser: billbright.com.au/loftylanterns/try
    Free on iPhone, link in bio.

    #loftylanterns #puzzlegame #cozygames

| # | Post | File | On screen | Caption | Music |
|---|---|---|---|---|---|
| 06 | From spark to Moon (Reel, 14 s) | `reels/spark-to-moon-music.mp4` | "From a tiny spark to the Moon." + "Biggest so far: size N" → "The Moon!" | My favourite part is seeing how big the lanterns get. How far have you made it? | Lili's dream |
| 07 | Lanterns float up (Reel, 8 s) | `reels/float-up-music.mp4` | "What if a merge game went up?" | Aim, release and watch it float into place. It feels easy until the sky starts filling up. | Chillhop coffee shop |
| 08 | Your first merge (carousel, 3 images 4:5) | `carousels/08-first-merge-1.jpg`, `-2`, `-3` | "How to land your first merge"; 1 Slide to aim (the dotted path) / 2 Let go to launch / 3 Two matching lanterns become one bigger lantern | Slide to aim, release to launch, and watch two matching lanterns become one bigger lantern. | none (images) |
| 09 | Choose your sky (Reel, 10.4 s) | `reels/choose-your-sky-music.mp4` | "Which sky would you play in?" + Festival night / Sunrise / Deep sea / Snowfall (the same moment of one run in each) | Festival Night, Sunrise, Deep Sea or Snowfall? Which one would you pick? | Light adventure |
| 10 | Daily Run (Reel, 10 s) | `reels/daily-2026-12-16-music.mp4` | "Everyone gets the same lanterns today." + "Daily Run · 16 Dec" | Same lanterns, different decisions. Here's how today's Daily Run starts. | Happy funny adventure |

Notes:
- **06** is a real run (seed 1555) that reached the Moon after about 5.5 minutes of play, shown at 31x speed; the label follows the biggest lantern so far.
- **10 must post on 16 Dec (Sydney)**: it is that day's Daily Run (the brief's "here's how I started" is reworded because the run is played by a bot). For another day, re-record with `DAILY_DATE=yyyy-mm-dd node make-queue.js daily`, then `node add-music.js daily-yyyy-mm-dd happy-funny-adventure.mp3`.
- Skies other than Festival night are unlocked with sparks in the game; the caption doesn't say they're free.
- Proposed times (Sydney): 06 Fri 11 Dec 6 PM, 07 Sat 12 Dec 10 AM, 08 Mon 14 Dec 7 PM, 09 Tue 15 Dec 7 PM, 10 Wed 16 Dec 6 PM. Buffer's free plan holds 10 scheduled posts, so 07-10 go in as earlier posts go out.
