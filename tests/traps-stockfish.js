// Prüft die Fallensammlung (web/js/traps.js) mit Stockfish (nicht Teil der App: `stockfish` im Pfad oder Umgebungsvariable
// STOCKFISH). Für jede Falle werden die Bewertungen ausgegeben; bei einem Verstoß endet der Lauf mit Fehlercode 1.
//
//   punish  Der Lösungszug ist der beste Zug und gewinnt klar (≥ +2,0 Bauern, Matt oder ≥ 1,5 Bauern besser als der
//           zweitbeste Zug). Verglichen wird die Suche nur über den Lösungszug mit der Suche über alle anderen Züge –
//           so wird auch ein Opfer richtig bewertet, das die Engine in der Breite erst spät findet.
//           Die Fortsetzung folgt den besten Zügen: Jeder Zug liegt höchstens 0,5 Bauern unter dem besten.
//           Zeigt die Lösung bewusst eine naheliegendere, schwächere Verteidigung (z. B. das Schlagen der Dame im
//           Seekadettenmatt), muss in traps.js direkt über der Falle ein Kommentar „// Natürliche Verteidigung: …“ stehen.
//   avoid   Der verlockende Zug ist mindestens 1,5 Bauern schlechter als der beste Zug. Die Widerlegung beginnt mit dem
//           besten Gegenzug (oder einem praktisch gleichwertigen, ≤ 0,2 Bauern darunter) und bleibt bei den besten Zügen
//           des Gegners (≤ 0,5); am Ende steht der Lernende mindestens 1,5 Bauern schlechter als mit dem besten Zug.
//           Zeigt sie eine naheliegende, schwächere Verteidigung des Lernenden, braucht es denselben Kommentar.
//           Jeder Zug aus safe liegt höchstens 0,4 Bauern unter dem besten.
//
// Aufruf: node tests/traps-stockfish.js [--depth 20] [--threads 1] [Fallen- oder Eröffnungs-IDs …]
// Mit einem Thread (Vorgabe) und geleertem Hash je Falle ist das Ergebnis wiederholbar; der volle Lauf dauert dann
// je nach Rechner 10 bis 30 Minuten. Einzelne Fallen oder Eröffnungen lassen sich über ihre IDs auswählen.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
require(path.join(dir, 'chess.js'));
require(path.join(dir, 'traps.js'));
const C = globalThis.SC.Chess, T = globalThis.SC_TRAPS || [];
const source = fs.readFileSync(path.join(dir, 'traps.js'), 'utf8');

const args = process.argv.slice(2);
const opt = (name, def) => (args.includes(name) ? +args[args.indexOf(name) + 1] : def);
const depth = Math.max(1, opt('--depth', 20)), threads = opt('--threads', 1);
const only = args.filter((a, i) => !a.startsWith('--') && !/^--/.test(args[i - 1] || ''));
const WIN = 200, GAP = 150, LOSS = 150, STEP = 50, SAFE = 40, SAME = 20, MATE = 100000;

