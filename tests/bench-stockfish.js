// Entwicklerwerkzeug (nicht Teil der Standardtests): misst die Urteilsqualität des eigenen Rechenkerns
// gegen Stockfish als Messlatte. Stockfish wird nur hier benutzt und gehört nicht zum Produkt.
//
// Voraussetzung: Stockfish im Pfad (Linux: apt-get install stockfish) oder Umgebungsvariable STOCKFISH.
//
//   node tests/bench-stockfish.js build            erzeugt tests/bench-positions.json neu (dauert einige Minuten)
//   node tests/bench-stockfish.js run              misst web/js/engine.js mit den App-Zeiten (analyze 1100 ms, evalMove 450 ms)
//   node tests/bench-stockfish.js run --engine pfad/zu/engine.js --time 600 --evaltime 250 --jobs 2 --limit 100
//   node tests/bench-stockfish.js sweep            dieselbe Messung für 300/600/1100/2000/3000 ms
//   node tests/bench-stockfish.js run --fixdepth 6 feste Rechentiefe statt Zeit (welche Tiefe braucht ein verlässliches Urteil?)
//   Weitere Schalter: --mode app|ref|refall (siehe unten), --mindepth N, --wallclock
//
// Aufbau: Aus allen Eröffnungsbüchern werden mit festem Zufallsstartwert Partien herausgespielt (Buchzüge,
// dann eine Mischung aus guten, mittelmäßigen und zufälligen Zügen). Aus jeder Partie stammen einige Stellungen.
// Für jede Stellung bewertet Stockfish (feste Tiefe, MultiPV über alle Züge) jeden zulässigen Zug.
// Gemessen wird dann
//   a) wie gut der Top-Zug von analyze laut Stockfish ist (Verlust in Gewinnprozent),
//   b) wie treu das Urteil über einzelne „Nutzerzüge“ ist (bester, mittlerer, schwacher, zufälliger Zug),
//      gebildet wie in der App (analyze, bei Bedarf evalMove; Schwellen wie Coach.judgeMove).
// Zeitlimits zählen hier als CPU-Zeit des Prozesses (nicht Wanduhr), damit die Werte auch auf einer
// ausgelasteten Maschine vergleichbar bleiben.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const DATA = path.join(__dirname, 'bench-positions.json');
require(path.join(ROOT, 'web/js/chess.js'));
const C = globalThis.SC.Chess;
const MATE = 30000, MATE_BOUND = 29000;

const args = process.argv.slice(2);
const cmd = args[0] || 'run';
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const flag = (name) => args.includes('--' + name);

function winPct(cpv) {
  if (cpv > MATE_BOUND) return 100;
  if (cpv < -MATE_BOUND) return 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cpv)) - 1);
}
function mateIn(score) {
  if (score > MATE_BOUND) return Math.ceil((MATE - score) / 2);
  if (score < -MATE_BOUND) return -Math.ceil((MATE + score) / 2);
  return 0;
}
function mulberry(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const CLASSES = ['ok', 'inacc', 'mistake', 'blunder'];
const classOf = (lossPct) => (lossPct >= 15 ? 3 : lossPct >= 9 ? 2 : lossPct >= 4.5 ? 1 : 0);

// ---------- Stockfish ----------

class Stockfish {
  constructor() {
    this.p = cp.spawn(process.env.STOCKFISH || (fs.existsSync('/usr/games/stockfish') ? '/usr/games/stockfish' : 'stockfish'));
    this.buf = ''; this.lines = []; this.waiter = null;
    this.p.stdout.on('data', (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1);
        this.lines.push(line);
        if (this.waiter && this.waiter.test(line)) { const w = this.waiter; this.waiter = null; const got = this.lines; this.lines = []; w.resolve(got); }
      }
    });
  }
  send(s) { this.p.stdin.write(s + '\n'); }
  until(test) { return new Promise((resolve) => { this.waiter = { test, resolve }; }); }
  async init() {
    this.send('uci'); await this.until((l) => l === 'uciok');
    this.send('setoption name Threads value 1'); this.send('setoption name Hash value 64');
    this.send('isready'); await this.until((l) => l === 'readyok');
  }
  /** Bewertet die besten `multipv` Züge; liefert [{ move, score }] aus Sicht der Seite am Zug. */
  async evalMoves(moves, depth, multipv) {
    this.send('setoption name MultiPV value ' + multipv);
    this.send('position startpos' + (moves.length ? ' moves ' + moves.join(' ') : ''));
    this.send('go depth ' + depth);
    const lines = await this.until((l) => l.startsWith('bestmove'));
    const out = new Map();
    let maxDepth = 0;
    for (const l of lines) {
      const m = /^info depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/.exec(l);
      if (!m) continue;
      const d = +m[1];
      if (d < maxDepth) continue;
      if (d > maxDepth) { maxDepth = d; out.clear(); }
      const v = +m[4];
      out.set(+m[2], { move: m[5], score: m[3] === 'cp' ? v : (v > 0 ? MATE - 2 * v + 1 : -MATE - 2 * v) });
    }
    return [...out.keys()].sort((a, b) => a - b).map((k) => out.get(k));
  }
  quit() { this.send('quit'); }
}

