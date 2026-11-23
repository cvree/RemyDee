/* test43.js — THE FINISHING PASS: the things nobody had tried to break.

   1. A save is held to the shape of the current schema. Every field the game
      knows, set to null / a string / a number / an object / an array in turn,
      loads into a playable hub, and comes back as the right type.
   2. A save that will not parse falls back to the restore point taken when the
      last good one loaded, instead of reading as "no save" and being
      overwritten by the next autosave.
   3. A write the browser refuses says so — once — and says so again when it
      recovers.
   4. Nothing accumulates over a long session: roads, Hall modes and the hub can
      be cycled indefinitely without one more window listener or interval each
      time, and starting a Hall mode ends the one before it.
   5. A paused road under a card is a still picture: the canvas is not
      repainted beneath the blur until the card goes.
   6. The CSS that keeps the frame cheap and the cards reachable is present. */
const fs = require('fs');
const { boot, sleep, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const E = window.__RD_ENG, SC = window.__RD_SCREENS, D = window.__RD_DATA,
        MI = window.__RD_MISSION, AR = window.__RD_ARCADE;
  const doc = window.document;
  const KEY = 'remydee_lost_lexicon_v3';
  const kind = (v) => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;

  /* ================= 1. EVERY FIELD, EVERY WRONG TYPE ================= */
  console.log('\n== a corrupted field costs that field, never the save ==');
  const defs = E.newGame();
  const keys = Object.keys(defs).filter(k => defs[k] !== null && k !== 'ver');
  const BADS = [null, 'x', 7, {}, [], true];
  let crashed = [], wrongType = [], tried = 0;
  const caught = [];
  const onUncaught = (e) => caught.push(String(e && e.message || e));
  process.on('uncaughtException', onUncaught);
  for (const k of keys) {
    for (const v of BADS) {
      if (kind(v) === kind(defs[k])) continue;
      tried++;
      const st = JSON.parse(JSON.stringify(E.newGame()));
      st.chapter = 2; st.servedChapterIds = ['prologue', 'ch1']; st.coin = 40;
      st[k] = v;
      window.localStorage.setItem(KEY, JSON.stringify(st));
      const before = errors.length;
      try {
        const s = E.Save.read();
        if (!s) { crashed.push(k + ' read as no save'); continue; }
        if (kind(s[k]) !== kind(defs[k])) wrongType.push(`${k}=${JSON.stringify(v)} -> ${kind(s[k])}`);
        E.setS(s); E.applySettings();
        SC.showHub(); await sleep(40);
        SC.openGloss(); await sleep(10);
        doc.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'));
        E.persist();
      } catch (e) { crashed.push(`${k}=${JSON.stringify(v)}: ${e.message}`); }
      await sleep(60);
      if (errors.length > before || caught.length) {
        crashed.push(`${k}=${JSON.stringify(v)}: ${errors[before] || caught[0]}`);
        errors.length = before; caught.length = 0;
      }
    }
  }
  process.removeListener('uncaughtException', onUncaught);
  assert(tried > 150, `the fuzz covered every top-level field (${tried} corrupted loads)`);
  assert(crashed.length === 0, `no corrupted field crashes the hub or the Lexicon${crashed.length ? ': ' + crashed.slice(0, 4).join(' | ') : ''}`);
  assert(wrongType.length === 0, `every corrupted field comes back as the type its default has${wrongType.length ? ': ' + wrongType.slice(0, 4).join(' | ') : ''}`);

  console.log('\n== the good parts of a damaged save survive ==');
  {
    const st = JSON.parse(JSON.stringify(E.newGame()));
    st.chapter = 3; st.coin = 77; st.servedChapterIds = ['prologue', 'ch1', 'ch2'];
    st.completedTerms = 'gastritis'; st.settings.vol = 'loud'; st.marks.chain = 'NaN';
    window.localStorage.setItem(KEY, JSON.stringify(st));
    const s = E.Save.read();
    assert(s.chapter === 3 && s.coin === 77, 'the campaign position and the purse are kept when another field is bad');
    assert(s.servedChapterIds.length === 3, 'and so are the chapters served');
    assert(Array.isArray(s.completedTerms), 'a string where the term list belongs becomes an empty list, not a list of letters');
    assert(kind(s.settings.vol) === 'object' && typeof s.settings.vol.master === 'number',
      'a nested record of the wrong type is rebuilt from its defaults');
    assert(s.marks.chain === 0, 'a mark that is not a number reads as "never set"');
  }
  {
    const st = JSON.parse(JSON.stringify(E.newGame()));
    st.chapter = 99; st.pages = -4; st.servedChapterIds = ['ch1', 7, null, {}];
    window.localStorage.setItem(KEY, JSON.stringify(st));
    const s = E.Save.read();
    assert(s.chapter === D.CHAPTERS.length - 1, `a chapter past the end is clamped to the last one (${s.chapter})`);
    assert(s.pages === 0, 'a negative page count is clamped to zero');
    assert(s.servedChapterIds.length === 1 && s.servedChapterIds[0] === 'ch1', 'non-string chapter ids are dropped, real ones kept');
  }

  /* ================= 2. THE RESTORE POINT ================= */
  console.log('\n== a torn save falls back to the restore point ==');
  {
    E.Save.clear();
    E.Save._backed = false;
    const good = JSON.parse(JSON.stringify(E.newGame()));
    good.chapter = 4; good.coin = 123;
    window.localStorage.setItem(KEY, JSON.stringify(good));
    const first = E.Save.read();
    assert(first && first.coin === 123, 'a good save loads');
    assert(!!window.localStorage.getItem(KEY + '_bak'), 'and loading it leaves a restore point');
    window.localStorage.setItem(KEY, '{"ver":8,"chapter":4,"coin":12');   // cut off mid-write
    const torn = E.Save.read();
    assert(torn && torn.coin === 123 && torn.chapter === 4,
      'a save that will not parse loads the restore point instead of reading as no save');
    E.Save.clear();
    assert(!window.localStorage.getItem(KEY + '_bak'), 'starting over clears the restore point too');
    assert(E.Save.read() === null, 'and then there is genuinely nothing to continue');
  }

  /* ================= 3. A REFUSED WRITE IS SAID OUT LOUD ================= */
  console.log('\n== a write the browser refuses is announced once ==');
  {
    const proto = Object.getPrototypeOf(window.localStorage);
    const realSet = proto.setItem;
    const toast = doc.getElementById('toast');
    let refuse = true;
    proto.setItem = function (k, v) { if (refuse) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; } return realSet.call(this, k, v); };
    E.setS(E.newGame());
    toast.textContent = '';
    const ok1 = E.Save.write(E.S());
    const said = toast.textContent;
    toast.textContent = '';
    E.Save.write(E.S());
    const saidAgain = toast.textContent;
    assert(ok1 === false, 'a refused write reports that it failed');
    assert(/not keeping your progress/i.test(said), `the player is told progress is not being kept ("${said}")`);
    assert(saidAgain === '', 'and told once, not on every autosave');
    assert(E.Save.failing() === true, 'the save layer knows it is failing');
    refuse = false;
    const ok2 = E.Save.write(E.S());
    assert(ok2 === true && /saving again/i.test(toast.textContent), 'when storage comes back, the player is told the warning is over');
    proto.setItem = realSet;
  }

  /* ================= 4. NOTHING ACCUMULATES ================= */
  console.log('\n== a long session leaves nothing behind ==');
  const live = new Map();
  const add = window.addEventListener.bind(window), rem = window.removeEventListener.bind(window);
  window.addEventListener = function (t, fn, o) { const s = live.get(t) || new Set(); s.add(fn); live.set(t, s); return add(t, fn, o); };
  window.removeEventListener = function (t, fn, o) { const s = live.get(t); if (s) s.delete(fn); return rem(t, fn, o); };
  const ivs = new Set();
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (...a) { const id = si.apply(window, a); ivs.add(id); return id; };
  window.clearInterval = function (id) { ivs.delete(id); return ci.call(window, id); };
  const count = () => { let n = 0; for (const s of live.values()) n += s.size; return n; };
  const mkFlow = (ch) => ({ chapter: ch, builders: [], members: ch.members.slice(0, 3), idx: 0, results: {}, forged: [], route: null,
    stats: { tot: { stamina: 5, safety: 4, speed: 4, morale: 5, weather: 3, health: 3 }, prepScore: 0.6, caps: {}, overall: 0.6, shortfalls: [], termScore: 0.7 } });
  E.setS(E.newGame()); E.applySettings();
  const cycle = async () => {
    SC.showHub(); await sleep(200);
    AR.open(); await sleep(150);
    AR.startMode('spirit'); await sleep(250);
    AR.startMode('forge'); await sleep(250);
    SC.showHub(); await sleep(150);
    E.setFlow(mkFlow(D.CHAPTERS[2])); MI.runMission(); await sleep(500);
    SC.showHub(); await sleep(200);
  };
  await cycle();
  const l1 = count(), i1 = ivs.size;
  for (let i = 0; i < 4; i++) await cycle();
  const l2 = count(), i2 = ivs.size;
  assert(l2 === l1, `window listeners do not grow with roads walked and screens left (${l1} → ${l2})`);
  assert(i2 === i1 && i2 === 0, `no interval outlives the Hall mode that started it (${i1} → ${i2})`);

  console.log('\n== starting a Hall mode ends the one before it ==');
  AR.open(); await sleep(150);
  AR.startMode('spirit'); await sleep(250);
  assert(ivs.size === 1, 'a Spirit Trial burns exactly one fuse clock');
  AR.startMode('forge'); await sleep(250);
  assert(ivs.size === 0, 'and a Rune Forge started over it puts that fuse out');
  window.addEventListener = add; window.removeEventListener = rem;
  window.setInterval = si; window.clearInterval = ci;

  /* ================= 5. A PAUSED ROAD IS A STILL PICTURE ================= */
  console.log('\n== the road is not repainted under a card ==');
  SC.showHub(); await sleep(200);
  E.setFlow(mkFlow(D.CHAPTERS[2])); MI.runMission();
  await until(() => MI._state() && MI._state().ctx, 3000, 'a live road');
  await sleep(400);
  const M = MI._state();
  let paints = 0;
  const realFill = M.ctx.fillRect;
  M.ctx.fillRect = function () { paints++; return realFill.apply(this, arguments); };
  // the very first road opens the school; any other road gets the pause card
  if (!doc.querySelector('#s-mission .pause-menu.show')) doc.getElementById('mission-pause-btn').click();
  await sleep(150);
  assert(M.paused && !!doc.querySelector('#s-mission .pause-menu.show'), 'a card is up and the road is paused');
  paints = 0;
  await sleep(500);
  assert(paints === 0, `nothing is painted under the card for half a second (${paints} fills)`);
  const skip = doc.getElementById('school-skip');
  if (doc.querySelector('#road-school.show') && skip) skip.click();
  else doc.getElementById('mission-pause-btn').click();
  await sleep(300);
  assert(!M.paused, 'the card goes and the road walks again');
  assert(paints > 10, `and the road is painted again the moment it does (${paints} fills)`);
  SC.showHub(); await sleep(200);

  /* ================= 6. THE STYLESHEET ================= */
  console.log('\n== the rules that keep the frame cheap and the cards reachable ==');
  const html = fs.readFileSync('RemyDee_TheLostLexicon.html', 'utf8');
  assert(/#frame:has\(> \.modal\.show\) \.screen \.backdrop \*/.test(html) && /animation-play-state:paused/.test(html),
    'the backdrop holds still under a modal, so the modal blur is not recomputed every frame');
  assert(/\.pause-menu > \*,[^{]*\{margin-top:auto;margin-bottom:auto;\}/.test(html),
    'a road card taller than the screen starts at the top and scrolls, instead of losing its title above the frame');
  assert(/#radix-hub\{pointer-events:none;cursor:default;\}/.test(html),
    'the hub fox does not promise a click it does not have, or eat taps meant for the card under it');
  assert(!/Noto Serif SC/.test(html), 'no Chinese font is asked for anywhere in the file');

  summary(errors);
})();