const sf = spawn(process.env.STOCKFISH || 'stockfish');
sf.on('error', () => { console.error('Stockfish nicht gefunden. Installieren oder STOCKFISH=/pfad/zu/stockfish setzen.'); process.exit(2); });
let buf = '', waiter = null;
sf.stdout.on('data', (d) => { buf += d; if (waiter && /bestmove/.test(buf)) { const b = buf; buf = ''; const w = waiter; waiter = null; w(b); } });
/** Sucht die Stellung; liefert die Varianten (beste zuerst) als { cp, mate, move } aus Sicht der Seite am Zug. */
const go = (fen, multipv, searchmoves) => new Promise((res) => {
  waiter = (out) => {
    const rows = new Map();
    for (const l of out.split('\n')) {
      const m = /multipv (\d+) score (cp|mate) (-?\d+)(?! (?:upper|lower)bound).* pv (\S+)/.exec(l);
      if (m) rows.set(+m[1], { cp: m[2] === 'cp' ? +m[3] : (+m[3] > 0 ? MATE - +m[3] : -MATE - +m[3]), mate: m[2] === 'mate' ? +m[3] : null, move: m[4] });
    }
    res(Array.from(rows.keys()).sort((a, b) => a - b).map((k) => rows.get(k)));
  };
  sf.stdin.write(`setoption name MultiPV value ${multipv || 1}\nposition fen ${fen}\ngo depth ${depth}${searchmoves ? ' searchmoves ' + searchmoves.join(' ') : ''}\n`);
});
const show = (r) => (r.mate !== null ? '#' + r.mate : (r.cp > 0 ? '+' : '') + (r.cp / 100).toFixed(2));
const val = (cp) => (Math.abs(cp) > MATE - 1000 ? (cp > 0 ? '#' + (MATE - cp) : '#-' + (MATE + cp)) : (cp > 0 ? '+' : '') + (cp / 100).toFixed(2));
const hasNote = (id) => {
  const at = source.indexOf(`id: '${id}'`); if (at < 0) return false;
  const prev = source.lastIndexOf('});', at);              // der Kommentar steht über dem T.push der Falle
  return /\/\/ Natürliche Verteidigung:/.test(source.slice(prev < 0 ? 0 : prev, at));
};
/** Bewertung eines Zugs im Vergleich zum besten (beides aus Sicht der Seite am Zug). */
async function rate(pos, uci) {
  let best = (await go(pos.fen(), 1))[0];
  const played = best.move === uci ? best : (await go(pos.fen(), 1, [uci]))[0];
  if (played.cp > best.cp) best = played;      // die gezielte Suche hat mehr gefunden als die Suche in der Breite
  return { best, played, loss: best.cp - played.cp };
}
const others = (pos, uci) => pos.legal().map((m) => pos.uci(m)).filter((u) => u !== uci);
const san = (pos, uci) => { const m = pos.moveFromUci(uci); return m ? pos.san(m) : '?' + uci; };

