/* browsercheck.js — the two things jsdom cannot see.

   `test40.js` reads the stylesheet and proves what the CSS *says*. It cannot
   prove what the browser *does*: jsdom has no layout, so it cannot tell you that
   a control is 40px tall after five media queries and a flex direction have
   finished arguing, and it cannot tell you that turning a settings row into a
   column silently turned `flex:0 0 58px` from a width into a height.

   Both of those were real, and both were found here rather than in a suite.

   Run:  node browsercheck.js            # measure, report, exit non-zero on a fault
         node browsercheck.js --shots    # also write PNGs of every screen to ./shots

   It uses the preinstalled Chromium, so it works with the CDN blocked — which is
   the path every player on a locked-down network gets anyway.
*/
const path = require('path');
const fs = require('fs');
const { chromium, devices } = require('playwright');

const CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const FILE = 'file://' + path.resolve('RemyDee_TheLostLexicon.html');
const WANT_SHOTS = process.argv.includes('--shots');
const SHOT_DIR = path.resolve('shots');

/* Every control the player can hit. Kept in one place so a new one can be added
   here and measured everywhere at once. */
const CONTROLS = [
  '.btn', '.icon-btn', '.seg-btn', '.rec-tab', '.switch', '.tag.filter',
  '.small-btn', '.variant-btn', '.support-btn', '.decode-opt', '.trial-opt',
  '.mm-opt', '.sp-seal', '.reagent-chip', '.rp-opt'
].join(',');

let faults = 0;
const fail = (m) => { faults++; console.error('  FAULT -', m); };
const ok = (m) => console.log('  ok  -', m);

/* Boot the game to a playable hub. `newGame` is the same entry the suites use. */
async function toHub(page) {
  await page.goto(FILE);
  await page.waitForTimeout(1600);
  await page.evaluate(() => {
    const E = window.__RD_ENG;
    E.setS(E.newGame()); E.applySettings();
    window.__RD_SCREENS.showHub();
  });
  await page.waitForTimeout(900);
}

