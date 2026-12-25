/* THE LIVING WORD. Every term can be drawn from its own parts, every part it is
   built from changes the drawing, and the drawing never gives an answer away. */
const { boot, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const doc = window.document, $ = (q) => doc.querySelector(q), $$ = (q) => [...doc.querySelectorAll(q)];
  const E = window.__RD_ENG, D = window.__RD_DATA, SC = window.__RD_SCREENS, LIVE = window.__RD_LIVE;
  const { TERMS, PARTS, TRAVELERS, CHAPTERS } = D;
  const ids = Object.keys(TERMS), css = $$('style').map((s) => s.textContent).join('\n');
  const at = (id) => until(() => E.current() === id && $('#' + id).classList.contains('active'), 6000, id);

  console.log('\n1. every word can be drawn');
  const host = doc.createElement('div'); doc.body.appendChild(host);
  const draw = (id, o) => { host.innerHTML = LIVE.svg(id, o); return host.querySelector('svg.lv'); };
  assert(ids.every((id) => { const g = draw(id); return g && g.querySelector('.lv-org') && !/undefined|NaN/.test(host.innerHTML); }), 'all ' + ids.length + ' terms draw, with nothing missing from the ink');
  assert(ids.every((id) => draw(id).getAttribute('data-on') === TERMS[id].build.join(' ')), 'and each is told exactly the parts it is built from');
  assert(ids.every((id) => draw(id).getAttribute('aria-label') === TERMS[id].spell + ': ' + TERMS[id].def), 'and says in words what it shows');
  const uniq = ids.every((id) => { host.innerHTML = LIVE.svg(id) + LIVE.svg(id); const n = [...host.querySelectorAll('[id]')].map((e) => e.id); return new Set(n).size === n.length; });
  assert(uniq, 'two drawings on one page never share a gradient or a clip');

  console.log('\n2. every part speaks');
  const roots = Object.keys(PARTS).filter((p) => PARTS[p].kind === 'root' && ids.some((id) => TERMS[id].build.includes(p)));
  assert(roots.every((p) => LIVE.ORGANS[LIVE.ROOT[p]] || p === 'electr'), 'every root has something to be: ' + roots.filter((p) => !LIVE.ROOT[p]).join());
  /* -emia, -cyte and the two endings that only name the setting are said by the
     subject itself: a blood vessel, a cell. Everything else must add ink or a rule. */
  const saidBySubject = ['emia', 'cyte'];
  const mute = Object.keys(PARTS).filter((p) => PARTS[p].kind !== 'root' && ids.some((id) => TERMS[id].build.includes(p)))
    .filter((p) => !LIVE.FX_ART[p] && !css.includes(`[data-on~="${p}"]`) && !saidBySubject.includes(p));
  assert(!mute.length, 'every prefix and suffix does something to the picture: ' + mute.join());
  assert(Object.keys(LIVE.FX_ART).every((p) => css.includes(`.lv[data-on~="${p}"] .fx-${p}`)), 'and its ink only shows while that part is speaking');

  console.log('\n3. the living body holds the whole Lexicon');
  assert(ids.every((id) => LIVE.placesFor(id).length), 'every word lives somewhere on the figure');
  assert(LIVE.PLACES.every((p) => LIVE.wordsAt(p).length), 'and nowhere on the figure is without a word');
  assert(LIVE.atlas([]).awake.length === 0, 'it starts asleep');
  assert(LIVE.atlas(['carditis']).awake.join() === 'heart', 'one word wakes one organ');
  assert(LIVE.atlas(ids).awake.length === LIVE.PLACES.length, 'and all of them wake all of it');

  console.log('\n4. the card a word opens');
  E.setS(E.newGame()); E.applySettings();
  const S = () => E.S();
  const ch = CHAPTERS[1], P = E.partyFor(ch);
  E.setFlow({ chapter: ch, party: P, builders: P.builders, members: P.members, idx: 0, results: {}, forged: [], route: null });
  SC.openBuilder(); await at('s-build');
  const word = TRAVELERS[P.builders[0]].term, build = TERMS[word].build;
  const tile = (p) => $$('#tray .tile').find((t) => t.textContent.includes(PARTS[p].text));
  build.forEach((p) => tile(p).click());
  $('#build-check').click();
  await until(() => $('#reveal').classList.contains('show'), 5000, 'reveal');
  if (!$('#reveal-pretest').hidden) {
    assert(!$('#reveal-live svg') && !$('#reveal-break .tile'), 'while the word is still a question the picture stays away');
    $('.rp-opt').click();
  }
  await until(() => $('#reveal-live svg'), 3000, 'picture');
  assert($('#reveal-live svg').dataset.term === word, 'then the card shows the word that was built');
  assert(!!$('#reveal-continue').onclick && !$('#reveal-continue').disabled, 'and the way on is live before the picture has finished');
  await until(() => $('#reveal-live svg').getAttribute('data-on').split(' ').length === build.length, 4000, 'parts');
  assert(/wakes?/.test($('#reveal-wake').textContent), 'a first word says which part of the body it woke');
  const suf = $$('#reveal-break .tile').find((t) => t.dataset.kind !== 'root'), sp = suf.dataset.part;
  suf.click();
  assert(!$('#reveal-live svg').getAttribute('data-on').split(' ').includes(sp) && suf.getAttribute('aria-pressed') === 'false', 'tapping a piece takes its meaning out of the picture');
  suf.click();
  assert($('#reveal-live svg').getAttribute('data-on').split(' ').includes(sp) && suf.getAttribute('aria-pressed') === 'true', 'and tapping again puts it back');

  console.log('\n5. the hub and the Hall');
  $('#reveal').classList.remove('show');
  S().completedTerms = ['carditis', 'bradycardia', 'gastritis'];
  SC.showHub(); await at('s-hub');
  assert(/2 of 18 awake/.test($('#hub-body').textContent), 'the hub says how much of the body is awake');
  $('#hub-body').click(); await at('s-hall');
  await until(() => $('.body-side .lv'), 3000, 'body');
  assert(/heart/i.test($('.body-side h3').textContent), 'it opens on something that is awake');
  assert($$('.body-words .btn').map((b) => b.textContent).join() === 'carditis,bradycardia', 'and offers only the words the player has built');
  const seen = $('.body-side').textContent;
  assert(!ids.filter((w) => !S().completedTerms.includes(w)).some((w) => seen.includes(TERMS[w].spell)), 'without spelling one they have not');
  $$('.body-words .btn')[1].click();
  assert($('.body-side .lv').dataset.term === 'bradycardia', 'choosing a word plays it');
  const brain = $('.body-plate .la-at[data-at="brain"]');
  brain.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert(/brain/i.test($('.body-side h3').textContent) && !$('.body-side .lv'), 'a sleeping organ can be reached by keyboard, and stays asleep');

  console.log('\n6. motion reduced');
  doc.documentElement.dataset.motion = 'reduced';
  const pic = doc.createElement('div'); doc.body.appendChild(pic);
  LIVE.stage(pic, null, 'carditis');
  assert(pic.querySelector('svg').getAttribute('data-on') === 'cardi itis', 'the whole word is there at once');
  assert(/data-motion="reduced"\] \.lv \*\{animation:none/.test(css), 'and nothing in it moves');

  summary(errors);
})();
