# Instagram posts 01 to 03 (from "Lofty Lanterns Instagram Handover", 1 Dec 2026)

All footage is recorded from the browser demo itself (`tools/make-challenge.js`), so the board, red line and lanterns in the posts are exactly what someone gets when they tap through. The demo gives every phone the same board and the same lanterns in the same order, five launches, a launches-left counter, and the final score once the last shot settles.

Demo: https://billbright.com.au/loftylanterns/try/ · App Store: https://apps.apple.com/app/id6833119698 (opens the local store; the brief's /gb/ link is the same app)

## 01 Save the sky (Reel and Story)

- **Files:** `reels/save-the-sky-music.mp4` (Reel, 9.8 s), `stories/save-the-sky-story.mp4` (Story: the same clip at 82% with clear space below for the sticker)
- **What happens:** the crowded board with the red line and the countdown (0-3.2 s), one real launch on the right, a 20-merge chain that clears the line ("Saved!"), then the end line.
- **On screen:** "Can you save this sky in five launches?" → "Your turn. Five launches on the same board."
- **Music:** Light adventure (331music, Pixabay) under the game sounds.
- **Caption:** The sky's almost full. You get five launches to save it. Where would you aim first? Try the same board from my Story.
- **Story link sticker:** Play this board → `https://billbright.com.au/loftylanterns/try/?utm_source=instagram&utm_medium=story&utm_campaign=five_launches&utm_content=01_save_the_sky`

## 02 Watch the chain (Reel and Story)

- **Files:** `reels/watch-the-chain-music.mp4` (Reel, 6.3 s), `stories/watch-the-chain-story.mp4`
- **What happens:** starts as the launched lantern touches its match; the whole chain (20 merges) at real speed; end line.
- **On screen:** "How many merges can one launch start?" → "Can you set up a bigger chain?"
- **Music:** Chillhop jazz coffee shop (alex-morgan, Pixabay).
- **Caption:** One launch started this chain. Can you pull off a bigger one? You get five launches on the same board. Try it from my Story.
- **Story link sticker:** Try a chain merge → `https://billbright.com.au/loftylanterns/try/?utm_source=instagram&utm_medium=story&utm_campaign=five_launches&utm_content=02_watch_the_chain`

## 03 Pick your shot (two Story slides)

- **Slide 1:** `stories/03-pick-your-shot-1.jpg` (or `.mp4`, 6 s with Lili's dream). The board before launch, "Where would you aim?", aim lines marked **Left gap** (x 24: 17 merges, line clear) and **Right gap** (x 360: 20 merges, line clear). Both are real, playable shots. **Add in Instagram:** poll sticker "Where would you aim?" with options "Left gap" / "Right gap", in the clear space under the board.
- **Slide 2:** `stories/03-pick-your-shot-2.jpg` (or `.mp4`, 6 s with Happy funny adventure). Same board, "Try the shot you voted for. You get five launches." **Add in Instagram:** link sticker "Test your shot" → `https://billbright.com.au/loftylanterns/try/?utm_source=instagram&utm_medium=story&utm_campaign=five_launches&utm_content=03_pick_your_shot`

## 04 Two different shots (Reel)

- **File:** `reels/two-shots-music.mp4` (11.8 s). Same board twice: Shot 1 (x 148) misses its match and leaves a lantern under the line with the countdown running; Shot 2 (the right edge) lands the 20-merge chain. Labels: "Shot 1: missed its match" (red), "Shot 2: landed" (green).
- **On screen:** "Same board. Two very different shots."
- **Music:** Lili's dream (alban_gogh, Pixabay).
- **Caption:** The second angle worked better. Which one would you have tried?

## 05 Beat this score (Reel and Story)

- **Files:** `reels/beat-this-score-music.mp4` (11.6 s), `stories/beat-this-score-story.mp4`. A whole five-launch round on the challenge board, ending on the demo's real end card: "Sky saved!", **Your score: 3,084**.
- **On screen:** "Can you beat this score in five launches?" (the brief said "my score"; changed because the round is played by a bot, and the posts never claim a person played)
- **Music:** Happy funny adventure (bombinsound, Pixabay).
- **Caption:** This round scored 3,084. Try the board from my Story and reply with yours.
- **Story link sticker:** Play this board → `https://billbright.com.au/loftylanterns/try/?utm_source=instagram&utm_medium=story&utm_campaign=five_launches&utm_content=05_beat_this_score`

## Every caption also gets

    Play it in your browser: billbright.com.au/loftylanterns/try
    Free on iPhone, link in bio.

    #loftylanterns #puzzlegame #cozygames

(Instagram doesn't make caption links tappable; the Story stickers are the tappable route.)

## Wording to watch in the later briefs (06-20)

The Reels are played by a bot, so first-person claims of play stay out: 10 "Here's how I started today's Daily Run", 17 "First try, I…", 19/20 "my" scores. Rephrase those as "this run" / "this round" when they're made.

## Placing the stickers

In each Story put the sticker in the dark space under the board, above the reply bar; the red line, lanterns and text stay clear. The Story versions already leave that space, so no scaling is needed in the app.

## Measuring

- The website has **no analytics**, so the demo can't count visits, starts, completions, replays or Get the game taps yet. What there is: Instagram's own link-sticker taps per Story (Story insights), and the `utm_content` label per Story in each link.
- App Store Connect campaign links need the provider token (`pt`). Once it's set in `STORE_PT` in the game repo's `tools/make-playable.js` (and the site redeployed), Get the game passes the Story's label as the campaign, so first-time downloads show per Story in App Store Connect.
