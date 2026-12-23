# The set pass: from a Quizlet set to a game in one paste

The brief: make bringing in a Quizlet set seamless, and make it easy to go from
there into the game, especially the mini games.

## What was in the way

- The door was the fifth card in the Training Hall. Behind it were a name field,
  a text box, a separator choice, a button, a shelf row, and another button.
- What came out of it was one quiz. None of the four mini games used the set.
- The only instructions were for Quizlet's Export, which Quizlet offers only on
  its website and only to the person who made the set
  ([Quizlet help](https://help.quizlet.com/hc/en-au/articles/360034345672-Exporting-your-sets)).
  Most sets a player studies from are somebody else's.

## 1. One paste

**Play your Quizlet set** is on the title and the hub. With no set yet it opens
the paste box, and *Paste and play* reads the clipboard. Pasting into the box
does the same with no button. So does pasting on the title, hub or Hall menu,
when the text is plainly a set. Every import ends at the four games with the set
in play. It names itself (*gastritis + 23 more*), and can be renamed under *Look
inside*. The same set twice is one set.

**A copied page is read as well as an export**: Select All and Copy on the set's
page. `pageRows` takes what follows "Terms in this set (24)", drops the page's
buttons and headings, and pairs the lines. Where the clipboard carries markup,
`pageHTMLRows` uses it, so a definition with a line break in it stays one
definition. If the lines do not come to two a card, the import says so. The first
and last card are always shown, because a slipped pairing is wrong at the end.

**A link is answered, not opened.** There is no public Quizlet API and this page
has no server to fetch with. The message says what to copy instead.

## 2. Four games on the player's own words

`source()` in the deck block is the only thing the games see: a card to ask
about, wrong answers that are really wrong, and somewhere to write the result.
The row above the games says whose words are in play and switches back to the
Lexicon in one press.

| | on a set |
|---|---|
| Reed Slice | the definition above, terms on tablets cut to fit them |
| Seal Match | six of the set's cards; the full text of a turned seal is read out below |
| Rune Forge | real parts where the Lexicon reads the word; otherwise a phrase from its words, a plain word from runs of letters |
| Spirit Trial | term to meaning and meaning to term, with a fuse as long as the reading |

Letter pieces are never given a meaning, because nobody checked one. A definition
that contains its own term has it blanked. *Next game* on the end card goes
straight to a different one. A set with fewer than three buildable words closes
the forge and leaves the other three.

**Scores stay with the set.** A best on somebody's ten cards is not comparable
with one on the Lexicon, so it never reaches the Hall of Records.

## 3. Found on the way

- Reed Slice drew on a fixed 760x620 board stretched to the screen, so on a phone
  every seal was squeezed to half its width. The board takes the screen's shape.
- On a laptop, a player with a save had *Training Hall* under the legal note.

`test46` guards all of it.

## What is left

- The page reader was built from descriptions of Quizlet's page and tested on a
  copy made to look like it. Quizlet refuses automated visits, so it has not been
  run on the live page. If a button's name turns up as a card, add it to
  `PAGE_NOISE`.
- Quizlet may show only part of a long set until it is scrolled or expanded. What
  is not on the page is not copied.