// ---------- Stellungen erzeugen ----------

function loadBooks() {
  require(path.join(ROOT, 'web/js/book.js'));
  const dir = path.join(ROOT, 'web/js');
  for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
  return globalThis.SC_OPENINGS.map((o) => ({ id: o.id, book: globalThis.SC.Book.forOpening(o) }));
}

async function build() {
  const rnd = mulberry(20261225);
  const books = loadBooks();
  const GAMES = +opt('games', 8), TRUTH_DEPTH = +opt('depth', 14);
  const jobs = [];
  for (const { id, book } of books) for (let g = 0; g < GAMES; g++) jobs.push({ id, book, seed: (rnd() * 1e9) | 0 });
  const NPROC = +opt('jobs', 2);
  const out = [];
  let next = 0;
  async function workerLoop() {
    const sf = new Stockfish();
    await sf.init();
    while (next < jobs.length) {
      const job = jobs[next++];
      sf.send('ucinewgame'); sf.send('isready'); await sf.until((l) => l === 'readyok'); // je Partie frisch: reproduzierbar
      const r = mulberry(job.seed);
      const pos = new C.Position();
      const moves = [];
      const bookPlies = 4 + ((r() * 11) | 0), maxPly = 22 + ((r() * 50) | 0);
      while (moves.length < maxPly && !pos.result()) {
        let uci = null;
        const entries = moves.length < bookPlies ? job.book.lookup(pos) : [];
        if (entries.length) uci = entries[(r() * entries.length) | 0].uci;
        else {
          const x = r();
          const legal = pos.legal();
          if (x < 0.13) uci = pos.uci(legal[(r() * legal.length) | 0]);
          else {
            const top = await sf.evalMoves(moves, 6, 4);
            uci = (x < 0.38 && top.length > 1 ? top[1 + ((r() * (top.length - 1)) | 0)] : top[0]).move;
          }
        }
        const m = pos.moveFromUci(uci);
        if (!m) break;
        moves.push(uci); pos.make(m);
      }
      // bis zu drei Stellungen je Partie, mindestens sechs Halbzüge auseinander
      const plies = [];
      for (let tries = 0; tries < 30 && plies.length < 3; tries++) {
        const ply = 8 + ((r() * Math.max(1, moves.length - 8)) | 0);
        if (ply <= moves.length && plies.every((q) => Math.abs(q - ply) >= 6)) plies.push(ply);
      }
      for (const ply of plies.sort((a, b) => a - b)) {
        const sub = moves.slice(0, ply);
        const p = C.replay(C.START_FEN, sub);
        const legal = p.legal();
        if (legal.length < 3 || p.result()) continue;
        const truth = await sf.evalMoves(sub, TRUTH_DEPTH, legal.length);
        if (truth.length < legal.length) continue;
        const best = truth[0].score;
        if (Math.abs(best) > 800 && Math.abs(best) < MATE_BOUND) continue; // längst entschieden: Urteile wären beliebig
        const sf_ = {};
        for (const t of truth) sf_[t.move] = t.score;
        const loss = (u) => winPct(best) - winPct(sf_[u]);
        const probes = [{ kind: 'best', move: truth[0].move }];
        const mids = truth.filter((t) => loss(t.move) >= 3 && loss(t.move) < 14).sort((a, b) => Math.abs(loss(a.move) - 7) - Math.abs(loss(b.move) - 7));
        if (mids.length) probes.push({ kind: 'mid', move: mids[0].move });
        const weak = truth.filter((t) => loss(t.move) >= 15);
        if (weak.length) probes.push({ kind: 'weak', move: weak[(r() * weak.length) | 0].move });
        const rest = truth.filter((t) => !probes.some((q) => q.move === t.move));
        if (rest.length) probes.push({ kind: 'random', move: rest[(r() * rest.length) | 0].move });
        out.push({ opening: job.id, ply, moves: sub, fen: p.fen(), sf: sf_, best: truth[0].move, probes });
      }
      process.stderr.write(`\r${next}/${jobs.length} Partien, ${out.length} Stellungen   `);
    }
    sf.quit();
  }
  await Promise.all(Array.from({ length: NPROC }, workerLoop));
  out.sort((a, b) => (a.opening + a.moves.join('')).localeCompare(b.opening + b.moves.join('')));
  fs.writeFileSync(DATA, JSON.stringify({ created: new Date().toISOString().slice(0, 10), truth: 'Stockfish 16, Tiefe ' + TRUTH_DEPTH + ', MultiPV über alle Züge', positions: out }));
  process.stderr.write(`\n${out.length} Stellungen nach ${DATA}\n`);
}

