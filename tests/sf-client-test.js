// Prüft die Logik der Stockfish-Anbindung (web/js/sf-client.js) ohne Stockfish und ohne Browser:
// Ein nachgestelltes UCI-Programm antwortet nach Drehbuch. Geprüft werden das Lesen der UCI-Zeilen, die
// Mattschreibweise, die Auswahl gleich tiefer Linien, die Befehle an das Programm (nur geprüfter Text),
// Zeitgrenzen, Abbrechen, Warteschlange, alle Wege zu „nicht verfügbar“ und die Weiche mit Rückfall.
// Aufruf: node tests/sf-client-test.js        (der Test mit dem echten Stockfish im Browser: tests/e2e-stockfish.js)
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'web/js/i18n.js'));
require(path.join(ROOT, 'web/js/chess.js'));
require(path.join(ROOT, 'web/js/engine.js'));
require(path.join(ROOT, 'web/js/coach.js'));
const Sf = require(path.join(ROOT, 'web/js/sf-client.js'));
const SC = globalThis.SC, C = SC.Chess, Co = SC.Coach;

let failed = 0;
function check(name, ok, info) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = (p) => p.then((v) => ({ ok: true, v }), (e) => ({ ok: false, msg: e.message, sfUnavailable: !!e.sfUnavailable, reason: e.reason }));

/**
 * Nachgestelltes UCI-Programm. `onGo(go, ctx)` bestimmt, was auf `go` geschieht: ctx.info(tiefe, k, wert, pv),
 * ctx.raw(zeile), ctx.best(zug) beendet die Suche. Ohne ctx.best läuft die Suche, bis `stop` kommt (falls
 * `answersStop`), dann antwortet das Programm mit dem zuletzt gemeldeten Zug.
 */
function fake(opts) {
  opts = opts || {};
  const f = { sent: [], searching: null, closed: false, h: null };
  f.transport = (h) => {
    f.h = h;
    if (opts.throwOnCreate) throw new Error('verboten');
    return {
      post(line) {
        f.sent.push(line);
        if (opts.mute) return;
        const say = (l) => setTimeout(() => { if (!f.closed) h.line(l); }, 0);
        if (line === 'uci') { say('id name Drehbuch 1'); say('option name MultiPV type spin default 1 min 1 max 256'); if (!opts.noUciOk) say('uciok'); }
        else if (line === 'isready') say('readyok');
        else if (line.startsWith('go')) {
          const ctx = {
            last: 'e2e4',
            raw: (l) => say(l),
            info: (d, k, score, pv) => { if (k === 1) ctx.last = pv.split(' ')[0]; say(`info depth ${d} seldepth ${d + 2} multipv ${k} score ${score} nodes 100 nps 1000 hashfull 0 time 1 pv ${pv}`); },
            best: (mv) => { f.searching = null; say('bestmove ' + (mv || ctx.last)); },
          };
          f.searching = ctx;
          (opts.onGo || ((go, c) => { c.info(10, 1, 'cp 20', 'e2e4 e7e5'); c.best(); }))(line, ctx, f);
        } else if (line === 'stop') {
          if (f.searching && opts.answersStop !== false) f.searching.best();
        }
      },
      close() { f.closed = true; },
    };
  };
  return f;
}
function client(f, extra) {
  return new Promise((resolve) => {
    const events = [];
    const c = Sf.create(Object.assign({ transport: f.transport, onReady: () => { events.push('ready'); resolve({ c, events }); }, onUnavailable: (why) => { events.push('unavailable:' + why); resolve({ c, events }); } }, extra));
  });
}
// Die Gegenprobe (eine Suche je Linie von der Folgestellung aus) ist in den Abschnitten 1–10 abgeschaltet, damit dort
// jede Suche einzeln nachvollziehbar bleibt; Abschnitt 11 prüft sie eigens.
const A = (moves, extra) => Object.assign({ start: C.START_FEN, moves, multipv: 3, timeMs: 1100, minDepth: 8, maxMs: 6000, verify: false }, extra);
const E = (moves, move, extra) => Object.assign({ start: C.START_FEN, moves, move, timeMs: 450, minDepth: 8, maxMs: 4000, verify: false }, extra);
const goes = (f) => f.sent.filter((l) => l.startsWith('go'));

