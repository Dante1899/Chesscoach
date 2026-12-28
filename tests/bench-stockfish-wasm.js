// Entwicklerwerkzeug (nicht Teil der Standardtests): misst die Urteilsqualität des Coachs, wenn seine Analyse
// vom mitgelieferten Stockfish (WebAssembly, web/stockfish/) über die Anbindung web/js/sf-client.js kommt –
// dieselbe Messung wie tests/bench-stockfish.js für den eigenen Rechenkern, mit denselben Stellungen
// (tests/bench-positions.json; Messlatte: natives Stockfish 16, Tiefe 14, alle Züge) und denselben Schwellen.
//
// Stockfish läuft hier als node-Kindprozess; gesprochen wird wie im Browser nur UCI-Text. Die Anbindung ist
// dieselbe Datei wie in der App, nur die Verbindung (Kindprozess statt Web Worker) ist ausgetauscht.
//
//   node tests/bench-stockfish-wasm.js                    App-Zeiten (analyze 1100 ms / 6000 ms, evalMove 450 ms / 4000 ms)
//   node tests/bench-stockfish-wasm.js --depth 14 --mindepth 10 --jobs 2 --limit 100
//   node tests/bench-stockfish-wasm.js --slow 4           Rechenzeiten durch 4 geteilt: so schneidet ein viermal langsameres Gerät ab
//   node tests/bench-stockfish-wasm.js --own              zum Vergleich der eigene Rechenkern mit denselben Aufträgen (Wanduhr)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'web/js/i18n.js'));
require(path.join(ROOT, 'web/js/chess.js'));
require(path.join(ROOT, 'web/js/engine.js'));
const SfClient = require(path.join(ROOT, 'web/js/sf-client.js'));
const C = globalThis.SC.Chess, E = globalThis.SC.Engine;
const MATE = 30000, MATE_BOUND = 29000;

const args = process.argv.slice(2);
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
const classOf = (lossPct) => (lossPct >= 15 ? 3 : lossPct >= 9 ? 2 : lossPct >= 4.5 ? 1 : 0);
/** Urteil wie Coach.judgeMove (nur die Einstufung) – wörtlich wie in tests/bench-stockfish.js. */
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

/** Verbindung zu Stockfish als Kindprozess (statt Web Worker). */
function childTransport(file) {
  return (h) => {
    const p = cp.spawn(process.execPath, [file], { stdio: ['pipe', 'pipe', 'ignore'] });
    let buf = '';
    p.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); h.line(l); }
    });
    p.on('error', () => h.error('spawn-failed'));
    p.on('exit', () => h.error('exited'));
    return { post: (l) => { try { p.stdin.write(l + '\n'); } catch (e) { /* beendet */ } }, close: () => { try { p.kill(); } catch (e) { /* egal */ } } };
  };
}
const SF_FILE = path.resolve(opt('file', path.join(ROOT, 'web/stockfish/stockfish-19-lite-single.js')));
function createSf(limits) {
  return new Promise((resolve, reject) => {
    SfClient.create({ transport: childTransport(SF_FILE), limits, onReady: resolve, onUnavailable: (r) => reject(new Error('Stockfish nicht verfügbar: ' + r)) });
  });
}
/** Der eigene Rechenkern mit derselben Schnittstelle (zum Vergleich der Zeiten). */
const ownClient = { request: (cmd, a) => Promise.resolve().then(() => E.run(cmd, a)), cancel() {}, dispose() {} };

function summarize(rows) {
  const n = rows.length;
  const s = { positions: n, topMean: 0, top9: 0, top15: 0, depth: 0, ms: 0, msMax: 0, minDepth: 99, judged: 0, agree: 0, falseAlarm: 0, falseAlarmBase: 0, missed: 0, missedBase: 0, off2: 0, byKind: {}, evals: 0, evalMs: 0, evalMsMax: 0, mae: 0, threats: 0, all: [] };
  for (const r of rows) {
    s.topMean += r.topLoss / n; if (r.topLoss >= 9) s.top9++; if (r.topLoss >= 15) s.top15++;
    s.depth += r.depth / n; s.ms += r.ms / n; if (r.ms > s.msMax) s.msMax = r.ms;
    if (r.depth < s.minDepth) s.minDepth = r.depth;
    if (r.threat) s.threats++;
    s.all.push(r.ms);
    for (const m of r.evalMs) { s.evals++; s.evalMs += m; if (m > s.evalMsMax) s.evalMsMax = m; }
    r.q.forEach((q, k) => {
      const t = r.sfq[k], kind = r.kind[k];
      s.judged++;
      s.mae += Math.abs(Math.min(50, r.loss[k]) - Math.min(50, r.sfLoss[k]));
      const b = s.byKind[kind] || (s.byKind[kind] = { n: 0, agree: 0 });
      b.n++;
      if (q === t) { s.agree++; b.agree++; }
      if (Math.abs(q - t) >= 2) s.off2++;
      if (r.sfLoss[k] < 4.5) { s.falseAlarmBase++; if (q >= 2) s.falseAlarm++; }
      if (r.sfLoss[k] >= 15) { s.missedBase++; if (q === 0) s.missed++; }
    });
  }
  s.evalMs = s.evals ? s.evalMs / s.evals : 0;
  s.mae = s.judged ? s.mae / s.judged : 0;
  s.all.sort((a, b) => a - b);
  s.p50 = s.all[Math.floor(n * 0.5)] || 0; s.p95 = s.all[Math.floor(n * 0.95)] || 0;
  delete s.all;
  return s;
}
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + ' %' : '–');
function report(label, s) {
  console.log(`${label}: ${s.positions} Stellungen, Tiefe ${s.depth.toFixed(1)} (geringste ${s.minDepth}), analyze ${s.ms.toFixed(0)} ms im Mittel (Wanduhr; Median ${s.p50.toFixed(0)}, 95 % unter ${s.p95.toFixed(0)}, höchstens ${s.msMax.toFixed(0)})`);
  console.log(`  a) Top-Zug: mittlerer Verlust ${s.topMean.toFixed(2)} Gewinn-%, Fehler (≥9) ${pc(s.top9, s.positions)}, grob (≥15) ${pc(s.top15, s.positions)}`);
  console.log(`  b) Urteile: ${s.judged}, gleiche Klasse ${pc(s.agree, s.judged)}, um ≥2 Klassen daneben ${pc(s.off2, s.judged)}, ` +
    `Fehlalarme ${s.falseAlarm}/${s.falseAlarmBase} (${pc(s.falseAlarm, s.falseAlarmBase)}), übersehene grobe Fehler ${s.missed}/${s.missedBase} (${pc(s.missed, s.missedBase)})`);
  console.log(`     mittlere Abweichung des Verlusts ${s.mae.toFixed(2)} Gewinn-% (bei 50 gekappt), evalMove ${s.evals}-mal, im Mittel ${s.evalMs.toFixed(0)} ms, höchstens ${s.evalMsMax.toFixed(0)}`);
  console.log('     je Zugart: ' + Object.keys(s.byKind).map((k) => `${k} ${pc(s.byKind[k].agree, s.byKind[k].n)}`).join(', ') + `; Drohungen gemeldet in ${s.threats} Stellungen`);
}

