// Prüft den Coach: Urteile über Züge, Warnungen, Buchempfehlungen und Sprache.
const fs = require('fs'), path = require('path');
require('../web/js/chess.js'); require('../web/js/book.js');
const E = require('../web/js/engine.js'); const Coach = require('../web/js/coach.js');
const dir = path.join(__dirname, '../web/js');
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const C = globalThis.SC.Chess, START = C.START_FEN;
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };

function judge(moves, uci, userSide) {
  const pos = C.replay(START, moves);
  const an = E.run('analyze', { start: START, moves, timeMs: 700 });
  const played = an.lines.find((l) => l.move === uci) || E.run('evalMove', { start: START, moves, move: uci, timeMs: 400 });
  return Coach.judgeMove({ pos, move: pos.moveFromUci(uci), entry: null, bookEntries: [], analysis: an, played, userSide, ply: moves.length });
}

// Urteile
let j = judge(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'], 'c4a6', 0);
check('Figureneinsteller ist ein grober Fehler', j.quality === 'blunder' && j.refutation && j.refutation.sanDe === 'bxa6', j.text.join(' '));
j = judge(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'], 'h5f7', 0);
check('Schäfermatt wird als bester Zug erkannt', j.quality === 'best', j.title);
j = judge(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4'], 'g8f6', 1);
check('Zugelassenes Matt in 1 ist ein grober Fehler', j.quality === 'blunder' && /Matt in 1 Zug/.test(j.text.join(' ')), j.text.join(' '));
j = judge(['e2e4', 'e7e5'], 'g1f3', 0);
check('Normaler Entwicklungszug gilt als gut oder bester', ['best', 'good'].includes(j.quality), j.title);

// Modus „Vorschlagen“: Urteil über einen noch nicht gespielten Zug
{
  const italian = globalThis.SC_OPENINGS.find((o) => o.id === 'italienisch');
  const book = globalThis.SC.Book.forOpening(italian);
  const propose = (moves, uci, useBook) => {
    const pos = C.replay(START, moves);
    const entries = useBook ? book.lookup(pos) : [];
    const entry = useBook ? book.find(pos, uci) : null;
    let an = null, played = null;
    if (!entry) {
      an = E.run('analyze', { start: START, moves, timeMs: 700 });
      played = an.lines.find((l) => l.move === uci) || E.run('evalMove', { start: START, moves, move: uci, timeMs: 400 });
    }
    const fb = Coach.judgeMove({ pos, move: pos.moveFromUci(uci), entry, bookEntries: entries, analysis: an, played, userSide: moves.length % 2, ply: moves.length, proposal: true });
    return { fb, v: Coach.verdict(fb), text: fb.text.join(' ') };
  };
  let r = propose(['e2e4', 'e7e5'], 'g1f3', true);
  check('Vorschlag: Buchzug wird bestätigt', r.v.kind === 'confirm' && !r.v.alt, r.v.head);
  r = propose(['e2e4', 'e7e5'], 'f1a6', true);
  check('Vorschlag: Figureneinsteller im Buch → Warnung, Alternative ist der Buchzug', r.v.kind === 'warn' && r.v.alt && r.v.alt.sanDe === 'Sf3' && /Sxa6|bxa6/.test(r.text), r.v.head + ' / ' + r.text);
  check('Vorschlag: Text in der Gegenwart, nicht in der Vergangenheit', /würde/.test(r.text) && !/Besser war|verlässt du/.test(r.text), r.text);
  r = propose(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'], 'c4a6', false);
  check('Vorschlag außerhalb des Buchs: Alternative mit Begründung', r.v.kind === 'warn' && r.v.alt && /Besser ist /.test(r.text), r.text);
  r = propose(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6'], 'h5f7', false);
  check('Vorschlag: bester Zug wird bestätigt', r.v.kind === 'confirm', r.v.head + ' / ' + r.text);
}

// Reaktion auf den Computerzug
{
  const pos = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1']);
  const r = Coach.describeReply({ pos, move: pos.moveFromSan('Nxe4'), entry: null, userSide: 0, ply: 9 });
  check('Schlagzug wird beschrieben', /schlägt deinen Bauern auf e4/.test(r.paragraphs.join(' ')), r.paragraphs.join(' '));
}
{
  const pos = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3']);
  const r = Coach.describeReply({ pos, move: pos.moveFromSan('d5'), entry: null, userSide: 0, ply: 7 });
  check('Warnung bei angegriffener Figur', r.warnings.some((w) => w.kind === 'hanging' && /Läufer auf c4/.test(w.text)), JSON.stringify(r.warnings.map((w) => w.text)));
}
{
  const moves = ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5'];
  const pos = C.replay(START, moves);
  const an = E.run('analyze', { start: START, moves, timeMs: 700 });
  const w = Coach.threatWarning(pos, an, 1, []);
  check('Mattdrohung wird gemeldet', w && w.kind === 'mate' && /Dxf7/.test(w.text), w && w.text);
}
{
  const pos = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4']);
  const r = Coach.describeReply({ pos, move: pos.moveFromSan('Bc5'), entry: null, userSide: 0, ply: 5 });
  check('Kein Fehlalarm in ruhiger Stellung', r.warnings.length === 0, JSON.stringify(r.warnings));
}

// Buchempfehlung mit Vorausdenken und Verzweigungen
{
  const o = (globalThis.SC_OPENINGS || []).find((x) => x.id === 'italienisch');
  if (o) {
    const book = globalThis.SC.Book.forOpening(o);
    const pos = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6']);
    const plan = Coach.buildPlan({ pos, book, analysis: null, userSide: 0, ply: 4, opening: o });
    check('Buchplan nennt Lc4 als Hauptzug', plan.source === 'book' && plan.candidates[0].sanDe === 'Lc4', plan.candidates.map((c) => c.sanDe).join(','));
    check('Vorausdenken liefert eine Zugfolge', plan.lookahead && plan.lookahead.sans.length >= 3, plan.lookahead && plan.lookahead.text);
    check('Antworten des Gegners sind verzweigt', plan.branches.length >= 2, plan.branches.map((b) => b.reply + '→' + b.answer).join(', '));
  } else check('Italienisch vorhanden', false);
}

// Sprache
check('Fallformen', Coach.pieceName(2, 'acc', 'dein') === 'deinen Springer' && Coach.pieceName(5, 'nom', 'dein') === 'deine Dame' && Coach.pieceName(1, 'acc', 'def') === 'den Bauern');
check('Zugbeschriftung', Coach.moveLabel(5, 'Lc5') === '3… Lc5' && Coach.lineText(6, ['c3', 'Sf6', 'd4']) === '4. c3 Sf6 5. d4');
check('Mattanzeige', Coach.mateIn(29997) === 2 && Coach.mateIn(-29998) === -1);

// ---------- Stellungsbild und Plan ----------
const P = (fen) => new C.Position(fen);
const keys = (ins) => ins.items.map((i) => i.key);
const item = (ins, key) => ins.items.find((i) => i.key === key);
const FEN = {
  isolani: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 10',
  karlsbad: 'r1bq1rk1/pp2bppp/2p2n2/3p4/3P4/2NBPN2/PPQ2PPP/R4RK1 w - - 0 11',
  backward: 'r2q1rk1/1p2bppp/p1npbn2/4p3/4P3/1NN1BP2/PPPQ2PP/2KR1B1R w - - 0 11',
  pair: 'r2q1rk1/ppp2ppp/2n2n2/3p4/3P4/2P1BB2/PP3PPP/R2Q1RK1 w - - 0 12',
  kingMid: 'r1bqk2r/pp1n1ppp/2pbpn2/8/2BP4/2N1PN2/PP3PPP/R1BQ1RK1 w kq - 0 9',
  rookPasser: '8/5pk1/6p1/P7/8/6P1/R4PK1/r7 w - - 0 40',
  seventh: '2r3k1/pp3ppp/4p3/8/8/4P3/PP3PPP/3R2K1 w - - 0 25',
};
{
  const start = Coach.insight(P(START), 0, 0);
  check('Grundstellung: keine erfundenen Merkmale', start.items.length === 0 && /Zentrum besetzen/.test(start.plan.text), keys(start).join(','));

  const w = Coach.insight(P(FEN.isolani), 0, 18), b = Coach.insight(P(FEN.isolani), 1, 18);
  const iw = item(w, 'isolated'), ib = item(b, 'isolated');
  check('Isolani: für Weiß eine Schwäche mit Feld d4', iw && iw.tone === 'minus' && iw.squares.includes(C.sqFromName('d4')) && /aktiv/.test(iw.text), iw && iw.text);
  check('Isolani: für Schwarz ein Ziel, Plan nennt die Blockade auf d5', ib && ib.tone === 'plus' && /d5/.test(b.plan.text) && /isolierten Bauern d4/.test(b.plan.text), b.plan.text);
  check('Isolani: kein rückständiger Bauer, keine Karlsbader Struktur', !item(w, 'backward') && !item(w, 'karlsbad'));
  const shape = w.items.every((i) => i.key && (i.side === 0 || i.side === 1) && ['plus', 'minus', 'neutral'].includes(i.tone) && i.title && i.text && Array.isArray(i.squares) && typeof i.weight === 'number');
  const sorted = w.items.every((i, n) => n === 0 || w.items[n - 1].weight >= i.weight);
  check('Stellungsbild: Form und Reihenfolge der Einträge', shape && sorted, JSON.stringify(w.items[0]));
  check('Stellungsbild ist deterministisch', JSON.stringify(Coach.insight(P(FEN.isolani), 0, 18)) === JSON.stringify(w));

  const k = Coach.insight(P(FEN.karlsbad), 0, 20);
  check('Karlsbader Struktur: Minoritätsangriff als Plan', item(k, 'karlsbad') && /Minoritätsangriff/.test(k.plan.text), k.plan.text);
  const kb = Coach.insight(P(FEN.karlsbad.replace(' w ', ' b ')), 1, 21);
  check('Karlsbader Struktur aus schwarzer Sicht: e-Linie und Springer e4', item(kb, 'karlsbad') && /e-Linie/.test(kb.plan.text) && /e4/.test(item(kb, 'karlsbad').text), item(kb, 'karlsbad') && item(kb, 'karlsbad').text);

  const bw = Coach.insight(P(FEN.backward), 0, 20);
  const back = item(bw, 'backward');
  check('Rückständiger Bauer d6 wird als Ziel erkannt', back && back.tone === 'plus' && back.squares.includes(C.sqFromName('d6')) && /d5/.test(back.text), back && back.text);
  check('Rückständiger Bauer: nicht für den Isolani gemeldet', !item(b, 'backward'));

  const pr = Coach.insight(P(FEN.pair), 0, 22);
  check('Läuferpaar und offene e-Linie', item(pr, 'bishopPair') && item(pr, 'bishopPair').tone === 'plus' && item(pr, 'openFile') && /e-Linie/.test(item(pr, 'openFile').title), keys(pr).join(','));
  check('Kein Läuferpaar-Hinweis, wenn beide eines haben', !item(Coach.insight(P(FEN.isolani), 0, 18), 'bishopPair'));

  const km = Coach.insight(P(FEN.kingMid), 0, 16);
  check('Gegnerischer König in der Mitte', item(km, 'kingMiddleOpp') && /Zentrum/.test(km.plan.text), km.plan.text);
  check('Rochierter König: kein Hinweis', !item(w, 'kingMiddle') && !item(w, 'kingMiddleOpp') && !item(w, 'kingShield'));
  const own = Coach.insight(P('r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQ - 0 7'), 0, 12);
  check('Eigener König in der Mitte: Rochade steht im Plan vorn', item(own, 'kingMiddle') && own.plan.steps[0].key === 'castle', own.plan.text);

  const rp = Coach.insight(P(FEN.rookPasser), 0, 78);
  check('Turmendspiel: Freibauer mit Turm dahinter', item(rp, 'passed') && /Turm steht schon dahinter/.test(item(rp, 'passed').text) && /Freibauern a5/.test(rp.plan.text), rp.plan.text);
  const rpb = Coach.insight(P(FEN.rookPasser.replace(' w ', ' b ')), 1, 79);
  check('Turmendspiel aus Sicht des Verteidigers: kein Springer-Rat ohne Springer', item(rpb, 'passed') && item(rpb, 'passed').tone === 'minus' && !/Springer/.test(item(rpb, 'passed').text), item(rpb, 'passed') && item(rpb, 'passed').text);

  const sv = Coach.insight(P(FEN.seventh), 0, 48);
  check('Offene Linie: Plan führt auf die 7. Reihe', item(sv, 'openFile') && /7\. Reihe/.test(sv.plan.text), sv.plan.text);

  // Quadratregel
  const run = Coach.insight(P('8/8/8/P7/8/8/5k2/7K w - - 0 1'), 0, 80);
  check('Quadratregel: Bauer läuft durch', /außerhalb des Quadrats/.test(item(run, 'passed').text) && run.plan.steps.length === 1 && /Lauf/.test(run.plan.text), run.plan.text);
  const held = Coach.insight(P('8/8/2k5/P7/8/8/8/7K w - - 0 1'), 0, 80);
  check('Quadratregel: König im Quadrat → keine Laufaufforderung', !/außerhalb des Quadrats/.test(item(held, 'passed').text) && !/Lauf mit dem Freibauern/.test(held.plan.text), held.plan.text);
  const lost = Coach.insight(P('8/8/8/P7/8/3k4/8/7K b - - 0 1'), 1, 81);
  check('Quadratregel aus Sicht des Verteidigers', /außerhalb des Quadrats/.test(item(lost, 'passed').text));

  // Opposition
  const opp1 = Coach.insight(P('8/8/4k3/8/4K3/4P3/8/8 b - - 0 1'), 0, 81);
  check('Opposition: Gegner am Zug → du hast sie', item(opp1, 'opposition') && item(opp1, 'opposition').tone === 'plus', item(opp1, 'opposition') && item(opp1, 'opposition').text);
  const opp2 = Coach.insight(P('8/8/4k3/8/4K3/4P3/8/8 w - - 0 1'), 0, 80);
  check('Opposition: selbst am Zug → der Gegner hat sie', item(opp2, 'opposition') && item(opp2, 'opposition').tone === 'minus' && /König vor den Freibauern/.test(opp2.plan.text), opp2.plan.text);
  check('Opposition: nicht gemeldet, wenn noch Figuren auf dem Brett sind', !item(rp, 'opposition'));

  // Material: mitten im Abtausch nicht voreilig urteilen
  const mid = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6']);
  check('Material: während des Abtauschs kein Fehlurteil', !item(Coach.insight(mid, 1, 7), 'material'), keys(Coach.insight(mid, 1, 7)).join(','));
  const up = Coach.insight(P('r3r1k1/ppp2ppp/8/8/8/2N5/PPP2PPP/R3R1K1 w - - 0 15'), 0, 28);
  check('Material: Mehrfigur → vereinfachen', item(up, 'material') && item(up, 'material').tone === 'plus' && /Leichtfigur mehr/.test(item(up, 'material').text) && /Vereinfache/.test(up.plan.text), up.plan.text);

  // Plan bleibt stabil, solange sich die Merkmale nicht ändern
  const a = P(FEN.isolani), plan0 = Coach.insight(a, 1, 19).plan.text;
  for (const san of ['h3', 'h6']) a.make(a.moveFromSan(san));
  check('Plan bleibt über ruhige Züge hinweg gleich', Coach.insight(a, 1, 21).plan.text === plan0, plan0);
}

// ---------- Motive in der Zugbegründung ----------
{
  const why = (fen, san, pv) => { const p = P(fen); return Coach.reasonFor(p, p.moveFromSan(san), false, pv); };
  const said = (fen, san) => { const p = P(fen); return Coach.phrases(Coach.facts(p, p.moveFromSan(san)), 'dein', 3).join(' | '); };
  let t = why('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3', 'exf6');
  check('En passant: der geschlagene Bauer steht auf f5', /Bauern auf f5/.test(t) && /en passant/.test(t) && !/auf f6/.test(t), t);

  t = why('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'Nc7+');
  check('Springergabel auf König und Turm', /Gabel/.test(t) && /Turm auf a8/.test(t), t);
  t = why('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'Na7');
  check('Keine Gabel bei nur einem Ziel', !/Gabel|Doppelangriff/.test(t), t);

  let p = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'b8c6']);
  t = Coach.reasonFor(p, p.moveFromSan('Bb5'));
  check('Fesselung an den König', /fesselt den Springer auf c6 an den König/.test(t), t);
  p = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6']);
  t = Coach.reasonFor(p, p.moveFromSan('Bb5'));
  check('Keine Fesselung, wenn der Bauer d7 dazwischensteht', !/fesselt/.test(t), t);

  t = why('3q4/8/8/3k4/8/8/8/R3K3 w - - 0 1', 'Rd1+');
  check('Spieß: Schach, dahinter die Dame', /Spieß/.test(t) && /Dame auf d8/.test(t), t);
  t = why('8/8/8/3k4/8/8/8/R3K3 w - - 0 1', 'Rd1+');
  check('Kein Spieß ohne Figur dahinter', !/Spieß/.test(t) && /Schach/.test(t), t);

  t = why('4k3/8/8/3q4/8/3N4/8/3RK3 w - - 0 1', 'Nc1');
  check('Abzugsangriff auf die Dame', /Abzugsangriff/.test(t) && /Dame auf d5/.test(t), t);
  t = why('4k3/8/8/3q4/8/3N4/8/4K3 w - - 0 1', 'Nc1');
  check('Kein Abzugsangriff ohne Figur dahinter', !/Abzug/.test(t), t);
  t = why('4k3/8/8/8/8/4N3/8/4RK2 w - - 0 1', 'Nd5+');
  check('Abzugsschach', /Abzugsschach/.test(t), t);

  t = why('4k3/8/8/2b5/8/8/8/R3K3 w - - 0 1', 'Rc1');
  check('Angriff auf eine ungedeckte Figur', /ungedeckten Läufer auf c5/.test(t), t);
  t = why('4k3/3p4/2b5/8/8/8/8/R3K3 w - - 0 1', 'Rc1');
  check('Gedeckte gleichwertige Figur gilt nicht als ernsthaft angegriffen', !/greift/.test(t), t);

  t = why('r3r1k1/ppp2ppp/8/8/8/2N5/PPP2PPP/R3R1K1 w - - 0 15', 'Rxe8+');
  check('Abtausch bei Materialvorsprung vereinfacht', /Tauscht die Türme auf e8/.test(t) && /Materialvorsprung/.test(t), t);
  t = why('r3r1k1/ppp2ppp/2n5/8/8/2N5/PPP2PPP/R3R1K1 w - - 0 15', 'Rxe8+');
  check('Abtausch bei gleichem Material: kein Vereinfachungshinweis', /Tauscht die Türme/.test(t) && !/Materialvorsprung/.test(t), t);

  p = C.replay(START, ['e2e4', 'e7e5']);
  t = Coach.reasonFor(p, p.moveFromSan('d4'));
  check('Bauernhebel', /Zentrum/.test(t) && /Bauern auf e5 an \(Bauernhebel\)/.test(t), t);
  p = C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5']);
  t = Coach.reasonFor(p, p.moveFromSan('O-O'));
  check('Rochade', /Rochiert kurz/.test(t), t);
  t = Coach.reasonFor(p, p.moveFromSan('c3'), false, ['c2c3', 'g8f6', 'd2d4']);
  check('Hauptvariante: c3 bereitet d4 vor', /Bereitet d4 vor/.test(t), t);
  t = Coach.reasonFor(p, p.moveFromSan('c3'), false, ['c2c3', 'g8f6', 'd2d3']);
  check('Hauptvariante: nichts behaupten, was der Zug nicht stützt', !/Bereitet/.test(t), t);

  t = why(FEN.rookPasser, 'a6');
  check('Freibauer rückt vor', /Freibauern vor – noch 2 Schritte/.test(t), t);
  t = why('r5k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h3');
  check('Luftloch', /Luftloch/.test(t) && /h2/.test(t), t);
  t = why('r5k1/5ppp/8/8/8/6P1/5P1P/3R2K1 w - - 0 1', 'h3');
  check('Kein Luftloch, wenn der König schon ein Fluchtfeld hat', !/Luftloch/.test(t), t);
  t = why('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h3');
  check('Kein Luftloch ohne gegnerische Schwerfigur', !/Luftloch/.test(t), t);
  t = why('4r1k1/R4ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'h3');
  check('Mattdrohung wird abgewehrt', /wehrt die Mattdrohung Te1 ab/i.test(t), t);

  t = why(FEN.seventh, 'Rd7');
  check('Turm dringt auf die 7. Reihe ein', /7\. Reihe/.test(t), t);
  t = why(FEN.pair, 'Re1');
  check('Turm auf die offene Linie', /offene e-Linie/.test(t), t);
  t = why(FEN.karlsbad.replace(' w ', ' b '), 'Re8');
  check('Turm auf die halboffene Linie', /halboffene e-Linie/.test(t), t);
  t = why(FEN.backward, 'Nd5');
  check('Springer auf dem Vorposten', /Vorposten d5/.test(t), t);
  t = why(FEN.isolani, 'Nd2');
  check('Kein Vorposten auf einem gewöhnlichen Feld', !/Vorposten/.test(t), t);
  t = why(FEN.seventh, 'Rc1');
  check('Eingestellte Figur wird nicht gelobt', /kann er geschlagen werden/.test(t) && !/offene c-Linie/.test(t), t);
  t = said('8/8/8/4k3/8/4P3/4K3/8 w - - 0 1', 'Kd3');
  check('Endspiel: König Richtung Zentrum', /König näher ans Zentrum/.test(t), t);

  // keine Füllsätze mehr – über alle Züge mehrerer Stellungen
  const filler = /aktiveres Feld|nützlicher Bauernzug|besseres Feld|Ein ruhiger Zug:|verbessert die Stellung/;
  let bad = '';
  for (const fen of Object.values(FEN).concat([START])) {
    const q = P(fen);
    for (const m of q.legal()) {
      const r = Coach.reasonFor(q, m), d = Coach.describeReply({ pos: q, move: m, entry: null, userSide: q.side ^ 1, ply: 20 }).paragraphs.join(' ');
      if (filler.test(r) || filler.test(d) || !d) bad = bad || q.san(m) + ': ' + r + ' / ' + d;
    }
  }
  check('Keine Füllsätze in Begründungen und Antwortbeschreibungen', !bad, bad);
}

// ---------- Eröffnungsgrundsätze ----------
{
  j = judge(['e2e4', 'e7e5'], 'd1h5', 0);
  check('Frühe Dame: Grundsatz wird genannt', j.principle && j.principle.key === 'queenEarly' && /Grundsatz: Die Dame/.test(j.text.join(' ')) && j.quality !== 'best', j.title + ' – ' + j.text.join(' '));
  const v = Coach.verdict(j);
  check('Frühe Dame: Urteil im Vorschlagsmodus bleibt verträglich', ['ok', 'alt', 'warn'].includes(v.kind) && v.head.length > 0, v.kind + ': ' + v.head);
  j = judge(['e2e4', 'e7e5'], 'g1f3', 0);
  check('Entwicklungszug: kein Grundsatz verletzt', j.principle === null, j.text.join(' '));
  j = judge(['e2e4', 'd7d5', 'e4d5'], 'd8d5', 1);
  check('Zurückschlagen mit der Dame ist kein früher Damenausflug', j.principle === null, j.text.join(' '));
  j = judge(['e2e4', 'e7e5', 'g1f3', 'b8c6'], 'a2a3', 0);
  check('Randbauer statt Entwicklung', j.principle && j.principle.key === 'rimPawn', j.text.join(' '));
  j = judge(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'], 'a7a6', 1);
  check('a6 gegen den Läufer b5 ist kein Regelverstoß', j.principle === null, j.text.join(' '));
  j = judge(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'], 'e1e2', 0);
  // je nach Rechentiefe gilt der Zug als grober Fehler – dann steht die Widerlegung im Vordergrund, nicht der Grundsatz
  check('Königszug gibt die Rochade auf', (j.principle && j.principle.key === 'kingMove') || j.quality === 'blunder', j.text.join(' '));
  j = judge(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5'], 'c4d5', 0);
  check('Dieselbe Figur zweimal', j.principle && j.principle.key === 'samePiece', j.text.join(' '));
  j = judge(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6'], 'b5a4', 0);
  check('Angegriffene Figur darf ein zweites Mal ziehen', j.principle === null, j.text.join(' '));
  const late = ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c1g5', 'f8e7', 'e2e3', 'e8g8', 'g1f3', 'b8d7', 'f1d3', 'c7c6', 'd1c2', 'h7h6', 'g5h4', 'f8e8'];
  j = judge(late, 'a2a3', 0);
  // der erste Rechenzug wird nie gerügt: hält die Rechnung a3 für den besten Zug, bleibt der Grundsatz stumm
  check('Rochade aufgeschoben', (j.principle && j.principle.key === 'castleLate') || j.quality === 'best', j.text.join(' '));
  j = judge(late, 'e1g1', 0);
  check('Rochade selbst: kein Grundsatz verletzt', j.principle === null, j.text.join(' '));
}

// ---------- Computerzüge außerhalb des Buchs, Chance, Plan ----------
{
  // stiller Zug: sachliche Beschreibung statt Floskel
  let p = P(FEN.karlsbad);
  let r = Coach.describeReply({ pos: p, move: p.moveFromSan('Rab1'), entry: null, userSide: 1, ply: 20 });
  check('Stiller Computerzug wird sachlich beschrieben', /Weiß stellt den Turm nach b1/.test(r.paragraphs[0]) && r.chance === null, r.paragraphs.join(' '));
  p = P(FEN.pair);
  r = Coach.describeReply({ pos: p, move: p.moveFromSan('Re1'), entry: null, userSide: 1, ply: 22 });
  check('Computerzug: offene Linie und passende Idee', /offene e-Linie/.test(r.paragraphs[0]) && r.idea && r.idea.key === 'file', r.paragraphs.join(' ') + ' / ' + JSON.stringify(r.idea));
  // Mattdrohung des Computers als Warnung
  p = C.replay(START, ['e2e4', 'e7e5', 'f1c4', 'b8c6']);
  r = Coach.describeReply({ pos: p, move: p.moveFromSan('Qh5'), entry: null, userSide: 1, ply: 4 });
  check('Computerzug droht Matt: steht im Text und in den Warnungen', /droht Matt mit Dxf7/.test(r.paragraphs[0]) && r.warnings.some((w) => w.kind === 'mate'), r.paragraphs.join(' '));

  // Chance nach einem schwachen Computerzug – nur mit Analyse
  const moves = ['e2e4', 'e7e5', 'g1f3'];
  p = C.replay(START, moves);
  const blunder = p.moveFromSan('Qh4');
  const an = E.run('analyze', { start: START, moves: moves.concat(['d8h4']), multipv: 2, timeMs: 500 });
  r = Coach.describeReply({ pos: p, move: blunder, entry: null, userSide: 0, ply: 3, analysis: an, prevScore: 30 });
  check('Chance: eingestellte Dame wird genannt', r.chance && r.chance.sanDe === 'Sxh4' && /Chance/.test(r.chance.text), r.chance && r.chance.text);
  r = Coach.describeReply({ pos: p, move: blunder, entry: null, userSide: 0, ply: 3 });
  check('Chance: ohne Analyse wird nichts erfunden', r.chance === null);
  const quiet = E.run('analyze', { start: START, moves: moves.concat(['b8c6']), multipv: 2, timeMs: 400 });
  r = Coach.describeReply({ pos: p, move: p.moveFromSan('Nc6'), entry: null, userSide: 0, ply: 3, analysis: quiet, prevScore: 30 });
  check('Chance: kein Fehlalarm nach einem normalen Zug', r.chance === null, r.chance && r.chance.text);

  // buildPlan außerhalb des Buchs
  p = P(FEN.karlsbad.replace(' w ', ' b '));
  const fake = { lines: [{ move: 'f8e8', score: 10, pv: ['f8e8', 'a1b1', 'f6e4'] }, { move: 'h7h6', score: 0, pv: ['h7h6'] }] };
  let plan = Coach.buildPlan({ pos: p, book: null, analysis: fake, userSide: 1, ply: 21, opening: null });
  check('Plan abseits des Buchs: Stellungsbild und Ziel', plan.source === 'engine' && plan.insights.length >= 1 && plan.insights.length <= 3 && /^Dein Plan/.test(plan.goal) && plan.steps.length >= 1, plan.goal);
  check('Kandidat wird mit dem Plan verknüpft', /Passt zum Plan: e-Linie besetzen/.test(plan.candidates[0].text) && plan.candidates[0].fits.key === 'file', plan.candidates[0].text);
  check('Kandidat ohne Bezug bekommt keine Planfloskel', !/Passt zum Plan/.test(plan.candidates[1].text) && plan.candidates[1].fits === null, plan.candidates[1].text);
  const pending = Coach.buildPlan({ pos: p, book: null, analysis: null, userSide: 1, ply: 21, opening: null });
  check('Stellungsbild steht schon, bevor die Rechnung fertig ist', pending.source === 'pending' && pending.goal === plan.goal && pending.insights.length === plan.insights.length);
  const t1 = Coach.tips(p, 1, 21).tips.join('|'), t2 = Coach.tips(p, 1, 23).tips.join('|'), t3 = Coach.tips(p, 1, 25).tips.join('|');
  check('Tipps wechseln von Zug zu Zug', t1 !== t2 && t2 !== t3, t1 + ' /// ' + t2);
  check('Kein Dauer-Tipp „Suche die schwächste Stelle“', !/Suche die schwächste Stelle/.test(t1 + t2 + t3));
  const o = (globalThis.SC_OPENINGS || []).find((x) => x.id === 'italienisch');
  const book = globalThis.SC.Book.forOpening(o);
  const inBook = Coach.buildPlan({ pos: C.replay(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6']), book, analysis: null, userSide: 0, ply: 4, opening: o });
  check('Im Buch bleiben die neuen Felder leer, die alten erhalten', Array.isArray(inBook.insights) && inBook.insights.length === 0 && inBook.goal === '' && inBook.tips.tips.length >= 1);
}
process.exit(failed ? 1 : 0);
