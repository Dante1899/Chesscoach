// Prüft das „Vorausdenken“ ohne Oberfläche (web/js/predict.js und die Helfer dazu in coach.js, profile.js, advisor.js):
// Antworten zur Frage „Was antwortet der Gegner?“ (regelgerecht, verschieden, tatsächlicher Zug dabei, wiederholbar,
// nichts Abwegiges), Fälle ohne Frage, Häufigkeit, Planfrage (ein passender und zwei unpassende Pläne, beide Sprachen),
// Wertung im Lernstand und Empfehlung im Einstieg.
// Aufruf: node tests/predict-test.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
const I18n = require(path.join(dir, 'i18n.js'));
require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
const E = require(path.join(dir, 'engine.js'));
const Coach = require(path.join(dir, 'coach.js'));
const Predict = require(path.join(dir, 'predict.js'));
const Profile = require(path.join(dir, 'profile.js'));
const Advisor = require(path.join(dir, 'advisor.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const SC = globalThis.SC, C = SC.Chess, O = globalThis.SC_OPENINGS;
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
const P = (fen) => new C.Position(fen);
const play = (ucis) => C.replay(C.START_FEN, ucis);
const sans = (pos, r) => r.options.map((o) => pos.san(pos.moveFromUci(o.uci))).join(' ');

// ---------- Stellungen sammeln: Buchstellungen aller Eröffnungen und Stellungen aus zufälligen Fortsetzungen ----------
const rnd = Predict.seeded(20240607);
const samples = []; // { pos, uci (tatsächliche Antwort), book (andere Buchzüge) }
for (const o of O) {
  const book = SC.Book.forOpening(o);
  for (let run = 0; run < 3; run++) {
    const pos = play([]);
    for (let ply = 0; ply < 60; ply++) {
      const legal = pos.legal();
      if (!legal.length || pos.result()) break;
      const entries = book.lookup(pos);
      const pick = entries.length ? entries[Math.floor(rnd() * entries.length)].uci : pos.uci(legal[Math.floor(rnd() * legal.length)]);
      if (ply >= 3) samples.push({ pos: play(histOf(pos)), uci: pick, book: entries.filter((e) => e.uci !== pick) });
      pos.make(pos.moveFromUci(pick));
    }
  }
}
function histOf(pos) {
  // Zugfolge einer Stellung als UCI-Liste (aus der Zughistorie zurückgewonnen)
  const moves = pos.hMove.slice(0, pos.ply), out = [], p = play([]);
  for (const m of moves) { out.push(p.uci(m)); p.make(m); }
  return out;
}
check('Genug Stellungen für die Prüfung gesammelt', samples.length > 1500, String(samples.length));

// ---------- Frage 1: Antworten zur Wahl ----------
let asked = 0, none = 0;
const bad = { count: [], illegal: [], dup: [], real: [], right: [], src: [], repeat: [], hang: [], blocked: [], mutated: [] };
const srcCount = { book: 0, engine: 0, natural: 0 };
samples.forEach((s, i) => {
  const before = s.pos.fen ? s.pos.fen() : JSON.stringify(Array.from(s.pos.board));
  const blocked = Predict.replyBlocked(s.pos, s.uci);
  const r = Predict.replyOptions({ pos: s.pos, uci: s.uci, book: s.book, rng: Predict.seeded(i + 1) });
  const after = s.pos.fen ? s.pos.fen() : JSON.stringify(Array.from(s.pos.board));
  if (before !== after) bad.mutated.push(i);
  if (blocked && r) bad.blocked.push(i);
  if (!r) { none++; return; }
  asked++;
  const legal = new Set(s.pos.legal().map((m) => s.pos.uci(m)));
  const ucis = r.options.map((o) => o.uci);
  if (ucis.length !== 3) bad.count.push(i);
  if (!ucis.every((u) => legal.has(u))) bad.illegal.push(i);
  if (new Set(ucis).size !== ucis.length || new Set(r.options.map((o) => s.pos.san(s.pos.moveFromUci(o.uci)))).size !== ucis.length) bad.dup.push(i);
  if (!ucis.includes(s.uci)) bad.real.push(i);
  if (!r.options[r.right] || r.options[r.right].uci !== s.uci || r.options[r.right].src !== 'real' || r.options.filter((o) => o.src === 'real').length !== 1) bad.right.push(i);
  const bookSet = new Set(s.book.map((e) => e.uci));
  for (const o of r.options) {
    if (o.src === 'real') continue;
    if (!(o.src in srcCount)) { bad.src.push(i); continue; }
    srcCount[o.src]++;
    if ((o.src === 'book') !== bookSet.has(o.uci)) bad.src.push(i);
    // nichts Abwegiges: Ein Ablenker stellt höchstens einen Bauern ein – oder so viel wie die tatsächliche Antwort
    if (o.src !== 'book') {
      const limit = Math.max(Predict.RISK_LIMIT, Predict.risk(s.pos, s.pos.moveFromUci(s.uci)));
      if (Predict.risk(s.pos, s.pos.moveFromUci(o.uci)) > limit) bad.hang.push(i);
    }
  }
  const again = Predict.replyOptions({ pos: s.pos, uci: s.uci, book: s.book, rng: Predict.seeded(i + 1) });
  if (JSON.stringify(again) !== JSON.stringify(r)) bad.repeat.push(i);
});
const none0 = (list) => list.length === 0;
const where = (list) => list.slice(0, 3).map((i) => histOf(samples[i].pos).join(' ') + ' → ' + samples[i].uci).join(' ¦ ');
check('Für die allermeisten Stellungen gibt es eine Frage', asked > samples.length * 0.9, `${asked} mit, ${none} ohne`);
check('Immer genau drei Antworten', none0(bad.count), where(bad.count));
check('Alle Antworten sind regelgerechte Züge', none0(bad.illegal), where(bad.illegal));
check('Keine Antwort kommt doppelt vor (auch nicht in der Schreibweise)', none0(bad.dup), where(bad.dup));
check('Die tatsächliche Antwort ist immer dabei', none0(bad.real), where(bad.real));
check('„right“ zeigt auf die tatsächliche Antwort, und nur sie trägt die Herkunft „real“', none0(bad.right), where(bad.right));
check('Herkunft der Ablenker stimmt: „book“ genau für andere Buchzüge', none0(bad.src), where(bad.src));
check('Ablenker aus dem Buch und naheliegende Züge kommen beide vor', srcCount.book > 100 && srcCount.natural > 100, JSON.stringify(srcCount));
check('Kein Ablenker stellt mehr als einen Bauern ein – außer die tatsächliche Antwort tut es auch', Predict.RISK_LIMIT === 100 && none0(bad.hang), where(bad.hang));
check('Mit gleichem Startwert entsteht dieselbe Frage', none0(bad.repeat), where(bad.repeat));
check('Keine Frage, wo replyBlocked abrät', none0(bad.blocked), where(bad.blocked));
check('Die Stellung bleibt beim Erzeugen unverändert', none0(bad.mutated), where(bad.mutated));
{
  // unterschiedliche Startwerte mischen unterschiedlich – die richtige Antwort steht nicht immer an derselben Stelle
  const s = samples.find((x) => x.book.length >= 2);
  const spots = new Set();
  for (let seed = 1; seed <= 40; seed++) spots.add(Predict.replyOptions({ pos: s.pos, uci: s.uci, book: s.book, rng: Predict.seeded(seed) }).right);
  check('Die richtige Antwort steht mal an erster, mal an zweiter, mal an dritter Stelle', spots.size === 3, Array.from(spots).join(','));
}
{
  // Buchzüge gehen vor: Stehen zwei andere Buchzüge bereit, sind beide Ablenker Theorie
  const withBook = samples.filter((x) => x.book.length >= 2).slice(0, 200);
  const all = withBook.every((s, i) => { const r = Predict.replyOptions({ pos: s.pos, uci: s.uci, book: s.book, rng: Predict.seeded(i) }); return r && r.options.filter((o) => o.src === 'book').length === 2; });
  check('Zwei andere Buchzüge → beide Ablenker stammen aus dem Buch', withBook.length > 50 && all, String(withBook.length));
}

// ---------- Kandidaten des Rechenkerns als Ablenker ----------
{
  const pos = play(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3']); // ruhige Stellung, Schwarz am Zug
  const an = E.run('analyze', { start: C.START_FEN, moves: histOf(pos), multipv: 4, timeMs: 300, minDepth: 5, maxMs: 1500, threat: false });
  const real = an.lines[0].move;
  const r = Predict.replyOptions({ pos, uci: real, book: [], engine: an.lines, rng: Predict.seeded(3) });
  const eng = r ? r.options.filter((o) => o.src === 'engine') : [];
  check('Ohne Buchzüge kommen die Ablenker aus den Kandidaten des Rechenkerns', !!r && eng.length >= 1 && eng.every((o) => an.lines.some((l) => l.move === o.uci)), r ? sans(pos, r) : 'keine Frage');
  // ein Kandidat, der weit hinter dem besten Zug liegt, wird kein Ablenker „aus der Berechnung“
  const far = [{ move: real, score: 50 }, { move: 'a7a6', score: 50 - Predict.ENGINE_MARGIN - 1 }, { move: 'h7h6', score: -450 }];
  const near = Predict.replyOptions({ pos, uci: real, book: [], engine: [{ move: real, score: 50 }, { move: 'a7a6', score: 50 - Predict.ENGINE_MARGIN }, { move: 'h7h6', score: 40 }], rng: Predict.seeded(3) });
  check('Kandidaten in Reichweite des besten Zugs werden Ablenker', !!near && near.options.filter((o) => o.src === 'engine').map((o) => o.uci).sort().join() === 'a7a6,h7h6');
  const r2 = Predict.replyOptions({ pos, uci: real, book: [], engine: far, rng: Predict.seeded(3) });
  check('Weit abgeschlagene Kandidaten gelten nicht als Kandidaten', !!r2 && r2.options.every((o) => o.src !== 'engine'), r2 ? r2.options.map((o) => o.uci + ':' + o.src).join(' ') : '');
  // spielt der schwache Computer selbst den abgeschlagenen Zug, dürfen gleich schwache Kandidaten daneben stehen
  const r3 = Predict.replyOptions({ pos, uci: 'a7a6', book: [], engine: [{ move: 'd7d5', score: 50 }, { move: 'a7a6', score: -400 }, { move: 'h7h6', score: -410 }], rng: Predict.seeded(3) });
  check('Neben einem schwachen tatsächlichen Zug sind gleich schwache Kandidaten erlaubt', !!r3 && r3.options.some((o) => o.uci === 'h7h6' && o.src === 'engine') && r3.options.some((o) => o.uci === 'd7d5'),
    r3 ? r3.options.map((o) => o.uci + ':' + o.src).join(' ') : '');
  // unbrauchbare Angaben des Rechenkerns (regelwidrig, doppelt, kaputt) werden übergangen
  const junk = [{ move: real, score: 10 }, { move: real, score: 10 }, { move: 'e1e8', score: 9 }, { move: 42, score: 9 }, null, { move: 'd7d5' }];
  const r4 = Predict.replyOptions({ pos, uci: real, book: [{ uci: 'zzzz' }, null, { uci: real }], engine: junk, rng: Predict.seeded(5) });
  const legal = new Set(pos.legal().map((m) => pos.uci(m)));
  check('Kaputte Angaben aus Buch und Rechenkern führen nie zu regelwidrigen oder doppelten Antworten',
    !!r4 && r4.options.length === 3 && r4.options.every((o) => legal.has(o.uci)) && new Set(r4.options.map((o) => o.uci)).size === 3);
}
{
  // Dame hängt nicht als Ablenker: In dieser Stellung könnte die schwarze Dame auf viele Felder ziehen, wo sie geschlagen wird
  const pos = P('r1b1kbnr/pppp1ppp/2n5/4p1q1/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 4 4');
  let hung = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const r = Predict.replyOptions({ pos, uci: 'g5g2', book: [], rng: Predict.seeded(seed) });
    if (!r) { hung = -1; break; }
    for (const o of r.options) if (o.src !== 'real' && Predict.risk(pos, pos.moveFromUci(o.uci)) > 100) hung++;
  }
  check('Kein Ablenker stellt die Dame ein, wenn die tatsächliche Antwort solide ist', hung === 0, String(hung));
  // stellt der Computer selbst die Dame ein, darf ein Ablenker ähnlich schlecht sein – aber nie regelwidrig
  const blunder = 'g5d2';
  const r = Predict.replyOptions({ pos, uci: blunder, book: [], rng: Predict.seeded(1) });
  check('Auch zu einem groben Fehler des Computers entsteht eine regelgerechte Frage', !!r && r.options.length === 3 && r.options[r.right].uci === blunder);
}
{
  // Matt in einem Zug zulassen: nur, wenn es die tatsächliche Antwort auch tut
  const pos = P('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'); // Schäfermatt droht auf f7
  let mates = 0, n = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const r = Predict.replyOptions({ pos, uci: 'g7g6', book: [], rng: Predict.seeded(seed) });
    if (!r) continue;
    n++;
    for (const o of r.options) if (o.src !== 'real' && Predict.allowsMate(pos, pos.moveFromUci(o.uci))) mates++;
  }
  check('Kein Ablenker lässt ein Matt in einem Zug zu, wenn die tatsächliche Antwort es verhindert', n > 0 && mates === 0, `${mates} in ${n} Fragen`);
  check('allowsMate erkennt das Schäfermatt', Predict.allowsMate(pos, pos.moveFromUci('g8f6')) && !Predict.allowsMate(pos, pos.moveFromUci('g7g6')));
}

// ---------- Fälle ohne Frage ----------
{
  const one = P('k7/8/8/8/8/8/1r6/K7 w - - 0 1'); // der König kann nur den Turm schlagen
  const legalOne = one.legal();
  check('Stellung mit genau einem regelgerechten Zug', legalOne.length === 1, String(legalOne.length));
  check('Nur ein regelgerechter Zug → keine Frage', Predict.replyBlocked(one, one.uci(legalOne[0])) === 'few' && Predict.replyOptions({ pos: one, uci: one.uci(legalOne[0]), rng: Predict.seeded(1) }) === null);
  const two = P('k7/8/8/8/8/8/8/K6r w - - 0 1'); // Schach auf der Grundreihe: a2 oder b2
  check('Nur zwei regelgerechte Züge → keine Frage', two.legal().length === 2 && Predict.replyBlocked(two, two.uci(two.legal()[0])) === 'few');
  const mate = play(['f2f3', 'e7e5', 'g2g4']);
  check('Die Antwort setzt matt → keine Frage', Predict.replyBlocked(mate, 'd8h4') === 'end' && Predict.replyOptions({ pos: mate, uci: 'd8h4', rng: Predict.seeded(1) }) === null);
  check('Andere Antworten in derselben Stellung sind erlaubt', Predict.replyBlocked(mate, 'b8c6') === '');
  const stale = P('7k/5Q2/8/8/8/8/8/K7 w - - 0 1');
  check('Die Antwort setzt patt → keine Frage', Predict.replyBlocked(stale, 'f7g6') === 'end');
  // erzwungenes Zurückschlagen: 1.e4 d5 2.exd5 – Schwarz hat mit Dxd5 genau einen Schlagzug auf d5
  const recap = play(['e2e4', 'd7d5', 'e4d5']);
  check('Einziges Zurückschlagen auf dem Schlagfeld → keine Frage', Predict.replyBlocked(recap, 'd8d5') === 'recapture' && Predict.replyOptions({ pos: recap, uci: 'd8d5', rng: Predict.seeded(1) }) === null);
  check('Verzichtet der Computer auf das Zurückschlagen, lohnt die Frage', Predict.replyBlocked(recap, 'g8f6') === '' && !!Predict.replyOptions({ pos: recap, uci: 'g8f6', rng: Predict.seeded(1) }));
  // zwei Arten zurückzuschlagen: 1.e4 e5 2.Sf3 Sc6 3.d4 exd4 4.Sxd4 Sxd4? – Weiß schlägt nur mit der Dame; aber nach 3…exd4 hat Weiß Sxd4 und Dxd4
  const twoWays = play(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4']);
  check('Gibt es zwei Arten zurückzuschlagen, bleibt die Frage möglich', Predict.replyBlocked(twoWays, 'f3d4') === '');
  check('Regelwidrige oder fehlende Antwort → keine Frage', Predict.replyBlocked(recap, 'a1a8') === 'illegal' && Predict.replyOptions({ pos: recap, uci: 'a1a8' }) === null && Predict.replyOptions({ pos: recap }) === null && Predict.replyOptions(null) === null);
}
{
  // weniger als drei vernünftige Antworten: Schach durch den Turm – außer Dxb8 stellt jeder der drei Züge die Dame ein
  const pos = P('qR5k/8/8/8/8/8/8/6K1 b - - 0 1');
  const legal = pos.legal();
  const safe = legal.filter((m) => Predict.risk(pos, m) <= Predict.RISK_LIMIT).map((m) => pos.san(m));
  const real = legal.find((m) => Predict.risk(pos, m) <= Predict.RISK_LIMIT);
  const r = real ? Predict.replyOptions({ pos, uci: pos.uci(real), rng: Predict.seeded(1) }) : undefined;
  check('Kommen keine drei vernünftigen Antworten zusammen, gibt es keine Frage', legal.length >= 3 && safe.length > 0 && safe.length < 3 && r === null, `${legal.length} Züge, vernünftig: ${safe.join(' ')}`);
}

// ---------- Häufigkeit ----------
{
  const w = Predict.wantsReply;
  check('Aus → nie', !w({ mode: 'off', ply: 9, last: -1, top: -1, instructive: true }) && !w({ mode: 'kaputt', ply: 9, last: -1, top: -1, instructive: true }) && !w({}));
  check('Nie zum allerersten Zug (beide Farben)', !w({ mode: 'often', ply: 1, last: -1, top: -1, instructive: true }) && !w({ mode: 'often', ply: 2, last: -1, top: -1, instructive: true }) && !w({ mode: 'some', ply: 2, last: -9, top: -1, instructive: true }));
  check('Oft → ab dem zweiten Zug immer', w({ mode: 'often', ply: 3, last: 1, top: -1 }) && w({ mode: 'often', ply: 4, last: -1, top: -1 }) && w({ mode: 'often', ply: 5, last: 3, top: 3 }));
  check('Zu einem Zug, zu dem schon geantwortet wurde, wird nicht noch einmal gefragt (Zurücknehmen)', !w({ mode: 'often', ply: 5, last: 3, top: 5 }) && !w({ mode: 'often', ply: 5, last: 3, top: 7 }));
  check('Gelegentlich → frühestens jeder dritte eigene Zug, und dann zu einem lehrreichen Moment',
    !w({ mode: 'some', ply: 9, last: 5, top: 5, instructive: true }) && w({ mode: 'some', ply: 11, last: 5, top: 5, instructive: true }) && !w({ mode: 'some', ply: 11, last: 5, top: 5, instructive: false }));
  check('Gelegentlich → nach fünf Zügen ohne Frage auch ohne besonderen Anlass', !w({ mode: 'some', ply: 13, last: 5, top: 5, instructive: false }) && w({ mode: 'some', ply: 15, last: 5, top: 5, instructive: false }));
  // dieselbe Partie von 40 Zügen, jeder zweite Moment lehrreich: „gelegentlich“ fragt deutlich seltener als „oft“
  const count = (mode) => {
    let last = -1, top = -1, n = 0;
    for (let ply = 1; ply < 80; ply += 2) {
      if (w({ mode, ply, last, top, instructive: ply % 4 === 1 })) { n++; last = ply; top = ply; }
    }
    return n;
  };
  const often = count('often'), some = count('some'), off = count('off');
  check('Über eine Partie von 40 Zügen: oft > gelegentlich > aus', off === 0 && some >= 6 && some <= often / 2.5 && often === 39, `oft ${often}, gelegentlich ${some}, aus ${off}`);
  let maxGap = 0, minGap = 99;
  { let last = -1; for (let ply = 1; ply < 80; ply += 2) if (w({ mode: 'some', ply, last, top: last, instructive: false })) { if (last > 0) { maxGap = Math.max(maxGap, (ply - last) / 2); minGap = Math.min(minGap, (ply - last) / 2); } last = ply; } }
  check('Gelegentlich ohne jeden Anlass: genau alle fünf Züge', maxGap === 5 && minGap === 5, `${minGap}–${maxGap}`);
}

// ---------- Frage 2: Welcher Plan passt jetzt? ----------
const planSamples = [];
{
  const r2 = Predict.seeded(77);
  for (const o of O) {
    const book = SC.Book.forOpening(o);
    for (const side of [C.WHITE, C.BLACK]) {
      const pos = play([]);
      for (let ply = 0; ply < 70; ply++) {
        const legal = pos.legal();
        if (!legal.length || pos.result()) break;
        const entries = book.lookup(pos);
        if (!entries.length && pos.side === side && ply % 3 === 0) planSamples.push({ pos: play(histOf(pos)), side, ply });
        // nach dem Buch: mit Vorliebe schlagen und entwickeln, damit sich die Stellungen verändern
        let pick;
        if (entries.length) pick = entries[0].uci;
        else {
          const caps = legal.filter((m) => C.mCap(m) && pos.see(C.mTo(m), pos.side) > 0);
          const pool = caps.length && r2() < 0.7 ? caps : legal;
          pick = pos.uci(pool[Math.floor(r2() * pool.length)]);
        }
        pos.make(pos.moveFromUci(pick));
      }
    }
  }
}
check('Genug Stellungen außerhalb des Buchs für die Planfrage', planSamples.length > 200, String(planSamples.length));
for (const lang of ['de', 'en']) {
  I18n.set(lang);
  const L = lang === 'de' ? 'Deutsch' : 'English';
  const labels = Coach.PLAN_KEYS.map((k) => Coach.planLabel(k));
  check(`${L}: jede Planart hat eine eigene Kurzbeschreibung`, Coach.PLAN_KEYS.length >= 27 && labels.every((x) => typeof x === 'string' && x.length >= 12 && x.length <= 90) && new Set(labels).size === labels.length);
  check(`${L}: unbekannte Planart → leere Beschreibung`, Coach.planLabel('gibtesnicht') === '' && Coach.planLabel() === '');
  let n = 0, built = 0;
  const badP = { top: [], pool: [], opts: [], same: [], why: [], keys: [], repeat: [] };
  const seenKeys = new Set(), decoys = new Set();
  planSamples.forEach((s, i) => {
    const ins = Coach.insight(s.pos, s.side, s.ply);
    const all = Coach.insight(s.pos, s.side, s.ply, { all: true });
    // die neue Angabe ändert die bisherigen Ausgaben nicht
    if (JSON.stringify(ins.plan.steps) !== JSON.stringify(all.plan.steps) || ins.plan.text !== all.plan.text || JSON.stringify(ins.items) !== JSON.stringify(all.items) || 'keys' in ins.plan) badP.same.push(i);
    const ch = Coach.planChoices(s.pos, s.side, s.ply);
    n++;
    if (!ins.plan.steps.length) { if (ch.top) badP.top.push(i); return; }
    // der passende Plan ist der wichtigste Schritt des Coachs – mit dessen eigenem Text
    const first = ins.plan.steps[0];
    if (!ch.top || ch.top.key !== first.key || ch.top.text !== first.text || ch.top.short !== first.short || ch.top.label !== Coach.planLabel(first.key)) { badP.top.push(i); return; }
    if (ch.top.reason && !ins.items.some((it) => it.text === ch.top.reason)) badP.why.push(i);
    seenKeys.add(first.key);
    // unpassende Pläne: keine Art, die der Coach hier selbst nennt, jede mit einer Begründung
    if (!all.plan.keys.includes(first.key) || !ins.plan.steps.every((st) => all.plan.keys.includes(st.key))) badP.keys.push(i);
    for (const p of ch.pool) {
      if (all.plan.keys.includes(p.key) || p.key === first.key || !Coach.PLAN_KEYS.includes(p.key)) badP.pool.push(i);
      if (p.label !== Coach.planLabel(p.key) || typeof p.why !== 'string' || p.why.length < 12) badP.why.push(i);
    }
    const o = Predict.planOptions({ top: ch.top, pool: ch.pool, rng: Predict.seeded(i + 1) });
    if (!o) { if (ch.pool.length >= 2) badP.opts.push(i); return; }
    built++;
    const poolKeys = ch.pool.map((p) => p.key);
    const others = o.options.filter((k) => k !== first.key);
    if (o.options.length !== 3 || new Set(o.options).size !== 3 || o.right !== first.key || others.length !== 2 || !others.every((k) => poolKeys.includes(k))) badP.opts.push(i);
    others.forEach((k) => decoys.add(k));
    if (JSON.stringify(Predict.planOptions({ top: ch.top, pool: ch.pool, rng: Predict.seeded(i + 1) })) !== JSON.stringify(o)) badP.repeat.push(i);
  });
  const at = (list) => list.slice(0, 2).map((i) => histOf(planSamples[i].pos).join(' ')).join(' ¦ ');
  check(`${L}: der passende Plan ist der wichtigste Planschritt des Coachs (gleicher Text)`, none0(badP.top), at(badP.top));
  check(`${L}: die bisherigen Ausgaben von insight bleiben unverändert`, none0(badP.same), at(badP.same));
  check(`${L}: alle gezeigten Planschritte stehen in der Liste der passenden Arten`, none0(badP.keys), at(badP.keys));
  check(`${L}: unpassende Pläne gehören nie zu den Arten, die der Coach in der Stellung nennt`, none0(badP.pool), at(badP.pool));
  check(`${L}: Begründungen stammen aus dem Stellungsbild des Coachs; jeder unpassende Plan nennt, was ihm fehlt`, none0(badP.why), at(badP.why));
  check(`${L}: drei verschiedene Pläne – ein passender, zwei unpassende`, none0(badP.opts), at(badP.opts));
  check(`${L}: mit gleichem Startwert dieselben Pläne`, none0(badP.repeat), at(badP.repeat));
  check(`${L}: für fast jede Stellung kommt eine Planfrage zustande`, built > n * 0.9, `${built} von ${n}`);
  check(`${L}: verschiedene Planarten als Lösung und als Ablenker`, seenKeys.size >= 4 && decoys.size >= 4, `Lösung: ${Array.from(seenKeys).join(',')} ¦ Ablenker: ${Array.from(decoys).join(',')}`);
  // Sprache: deutsche Texte mit Umlauten bzw. englische ohne deutsche Wörter
  const texts = [];
  planSamples.slice(0, 120).forEach((s) => { const ch = Coach.planChoices(s.pos, s.side, s.ply); if (ch.top) texts.push(ch.top.label, ch.top.reason); ch.pool.forEach((p) => texts.push(p.label, p.why)); });
  labels.forEach((x) => texts.push(x));
  const german = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|dein|deine|Läufer|Springer|Bauer|Bauern|Turm|König|Weiß|Schwarz|schon|noch|keine|keinen)\b/;
  const hits = texts.filter((x) => x && german.test(x));
  if (lang === 'en') check('English: no German leftovers in plan labels and reasons', hits.length === 0, hits.slice(0, 3).join(' ¦ '));
  else check('Deutsch: Texte sind deutsch', hits.length > texts.filter(Boolean).length * 0.5, `${hits.length} von ${texts.length}`);
}
I18n.set('de');
{
  const top = { key: 'castle', label: 'A' };
  const pool = [{ key: 'file', label: 'B' }, { key: 'push', label: 'C' }, { key: 'trade', label: 'D' }, { key: 'target', label: 'E' }, { key: 'openPair', label: 'F' }];
  check('Planfrage: ohne Plan oder mit weniger als zwei unpassenden Plänen keine Frage',
    Predict.planOptions({ top: null, pool }) === null && Predict.planOptions({ top, pool: pool.slice(0, 1) }) === null && Predict.planOptions({ top, pool: null }) === null && Predict.planOptions(null) === null);
  check('Planfrage: der passende Plan und gleichlautende Einträge zählen nicht als Ablenker',
    Predict.planOptions({ top, pool: [{ key: 'castle', label: 'X' }, { key: 'file', label: 'A' }, { key: 'push', label: 'C' }] }) === null
    && Predict.planOptions({ top, pool: [{ key: 'file', label: 'B' }, { key: 'file', label: 'B2' }, { key: 'push', label: 'B' }] }) === null);
  const used = new Set();
  for (let seed = 1; seed <= 60; seed++) Predict.planOptions({ top, pool, rng: Predict.seeded(seed) }).options.forEach((k) => used.add(k));
  check('Planfrage: Ablenker kommen aus den vier wahrscheinlichsten Verwechslungen', used.has('file') && used.has('push') && used.has('trade') && used.has('target') && !used.has('openPair'), Array.from(used).join(','));
  const wp = Predict.wantsPlan;
  check('Planfrage: aus → nie; nicht in den ersten drei Zügen; nicht ohne Planart',
    !wp({ mode: 'off', ply: 12, key: 'castle', seen: [] }) && !wp({ mode: 'often', ply: 5, key: 'castle', seen: [] }) && !wp({ mode: 'often', ply: 12, key: '', seen: [] }) && !wp({}));
  check('Planfrage: beim ersten Mal außerhalb des Buchs wird gefragt', wp({ mode: 'often', ply: 6, key: 'opening', seen: [], lastPly: -99 }) && wp({ mode: 'some', ply: 8, key: 'opening', seen: [], lastPly: -99 }));
  check('Planfrage: nach derselben Planart nur einmal je Partie', !wp({ mode: 'often', ply: 20, key: 'opening', seen: ['opening'], lastPly: 6 }));
  check('Planfrage: wechselt die Planart, wird wieder gefragt – mit Abstand', wp({ mode: 'often', ply: 10, key: 'castle', seen: ['opening'], lastPly: 6 }) && !wp({ mode: 'often', ply: 8, key: 'castle', seen: ['opening'], lastPly: 6 })
    && !wp({ mode: 'some', ply: 14, key: 'castle', seen: ['opening'], lastPly: 6 }) && wp({ mode: 'some', ply: 16, key: 'castle', seen: ['opening'], lastPly: 6 }));
  check('Planfrage: „gelegentlich“ stellt nicht zwei Fragen im selben Zug', !wp({ mode: 'some', ply: 16, key: 'castle', seen: [], lastPly: -99, justAsked: true }) && wp({ mode: 'often', ply: 16, key: 'castle', seen: [], lastPly: -99, justAsked: true }));
}

// ---------- Mischen und Zufall ----------
{
  const a = Predict.seeded(5), b = Predict.seeded(5), c = Predict.seeded(6);
  const xs = [a(), a(), a()], ys = [b(), b(), b()], zs = [c(), c(), c()];
  check('Zufall mit Startwert: wiederholbar, je Startwert verschieden, im Bereich [0, 1)', xs.join() === ys.join() && xs.join() !== zs.join() && xs.concat(zs).every((x) => x >= 0 && x < 1));
  const src = [1, 2, 3, 4, 5, 6], sh = Predict.shuffle(src, Predict.seeded(9));
  check('Mischen: gleiche Elemente, Vorlage bleibt unverändert', src.join() === '1,2,3,4,5,6' && sh.slice().sort().join() === src.join() && sh.length === 6);
  check('Mischen verträgt einen Zufall, der 1 liefert', Predict.shuffle(src, () => 1).slice().sort().join() === src.join() && Predict.shuffle([], () => 0).length === 0);
}

// ---------- Stand der Partie und gespeicherte Ergebnisse ----------
{
  const e = Predict.emptyGame();
  check('Leerer Stand', JSON.stringify(e) === JSON.stringify({ r: [0, 0], p: [0, 0], last: -1, prev: -1, top: -1, keys: [], planPly: -99, hold: null }));
  const same = (x) => JSON.stringify(Predict.sanitizeGame(x)) === JSON.stringify(e);
  check('Kaputter Stand fällt auf den leeren zurück', [null, undefined, 3, 'x', [], { r: 'a', p: null, last: 'x', keys: 'k', hold: 7 }].every(same));
  const g = Predict.sanitizeGame({ r: [4, 9], p: [2.4, -3], last: 7, prev: 99999, top: 5, keys: ['castle', 'castle', '<b>', 7, 'file'], planPly: 12, hold: { ply: 7, uci: 'e7e5', extra: 1 }, junk: 1 });
  check('Stand wird geprüft: Zahlen im Bereich, richtig ≤ gefragt, nur bekannte Felder',
    JSON.stringify(g) === JSON.stringify({ r: [4, 4], p: [2, 0], last: 7, prev: 2000, top: 5, keys: ['castle', 'file'], planPly: 12, hold: { ply: 7, uci: 'e7e5' } }), JSON.stringify(g));
  check('Zurückgehaltene Antwort: nur ein Zug in UCI-Schreibweise', Predict.sanitizeGame({ hold: { ply: 3, uci: 'e7e5; alert(1)' } }).hold === null && Predict.sanitizeGame({ hold: { ply: -1, uci: 'e7e5' } }).hold === null
    && Predict.sanitizeGame({ hold: { ply: 3, uci: 'e7e8q' } }).hold.uci === 'e7e8q');
  const ok = Predict.sanitizeReplyResult({ opts: ['e7e5', 'c7c5', 'e7e6'], real: 'e7e5', chosen: 'c7c5', right: true, via: 'book', x: 1 });
  check('Ergebnis einer Antwortfrage: geprüft, „right“ wird neu abgeleitet', JSON.stringify(ok) === JSON.stringify({ opts: ['e7e5', 'c7c5', 'e7e6'], real: 'e7e5', chosen: 'c7c5', right: false, via: 'book' }));
  check('Ergebnis einer Antwortfrage: Unbrauchbares wird verworfen', [null, {}, { opts: ['e7e5', 'c7c5'], real: 'e7e5', chosen: 'e7e5' }, { opts: ['e7e5', 'c7c5', 'c7c5'], real: 'e7e5', chosen: 'e7e5' },
    { opts: ['e7e5', 'c7c5', 'e7e6'], real: 'a7a6', chosen: 'e7e5' }, { opts: ['e7e5', 'c7c5', 'e7e6'], real: 'e7e5', chosen: 'h7h6' }, { opts: ['e7e5', 'c7c5', '<i>'], real: 'e7e5', chosen: 'e7e5' }].every((x) => Predict.sanitizeReplyResult(x) === null)
    && Predict.sanitizeReplyResult({ opts: ['e7e5', 'c7c5', 'e7e6'], real: 'e7e5', chosen: 'e7e5', via: 'kaputt' }).via === '');
  check('Ergebnis einer Planfrage: geprüft', JSON.stringify(Predict.sanitizePlanResult({ opts: ['castle', 'file', 'push'], right: 'castle', chosen: 'file', y: 2 })) === JSON.stringify({ opts: ['castle', 'file', 'push'], right: 'castle', chosen: 'file' })
    && [null, { opts: ['castle', 'file'], right: 'castle', chosen: 'file' }, { opts: ['castle', 'file', 'x y'], right: 'castle', chosen: 'file' }, { opts: ['castle', 'file', 'push'], right: 'trade', chosen: 'file' }, { opts: ['castle', 'file', 'push'], right: 'castle', chosen: '' }].every((x) => Predict.sanitizePlanResult(x) === null));
  check('Einstellung: nur aus, gelegentlich, oft', Predict.MODES.join() === 'off,some,often' && Predict.mode('often') === 'often' && Predict.mode('x') === 'off' && Predict.mode() === 'off');
}

// ---------- Wertung im Lernstand ----------
{
  const p = Profile.empty();
  check('Neuer Lernstand: Vorausdenken leer', JSON.stringify(p.predict) === JSON.stringify({ reply: { n: 0, ok: 0 }, plan: { n: 0, ok: 0 }, log: '' }));
  const old = Profile.sanitize({ v: 1, games: [{ id: 'a', t: 1, op: 'italienisch', side: 0, level: 2, res: 'w', acc: 80, n: 20, book: 5, mis: 0, bl: 0 }], bank: [], drills: {} });
  check('Alter Lernstand ohne das Feld lädt unverändert und bekommt leere Zähler', old.games.length === 1 && JSON.stringify(old.predict) === JSON.stringify(p.predict));
  check('Antworten werden gezählt, getrennt nach Art', Profile.predictAnswer(p, 'reply', true) && Profile.predictAnswer(p, 'reply', false) && Profile.predictAnswer(p, 'plan', true) && !Profile.predictAnswer(p, 'anders', true) && !Profile.predictAnswer(null, 'reply', true)
    && JSON.stringify(p.predict) === JSON.stringify({ reply: { n: 2, ok: 1 }, plan: { n: 1, ok: 1 }, log: '101' }));
  const st = Profile.predictStats(p);
  check('Zahlen: Summe und je Art, noch keine Verlaufslinie', st.n === 3 && st.ok === 2 && st.reply.n === 2 && st.plan.ok === 1 && st.series.length === 0);
  for (let i = 0; i < 100; i++) Profile.predictAnswer(p, 'reply', i >= 50);
  const st2 = Profile.predictStats(p);
  check('Verlauf: höchstens die letzten 60 Antworten, je sechs ein Punkt', p.predict.log.length === 60 && st2.series.length === 10 && st2.series[0] === 0 && st2.series[9] === 100 && st2.reply.n === 102 && st2.reply.ok === 51, st2.series.join(','));
  const round = Profile.sanitize(JSON.parse(JSON.stringify(p)));
  check('Speichern und Laden erhält die Wertung', JSON.stringify(round.predict) === JSON.stringify(p.predict));
  const bad2 = Profile.sanitize({ predict: { reply: { n: 3, ok: 99 }, plan: { n: -4, ok: 'x' }, log: '10<script>1x0' + '1'.repeat(200), more: 1 } });
  check('Kaputte Wertung wird geprüft', bad2.predict.reply.n === 3 && bad2.predict.reply.ok === 3 && bad2.predict.plan.n === 0 && bad2.predict.plan.ok === 0 && /^[01]{60}$/.test(bad2.predict.log) && !('more' in bad2.predict));
  check('Wertung als Unsinn → leere Zähler', [7, 'x', [], null].every((x) => JSON.stringify(Profile.sanitize({ predict: x }).predict) === JSON.stringify(Profile.empty().predict)));
  check('Zahlen aus einem Lernstand ohne Feld', Profile.predictStats({}).n === 0 && Profile.predictStats(null).series.length === 0);
}

// ---------- Empfehlung im Einstieg ----------
{
  const rec = (experience, goal) => Advisor.recommend({ experience, goal, style: 'calm', side: 'w' }, O);
  const exps = Advisor.EXPERIENCE || ['rules', 'casual', 'regular', 'club'];
  const table = {};
  for (const goal of ['openings', 'blunders', 'planning', 'play']) table[goal] = exps.map((e) => rec(typeof e === 'string' ? e : e.id, goal).predict).join(' ');
  check('Ziel „vorausplanen“ schaltet das Vorausdenken ein', table.planning === 'some some often often', table.planning);
  check('Ziel „Eröffnungen“: gelegentlich für Erfahrene, sonst aus', table.openings === 'off off some some', table.openings);
  check('Andere Ziele: aus', table.blunders === 'off off off off' && table.play === 'off off off off', table.blunders + ' ¦ ' + table.play);
  const r = rec('regular', 'planning'), why = r.reasons.find((x) => x.key === 'predict');
  check('Die Empfehlung begründet die Wahl in beiden Sprachen', !!why && /^Weil du /.test(why.de) && /^Because you /.test(why.en) && why.de !== why.en && r.reasons[r.reasons.length - 1].key === 'predict');
  const texts = new Set();
  for (const goal of ['openings', 'blunders', 'planning', 'play']) for (const e of exps) { const y = rec(typeof e === 'string' ? e : e.id, goal).reasons.find((x) => x.key === 'predict'); texts.add(y && y.de && y.en ? y.de : ''); }
  check('Jede Kombination hat eine Begründung', !texts.has('') && texts.size >= 5, String(texts.size));
}

console.log(failed ? `\n${failed} Prüfung(en) fehlgeschlagen.` : '\nAlle Prüfungen bestanden.');
process.exit(failed ? 1 : 0);
