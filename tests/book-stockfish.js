// Prüft die Eröffnungsbücher mit Stockfish (nicht Teil der App, muss installiert sein: `stockfish` im Pfad
// oder Umgebungsvariable STOCKFISH). Zwei Prüfungen:
//   1. Jeder Buchzug: Wie viel schlechter als der beste Zug? Gemeldet werden empfohlene Züge mit ≥ 60 Hundertstel
//      Verlust und Gegnerzüge mit ≥ 150 (bewusst aufgenommene Fehler des Gegners sind dort erlaubt).
//   2. Jede Endstellung einer Variante: Bewertung aus Sicht der Seite, für die das Buch geschrieben ist.
// Bei geringer Tiefe schwanken die Werte in scharfen Stellungen um mehrere Zehntel – Auffälligkeiten mit größerer
// Tiefe nachprüfen. Aufruf: node tests/book-stockfish.js [--depth 16] [--leaves-only] [Eröffnungs-IDs…]
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const C = globalThis.SC.Chess, B = globalThis.SC.Book;
const args = process.argv.slice(2);
const depth = args.includes('--depth') ? +args[args.indexOf('--depth') + 1] : 16;
const leavesOnly = args.includes('--leaves-only');
const ids = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--depth');
const sf = spawn(process.env.STOCKFISH || 'stockfish');
sf.on('error', () => { console.error('Stockfish nicht gefunden. Installieren oder STOCKFISH=/pfad/zu/stockfish setzen.'); process.exit(2); });
let buf = '', waiter = null;
sf.stdout.on('data', (d) => { buf += d; if (waiter && /bestmove/.test(buf)) { const b = buf; buf = ''; const w = waiter; waiter = null; w(b); } });
const go = (fen, extra) => new Promise((res) => { waiter = res; sf.stdin.write(`position fen ${fen}\ngo depth ${depth} ${extra || ''}\n`); });
const score = (out) => {
  const ls = out.split('\n').filter((l) => / score /.test(l) && / pv /.test(l)); const l = ls[ls.length - 1] || '';
  const m = / score (cp|mate) (-?\d+)/.exec(l), best = / pv (\S+)/.exec(l);
  return { v: m ? (m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 9999 : -9999)) : 0, best: best ? best[1] : '' };
};
(async () => {
  sf.stdin.write('setoption name Threads value 2\nsetoption name Hash value 128\n');
  let flags = 0;
  for (const op of globalThis.SC_OPENINGS) {
    if (!op.pgn || (ids.length && !ids.includes(op.id))) continue;
    const user = op.side === 'b' ? 1 : 0;
    console.log(`== ${op.id}`);
    if (!leavesOnly) {
      const book = B.forOpening(op), seen = new Set(), rows = [];
      const walk = async (pos, line) => {
        const key = pos.key(); if (seen.has(key)) return; seen.add(key);
        const entries = book.lookup(pos); if (!entries.length) return;
        const best = score(await go(pos.fen()));
        for (const e of entries) {
          const r = e.uci === best.best ? best : score(await go(pos.fen(), 'searchmoves ' + e.uci));
          rows.push({ line: line.concat([e.san]).join(' '), side: pos.side, loss: best.v - r.v, best: best.best });
          const m = pos.moveFromUci(e.uci); pos.make(m); await walk(pos, line.concat([e.san])); pos.unmake();
        }
      };
      await walk(new C.Position(), []);
      const bad = rows.filter((r) => (r.side === user ? r.loss >= 60 : r.loss >= 150)).sort((a, b) => b.loss - a.loss);
      console.log(`   ${rows.length} Züge geprüft, ${bad.length} auffällig`);
      for (const r of bad) { flags++; console.log(`   ${r.side === user ? 'empfohlen' : 'Gegner'} −${r.loss} (besser ${r.best}): ${r.line}`); }
    }
    const leaves = [], pos = new C.Position();
    const collect = (node, line) => {
      if (!node.children.length) { leaves.push({ fen: pos.fen(), line: line.join(' '), side: pos.side }); return; }
      for (const ch of node.children) { const m = pos.moveFromSan(ch.san); if (!m) continue; pos.make(m); collect(ch, line.concat([ch.san])); pos.unmake(); }
    };
    collect(B.parseTree(op.pgn), []);
    for (const l of leaves) { const s = score(await go(l.fen)); l.v = l.side === user ? s.v : -s.v; }
    const vals = leaves.map((l) => l.v).sort((a, b) => a - b);
    console.log(`   ${leaves.length} Endstellungen: schlechteste ${vals[0]}, Median ${vals[vals.length >> 1]}, beste ${vals[vals.length - 1]} (Hundertstel Bauern aus deiner Sicht)`);
    for (const l of leaves.filter((x) => x.v <= -80).sort((a, b) => a.v - b.v)) { flags++; console.log(`   Endstellung ${l.v}: ${l.line}`); }
  }
  console.log(`${flags} Auffälligkeiten`);
  sf.stdin.write('quit\n');
})();
