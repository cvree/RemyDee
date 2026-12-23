# The quick pass

The brief was: cut the delays, too much waste of time, fast fun learning.

The rule it leaves behind: **waiting is not teaching.** Time spent reading a
question or an explanation belongs to the player. Time spent watching the game
get ready belongs to nobody. So explanations stay as long as anyone wants them,
and everything else is short or can be cut short.

## What was measured

A bot played the first road in Chromium, answering instantly, with the forge's
hand-skill trials resolved for it. What is left is the game's own time. One run
of each build, so read these as sizes, not decimals.

| from opening the page | before | after |
|---|---|---|
| first word on screen | 3.1 s, 4 presses | 2.1 s, 2 presses |
| on the road | 23.2 s, 23 presses | 13.6 s, 19 presses |
| arrived | 70.3 s | 47.5 s |
| the next road's first word | 74.0 s, 60 presses | 49.0 s, 23 presses |

A person takes longer than this in both builds, because they read.

## 1. The next word is one press away

*Begin* leads to a short page and then the first word. The full opening tale is
folded under the buttons. The hub has one main button that walks to the next road,
and *Quick drill*, which opens the Hall inside a random round. The result page
offers the next road by name. The chapter brief is still on the map
(`openChapter`), it just no longer stands in the way (`startChapter`).

The first walk used to open with seven lesson cards. It opens with one, which
offers the other seven. The pause menu still has them all.

## 2. A pause can be cut short

`FX.beat(ms, fn)` is a pause that a click, Enter or Space ends early. It ignores
the press that started it, and it ignores presses on live controls. Right answers
move on quickly by themselves. Wrong answers hold long enough to read and say so:
*press anywhere to go on*.

## 3. The bench keeps up

- A wrong piece goes back to the tray by itself and the right ones stay.
- The number row places pieces and answers questions everywhere, Backspace takes
  one back, Enter stamps.
- Words built cleanly in a row are counted, and from the second pay a little ink.
- A pattern forged before gets shorter trials.
- Gear is handed out for the player. Who carries what never changed the road.
- The study before the road can be left at any point with what it earned.

## 4. The road

The squad walks faster (`ROAD_PACE` 1.8, was 1.55) and things to gather appear
sooner to match. After six seconds at a gate, once the player has settled on a
path, the squad strides out (`gateStride`). It never does so with Focus on or with
the relaxed setting. **This makes the road a little brisker, so if it ever feels
rushed, `ROAD_PACE` is the number to turn down.**

## 5. Found on the way

Seal Match drew definitions only from words the player had built, so somebody with
one word was dealt a board of one pair. It uses word parts until six are known.

## What is left

- The timings come from a bot. Nobody has yet watched a new player do this.
- The road is still most of a chapter's time, about 33 of those 49 seconds.