(async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'bench-positions.json'), 'utf8')).positions;
  const limit = Math.min(+opt('limit', data.length), data.length);
  const own = flag('own');
  const jobs = own ? 1 : Math.max(1, +opt('jobs', 2));
  const slow = Math.max(1, +opt('slow', 1));
  const D = SfClient.DEFAULTS;
  const depth = +opt('depth', D.analyze.depth), minDepth = +opt('mindepth', D.analyze.minDepth);
  const limits = { analyze: { depth, minDepth }, evalMove: { depth, minDepth }, threat: { depth: +opt('threatdepth', D.threat.depth) } };
  // wie in der App (requestAnalysis / userMove); die Mindesttiefe des eigenen Rechenkerns gilt nur für diesen
  const aArgs = { multipv: 3, timeMs: +opt('time', 1100) / slow, minDepth: 8, maxMs: +opt('maxms', 6000) / slow };
  const eArgs = { timeMs: +opt('evaltime', 450) / slow, minDepth: 8, maxMs: +opt('evalmaxms', 4000) / slow };
  const rows = [];
  let next = 0;
  async function loop() {
    const client = own ? ownClient : await createSf(limits);
    while (next < limit) {
      const i = next++, P = data[i];
      if (own) E.run('reset'); else await client.request('reset');
      const base = { start: C.START_FEN, moves: P.moves };
      const t0 = Date.now();
      const an = await client.request('analyze', Object.assign({}, base, aArgs));
      const ms = Date.now() - t0;
      const top = an.lines[0], sfBest = P.sf[P.best];
      const res = { i, kind: [], sfLoss: [], q: [], sfq: [], loss: [], topLoss: winPct(sfBest) - winPct(P.sf[top.move]), ms, depth: top.depth, evalMs: [],
        threat: !!(an.threat && (mateIn(an.threat.score) > 0 || an.threat.gain >= 180)) };
      for (const pr of P.probes) {
        let played = an.lines.find((l) => l.move === pr.move);
        if (!played) {
          const t1 = Date.now();
          played = await client.request('evalMove', Object.assign({ move: pr.move }, base, eArgs));
          res.evalMs.push(Date.now() - t1);
        }
        const c = coachClass(top, played, pr.move);
        const sfLoss = winPct(sfBest) - winPct(P.sf[pr.move]);
        res.kind.push(pr.kind); res.sfLoss.push(sfLoss); res.q.push(c.q); res.sfq.push(classOf(sfLoss)); res.loss.push(c.lossPct);
      }
      rows.push(res);
      if (!flag('quiet')) process.stderr.write(`\r${rows.length}/${limit}   `);
    }
    if (client.dispose) client.dispose();
  }
  await Promise.all(Array.from({ length: jobs }, loop));
  if (!flag('quiet')) process.stderr.write('\r            \r');
  const label = own ? `Eigener Rechenkern (engine.js) · analyze ${aArgs.timeMs} ms, evalMove ${eArgs.timeMs} ms, Wanduhr`
    : `Stockfish 19 Lite WASM über sf-client.js · Tiefe ${depth} (mindestens ${minDepth}), analyze ${aArgs.timeMs}/${aArgs.maxMs} ms, evalMove ${eArgs.timeMs}/${eArgs.maxMs} ms, ${jobs} gleichzeitig`;
  const s = summarize(rows);
  report(label, s);
  if (flag('json')) console.log(JSON.stringify(s));
  if (opt('dump')) fs.writeFileSync(opt('dump'), JSON.stringify(rows));
})().catch((err) => { console.error(err); process.exit(1); });
