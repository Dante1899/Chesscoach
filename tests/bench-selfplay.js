// Entwicklerwerkzeug (nicht Teil der Standardtests): lässt zwei Fassungen des Rechenkerns gegeneinander spielen.
//
//   node tests/bench-selfplay.js --a alt/engine.js --b web/js/engine.js --games 60 --time 120 --jobs 2
//   node tests/bench-selfplay.js --a alt/engine.js --b web/js/engine.js --level 2 --games 40     (Spielstufe statt Zeit)
//
// Jede Eröffnung (die ersten Halbzüge der Hauptvariante jedes Buchs) wird zweimal gespielt, mit vertauschten
// Farben. Zeit je Zug zählt als CPU-Zeit des Prozesses. Ausgabe aus Sicht von B: Siege/Remis/Niederlagen
// und der daraus geschätzte Elo-Unterschied.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'web/js/chess.js'));
const C = globalThis.SC.Chess;
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };

function mulberry(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function openings() {
  require(path.join(ROOT, 'web/js/book.js'));
  const dir = path.join(ROOT, 'web/js');
  for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
  const out = [];
  const rnd = mulberry(4711);
  for (const o of globalThis.SC_OPENINGS) {
    const book = globalThis.SC.Book.forOpening(o);
    // Hauptvariante und zwei zufällige Buchwege, jeweils 6–10 Halbzüge
    for (let v = 0; v < 3; v++) {
      const pos = new C.Position(), moves = [];
      const n = 6 + ((rnd() * 5) | 0);
      while (moves.length < n) {
        const e = book.lookup(pos);
        if (!e.length) break;
        const pick = v === 0 ? e[0] : e[(rnd() * e.length) | 0];
        moves.push(pick.uci); pos.make(pos.moveFromUci(pick.uci));
      }
      const key = moves.join(' ');
      if (!out.includes(key)) out.push(key);
    }
  }
  return out;
}

function playGames() {
  Date.now = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
  const A = require(path.resolve(opt('a'))), B = require(path.resolve(opt('b')));
  const [si, sn] = opt('shard', '0/1').split('/').map(Number);
  const games = +opt('games', 40), time = +opt('time', 120), level = +opt('level', 0);
  const ops = openings();
  for (let g = si; g < games; g += sn) {
    const start = ops[(g >> 1) % ops.length].split(' ');
    const bWhite = g % 2 === 0;
    const rngA = mulberry(1000 + g), rngB = mulberry(2000 + g);
    A.run('reset'); B.run('reset');
    const pos = C.replay(C.START_FEN, start);
    let res = null, plies = 0, streak = 0, adj = 0;
    while (!(res = pos.result()) && plies < 240) {
      const bToMove = (pos.side === C.WHITE) === bWhite;
      const E = bToMove ? B : A;
      const r = level ? E.play(pos, level, bToMove ? rngB : rngA) : E.search(pos, { timeMs: time });
      if (!r.move) break;
      // klar entschiedene Partien abkürzen: beide Seiten sehen acht Halbzüge lang über 7 Bauern Vorteil derselben Seite
      if (!level) {
        const white = pos.side === C.WHITE ? r.score : -r.score;
        if (Math.abs(white) > 700) { streak = (Math.sign(white) === Math.sign(adj) ? streak + 1 : 1); adj = white; } else { streak = 0; adj = 0; }
        if (streak >= 8) { res = { winner: adj > 0 ? C.WHITE : C.BLACK, type: 'abbruch' }; break; }
      }
      pos.make(r.move); plies++;
    }
    const winner = res ? res.winner : -1;
    const score = winner < 0 ? 0.5 : ((winner === C.WHITE) === bWhite ? 1 : 0);
    process.stdout.write(JSON.stringify({ g, score, plies, type: res ? res.type : 'lang' }) + '\n');
  }
}

(async () => {
  if (args[0] === 'shard') return playGames();
  const jobs = +opt('jobs', 2);
  const pass = args.filter((a, i) => !(a === '--jobs' || args[i - 1] === '--jobs'));
  const parts = await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise((resolve) => {
    cp.execFile(process.execPath, [__filename, 'shard', ...pass, '--shard', `${k}/${jobs}`], { maxBuffer: 1 << 24 }, (err, stdout, stderr) => {
      if (err) console.error(stderr || err);
      resolve(stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    });
  })));
  const rows = [].concat(...parts);
  const w = rows.filter((r) => r.score === 1).length, d = rows.filter((r) => r.score === 0.5).length, l = rows.filter((r) => r.score === 0).length;
  const n = rows.length, p = (w + d / 2) / Math.max(1, n);
  const elo = p <= 0 ? -Infinity : p >= 1 ? Infinity : -400 * Math.log10(1 / p - 1);
  const se = Math.sqrt(Math.max(1e-9, (w * (1 - p) ** 2 + d * (0.5 - p) ** 2 + l * p ** 2) / Math.max(1, n)) / Math.max(1, n));
  const eloAt = (q) => (q <= 0.001 ? -999 : q >= 0.999 ? 999 : -400 * Math.log10(1 / q - 1));
  console.log(`B gegen A: +${w} =${d} -${l} (${n} Partien), ${(100 * p).toFixed(1)} %, Elo ${elo.toFixed(0)} (95 %: ${eloAt(p - 1.96 * se).toFixed(0)} … ${eloAt(p + 1.96 * se).toFixed(0)}), ` +
    `mittlere Länge ${(rows.reduce((s, r) => s + r.plies, 0) / Math.max(1, n)).toFixed(0)} Halbzüge`);
})();
