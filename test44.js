/* test44 — THE GUEST SCROLL: Quizlet and Anki, in and out.

   A deck from outside is thousands of cards nobody verified. What this suite
   guards is that the game can use one without becoming it:

     1. IT READS WHAT THE APPS WRITE. Quizlet's export, Anki's Notes in Plain
        Text with its #headers, HTML, cloze and sound tags, quoted fields that
        hold line breaks, custom separators, definition-first decks.
     2. THE LEXICON READS A GUEST WORD ONLY THE WAY IT WOULD WRITE ONE. Every
        reading is re-spelled by `wordOf` and kept only if it comes out letter
        for letter; every corpus term is found by the search alone; a list of
        real words that only LOOK like parts is never read in full.
     3. NOTHING IN A DECK IS EVER MARKUP. A card carrying an <img onerror> is
        imported, listed, looked inside and played, and nothing runs.
     4. THE DECK STAYS THE PLAYER'S. Verified parts go to the mastery model;
        a card the parts cannot read touches nothing but its own tally; no
        guest word joins the corpus; starting the campaign over keeps the shelf;
        a torn shelf costs the shelf, never the page.
     5. THE LEXICON GOES OUT in the shapes Anki and Quizlet import, and comes
        back in through this same importer intact.
     6. ANKI, LIVE — AnkiConnect is asked first, sent only what it can take, and
        a closed Anki is a sentence, not an exception.
*/
const { boot, sleep, until, assert, summary } = require('./testlib');