(async () => {
  // --- 1. UCI-Zeilen lesen ---
  const P = Sf._parseInfo;
  let i = P('info depth 12 seldepth 19 multipv 2 score cp -38 nodes 137481 nps 449284 hashfull 44 time 306 pv g1f3 b8c6 d2d4');
  check('info-Zeile: Tiefe, Linie, Bewertung, Variante', i && i.depth === 12 && i.k === 2 && i.score === -38 && i.pv.join(' ') === 'g1f3 b8c6 d2d4');
  check('Schrankenwerte (upperbound/lowerbound) werden übergangen', P('info depth 18 seldepth 25 multipv 1 score cp 30 upperbound nodes 1 nps 1 hashfull 7 time 4 pv d2d4 e5d4') === null &&
    P('info depth 18 seldepth 25 multipv 1 score cp 30 lowerbound nodes 1 nps 1 hashfull 7 time 4 pv d2d4') === null);
  check('Zeilen ohne Variante (currmove, string) werden übergangen', P('info depth 10 currmove e2e4 currmovenumber 1') === null && P('info string Network replica 1') === null && P('bestmove e2e4') === null);
  const m1 = P('info depth 10 seldepth 2 multipv 1 score mate 1 nodes 200 nps 1 hashfull 0 time 2 pv a1a8').score;
  const m3 = P('info depth 10 seldepth 6 multipv 1 score mate 3 nodes 200 nps 1 hashfull 0 time 2 pv a1a8').score;
  const l2 = P('info depth 10 seldepth 4 multipv 1 score mate -2 nodes 200 nps 1 hashfull 0 time 2 pv a1a8').score;
  check('Matt in der Schreibweise des Coachs: mate 1 → MATE − 1, mate 3 → MATE − 5, mate −2 → −MATE + 4', m1 === 29999 && m3 === 29995 && l2 === -29996 && Co.mateIn(m1) === 1 && Co.mateIn(m3) === 3 && Co.mateIn(l2) === -2,
    `${m1}, ${m3}, ${l2}`);
  check('Mattgrenzen stimmen mit engine.js überein; große Werte bleiben darunter', Sf.MATE === SC.Engine.MATE && Sf.MATE_BOUND === SC.Engine.MATE_BOUND &&
    P('info depth 9 seldepth 9 multipv 1 score cp 99999 nodes 1 nps 1 hashfull 0 time 1 pv e2e4').score < Sf.MATE_BOUND);
  check('Umrechnung auf die Rohwerte des eigenen Rechenkerns ist die Umkehrung seiner Eichung', [0, 100, 196, 380, 520, 700, -450].every((v) => Math.abs(SC.Engine.calibrate(Sf._toOwnScale(v)) - v) <= 2));
  check('Drohung: Matt zählt immer; ohne Ertrag der Variante keine Drohung; mit Ertrag und Bestätigung schon',
    Sf._threatGain(29999, 50, 0, 0) > 29000 && Sf._threatGain(600, -550, 100, 20) < 180 && Sf._threatGain(450, 0, 0, 320) >= 180 && Sf._threatGain(450, -440, 420, 400) < 180 && Sf._threatGain(-29998, 500, 0, 0) < 0);

  // --- 2. analyze: Befehle und Auswahl der Linien ---
  let f = fake({ onGo: (go, c) => {
    for (let d = 1; d <= 3; d++) { c.info(d, 1, 'cp ' + (30 + d), 'g1f3 b8c6 f1c4'); c.info(d, 2, 'cp ' + (40 + d), 'b1c3 g8f6'); c.info(d, 3, 'cp 5', 'd2d4 e5d4 d1d4 zzzz'); }
    c.info(4, 1, 'cp 99', 'f1c4 g8f6');   // Tiefe 4 bleibt unvollständig
    c.raw('info depth 4 seldepth 5 multipv 2 score cp 80 lowerbound nodes 1 nps 1 hashfull 0 time 1 pv b1c3');
    c.best('f1c4');
  } });
  let { c, events } = await client(f);
  check('Start: uci → uciok → isready → readyok, dann bereit', events.join() === 'ready' && c.ready && c.name === 'Drehbuch 1' && f.sent.join('|') === 'uci|isready');
  let an = await c.request('analyze', A(['e2e4', 'e7e5']));
  check('analyze schickt MultiPV, Stellung und go mit Tiefe und Zeitdeckel', f.sent.slice(2, 5).join('|') === 'setoption name MultiPV value 3|position startpos moves e2e4 e7e5|go depth 14 movetime 6000', f.sent.slice(2, 5).join(' | '));
  check('Nur die tiefste vollständig gerechnete Stufe zählt (alle Linien in derselben Tiefe)', an.lines.length === 3 && an.lines.every((l) => l.depth === 3) && an.depth === 3);
  check('Linien nach Bewertung geordnet, auch wenn das Programm sie anders reiht', an.lines.map((l) => l.move).join() === 'b1c3,g1f3,d2d4' && an.lines[0].score === 43 && an.lines[0].raw === 43);
  check('Unzulässiges Ende einer Variante wird abgeschnitten', an.lines[2].pv.join(' ') === 'd2d4 e5d4 d1d4');
  check('Die Drohung wird in der Stellung mit vertauschtem Zugrecht gesucht (FEN, MultiPV 1)', f.sent.includes('setoption name MultiPV value 1') && /^position fen rnbqkbnr\/pppp1ppp\/8\/4p3\/4P3\/8\/PPPP1PPP\/RNBQKBNR b KQkq - /.test(f.sent.find((l) => l.startsWith('position fen')) || '') && goes(f).length === 2 && /^go depth 10 movetime \d+$/.test(goes(f)[1]),
    goes(f)[1]);
  check('Ergebnisform wie SC.Engine.run (lines, threat, static, depth) plus Quelle', ['lines', 'threat', 'static', 'depth', 'engine'].every((k) => k in an) && an.engine === 'stockfish' && Number.isInteger(an.static));

  // Stockfish wiederholt beim Rechnen der nächsten Tiefe die übrigen Linien mit der alten Tiefe und in neuer Reihenfolge
  f = fake({ onGo: (go, c) => {
    c.info(11, 1, 'cp 40', 'e2e4 e7e5'); c.info(11, 2, 'cp 30', 'd2d4 d7d5'); c.info(11, 3, 'cp 20', 'g1f3 d7d5');
    c.info(12, 1, 'cp 45', 'd2d4 d7d5'); c.info(11, 2, 'cp 40', 'e2e4 e7e5'); c.info(11, 3, 'cp 20', 'g1f3 d7d5');   // d4 überholt e4; Tiefe 12 bleibt unvollständig
    c.best('d2d4');
  } });
  ({ c } = await client(f));
  an = await c.request('analyze', A([], { threat: false }));
  check('Wiederholte Linien der vorigen Tiefe überschreiben die fertige Tiefe nicht (kein Zug doppelt)', an.depth === 11 && an.lines.map((l) => l.move + ' ' + l.score).join() === 'e2e4 40,d2d4 30,g1f3 20',
    an.lines.map((l) => l.move + ' ' + l.score).join());

  // Linie mit unzulässigem erstem Zug fällt weg; Stellung ohne Züge braucht das Programm nicht
  f = fake({ onGo: (go, c) => { c.info(10, 1, 'cp 10', 'e2e5 e7e5'); c.info(10, 2, 'cp 5', 'd2d4'); c.best('d2d4'); } });
  ({ c } = await client(f));
  an = await c.request('analyze', A([], { multipv: 2, threat: false }));
  check('Eine Linie mit unzulässigem Zug wird nicht weitergereicht', an.lines.length === 1 && an.lines[0].move === 'd2d4' && an.threat === null);
  const before = f.sent.length;
  const mate = await c.request('analyze', A(['f2f3', 'e7e5', 'g2g4', 'd8h4']));
  check('Stellung ohne zulässige Züge: leeres Ergebnis, kein Befehl an das Programm', mate.lines.length === 0 && mate.threat === null && mate.depth === 0 && f.sent.length === before);
  const few = await c.request('analyze', { start: '7k/8/8/8/8/8/8/K7 w - - 0 1', moves: [], multipv: 5, threat: false, timeMs: 100, maxMs: 200 });
  check('MultiPV wird auf die Zahl der zulässigen Züge begrenzt; Start aus FEN geht als „position fen“', f.sent.includes('setoption name MultiPV value 3') && f.sent.includes('position fen 7k/8/8/8/8/8/8/K7 w - - 0 1') && few.lines.length >= 1);

  // --- 3. Nur geprüfter Text erreicht das Programm ---
  f = fake();
  ({ c } = await client(f));
  await c.request('analyze', A(['e2e4 junk', 'e7e5'], { threat: false }));
  let r = await settle(c.request('analyze', A(['e2e4', 'e7e5\nquit'])));
  const r2 = await settle(c.request('analyze', { start: 'unsinn\nquit', moves: [] }));
  const r3 = await settle(c.request('evalMove', E([], 'e2e4\nquit')));
  check('Anhängsel an Zügen und Zeilenumbrüche gelangen nicht in die Befehle', f.sent.includes('position startpos moves e2e4 e7e5') && !f.sent.some((l) => /junk|quit|\n/.test(l)), f.sent.filter((l) => l.startsWith('position')).join(' | '));
  check('Unzulässige Züge und unlesbare Startstellungen lehnen den Auftrag ab (ohne Ausfall)', !r.ok && !r.sfUnavailable && !r2.ok && !r2.sfUnavailable && r3.ok && r3.v === null && c.ready);
  r = await settle(c.request('play', { start: C.START_FEN, moves: [], level: 3 }));
  check('Unbekannte Aufträge (z. B. play) werden abgelehnt – der Gegner bleibt beim eigenen Rechenkern', !r.ok && !r.sfUnavailable && c.ready);

  // --- 4. evalMove ---
  f = fake({ onGo: (go, c) => {
    const only = / searchmoves (\S+)/.exec(go);
    if (only) { c.info(11, 1, 'cp -120', only[1] + ' e7e5'); c.info(12, 1, 'cp -150', only[1] + ' e7e5'); c.best(only[1]); }
    else { for (const d of [11, 12]) { c.info(d, 1, 'cp 40', 'e2e4 e7e5'); c.info(d, 2, 'cp 30', 'd2d4 d7d5'); c.info(d, 3, 'cp 20', 'g1f3 d7d5'); } c.best('e2e4'); }
  } });
  ({ c } = await client(f));
  let ev = await c.request('evalMove', E([], 'a2a3'));
  check('evalMove ohne vorherige Analyse: Zug per searchmoves, dann Vergleichszug in derselben Tiefe', goes(f).length === 2 && goes(f)[0] === 'go depth 14 movetime 2000 searchmoves a2a3' && goes(f)[1] === 'go depth 12 movetime 2000',
    goes(f).join(' | '));
  check('evalMove: Form wie SC.Engine.run (move, score, raw, depth, pv, best)', ev.move === 'a2a3' && ev.score === -150 && ev.raw === -150 && ev.depth === 12 && ev.pv.join(' ') === 'a2a3 e7e5' && ev.best.move === 'e2e4' && ev.best.score === 40 && ev.best.depth === 12);
  await c.request('analyze', A([], { threat: false }));
  const n = goes(f).length;
  ev = await c.request('evalMove', E([], 'h2h4'));
  check('evalMove nach der Analyse derselben Stellung: eine Suche in der Tiefe der Analyse, Vergleich aus der Analyse', goes(f).length === n + 1 && goes(f)[n] === 'go depth 12 movetime 4000 searchmoves h2h4' && ev.best.move === 'e2e4' && ev.best.score === 40);
  ev = await c.request('evalMove', E(['e2e4'], 'e7e5', { reference: false }));
  check('reference: false → best ist null', ev.move === 'e7e5' && ev.best === null);
  const sentBefore = f.sent.length;
  check('Unzulässiger Zug → null, ohne das Programm zu fragen', (await c.request('evalMove', E([], 'e2e5'))) === null && f.sent.length === sentBefore);
  f = fake({ onGo: (go, c) => { if (/searchmoves/.test(go)) { c.info(12, 1, 'cp 90', 'a2a3 e7e5'); c.best('a2a3'); } else { c.info(12, 1, 'cp 40', 'e2e4 e7e5'); c.best('e2e4'); } } });
  ({ c } = await client(f));
  ev = await c.request('evalMove', E([], 'a2a3'));
  check('Der Vergleichszug ist nie schlechter als der geprüfte Zug', ev.score === 90 && ev.best.score === 90 && ev.best.move === 'a2a3');

  // --- 5. Zeitgrenzen ---
  f = fake({ onGo: (go, c) => { for (let d = 1; d <= 10; d++) c.info(d, 1, 'cp ' + d, 'e2e4 e7e5'); } });   // rechnet weiter, bis stop kommt
  ({ c } = await client(f));
  let t0 = Date.now();
  an = await c.request('analyze', A([], { multipv: 1, threat: false, timeMs: 60, maxMs: 5000 }));
  check('Richtmaß verstrichen und Mindesttiefe erreicht → stop, Ergebnis aus der erreichten Tiefe', f.sent.includes('stop') && an.depth === 10 && Date.now() - t0 < 1500, `${Date.now() - t0} ms`);
  f = fake({ onGo: (go, c, ff) => { c.info(5, 1, 'cp 1', 'e2e4'); setTimeout(() => { if (ff.searching) { c.info(10, 1, 'cp 2', 'd2d4'); } }, 150); } });
  ({ c } = await client(f));
  t0 = Date.now();
  an = await c.request('analyze', A([], { multipv: 1, threat: false, timeMs: 40, maxMs: 5000 }));
  check('Unter der Mindesttiefe wird über das Richtmaß hinaus weitergerechnet', an.depth === 10 && an.lines[0].move === 'd2d4' && Date.now() - t0 >= 140, `${Date.now() - t0} ms`);
  check('Der Zeitdeckel des Auftrags geht als movetime mit; mehr als die Obergrenze gibt es nie', goes(f)[0] === 'go depth 14 movetime 5000' &&
    (await (async () => { const g = fake(); const k = (await client(g)).c; await k.request('analyze', A([], { threat: false, maxMs: 999999 })); return goes(g)[0]; })()) === 'go depth 14 movetime 8000');

  // --- 6. Abbrechen und Warteschlange ---
  f = fake({ onGo: (go, c) => { c.info(10, 1, 'cp 1', 'e2e4 e7e5'); } });
  ({ c } = await client(f));
  const p1 = settle(c.request('analyze', A([], { multipv: 1, threat: false, timeMs: 5000 })));
  const p2 = settle(c.request('analyze', A(['d2d4'], { multipv: 1, threat: false })));
  await sleep(30);
  check('Aufträge laufen nacheinander: der zweite wartet auf das Ende des ersten', goes(f).length === 1 && f.sent.filter((l) => l.startsWith('position')).length === 1);
  c.cancel();
  const [a1, a2] = [await p1, await p2];
  check('cancel lehnt laufende und wartende Aufträge mit „abgebrochen“ ab und schickt stop', !a1.ok && !a2.ok && a1.msg === 'abgebrochen' && a2.msg === 'abgebrochen' && !a1.sfUnavailable && f.sent.includes('stop'));
  const p3 = c.request('analyze', A(['c2c4'], { multipv: 1, threat: false, timeMs: 30 }));
  an = await p3;
  check('Der nächste Auftrag startet erst nach dem bestmove der abgebrochenen Suche und läuft normal', an.lines.length === 1 && c.ready && f.sent.indexOf('position startpos moves c2c4') > f.sent.indexOf('stop'));

  // --- 7. Nicht verfügbar: beim Start ---
  f = fake({ mute: true });
  let made = client(f, { readyTimeoutMs: 80 });
  ({ c, events } = await made);
  check('Meldet sich das Programm nicht: „nicht verfügbar“ (timeout)', events.join() === 'unavailable:timeout' && c.state === 'dead' && f.closed);
  f = fake({ noUciOk: true });
  const early = Sf.create({ transport: f.transport, readyTimeoutMs: 80 });
  r = await settle(early.request('analyze', A([])));
  check('Ein vor dem Start gestellter Auftrag wird dann abgelehnt (erkennbar am Fehler)', !r.ok && r.sfUnavailable && r.reason === 'timeout');
  r = await settle(early.request('evalMove', E([], 'e2e4')));
  check('Spätere Aufträge werden sofort abgelehnt', !r.ok && r.sfUnavailable);
  ({ events } = await client(fake({ throwOnCreate: true })));
  check('Lässt sich der Worker nicht anlegen: „nicht verfügbar“', /^unavailable:worker-blocked/.test(events.join()), events.join());
  const W = globalThis.WebAssembly;
  try {
    globalThis.WebAssembly = undefined;
    events = await new Promise((resolve) => Sf.create({ onReady: () => resolve('ready'), onUnavailable: (why) => resolve('unavailable:' + why) }));
  } finally { globalThis.WebAssembly = W; }
  check('Ohne WebAssembly: „nicht verfügbar“', events === 'unavailable:no-webassembly');
  events = await new Promise((resolve) => Sf.create({ onReady: () => resolve('ready'), onUnavailable: (why) => resolve('unavailable:' + why) }));
  check('Ohne Web Worker (hier: node): „nicht verfügbar“', events === 'unavailable:no-worker');

  // --- 8. Nicht verfügbar: Ausfall im Betrieb ---
  f = fake({ answersStop: false, onGo: () => {} });
  ({ c, events } = await client(f, { limits: { graceMs: 40, stopGraceMs: 60 } }));
  t0 = Date.now();
  const hang1 = settle(c.request('analyze', A([], { timeMs: 30, maxMs: 60 })));
  const hang2 = settle(c.request('evalMove', E([], 'e2e4')));
  const [h1, h2] = [await hang1, await hang2];
  check('Antwortet das Programm nicht mehr: stop, dann werden alle Aufträge abgelehnt', !h1.ok && h1.sfUnavailable && h1.reason === 'hang' && !h2.ok && h2.sfUnavailable && f.sent.includes('stop') && Date.now() - t0 < 1500, `${Date.now() - t0} ms`);
  check('Der Ausfall wird genau einmal gemeldet', events.join() === 'ready,unavailable:hang' && c.state === 'dead');
  f = fake({ onGo: () => {} });
  ({ c, events } = await client(f));
  const crash = settle(c.request('analyze', A([])));
  await sleep(20);
  f.h.error('worker-error: RuntimeError');
  r = await crash;
  check('Stürzt der Worker ab, wird der laufende Auftrag abgelehnt und der Ausfall gemeldet', !r.ok && r.sfUnavailable && /^unavailable:worker-error/.test(events[1] || ''));
  f = fake({ onGo: () => {} });
  ({ c, events } = await client(f));
  const gone = settle(c.request('analyze', A([])));
  c.dispose();
  r = await gone;
  check('dispose beendet still: Aufträge abgelehnt, keine Ausfallmeldung', !r.ok && r.sfUnavailable && events.join() === 'ready' && f.closed);

  // --- 9. Weiche mit Rückfall ---
  const own = { calls: [], cancelled: 0, request(cmd, a) { this.calls.push(cmd + ':' + (a.moves || []).join(' ')); return Promise.resolve(cmd === 'play' ? { move: 'e2e4' } : { lines: [{ move: 'e2e4', score: 1, raw: 1, depth: 8, pv: ['e2e4'] }], threat: null, static: 0, depth: 8, move: a.move, score: 0, best: null }); }, cancel() { this.cancelled++; } };
  f = fake({ onGo: (go, c) => { c.info(12, 1, 'cp 20', /searchmoves (\S+)/.test(go) ? RegExp.$1 : 'd2d4 d7d5'); c.best(); } });
  const log = [];
  const router = Sf.route(own, { transport: f.transport, onReady: () => log.push('ready'), onUnavailable: (why) => log.push('unavailable:' + why) });
  const first = await router.request('analyze', A(['e2e4']));
  check('Weiche: vor der Bereitschaft antwortet der eigene Rechenkern', !first.engine && own.calls.join() === 'analyze:e2e4');
  for (let k = 0; k < 50 && router.engine !== 'stockfish'; k++) await sleep(5);
  const second = await router.request('analyze', A(['d2d4'], { multipv: 1, threat: false }));
  const evA = await router.request('evalMove', E(['e2e4'], 'e7e5'));
  const evB = await router.request('evalMove', E(['d2d4'], 'd7d5'));
  const pl = await router.request('play', { start: C.START_FEN, moves: [], level: 2 });
  check('Weiche: danach Stockfish; ein Zug bleibt bei dem Programm, das die Stellung analysiert hat; play bleibt eigen',
    router.engine === 'stockfish' && second.engine === 'stockfish' && !evA.engine && evB.engine === 'stockfish' && pl.move === 'e2e4' && own.calls.join() === 'analyze:e2e4,evalMove:e2e4,play:', own.calls.join());
  router.cancel();
  check('Weiche: cancel erreicht beide Programme', own.cancelled === 1);
  f.h.error('worker-error');
  const third = await router.request('analyze', A(['c2c4']));
  check('Weiche: nach dem Ausfall wieder der eigene Rechenkern; die Meldungen kommen an', !third.engine && router.engine === 'own' && log.join() === 'ready,unavailable:worker-error');
  const f2 = fake({ answersStop: false, onGo: () => {} });
  const router2 = Sf.route(own, { transport: f2.transport, limits: { graceMs: 30, stopGraceMs: 40 } });
  for (let k = 0; k < 50 && router2.engine !== 'stockfish'; k++) await sleep(5);
  const inFlight = await router2.request('analyze', A(['g1f3'], { timeMs: 20, maxMs: 40 }));
  check('Weiche: Fällt Stockfish mitten im Auftrag aus, beantwortet ihn der eigene Rechenkern', !inFlight.engine && inFlight.lines.length === 1 && own.calls[own.calls.length - 1] === 'analyze:g1f3');
  router2.dispose();

  // --- 10. Auftraggeber gezielt abbrechen, Stockfish ab- und einschalten ---
  f = fake({ onGo: (go, c) => { c.info(10, 1, 'cp 1', 'e2e4 e7e5'); } });
  ({ c } = await client(f));
  const o1 = settle(c.request('analyze', A([], { multipv: 1, threat: false, timeMs: 5000 }), 'import'));
  const o2 = settle(c.request('analyze', A(['d2d4'], { multipv: 1, threat: false, timeMs: 30 })));
  const o3 = settle(c.request('analyze', A(['c2c4'], { multipv: 1, threat: false }), 'import'));
  await sleep(30);
  c.cancelOwner('import');
  const [b1, b2, b3] = [await o1, await o2, await o3];
  check('cancelOwner bricht nur die Aufträge des Auftraggebers ab (laufend und wartend); fremde werden beantwortet',
    !b1.ok && b1.msg === 'abgebrochen' && !b3.ok && b3.msg === 'abgebrochen' && b2.ok && b2.v.engine === 'stockfish' && f.sent.includes('stop'), JSON.stringify([b1, b2.ok, b3]));
  c.cancelOwner('niemand');
  const o4 = await settle(c.request('analyze', A(['g1f3'], { multipv: 1, threat: false, timeMs: 30 }), 'import'));
  check('… danach arbeitet die Anbindung normal weiter', o4.ok && o4.v.engine === 'stockfish');
  c.dispose();

  const own3 = { calls: [], owners: [], dropped: [], request(cmd, a, owner) { this.calls.push(cmd + ':' + (a.moves || []).join(' ')); this.owners.push(owner || ''); return Promise.resolve({ lines: [{ move: 'e2e4', score: 1, raw: 1, depth: 8, pv: ['e2e4'] }], threat: null, static: 0, depth: 8 }); }, cancel() {}, cancelOwner(o) { this.dropped.push(o); } };
  const f3 = fake({ onGo: (go, c) => { c.info(12, 1, 'cp 20', 'd2d4 d7d5'); c.best(); } });
  const log3 = [];
  const off = Sf.route(own3, { enabled: false, transport: f3.transport, onReady: () => log3.push('ready'), onUnavailable: (why) => log3.push('unavailable:' + why) });
  await sleep(30);
  const q1 = await off.request('analyze', A(['e2e4']), 'import');
  check('Weiche abgeschaltet: Stockfish wird gar nicht erst gestartet, der eigene Rechenkern antwortet (mit Auftraggeber)',
    off.status === 'off' && !off.enabled && f3.sent.length === 0 && !q1.engine && own3.owners.join() === 'import');
  off.setEnabled(true);
  check('Weiche eingeschaltet: Zustand „startet“', off.status === 'starting' && off.enabled);
  for (let k = 0; k < 50 && off.engine !== 'stockfish'; k++) await sleep(5);
  const q2 = await off.request('analyze', A(['d2d4'], { multipv: 1, threat: false }));
  check('… danach rechnet Stockfish', off.status === 'stockfish' && q2.engine === 'stockfish' && log3.join() === 'ready');
  off.cancelOwner('import');
  check('Weiche: cancelOwner erreicht den eigenen Rechenkern', own3.dropped.join() === 'import');
  const f4 = fake({ onGo: () => {} });
  const live = Sf.route(own3, { transport: f4.transport, onUnavailable: (why) => log3.push('unavailable:' + why) });
  for (let k = 0; k < 50 && live.engine !== 'stockfish'; k++) await sleep(5);
  const pend = settle(live.request('analyze', A(['b1c3'], { timeMs: 5000 })));
  await sleep(20);
  live.setEnabled(false);
  const q3 = await pend;
  check('Abschalten mitten im Auftrag: der eigene Rechenkern übernimmt, keine Ausfallmeldung',
    q3.ok && !q3.v.engine && live.status === 'off' && f4.closed && own3.calls[own3.calls.length - 1] === 'analyze:b1c3' && log3.join() === 'ready', log3.join());
  off.dispose();
  check('dispose: Weiche bleibt beim eigenen Rechenkern', off.engine === 'own' && off.status === 'off');

  // --- 11. Gegenprobe: Jede Linie wird von der Stellung nach ihrem ersten Zug aus nachgerechnet ---
  // Drehbuch: Von der Ausgangsstellung aus gilt e4 als glänzend (+6,00). Von der Stellung nach e4 aus sieht der Gegner
  // aber +5,00 für sich – wie in der gemeldeten Partie, in der Stockfish 12. De1+?? empfahl und Lxe1 übersah.
  const script = (reply) => (go, c, ff) => {
    const at = ff.sent.slice().reverse().find((l) => l.startsWith('position')) || '';
    const only = / searchmoves (\S+)/.exec(go);
    if (/ e2e4$/.test(at)) { c.info(12, 1, reply, 'e7e5 g1f3'); c.best('e7e5'); }
    else if (/ d2d4$/.test(at)) { c.info(12, 1, 'cp -35', 'd7d5 c2c4'); c.best('d7d5'); }
    else if (/ g1f3$/.test(at)) { c.info(12, 1, 'cp 60', 'd7d5'); c.best('d7d5'); }
    else if (only) { c.info(14, 1, 'cp 600', only[1] + ' a7a6'); c.best(only[1]); }
    else { c.info(14, 1, 'cp 600', 'e2e4 a7a6'); c.info(14, 2, 'cp 40', 'd2d4 d7d5'); c.info(14, 3, 'cp 20', 'g1f3 d7d5'); c.best('e2e4'); }
  };
  const V = (o) => Object.assign({ verify: true, threat: false }, o);
  f = fake({ onGo: script('cp 500') });
  ({ c } = await client(f));
  an = await c.request('analyze', A([], V()));
  check('Gegenprobe: eine zusätzliche Suche je Linie, von der Stellung nach ihrem ersten Zug aus (MultiPV 1)',
    goes(f).length === 4 && f.sent.filter((l) => l.startsWith('position')).join('|') === 'position startpos|position startpos moves e2e4|position startpos moves d2d4|position startpos moves g1f3'
    && goes(f).slice(1).every((g) => g === 'go depth 12 movetime 500'), f.sent.filter((l) => /^position|^go/.test(l)).join(' | '));
  check('… der widerlegte Zug verliert seinen Spitzenplatz und bekommt Bewertung und Fortsetzung der Gegenprobe',
    an.lines.map((l) => l.move).join() === 'd2d4,g1f3,e2e4' && an.lines[2].score === -500 && an.lines[2].raw === -500 && an.lines[2].checked === true && an.lines[2].pv.join(' ') === 'e2e4 e7e5 g1f3',
    an.lines.map((l) => `${l.move} ${l.score}`).join(', '));
  check('… bestätigte Linien bleiben unverändert (kleine Abweichungen zählen nicht, nach oben wird nie gebessert)',
    an.lines[0].score === 40 && !an.lines[0].checked && an.lines[0].pv.join(' ') === 'd2d4 d7d5' && an.lines[1].score === 20 && !an.lines[1].checked);
  ev = await c.request('evalMove', E([], 'e2e4', { verify: true }));
  check('evalMove: auch der gespielte Zug wird gegengeprüft; verglichen wird mit dem geprüften besten Zug',
    ev.move === 'e2e4' && ev.score === -500 && ev.checked === true && ev.best.move === 'd2d4' && ev.best.score === 40, `${ev.score} / ${ev.best.move} ${ev.best.score}`);
  f = fake({ onGo: script('mate 2') });
  ({ c } = await client(f));
  an = await c.request('analyze', A([], V()));
  check('Gegenprobe findet ein Matt des Gegners: aus unserer Sicht Matt in zwei Zügen gegen uns', an.lines[2].move === 'e2e4' && an.lines[2].score === -Sf.MATE + 4 && Co.mateIn(an.lines[2].score) === -2, String(an.lines[2].score));
  f = fake({ onGo: script('cp 500') });
  ({ c } = await client(f, { limits: { verify: { max: 1 } } }));
  an = await c.request('analyze', A([], V()));
  check('Die Zahl der Gegenproben ist einstellbar (hier nur die beste Linie)', goes(f).length === 2 && an.lines.map((l) => l.move).join() === 'd2d4,g1f3,e2e4');
  an = await c.request('analyze', A(['g1f3', 'g8f6'], V({ multipv: 1 })));
  const lastPos = f.sent.filter((l) => l.startsWith('position')).slice(-1)[0];
  check('Mit Zugliste wird der Zug an die Liste angehängt', lastPos === 'position startpos moves g1f3 g8f6 e2e4' && an.lines[0].score === -500, lastPos);

  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
