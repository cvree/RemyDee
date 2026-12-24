/* THE SET PASS. A Quizlet set goes from copied to playing in one paste, and all
   four mini games ask about it. What this holds:

     1. A PASTE IS THE WHOLE REQUEST: an export, a copied page, the page's own
        markup, or a list of lines; and a bare link is answered, not swallowed.
     2. THE GAMES ASK THE PLAYER'S QUESTIONS, with one right answer each, and
        never print the answer in the question.
     3. THE SET STAYS THE PLAYER'S: nothing in it is markup, its scores stay with
        it, and the Lexicon is one press away and untouched.
*/
const { boot, sleep, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const doc = window.document, $ = (q) => doc.querySelector(q), $$ = (q) => [...doc.querySelectorAll(q)];
  const E = window.__RD_ENG, AR = window.__RD_ARCADE, K = window.__RD_DECK;
  const at = (id) => until(() => E.current() === id, 5000, id);
  const pasteOn = (node, plain, html) => {
    const e = new window.Event('paste', { bubbles: true, cancelable: true });
    e.clipboardData = { getData: (t) => (t === 'text/html' ? html || '' : plain) };
    node.dispatchEvent(e); return e;
  };
  const pairs = (r) => r.cards.map((c) => c.f + '=' + c.b).join('|');

  console.log('\n1. every way a set can be copied');
  const page = ['Biology Unit 3', '4.8 (12 reviews)', 'Flashcards', 'Learn', '1 / 4', 'mitosis', 'Terms in this set (4)',
    'Still learning (2)', "You've begun learning these terms. Keep it up!", 'Select these 2',
    'mitosis', 'division of a nucleus', 'osmosis', 'movement of water across a membrane', 'Not studied (2)', "You haven't studied these terms yet.",
    '☆', 'enzyme', 'a protein that speeds a reaction', 'acute renal failure', 'sudden loss of kidney function',
    'Students also studied', 'Chapter 9', '30 terms'].join('\n');
  const pg = K.parse(page);
  assert(pairs(pg) === 'mitosis=division of a nucleus|osmosis=movement of water across a membrane|enzyme=a protein that speeds a reaction|acute renal failure=sudden loss of kidney function',
    'a whole copied page gives the cards and none of the page');
  const multi = K.parse('Terms in this set (4)\n\nDNA\n\ncarries\ngenes\n\nRNA\n\ncopies them\n\nATP\n\nenergy\n\ncell\n\nunit of life\n');
  assert(multi.cards.length === 4 && multi.cards[0].b === 'carries genes' && multi.cards[3].f === 'cell', 'a definition of two lines does not shift every card after it');
  assert(K.parse('Terms in this set (2)\nDNA\ncarries\ngenes\nRNA\ncopies them').unsure && !pg.unsure, 'and where nothing says how the lines pair, the result says it is unsure');
  const face = (t) => `<span class="TermText notranslate lang-en">${t}</span>`;
  const html = '<div>' + ['DNA', 'carries<br>genes', 'RNA', 'copies them', 'ATP', 'energy', 'cell', 'unit of life'].map(face).join('') + '</div>';
  const mk = K.parse('junk', { html });
  assert(mk.cards.length === 4 && mk.cards[0].b === 'carries genes', 'and the page\'s own markup is read when the paste carries it');
  const bare = K.parse('junk', { html: '<h2>Terms in this set (4)</h2>' + [['DNA', 'carries<br>genes'], ['RNA', 'copies them'], ['ATP', 'energy'], ['cell', 'unit of life']].map(([a, b]) => `<div><div><span>${a}</span></div><div><span>${b}</span></div><button>Star</button></div>`.replace('Star', '☆')).join('') });
  assert(bare.cards.length === 4 && bare.cards[0].b === 'carries genes' && !bare.unsure, 'even with every class name stripped from it');
  const lines = K.parse('mitosis\ndivision of a nucleus\nosmosis\nwater across a membrane\nenzyme\nspeeds a reaction\ncell\nthe unit of life');
  assert(lines.cards.length === 4 && lines.guessed, 'a list of alternating lines is read, and marked as a guess');
  assert(K.parse('one\ttwo\nTerms in this set\tx').cards.length === 2, 'an export that mentions the heading is still an export');

  console.log('\n2. from the title to the games in one paste');
  assert($('#btn-set-title').classList.contains('ghost'), 'the title offers it, second rank');
  $('#btn-set-title').click(); await at('s-arcade');
  await until(() => $('#gs-clip'));
  assert(!!$('#gs-clip') && !!$('#gs-paste'), 'with no set yet it opens on the paste box');
  pasteOn($('#gs-paste'), 'https://quizlet.com/123456/biology-flash-cards/');
  assert(/link/.test($('#gs-paste-peek').textContent) && !K.shelf().decks.length, 'a link is told what to copy instead');
  $('#gs-paste').value = '';
  window.navigator.clipboard = { readText: async () => { throw new Error('no'); } };
  $('#gs-clip').click(); await sleep(20);
  assert(/box below/.test($('#gs-paste-peek').textContent), 'a refused clipboard says where to paste');
  window.navigator.clipboard = { readText: async () => page };
  $('#gs-clip').click(); await sleep(40);
  assert(K.shelf().decks.length === 1 && $('#arcade-menu').style.display === 'grid', 'the button takes the copied page straight to the games');
  assert(/4 cards ready/.test($('.ac-set-note').textContent) && /mitosis/.test($('.ac-set-eg').textContent), 'which say what arrived and show the first card');
  assert($$('.arcade-card:not(.ac-guest)').length === 4, 'and the four games are the same four');
  K.openShelf(); pasteOn($('#gs-paste'), page);
  assert(K.shelf().decks.length === 1 && /Already/.test($('.ac-set-note').textContent), 'the same set twice is one set');
  window.__RD_SCREENS.showTitle(); await at('s-title');
  const res = pasteOn(doc.body, 'just some words');
  assert(!res.defaultPrevented && E.current() === 's-title', 'pasting something else on the title does nothing');

  const text = ['gastritis\tgastritis is inflammation of the stomach', 'cardiomyopathy\tdisease of the heart muscle',
    'neuropathy\tdisease of the nerves', 'otalgia\tear <pain>', 'CHF\tcongestive heart failure', 'acute renal failure\tsudden kidney failure',
    'photosynthesis\tturning light into sugar', '<svg onload="window.__pwned=1">\t<x-y>bold claim', 'femur\tthigh bone', 'mandible\tjaw bone'].join('\n');
  window.__pwned = 0;
  E.S().day = 7; E.persist(); E.setS(E.newGame());
  pasteOn(doc.body, text); await at('s-arcade'); await until(() => $('#ac-play'));
  assert(K.shelf().decks.length === 2 && K.source().cards.length === 10, 'pasting a set anywhere on the title plays it');
  assert(E.S().day === 7, 'and the saved game is loaded first, not written over');
  const S = K.source(), deck = K.shelf().decks[0];

  console.log('\n3. Seal Match');
  AR.startMode('match');
  const tiles = $$('.seal-tile');
  assert(tiles.length === 12 && !$('.seal-tile img') , 'six pairs of the player\'s own cards, as text');
  const faceOf = (t) => t.querySelector('.seal-front').textContent;
  let solved = 0;
  for (const c of deck.cards) {
    const a = tiles.find((t) => faceOf(t) === c.f || (c.f.length > 46 && faceOf(t).slice(0, 20) === c.f.slice(0, 20)));
    const b = tiles.find((t) => faceOf(t) === c.b); if (!a || !b) continue;
    a.click(); assert($('#mt-banner').textContent === c.f || solved > 0, 'a turned seal is read out in full'); b.click(); solved++; await sleep(150);
  }
  assert(solved === 6, 'every pair has exactly its own partner');
  await until(() => $('.ar-endcard'));
  assert(S.best('match') > 0 && !E.S().arcade.match.best && !((E.S().records || {}).match || []).length, 'the score is kept with the set, not in the Hall of Records');
  assert(!!$('#ar-next') && /cards known/.test($('.ar-whose').textContent), 'the end card leads to the next game');

  console.log('\n4. Spirit Trial');
  AR.startMode('spirit');
  let ok = true, leak = false; const kinds = {};
  for (let i = 0; i < 40 && !AR._game().over; i++) {
    const G = AR._game(); await until(() => (G.round && !G.busy) || G.over); if (G.over) break;
    const r = G.round; kinds[r.kind] = 1;
    if (r.seals.filter((x) => x.ok).length !== 1) ok = false;
    if (r.kind === 'Spot' && r.card.f === 'gastritis' && /gastritis/i.test(r.sign)) leak = true;
    $$('.sp-seal')[r.seals.findIndex((x) => x.ok)].click(); await sleep(r.repair || r.chainStep ? 420 : 30);
  }
  assert(ok && kinds.Decode && kinds.Spot, 'signs are asked both ways, one right seal each: ' + Object.keys(kinds).join(', '));
  assert(!leak && S.hint(deck.cards[0]) === '____ is inflammation of the stomach', 'a definition that names its own term is blanked');
  assert(AR._game().right === 12, 'and a perfect run reads all twelve');
  assert(S.known() > 0 && E.S().mastery.parts.cardi !== undefined, 'answers move the cards');

  console.log('\n5. Rune Forge');
  assert(S.term(deck.cards[1]).build.join('+') === 'cardi+my+pathy', 'a word the Lexicon reads is forged from real parts');
  assert(S.term(deck.cards[5]).build.map((x) => x.split(':')[1]).join(' ') === 'acute renal failure', 'a phrase is forged from its words');
  assert(K.shardsOf('photosynthesis').join('') === 'photosynthesis' && K.shardsOf('photosynthesis').length >= 3, 'a plain word from runs of its letters');
  assert(S.term(deck.cards[4]) === null, 'and an abbreviation is left to the other games');
  AR.startMode('forge');
  const shapes = {}; let shards = 0;
  for (let i = 0; i < 14 && !AR._game().over; i++) {
    const G = AR._game(); await until(() => (G.round && !G.busy) || G.over, 5000); if (G.over) break;
    const r = G.round; shapes[r.kind] = 1; if (r.need[0][0] === '~') shards++;
    const hit = (id) => $$('#fg-tray .frag').find((n) => n.dataset.id === id).click();
    if (r.kind === 'build') { r.need.forEach(hit); $('#fg-strike').click(); }
    else if (r.kind === 'finish') hit(r.missing);
    else if (r.kind === 'break') r.cuts.slice().forEach((c) => { const n = $(`.fg-cut[data-at="${c}"]`); if (n) n.click(); });
    else { $$('#fg-billet .frag')[r.at].click(); await sleep(420); hit(r.real); }
    await sleep(170);
  }
  await until(() => $('.ar-endcard'), 4000);
  assert(AR._game().done === 10 && AR._game().cracks === 0, 'ten forges run to the end: ' + Object.keys(shapes).join(', '));
  assert(shards > 0, 'including words the Lexicon cannot read');

  console.log('\n6. Reed Slice');
  AR.startMode('slice'); await sleep(100);
  assert(deck.cards.some((c) => S.hint(c, 140) === $('#sl-mean').textContent), 'the prompt is a definition from the set');
  await sleep(2600);
  $('#arcade-back').click();
  assert($('#arcade-menu').style.display === 'grid', 'and back returns to the games');

  console.log('\n7. the set stays the player\'s');
  assert(window.__pwned === 0 && !$$('#s-arcade img').length, 'nothing in a card became an element');
  assert(!window.__RD_DATA.TERMS.photosynthesis, 'nothing joined the corpus');
  K._flush(); K._reload();
  assert(K.source() && K.source().name === deck.name, 'the set is still in play after a reload');
  $('#ac-source .seg-btn').click();
  assert(K.source() === null && !$('#ac-play'), 'one press goes back to the Lexicon');
  AR.startMode('match');
  assert($$('.seal-tile').length === 12 && !$('.match-grid.own'), 'whose games are what they were');
  AR.backToMenu();
  K.play(K.shelf().decks[0].id); $('#ac-flip').click();
  assert(K.shelf().decks[0].cards[0].b === 'gastritis', 'sides swap from the same row');
  const small = K.addDeck('Two', [{ f: 'a', b: 'b' }, { f: 'c', b: 'd' }], 'text');
  assert(!K.playable(small), 'a set too small to ask a fair question is not offered');
  K.addDeck('Short', ['MI', 'BP', 'HR', 'RR'].map((f, i) => ({ f, b: 'meaning ' + i })), 'text');
  K.play(K.shelf().decks[0].id);
  assert($('.arcade-card[data-mode="forge"]').disabled && !$('.arcade-card[data-mode="match"]').disabled, 'a set with nothing to build closes the forge only');
  summary(errors);
})();