(async () => {
  sf.stdin.write(`setoption name Threads value ${threads}\nsetoption name Hash value 256\n`);
  const list = T.filter((t) => !only.length || only.includes(t.id) || only.includes(t.openingId));
  let bad = 0, n = 0;
  console.log(`Stockfish, Tiefe ${depth}: ${list.length} Fallen`);
  for (const t of list) {
    n++;
    const errs = [], out = [];
    const pos = C.replay(null, t.line), noted = hasNote(t.id);
    sf.stdin.write('ucinewgame\n');              // Hash leeren: Das Ergebnis einer Falle hängt nicht von den anderen ab
    const follow = async (p, moves, from, learnerFirst, what) => {
      // prüft die Züge moves[from…]: beide Seiten sollen bei den besten Zügen bleiben
      for (let i = from; i < moves.length; i++) {
        const mine = learnerFirst ? i % 2 === 0 : i % 2 === 1;      // Zug des Lernenden?
        const r = await rate(p, moves[i]), s = san(p, moves[i]);
        out.push(`${s} ${show(r.played)}${r.loss > 0 ? ` (bester ${san(p, r.best.move)} ${show(r.best)})` : ''}`);
        const weakDefence = t.type === 'punish' ? !mine : mine;      // die Seite, die sich verteidigt
        if (r.loss > STEP && !(weakDefence && noted)) {
          errs.push(`${what}: ${s} ist ${(r.loss / 100).toFixed(2)} schlechter als ${san(p, r.best.move)}` + (weakDefence ? ' – beste Verteidigung zeigen oder „// Natürliche Verteidigung: …“ kommentieren' : ''));
        }
        p.make(p.moveFromUci(moves[i]));
      }
    };
    if (t.type === 'punish') {
      const first = san(pos, t.solution[0]), rest = others(pos, t.solution[0]);
      const best = (await go(pos.fen(), 1, [t.solution[0]]))[0];
      const second = rest.length ? (await go(pos.fen(), 1, rest))[0] : null;
      const gap = second ? best.cp - second.cp : MATE;
      out.push(`${first} ${show(best)}` + (second ? `, zweitbester ${san(pos, second.move)} ${show(second)}` : ''));
      if (gap < 0) errs.push(`Lösungszug ${first} ist nicht der beste Zug (${san(pos, second.move)} ${show(second)})`);
      else if (!(best.mate > 0 || best.cp >= WIN || gap >= GAP)) errs.push(`${first} gewinnt nicht klar genug (${show(best)}, Abstand zum zweitbesten ${(gap / 100).toFixed(2)})`);
      const p = new C.Position(pos.fen()); p.make(p.moveFromUci(t.solution[0]));
      await follow(p, t.solution, 1, true, 'solution');
      if (p.legal().length) {
        const end = (await go(p.fen(), 1))[0], mine = p.side === pos.side ? end.cp : -end.cp;
        out.push(`am Ende ${val(mine)}`);
        if (mine < Math.min(WIN, best.cp) - STEP) errs.push(`am Ende der Lösung steht der Lernende nur ${val(mine)}`);
      } else out.push(p.inCheck() ? 'am Ende Matt' : 'am Ende Patt');
    } else {
      const best = (await go(pos.fen(), 1))[0];
      out.push(`bester ${san(pos, best.move)} ${show(best)}`);
      const safe = await go(pos.fen(), t.safe.length, t.safe);
      for (const u of t.safe) {
        const r = safe.find((x) => x.move === u) || (await go(pos.fen(), 1, [u]))[0];
        out.push(`sicher ${san(pos, u)} ${show(r)}`);
        if (best.cp - r.cp > SAFE) errs.push(`safe: ${san(pos, u)} ist ${((best.cp - r.cp) / 100).toFixed(2)} schlechter als ${san(pos, best.move)}`);
      }
      const p = new C.Position(pos.fen()), tempting = san(p, t.tempting);
      p.make(p.moveFromUci(t.tempting));
      const r = await rate(p, t.refute[0]), after = -r.best.cp;
      out.push(`verlockend ${tempting} ${val(after)} (Verlust ${Math.abs(after) > MATE - 1000 ? 'Matt' : ((best.cp - after) / 100).toFixed(2)})`);
      if (best.cp - after < LOSS) errs.push(`tempting: ${tempting} verliert nur ${((best.cp - after) / 100).toFixed(2)} gegenüber ${san(pos, best.move)}`);
      const s0 = san(p, t.refute[0]);
      out.push(`${s0} ${show(r.played)}${r.loss > 0 ? ` (bester ${san(p, r.best.move)} ${show(r.best)})` : ''}`);
      if (r.loss > SAME) errs.push(`refute: ${s0} ist nicht der beste Gegenzug (${san(p, r.best.move)} ${show(r.best)}, ${s0} ${show(r.played)})`);
      p.make(p.moveFromUci(t.refute[0]));
      await follow(p, t.refute, 1, false, 'refute');
      if (p.legal().length) {
        const end = (await go(p.fen(), 1))[0], mine = p.side === pos.side ? end.cp : -end.cp;
        out.push(`am Ende ${val(mine)}`);
        if (best.cp - mine < LOSS) errs.push(`am Ende der Widerlegung ist der Verlust nicht klar (${val(mine)} statt ${show(best)})`);
      } else out.push(p.inCheck() ? 'am Ende Matt' : 'am Ende Patt');
    }
    if (errs.length) bad++;
    console.log(`${errs.length ? 'FAIL' : 'ok  '} ${t.id} [${t.type}]${noted ? ' (natürliche Verteidigung)' : ''}`);
    console.log('       ' + out.join(' | '));
    for (const e of errs) console.log('       - ' + e);
  }
  console.log(bad ? `${bad} von ${n} Fallen mit Verstößen (Tiefe ${depth}).` : `Alle ${n} Fallen bestätigt (Tiefe ${depth}).`);
  sf.stdin.write('quit\n');
  sf.on('close', () => process.exit(bad ? 1 : 0));
})();
