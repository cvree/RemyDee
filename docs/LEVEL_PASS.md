# The level pass

A screenshot of the opening story, taken in an ordinary desktop browser, showed
one page disagreeing with itself. The faults on it turned out to be on others too.

- **The game is the window.** The 16:9 letterbox put black bands on any window of
  another shape, which is nearly every browser window. The road had already learned
  to size its canvas to the box it is given, so nothing needed the bands.
- **A bar is a footer or it is just buttons.** The sticky bar on the story and the
  result page is painted only when the page scrolls (`watchBar`, `.pinned`), and
  then it runs the full width to the bottom edge. The tale now sits above it.
- **The drop cap belongs to its sentence.** The line it opens is left-aligned.
- **One left edge, one top edge.** Every page that opens with a heading starts at
  the same corner. The surfaces a round is played on stay centred on purpose.
- **The workbench was clipped.** `min-height:100%` counted the top bar twice, and a
  later rule undid `safe center`. On a phone the traveler's name was under the bar
  and the seal was cut off by the bottom of the screen, with no way to scroll to it.

jsdom has no layout, so all of this is guarded by section 5 of `browsercheck.js`,
at 1919x1195, 1366x640 and 390x844. CI runs the jsdom suites only: run
`node browsercheck.js` by hand after touching the stylesheet.
