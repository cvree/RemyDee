# Remy Dee: The Lost Lexicon

An adventure game that teaches real medical terminology by making you **build**
it. Every term is assembled from its Greek and Latin parts — prefix, root,
suffix — and every word you build makes the road ahead survivable.

**Play it:** https://cvree.github.io/RemyDee/

## The loop

1. **Build** a term for a traveler who needs it.
2. **Forge** gear at the bench — a correct decode earns the good materials.
3. **Walk** the road: gather word-parts at speed and chain them into real terms.
4. **Unlock** the next pattern, the next page of the Lexicon, a bigger company.

Eight chapters teach 43 of the Lexicon's 78 terms. The other 35 are out along the
roads already walked, which can be walked again: the same people, one more word
each. There is also the Training Hall (four practice modes), a Daily Trial
that is the same twelve questions for everyone, and an Endless Road.

## Quizlet and Anki

**Play your Quizlet set** on the title takes a copied set (an Export, or the whole
page selected and copied) straight into the four mini games. See `docs/SET_PASS.md`.

The Training Hall's **Guest Scroll** brings in a Quizlet or Anki deck: pasted
from Quizlet's *Export*, as Anki's *Notes in Plain Text*, as any .txt/.tsv/.csv,
or live from a running Anki through the AnkiConnect add-on. The game reads every
card it can through its own verified parts. A word like *cardiomyopathy*, never
taught, becomes something to cut into cardi/o + my/o + -pathy. The rest play as
cards. A guest deck never enters the verified Lexicon.

The other direction works too. The verified Lexicon (everything, what you have
met, or your shaky parts) goes out as an Anki import file, as Quizlet import
text, or straight into Anki. See `docs/GUEST_PASS.md`.

Every term, part and definition in the game is real and verified. The school,
the gear and the story are fiction, and naming a term is never a diagnosis.

## Running it

It is one self-contained file. Open `RemyDee_TheLostLexicon.html` in a browser.

There is no build step and there are no assets: all art is CSS, inline SVG and
canvas, and all sound is procedural WebAudio. Four CDN libraries and a web font
are used when they load and are never required — the game is fully playable
offline. On the live site it can
be added to a phone's home screen and keeps an offline copy (`site/` holds the icons,
the link preview, the manifest and the offline worker; the game never needs them).

Progress is saved in `localStorage`, and Settings can save it to a backup file and
restore it in another browser; imported decks are kept under a separate
key, so starting over never deletes them.

Works with mouse, keyboard and touch. Motion, volume and difficulty are in
Settings, and the OS "reduce motion" preference is respected.

## Developing

```bash
npm install jsdom playwright
```

```bash
node syntaxcheck.js
```

```bash
for t in 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47; do node test$t.js | tail -1; done
```

```bash
node browsercheck.js
```

41 jsdom suites (1,829 assertions) cover behaviour; `browsercheck.js` measures
layout in real Chromium, which jsdom cannot see.

Pushing to `main` redeploys the site through `.github/workflows/pages.yml`. Pull
requests run every suite through `.github/workflows/test.yml`.

## Documentation

`docs/NORTH_STAR.md` is the design constitution. `docs/HANDOFF.md` is the full
history and the list of what is still open; the `*_PASS.md` files each record
one pass over the game and the reasoning behind it. `LEVEL_PASS.md` is the
most recent: every page filling the window and starting from the same corner.
