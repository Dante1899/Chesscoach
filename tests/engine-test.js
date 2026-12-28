// Prüft den Schachcomputer: findet er Matts und Materialgewinne, bleibt er regelkonform?
require('../web/js/chess.js');
const E = require('../web/js/engine.js');
const { Position } = globalThis.SC.Chess;
let failed = 0;
function check(name, fen, expectSan, opts) {
  const pos = new Position(fen);
  const t = Date.now();
  const r = E.search(pos, opts || { timeMs: 1500 });
  const san = r.move ? pos.san(r.move) : '-';
  const ok = expectSan.includes(san);
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${san} (erwartet ${expectSan.join('/')}) Tiefe ${r.depth}, ${r.score} cp, ${r.nodes} Knoten, ${Date.now() - t} ms`);
}
check('Matt in 1', '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', ['Rd8#']);
check('Matt in 2', 'r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 1', ['Nf6+']);
check('Matt in 3', 'r1b1kb1r/pppp1ppp/5q2/4n3/3KP3/2N3PN/PPP4P/R1BQ1B1R b kq - 0 1', ['Bc5+']);
check('Springergabel', 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', ['Nc7+']);
check('Hängende Dame schlagen', 'rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', ['Nxh4']);
check('Bauernendspiel (Opposition)', '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', ['Kd3', 'Kf3'], { timeMs: 2500 });
{
  const pos = new Position();
  const t = Date.now();
  const r = E.search(pos, { timeMs: 2000 });
  console.log(`     Startstellung: ${pos.san(r.move)}, Tiefe ${r.depth}, ${Math.round(r.nodes / (Date.now() - t))} kN/s`);
  const a = E.run('analyze', { start: pos.fen(), moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'h7h6'], timeMs: 1200 });
  console.log('     Analyse 4…h6 im Zweispringerspiel:', a.lines.map((l) => `${l.move} ${l.score} d${l.depth}`).join(' | '), 'Drohung:', a.threat && a.threat.move, a.threat && a.threat.gain);
}
// Selbstspiel auf jeder Stufe: nur zulässige Züge, Partie endet oder erreicht 120 Halbzüge
for (let level = 1; level <= 4; level++) {
  const pos = new Position();
  let plies = 0, res = null;
  const t = Date.now();
  while (!(res = pos.result()) && plies < 120) {
    const r = E.play(pos, level);
    if (!r.move || !pos.legal().includes(r.move)) { failed++; console.log('FAIL unzulässiger Zug auf Stufe', level); break; }
    pos.make(r.move); plies++;
  }
  console.log(`ok   Selbstspiel Stufe ${level}: ${plies} Halbzüge, Ergebnis ${res ? res.type : 'offen'}, ${Math.round((Date.now() - t) / Math.max(1, plies))} ms/Zug`);
}
// ---------- Urteilsgrundlagen für den Coach ----------
function expect(name, ok, info) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info !== undefined ? ': ' + info : ''}`);
}
const START = globalThis.SC.Chess.START_FEN;
{
  // Alle Analyse-Linien enden in derselben Tiefe und sind absteigend sortiert; die Tiefe steht im Ergebnis
  const moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'h7h6'];
  E.run('reset');
  const a = E.run('analyze', { start: START, moves, timeMs: 600 });
  expect('Analyse: drei Linien in gleicher Tiefe', a.lines.length === 3 && a.lines.every((l) => l.depth === a.depth) && a.depth >= 6, 'Tiefe ' + a.depth);
  expect('Analyse: Linien absteigend, Sxf7 vorn', a.lines[0].move === 'g5f7' && a.lines[0].score >= a.lines[1].score && a.lines[1].score >= a.lines[2].score,
    a.lines.map((l) => l.move + ' ' + l.score).join(' | '));
  // Mindesttiefe: auch bei viel zu knapper Zeit wird bis minDepth gerechnet (harter Deckel maxMs)
  E.run('reset');
  const b = E.run('analyze', { start: START, moves, timeMs: 1, minDepth: 6, maxMs: 60000 });
  const c = E.run('evalMove', { start: START, moves, move: 'g5f3', timeMs: 1, minDepth: 5, maxMs: 60000 });
  expect('Mindesttiefe wird trotz knapper Zeit erreicht', b.depth >= 6 && b.lines.every((l) => l.depth >= 6) && c.depth >= 5 && c.best.depth === c.depth, `analyze ${b.depth}, evalMove ${c.depth}`);
  E.run('reset');
  const d = E.run('analyze', { start: START, moves, timeMs: 1, minDepth: 0 });
  expect('ohne Mindesttiefe gilt das Zeitlimit', d.depth < 6 && d.lines.length >= 1, 'Tiefe ' + d.depth);
}
{
  // evalMove liefert den Vergleichszug in derselben Tiefe mit
  const moves = ['e2e4', 'e7e5', 'g1f3', 'd8h4'];
  E.run('reset');
  const good = E.run('evalMove', { start: START, moves, move: 'f3h4', timeMs: 400 });
  const bad = E.run('evalMove', { start: START, moves, move: 'a2a3', timeMs: 400 });
  expect('evalMove: bester Zug ohne Verlust', good.best && good.best.move === 'f3h4' && good.best.score === good.score && good.best.depth === good.depth, `${good.score} in Tiefe ${good.depth}`);
  expect('evalMove: Dame stehen lassen kostet klar', bad.best && bad.best.move === 'f3h4' && bad.best.depth === bad.depth && bad.best.score - bad.score >= 400, `${bad.best.score} gegen ${bad.score}`);
  // Königszug, der die Rochade verschenkt, darf nicht als gleichwertig durchgehen
  E.run('reset');
  const king = E.run('evalMove', { start: START, moves: ['e2e4', 'e7e5'], move: 'e1e2', timeMs: 500 });
  expect('evalMove: 2. Ke2 kostet spürbar', king.best.score - king.score >= 50, `${king.best.move} ${king.best.score} gegen ${king.score}`);
}
{
  // Ein Zug, der eine frühere Partiestellung wiederherstellt, ist noch kein Remis (erst die dritte Wiederholung)
  const moves = ['e2e4', 'e7e5', 'g1f3', 'd8h4', 'f3g1', 'h4d8', 'g1f3'];
  E.run('reset');
  const r = E.run('evalMove', { start: START, moves, move: 'd8h4', timeMs: 400 });
  expect('Wiederholung: Rückkehr in eine alte Stellung zählt nicht als Remis', r.score < -400, r.score + ' (Dame hängt wieder)');
}
{
  // Abtauschrechnung
  const p1 = new Position('4k3/8/3p4/4p3/8/5N2/8/4K3 w - - 0 1');
  const p2 = new Position('4k3/8/8/4p3/8/5N2/8/4K3 w - - 0 1');
  const p3 = new Position('3rk3/8/8/3p4/8/8/3R4/3RK3 w - - 0 1');
  const cap = (p, uci) => E.see(p, p.moveFromUci(uci));
  expect('Abtauschrechnung (SEE)', cap(p1, 'f3e5') === -220 && cap(p2, 'f3e5') === 100 && cap(p3, 'd2d5') === 100, [cap(p1, 'f3e5'), cap(p2, 'f3e5'), cap(p3, 'd2d5')].join(', '));
  // Bewertung ist farbsymmetrisch: gespiegelte Stellung, andere Seite am Zug – gleiche Zahl
  const w = new Position('r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 3 9');
  const bl = new Position('r3kb1r/pppq2pp/2n1bp2/3np3/8/2NP1NP1/PP2PPBP/R1BQ1RK1 b kq - 3 9');
  expect('Bewertung farbsymmetrisch', E.evaluate(w) === E.evaluate(bl), `${E.evaluate(w)} / ${E.evaluate(bl)}`);
  // Läufer allein gewinnt nicht; die gemeldete Bewertung bleibt nahe null
  expect('Remisnähe: König und Läufer gegen König', Math.abs(E.evaluate(new Position('8/8/8/4k3/8/3B4/4K3/8 w - - 0 1'))) < 80);
  // geeichte Bewertung: monoton, Mattwerte unverändert
  expect('Eichung monoton, Matt unverändert', E.calibrate(300) > E.calibrate(200) && E.calibrate(-300) === -E.calibrate(300) && E.calibrate(E.MATE - 3) === E.MATE - 3);
}
check('Bauernendspiel: Schlüsselfeld besetzen', '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', ['Kd4', 'Ke4', 'Kf4'], { timeMs: 1500 });
check('Freibauer läuft durch (Quadratregel)', '8/8/8/8/k7/8/7P/7K w - - 0 1', ['h4', 'h3', 'Kg2'], { timeMs: 800 });
process.exit(failed ? 1 : 0);
