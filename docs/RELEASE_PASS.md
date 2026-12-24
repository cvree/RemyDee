# The release pass

The brief was four words: make this a finished project. So the question was not
what could be added, but what a player would run into that is not finished.

## 1. Thirty-five words nobody asked for

The Lexicon has 78 terms. The campaign's travelers ask for 43. The other 35, with
parts such as `brady-`, `tachy-`, `ren/o` and `-cyte`, were only ever seen as wrong
answers, and *The Lexicon Restored* (build every term) could not be earned.

A recovered road can now be walked again. `RETURNS` gives each chapter the people
who come back with one more word. An entry borrows its traveler whole and changes
only the term, the tier and the asking. `partyFor` fields them once the chapter is
served, so the bench, the Vigil and the road needed no changes. When a road has no
scattered words left it is a review: the three words along it held least well.

The last word home earns a second ending, once (`S.whole`).

## 2. A finished game had no way forward

The ending's only button led to the title. The hub of a finished save had no main
button and eight full-size cards for roads that could not be entered. Both now lead
to the next road worth walking, and recovered roads are a short list.

## 3. A journey could be lost

- *Begin* sat above *Continue* and replaced the save on one press. *Reset* did too.
  Both ask first, and the safe answer is the loud button (`ask`).
- Everything lived in one browser. Settings can save a backup file and restore it,
  through the same checks as any stored save.
- Two tabs overwrote each other. The older one now stops writing and says so.

## 4. The site

`site/` is copied beside the page on deploy: icons, a link preview, a manifest and
`sw.js`. The worker asks the network first, so a release still reaches players the
next time they open the game, and answers from its copy when there is no connection.

## 5. Found on the way

- The ending's title could break inside a word: "Lexic / on" on a phone.
- The ending scrolled off its own backdrop on a phone.
- The bench's painted scene stopped short of the right edge on a wide screen.
- The bench's scout report, road code and footnote were dark ink on a dark panel.
- The first question in the game could be about a root nobody had shown yet. On the
  first road it is about the word just built.

## How it was checked

`test47` guards all of it. A bot also played the real page in Chromium from Begin
through all eight chapters, the final boss and on to the second walks, on a phone
and a desktop size, with no page errors. It answered from the game's own data, had
the hand-skill trials resolved for it, was kept from running out of stamina and was
moved along each road, so it proves the path and not the difficulty.

## What is left

- No person has been watched playing this from start to finish.
- Install, offline play and the backup's share sheet have not been tried on a real
  iPhone. An installed copy there keeps its own storage, which is why Settings says
  to carry a backup across.
