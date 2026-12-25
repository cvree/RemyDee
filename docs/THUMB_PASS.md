# The thumb pass

The game was played at phone size to see what a player on one runs into. Five
things were unfair or in the way, and all five are here.

- **The seal was below the fold.** On the first word of the game, *Stamp the seal*
  sat under the bottom of an iPhone's screen. The buttons and their verdict are now
  one footer (`.build-foot`) that stays on screen, and a wrong answer scrolls the
  page just enough that the verdict never covers the pieces.
- **Banners played over questions.** A streak banner could land on the question it
  had nothing to do with. Opening a card clears the one that is up, and whatever the
  answer earns plays when the card closes (`crestHeld`).
- **Pronounce gave the answer.** It spoke the finished word before a piece was
  placed, and the seal still said *unaided*. It now reads what the pieces on the
  table spell, always in English, whatever language the phone is set to.
- **A phone saw a third of the road.** The road was drawn at one scale everywhere,
  so a narrow screen had far less warning. `roadScale` draws it closer together
  below 1000px of canvas; an iPhone sees 1.8 times as far as it did. A desk sees
  what it always did. **If a phone road feels crowded, `VIS_LEAST` is the number to
  turn up.**
- **Lanterns hung behind the text.** They hang in the two margins now, and not at
  all on a page too narrow to have margins. Surge also stopped naming a space bar on
  a touch screen.

`test49` and section 6 of `browsercheck.js` guard it.

## What is left

- This was a phone-sized browser, not a phone. Nobody has walked the closer road
  with a thumb.
- Reviews still count roads walked and not days.
