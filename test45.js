/* THE QUICK PASS. Waiting is not teaching: every pause either moves on by itself
   quickly or can be cut short, every question can be answered from the number
   row, and the next word is never behind a screen nobody asked for. */
const { boot, sleep, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const doc = window.document, $ = (q) => doc.querySelector(q), $$ = (q) => [...doc.querySelectorAll(q)];
  const E = window.__RD_ENG, SC = window.__RD_SCREENS, FX = window.FX, MI = window.__RD_MISSION;
  // jsdom lays nothing out, so every element would report itself hidden
  Object.defineProperty(window.HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.parentNode; } });
  const key = (k) => (doc.activeElement || doc.body).dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const at = (id) => until(() => E.current() === id, 5000, id);

  console.log('\n1. a beat ends when the player says so, once');
  let n = 0;
  FX.beat(5000, () => { n += 1; });
  doc.body.click();
  assert(n === 0, 'the press that started a beat cannot also end it');
  await sleep(180); doc.body.click(); doc.body.click();
  assert(n === 1, 'a press ends it, and only once');
  FX.beat(5000, () => { n += 1; }); await sleep(180); key('Enter');
  assert(n === 2, 'so does Enter');
  FX.beat(200, () => { n += 1; }); await sleep(350);
  assert(n === 3, 'and it still moves on by itself');

  console.log('\n2. Begin to the first word is two presses');
  $('#btn-begin').click(); await at('s-intro');
  assert($('.intro-tale') && !$('.intro-tale').open, 'the whole tale is there, folded shut');
  $('#intro-next').click(); await at('s-build');
  await until(() => $$('#tray .tile').length > 0);
  assert($$('#tray .tile').length > 0, 'and the word is ready to build');

  console.log('\n3. a word can be built from the keyboard');
  const st = () => SC._builderState(), tray = () => $$('#tray .tile').map((t) => t.dataset.id);
  const put = (id) => key(String(tray().indexOf(id) + 1));
  const need = st().needed.slice(), stray = tray().find((id) => !need.includes(id));
  put(need[0]); put(stray);
  assert(st().placed.join() === [need[0], stray].join(), 'the number row places the piece it points at');
  key('Backspace');
  assert(st().placed.length === 1, 'Backspace takes the last one back');
  put(stray); key('Enter');
  assert($('#build-feedback').classList.contains('bad'), 'Enter stamps');
  await sleep(600);
  assert(st().placed.join() === need[0], 'the wrong piece goes back by itself and the right one stays');

  console.log('\n4. clean words in a row are counted and paid');
  const reveal = async () => { await until(() => $('#reveal.show')); $('#reveal').classList.remove('show'); };
  put(need[1]); key('Enter'); await reveal();
  assert(!E.S().wordStreak, 'a word that took two tries starts no run');
  const clean = async () => {
    SC.openBuilder(); await sleep(450);
    st().needed.slice().forEach(put); key('Enter'); await reveal();
  };
  await clean(); assert(E.S().wordStreak === 1, 'the first clean word starts one');
  await clean(); assert(E.S().wordStreak === 2, 'the second carries it on');
  SC.openBuilder(); await sleep(450);
  assert(/2 in a row/.test($('#build-progress').textContent), 'and the next word shows the run');
  E.S().wordStreak = 'x'; await clean();
  assert(E.S().wordStreak === 1, 'a mangled save cannot break the count');

  console.log('\n5. the Vigil is an offer, and leads straight to the road');
  E.getFlow().forged = [{ id: 'k', bpId: 'kit', name: 'Field kit', icon: 'kit', gear: 'kit', grants: ['heal'], traits: {}, qtier: 'ok', quality: 0.7, assignedTo: null }];
  let how = null; window.__RD_META.openVigil((s) => { how = s; });
  await until(() => $('#vigil-opts .trial-opt'));
  key(String($$('#vigil-opts .trial-opt').findIndex((o) => o.dataset.ok) + 1));
  assert($$('#vigil-opts .trial-opt').every((o) => o.disabled), 'the number row answers it');
  $('#vigil-leave').click();
  assert(E.getFlow().vigil.readiness > 0, 'leaving early keeps what was earned');
  await sleep(900);
  assert(!!$('#vigil-go'), 'and the beat still running does not disturb the summary');
  $('#vigil-go').click();
  assert(how === true, 'walking skips the armory');
  window.__RD_PREP.openAssign(); await at('s-assign');
  assert(E.getFlow().forged.every((i) => E.getFlow().members.includes(i.assignedTo)), 'every tool is already in somebody\'s hands');

  console.log('\n6. a gate already answered is walked up to briskly');
  window.__RD_PREP._depart(); await until(() => MI._dbg() && MI._dbg().cv);
  const M = MI._dbg(); M.paused = true;
  const run = (secs) => { let v = 1; for (let t = 0; t < secs; t += 0.05) v = MI._gateStride(0.05); return v; };
  M.gate = { resolved: false };
  assert(run(4) === 1, 'nobody is hurried while they read');
  assert(run(6) > 1.5, 'then the squad strides out');
  E.S().settings.timerRelax = true;
  assert(run(9) === 1, 'and the relaxed setting is never hurried');
  E.S().settings.timerRelax = false; M.gate = null;

  console.log('\n7. one press starts a drill, and it is a real one');
  E.S().completedTerms = [Object.keys(window.__RD_DATA.TERMS).pop()];
  window.__RD_ARCADE.quick('hub');
  await until(() => $('#arcade-stage').children.length > 0);
  assert($('#arcade-stage').children.length > 0, 'the Hall opens inside a round, not on its menu');
  let small = 99;
  for (let i = 0; i < 12; i += 1) { window.__RD_ARCADE.startMode('match'); small = Math.min(small, $$('.seal-tile').length); }
  assert(small === 12, 'a player with one word to their name still gets six pairs');

  console.log('\n8. the hub walks you on');
  SC.showHub(); await at('s-hub');
  $('#hub-go').click(); await at('s-build');
  assert(E.current() === 's-build', 'one button goes from the hub to the first word');
  summary(errors);
})();