/* Measure every visible control on the page as it stands. */
const measure = (page) => page.evaluate((sel) => {
  return [...document.querySelectorAll(sel)]
    .filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
    .map(e => {
      const r = e.getBoundingClientRect();
      return { cls: e.className.toString().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
    })
    .filter(x => x.w > 0 && x.h > 0);
}, CONTROLS);

(async () => {
  /* The pinned build is the one this was written against; a container that has
     since moved on ships a different revision under a different directory, and
     the check then died on launch without measuring anything. Use the pin when
     it is there and Playwright's own browser when it is not. */
  const browser = await chromium.launch(fs.existsSync(CHROME) ? { executablePath: CHROME } : {});
  if (WANT_SHOTS && !fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR);

  /* ---- 1. the 44px floor, on a real coarse-pointer device ---- */
  console.log('\n1. every control clears 44x44 on a touch screen');
  const touch = await browser.newContext({ ...devices['iPhone 13'], isMobile: true, hasTouch: true });
  const tp = await touch.newPage();
  const terrs = []; tp.on('pageerror', e => terrs.push(String(e)));
  await toHub(tp);

  const screens = [
    ['hub', async () => {}],
    ['settings', async () => { await tp.evaluate(() => window.__RD_SCREENS.openSettings()); }],
    ['lexicon', async () => {
      await tp.evaluate(() => { const c = document.getElementById('settings-close'); if (c) c.click(); });
      await tp.waitForTimeout(300);
      await tp.evaluate(() => window.__RD_SCREENS.openGloss());
    }],
  ];
  const small = [];
  for (const [name, go] of screens) {
    await go(); await tp.waitForTimeout(700);
    if (WANT_SHOTS) await tp.screenshot({ path: `${SHOT_DIR}/touch-${name}.png` });
    (await measure(tp)).filter(c => c.h < 44 || c.w < 44)
      .forEach(c => small.push(`${name}: .${c.cls} ${c.w}x${c.h}`));
  }
  if (small.length) small.forEach(fail); else ok('nothing on the hub, the settings card or the Lexicon is under a thumb');
  if (terrs.length) fail('window errors on touch: ' + terrs.slice(0, 3).join(' / '));
  else ok('and the touch pass boots clean');
  await touch.close();

  /* ---- 2. no control gets stretched by a layout it did not expect ---- */
  console.log('\n2. no control is deformed by its container');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await toHub(page);

  /* The latch is the canary: it is the one control whose flex-basis means
     different things in a row and in a column, which is exactly how it ended up
     58px tall on a phone with its bolt in the corner. */
  for (const [label, w, h] of [['desktop', 1440, 900], ['tablet', 820, 1180], ['phone', 390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => window.__RD_SCREENS.openSettings());
    await page.waitForTimeout(600);
    const latch = await page.evaluate(() => {
      const s = document.querySelector('#settings-body .switch');
      if (!s) return null;
      const r = s.getBoundingClientRect();
      const bolt = s.querySelector('i').getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), bh: Math.round(bolt.height) };
    });
    if (!latch) { fail(`${label}: no latch found in settings`); continue; }
    // the bolt has to fill its channel — if the track grew and the bolt did not,
    // the track was stretched by something that is not the control's own rule
    if (latch.h > latch.w) fail(`${label}: the latch is taller than it is wide (${latch.w}x${latch.h}) — its flex-basis became a height`);
    else if (latch.bh < latch.h - 12) fail(`${label}: the bolt (${latch.bh}px) does not fill its ${latch.h}px channel`);
    else ok(`${label}: the latch is ${latch.w}x${latch.h} with a ${latch.bh}px bolt`);
    if (WANT_SHOTS) await page.screenshot({ path: `${SHOT_DIR}/settings-${label}.png` });
    await page.evaluate(() => { const c = document.getElementById('settings-close'); if (c) c.click(); });
    await page.waitForTimeout(300);
  }

  /* ---- 3. nothing overflows the card it lives in ---- */
  console.log('\n3. no control is cut off by the card it lives in');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.__RD_SCREENS.openSettings());
  await page.waitForTimeout(700);
  const clipped = await page.evaluate(() => {
    const card = document.querySelector('#modal-settings .modal-card');
    if (!card) return ['no settings card'];
    const cr = card.getBoundingClientRect();
    return [...card.querySelectorAll('.seg-btn,.btn,.switch,input[type=range]')]
      .filter(e => e.offsetParent !== null)
      .filter(e => { const r = e.getBoundingClientRect(); return r.right > cr.right + 1 || r.left < cr.left - 1; })
      .map(e => e.className.toString() + ' (' + (e.textContent || '').trim().slice(0, 16) + ')');
  });
  if (clipped.length) clipped.forEach(c => fail('runs past the edge of the settings card: ' + c));
  else ok('the settings card holds all of its own controls on a 390px phone');

  /* ---- 4. the ranks are actually different sizes ---- */
  console.log('\n4. the three button ranks are visibly three sizes');
  await page.setViewportSize({ width: 1440, height: 900 });
  /* Begin and Continue trade ranks depending on whether a save exists, so the
     save is cleared first — otherwise this measures Begin after it has correctly
     stepped down, and reports the hierarchy as broken when it is working. */
  await page.evaluate(() => { window.__RD_ENG.Save.clear(); window.__RD_SCREENS.showTitle(); });
  await page.waitForTimeout(800);
  const ranks = await page.evaluate(() => {
    const h = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; };
    return { lg: h('#btn-begin'), ghost: h('#btn-glossary-title'),
      lgCls: document.querySelector('#btn-begin').className };
  });
  if (ranks.lg > ranks.ghost + 3) ok(`the primary is ${ranks.lg}px against the second rank's ${ranks.ghost}px`);
  else fail(`the ranks are the same size (${ranks.lg} vs ${ranks.ghost}, classes "${ranks.lgCls}") — .lg is not landing`);

  /* ---- 5. every page fills the window and hangs from the same corner ---- */
  console.log('\n5. pages fill the window and share one edge');
  const settle = () => page.waitForTimeout(1800); // past the cut and the entrance
  await page.evaluate(() => { const E = window.__RD_ENG; E.setS(E.newGame()); E.applySettings(); });
  for (const [w, h] of [[1919, 1195], [1366, 640], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    const at = `${w}x${h}`;
    const f = await page.evaluate(() => { const r = document.getElementById('frame').getBoundingClientRect();
      return [r.left, r.top, r.width, r.height].map(Math.round).join(); });
    if (f === `0,0,${w},${h}`) ok(`${at}: the game is the whole window`); else fail(`${at}: the frame is ${f}`);

    /* the story: the tale is above the buttons, and the bar is only painted when it covers something */
    await page.evaluate(() => window.__RD_SCREENS.startIntro()); await settle();
    const intro = () => page.evaluate(() => {
      const wrap = document.querySelector('.intro-wrap'), bar = wrap.querySelector('.title-actions'), b = bar.getBoundingClientRect();
      wrap.scrollTop = 1e6;
      const tale = wrap.querySelector('.intro-tale').getBoundingClientRect(), end = bar.querySelector('.btn').getBoundingClientRect();
      wrap.scrollTop = 0;
      return { scrolls: wrap.scrollHeight > wrap.clientHeight + 1, pinned: bar.classList.contains('pinned'),
        bottom: Math.round(b.bottom), clear: tale.bottom <= end.top };
    });
    const open = (v) => page.evaluate((o) => { document.querySelector('.intro-tale').open = o; }, v);
    for (const v of [false, true]) {
      await open(v); await page.waitForTimeout(250);
      const i = await intro(), what = `${at}: the story, tale ${v ? 'open' : 'shut'}`;
      if (i.scrolls !== i.pinned) fail(`${what}: scrolls=${i.scrolls} but the bar is ${i.pinned ? '' : 'not '}pinned`);
      else if (!i.clear) fail(`${what}: the buttons cover the tale`);
      else if (i.pinned && i.bottom < h) fail(`${what}: the pinned bar stops at ${i.bottom} of ${h}`);
      else ok(`${what}: nothing is covered and the bar is ${i.pinned ? 'a footer' : 'just its buttons'}`);
    }

    /* the workbench: its first line is on the page, and its last can be reached */
    await page.evaluate(() => window.__RD_SCREENS.startChapter(window.__RD_DATA.CHAPTERS[1])); await settle();
    const bench = await page.evaluate(() => {
      const c = document.querySelector('#s-build .content'), r = c.getBoundingClientRect(); c.scrollTop = 0;
      const top = c.querySelector('.build-whofor').getBoundingClientRect().top; c.scrollTop = 1e6;
      const end = [...c.querySelectorAll('.build-controls .btn')].pop().getBoundingClientRect().bottom; c.scrollTop = 0;
      return { top: top >= r.top, end: end <= window.innerHeight && r.bottom <= window.innerHeight + 1 };
    });
    if (bench.top && bench.end) ok(`${at}: the whole workbench can be seen`); else fail(`${at}: the workbench is clipped ${JSON.stringify(bench)}`);

    /* one left edge and one top edge for every page that opens with a heading */
    if (w > 860) {
      const pages = [
        ['s-hub', () => window.__RD_SCREENS.showHub(), ['.section-head', '.hub-go', '.hub-grid']],
        ['s-case', () => window.__RD_SCREENS.openChapter(window.__RD_DATA.CHAPTERS[1]), ['.section-head', '.brief-wrap']],
        ['s-arcade', () => window.__RD_ARCADE.open('hub'), ['.section-head', '.arcade-menu']],
        ['s-hall', () => window.__RD_META.open('trophies'), ['.section-head', '#hall-tabs', '#hall-body']],
      ];
      const lefts = new Set(), tops = [];
      for (const [id, go, sels] of pages) {
        await page.evaluate(go); await settle();
        const got = await page.evaluate(([i, q]) => q.map((s) => {
          const e = document.querySelector('#' + i + ' .content ' + s), r = e && e.getBoundingClientRect();
          return r ? [Math.floor(r.left), Math.floor(r.top)] : ['missing ' + s, 0];
        }), [id, sels]);
        got.forEach((g) => lefts.add(g[0])); tops.push(got[0][1]);
      }
      if (lefts.size === 1) ok(`${at}: every block starts at x=${[...lefts][0]}`); else fail(`${at}: left edges ${[...lefts].join(', ')}`);
      if (Math.max(...tops) - Math.min(...tops) <= 12) ok(`${at}: every heading starts at the same height`); else fail(`${at}: headings start at ${tops.join(', ')}`);
    }
  }

  /* ---- 6. the first word on a phone ---- */
  console.log('\n6. the seal is on screen, and nothing hangs behind the words');
  for (const name of ['iPhone SE', 'iPhone 13', 'iPhone 14 Pro Max']) {
    const c = await browser.newContext(devices[name]), p = await c.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    await toHub(p);
    await p.evaluate(() => window.__RD_SCREENS.startChapter(window.__RD_DATA.CHAPTERS[0])); await p.waitForTimeout(1800);
    const inView = () => p.evaluate(() => {
      const b = document.getElementById('build-check'), r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const fb = document.getElementById('build-feedback').getBoundingClientRect();
      return { seal: r.bottom <= innerHeight && b.contains(top), said: fb.height > 0 && fb.top >= 0 && fb.bottom <= r.top,
        tray: document.getElementById('tray').getBoundingClientRect().bottom <= document.getElementById('build-foot').getBoundingClientRect().top + 1 };
    });
    const first = await inView();
    await p.evaluate(() => { const s = window.__RD_SCREENS._builderState(); s.placed = [s.trayIds.find((i) => !s.needed.includes(i))]; });
    await p.tap('#build-check'); await p.waitForTimeout(700);
    const wrong = await inView();
    if (first.seal && wrong.seal && wrong.said && wrong.tray) ok(`${name}: the seal is on screen, so is its verdict, and the pieces are clear of both`);
    else fail(`${name}: first ${JSON.stringify(first)}, after a wrong word ${JSON.stringify(wrong)}`);
    await p.evaluate(() => { document.querySelector('#s-build .content').scrollTop = 1e6; }); await p.waitForTimeout(200);
    const clear = await p.evaluate(() => {
      const l = [...document.querySelectorAll('.support-btn')].pop().getBoundingClientRect();
      return l.bottom <= document.getElementById('build-foot').getBoundingClientRect().top + 1;
    });
    if (clear) ok(`${name}: and everything above it can be scrolled clear`); else fail(`${name}: the footer covers the hints`);
    const key = await p.evaluate(() => getComputedStyle(document.querySelector('.pb-key')).display);
    if (key !== 'none') fail(`${name}: Surge names a key`);
    await c.close();
  }
  for (const [w, h] of [[390, 664], [1010, 720], [1280, 800], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    const hit = [];
    for (const go of [() => window.__RD_SCREENS.showHub(), () => window.__RD_ARCADE.open('hub'), () => window.__RD_SCREENS.startChapter(window.__RD_DATA.CHAPTERS[1])]) {
      await page.evaluate(go); await settle();
      hit.push(...await page.evaluate(() => {
        const L = [...document.querySelectorAll('.lantern')].map((e) => e.getBoundingClientRect()).filter((r) => r.width), out = [];
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());) {
          if (!n.textContent.trim() || !n.parentElement.offsetParent) continue;
          const g = document.createRange(); g.selectNodeContents(n);
          for (const r of g.getClientRects()) if (L.some((l) => r.left < l.right && r.right > l.left && r.top < l.bottom && r.bottom > l.top)) out.push(n.textContent.trim().slice(0, 24));
        }
        return out;
      }));
    }
    if (hit.length) fail(`${w}x${h}: a lantern hangs behind ${hit.join(' / ')}`); else ok(`${w}x${h}: no lantern hangs behind a word`);
  }

  if (errs.length) fail('window errors: ' + errs.slice(0, 3).join(' / '));
  else ok('and the desktop pass boots clean');

  await browser.close();
  console.log(faults === 0 ? '\nPASS (browser)' : `\nFAIL (${faults} faults)`);
  process.exit(faults === 0 ? 0 : 1);
})();
