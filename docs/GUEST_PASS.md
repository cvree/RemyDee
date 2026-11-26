# The Guest Pass: Quizlet and Anki, in and out

## The brief

> "Quizlet integration. Allow for Quizlet integration or Anki so that it has
> access to the large volume."

The corpus is small on purpose: 85 parts and 78 terms, every one of them
checked. The decks players already study from are the opposite: thousands of
cards, written by strangers, checked by nobody. Pouring the second into the
first would have given the game volume and lost the one thing North Star rule 7
promises (*every term is real and verified*). So this pass lets the two meet
without either one pretending to be the other.

## 1. What the game can actually reach

- **Quizlet has no public API any more.** What it does have is *Export*, which
  hands over plain text ("Tab between term and definition, New line between
  cards", with custom marks if the player picks them), and *Import*, which takes
  the same shape back. Both directions go through that text.
- **Anki** writes *Notes in Plain Text*. Since 2.1.55 the file carries its own
  settings as `#separator:`, `#html:`, `#notetype column:` and so on. Fields can
  hold HTML, cloze deletions and `[sound:]` tags, and a field with a line break
  in it is quoted. Its import reads the same format, `#deck:` header included.
- **AnkiConnect** (add-on 2055492159) serves Anki on `127.0.0.1:8765` while Anki
  is open. `requestPermission` is the one action it accepts from any origin.
  Anki pops a dialog and the player clicks yes there, so nobody edits a config
  file. Chrome and Firefox let an https page reach 127.0.0.1. Safari does not,
  and the error message says so and points at the file export.
- **An `.apkg` is not read.** It is a zip around a SQLite database, and since
  2.1.50 that database is also zstd-compressed by default. Reading one would
  mean shipping a SQLite reader and a zstd decoder inside a file that has no
  assets. The file door recognises an `.apkg` and says how to export it as text
  instead. *Anki, live* covers the same need with no export step at all.

## 2. The Lexicon reads a guest word

Every imported card is sorted into one of four kinds, worked out fresh each
time rather than stored, so a part added to the corpus later reclassifies old
decks for free:

| | | |
|---|---|---|
| **Reads in full** | the word is spelled exactly by verified parts | `cardiomyopathy` = cardi/o + my/o + -pathy |
| **A part it knows** | the card *is* a part, in any notation decks use | `cardi/o`, `cardio`, `-itis`, `hypo-` |
| **Partly read** | only its ends are parts the Lexicon can vouch for | `thrombocytopenia` = thromb/o … -penia |
| **Not in the Lexicon** | everything else: abbreviations, phrases | `CHF`, `NPO`, `acute renal failure` |

**The search proposes and `wordOf` decides.** A depth-first search tries every
way the parts could spell the word (prefixes, then roots, then at most one
suffix, with bare, combining-vowel and fused-vowel forms of each). A reading is
kept only if joining its pieces with the game's own two spelling clauses gives
the word back letter for letter. So the Lexicon cannot read a guest word in a
way it would never write one. The search alone, with the corpus shortcut off,
recovers the verified build of all 78 corpus terms, and `test44` holds that.

**Partial readings trust only the ends.** A prefix at the start (three letters
or more), roots chained from there (with the combining vowel, four letters or
more for the first), and a suffix at the end (three letters or more). A part
found in the middle of a word it does not belong to would teach something false.
Two-letter suffixes are never guessed at, and neither is `-ant`, which ends
*pregnant* and *infant*. Even so, the end of a word does not always mean what
it means elsewhere (glaucoma is not a tumour), so every partial reading carries
a line telling the player to check it against their card.

## 3. The Guest Scroll

The Training Hall's fifth door is a full-width strip under the square of four.
It is the player's own deck, not another mode of the game's vocabulary, and the
square stays a square. Its instruction is four words like the others: *Bring
Quizlet or Anki.*

**The shelf** holds up to twelve decks. Each shows a bar and one sentence of
what the Lexicon made of it (*reads 6 in full (50%) and knows 2 as parts*), with
Play, Look inside and a two-tap Remove. **Look inside** lists every card with its
reading, filterable by kind, and has a *Swap sides* for a deck exported
definition-first that the shape heuristic did not catch.

**Bring a deck in** has three doors: paste, a `.txt/.tsv/.csv` file, or *Anki,
live*. The paste box counts cards and readable words as the player types. The
separator is worked out from the text (tab, " - ", semicolon, comma, colon, or
Quizlet's one-line custom card mark) and can be forced. A deck whose fronts are
mostly phrases and backs mostly a word or two is turned term-first.

**Take the Lexicon out** sends the verified corpus (every term with its
breakdown and combining-vowel note, every part with its fact) to *Everything*,
*What I've met* or *Shaky parts*. It goes out as an Anki import file, as Quizlet
import text (copied and saved), or straight into Anki under `Remy Dee::Lexicon`.
AnkiConnect is asked `canAddNotes` first and sent only what it can take, because
newer versions refuse a whole batch over one duplicate. Sending twice adds
nothing and says so.

## 4. Playing a guest deck

Ten cards, weighted toward what the Lexicon reads and what the player has
missed. Two shapes of round, both under five words:

- **CUT** (*Cut it into its pieces.*) applies to a word that reads in full. Its
  letters lie on the forge's anvil, and the player taps every seam. A cut
  through a piece names the piece it fell inside and records the miss against
  that part. This is the transfer promise played straight: a word the player
  was never taught, broken on parts they were. Words whose junction vowels fuse
  are never cut, for the same reason the Rune Forge's BREAK refuses them.
- **READ** (*What does it mean?*) works for any card. The player picks its own
  definition from the deck's others. Wrong answers come from the same deck, the
  same kind of card where possible, and never two that say the same thing.

The reveal after either one names each piece in the Lexicon's own notation
(`cardi/o`, not the `CARDI` left in the word, and never `TIS` for a fused
`-itis`), then the player's card, labelled *Your card*. A footer on every round
says it once: *Pieces from the Lexicon · definitions from your deck.*

**Where the answers go.** A readable card is the game's own parts in a new
arrangement, so those parts go to the mastery model like any other answer. A
card the parts cannot read belongs to the player alone, and moves only that
card's own tally. No guest word ever enters the corpus, the Lexicon, the
campaign or the Daily Trial.

## 5. What it guards against

- **Imported text is untrusted.** It is cleaned to plain text on the way in and
  set with `textContent` on every way out. `test44` imports a deck carrying
  `<img onerror>` and `<script>`, then lists it, looks inside and plays it, and
  asserts that no element was created and nothing ran.
- **The shelf has its own key** (`remydee_lost_lexicon_decks_v1`), apart from
  the save. A deck is the player's material, not their progress: *Start over*
  must not throw away a 2,000-card import, and a deck that size would otherwise
  be re-serialised by every autosave on the road. A torn shelf costs the torn
  deck or card, never the shelf or the page. A refused write is said out loud
  once, as the save already does.
- **Limits:** 5,000 cards a deck, 12 decks, a 4 MB file.

`test44` is 110 assertions over all of it.

## What is left

- An `.apkg` reader, if it ever becomes worth ~1 MB of SQLite and zstd.
- Multi-word cards are not read word by word. `acute renal failure` contains a
  word that reads in full (*renal*), and the card is still listed as not read.
- Guest scores land in the Hall of Records beside the game's own modes. They are
  not comparable across decks, and the records screen does not say so.
