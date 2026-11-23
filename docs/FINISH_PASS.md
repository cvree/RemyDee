# The finishing pass

Every earlier pass added something or reshaped something. This one tried to
break what was there, measured what it cost, and fixed what gave way. It is the
"never audited" list from the handoff, plus what a profiler and a fuzzer found
once someone went looking. `test43.js` covers all of it.

## 1. What the frame was paying for

Measured in real Chromium at 1440x900, median frame time:

| Screen                              | Before  | After   |
|-------------------------------------|---------|---------|
| The road, live                      | 16.7ms  | 16.7ms  |
| The road under a card (pause, school, chorus, question) | 50ms | 16.7ms |
| Settings over the hub               | 83ms    | 16.7ms  |
| The Lexicon over the hub            | 83ms    | 16.7ms  |

Both regressions were the same mistake made twice: **a backdrop blur over
something that never stops moving.** Every card on the road blurs the road, and
the road went on repainting sixty times a second while paused — a still picture,
re-blurred every frame. Every modal blurs the screen it opens over, and the
motes, lanterns, mist, parallax and fox kept moving underneath it.

- `tick()` paints the frame a card opens on and then leaves the canvas alone
  until the card goes (`M._veiled`). The simulation still ticks; only the paint
  stops. A resize clears the flag, because a resized canvas is a blank one.
- Under a `.modal.show` the backdrop's CSS animations pause (`:has()`, a
  nicety where missing) and the parallax loop skips its writes. Paints over two
  seconds of Settings: 41 → 3.

The title and hub still measure slow in *headless* Chromium. They are not: a
trace shows almost no paint or raster work there — it is the software
compositor drawing fifteen layers, which a GPU does for free. Don't chase it
without a trace that says otherwise.

## 2. The save, attacked

A fuzzer set every field of a save to null, a string, a number, an object, an
array and a boolean in turn, loaded it the way Continue does, and walked the hub
and the Lexicon. Eight loads crashed — `servedChapterIds` or `completedTerms`
as anything but an array threw inside the hub's own transition and left a black
frame, and clearing site data was the only way out, which is also deleting the
campaign. Others did not crash and were worse: `"ch1"` as a string made every
`.includes("ch1")` true.

- **`conformSave()`** runs last in `migrate()`. Every field the current schema
  knows is held to the type of its default, recursively through record-shaped
  objects. A bad field costs that field; the rest of the save is kept. A null
  default means "anything goes". Unknown fields are left alone, because a newer
  build may have written them. `chapter` and `pages` are clamped to real ranges.
- **A restore point.** A save cut off mid-write would not parse, read as "no
  save", and the first autosave of the fresh game overwrote the damaged bytes.
  Each successful load now copies the raw save to `…_bak` (once a session, so it
  costs nothing on the road), and a main save that will not parse loads that
  instead. Starting over clears both.
- **A refused write is said out loud.** A private window or full storage made
  every write fail in silence; a player could lose an evening without being
  told. The first failure says so, once; the first success after it says the
  warning is over. The fix needed `toast` imported into the engine block —
  `window.toast` there is the `#toast` *element*, by named access, and calling
  it threw into the swallowing `catch`. The new test caught that.

## 3. Nothing may accumulate

Cycling hub → Hall → road → hub and counting what was left bound:

- **The road** added nine window listeners per road and released them only from
  the five exits that called `M._unbind`. Those are every exit the game offers
  today, but any other route off the road stranded a full set — and a stranded
  set acts on the *current* road through the shared `M`; `useAbility` has no
  cooldown, so each spends a charge per keypress. The previous set is now
  released before a new one binds, and the set rides the screen's disposables.
- **The Hall** never called the old mode's `A.cleanup` when `startMode`
  installed the next one, so the old session's timers kept firing into the new
  one. That was the intermittent `test36` failure every handoff warned about —
  12 runs out of 12 green now. Leaving the Hall screen by any route ends the
  live mode too.

## 4. The phone

- A road card taller than the screen was centred by pushing its top above the
  frame, where no scroll reaches: the road school opened on a phone with its own
  title missing. Overlays scroll and their cards use auto margins.
- The hub fox wore a pointer cursor with nothing bound to it and ate the taps
  meant for the card scrolling underneath. It is `pointer-events:none` now,
  smaller on a phone, and the hub leaves room at the foot of the scroll.
- The campaign map scrolls sideways on a phone and always opened on the
  Prologue, so from Chapter Five on the player's own position was off-screen. It
  opens centred on the current chapter.

And the goal-pole omega stopped asking for `"Noto Serif SC"`.
