// Prüft die Stockfish-Anbindung in WebKitGTK – derselben Browser-Technik wie Safari und die Web-Ansicht der App
// (WKWebView). Ergänzt tests/e2e-stockfish.js (Chromium); benutzt dessen Server und Seitenhilfen.
// Nicht geprüft werden kann hier das eigene Adressschema der App (schachcoach://) – das geht nur auf einem Mac/iPhone.
// Voraussetzungen (Linux): apt-get install webkit2gtk-driver xvfb.
// Aufruf: node tests/webkit-stockfish.js        (SF_POSITIONS=30 vergleicht mehr Stellungen und misst die Zeiten)
'use strict';
const fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { serve, installHelpers } = require('./e2e-stockfish.js');
const PORT = +(process.env.WEBDRIVER_PORT || 4455), BASE = 'http://127.0.0.1:' + PORT;
const N_POS = Math.max(1, +(process.env.SF_POSITIONS || 6));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wd(method, p, body) {
  const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (j.value && j.value.error) throw new Error(p + ': ' + j.value.error + ' ' + j.value.message);
  return j.value;
}

(async () => {
  const neu = await serve('neu'), eng = await serve('eng'), heute = await serve('heute');
  const env = Object.assign({}, process.env, { WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1' });
  const drv = spawn('xvfb-run', ['-a', '-s', '-screen 0 1400x1000x24', 'WebKitWebDriver', '--port=' + PORT, '--host=127.0.0.1'], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = ''; drv.stdout.on('data', (d) => log += d); drv.stderr.on('data', (d) => log += d);
  let failed = 0;
  const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
  let S = null;
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/status'); break; } catch (e) { await sleep(250); } }
    const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
    S = '/session/' + s.sessionId;
    console.log('     Browser:', s.capabilities.browserName, s.capabilities.browserVersion);
    await wd('POST', S + '/timeouts', { script: 240000 });
    /** Führt eine Funktion in der Seite aus und wartet auf ihr (Promise-)Ergebnis. */
    const run = async (fn, ...args) => {
      const r = await wd('POST', S + '/execute/async', { args, script:
        `var done = arguments[arguments.length - 1], a = Array.prototype.slice.call(arguments, 0, -1);
         try { Promise.resolve((${fn.toString()}).apply(null, a)).then(function (v) { done({ v: v === undefined ? null : v }); }, function (e) { done({ error: String((e && e.message) || e) }); }); }
         catch (e) { done({ error: String((e && e.message) || e) }); }` });
      if (r.error) throw new Error('Seite: ' + r.error);
      return r.v;
    };
    const open = async (url) => {
      await wd('POST', S + '/url', { url });
      for (let i = 0; i < 40; i++) { if (await wd('POST', S + '/execute/sync', { script: 'return !!(window.SC && SC.SfClient && SC.Coach && SC.Engine)', args: [] })) break; await sleep(100); }
      await run(installHelpers);
    };

    // --- Bereitschaft, Form, Matt ---
    await open(neu.url);
    const ready = await run(() => H.create({}));
    check('Stockfish meldet sich in WebKit bereit (strenge CSP der Seite, Dateityp application/wasm)', ready.ok && /Stockfish/.test(ready.name), ready.ok ? `${ready.name}, nach ${ready.ms} ms` : ready.reason);
    if (!ready.ok) throw new Error('Stockfish startet nicht – die übrigen Prüfungen entfallen.');
    const ital = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'h7h6'];
    let r = await run(async (moves) => {
      const a = H.A(moves), an = await H.sf.request('analyze', a), own = await H.own.request('analyze', a);
      const e = H.E(moves, 'a2a3'), ev = await H.sf.request('evalMove', e), ownEv = await H.own.request('evalMove', e);
      const mate = await H.sf.request('analyze', H.A(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']));
      const threat = await H.sf.request('analyze', H.A(['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4']));
      const over = await H.sf.request('analyze', H.A(['f2f3', 'e7e5', 'g2g4', 'd8h4']));
      return { top: an.lines[0], depth: an.depth, n: an.lines.length, bad: H.shapeAnalyze(a, an).concat(H.shapeEval(e, ev)), same: H.sameKeys(an, own) && H.sameKeys(ev, ownEv),
        ev: ev.score, best: ev.best.move, mate: mate.lines[0], threat: threat.threat, over: over.lines.length };
    }, ital);
    check('analyze und evalMove: Form wie beim eigenen Rechenkern, zulässige Züge', r.bad.length === 0 && r.same && r.n === 3, r.bad.join('; ') || `${r.top.move} ${r.top.score}, Tiefe ${r.depth}`);
    check('Stockfish findet Sxf7 und bewertet den Einsteller a3 als klar schlechter', r.top.move === 'g5f7' && r.best === 'g5f7' && r.ev < -200, `a3: ${r.ev}`);
    check('Matt in einem Zug und Mattdrohung in der Schreibweise des Coachs', r.mate.move === 'h5f7' && r.mate.score === 29999 && r.threat && r.threat.move === 'h5f7' && r.threat.score === 29999);
    check('Stellung ohne zulässige Züge: leere Linienliste', r.over === 0);

    // --- Der Coach auf Deutsch und Englisch ---
    for (const lang of ['de', 'en']) {
      r = await run(async (moves, lang) => {
        const C = SC.Chess, Co = SC.Coach;
        SC.I18n.set(lang);
        try {
          const pos = C.replay(C.START_FEN, moves), an = await H.sf.request('analyze', H.A(moves));
          const played = await H.sf.request('evalMove', H.E(moves, 'a2a3'));
          const fb = Co.judgeMove({ pos, move: pos.moveFromUci('a2a3'), entry: null, bookEntries: [], analysis: an, played, userSide: pos.side, ply: moves.length, opening: null });
          return { quality: fb.quality, text: fb.text.join(' '), best: fb.best && fb.best.uci };
        } finally { SC.I18n.set('de'); }
      }, ital, lang);
      check(`${lang === 'de' ? 'Deutsch' : 'Englisch'}: judgeMove urteilt mit der Stockfish-Analyse (Fehler, besser ${lang === 'de' ? 'Sxf7' : 'Nxf7'})`,
        ['mistake', 'blunder'].includes(r.quality) && r.best === 'g5f7' && r.text.includes(lang === 'de' ? 'Sxf7' : 'Nxf7'), r.text.slice(0, 100));
    }

    // --- Vergleich mit dem eigenen Rechenkern ---
    const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'bench-positions.json'), 'utf8')).positions;
    const step = Math.max(1, Math.floor(all.length / N_POS));
    const sample = Array.from({ length: Math.min(N_POS, all.length) }, (_, i) => all[i * step]).map((P) => ({ moves: P.moves, sf: P.sf, best: P.best, probes: P.probes.map((q) => q.move) }));
    r = await run(async (sample) => {
      const Co = SC.Coach, out = [];
      for (const P of sample) {
        const a = H.A(P.moves), row = {};
        let t = performance.now();
        const an = await H.sf.request('analyze', a);
        row.sfMs = performance.now() - t;
        row.bad = H.shapeAnalyze(a, an);
        t = performance.now();
        const own = await H.own.request('analyze', a);
        row.ownMs = performance.now() - t;
        row.depth = an.depth;
        row.loss = Co.winPct(P.sf[P.best]) - Co.winPct(P.sf[an.lines[0].move]);
        row.ownLoss = Co.winPct(P.sf[P.best]) - Co.winPct(P.sf[own.lines[0].move]);
        row.evalMs = []; row.ownEvalMs = [];
        for (const mv of P.probes) {
          if (an.lines.some((l) => l.move === mv)) continue;
          t = performance.now();
          const ev = await H.sf.request('evalMove', H.E(P.moves, mv));
          row.evalMs.push(performance.now() - t);
          row.bad = row.bad.concat(H.shapeEval(H.E(P.moves, mv), ev));
          if (Math.abs(Co.winPct(ev.score) - Co.winPct(P.sf[mv])) > 35) row.bad.push('Bewertung von ' + mv + ' weit daneben: ' + ev.score + ' statt ' + P.sf[mv]);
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
    check('Jede Analyse erreicht die Mindesttiefe', r.every((x) => x.depth >= 10), `Tiefe ${Math.min(...r.map((x) => x.depth))}–${Math.max(...r.map((x) => x.depth))}`);
    console.log(`     Zeiten (Mittel/Höchstwert in ms): analyze Stockfish ${mean(r.map((x) => x.sfMs)).toFixed(0)}/${Math.max(...r.map((x) => x.sfMs)).toFixed(0)}, eigener Rechenkern ${mean(r.map((x) => x.ownMs)).toFixed(0)}/${Math.max(...r.map((x) => x.ownMs)).toFixed(0)}` +
      ` · evalMove Stockfish ${mean(flat('evalMs')).toFixed(0)}/${Math.max(0, ...flat('evalMs')).toFixed(0)}, eigener Rechenkern ${mean(flat('ownEvalMs')).toFixed(0)}/${Math.max(0, ...flat('ownEvalMs')).toFixed(0)} (${flat('evalMs').length} Züge)`);

    // --- Abbrechen und Ausfall im Betrieb ---
    r = await run(async () => {
      const t0 = performance.now();
      const a = H.settle(H.sf.request('analyze', H.A(['g1f3'], { timeMs: 5000, maxMs: 6000 })));
      const b = H.settle(H.sf.request('evalMove', H.E(['g1f3'], 'd7d5')));
      await new Promise((res) => setTimeout(res, 40));
      H.sf.cancel();
      const ra = await a, rb = await b, ms = performance.now() - t0;
      const after = await H.sf.request('analyze', H.A(['b1c3']));
      const events = [];
      const router = SC.SfClient.route(H.own, { onReady: () => events.push('ready'), onUnavailable: (why) => events.push('unavailable:' + why), limits: { graceMs: 200, stopGraceMs: 300 } });
      for (let i = 0; i < 200 && router.engine !== 'stockfish'; i++) await new Promise((res) => setTimeout(res, 50));
      const viaSf = await router.request('analyze', H.A(['d2d4']));
      router.sf.link.close();   // der Worker verschwindet
      const t1 = performance.now();
      const viaOwn = await H.settle(router.request('analyze', H.A(['c2c4'], { timeMs: 200, maxMs: 300 })));
      return { ra, rb, ms, after: H.shapeAnalyze(H.A(['b1c3']), after), viaSf: viaSf.engine, viaOwn: viaOwn.ok && !viaOwn.v.engine && viaOwn.v.lines.length > 0, fallMs: performance.now() - t1, events, engine: router.engine };
    });
    check('cancel lehnt die Aufträge sofort ab; danach rechnet Stockfish normal weiter', !r.ra.ok && !r.rb.ok && r.ra.msg === 'abgebrochen' && r.ms < 1500 && r.after.length === 0, `${Math.round(r.ms)} ms`);
    check('Weiche: erst Stockfish, nach dem Ausfall beantwortet der eigene Rechenkern den laufenden Auftrag', r.viaSf === 'stockfish' && r.viaOwn && r.engine === 'own' && r.events.join() === 'ready,unavailable:hang', `${r.events.join(', ')} · ${Math.round(r.fallMs)} ms`);

    // --- Rückfall, wenn Stockfish nicht starten kann ---
    r = await run(async () => {
      const made = H.create({ path: 'stockfish/gibt-es-nicht.js', readyTimeoutMs: 3000 });
      const pending = H.settle(H.sf.request('analyze', H.A(['e2e4'])));
      const res = await made, job = await pending;
      const noWasm = await H.create({ path: 'stockfish-ohne-wasm/stockfish-19-lite-single.js', readyTimeoutMs: 2500 });
      return { res, job, noWasm };
    });
    check('Fehlt die Worker-Datei: „nicht verfügbar“, der wartende Auftrag wird abgelehnt', !r.res.ok && r.res.ms < 3500 && !r.job.ok && r.job.sfUnavailable, `${r.res.reason} nach ${r.res.ms} ms`);
    check('Fehlt die .wasm-Datei: „nicht verfügbar“ nach der Startfrist', !r.noWasm.ok && r.noWasm.reason === 'timeout', `${r.noWasm.reason} nach ${r.noWasm.ms} ms`);

    await open(eng.url);
    r = await run(async () => {
      const res = await H.create({});
      const an = res.ok ? await H.sf.request('analyze', H.A(['e2e4', 'e7e5'])) : null;
      return { res, bad: an ? H.shapeAnalyze(H.A(['e2e4', 'e7e5']), an) : ['nicht bereit'] };
    });
    check("Stockfish läuft auch, wenn sein Worker nur 'wasm-unsafe-eval' und connect-src 'self' darf", r.res.ok && r.bad.length === 0, r.res.ok ? `bereit nach ${r.res.ms} ms` : r.res.reason);

    await open(heute.url);
    r = await run(async () => {
      const events = [];
      const router = SC.SfClient.route(H.own, { readyTimeoutMs: 2500, onReady: () => events.push('ready'), onUnavailable: (why) => events.push('unavailable:' + why) });
      for (let i = 0; i < 80 && !events.length; i++) await new Promise((res) => setTimeout(res, 50));
      const an = await router.request('analyze', H.A(['d2d4']));
      return { events, engine: router.engine, bad: H.shapeAnalyze(H.A(['d2d4']), an), tagged: !!an.engine };
    });
    check('Auslieferung wie heute (ohne Dateityp für .wasm): „nicht verfügbar“, der eigene Rechenkern antwortet', r.events.join() === 'unavailable:timeout' && r.engine === 'own' && r.bad.length === 0 && !r.tagged, r.events.join());
  } catch (e) {
    failed++;
    console.log('FAIL Abbruch: ' + e.message);
    if (/session|WebDriver|ECONNREFUSED|fetch failed/i.test(e.message)) console.log(log.slice(-1500));
  } finally {
    if (S) { try { await wd('DELETE', S); } catch (e) { /* egal */ } }
    try { process.kill(-drv.pid, 'SIGTERM'); } catch (e) { try { drv.kill(); } catch (e2) { /* egal */ } }
    for (const s of [neu, eng, heute]) s.server.close();
  }
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})();
