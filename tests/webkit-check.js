// Prüft die Oberfläche in WebKitGTK – derselben Browser-Technik wie Safari und die Web-Ansicht der App.
// Chromium (tests/e2e.js) und WebKit unterscheiden sich im Layout; dieser Test hat z. B. ein in WebKit
// zusammengefallenes Brett aufgedeckt.
// Voraussetzungen (Linux): apt-get install webkit2gtk-driver xvfb; Server auf Port 8765 (siehe README).
// Aufruf: node tests/webkit-check.js
const { spawn } = require('child_process');
const BASE = 'http://127.0.0.1:4444';
const URL0 = process.env.SC_URL || 'http://127.0.0.1:8765/index.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function wd(method, path, body) {
  const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (j.value && j.value.error) throw new Error(path + ': ' + j.value.error + ' ' + j.value.message);
  return j.value;
}
(async () => {
  const env = Object.assign({}, process.env, { WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_DMABUF_RENDERER: '1' });
  const drv = spawn('xvfb-run', ['-a', '-s', '-screen 0 1400x1000x24', 'WebKitWebDriver', '--port=4444', '--host=127.0.0.1'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; drv.stdout.on('data', d => log += d); drv.stderr.on('data', d => log += d);
  let ok = true; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) ok = false; };
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/status'); break; } catch (e) { await sleep(250); } }
    const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
    const sid = s.sessionId, S = '/session/' + sid;
    console.log('     Browser:', s.capabilities.browserName, s.capabilities.browserVersion);
    await wd('POST', S + '/window/rect', { width: 1280, height: 860 });
    const js = (script, args) => wd('POST', S + '/execute/sync', { script, args: args || [] });
    await wd('POST', S + '/url', { url: URL0 });
    await sleep(3000);
    // Erster Start in einem frischen Profil: Der Einstieg mit den vier Fragen muss auch in WebKit erscheinen
    const first = await js("var d = document.querySelector('#dlgWelcome[open]'); return { fresh: !localStorage.getItem('schachcoach.v1') || !JSON.parse(localStorage.getItem('schachcoach.v1')).settings.onboarded, open: !!d, questions: d ? d.querySelectorAll('fieldset').length : 0 };");
    if (first.fresh) check(first.open && first.questions === 4, 'Erster Start: Einstieg mit vier Fragen erscheint');
    if (await js("return !!document.querySelector('dialog[open]')")) { await js("document.querySelector('dialog[open]').close()"); await sleep(300); }
    // Die Prüfungen unten erwarten deutsche Texte; nebenbei zeigt sich, dass das Umschalten auch in WebKit klappt
    const langs = await js("var a = window.SchachCoach.language('en'); var en = document.getElementById('tabPlan').textContent; var b = window.SchachCoach.language('de'); return { a: a, b: b, en: en, de: document.getElementById('tabPlan').textContent, html: document.documentElement.lang }");
    await sleep(2500);
    check(langs.a === 'en' && langs.en === 'Strategy' && langs.b === 'de' && langs.de === 'Strategie' && langs.html === 'de', 'Sprache lässt sich umschalten (Strategy / Strategie)');
    const info = await js(`
      var b = document.getElementById('board').getBoundingClientRect();
      return { started: !!window.SchachCoach, bw: Math.round(b.width), bh: Math.round(b.height),
        squares: document.querySelectorAll('#board [data-sq]').length,
        pieces: document.querySelectorAll('#board .piece').length,
        pieceBg: (function(){var p=document.querySelector('#board .piece'); return p ? getComputedStyle(p).backgroundImage.slice(0,60) : ''})(),
        font: getComputedStyle(document.body).fontFamily.slice(0, 40),
        coach: document.getElementById('panelCoach').textContent.slice(0, 160),
        cands: document.querySelectorAll('.cand[data-uci]').length,
        inline: (function(){ try { return window.SchachCoach.state().game.moves.length; } catch (e) { return String(e); } })(),
        overflow: document.documentElement.scrollWidth > innerWidth };`);
    console.log('     ', JSON.stringify(info));
    check(info.started, 'Programm gestartet');
    check(info.bw > 300 && Math.abs(info.bw - info.bh) < 3, 'Brett sichtbar und quadratisch – ' + info.bw + '×' + info.bh);
    check(info.squares === 64 && info.pieces === 32, '64 Felder, 32 Figuren');
    check(info.cands > 0, 'Coach zeigt Zugvorschläge');
    check(!info.overflow, 'Kein seitliches Überlaufen');
    // Vier Züge nach Coach-Empfehlung spielen
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 60 && !(await js("return document.querySelectorAll('.cand[data-uci]').length")); k++) await sleep(250);
      const uci = await js("var c=document.querySelector('.cand[data-uci]'); return c ? c.getAttribute('data-uci') : null");
      if (!uci) { check(false, 'Kein Zugvorschlag in Zug ' + (i + 1)); break; }
      const n0 = await js('return window.SchachCoach.state().game.moves.length');
      for (const sq of [uci.slice(0, 2), uci.slice(2, 4)]) {
        const el = await wd('POST', S + '/element', { using: 'css selector', value: `#board [data-sq="${sq}"]` });
        await wd('POST', S + '/element/' + Object.values(el)[0] + '/click', {});
        await sleep(200);
      }
      let n = n0; for (let k = 0; k < 80 && n < n0 + 2; k++) { await sleep(250); n = await js('return window.SchachCoach.state().game.moves.length'); }
      check(n >= n0 + 2, 'Zug ' + uci + ' gespielt, Computer hat geantwortet');
    }
    await sleep(2500);
    const after = await js(`return { moves: window.SchachCoach.state().game.moves.join(' '), coach: document.getElementById('panelCoach').textContent.slice(0, 200), worker: typeof Worker }`);
    console.log('     ', JSON.stringify(after));
    // Training: Reiter, Eröffnungsübung (ein falscher, ein richtiger Zug), zurück zur Partie
    const click = async (sel) => { const el = await wd('POST', S + '/element', { using: 'css selector', value: sel }); await wd('POST', S + '/element/' + Object.values(el)[0] + '/click', {}); await sleep(250); };
    await click('#tabTrain');
    const tr = await js(`return { cards: document.querySelectorAll('#panelTrain .card').length, tabRight: Math.round(document.getElementById('tabTrain').getBoundingClientRect().right), panelRight: Math.round(document.querySelector('.tabs').getBoundingClientRect().right) }`);
    check(tr.cards >= 3 && tr.tabRight <= tr.panelRight, 'Reiter Training mit Übung, Fehlersammlung und Fortschritt');
    // Über den Übungsschaltflächen steht der Lernpfad: erst ins Bild holen (der Treiber wartet das weiche Rollen nicht ab)
    await js("document.getElementById('btnDrillMain').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300);
    await click('#btnDrillMain');
    await sleep(600);
    check(await js("return !!document.getElementById('drillCard') && window.SchachCoach.state().training.kind === 'drill'"), 'Eröffnungsübung gestartet');
    await click('#board [data-sq="a2"]'); await click('#board [data-sq="a3"]');
    check(await js("return window.SchachCoach.state().training.moves.length === 0 && /steht nicht/.test(document.getElementById('drillCard').textContent)"), 'Übung weist einen falschen Zug zurück');
    await click('#board [data-sq="e2"]'); await click('#board [data-sq="e4"]');
    let dn = 0; for (let k = 0; k < 40 && dn < 2; k++) { await sleep(250); dn = await js('return window.SchachCoach.state().training.moves.length'); }
    check(dn >= 2, 'Übung nimmt den Buchzug an, Computer antwortet nach Buch');
    await click('[data-act="train-stop"]');
    await sleep(800);
    check(await js("return window.SchachCoach.state().training === null && window.SchachCoach.state().game.moves.join(' ') === arguments[0]", [after.moves]), 'Unterbrochene Partie geht nach der Übung weiter');
    await click('#tabGame');
    const gr = await js("var g = document.getElementById('evalGraph'); if (!g) return null; var r = g.querySelector('svg').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }");
    const evalPoints = await js('return Object.keys(window.SchachCoach.state().game.evals).length');
    if (evalPoints >= 4) check(gr && gr.w > 150 && gr.h > 30, 'Partieverlauf als Kurve – ' + JSON.stringify(gr));
    else console.log('     Partieverlauf: noch zu wenige Bewertungen für die Kurve (' + evalPoints + ')');
    // Eigene Partie einlesen: Dialog, Analyse (kleines Rechenbudget), Rückblick, zurück zur unterbrochenen Partie
    await js("document.getElementById('btnImportGame').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300);
    await click('#btnImportGame');
    const dlg = await js(`var d = document.getElementById('dlgImport'), r = d.getBoundingClientRect(), a = document.getElementById('importText');
      return { open: d.open, step: d.getAttribute('data-step'), inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: Math.round(r.width), area: !!a && a.getBoundingClientRect().height > 80, focus: document.activeElement === a }`);
    check(dlg.open && dlg.step === 'input' && dlg.inside && dlg.w > 300 && dlg.area && dlg.focus, 'Dialog „Eigene Partie einlesen“ offen, im Bild, Fokus im Textfeld – ' + JSON.stringify(dlg));
    await js("window.SchachCoach.importBudget = { timeMs: 50, minDepth: 2, maxMs: 300, evalMs: 50, evalMaxMs: 200 }; document.getElementById('importText').value = arguments[0];", ['[White "Anton"]\n[Black "Berta"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1']);
    await click('#importNext');
    check(await js("return document.getElementById('dlgImport').getAttribute('data-step') === 'side' && /Anton/.test(document.getElementById('importSideW').textContent)"), 'Notation gelesen, Frage nach der Farbe');
    await click('#importSideW');
    check(await js("return document.getElementById('dlgImport').getAttribute('data-step') === 'options' && document.getElementById('importOpening').value === ''"), 'Einstellungen der Analyse');
    await click('#importStart');
    let rv = false; for (let k = 0; k < 120 && !rv; k++) { await sleep(250); rv = await js("return !!document.getElementById('importCard')"); }
    const imp = await js(`var t = window.SchachCoach.state().training, c = document.getElementById('importCard'), r = c ? c.getBoundingClientRect() : null, p = document.getElementById('panelCoach').getBoundingClientRect();
      return { kind: t && t.kind, fb: t && t.fb ? Object.keys(t.fb).length : 0, mistakes: t ? t.mistakes : -1, open: document.getElementById('dlgImport').open, inside: !!r && r.left >= p.left - 1 && r.right <= p.right + 1,
        head: c ? document.getElementById('importHeadline').textContent : '', overflow: document.documentElement.scrollWidth > innerWidth }`);
    check(rv && imp.kind === 'import' && imp.fb === 2 && imp.mistakes >= 1 && !imp.open && imp.inside && !imp.overflow && /Schachmatt/.test(imp.head), 'Analyse fertig, Rückblick der eingelesenen Partie – ' + JSON.stringify(imp));
    await js("document.querySelector('#importCard [data-act=\"train-back\"]').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300);
    await click('#importCard [data-act="train-back"]');
    await sleep(600);
    check(await js("return window.SchachCoach.state().training === null && window.SchachCoach.state().game.moves.join(' ') === arguments[0]", [after.moves]), 'Unterbrochene Partie geht nach dem Rückblick weiter');
    // Endspiel-Grundlagen: Abschnitt im Training, Lektion „Quadratregel“ (Einführung mit getöntem Quadrat), ein Zug mit Urteil
    await click('#tabTrain');
    check(await js("return document.querySelectorAll('#endgameList > li').length === 6"), 'Endspiel-Grundlagen: sechs Lektionen im Reiter Training');
    await js("document.querySelector('#endgameList [data-lesson=\"square\"] button').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300);
    await click('#endgameList [data-lesson="square"] button');
    await sleep(700);
    const egi = await js(`var z = document.querySelector('#board .mark-zone'), r = z ? z.getBoundingClientRect() : null, q = document.querySelector('#board [data-sq="a4"]').getBoundingClientRect(), c = document.getElementById('egCard');
      return { state: c ? c.getAttribute('data-state') : '', zones: document.querySelectorAll('#board .mark-zone').length, pieces: document.querySelectorAll('#board .piece').length,
        zone: r ? Math.round(r.width) : 0, square: Math.round(q.width), fill: z ? getComputedStyle(z).fill : '', overflow: document.documentElement.scrollWidth > innerWidth }`);
    check(egi.state === 'intro' && egi.zones === 25 && egi.pieces === 3 && egi.zone > egi.square * 0.8 && egi.zone <= egi.square && egi.fill !== 'none' && !egi.overflow,
      'Lektion „Quadratregel“: Einführung, Quadrat des Bauern auf dem Brett getönt – ' + JSON.stringify(egi));
    await js("document.querySelector('#egCard [data-act=\"eg-start\"]').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300);
    await click('#egCard [data-act="eg-start"]');
    let egp = false; for (let k = 0; k < 120 && !egp; k++) { await sleep(250); egp = await js("var c = document.getElementById('egCard'); return !!c && c.getAttribute('data-state') === 'play'"); }
    const egm = egp ? await js("var x = window.SchachCoach.state().training; return SC.Tablebase.probe(SC.Chess.replay(x.exercise.fen, x.moves)).best[0]") : null;
    check(egp && /^[a-h][1-8][a-h][1-8]/.test(egm || ''), 'Aufgabe gestartet (Schwarz am Zug, Brett gedreht) – ' + egm);
    if (egm) {
      await click(`#board [data-sq="${egm.slice(0, 2)}"]`); await click(`#board [data-sq="${egm.slice(2, 4)}"]`);
      let egt = null;
      for (let k = 0; k < 80; k++) { await sleep(250); egt = await js("var x = window.SchachCoach.state().training; return { moves: x.moves.length, busy: x.busy, q: x.verdicts[0] ? x.verdicts[0].quality : '', text: (document.getElementById('egVerdict') || {}).textContent || '' }"); if (egt.moves >= 1 && !egt.busy) break; }
      check(egt.moves >= 1 && !egt.busy && egt.q === 'best' && /Quadrat|Bauer/.test(egt.text), 'Zug aus der Endspieltabelle: Urteil und Antwort – ' + JSON.stringify(egt));
    }
    await js("document.querySelector('#egCard [data-act=\"train-stop\"]').scrollIntoView({ block: 'center', behavior: 'instant' })"); await sleep(300);
    await click('#egCard [data-act="train-stop"]');
    await sleep(600);
    check(await js("return window.SchachCoach.state().training === null && window.SchachCoach.state().game.moves.join(' ') === arguments[0]", [after.moves]), 'Unterbrochene Partie geht nach der Endspiel-Lektion weiter');
    await wd('DELETE', S);
  } catch (e) { console.log('FAIL ' + e.message); ok = false; console.log(log.slice(-1500)); }
  drv.kill('SIGTERM');
  spawn('pkill', ['-f', 'WebKitWebDriver']);
  console.log(ok ? 'WebKit: alles in Ordnung' : 'WebKit: Probleme gefunden');
  process.exit(ok ? 0 : 1);
})();
