// Prüft die Stockfish-Anbindung (web/js/sf-client.js + web/stockfish/) im Browser (Playwright, Chromium) –
// unabhängig von der App: Die Prüfseite tests/sf-harness.html lädt nur i18n, chess, engine, coach und sf-client.
//
// Der Test startet seine eigenen kleinen Server (zufällige freie Ports, nur 127.0.0.1) und beendet sie wieder:
//   „neu“    web/ mit der strengen Inhaltsrichtlinie (CSP) der App und dem Dateityp application/wasm
//   „eng“    wie „neu“, zusätzlich mit einer eigenen, engen Richtlinie für den Stockfish-Worker
//   „heute“  web/ so, wie die App vor der Einbindung ausliefert: .wasm ohne eigenen Dateityp
// Geprüft wird: Bereitschaft, Ergebnisform von analyze/evalMove (wie SC.Engine.run), Matt, Zusammenspiel mit
// SC.Coach auf Deutsch und Englisch, Vergleich mit dem eigenen Rechenkern, Abbrechen, Warteschlange,
// Rückfall bei fehlender Datei, fehlender .wasm-Datei, blockierter Ausführung und bei einem Ausfall im Betrieb.
//
// Aufruf: node tests/e2e-stockfish.js            (SF_POSITIONS=30 vergleicht mehr Stellungen und misst die Zeiten)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), WEB = path.join(ROOT, 'web');
const N_POS = Math.max(1, +(process.env.SF_POSITIONS || 6));

let failed = 0;
function check(name, ok, info) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
}

// ---------- Server ----------