(async () => {
  const { window, errors } = await boot();
  const doc = window.document;
  const D = window.__RD_DATA, E = window.__RD_ENG, AR = window.__RD_ARCADE, K = window.__RD_DECK;
  const PARTS = D.PARTS, TERMS = D.TERMS;
  const $ = (s) => doc.querySelector(s);
  const $$ = (s) => Array.from(doc.querySelectorAll(s));

  assert(!!K && typeof K.parse === 'function', 'the Guest Scroll module is loaded');

  console.log('\n1. IT READS WHAT THE APPS WRITE');

  const qz = K.parse('gastritis\tinflammation of the stomach\ncardi/o\theart\n"floating" ribs\tribs 11 and 12\n\n');
  assert(qz.cards.length === 3, 'a Quizlet export (tab, new line) gives one card per line');
  assert(qz.cards[2].f === '"floating" ribs',
    'a Quizlet term that starts with a quote mark keeps it, rather than swallowing the deck');

  const semi = K.parse('gastritis, inflammation of the stomach;arthralgia, pain in a joint;cardi/o, heart;');
  assert(semi.cards.length === 3 && semi.cards[1].f === 'arthralgia',
    'a Quizlet export with a custom mark between cards is split on it');

  const anki = '#separator:tab\n#html:true\n#notetype column:1\n#deck column:2\n#tags column:5\n' +
    'Basic\tMed\t<b>cardiomegaly</b>\t"enlarged<br>heart\nof the patient"\tcardio\n' +
    'Cloze\tMed\t{{c1::nephritis::kidney}}\tinflammation &amp; the kidney [sound:n.mp3]\tx\n';
  const ak = K.parse(anki);
  assert(ak.source === 'anki' && ak.cards.length === 2, 'Anki\'s #headers are read and the notes come through');
  assert(ak.cards[0].f === 'cardiomegaly', 'the notetype and deck columns are never taken for a face');
  assert(ak.cards[0].b === 'enlarged heart of the patient', 'a quoted field holding a line break stays one field');
  assert(ak.cards[1].f === 'nephritis', 'a cloze deletion is read as its answer');
  assert(ak.cards[1].b === 'inflammation & the kidney', 'HTML entities decode and sound tags are dropped');

  const flipped = K.parse('inflammation of the stomach - gastritis\npain in a joint - arthralgia\n' +
    'slow heart rate - bradycardia\nabnormally fast breathing - tachypnea');
  assert(flipped.sep === ' - ' && flipped.flipped, 'a dash-separated, definition-first deck is detected');
  assert(flipped.cards[0].f === 'gastritis', 'and turned term-first');

  const dup = K.parse('gastritis\tinflammation of the stomach\nGastritis\tinflammation of the stomach\nlonely line\n');
  assert(dup.cards.length === 1 && dup.skipped === 2, 'duplicates and one-sided lines are counted, not kept');

  console.log('\n2. THE LEXICON READS A GUEST WORD ONLY THE WAY IT WOULD WRITE ONE');

  /* every corpus term must be found by the search with the corpus shortcut off,
     and found as its own verified build — the search is the thing guest words get */
  const lost = Object.keys(TERMS).filter((id) => {
    const T = TERMS[id], a = K.analyse(T.spell || id, { noCorpus: true });
    return a.kind !== 'read' || a.build.join('+') !== T.build.join('+');
  });
  assert(lost.length === 0, `the search reads all ${Object.keys(TERMS).length} corpus terms as their verified builds` +
    (lost.length ? ' — not ' + lost.join(', ') : ''));

  const guests = { cardiomyopathy: 'cardi+my+pathy', myocarditis: 'my+cardi+itis', otalgia: 'ot+algia',
    polyneuropathy: 'poly+neur+pathy', encephalopathy: 'encephal+pathy', bronchoscopy: 'bronch+scopy',
    endoscopy: 'endo+scopy', leukemia: 'leuk+emia', hepatic: 'hepat+ic' };
  Object.keys(guests).forEach((w) => {
    const a = K.analyse(w);
    assert(a.kind === 'read' && a.build.join('+') === guests[w], `${w}, never taught, reads as ${guests[w]}`);
    assert(!Object.keys(TERMS).some((id) => (TERMS[id].spell || id) === w), `${w} is a guest word, not a corpus one`);
  });
  const everyRead = Object.keys(guests).every((w) => AR.wordOf(K.analyse(w).build).word === w);
  assert(everyRead, 'every guest reading re-spells to its word through wordOf, letter for letter');

  /* words that look like they hold parts and do not, or only partly */
  ['anemia', 'myelin', 'glaucoma', 'pathology', 'pregnant', 'tonsillitis', 'thrombocytopenia', 'myopia', 'atrophy', 'CHF']
    .forEach((w) => assert(K.analyse(w).kind !== 'read', `${w} is not read in full`));
  assert(K.analyse('pregnant').kind === 'plain', '-ant is never guessed at the end of a word');
  const tp = K.analyse('thrombocytopenia');
  assert(tp.kind === 'some' && tp.pieces.map((p) => p.id).join(',') === 'thromb,penia',
    'a partly-read word names only the ends it can vouch for');
  assert(K.analyse('ia').kind !== 'part' && K.analyse('-ia').kind === 'part' &&
    K.analyse('-ia').id === 'ia', 'a two-letter part is only trusted when the card marks it as one');
  assert(K.analyse('cardi/o').id === 'cardi' && K.analyse('-itis').id === 'itis' && K.analyse('hypo-').id === 'hypo',
    'part cards are recognised in the notations decks write them in');
  assert(K.analyse('Gastritis (gas-TRY-tis)').kind === 'read', 'a pronunciation in brackets does not hide the word');

  console.log('\n3. NOTHING IN A DECK IS EVER MARKUP');

  window.__pwned = 0;
  const evil = [
    'gastritis\t<img src=x onerror="window.__pwned=1">inflammation',
    '<img src=x onerror="window.__pwned=2">\tworse',
    'arthralgia\tpain in a joint',
    'cardi/o\theart',
    'slow heart rate\t<script>window.__pwned=3</script>no',
    '-itis\tinflammation'
  ].join('\n');
  const before = $$('img').length;
  AR.open('hub');
  await until(() => $('#ac-guest'), 4000, 'the guest strip on the Hall menu');
  K.openShelf();
  await until(() => $('#gs-paste'), 3000, 'the shelf');
  $('#gs-name').value = '<b>Mine</b>';
  $('#gs-paste').value = evil;
  $('#gs-paste-go').click();
  await sleep(80);
  assert($('#arcade-menu').style.display === 'grid' && !!$('#ac-play'), 'a set pasted in lands on the games, in play');
  K.openShelf();
  const deck = K.shelf().decks[0];
  assert(deck && deck.name === '<b>Mine</b>', 'a deck named with markup keeps the name as text');
  assert(!$('#gs-decks b b') && $('#gs-decks .gs-name').textContent === '<b>Mine</b>', 'and the shelf shows it as text');
  $('#gs-decks [data-act="look"]').click();
  await until(() => $('#gs-list li'), 2000, 'look inside');
  assert($$('#gs-list li').length === deck.cards.length, 'look inside lists every card');
  K.start(deck.id);
  for (let i = 0; i < 6 && K._game(); i++) {
    const o = $$('#gs-opts .trial-opt:not([disabled])')[0];
    if (o) o.click(); else { const c = $('.fg-cut'); if (c) c.click(); }
    await sleep(30);
    const n = $('#gs-next'); if (n && !n.hidden) n.click();
    await sleep(30);
  }
  await sleep(120);
  assert($$('img').length === before && $$('#arcade-stage script').length === 0,
    'no image or script from a card ever became an element');
  assert(window.__pwned === 0, 'and nothing in the deck ran');
  K.removeDeck(deck.id);

  console.log('\n4. THE DECK STAYS THE PLAYER\'S');

  E.setS(E.newGame());
  const mastery = () => window.JSON.stringify(E.S().mastery.parts);
  const text = ['cardiomyopathy\tdisease of the heart muscle', 'otalgia\tear pain',
    'myocarditis\tinflammation of the heart muscle', 'subcutaneous\tbeneath the skin',
    'CHF\tcongestive heart failure', 'MI\tmyocardial infarction', 'BP\tblood pressure', 'q.i.d.\tfour times a day',
    'NPO\tnothing by mouth', 'PRN\tas needed'].join('\n');
  const res = K.parse(text);
  const d2 = K.addDeck('Cardio', res.cards, 'quizlet');
  const t = K.tally(d2.cards);
  assert(t.read === 4 && t.plain === 6, `the tally counts what the Lexicon reads (${t.read} read, ${t.plain} not)`);
  assert(!TERMS.cardiomyopathy && !Object.keys(TERMS).some((id) => TERMS[id].spell === 'otalgia'),
    'importing a deck adds nothing to the verified corpus');

  /* a plain card is played and the mastery model does not move */
  const plain = d2.cards.find((c) => c.f === 'CHF');
  const m0 = mastery();
  K.start(d2.id);
  let G = K._game();
  G.picks = [plain, d2.cards.find((c) => c.f === 'otalgia')];
  G.i = -1; G.cuts = 1;   // skip the opening cut so the second card is read
  $('#gs-next').hidden = false; $('#gs-next').click();
  await sleep(30);
  assert(G.round && G.round.kind === 'read' && $('.gs-term').textContent === 'CHF', 'a card the parts cannot read is played as recall');
  const opts = $$('#gs-opts .trial-opt');
  assert(opts.length === 4, 'with four choices drawn from the deck itself');
  assert(opts.filter((o) => o.textContent === plain.b).length === 1, 'its own definition is among them exactly once');
  assert(!$('#gs-ask').textContent.includes(plain.b), 'and the question does not carry its answer');
  opts.find((o) => o.textContent === plain.b).click();
  await sleep(30);
  assert(mastery() === m0, 'answering a card the Lexicon cannot read leaves the mastery model alone');
  assert(plain.s === 1 && plain.r === 1, 'and moves that card\'s own tally');
  assert($('#gs-reveal').textContent.includes('Your card'), 'the reveal labels the definition as the player\'s');

  /* a readable card goes to the parts it is made of */
  $('#gs-next').click(); await sleep(30);
  assert(G.round.kind === 'read' && $('.gs-term').textContent === 'otalgia', 'a readable card can be read');
  const right = $$('#gs-opts .trial-opt').find((o) => o.textContent === 'ear pain');
  right.click(); await sleep(30);
  const mp = E.S().mastery.parts;
  assert(mp.ot.seen > 0 && mp.algia.seen > 0, 'answering otalgia trains ot/o and -algia in the mastery model');
  assert($$('#gs-reveal .gs-piece').map((n) => n.querySelector('b').textContent).join('+') === 'ot/o+-algia',
    'and the reveal names each piece in the Lexicon\'s own notation');

  /* the CUT round */
  $('#gs-next').click(); await sleep(60);
  assert($('.ar-endcard') && /right/.test($('.ar-breakdown').textContent), 'a session ends on the Hall\'s own end card');
  assert(E.S().arcade.deck && E.S().arcade.deck.plays === 1, 'and the Hall keeps a shelf for it');
  assert(!!$('#ar-shelf'), 'the end card offers the way back to the shelf');
  K.start(d2.id);
  G = K._game();
  G.picks = [d2.cards.find((c) => c.f === 'cardiomyopathy')]; G.i = -1; G.cuts = 0;
  $('#gs-next').hidden = false; $('#gs-next').click(); await sleep(30);
  assert(G.round.kind === 'cut', 'the first readable word of a session is cut, not read');
  assert($$('#gs-billet .ltr').map((n) => n.textContent).join('') === 'CARDIOMYOPATHY', 'its letters are laid on the anvil');
  assert(G.round.cuts.join(',') === '6,9', 'the seams are where wordOf put them — cardio|myo|pathy');
  const cut = (i) => $$('#gs-billet .fg-cut')[i - 1].click();
  cut(2); await sleep(20);
  assert(/inside/.test($('#gs-reveal').textContent) && G.round.missed, 'a cut through a piece names the piece it fell inside');
  cut(6); await sleep(20); cut(9); await sleep(40);
  assert(G.busy && !$('#gs-next').hidden, 'finding every seam ends the round');
  assert(G.score === 0 && G.streak === 0, 'a cut that missed once scores nothing');
  $('#gs-next').click(); await sleep(60);

  /* storage */
  K._flush();
  const raw = window.localStorage.getItem(K.KEY);
  assert(raw && JSON.parse(raw).decks.some((d) => d.id === d2.id), 'the shelf lives under its own key');
  E.Save.clear();
  assert(window.localStorage.getItem(K.KEY) === raw, 'starting the campaign over does not throw the decks away');
  window.localStorage.setItem(K.KEY, '{"decks":[{"id":"x","cards":"nope"},{"id":"y","name":7,"cards":[{"f":"a","b":"b"},null,{"f":3}]}]}');
  const sh = K._reload();
  assert(sh.decks.length === 1 && sh.decks[0].cards.length === 1, 'a torn shelf costs the torn deck and the torn cards, not the shelf');
  window.localStorage.setItem(K.KEY, '{not json');
  assert(K._reload().decks.length === 0, 'and a shelf that will not parse is an empty shelf');
  K.openShelf(); await sleep(40);
  assert(!!$('#gs-decks .gs-empty'), 'which the screen says plainly');
  window.localStorage.setItem(K.KEY, raw); K._reload();

  console.log('\n5. THE LEXICON GOES OUT, AND COMES BACK IN');

  const at = K.ankiText('all');
  const lines = at.trim().split('\n');
  assert(lines[0] === '#separator:tab' && lines[1] === '#html:true' && /^#deck:Remy Dee::Lexicon$/m.test(at),
    'the Anki file opens with the headers Anki\'s importer reads');
  const rows = lines.filter((l) => !l.startsWith('#'));
  assert(rows.length === Object.keys(TERMS).length + Object.keys(PARTS).length,
    `every verified term and part goes out (${rows.length})`);
  assert(rows.every((r) => r.split('\t').length === 3), 'each row is front, back, tags');
  const back = K.parse(at);
  assert(back.cards.length === rows.length, 'the Anki file comes back through the importer card for card');
  const reread = back.cards.filter((c) => K.analyse(c.f).kind === 'read').length;
  assert(reread === Object.keys(TERMS).length, 'and every term in it reads in full on the way back');
  assert(back.cards.filter((c) => K.analyse(c.f).kind === 'part').length === Object.keys(PARTS).length,
    'and every part is recognised as a part');
  const qt = K.quizletText('all').trim().split('\n');
  assert(qt.length === rows.length && qt.every((l) => l.split('\t').length === 2 && !/[<>]/.test(l)),
    'the Quizlet text is one plain tab-separated card a line, no markup');
  assert(K.parse(K.quizletText('all')).cards.length === rows.length, 'and it re-imports whole');
  E.setS(E.newGame());
  assert(K.exportRows('shaky').length === 0, 'a fresh save has no shaky parts to send');
  E.S().mastery.parts.cardi.wrong = 3;
  const sk = K.exportRows('shaky');
  assert(sk.some((r) => r.front === 'cardi/o') && sk.every((r) => r.kind === 'part' ? r.front === 'cardi/o' : true),
    'the shaky set is the parts the player keeps missing, and the terms that hold them');

  console.log('\n6. ANKI, LIVE');

  const calls = [];
  const fake = (reply) => async (url, init) => {
    const body = JSON.parse(init.body); calls.push(body.action);
    assert(url === 'http://127.0.0.1:8765' && body.version === 6, `AnkiConnect is asked (${body.action})`);
    return { json: async () => ({ result: reply(body), error: null }) };
  };
  K._setFetch(fake((b) => ({
    requestPermission: { permission: 'granted', requireApikey: false, version: 6 },
    deckNames: ['Pharm', 'Med Term'],
    findNotes: [11, 12, 13],
    notesInfo: [{ fields: { Front: { value: '<div>otalgia</div>', order: 0 }, Back: { value: 'ear pain', order: 1 } } },
      { fields: { Back: { value: 'kidney', order: 1 }, Front: { value: 'nephr/o', order: 0 } } },
      { fields: { Text: { value: 'only one field', order: 0 } } }],
    modelNames: ['Basic', 'Cloze'], modelFieldNames: ['Front', 'Back'], createDeck: 1,
    canAddNotes: b.params.notes ? b.params.notes.map((n, i) => i % 2 === 0) : [],
    addNotes: b.params.notes ? b.params.notes.map(() => 1) : []
  }[b.action])));
  const names = await K.ankiDecks();
  assert(calls[0] === 'requestPermission' && names.join() === 'Med Term,Pharm', 'permission is asked before anything else');
  const pulled = await K.ankiPull('Med Term');
  assert(pulled.cards.length === 2 && pulled.cards[0].f === 'otalgia' && pulled.cards[1].f === 'nephr/o',
    'notes are read field-order first, HTML stripped, one-field notes skipped');
  calls.length = 0;
  const pushed = await K.ankiPush('all');
  const total = Object.keys(TERMS).length + Object.keys(PARTS).length;
  assert(calls.indexOf('canAddNotes') >= 0 && calls.indexOf('canAddNotes') < calls.indexOf('addNotes'),
    'Anki is asked which notes it can take before any are sent');
  assert(pushed.added === Math.ceil(total / 2) && pushed.skipped === Math.floor(total / 2),
    'only the notes Anki can take are sent, and the rest are counted as already there');
  K._setFetch(async () => { throw new TypeError('Failed to fetch'); });
  let why = '';
  try { await K.ankiDecks(); } catch (e) { why = K.acWhy(e); }
  assert(/AnkiConnect/.test(why) && /2055492159/.test(why), 'a closed Anki is a sentence that names the add-on');
  K._setFetch(fake(() => ({ permission: 'denied' })));
  try { await K.ankiDecks(); why = ''; } catch (e) { why = K.acWhy(e); }
  assert(/said no/.test(why), 'and a refusal in Anki is told apart from a closed Anki');
  K._setFetch(null);

  console.log('\n7. THE HALL\'S FIFTH DOOR');
  AR.backToMenu();
  await until(() => $('#ac-guest'), 2000, 'the menu');
  const sub = $('#ac-guest .ac-sub').textContent.trim();
  assert(sub.split(/\s+/).length < 5, `its instruction is under five words too ("${sub}")`);
  assert($$('.arcade-card:not(.ac-guest)').length === 4, 'the square of four is still four');
  $('#ac-guest').click();
  await until(() => $('#gs-src'), 2000, 'the shelf from the menu');
  assert($$('#gs-src .seg-btn').length === 3, 'a deck can come in pasted, as a file, or live from Anki');
  $$('#gs-src .seg-btn')[1].click(); await sleep(20);
  assert(!!$('#gs-file') && /apkg/.test($('#gs-src-body').textContent), 'the file door says what to do with an .apkg');
  $('#arcade-back').click(); await sleep(40);
  assert($('#arcade-menu').style.display === 'grid', 'and the back arrow returns to the Hall menu');

  summary(errors);
})();
