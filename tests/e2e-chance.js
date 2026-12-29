// Prüft im Browser (Playwright, Chromium), dass der Coach bei einer taktischen Gelegenheit nicht widersprüchlich wird:
//  - Lässt der Computer eine Figur hängen, steht die Chance auch in der Karte „Dein Plan“ an erster Stelle, und die
//    Frage „Welcher Plan passt jetzt?“ (Vorausdenken) entfällt – der allgemeine Plan wäre hier irreführend.
//  - Eine geschlagene Figur heißt nur dann „ungedeckt“, wenn wirklich nichts auf sie zielt. Ist ihr Verteidiger
//    gefesselt (Stellung aus einer gemeldeten Partie: Dxa5, der Springer c6 ist an den König gefesselt), nennt der Coach
//    den Grund.
// Der Zug des Computers wird dafür vorgegeben (3…Dh4 stellt die Dame ein); alles andere läuft wie in der App.
// Aufruf: node tests/e2e-chance.js   (Server wie in README; SC_URL für eine andere Adresse)
'use strict';
const { chromium } = require('playwright');
const URL0 = process.env.SC_URL || 'http://localhost:8765/index.html';

let failed = 0;
function check(name, ok, info) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (settings) => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', (e) => errors.push('Seitenfehler: ' + e.message));
    // der Computer antwortet immer mit Dh4 – in der vorbereiteten Stellung hängt die Dame dann am Springer f3
    await p.addInitScript(() => {
      const Real = window.Worker;
      window.Worker = function (url) {
        const w = new Real(url), post = w.postMessage.bind(w);
        w.postMessage = (msg) => { if (msg && msg.cmd === 'play') setTimeout(() => w.onmessage && w.onmessage({ data: { id: msg.id, result: { move: 'd8h4' } } }), 60); else post(msg); };
        return w;
      };
    });
    await p.goto(URL0);
    await p.evaluate((st) => { localStorage.setItem('schachcoach.v1', JSON.stringify({ v: 1, settings: Object.assign({ openingId: 'frei', intro: 1, level: 1, sound: false, analysis: 'own' }, st),
      game: { moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], openingId: 'frei', userSide: 0 } })); }, settings);
    await p.reload();
    await p.waitForFunction(() => window.SchachCoach && window.SchachCoach.state().game);
    await p.click('[data-sq="f1"]'); await p.click('[data-sq="c4"]');
    // Vorausdenken kann erst fragen „Was spielt der Gegner?“ – diese Frage wird übersprungen, hier geht es um die danach
    await p.waitForFunction(() => { const s = window.SchachCoach.state(); return s.game.moves.length === 6 || (s.quiz && s.quiz.kind === 'reply' && s.quiz.state === 'ask'); }, null, { timeout: 60000 });
    if ((await p.evaluate(() => window.SchachCoach.state().game.moves.length)) < 6) await p.click('#quizCard [data-act="quiz-skip"]');
    await p.waitForFunction(() => { const s = window.SchachCoach.state(); return s.game.moves.length === 6 && s.analysis.by[6]; }, null, { timeout: 60000 });
    await p.waitForSelector('#chanceNote', { timeout: 30000 });
    return p;
  };
  const look = (p) => p.evaluate(() => {
    const txt = (q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : null; };
    const first = document.querySelector('[data-note="chance-first"]'), cands = document.querySelector('#panelCoach .cands');
    return { quiz: window.SchachCoach.state().quiz, quizCard: !!document.querySelector('#quizCard'), chance: txt('#chanceNote'), first: first ? first.innerText : null,
      firstBeforeMoves: !!(first && cands && (first.compareDocumentPosition(cands) & Node.DOCUMENT_POSITION_FOLLOWING)), cand: txt('#panelCoach .cand') };
  });
  try {
    // --- 1. Begleiten, Vorausdenken „oft“: Chance zuerst, keine Planfrage ---
    let p = await open({ lang: 'de', coach: 'full', predict: 'often' });
    let s = await look(p);
    check('Begleiten: Der Hinweis nennt die Chance', /Sxh4/.test(s.chance || '') && /gewinnst du Material/.test(s.chance || ''), s.chance);
    check('… die Karte „Dein Plan“ stellt die Chance an die erste Stelle, vor die Zugvorschläge', s.first === 'Zuerst die Chance nutzen: Sxh4. Der allgemeine Plan kommt erst danach.' && s.firstBeforeMoves, s.first);
    check('… der beste Zug ist das Schlagen der Dame', /^Sxh4/.test(s.cand || ''), s.cand);
    check('… und nach dem allgemeinen Plan wird hier nicht gefragt (Vorausdenken „oft“)', s.quiz === null && !s.quizCard, JSON.stringify(s.quiz));
    await p.close();

    // --- 2. Fordern: Die Chance wird angekündigt, der Zug nicht verraten ---
    p = await open({ lang: 'de', coach: 'ask', predict: 'often' });
    s = await look(p);
    check('Fordern: Die Karte verweist auf die Chance, ohne den Zug zu nennen', s.first === 'Zuerst die Chance nutzen (siehe oben). Der allgemeine Plan kommt erst danach.' && !/Sxh4/.test((s.chance || '') + s.first) && s.quiz === null, s.first);
    await p.close();

    // --- 3. Englisch ---
    p = await open({ lang: 'en', coach: 'full', predict: 'often' });
    s = await look(p);
    check('Englisch: Chance zuerst, keine Planfrage', s.first === 'Take the chance first: Nxh4. The general plan comes after that.' && /Nxh4/.test(s.chance || '') && s.quiz === null, s.first);

    // --- 4. Wortwahl beim Schlagen: „ungedeckt“ nur, wenn wirklich nichts auf die Figur zielt ---
    const words = await p.evaluate(() => {
      const C = SC.Chess, Co = SC.Coach;
      const say = (fen, uci, lang, det) => { SC.I18n.set(lang); const pos = new C.Position(fen); return Co.phrases(Co.facts(pos, pos.moveFromUci(uci)), det, 3).join(' | '); };
      const PIN = '1rq1k2r/ppp2ppp/2n1b3/bB1n4/Q2P4/B4N2/P4PPP/RN3RK1 w k - 0 13';      // Sc6 ist vom Lb5 an den König gefesselt
      const LOOSE = '1rq1k2r/ppp2ppp/4b3/b2n4/Q2P4/B4N2/P4PPP/RN3RK1 w k - 0 13';       // derselbe Läufer ohne den Springer c6
      const KING = '8/6rk/8/8/3Q4/8/1B6/6K1 w - - 0 1';                                 // nur der König steht daneben, das Feld ist gedeckt
      const out = { pinDe: say(PIN, 'a4a5', 'de', 'def'), pinYour: say(PIN, 'a4a5', 'de', 'dein'), pinEn: say(PIN, 'a4a5', 'en', 'def'),
        looseDe: say(LOOSE, 'a4a5', 'de', 'def'), looseEn: say(LOOSE, 'a4a5', 'en', 'def'), kingDe: say(KING, 'd4g7', 'de', 'def'), kingEn: say(KING, 'd4g7', 'en', 'def') };
      SC.I18n.set('en');
      return out;
    });
    check('Verteidiger gefesselt: Der Coach nennt den Grund statt „ungedeckt“', words.pinDe === 'schlägt den Läufer auf a5 (der Springer auf c6 ist gefesselt und darf nicht zurückschlagen)', words.pinDe);
    check('… auch aus Sicht des Lernenden, wenn der Computer so schlägt', words.pinYour === 'schlägt deinen Läufer auf a5 (dein Springer auf c6 ist gefesselt und darf nicht zurückschlagen)', words.pinYour);
    check('… und auf Englisch', words.pinEn === 'captures the bishop on a5 (the knight on c6 is pinned and cannot recapture)', words.pinEn);
    check('Wirklich ungedeckt bleibt „ungedeckt“', /^schlägt den ungedeckten Läufer auf a5/.test(words.looseDe) && /^captures the undefended bishop on a5/.test(words.looseEn), words.looseDe);
    check('Nur der König daneben: Er darf nicht zurückschlagen, weil das Feld gedeckt ist', words.kingDe === 'schlägt den Turm auf g7 (der König darf nicht zurückschlagen, weil das Feld gedeckt ist)'
      && words.kingEn === 'captures the rook on g7 (the king cannot recapture because the square is protected)', words.kingDe);
    await p.close();
    check('Keine Fehler in der Konsole', errors.length === 0, errors.join(' | ').slice(0, 300));
  } catch (err) {
    failed++;
    console.log('FAIL Abbruch: ' + (err && err.message ? err.message : err));
  }
  await browser.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})();