// ---------- Messen ----------

/** Urteil wie Coach.judgeMove (nur die Einstufung). */
function coachClass(bestLine, played, uci) {
  const bestScore = Math.max(bestLine.score, played.score);
  const loss = Math.max(0, bestScore - played.score);
  const lossPct = Math.max(0, winPct(bestScore) - winPct(played.score));
  const isBest = bestLine.move === uci || loss <= 10;
  let q = isBest ? 0 : classOf(lossPct);
  const miBest = mateIn(bestScore), miPlayed = mateIn(played.score);
  if (miPlayed < 0 && miBest >= 0) q = 3;
  if (miBest > 0 && miPlayed <= 0 && q !== 3) q = winPct(played.score) > 90 ? 1 : 2;
  return { q, lossPct };
}

function shard() {
  // Zeit als CPU-Zeit des Prozesses zählen: unempfindlich gegen andere Last auf der Maschine
  if (!flag('wallclock')) Date.now = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
  const E = require(path.resolve(opt('engine', path.join(ROOT, 'web/js/engine.js'))));
  const [si, sn] = opt('shard', '0/1').split('/').map(Number);
  const time = +opt('time', 1100), evalTime = +opt('evaltime', Math.round(time * 450 / 1100));
  const mode = opt('mode', 'app');
  // feste Rechentiefe statt Zeit: zeigt, welche Tiefe für verlässliche Urteile nötig ist
  const fixed = +opt('fixdepth', 0);
  const aOpts = fixed ? { depth: fixed, minDepth: fixed, timeMs: 600000 } : { timeMs: time };
  const eOpts = fixed ? { depth: fixed, minDepth: fixed, timeMs: 600000 } : { timeMs: evalTime };
  if (opt('mindepth') !== undefined) { aOpts.minDepth = eOpts.minDepth = +opt('mindepth'); }
  const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
  const data = JSON.parse(fs.readFileSync(DATA, 'utf8')).positions;
  const limit = +opt('limit', data.length);
  for (let i = si; i < Math.min(limit, data.length); i += sn) {
    const P = data[i];
    E.run('reset');
    const t0 = cpuMs();
    const an = E.run('analyze', Object.assign({ start: C.START_FEN, moves: P.moves, multipv: 3 }, aOpts));
    const t1 = cpuMs();
    const top = an.lines[0];
    const sfBest = P.sf[P.best];
    const res = { i, kind: [], sfLoss: [], q: [], sfq: [], topLoss: winPct(sfBest) - winPct(P.sf[top.move]), ms: t1 - t0, depth: top.depth, d2: an.lines[1] ? an.lines[1].depth : 0, evalDepth: [], loss: [] };
    for (const pr of P.probes) {
      let played = an.lines.find((l) => l.move === pr.move), bestLine = top;
      // Modus „app“: wie die App bisher (Zug aus den Analyse-Linien, sonst evalMove gegen die beste Linie).
      // Modus „ref“: Züge außerhalb der Linien gegen den Vergleichswert in gleicher Tiefe (evalMove.best).
      // Modus „refall“: jeden Zug über evalMove und dessen Vergleichswert beurteilen.
      if (!played || mode === 'refall') {
        const r = E.run('evalMove', Object.assign({ start: C.START_FEN, moves: P.moves, move: pr.move }, eOpts));
        played = r;
        res.evalDepth.push(r.depth);
        if (mode !== 'app' && r.best) bestLine = { move: r.best.move, score: r.best.score };
      }
      const c = coachClass(bestLine, played, pr.move);
      const sfLoss = winPct(sfBest) - winPct(P.sf[pr.move]);
      res.kind.push(pr.kind); res.sfLoss.push(sfLoss); res.q.push(c.q); res.sfq.push(classOf(sfLoss)); res.loss.push(c.lossPct);
    }
    process.stdout.write(JSON.stringify(res) + '\n');
  }
}