const PAGE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const WORKER_CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'";
function serve(kind) {
  const mime = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
  if (kind !== 'heute') mime.wasm = 'application/wasm';
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    let f = path.join(WEB, p);
    if (p === '/sf-harness.html') f = path.join(__dirname, 'sf-harness.html');
    // Stockfish ohne seine .wasm-Datei: dasselbe Programm unter anderem Pfad, die .wasm-Datei fehlt dort
    else if (p === '/stockfish-ohne-wasm/stockfish-19-lite-single.js') f = path.join(WEB, 'stockfish/stockfish-19-lite-single.js');
    else if (!f.startsWith(WEB + path.sep)) { res.writeHead(404); return res.end(); }
    if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    const ext = path.extname(f).slice(1);
    const h = { 'Content-Type': mime[ext] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (ext === 'html') { h['Content-Security-Policy'] = PAGE_CSP; h['Referrer-Policy'] = 'no-referrer'; }
    if (kind === 'eng' && ext === 'js' && p.startsWith('/stockfish/')) h['Content-Security-Policy'] = WORKER_CSP;
    res.writeHead(200, h); res.end(fs.readFileSync(f));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/sf-harness.html` })));
}

// ---------- Hilfen in der Seite ----------

/** Wird in der Seite ausgeführt: kleine Werkzeuge unter window.H. */
function installHelpers() {
  const C = SC.Chess;
  const H = window.H = { sf: null, unavailable: [] };
  /** Startet die Anbindung und meldet, was zuerst kommt: bereit oder nicht verfügbar. */
  H.create = (opts) => new Promise((resolve) => {
    const t0 = performance.now();
    H.unavailable = [];
    H.sf = SC.SfClient.create(Object.assign({}, opts, {
      onReady: (c) => resolve({ ok: true, ms: Math.round(performance.now() - t0), name: c.name }),
      onUnavailable: (reason) => { H.unavailable.push(reason); resolve({ ok: false, reason, ms: Math.round(performance.now() - t0) }); },
    }));
  });
  /** Der eigene Rechenkern im Worker, wie ihn die App anspricht (EngineClient in Kurzform). */
  H.own = (() => {
    let w = null, seq = 0;
    const pending = new Map();
    const spawn = () => {
      w = new Worker('js/worker.js');
      w.onmessage = (e) => { const j = pending.get(e.data.id); if (!j) return; pending.delete(e.data.id); if (e.data.error) j.reject(new Error(e.data.error)); else j.resolve(e.data.result); };
    };
    spawn();
    return {
      calls: 0,
      request(cmd, args) { this.calls++; return new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); w.postMessage({ id, cmd, args }); }); },
      cancel() { for (const j of pending.values()) j.reject(new Error('abgebrochen')); pending.clear(); w.terminate(); spawn(); },
    };
  })();
  const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
  const legalLine = (start, moves, pv) => {
    try { C.replay(start, moves.concat(pv)); return true; } catch (e) { return false; }
  };
  const isLine = (start, moves, l) => !!l && UCI.test(l.move) && Number.isInteger(l.score) && Number.isInteger(l.raw) && Number.isInteger(l.depth) &&
    Array.isArray(l.pv) && l.pv.length >= 1 && l.pv[0] === l.move && legalLine(start, moves, l.pv);
  /** Prüft die Form eines analyze-Ergebnisses; liefert eine Liste von Mängeln (leer = in Ordnung). */
  H.shapeAnalyze = (a, an) => {
    const bad = [], start = a.start, moves = a.moves;
    if (!an || !Array.isArray(an.lines)) return ['lines fehlt'];
    an.lines.forEach((l, i) => { if (!isLine(start, moves, l)) bad.push('Linie ' + i + ' fehlerhaft: ' + JSON.stringify(l).slice(0, 120)); });
    for (let i = 1; i < an.lines.length; i++) {
      if (an.lines[i].score > an.lines[i - 1].score) bad.push('Linien nicht nach Bewertung geordnet');
      if (an.lines[i].depth !== an.lines[0].depth) bad.push('Linien in unterschiedlicher Tiefe');
    }
    if (new Set(an.lines.map((l) => l.move)).size !== an.lines.length) bad.push('doppelter Zug in den Linien');
    if (!Number.isInteger(an.depth) || !Number.isInteger(an.static)) bad.push('depth/static fehlt');
    if (an.threat !== null) {
      const t = an.threat, pos = C.replay(start, moves);
      pos.makeNull();
      let ok = !!t && UCI.test(t.move) && Number.isInteger(t.score) && Number.isInteger(t.gain) && Array.isArray(t.pv) && t.pv[0] === t.move;
      if (ok) { let made = 0; for (const u of t.pv) { const m = pos.moveFromUci(u); if (!m) { ok = false; break; } pos.make(m); made++; } while (made--) pos.unmake(); }
      if (!ok) bad.push('Drohung fehlerhaft: ' + JSON.stringify(t).slice(0, 120));
    }
    return bad;
  };
  H.shapeEval = (a, r) => {
    const bad = [];
    if (!isLine(a.start, a.moves, r) || r.move !== a.move) return ['Zug fehlerhaft: ' + JSON.stringify(r).slice(0, 160)];
    if (!isLine(a.start, a.moves, r.best)) bad.push('Vergleichszug fehlerhaft');
    else if (r.best.score < r.score) bad.push('Vergleichszug schlechter als der Zug selbst');
    return bad;
  };
  const keys = (o) => Object.keys(o || {}).filter((k) => k !== 'engine').sort().join(',');
  /** Gleiche Felder wie beim eigenen Rechenkern? (Das zusätzliche Feld `engine` ist erlaubt.) */
  H.sameKeys = (x, y) => keys(x) === keys(y) && keys(x.lines && x.lines[0]) === keys(y.lines && y.lines[0]) && keys(x.best) === keys(y.best) &&
    (!x.threat || !y.threat || keys(x.threat) === keys(y.threat));
  H.A = (moves, extra) => Object.assign({ start: C.START_FEN, moves, multipv: 3, timeMs: 1100, minDepth: 8, maxMs: 6000 }, extra);
  H.E = (moves, move, extra) => Object.assign({ start: C.START_FEN, moves, move, timeMs: 450, minDepth: 8, maxMs: 4000 }, extra);
  H.settle = (p) => p.then((v) => ({ ok: true, v }), (e) => ({ ok: false, msg: e.message, sfUnavailable: !!e.sfUnavailable }));
}

async function main() {
  const neu = await serve('neu'), eng = await serve('eng'), heute = await serve('heute');
  const browser = await chromium.launch();
  const open = async (url, errors) => {
    const ctx = await browser.newContext({ locale: 'de-DE' });
    const page = await ctx.newPage();
    if (errors) {
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push('Seitenfehler: ' + e.message));
    }
    await page.goto(url);
    await page.waitForFunction(() => window.SC && SC.SfClient && SC.Coach && SC.Engine);
    await page.evaluate(installHelpers);
    return page;
  };
  try {
    // --- 1. Bereitschaft unter der strengen Richtlinie der App ---
    const errors = [];
    let p = await open(neu.url, errors);
    const ready = await p.evaluate(() => H.create({}));
    check('Stockfish meldet sich bereit (strenge CSP der Seite, Dateityp application/wasm)', ready.ok && /Stockfish/.test(ready.name), ready.ok ? `${ready.name}, nach ${ready.ms} ms` : ready.reason);
    if (!ready.ok) throw new Error('Stockfish startet nicht – die übrigen Prüfungen entfallen.');
    check('Die Anbindung nennt sich bereit und kennt ihre Grenzwerte', await p.evaluate(() => H.sf.ready && H.sf.state === 'ready' && SC.SfClient.DEFAULTS.analyze.depth >= 10 && SC.SfClient.MATE === SC.Engine.MATE));

    // --- 2. analyze: Form wie beim eigenen Rechenkern ---
    const ital = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'h7h6'];
    let r = await p.evaluate(async (moves) => {
      const a = H.A(moves), t0 = performance.now();
      const an = await H.sf.request('analyze', a);
      const ms = Math.round(performance.now() - t0);
      const own = await H.own.request('analyze', a);
      return { an, ms, bad: H.shapeAnalyze(a, an), ownBad: H.shapeAnalyze(a, own), same: H.sameKeys(an, own), min: SC.SfClient.DEFAULTS.analyze.minDepth };
    }, ital);
    check('analyze liefert drei geordnete, zulässige Linien gleicher Tiefe', r.bad.length === 0 && r.an.lines.length === 3, r.bad.join('; ') || `${r.an.lines.map((l) => l.move + ' ' + l.score).join(', ')} · Tiefe ${r.an.depth} · ${r.ms} ms`);
    check('Die Prüfung der Form trifft auch auf den eigenen Rechenkern zu (gleicher Maßstab)', r.ownBad.length === 0, r.ownBad.join('; '));
    check('analyze hat dieselben Felder wie SC.Engine.run', r.same);
    check('Stockfish findet den Gewinnzug Sxf7 und rechnet mindestens bis zur Mindesttiefe', r.an.lines[0].move === 'g5f7' && r.an.lines[0].score > 300 && r.an.depth >= r.min, `Tiefe ${r.an.depth}`);
    check('Die Drohung des Gegners (hxg5) wird gemeldet', r.an.threat && r.an.threat.move === 'h6g5' && r.an.threat.gain >= 180, r.an.threat ? `${r.an.threat.move}, Gewinn ${r.an.threat.gain}` : 'keine');
    check('Das Ergebnis nennt Stockfish als Quelle', r.an.engine === 'stockfish');

    // --- 3. evalMove ---
    r = await p.evaluate(async (moves) => {
      const a = H.E(moves, 'a2a3'), t0 = performance.now();
      const ev = await H.sf.request('evalMove', a);
      const ms = Math.round(performance.now() - t0);
      const own = await H.own.request('evalMove', a);
      const fresh = await H.sf.request('evalMove', H.E(['d2d4', 'd7d5', 'c2c4'], 'e7e6'));   // Stellung ohne vorherige Analyse
      const noRef = await H.sf.request('evalMove', H.E(moves, 'd2d3', { reference: false }));
      const illegal = await H.sf.request('evalMove', H.E(moves, 'a1a8'));
      return { ev, ms, bad: H.shapeEval(a, ev), same: H.sameKeys(ev, own), fresh, freshBad: H.shapeEval(H.E(['d2d4', 'd7d5', 'c2c4'], 'e7e6'), fresh), noRef, illegal };
    }, ital);
    check('evalMove bewertet den Zug und nennt den besten Zug als Vergleich', r.bad.length === 0 && r.ev.best.move === 'g5f7' && r.ev.score < -200, r.bad.join('; ') || `a3: ${r.ev.score}, bester ${r.ev.best.move} ${r.ev.best.score}, ${r.ms} ms`);
    check('evalMove hat dieselben Felder wie SC.Engine.run', r.same);
    check('evalMove rechnet den Vergleichszug selbst, wenn die Stellung noch nicht analysiert ist', r.freshBad.length === 0 && r.fresh.best.depth === r.fresh.depth && Math.abs(r.fresh.score) < 150, r.freshBad.join('; ') || `e6: ${r.fresh.score}, bester ${r.fresh.best.move} ${r.fresh.best.score}`);
    check('evalMove ohne Vergleich (reference: false) liefert best = null', r.noRef && r.noRef.best === null && r.noRef.move === 'd2d3');
    check('evalMove mit unzulässigem Zug liefert null (wie der eigene Rechenkern)', r.illegal === null);

    // --- 4. Matt, Mattdrohung, Stellung ohne Züge, Umwandlung ---
    r = await p.evaluate(async () => {
      const E = SC.Engine, Co = SC.Coach;
      const mate1 = await H.sf.request('analyze', H.A(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']));
      const threat = await H.sf.request('analyze', H.A(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4']));
      const lost = await H.sf.request('evalMove', H.E(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4'], 'g8f6'));
      const over = await H.sf.request('analyze', H.A(['f2f3', 'e7e5', 'g2g4', 'd8h4']));
      const promo = await H.sf.request('analyze', { start: '1n5k/P7/8/8/8/8/8/K7 w - - 0 1', moves: [], multipv: 3, timeMs: 1100, maxMs: 6000 });
      const mate2 = await H.sf.request('analyze', { start: 'k7/8/2K5/8/8/8/8/7R w - - 0 1', moves: [], multipv: 1, timeMs: 1100, maxMs: 6000 });
      return {
        mate1: mate1.lines[0], mi1: Co.mateIn(mate1.lines[0].score), bound: E.MATE_BOUND,
        threat: threat.threat, miThreat: threat.threat ? Co.mateIn(threat.threat.score) : 0,
        lost: lost.score, miLost: Co.mateIn(lost.score),
        over, promo: promo.lines[0], promoBad: H.shapeAnalyze({ start: '1n5k/P7/8/8/8/8/8/K7 w - - 0 1', moves: [] }, promo),
        mate2: mate2.lines[0], mi2: Co.mateIn(mate2.lines[0].score),
      };
    });
    check('Matt in einem Zug: Bewertung in der Mattschreibweise des Coachs (MATE − 1)', r.mate1.move === 'h5f7' && r.mate1.score === 29999 && r.mi1 === 1, `${r.mate1.move} ${r.mate1.score}`);
    check('Matt in zwei Zügen wird als solches gemeldet', r.mi2 === 2 && r.mate2.score === 29997, `${r.mate2.move} ${r.mate2.score}`);
    check('Mattdrohung des Gegners erscheint als Drohung mit Mattwert', r.threat && r.threat.move === 'h5f7' && r.miThreat === 1, JSON.stringify(r.threat));
    check('Ein Zug, der Matt zulässt, bekommt einen negativen Mattwert', r.lost < -r.bound && r.miLost === -1, String(r.lost));
    check('Stellung ohne zulässige Züge: leere Linienliste statt Fehler', r.over.lines.length === 0 && r.over.threat === null && r.over.depth === 0);
    check('Start aus einer FEN-Stellung; Umwandlungszug in UCI-Schreibweise', r.promoBad.length === 0 && /^a7[ab]8q$/.test(r.promo.move) && r.promo.score > 500, `${r.promo.move} ${r.promo.score}`);

    // --- 5. Der Coach arbeitet mit den Ergebnissen unverändert – auf Deutsch und Englisch ---
    for (const lang of ['de', 'en']) {
      r = await p.evaluate(async ({ moves, lang }) => {
        const C = SC.Chess, Co = SC.Coach;
        SC.I18n.set(lang);
        try {
          const ply = moves.length, pos = C.replay(C.START_FEN, moves), side = pos.side;
          const an = await H.sf.request('analyze', H.A(moves));
          const plan = Co.buildPlan({ pos, book: null, analysis: an, userSide: side, ply, opening: null });
          const judge = async (uci) => {
            let played = an.lines.find((l) => l.move === uci);
            if (!played) played = await H.sf.request('evalMove', H.E(moves, uci));
            const fb = Co.judgeMove({ pos, move: pos.moveFromUci(uci), entry: null, bookEntries: [], analysis: an, played, userSide: side, ply, opening: null });
            return { quality: fb.quality, title: fb.title, text: fb.text.join(' '), best: fb.best && fb.best.uci, head: Co.verdict(fb).head };
          };
          const good = await judge('g5f7'), bad = await judge('a2a3');
          // Mattdrohung und Mattchance als Text
          const m1 = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4'];
          const p1 = C.replay(C.START_FEN, m1), a1 = await H.sf.request('analyze', H.A(m1));
          const warn = Co.threatWarning(p1, a1, p1.side, []);
          const m2 = m1.concat('g8f6'), p2 = C.replay(C.START_FEN, m2), a2 = await H.sf.request('analyze', H.A(m2));
          const chance = Co.chance(p2, a2, p2.side, undefined, m2.length);
          return { source: plan.source, cands: plan.candidates.map((c) => c.uci || (c.move && c.move.uci) || ''), candText: JSON.stringify(plan.candidates).slice(0, 400), good, bad, warn, chance };
        } finally { SC.I18n.set('de'); }
      }, { moves: ital, lang });
      const L = lang === 'de' ? 'Deutsch' : 'Englisch';
      check(`${L}: buildPlan baut aus der Stockfish-Analyse Zugvorschläge`, r.source === 'engine' && r.candText.includes('g5f7'), r.source);
      check(`${L}: judgeMove nennt den besten Zug „best“ und den Einsteller einen Fehler`, r.good.quality === 'best' && ['mistake', 'blunder'].includes(r.bad.quality) && r.bad.best === 'g5f7', `${r.good.quality} / ${r.bad.quality}: ${r.bad.title}`);
      check(`${L}: Die Texte kommen in der eingestellten Sprache`, lang === 'de' ? /Sxf7/.test(r.bad.text + r.bad.head) && !/Nxf7/.test(r.bad.text) : /Nxf7/.test(r.bad.text + r.bad.head) && !/Sxf7/.test(r.bad.text), (r.bad.text || r.bad.head).slice(0, 110));
      check(`${L}: threatWarning meldet die Mattdrohung aus der Stockfish-Analyse`, r.warn && r.warn.kind === 'mate' && (lang === 'de' ? /Mattgefahr/.test(r.warn.text) && /Dxf7/.test(r.warn.text) : /mate threat/i.test(r.warn.text) && /Qxf7/.test(r.warn.text)), r.warn ? r.warn.text.slice(0, 90) : 'keine Warnung');
      check(`${L}: chance meldet das Matt in einem Zug`, r.chance && r.chance.uci === 'h5f7' && (lang === 'de' ? /setzt matt/.test(r.chance.text) : /checkmate/.test(r.chance.text)), r.chance ? r.chance.text : 'keine Chance');
    }

    // --- 5b. Gegenprobe an einer gemeldeten Stellung (Evans-Gambit nach 11…Lf5) ---
    // Von der Ausgangsstellung aus hält Stockfish 12. De1+ bis Tiefe 16 für den besten Zug – dabei schlägt der Läufer
    // von a5 aus einfach die Dame. Die Gegenprobe (Suche von der Stellung nach dem Zug aus) muss das auffangen.
    {
      const QE1 = 'r2qk2r/ppp2ppp/2n5/bB1n1b2/3P4/B4N2/P4PPP/RN1Q1RK1 w kq - 1 12';
      const q = await p.evaluate(async (fen) => {
        const C = SC.Chess, Co = SC.Coach, pos = new C.Position(fen);
        const base = { start: fen, moves: [], multipv: 3, timeMs: 1100, minDepth: 8, maxMs: 6000 };
        await H.sf.request('reset');       // leerer Speicher wie beim ersten Blick auf die Stellung – dann tritt der Fehlgriff auf
        const raw = await H.sf.request('analyze', Object.assign({ verify: false, threat: false }, base));
        await H.sf.request('reset');
        const an = await H.sf.request('analyze', base);
        const plan = Co.buildPlan({ pos, book: null, analysis: an, userSide: pos.side, ply: 22, opening: null });
        const played = await H.sf.request('evalMove', { start: fen, moves: [], move: 'd1e1', timeMs: 450, minDepth: 8, maxMs: 4000 });
        const fb = Co.judgeMove({ pos, move: pos.moveFromUci('d1e1'), entry: null, bookEntries: [], analysis: an, played, userSide: pos.side, ply: 22, opening: null });
        const line = an.lines.find((l) => l.move === 'd1e1') || null;
        return { rawTop: raw.lines[0].move, rawScore: raw.lines[0].score, top: an.lines[0].move, topScore: an.lines[0].score, line: line && { score: line.score, checked: !!line.checked, pv: line.pv.slice(0, 2).join(' ') },
          cands: plan.candidates.map((c) => c.uci), played: played.score, playedChecked: !!played.checked, best: played.best && played.best.move, quality: fb.quality };
      }, QE1);
      if (q.rawTop !== 'd1e1') console.log('     Hinweis: Ohne Gegenprobe wählt dieses Stockfish hier nicht mehr De1+ – die Stellung prüft die Gegenprobe dann nicht mehr scharf.');
      console.log(`     ohne Gegenprobe: ${q.rawTop} ${q.rawScore}; mit Gegenprobe: ${q.top} ${q.topScore}; De1+ ${q.line ? q.line.score : '(nicht mehr unter den Linien)'}; gespielt: ${q.played} → ${q.quality}`);
      check('Gegenprobe: 12. De1+?? ist nicht mehr der beste Zug und kein Vorschlag des Coachs', q.top !== 'd1e1' && ['b5c6', 'd1a4'].includes(q.top) && q.topScore > 300 && !q.cands.includes('d1e1'), `${q.top} ${q.topScore}; ${q.cands.join(' ')}`);
      check('… wo der Zug noch unter den Linien steht, mit der Widerlegung Lxe1 und klar im Minus', !q.line || (q.line.checked && q.line.score < -200 && q.line.pv === 'd1e1 a5e1'), JSON.stringify(q.line));
      check('… und wer ihn spielt, bekommt ihn als groben Fehler erklärt (Vergleich mit dem geprüften besten Zug)', q.played < -200 && q.best !== 'd1e1' && q.quality === 'blunder', `${q.played} ${q.best} ${q.quality}`);
    }

    // --- 5c. Gegenprobe an den Fallen: In keiner „Nicht hereinfallen“-Stellung darf der Verlustzug der beste sein ---
    // (Ohne Gegenprobe empfiehlt dieses Stockfish in der Réti-Tartakower-Falle des Caro-Kann den Zug, der ins Matt läuft.)
    {
      require(path.join(__dirname, '..', 'web', 'js', 'traps.js'));
      const avoid = globalThis.SC_TRAPS.filter((x) => x.type === 'avoid').map((x) => ({ id: x.id, line: x.line, tempting: x.tempting }));
      const res = await p.evaluate(async (list) => {
        const out = [];
        for (const x of list) {
          await H.sf.request('reset');
          const a = await H.sf.request('analyze', { start: SC.Chess.START_FEN, moves: x.line, multipv: 3, timeMs: 1100, minDepth: 8, maxMs: 6000, threat: false });
          const bad = a.lines.find((l) => l.move === x.tempting);
          out.push({ id: x.id, top: a.lines[0].move, best: a.lines[0].score, bad: bad ? bad.score : null, checked: !!(bad && bad.checked) });
        }
        return out;
      }, avoid);
      const asBest = res.filter((r, i) => r.top === avoid[i].tempting), asGood = res.filter((r) => r.bad !== null && r.best - r.bad < 90);
      console.log(`     ${res.length} Fallen; Verlustzug durch die Gegenprobe abgewertet: ${res.filter((r) => r.checked).map((r) => r.id).join(', ') || 'keiner'}`);
      check('Fallen: In keiner Stellung ist der verlockende Verlustzug der beste Zug', res.length >= 30 && asBest.length === 0, asBest.map((r) => r.id).join(', '));
      check('… und in keiner steht er als fast gleichwertig daneben (weniger als 0,9 Rückstand)', asGood.length === 0, asGood.map((r) => `${r.id} ${r.best}/${r.bad}`).join(', '));
    }

    // --- 6. Vergleich mit dem eigenen Rechenkern auf Stellungen aus dem Messsatz ---
    const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'bench-positions.json'), 'utf8')).positions;
    const step = Math.max(1, Math.floor(all.length / N_POS));
    const sample = Array.from({ length: Math.min(N_POS, all.length) }, (_, i) => all[i * step]).map((P) => ({ moves: P.moves, sf: P.sf, best: P.best, probes: P.probes.map((q) => q.move) }));
    r = await p.evaluate(async (sample) => {
      const Co = SC.Coach, out = [];
      for (const P of sample) {
        const a = H.A(P.moves), row = { bad: [] };
        let t = performance.now();
        const an = await H.sf.request('analyze', a);
        row.sfMs = performance.now() - t;
        row.bad = H.shapeAnalyze(a, an);
        t = performance.now();
        const own = await H.own.request('analyze', a);
        row.ownMs = performance.now() - t;
        if (!H.sameKeys(an, own)) row.bad.push('Felder weichen ab');
        const truthBest = P.sf[P.best];
        row.top = an.lines[0].move; row.score = an.lines[0].score; row.ownScore = own.lines[0].score; row.truth = truthBest; row.depth = an.depth; row.ownDepth = own.depth;
        row.loss = Co.winPct(truthBest) - Co.winPct(P.sf[an.lines[0].move]);
        row.ownLoss = Co.winPct(truthBest) - Co.winPct(P.sf[own.lines[0].move]);
        row.evalMs = []; row.ownEvalMs = [];
        for (const mv of P.probes) {
          if (an.lines.some((l) => l.move === mv)) continue;
          t = performance.now();
          const ev = await H.sf.request('evalMove', H.E(P.moves, mv));
          row.evalMs.push(performance.now() - t);
          row.bad = row.bad.concat(H.shapeEval(H.E(P.moves, mv), ev));
          if (Math.abs(Co.winPct(ev.score) - Co.winPct(P.sf[mv])) > 35) row.bad.push(`Bewertung von ${mv} weit daneben: ${ev.score} statt ${P.sf[mv]}`);
          t = performance.now();
          await H.own.request('evalMove', H.E(P.moves, mv));
          row.ownEvalMs.push(performance.now() - t);
        }
        out.push(row);
      }
      return out;
    }, sample);
    const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
    const flat = (k) => [].concat(...r.map((x) => x[k]));
    const badRows = r.filter((x) => x.bad.length);
    check(`Vergleich auf ${r.length} Stellungen: gleiche Form, zulässige Züge, stimmige Bewertungen`, badRows.length === 0, badRows.slice(0, 3).map((x) => x.bad[0]).join(' | '));
    check('Der beste Zug von Stockfish ist laut Messlatte gut (mittlerer Verlust unter 2 Gewinn-%, nie ein grober Fehler)', mean(r.map((x) => x.loss)) < 2 && r.every((x) => x.loss < 15),
      `Stockfish ${mean(r.map((x) => x.loss)).toFixed(2)}, eigener Rechenkern ${mean(r.map((x) => x.ownLoss)).toFixed(2)} Gewinn-%`);
    check('Klare Stellungen bewerten beide Rechenkerne mit demselben Vorzeichen wie die Messlatte', r.every((x) => Math.abs(x.truth) < 250 || Math.sign(x.score) === Math.sign(x.truth)));
    check('Jede Analyse erreicht die Mindesttiefe und bleibt unter der Zeitgrenze des Auftrags', r.every((x) => x.depth >= 10 && x.sfMs < 6000 * 1.2 + 500), `Tiefe ${Math.min(...r.map((x) => x.depth))}–${Math.max(...r.map((x) => x.depth))}`);
    console.log(`     Zeiten (Mittel/Höchstwert in ms): analyze Stockfish ${mean(r.map((x) => x.sfMs)).toFixed(0)}/${Math.max(...r.map((x) => x.sfMs)).toFixed(0)}, eigener Rechenkern ${mean(r.map((x) => x.ownMs)).toFixed(0)}/${Math.max(...r.map((x) => x.ownMs)).toFixed(0)}` +
      ` · evalMove Stockfish ${mean(flat('evalMs')).toFixed(0)}/${Math.max(0, ...flat('evalMs')).toFixed(0)}, eigener Rechenkern ${mean(flat('ownEvalMs')).toFixed(0)}/${Math.max(0, ...flat('ownEvalMs')).toFixed(0)} (${flat('evalMs').length} Züge)`);

    // --- 7. Warteschlange und Abbrechen ---
    r = await p.evaluate(async () => {
      const three = await Promise.all([['e2e4'], ['d2d4'], ['c2c4']].map((m) => H.sf.request('analyze', H.A(m))));
      const t0 = performance.now();
      const a = H.settle(H.sf.request('analyze', H.A(['g1f3'], { timeMs: 5000, maxMs: 6000 })));
      const b = H.settle(H.sf.request('evalMove', H.E(['g1f3'], 'd7d5')));
      await new Promise((res) => setTimeout(res, 40));
      H.sf.cancel();
      const ra = await a, rb = await b, msCancel = performance.now() - t0;
      const t1 = performance.now();
      const after = await H.sf.request('analyze', H.A(['b1c3']));
      const idle = H.sf.cancel();   // Abbrechen ohne laufenden Auftrag darf nichts kaputt machen
      const again = await H.sf.request('evalMove', H.E(['b1c3'], 'd7d5'));
      return { three: three.map((x) => x.lines.length + ':' + x.lines[0].pv.length), ra, rb, msCancel, afterMs: performance.now() - t1, after: H.shapeAnalyze(H.A(['b1c3']), after), again: again && again.move, ready: H.sf.ready, idle };
    });
    check('Drei gleichzeitig gestellte Aufträge werden nacheinander alle beantwortet', r.three.length === 3 && r.three.every((x) => /^3:\d+$/.test(x)));
    check('cancel lehnt laufende und wartende Aufträge sofort mit „abgebrochen“ ab', !r.ra.ok && !r.rb.ok && r.ra.msg === 'abgebrochen' && r.rb.msg === 'abgebrochen' && !r.ra.sfUnavailable && r.msCancel < 1000, `${Math.round(r.msCancel)} ms`);
    check('Nach dem Abbrechen rechnet Stockfish den nächsten Auftrag normal', r.after.length === 0 && r.again === 'd7d5' && r.ready, `${Math.round(r.afterMs)} ms`);
    check('Bis hierher keine Fehler in der Konsole und kein Ausfall', errors.length === 0 && (await p.evaluate(() => H.unavailable.length === 0)), errors.slice(0, 3).join(' | '));

    // --- 8. Weiche mit Rückfall: SC.SfClient.route ---
    r = await p.evaluate(async () => {
      const moves = ['e2e4', 'c7c5'];
      H.own.calls = 0;
      const events = [];
      const router = SC.SfClient.route(H.own, { onReady: () => events.push('ready'), onUnavailable: (why) => events.push('unavailable:' + why), limits: { graceMs: 200, stopGraceMs: 300 } });
      const pendingFirst = router.request('analyze', H.A(moves));          // Stockfish startet noch: eigener Rechenkern
      const firstEngine = router.engine, ownCalls1 = H.own.calls;
      const first = await pendingFirst;
      for (let i = 0; i < 100 && router.engine !== 'stockfish'; i++) await new Promise((res) => setTimeout(res, 50));
      const second = await router.request('analyze', H.A(['d2d4']));        // jetzt Stockfish
      const evOwn = await router.request('evalMove', H.E(moves, 'a2a3'));   // Stellung wurde vom eigenen Kern analysiert → bleibt dort
      const evSf = await router.request('evalMove', H.E(['d2d4'], 'a7a6')); // Stellung von Stockfish analysiert → Stockfish
      const ownCalls2 = H.own.calls;
      // Ausfall mitten im Betrieb: der Worker verschwindet, der laufende Auftrag darf nicht hängen bleiben
      router.sf.link.close();
      const t0 = performance.now();
      const third = await H.settle(router.request('analyze', H.A(['g1f3'], { timeMs: 200, maxMs: 300 })));
      const ms = performance.now() - t0;
      const fourth = await router.request('evalMove', H.E(['g1f3'], 'd7d5'));
      const direct = await H.settle(router.sf.request('analyze', H.A(['g1f3'])));
      return { first: !!first.lines && !first.engine, firstEngine, ownCalls1, second: second.engine, evOwn: !!evOwn && !evOwn.engine, evSf: evSf.engine, ownCalls2,
        third: third.ok && !third.v.engine && third.v.lines.length === 3, ms, fourth: !!fourth && !fourth.engine, engineAfter: router.engine, events, direct, bad: H.shapeAnalyze(H.A(['g1f3']), third.ok ? third.v : null) };
    });
    check('Weiche: Solange Stockfish startet, antwortet der eigene Rechenkern', r.first && r.firstEngine === 'own' && r.ownCalls1 === 1);
    check('Weiche: Danach kommen Analysen von Stockfish', r.second === 'stockfish' && r.events[0] === 'ready');
    check('Weiche: Ein Zug wird vom selben Programm bewertet, das die Stellung analysiert hat', r.evOwn && r.evSf === 'stockfish' && r.ownCalls2 === 2);
    check('Weiche: Fällt Stockfish im Betrieb aus, beantwortet der eigene Rechenkern den laufenden Auftrag', r.third && r.bad.length === 0 && r.ms < 6000, `${Math.round(r.ms)} ms`);
    check('Weiche: Der Ausfall wird gemeldet, danach rechnet nur noch der eigene Rechenkern', r.events.length === 2 && r.events[1] === 'unavailable:hang' && r.engineAfter === 'own' && r.fourth, r.events.join(', '));
    check('Nach dem Ausfall lehnt die Anbindung Aufträge sofort mit erkennbarem Fehler ab', !r.direct.ok && r.direct.sfUnavailable);
    await p.close();

    // --- 9. Rückfall, wenn Stockfish nicht starten kann ---
    p = await open(neu.url);
    r = await p.evaluate(async () => {
      const t0 = performance.now();
      const made = H.create({ path: 'stockfish/gibt-es-nicht.js', readyTimeoutMs: 3000 });
      const pending = H.settle(H.sf.request('analyze', H.A(['e2e4'])));   // vor dem Scheitern gestellt
      const res = await made, job = await pending;
      const later = await H.settle(H.sf.request('analyze', H.A(['e2e4'])));
      return { res, job, later, ms: performance.now() - t0, calls: H.unavailable.length, state: H.sf.state };
    });
    check('Fehlt die Worker-Datei, meldet die Anbindung „nicht verfügbar“', !r.res.ok && r.calls === 1 && r.state === 'dead' && r.ms < 3500, `${r.res.reason} nach ${Math.round(r.ms)} ms`);
    check('Ein schon gestellter Auftrag wird dabei abgelehnt statt hängen zu bleiben', !r.job.ok && r.job.sfUnavailable && !r.later.ok && r.later.sfUnavailable);
    r = await p.evaluate(async () => {
      const res = await H.create({ path: 'stockfish-ohne-wasm/stockfish-19-lite-single.js', readyTimeoutMs: 2500 });
      const gone = SC.SfClient.create({});   // gleich wieder beendet, noch bevor das Programm gestartet ist
      gone.dispose();
      return { res, after: await H.settle(gone.request('analyze', H.A([]))) };
    });
    check('Fehlt die .wasm-Datei, greift die Startfrist: „nicht verfügbar“ (timeout)', !r.res.ok && r.res.reason === 'timeout' && r.res.ms >= 2400 && r.res.ms < 4000, `${r.res.reason} nach ${r.res.ms} ms`);
    check('dispose beendet still; spätere Aufträge werden abgelehnt', !r.after.ok && r.after.sfUnavailable);
    r = await p.evaluate(async () => {
      // Browser ohne WebAssembly bzw. ohne Worker (hier nachgestellt)
      const W = window.WebAssembly, K = window.Worker;
      let a, b;
      try { window.WebAssembly = undefined; a = await H.create({}); } finally { window.WebAssembly = W; }
      try { window.Worker = undefined; b = await H.create({}); } finally { window.Worker = K; }
      // ein Programm, das sich nie meldet bzw. nach dem Start verstummt (nachgestellte Verbindung)
      const mute = await H.create({ readyTimeoutMs: 400, transport: () => ({ post() {}, close() {} }) });
      let handlers = null;
      const hang = H.create({ limits: { graceMs: 150, stopGraceMs: 200 }, transport: (h) => { handlers = h; return { post(l) { if (l === 'uci') setTimeout(() => h.line('uciok'), 0); if (l === 'isready') setTimeout(() => h.line('readyok'), 0); }, close() {} }; } });
      const up = await hang, t0 = performance.now();
      const job = await H.settle(H.sf.request('analyze', H.A(['e2e4'], { timeMs: 100, maxMs: 200 })));
      return { a, b, mute, up, job, ms: performance.now() - t0, calls: H.unavailable.slice() };
    });
    check('Ohne WebAssembly oder ohne Worker: sofort „nicht verfügbar“', !r.a.ok && r.a.reason === 'no-webassembly' && !r.b.ok && r.b.reason === 'no-worker' && r.a.ms < 200 && r.b.ms < 200, `${r.a.reason}, ${r.b.reason}`);
    check('Meldet sich das Programm nicht, entscheidet die Startfrist', !r.mute.ok && r.mute.reason === 'timeout' && r.mute.ms < 900);
    check('Verstummt das Programm mitten in einer Suche, wird der Auftrag nach der Frist abgelehnt', r.up.ok && !r.job.ok && r.job.sfUnavailable && r.ms < 1500 && r.calls.join() === 'hang', `${Math.round(r.ms)} ms, ${r.job.msg}`);
    await p.close();

    // --- 10. Eigene, enge Richtlinie für den Stockfish-Worker ---
    p = await open(eng.url);
    r = await p.evaluate(async () => {
      const res = await H.create({});
      const an = res.ok ? await H.sf.request('analyze', H.A(['e2e4', 'e7e5'])) : null;
      return { res, bad: an ? H.shapeAnalyze(H.A(['e2e4', 'e7e5']), an) : ['nicht bereit'] };
    });
    check("Stockfish läuft auch, wenn sein Worker nur 'wasm-unsafe-eval' und connect-src 'self' darf", r.res.ok && r.bad.length === 0, r.res.ok ? `bereit nach ${r.res.ms} ms` : r.res.reason);
    await p.close();

    // --- 11. Auslieferung wie heute (ohne Dateityp für .wasm): sauberer Rückfall ---
    p = await open(heute.url);
    r = await p.evaluate(async () => {
      const events = [];
      const router = SC.SfClient.route(H.own, { readyTimeoutMs: 2500, onReady: () => events.push('ready'), onUnavailable: (why) => events.push('unavailable:' + why) });
      const early = await router.request('analyze', H.A(['e2e4']));
      for (let i = 0; i < 80 && !events.length; i++) await new Promise((res) => setTimeout(res, 50));
      const late = await router.request('analyze', H.A(['d2d4']));
      const ev = await router.request('evalMove', H.E(['d2d4'], 'a7a6'));
      return { events, engine: router.engine, early: H.shapeAnalyze(H.A(['e2e4']), early), late: H.shapeAnalyze(H.A(['d2d4']), late), tagged: !!(early.engine || late.engine || (ev && ev.engine)), ev: !!ev };
    });
    check('Ohne den Dateityp application/wasm meldet die Anbindung „nicht verfügbar“', r.events.join() === 'unavailable:timeout' && r.engine === 'own', r.events.join());
    check('Der Coach bekommt seine Analysen dann weiter vom eigenen Rechenkern', r.early.length === 0 && r.late.length === 0 && r.ev && !r.tagged);
    await p.close();

    // --- 12. In der App: Stockfish rechnet für den Coach, lässt sich abschalten, und ohne es läuft alles weiter ---
    const app = async (base, errs) => {
      const ctx = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 820 } });
      const page = await ctx.newPage();
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      page.on('pageerror', (e) => errs.push('Seitenfehler: ' + e.message));
      await page.goto(base.replace('sf-harness.html', 'index.html'));
      await page.evaluate(() => { localStorage.setItem('schachcoach.v1', JSON.stringify({ v: 1, settings: { lang: 'de', openingId: 'frei', intro: 1 } })); });
      await page.reload();
      await page.waitForFunction(() => window.SchachCoach && window.SchachCoach.state().game);
      return page;
    };
    const st = (page) => page.evaluate(() => window.SchachCoach.state());
    const move = async (page, from, to) => { await page.click(`[data-sq="${from}"]`); await page.click(`[data-sq="${to}"]`); };
    const appErrors = [];
    p = await app(eng.url, appErrors);
    await p.waitForFunction(() => window.SchachCoach.state().analysis.status === 'stockfish', null, { timeout: 15000 });
    let s0 = await st(p);
    check('App: Stockfish ist bereit und als Rechenkern des Coachs gemeldet', s0.analysis.setting === 'auto' && s0.analysis.engine === 'stockfish');
    await move(p, 'a2', 'a3');
    await p.waitForFunction(() => { const s = window.SchachCoach.state(); return s.game.moves.length >= 2 && s.game.fb[0] && s.game.fb[0].lang && s.analysis.by[2]; }, null, { timeout: 30000 });
    s0 = await st(p);
    check('App: Das Urteil über den Zug liegt vor; die neue Stellung analysiert Stockfish', s0.analysis.by[2] === 'stockfish' && !!s0.game.fb[0].quality, JSON.stringify(s0.analysis.by) + ' ' + s0.game.fb[0].quality);
    await p.click('#btnSettings');
    await p.waitForSelector('#setAnalysis');
    check('App: Einstellungen zeigen „Stockfish läuft“ und den Lizenzhinweis', (await p.getAttribute('#analysisStatus', 'data-status')) === 'stockfish' && /Stockfish läuft/.test(await p.textContent('#analysisStatus')) && /General Public License/.test(await p.textContent('#aboutStockfish')));
    await p.selectOption('#setAnalysis', 'own');
    s0 = await st(p);
    check('App: Abschalten wirkt sofort', s0.analysis.setting === 'own' && s0.analysis.status === 'off' && s0.analysis.engine === 'own' && (await p.getAttribute('#analysisStatus', 'data-status')) === 'off' && /eigene Rechenkern/.test(await p.textContent('#analysisStatus')));
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('#dlgSettings[open]'));
    await move(p, 'h2', 'h3');
    await p.waitForFunction(() => { const s = window.SchachCoach.state(); return s.game.moves.length >= 4 && s.game.fb[2] && s.game.fb[2].lang && s.analysis.by[4]; }, null, { timeout: 30000 });
    s0 = await st(p);
    check('App: danach rechnet der eigene Rechenkern', s0.analysis.by[4] === 'own' && !!s0.game.fb[2].quality, JSON.stringify(s0.analysis.by));
    await p.reload();
    await p.waitForFunction(() => window.SchachCoach && window.SchachCoach.state().game);
    await p.waitForTimeout(1500);
    s0 = await st(p);
    check('App: die Wahl bleibt nach dem Neuladen erhalten, Stockfish wird nicht gestartet', s0.analysis.setting === 'own' && s0.analysis.status === 'off' && s0.game.moves.length >= 4);
    await p.click('#btnSettings');
    await p.waitForSelector('#setAnalysis');
    await p.selectOption('#setAnalysis', 'auto');
    await p.waitForFunction(() => document.querySelector('#analysisStatus').dataset.status === 'stockfish', null, { timeout: 15000 });
    check('App: Wieder einschalten startet Stockfish, die Anzeige folgt von selbst', (await st(p)).analysis.engine === 'stockfish' && /Stockfish läuft/.test(await p.textContent('#analysisStatus')));
    check('App: keine Fehler in der Konsole', appErrors.length === 0, appErrors.join(' | ').slice(0, 300));
    await p.context().close();

    const lateErrors = [];
    p = await app(heute.url, lateErrors);
    check('App ohne lauffähiges Stockfish: zunächst „wird gestartet“', (await st(p)).analysis.status === 'starting');
    await move(p, 'a2', 'a3');
    await p.waitForFunction(() => { const s = window.SchachCoach.state(); return s.game.moves.length >= 2 && s.game.fb[0] && s.game.fb[0].lang && s.analysis.by[2]; }, null, { timeout: 30000 });
    await p.waitForFunction(() => window.SchachCoach.state().analysis.status === 'unavailable', null, { timeout: 15000 });
    s0 = await st(p);
    check('App ohne lauffähiges Stockfish: der Coach urteilt mit dem eigenen Rechenkern, die Partie läuft', s0.analysis.by[2] === 'own' && s0.analysis.engine === 'own' && !!s0.game.fb[0].quality);
    await p.click('#btnSettings');
    await p.waitForSelector('#analysisStatus');
    check('App ohne lauffähiges Stockfish: die Einstellungen sagen es', (await p.getAttribute('#analysisStatus', 'data-status')) === 'unavailable' && /läuft auf diesem Gerät nicht/.test(await p.textContent('#analysisStatus')));
    await p.context().close();
  } catch (err) {
    failed++;
    console.log('FAIL Abbruch: ' + (err && err.message ? err.message : err));
  }
  await browser.close();
  for (const s of [neu, eng, heute]) s.server.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
}

// tests/webkit-stockfish.js benutzt dieselben Server und Seitenhilfen
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
else module.exports = { serve, installHelpers };
