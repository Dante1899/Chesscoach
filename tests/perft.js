// Prüft den Zuggenerator gegen bekannte Perft-Zahlen.
const { Position } = require('../web/js/chess.js');

function perft(pos, depth) {
  if (depth === 0) return 1;
  const moves = pos.legal();
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) { pos.make(m); n += perft(pos, depth - 1); pos.unmake(); }
  return n;
}

const cases = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 4, 4085603],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 4, 2103487],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', 4, 3894594],
];

let failed = 0;
for (const [fen, depth, expected] of cases) {
  const pos = new Position(fen);
  const before = pos.fen() + pos.lo + ':' + pos.hi;
  const t = Date.now();
  const n = perft(pos, depth);
  const ok = n === expected && before === pos.fen() + pos.lo + ':' + pos.hi;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} perft(${depth}) = ${n} (erwartet ${expected}) ${Date.now() - t} ms  ${fen}`);
}

// Hash muss nach Zugumstellung gleich sein und zur Neuberechnung passen
{
  const a = new Position(), b = new Position();
  for (const s of ['Nf3', 'Nf6', 'c4', 'e6']) a.make(a.moveFromSan(s));
  for (const s of ['c4', 'e6', 'Nf3', 'Nf6']) b.make(b.moveFromSan(s));
  const c = new Position(a.fen());
  const ok = a.lo === b.lo && a.hi === b.hi && a.lo === c.lo && a.hi === c.hi && a.key() === b.key();
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} Hash bei Zugumstellung`);
}
// SAN: Mehrdeutigkeit, Schach, Matt, Umwandlung
{
  const p = new Position('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
  const m = p.moveFromSan('Qxf7#');
  const ok1 = m && p.san(m) === 'Qxf7#';
  const p2 = new Position('8/P7/8/8/8/k7/8/K1N1N3 w - - 0 1');
  const names = p2.legal().map((x) => p2.san(x));
  const ok2 = names.includes('Ncd3') && names.includes('Ned3') && names.includes('a8=Q+');
  if (!ok1 || !ok2) failed++;
  console.log(`${ok1 && ok2 ? 'ok  ' : 'FAIL'} SAN`);
}
process.exit(failed ? 1 : 0);