function measure(o) {
  const jobs = +opt('jobs', 2);
  const procs = [];
  for (let k = 0; k < jobs; k++) {
    const a = [__filename, 'shard', '--shard', `${k}/${jobs}`, '--time', String(o.time), '--evaltime', String(o.evalTime), '--mode', o.mode, '--engine', o.engine];
    for (const name of ['limit', 'fixdepth', 'mindepth']) if (opt(name) !== undefined) a.push('--' + name, opt(name));
    if (flag('wallclock')) a.push('--wallclock');
    procs.push(new Promise((resolve) => cp.execFile(process.execPath, a, { maxBuffer: 1 << 26 }, (err, stdout, stderr) => {
      if (err) console.error(stderr || err);
      resolve(stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    })));
  }
  return Promise.all(procs).then((parts) => summarize([].concat(...parts)));
}

function summarize(rows) {
  const n = rows.length;
  const s = { positions: n, topMean: 0, top9: 0, top15: 0, depth: 0, d2: 0, ms: 0, msMax: 0, minDepth: 99, shallow: 0, judged: 0, agree: 0, falseAlarm: 0, falseAlarmBase: 0, missed: 0, missedBase: 0, off2: 0, byKind: {}, evalDepth: 0, evals: 0, mae: 0 };
  for (const r of rows) {
    s.topMean += r.topLoss / n; if (r.topLoss >= 9) s.top9++; if (r.topLoss >= 15) s.top15++;
    s.depth += r.depth / n; s.d2 += r.d2 / n; s.ms += r.ms / n; if (r.ms > s.msMax) s.msMax = r.ms;
    if (r.depth < s.minDepth) s.minDepth = r.depth; if (r.depth < 6) s.shallow++;
    for (const d of r.evalDepth) { s.evalDepth += d; s.evals++; }
    r.q.forEach((q, k) => {
      const t = r.sfq[k], kind = r.kind[k];
      s.judged++;
      if (r.loss && typeof r.loss[k] === 'number') s.mae += Math.abs(Math.min(50, r.loss[k]) - Math.min(50, r.sfLoss[k]));
      const b = s.byKind[kind] || (s.byKind[kind] = { n: 0, agree: 0 });
      b.n++;
      if (q === t) { s.agree++; b.agree++; }
      if (Math.abs(q - t) >= 2) s.off2++;
      if (r.sfLoss[k] < 4.5) { s.falseAlarmBase++; if (q >= 2) s.falseAlarm++; }
      if (r.sfLoss[k] >= 15) { s.missedBase++; if (q === 0) s.missed++; }
    });
  }
  s.evalDepth = s.evals ? s.evalDepth / s.evals : 0;
  s.mae = s.judged ? s.mae / s.judged : 0;
  return s;
}

const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + ' %' : '–');
function report(label, s) {
  console.log(`${label}: ${s.positions} Stellungen, Tiefe ${s.depth.toFixed(1)} (2. Linie ${s.d2.toFixed(1)}, geringste ${s.minDepth}, unter 6: ${s.shallow}), analyze ${s.ms.toFixed(0)} ms CPU im Mittel, höchstens ${s.msMax.toFixed(0)}`);
  console.log(`  a) Top-Zug: mittlerer Verlust ${s.topMean.toFixed(2)} Gewinn-%, Fehler (≥9) ${pc(s.top9, s.positions)}, grob (≥15) ${pc(s.top15, s.positions)}`);
  console.log(`  b) Urteile: ${s.judged}, gleiche Klasse ${pc(s.agree, s.judged)}, um ≥2 Klassen daneben ${pc(s.off2, s.judged)}, ` +
    `Fehlalarme ${s.falseAlarm}/${s.falseAlarmBase} (${pc(s.falseAlarm, s.falseAlarmBase)}), übersehene grobe Fehler ${s.missed}/${s.missedBase} (${pc(s.missed, s.missedBase)})`);
  console.log(`     mittlere Abweichung des Verlusts ${s.mae.toFixed(2)} Gewinn-% (bei 50 gekappt), evalMove ${s.evals}-mal, mittlere Tiefe ${s.evalDepth.toFixed(1)}`);
  console.log('     je Zugart: ' + Object.keys(s.byKind).map((k) => `${k} ${pc(s.byKind[k].agree, s.byKind[k].n)}`).join(', '));
}

(async () => {
  if (cmd === 'build') return build();
  if (cmd === 'shard') return shard();
  const engine = path.resolve(opt('engine', path.join(ROOT, 'web/js/engine.js')));
  const mode = opt('mode', 'app');
  if (cmd === 'run') {
    const time = +opt('time', 1100), evalTime = +opt('evaltime', Math.round(time * 450 / 1100));
    const s = await measure({ time, evalTime, mode, engine });
    report(`${path.basename(engine)} · analyze ${time} ms, evalMove ${evalTime} ms, Modus ${mode}`, s);
    if (flag('json')) console.log(JSON.stringify(s));
  } else if (cmd === 'sweep') {
    for (const time of [300, 600, 1100, 2000, 3000]) {
      const evalTime = Math.round(time * 450 / 1100);
      const s = await measure({ time, evalTime, mode, engine });
      report(`${path.basename(engine)} · analyze ${time} ms, evalMove ${evalTime} ms, Modus ${mode}`, s);
    }
  } else console.log('Aufruf: build | run | sweep  (siehe Dateikopf)');
})();
