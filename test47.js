/* THE RELEASE PASS. Every word in the Lexicon can be reached, a finished game
   still has a way on, and nothing a player earned can be lost to one press, a
   second tab or a new phone. */
const { boot, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const doc = window.document, $ = (q) => doc.querySelector(q), $$ = (q) => [...doc.querySelectorAll(q)];
  const E = window.__RD_ENG, D = window.__RD_DATA, SC = window.__RD_SCREENS, MI = window.__RD_MISSION;
  const { TERMS, TRAVELERS, CHAPTERS, RETURNS } = D;
  const at = (id) => until(() => E.current() === id && $('#' + id).classList.contains('active'), 6000, id);
  const all = Object.keys(TERMS);

  console.log('\n1. every term in the Lexicon is asked for by somebody');
  const story = new Set(CHAPTERS.flatMap((c) => c.builders).map((id) => TRAVELERS[id].term));
  const back = Object.values(RETURNS).flat();
  const asked = back.map((id) => TRAVELERS[id].term);
  assert(all.every((t) => story.has(t) || asked.includes(t)), 'the story and the second walks cover all ' + all.length);
  assert(asked.every((t) => TERMS[t] && !story.has(t)) && new Set(asked).size === asked.length, 'and no second walk repeats a word');
  assert(CHAPTERS.every((c) => (RETURNS[c.id] || []).length), 'every road has something to come back for');
  assert(CHAPTERS.every((c) => RETURNS[c.id].every((id) => c.members.includes(TRAVELERS[id].from))), 'and it is asked by somebody who walked it');
  assert(CHAPTERS.every((c) => { const w = RETURNS[c.id].map((id) => TRAVELERS[id].from); return new Set(w).size === w.length; }),
    'nobody asks twice in one company');
  const leaks = back.filter((id) => { const t = TRAVELERS[id], T = TERMS[t.term], c = t.clue.toLowerCase();
    return c.includes(T.spell) || c.includes(T.def.toLowerCase()); });
  assert(!leaks.length, 'no clue contains its own answer: ' + leaks.join(', '));

  console.log('\n2. a recovered road is walked again');
  E.setS(E.newGame()); E.applySettings();
  const S = () => E.S();
  assert(E.roadAgain() === null, 'a new player has nothing to go back to');
  const first = E.partyFor(CHAPTERS[0]);
  assert(!first.again && first.builders[0] === 'lio', 'a first walk is the authored one');
  S().servedChapterIds = ['prologue', 'ch1']; S().chapter = 2;
  S().completedTerms = ['gastritis', 'dermatitis', 'myalgia', 'otitis'];
  S().pending = ['duan', 'ai'];
  const p = E.partyFor(CHAPTERS[1]);
  assert(p.again && p.builders.join() === RETURNS.ch1.join(), 'its people come with their scattered words');
  assert(p.pending.join() === 'duan,ai', 'and the campaign\'s own waiting list is untouched');
  assert(!p.escorts.some((id) => p.builders.some((b) => TRAVELERS[b].from === id)), 'nobody walks beside themselves');
  assert(E.partyFor(CHAPTERS[2]).builders.includes('duan'), 'the road ahead still fields who was waiting');
  SC.showHub(); await at('s-hub');
  assert($('#hub-go').textContent.includes(CHAPTERS[2].dest), 'the way on is still the road ahead');
  assert($$('.been-row').length === 2 && $$('.party-card').length === 1, 'the walked roads are a short list under it');
  $$('.been-row button')[1].click(); await at('s-build');
  assert(E.getFlow().chapter.id === 'ch1' && SC._builderState().term === TRAVELERS[RETURNS.ch1[0]].term, 'one press starts the walk');
  S().completedTerms.push(...RETURNS.ch1.map((id) => TRAVELERS[id].term));
  const rev = E.partyFor(CHAPTERS[1]);
  assert(rev.builders.length === 3, 'a road with every word home is a review of three');

  console.log('\n3. arriving a second time pays without replaying the story');
  const walk = (ch, builders) => { E.setFlow({ chapter: ch, party: E.partyFor(ch), builders, members: builders.slice(), idx: 0,
    results: Object.fromEntries(builders.map((id) => [id, { term: TRAVELERS[id].term, accuracy: 1, seal: 'unbroken' }])),
    forged: [], route: null, stats: { overall: 0.8, shortfalls: [], termScore: 1 } }); MI.showResult(); };
  const pages = S().pages; walk(CHAPTERS[1], RETURNS.ch1.slice()); await at('s-result');
  assert(S().pages === pages && S().chapter === 2, 'no page and no chapter is paid twice');
  assert(/5 scattered words brought home/.test($('#page-title').textContent), 'it counts what came home');
  assert($('#result-continue').textContent.includes(CHAPTERS[2].dest), 'and points at the road ahead');

  console.log('\n4. the ending leads somewhere');
  S().servedChapterIds = CHAPTERS.map((c) => c.id); S().chapter = 8; S().pages = 8; S().rep = 90;
  S().completedTerms = [...story]; S().pending = [];
  MI.showEnding(); await at('s-end');
  assert(new RegExp(String(asked.length)).test($('.end-next').textContent), 'it says how many words are still out there');
  assert($$('#end-title .split-word').length === $('#end-title').textContent.trim().split(/\s+/).length, 'its title can only break between words');
  $('#end-continue').click(); await at('s-build');
  assert(E.getFlow().chapter.id === 'prologue', 'and its first button walks to one');
  SC.showHub(); await at('s-hub');
  assert($('#hub-go').style.display !== 'none' && /again/.test($('#hub-go').textContent), 'a finished hub still has a way on');
  assert(!$('#btn-endday').disabled, 'and the ending can be read again');
  walk(CHAPTERS[7], RETURNS.ch7.slice()); await at('s-result');
  assert(!/tale ends/.test($('#result-continue').textContent), 'a rematch at the Archive is not a second ending');
  S().completedTerms = all.slice();
  walk(CHAPTERS[7], RETURNS.ch7.slice()); await until(() => /tale ends/.test($('#result-continue').textContent), 5000);
  assert(/tale ends/.test($('#result-continue').textContent), 'the last word home earns one');
  MI.showEnding(); await until(() => /Entire/.test($('#end-title').textContent), 5000);
  assert(/Entire/.test($('#end-title').textContent) && S().whole === true, 'and it has its own name');
  assert(window.__RD_META._ach.some((a) => { const [h, n] = a.prog(); return n === all.length && h === n; }), 'the trophy for every term can be earned');

  S().completedTerms = ['gastritis'];
  for (let i = 0, r; i < 40 && E.scatteredLeft(); i += 1) { r = E.roadAgain(); S().completedTerms.push(...E.partyFor(r).builders.map((id) => TRAVELERS[id].term)); }
  assert(E.scatteredLeft() === 0 && new Set(S().completedTerms).size === all.length, 'somebody who skipped ahead can still bring every word home');

  console.log('\n5. nothing is erased on one press');
  E.persist(); SC.showTitle(); await at('s-title');
  $('#btn-begin').click();
  assert($('#modal-ask').classList.contains('show') && E.current() === 's-title', 'Begin asks before replacing a journey');
  $('#ask-no').click();
  assert(E.Save.read().completedTerms.length === all.length, 'and keeping it keeps it');
  SC.openSettings(); $('#set-reset').click();
  assert($('#modal-ask').classList.contains('show') && E.Save.has(), 'so does Start over');
  $('#ask-no').click();

  console.log('\n6. a journey can be carried out and back');
  const DECKS = 'remydee_lost_lexicon_decks_v1', SAVE = 'remydee_lost_lexicon_v3';
  window.localStorage.setItem(DECKS, JSON.stringify({ v: 1, decks: [{ id: 'd1', name: 'Mine', cards: [] }] }));
  const text = SC.backupText();
  window.localStorage.clear();
  const b = SC.readBackup(text);
  assert(b && SC.restoreBackup(b), 'a backup is read and put back');
  assert(E.Save.read().completedTerms.length === all.length && E.Save.read().pages === 8, 'with every word and page');
  assert(/Mine/.test(window.localStorage.getItem(DECKS)), 'and the Quizlet sets');
  assert(['', 'x', '{}', '[]', 'null', '{"app":"remy-dee"}', '{"app":"remy-dee","save":[]}', '{"app":"remy-dee","save":{"ver":1}}']
    .every((t) => SC.readBackup(t) === null), 'a file that is not a backup is refused');
  const odd = SC.readBackup(JSON.stringify({ app: 'remy-dee', save: { ver: 8, completedTerms: 'x', servedChapterIds: null } }));
  assert(odd && Array.isArray(odd.save.completedTerms) && Array.isArray(odd.save.servedChapterIds), 'and a damaged one is mended like any save');

  console.log('\n7. two tabs do not overwrite each other');
  const other = JSON.stringify(Object.assign(E.newGame(), { rep: 777 }));
  window.localStorage.setItem(SAVE, other);
  window.dispatchEvent(new window.StorageEvent('storage', { key: SAVE, newValue: other }));
  E.persist();
  assert(E.Save.read().rep === 777, 'the older tab stops writing');
  assert($('#modal-ask').classList.contains('show'), 'and says so');
  summary(errors);
})();
