/* THE THUMB PASS. The road is as long on a phone, nothing covers a question, and
   the word is not said aloud before it is built. The parts of this that need a
   layout are in section 6 of browsercheck.js. */
const { boot, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const doc = window.document, $ = (q) => doc.querySelector(q), $$ = (q) => [...doc.querySelectorAll(q)];
  const E = window.__RD_ENG, D = window.__RD_DATA, SC = window.__RD_SCREENS, MI = window.__RD_MISSION;
  const at = (id) => until(() => E.current() === id && $('#' + id).classList.contains('active'), 6000, id);
  const said = [];
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  window.speechSynthesis = { cancel() {}, speak(u) { said.push(u); } };

  console.log('\n1. Pronounce reads the assembly, not the answer');
  E.setS(E.newGame()); E.applySettings();
  SC.startChapter(D.CHAPTERS[0]); await at('s-build');
  await until(() => $$('#tray .tile').length, 3000, 'tray');
  const need = SC._builderState().needed, word = D.TERMS[SC._builderState().term].spell;
  $('#build-pron').click();
  assert(said.length === 0, 'with nothing placed it says nothing');
  SC._builderState().placed = need.slice(0, 1); $('#build-pron').click();
  assert(said.length === 1 && said[0].text !== word, 'with one piece placed it says that piece: ' + (said[0] || {}).text);
  SC._builderState().placed = need.slice(); $('#build-pron').click();
  assert(said[1].text === word, 'with the whole word placed it says the word: ' + said[1].text);
  assert(said.every((u) => u.lang === 'en-US'), 'and always in the language the words are taught in');

  console.log('\n2. the verdict sits with the button');
  const foot = $('#build-foot');
  assert(foot.contains($('#build-check')) && foot.contains($('#build-feedback')), 'the seal and what it says share one footer');

  console.log('\n3. nothing plays over a question');
  const f = E.getFlow();
  f.builders.forEach((id) => { f.results[id] = { accuracy: 1, attempts: 1, supportUsed: 0, solved: true, term: D.TRAVELERS[id].term }; });
  MI.runMission(); await at('s-mission'); await until(() => MI._state(), 4000, 'road');
  const box = $('#mini-challenge'), showing = () => $('#road-crest').classList.contains('show');
  MI._clearCrest(); MI._crest('a', 'BEFORE', '');
  assert(showing(), 'a banner plays on an open road');
  MI._challenge();
  assert(box.classList.contains('show') && !showing() && MI._crestNode().queued === 0, 'a question clears the one that was up');
  MI._crest('a', 'DURING', '');
  assert(!showing() && MI._crestNode().queued === 1, 'one earned while it is up waits');
  const right = MI._challengeAnswer();
  $$('#mini-opts .btn').find((b) => b.textContent === right).click();
  assert(!showing(), 'and still waits while the explanation is being read');
  if (box.classList.contains('show') && $('#mini-go').classList.contains('show')) $('#mini-go').click();
  await until(() => !box.classList.contains('show'), 4000, 'card closed');
  assert(showing(), 'then plays once the card has gone');

  console.log('\n4. how far ahead a road can be seen');
  const ahead = (w) => w * 0.7 / MI._roadScale(w);
  assert(MI._roadScale(1152) === 2600 && MI._roadScale(1920) === 2600, 'a desk sees the road it always did');
  assert(ahead(423) > 1.7 * (423 * 0.7 / 2600), 'a phone sees well over half as far again as it did');
  let steady = true; for (let w = 320; w < 1900; w += 10) if (ahead(w + 10) < ahead(w) - 1e-9) steady = false;
  assert(steady, 'and a wider window never sees less');

  summary(errors);
})();
