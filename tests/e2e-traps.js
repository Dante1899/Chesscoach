// Fallen-Training im Browser, einmal ganz auf Deutsch und einmal ganz auf Englisch: Start im Reiter „Training“, Aufgaben
// zum Bestrafen (mehrzügig, auf Anhieb und nach Fehlversuchen) und zum Nicht-Hereinfallen (verlockender Zug mit
// Widerlegung auf dem Brett, richtiger Zug, dritter Zug mit dem Urteil des Coachs), Tipp, Lösung zeigen, Überspringen,
// Zurück zur Partie, Neuladen und Sprachwechsel mitten in der Aufgabe, Lernstand und Wiederholungen, Stufe „Fallen
// kennen“ des Lernpfads, Umwandlungen in den Widerlegungen, Erkennen der Fallen in laufenden Partien, Telefonansicht.
// Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + String(info).replace(/\s+/g, ' ').slice(0, 260) : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Légal/g;
const GERMAN = /[äöüßÄÖÜ„]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie|Lernpfad|Schritt|Schritte|geschafft|Weiter|Falle|Fallen|Aufgabe|Lösung|Widerlegung|Anhieb|gelöst|Richtig|fällig)\b/;
/** Alle sichtbaren Texte und Beschriftungen der Seite samt Ansage; liefert die Zeilen, die deutsch aussehen. */
const germanLines = async (p) => {
  const lines = await p.evaluate(() => {
    const out = (document.body.innerText || '').split('\n');
    for (const el of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) {
      if (!el.getClientRects().length) continue;
      for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (el.hasAttribute(a)) out.push(el.getAttribute(a));
    }
    out.push(document.getElementById('announce').textContent, document.title);
    return out;
  });
  return Array.from(new Set(lines.map((l) => l.trim()).filter((l) => l && GERMAN.test(l.replace(PROPER, '')))));
};
const KEY = 'schachcoach.v1';
const T0 = Date.now(), DAY = 86400000;
const SETTINGS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', predict: 'often', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, onboarded: true };
const IT = ['italienisch-blackburne', 'italienisch-legal', 'italienisch-philidor-dd5', 'italienisch-ungarisch-dh5'];

// Texte der Oberfläche, die die Prüfungen erwarten – je Sprache
const TXT = {
  de: {
    locale: 'de-DE', other: 'en', chip: 'Fallen-Training', italian: 'Italienische Partie', sicilian: 'Sizilianische Verteidigung',
    kicker: (i, n) => new RegExp(`Fallen-Training · Aufgabe ${i} von ${n}`, 'i'), otherKicker: /Trap training · Exercise \d of \d/i,
    info: (n, k) => new RegExp(`${n} Fallen in dieser Eröffnung, ${k} auf Anhieb gelöst`), noneDue: /steht gerade keine Falle zur Wiederholung an/,
    due: (n) => (n === 1 ? /steht 1 Falle zur Wiederholung an/ : new RegExp(`stehen ${n} Fallen zur Wiederholung an`)),
    buttons: 'Tipp|Lösung zeigen|Überspringen|Zurück zur Partie', tags: 'Italienische Partie|Nicht hereinfallen|Für Einsteiger', punishTag: 'Fehler bestrafen',
    yourTurn: /Du spielst Weiß und bist am Zug/, second: /Zweiter Anlauf: Du spielst (Weiß|Schwarz)/, backToLive: /Zum Ziehen zurück zur aktuellen Stellung/,
    hint: /^Tipp: /, hintNote: /Mit Tipp zählt die Aufgabe nicht als auf Anhieb gelöst/, withHint: /Mit Tipp gelöst – das zählt nicht als auf Anhieb/,
    fell: /Sxe5 ist genau der Zug, auf den die Falle wartet\./, refuteLine: '4. Sxe5 Dg5 5. Sxf7 Dxg2 6. Tf1 Dxe4+ 7. Le2 Sf3#', refuteTitle: 'Die Widerlegung', toTask: 'Zurück zur Aufgabe',
    endOfLine: /Ende der Zugfolge/, blackKnight: /schwarzer Springer/, blackQueen: /schwarze Dame/, blackPawn: /schwarzer Bauer/, whitePawn: /weißer Bauer/, whiteKnight: /weißer Springer/, empty: /leer/,
    checking: /Ich prüfe De2/, otherMistake: /De2 ist nicht der Zug, auf den die Falle wartet – aber ein anderer Fehler\./, keyPoint: /Der Kernpunkt der Aufgabe: Sxe5 nicht zu spielen/,
    alsoGood: /Auch gut: d3\./, keyWas: /Der Kernpunkt war, Sxe5 nicht zu spielen\. Die Falle selbst empfiehlt Sxd4\./,
    safeOk: /Richtig – Sxd4\./, alsoSafe: /Ebenfalls gut: 0-0\./, castleOk: /Richtig – 0-0\./, alsoTake: /Ebenfalls gut: Sxd4\./, showRefute: 'Widerlegung von Sxe5 zeigen', closePreview: 'Vorschau schließen',
    correct1: /Richtig: Lxf7\+\./, replied: /Schwarz hat Ke7 geantwortet\. Wie geht es weiter\?/, solvedLine: /Richtig – 7\. Lxf7\+ Ke7 8\. Sd5#\./,
    first: /Auf Anhieb gelöst\. Die Falle kommt in ein paar Tagen zur Wiederholung\./, notFirst: /Weil es nicht auf Anhieb geklappt hat, kommt die Falle bald wieder\./,
    sayRight: /^Richtig: Lxf7\+\.$/, sayReply: /Schwarz antwortet Ke7\. Wie geht es weiter\?/, sayFirst: /^Richtig – auf Anhieb gelöst\. /, sayCorrect: /^Richtig\. /,
    wrong: /a3 ist nicht der gesuchte Zug\./, sayWrong: /a3 ist nicht der gesuchte Zug\. Versuch es noch einmal\./, tryAgain: /Versuch es noch einmal\./, wrongOther: /a3 is not the move we are looking for\./,
    reveal: 'Zug zeigen', theMove: /Der Zug ist Dd5\./, playIt: /Spiele ihn auf dem Brett/, sayMove: /Der Zug ist Dd5\. Spiele ihn auf dem Brett\./,
    solution: /Die Lösung: 7\. Dh5 g6 8\. Dxe5\./, solutionTitle: 'Die Lösung', again: 'Lösung noch einmal zeigen',
    next: 'Nächste Falle', finish: 'Runde abschließen', skipLast: 'Überspringen und Runde abschließen',
    score: (k, n) => new RegExp(`${k} von ${n} ${n === 1 ? 'Falle' : 'Fallen'} hast du auf Anhieb gelöst\\.`), roundDone: /Runde geschafft/, more: 'Weitere Fallen',
    running: /Du bist im Fallen-Training\./, resume: 'Fallen weiter üben', start: 'Fallen üben', dueBtn: 'Alle fälligen Fallen',
    stageDone: /Lernpfad: Schritt 4 geschafft – Fallen kennen\. Als Nächstes: Idee verstehen\./, stageDetail: /3 von 4 Fallen auf Anhieb gelöst\./,
    planLine: /^4 Fallen zu dieser Eröffnung – (üben|weiter üben)$/, planAll: /^69 Fallen aus allen Eröffnungen – üben$/, help: /Fallen: Zu jeder Eröffnung gibt es typische Fallen als Aufgaben\./,
    warn: 'Achtung, hier gibt es eine bekannte Falle – prüfe deinen Zug genau.',
    fellNote: (n) => `Das ist die bekannte Falle „${n}“ – im Training unter „Fallen“ kannst du sie üben.`, foundNote: (n) => `Stark: Das ist die Widerlegung aus der Falle „${n}“.`,
    avoidedNote: (n) => `Gut aufgepasst: Hier lauert die Falle „${n}“ – du bist nicht hineingetappt.`, practiceNow: 'Diese Falle jetzt üben',
    overTitle: /Fallen in dieser Partie/i, overFell: /hineingetappt\./, overFound: /Widerlegung gefunden\./, overAvoided: /nicht hineingetappt\./,
  },
  en: {
    locale: 'en-US', other: 'de', chip: 'Trap training', italian: 'Italian Game', sicilian: 'Sicilian Defense',
    kicker: (i, n) => new RegExp(`Trap training · Exercise ${i} of ${n}`, 'i'), otherKicker: /Fallen-Training · Aufgabe \d von \d/i,
    info: (n, k) => new RegExp(`${n} traps in this opening, ${k} solved on the first try`), noneDue: /no trap is due for review right now/,
    due: (n) => (n === 1 ? /1 trap is due for review/ : new RegExp(`${n} traps are due for review`)),
    buttons: 'Hint|Show solution|Skip|Back to the game', tags: 'Italian Game|Do not fall for it|For beginners', punishTag: 'Punish the mistake',
    yourTurn: /You are White, and it is your move/, second: /Second attempt: You are (White|Black)/, backToLive: /To make a move, go back to the current position/,
    hint: /^Hint: /, hintNote: /With a hint the exercise does not count as solved on the first try/, withHint: /Solved with a hint – that does not count as a first try/,
    fell: /Nxe5 is exactly the move the trap is waiting for\./, refuteLine: '4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#', refuteTitle: 'The refutation', toTask: 'Back to the task',
    endOfLine: /End of the line/, blackKnight: /black knight/, blackQueen: /black queen/, blackPawn: /black pawn/, whitePawn: /white pawn/, whiteKnight: /white knight/, empty: /empty/,
    checking: /I am checking Qe2/, otherMistake: /Qe2 is not the move the trap is waiting for – but it is a different mistake\./, keyPoint: /The key point of the exercise: not to play Nxe5/,
    alsoGood: /Good as well: d3\./, keyWas: /The key point was not to play Nxe5\. The trap itself recommends Nxd4\./,
    safeOk: /Correct – Nxd4\./, alsoSafe: /Also good: O-O\./, castleOk: /Correct – O-O\./, alsoTake: /Also good: Nxd4\./, showRefute: 'Show the refutation of Nxe5', closePreview: 'Close preview',
    correct1: /Correct: Bxf7\+\./, replied: /Black has replied Ke7\. How do you continue\?/, solvedLine: /Correct – 7\. Bxf7\+ Ke7 8\. Nd5#\./,
    first: /Solved on the first try\. The trap will come back for review in a few days\./, notFirst: /Because it did not work on the first try, the trap will come back soon\./,
    sayRight: /^Correct: Bxf7\+\.$/, sayReply: /Black replies Ke7\. How do you continue\?/, sayFirst: /^Correct – solved on the first try\. /, sayCorrect: /^Correct\. /,
    wrong: /a3 is not the move we are looking for\./, sayWrong: /a3 is not the move we are looking for\. Try again\./, tryAgain: /Try again\./, wrongOther: /a3 ist nicht der gesuchte Zug\./,
    reveal: 'Show the move', theMove: /The move is Qd5\./, playIt: /Play it on the board/, sayMove: /The move is Qd5\. Play it on the board\./,
    solution: /The solution: 7\. Qh5 g6 8\. Qxe5\./, solutionTitle: 'The solution', again: 'Show the solution again',
    next: 'Next trap', finish: 'Finish round', skipLast: 'Skip and finish the round',
    score: (k, n) => new RegExp(`You solved ${k} of ${n} ${n === 1 ? 'trap' : 'traps'} on the first try\\.`), roundDone: /Round complete/, more: 'More traps',
    running: /You are in trap training\./, resume: 'Continue practicing traps', start: 'Practice traps', dueBtn: 'All traps due',
    stageDone: /Learning path: step 4 complete – Know the traps\. Up next: Understand the idea\./, stageDetail: /3 of 4 traps solved on the first try\./,
    planLine: /^4 traps for this opening – (practice|continue practicing)$/, planAll: /^69 traps from all openings – practice$/, help: /Traps: For every opening there are typical traps as exercises\./,
    warn: 'Careful, there is a well-known trap here – check your move closely.',
    fellNote: (n) => `That is the well-known trap “${n}” – you can practice it in the Training tab under “Traps”.`, foundNote: (n) => `Strong: That is the refutation from the trap “${n}”.`,
    avoidedNote: (n) => `Well spotted: The trap “${n}” lurks here – you did not fall for it.`, practiceNow: 'Practice this trap now',
    overTitle: /Traps in this game/i, overFell: /you fell for it\./, overFound: /refutation found\./, overAvoided: /you did not fall for it\./,
  },
};

(async () => {
  const b = await chromium.launch();
  const errs = [];
  /** Neuer Browser-Kontext; `store`: Speicherinhalt vor dem ersten Laden; `fixRandom`: Der Computer wählt im Buch stets den Hauptzug. */
  const mk = async (opts) => {
    opts = opts || {};
    const c = await b.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: opts.locale || 'de-DE', hasTouch: !!opts.touch, colorScheme: opts.dark ? 'dark' : 'light' });
    if (opts.store) await c.addInitScript(`if (!localStorage.getItem('${KEY}')) localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(opts.store))})`);
    if (opts.fixRandom) await c.addInitScript('Math.random = () => 0;');
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board .piece');
    return p;
  };
  const mv = async (p, a, z) => { await p.click(`[data-sq="${a}"]`); await p.click(`[data-sq="${z}"]`); };
  const text = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
  const announce = (p) => p.textContent('#announce');
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const tabOpen = (p, name) => p.evaluate((n) => document.getElementById('tab' + n).getAttribute('aria-selected') === 'true' && !document.getElementById('panel' + n).hidden, name);
  const sqLabel = (p, sq) => p.$eval(`[data-sq="${sq}"]`, (e) => e.getAttribute('aria-label'));
  const flipped = (p) => p.evaluate(() => { const r = (q) => document.querySelector(`[data-sq="${q}"]`).getBoundingClientRect(); return r('a8').top > r('a1').top; });
  const card = (p) => p.$eval('#trapCard', (e) => ({ state: e.dataset.state, trap: e.dataset.trap, type: e.dataset.type, step: +e.dataset.step, text: e.innerText }));
  const cardButtons = (p) => p.$$eval('#trapCard .actions button', (els) => els.map((e) => e.textContent).join('|'));
  const trapItem = (p, id) => p.evaluate((k) => SC_TRAPS.find((x) => x.id === k), id);
  const trapsOf = (p, op) => p.evaluate((o) => SC_TRAPS.filter((x) => x.openingId === o).map((x) => x.id), op);
  const hint = (p, where) => p.evaluate((w) => {
    const e = document.querySelector(`[data-path-hint="${w}"]`);
    if (!e || !e.getClientRects().length) return null;
    const next = e.querySelector('[data-act="path-next"]');
    return { text: e.querySelector('p').textContent, done: +e.dataset.done, total: +e.dataset.total, fresh: e.classList.contains('path-hint-done'), next: next ? next.textContent : '' };
  }, where);
  /**
   * Ob ein Zug außerhalb der Falle „auch gut“ ist, rechnet der Coach nach – und Stockfish urteilt über den Testzug d3
   * strenger („ungenau“) als der eigene Rechenkern. Vor diesen Schritten wird deshalb auf den eigenen umgestellt, damit
   * der Weg „auch gut“ sicher geprüft wird; alles andere in dieser Datei läuft mit der Grundeinstellung (Stockfish).
   */
  const analysis = async (p, mode) => {
    await p.click('#btnSettings');
    await p.waitForSelector('#setAnalysis');
    await p.selectOption('#setAnalysis', mode);
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('dialog[open]'));
  };
  const trapState = (p, st, id) => p.waitForSelector(`#trapCard${id ? `[data-trap="${id}"]` : ''}[data-state="${st}"]`, { timeout: 30000 });
  const asking = (p) => p.waitForFunction(() => { const x = window.SchachCoach.state().training; return x && x.kind === 'trap' && x.state === 'ask' && x.status === 'user'; }, null, { timeout: 15000 });
  /** Löst die laufende Aufgabe auf Anhieb – mit den Zügen aus der Sammlung; `safe`: welcher der richtigen Züge (nur „nicht hereinfallen“). */
  const solveTrap = async (p, safe) => {
    await asking(p);
    const id = (await state(p)).training.trap, item = await trapItem(p, id);
    const mine = item.type === 'punish' ? item.solution.filter((u, i) => i % 2 === 0) : [item.safe[safe || 0]];
    for (const uci of mine) { await asking(p); await mv(p, uci.slice(0, 2), uci.slice(2, 4)); }
    await trapState(p, 'solved', id);
    return id;
  };
  /** Zieht mit der Tastatur: Fokus aufs Brett, mit den Pfeiltasten zum Feld, Eingabetaste. */
  const kbMove = async (p, from, to) => {
    const go = async (sq) => {
      const cur = await p.evaluate(() => { const e = document.activeElement; return e && e.dataset && e.dataset.sq ? e.dataset.sq : ''; });
      const turned = await flipped(p);
      const df = (sq.charCodeAt(0) - cur.charCodeAt(0)) * (turned ? -1 : 1), dr = (+sq[1] - +cur[1]) * (turned ? -1 : 1);
      for (let i = 0; i < Math.abs(df); i++) await p.keyboard.press(df > 0 ? 'ArrowRight' : 'ArrowLeft');
      for (let i = 0; i < Math.abs(dr); i++) await p.keyboard.press(dr > 0 ? 'ArrowUp' : 'ArrowDown');
      await p.keyboard.press('Enter');
    };
    await p.focus('.board .sq[tabindex="0"]');
    await go(from); await go(to);
  };
  const saved = (p) => p.waitForTimeout(450); // gespeichert wird mit kurzer Verzögerung
  const reloadSaved = async (p) => { await saved(p); await p.reload(); await p.waitForSelector('.board .piece'); };
  const stored = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  const play = async (p, uci) => {
    const n0 = (await state(p)).game.moves.length;
    await mv(p, uci.slice(0, 2), uci.slice(2, 4));
    const done = (n) => { const s = window.SchachCoach.state(); return (s.game.moves.length >= n + 2 || !!s.game.result) && (!!s.game.result || !!document.querySelector('.board.interactive')); };
    // Vorausdenken: Fragt der Coach erst nach der erwarteten Antwort, wird die erste angetippt
    await p.waitForFunction((n) => { const s = window.SchachCoach.state(); return s.game.moves.length >= n + 2 || !!s.game.result || !!document.querySelector('#quizCard .quiz-opt'); }, n0, { timeout: 30000 });
    if (!(await p.evaluate(done, n0)) && (await p.$('#quizCard .quiz-opt'))) await p.click('#quizCard .quiz-opt');
    await p.waitForFunction(done, n0, { timeout: 30000 });
  };
  /** Unterschiede zweier Spielstände (für die Fehlermeldung). */
  const diff = (a, b2) => { const x = JSON.parse(a), y = JSON.parse(b2); return Object.keys(Object.assign({}, x, y)).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => `${k}: ${JSON.stringify(x[k])} → ${JSON.stringify(y[k])}`).join(' ¦ '); };
  const inside = (p, sel) => p.evaluate((q) => {
    const panel = document.querySelector('.tabpanel:not([hidden])').getBoundingClientRect();
    return Array.from(document.querySelectorAll(q)).filter((e) => e.getClientRects().length).every((e) => { const r = e.getBoundingClientRect(); return r.left >= panel.left - 1 && r.right <= panel.right + 1; });
  }, sel);

  for (const lang of ['de', 'en']) {
    const X = TXT[lang], tag = `[${lang}] `;
    const clean = async (p, name) => { if (lang !== 'en') return; const g = await germanLines(p); check(tag + name, g.length === 0, g.slice(0, 4).join(' ¦ ')); };

    // =====================================================================================================
    // (A) 1280 px: eine ganze Runde Italienisch aus dem Reiter „Training“, mit laufender Partie im Hintergrund
    // =====================================================================================================
    let p = await mk({ locale: X.locale, store: { v: 1, settings: Object.assign({ lang }, SETTINGS), profile: { v: 1, games: [], bank: [], drills: {} },
      game: { moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], userSide: 0, openingId: 'italienisch', level: 2, loyalty: 'high' } } });
    await p.waitForSelector('.board.interactive');
    // warten, bis Plan und Berechnung der Stellung da sind: Danach ändert sich an der ruhenden Partie nichts mehr
    await p.waitForFunction(() => { const g = window.SchachCoach.state().game, tn = g.turns[4]; return tn && tn.plan && tn.plan.source !== 'pending' && typeof tn.eval === 'number'; }, null, { timeout: 30000 });
    // eine offene Frage zum Vorausdenken gehört zur Partie; sie wird beantwortet, damit die Partie ruht
    if (await p.$('#quizCard')) { await p.click('#quizCard .quiz-opt'); await p.waitForTimeout(300); }
    let s = await state(p);
    const gameBefore = JSON.stringify(s.game), paused = s.game.moves.join(' ');
    check(tag + 'Start: Lernstand ohne Fallen-Feld lädt, Partie läuft', JSON.stringify(s.profile.traps) === '{}' && s.game.moves.length === 4 && s.training === null && (await p.evaluate(() => document.documentElement.lang)) === lang);

    await p.click('#tabTrain');
    check(tag + 'Training: Abschnitt „Fallen“ zwischen freiem Üben und Fehlertraining',
      (await p.$$eval('#panelTrain > section', (els) => els.map((e) => e.id).join(' '))) === 'pathCard practiceCard trapsCard bankCard endgameCard progressCard');
    let t = await text(p, '#trapsCard');
    check(tag + 'Training: Stand der Fallen dieser Eröffnung, nichts fällig', X.info(4, 0).test(t) && X.noneDue.test(t) && (await p.$eval('#btnTraps', (e) => e.textContent)) === X.start
      && (await p.$eval('#btnTrapsDue', (e) => e.disabled && e.textContent)) === X.dueBtn && (await p.$eval('#trapsCard', (e) => e.dataset.total + '/' + e.dataset.solved + '/' + e.dataset.due)) === '4/0/0', t);
    await clean(p, 'Reiter „Training“ ohne deutsche Texte');
    await p.click('#tabPlan');
    check(tag + 'Strategie: Zeile mit der Zahl der Fallen und Schaltfläche unter „Worauf du achten musst“', X.planLine.test((await text(p, '#planTraps')).trim()) && !!(await p.$('#planTraps button[data-act="plan-traps"]')), await text(p, '#planTraps'));
    await p.evaluate(() => window.SchachCoach.command('help'));
    await p.waitForSelector('#dlgHelp[open]');
    check(tag + 'Hilfe erklärt das Fallen-Training', X.help.test(await text(p, '#dlgHelp')));
    await clean(p, 'Hilfe ohne deutsche Texte');
    await p.keyboard.press('Escape');

    // --- Start mit der Tastatur ---
    await p.click('#tabTrain');
    await p.focus('#btnTraps');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#trapCard');
    s = await state(p);
    check(tag + '„Fallen üben“ startet die Runde: leichte zuerst, die Partie ist unterbrochen und gesichert', s.training && s.training.kind === 'trap' && s.training.queue.join() === IT.join() && s.training.idx === 0 && s.training.state === 'ask'
      && s.game.moves.join(' ') === paused && JSON.stringify(s.game) === gameBefore, JSON.stringify(s.training));
    check(tag + '… Coach-Reiter mit Fokus, Kopfzeile nennt Training und Eröffnung', (await tabOpen(p, 'Coach')) && (await p.evaluate(() => document.activeElement.id)) === 'panelCoach'
      && (await p.textContent('#chipSide')) === X.chip && (await p.textContent('#chipName')) === X.italian);
    const blackburne = await trapItem(p, IT[0]);
    let c = await card(p);
    check(tag + 'Karte: Name der Falle, Aufgabe, Art und Schwierigkeit', X.kicker(1, 4).test(c.text) && (await p.textContent('#trapName')) === blackburne.name[lang] && (await p.textContent('#trapAsk')) === blackburne.ask[lang]
      && (await p.$$eval('#trapCard .tag', (els) => els.map((e) => e.textContent).join('|'))) === X.tags && X.yourTurn.test(c.text) && c.type === 'avoid', c.text);
    check(tag + 'Karte: Tipp, Lösung zeigen, Überspringen, Zurück zur Partie', (await cardButtons(p)) === X.buttons, await cardButtons(p));
    check(tag + 'Karte verrät weder den verlockenden noch den richtigen Zug', !/[SN]xe5|[SN]xd4|0-0|O-O/.test(c.text) && !(await p.$('.arrows .arrow')), c.text);
    check(tag + 'Ansage nennt Falle und Aufgabe', (await announce(p)).includes(blackburne.name[lang]) && (await announce(p)).includes(blackburne.ask[lang]), await announce(p));
    check(tag + 'Brett: Stellung nach der Zugfolge aus Sicht von Weiß, letzter Zug des Gegners markiert, du kannst ziehen', !(await flipped(p)) && X.blackKnight.test(await sqLabel(p, 'd4'))
      && (await p.$$eval('.board .sq.last', (els) => els.map((e) => e.dataset.sq).sort().join())) === 'c6,d4' && !!(await p.$('.board.interactive')));
    check(tag + 'Keine Frage zum Vorausdenken in der Aufgabe', !(await p.$('#quizCard')));
    check(tag + 'Brettleiste: Zurücknehmen und Aufgeben sind gesperrt', (await p.$eval('#btnUndo', (e) => e.disabled)) && (await p.$eval('#btnResign', (e) => e.disabled)));
    await clean(p, 'Aufgabe ohne deutsche Texte');

    // --- die Zugfolge bis zur Aufgabe lässt sich nachspielen ---
    check(tag + 'Zugfolge bis zur Aufgabe steht in der Karte, der letzte Zug ist markiert', (await p.$$eval('#trapLine .mv', (els) => els.length + ':' + els.filter((e) => e.getAttribute('aria-current') === 'step').map((e) => e.textContent).join())) === (lang === 'de' ? '6:Sd4' : '6:Nd4'));
    await p.focus('#trapLine .mv:nth-of-type(2)');
    await p.keyboard.press('Enter');
    check(tag + 'Zug in der Zugfolge anwählen: Brett zeigt die Stellung, Karte bleibt, Fokus bleibt auf dem Zug', X.whiteKnight.test(await sqLabel(p, 'g1')) && X.blackPawn.test(await sqLabel(p, 'e5')) && X.backToLive.test(await text(p, '#trapCard'))
      && !(await p.$('.board.interactive')) && (await p.evaluate(() => document.activeElement.textContent)) === 'e5' && (await p.$eval('#trapLine .mv[aria-current="step"]', (e) => e.textContent)) === 'e5');
    await p.click('#navLast');
    check(tag + '… und zurück zur Aufgabe', X.blackKnight.test(await sqLabel(p, 'd4')) && !!(await p.$('.board.interactive')) && !X.backToLive.test(await text(p, '#trapCard')));
    await p.focus('#panelCoach');
    await p.keyboard.press('ArrowLeft');
    const back1 = X.empty.test(await sqLabel(p, 'd4')) && X.blackKnight.test(await sqLabel(p, 'c6'));
    await p.keyboard.press('ArrowRight');
    check(tag + 'Pfeiltasten blättern durch die Zugfolge', back1 && X.blackKnight.test(await sqLabel(p, 'd4')) && (await state(p)).training.state === 'ask');

    // --- Falle 1 (nicht hereinfallen) ---
    if (lang === 'de') {
      // Tipp, dann der verlockende Zug: Widerlegung läuft auf dem Brett, zurück zur Aufgabe, richtiger Zug
      await p.focus('#trapCard [data-act="trap-hint"]');
      await p.keyboard.press('Enter');
      check(tag + 'Tipp: Text der Falle erscheint, mit Ansage; die Schaltfläche ist verbraucht', (await p.textContent('#trapHint')) === 'Tipp: ' + blackburne.hint.de && (await announce(p)) === 'Tipp: ' + blackburne.hint.de
        && (await p.$eval('#trapCard [data-act="trap-hint"]', (e) => e.disabled)) && X.hintNote.test(await text(p, '#trapCard')), await text(p, '#trapHint'));
      s = await state(p);
      check(tag + 'Tipp allein wertet noch nichts', JSON.stringify(s.profile.traps) === '{}' && s.training.state === 'ask');
      await mv(p, 'f3', 'e5');
      await trapState(p, 'fell');
      s = await state(p);
      c = await card(p);
      check(tag + 'Verlockender Zug: Die Karte sagt es, nennt die Widerlegung und erklärt sie', X.fell.test(c.text) && (await p.textContent('#trapRefute')).includes(X.refuteLine) && (await p.textContent('#trapExplain')) === blackburne.explain.de, c.text);
      check(tag + '… mit Ansage für Vorlesehilfen', X.fell.test(await announce(p)) && (await announce(p)).includes(X.refuteLine) && (await announce(p)).includes(blackburne.explain.de), await announce(p));
      check(tag + '… der Zug wird nicht gespielt, sondern als Vorschau gezeigt; gewertet als nicht auf Anhieb', s.training.moves.length === 6 && s.training.preview >= 1 && !(await p.$('#strip[hidden]')) && (await text(p, '#strip')).includes(X.refuteTitle)
        && s.profile.traps[IT[0]].seen === 1 && s.profile.traps[IT[0]].ok === 0 && s.profile.traps[IT[0]].due <= Date.now(), JSON.stringify([s.training, s.profile.traps]));
      await p.waitForFunction(() => window.SchachCoach.state().training.preview === 8, null, { timeout: 20000 });
      check(tag + 'Die Widerlegung läuft von selbst Zug für Zug bis zum Matt', X.blackKnight.test(await sqLabel(p, 'f3')) && X.endOfLine.test(await text(p, '#strip')) && (await p.$$eval('#strip .mv', (els) => els.length)) === 8
        && (await p.$eval('#strip .mv[aria-current="step"]', (e) => e.textContent)) === 'Sf3#');
      check(tag + '… die Schaltfläche der Leiste führt zurück zur Aufgabe', (await p.$eval('#strip .strip-head .btn-primary', (e) => e.textContent)) === X.toTask);
      await p.click('#strip .strip-head .btn-primary');
      await trapState(p, 'ask');
      s = await state(p);
      check(tag + 'Zurück zur Aufgabe: Stellung wie zuvor, zweiter Anlauf', s.training.moves.length === 6 && s.training.preview === -1 && X.blackKnight.test(await sqLabel(p, 'd4')) && X.blackPawn.test(await sqLabel(p, 'e5'))
        && X.second.test(await text(p, '#trapCard')) && !!(await p.$('.board.interactive')) && (await p.evaluate(() => document.activeElement.id)) === 'panelCoach');
      await mv(p, 'f3', 'd4');
      await trapState(p, 'solved');
      c = await card(p);
      s = await state(p);
      check(tag + 'Richtiger Zug: gelöst, mit Erklärung und dem zweiten guten Zug', X.safeOk.test(c.text) && (await p.textContent('#trapExplain')) === blackburne.explain.de && X.alsoSafe.test(c.text) && s.training.moves.length === 7, c.text);
      check(tag + '… aber nicht auf Anhieb: Die Falle bleibt fällig', (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '0' && X.notFirst.test(c.text) && s.profile.traps[IT[0]].seen === 1 && s.profile.traps[IT[0]].ok === 0 && X.sayCorrect.test(await announce(p)), await announce(p));
      check(tag + '… Schaltflächen: Nächste Falle, Widerlegung zeigen, Zurück zur Partie', (await cardButtons(p)) === [X.next, X.showRefute, X.buttons.split('|')[3]].join('|'), await cardButtons(p));
      await p.click('#trapCard [data-act="trap-refute"]');
      await p.waitForFunction(() => window.SchachCoach.state().training.preview >= 1);
      await p.click('#strip .strip-head .btn:nth-of-type(2)'); // „Weiter“
      const stepped = (await state(p)).training.preview;
      await p.waitForTimeout(1500);
      check(tag + 'Widerlegung noch einmal ansehen: Wer selbst blättert, hält den Ablauf an', stepped === 2 && (await state(p)).training.preview === 2 && (await card(p)).state === 'solved');
      check(tag + '… die Leiste schließt die Vorschau, die Aufgabe bleibt gelöst', (await p.$eval('#strip .strip-head .btn-primary', (e) => e.textContent)) === X.closePreview);
      await p.click('#strip .strip-head .btn-primary');
      check(tag + '… danach steht wieder die gelöste Stellung da', (await state(p)).training.preview === -1 && X.whiteKnight.test(await sqLabel(p, 'd4')) && (await card(p)).state === 'solved');
    } else {
      // ein dritter Zug: Der Coach rechnet nach – erst ein anderer Fehler, dann ein anderer guter Zug
      await analysis(p, 'own');
      await mv(p, 'd1', 'e2');
      await trapState(p, 'wrong');
      s = await state(p);
      c = await card(p);
      check(tag + 'Dritter Zug, der die Dame einstellt: abgelehnt als anderer Fehler, mit dem Urteil des Coachs', X.otherMistake.test(c.text) && X.keyPoint.test(c.text) && X.tryAgain.test(c.text)
        && (await p.$$eval('#trapState > p', (els) => els.length)) >= 4, c.text);
      check(tag + '… der Zug wird nicht gespielt und zählt als Fehlversuch, mit Ansage', s.training.moves.length === 6 && s.profile.traps[IT[0]].seen === 1 && s.profile.traps[IT[0]].ok === 0 && X.otherMistake.test(await announce(p)) && X.tryAgain.test(await announce(p))
        && (await p.$$('.arrows .arrow-own')).length === 1, JSON.stringify(s.profile.traps));
      check(tag + '… die Karte verrät dabei die Lösung nicht', !/Nxd4|O-O/.test(c.text), c.text);
      await clean(p, 'abgelehnter Zug ohne deutsche Texte');
      // die Antwort des Gegners auf den abgelehnten Zug lässt sich auf dem Brett ansehen
      await p.click('#trapCard [data-act="trap-why"]');
      await p.waitForSelector('#strip:not([hidden])');
      check(tag + 'Abgelehnter Zug: Die berechnete Antwort lässt sich auf dem Brett zeigen', /Nxe2/.test(await text(p, '#strip')) && (await card(p)).state === 'wrong' && (await state(p)).training.moves.length === 6, await text(p, '#strip'));
      await p.click('#strip .strip-head .btn-primary');
      check(tag + '… danach steht wieder die Aufgabe da', (await state(p)).training.preview === -1 && (await card(p)).state === 'wrong' && !!(await p.$('.board.interactive')) && X.blackKnight.test(await sqLabel(p, 'd4')));
      await mv(p, 'd2', 'd3');
      await trapState(p, 'solved');
      c = await card(p);
      s = await state(p);
      check(tag + 'Dritter Zug, der gut ist: angenommen als „auch gut“ mit dem Kernpunkt der Falle', X.alsoGood.test(c.text) && X.keyWas.test(c.text) && (await p.textContent('#trapExplain')) === blackburne.explain.en && s.training.moves.length === 7 && s.training.moves[6] === 'd2d3', c.text);
      check(tag + '… nach dem Fehlversuch aber nicht auf Anhieb', (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '0' && s.profile.traps[IT[0]].seen === 1 && s.profile.traps[IT[0]].ok === 0);
      await clean(p, 'angenommener Zug ohne deutsche Texte');
    }

    // --- Falle 2 (bestrafen, zwei eigene Züge): auf Anhieb, der erste Zug mit der Tastatur ---
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', IT[1]);
    const legal = await trapItem(p, IT[1]);
    c = await card(p);
    check(tag + 'Nächste Falle: Aufgabe 2 von 4, zum Bestrafen', X.kicker(2, 4).test(c.text) && c.type === 'punish' && (await p.textContent('#trapName')) === legal.name[lang] && (await p.$$eval('#trapCard .tag', (els) => els[1].textContent)) === X.punishTag
      && (await p.evaluate(() => document.activeElement.id)) === 'panelCoach' && (await state(p)).training.moves.length === 12);
    await kbMove(p, 'c4', 'f7');
    await p.waitForSelector('#trapCard[data-state="reply"], #trapCard[data-step="2"]');
    const said = await announce(p);
    await p.waitForSelector('#trapCard[data-state="ask"][data-step="2"]', { timeout: 15000 });
    s = await state(p);
    c = await card(p);
    check(tag + 'Richtiger erster Zug (mit der Tastatur): Der Gegner antwortet von selbst, die Aufgabe geht weiter', s.training.moves.slice(12).join() === 'c4f7,e8e7' && s.training.step === 2 && X.correct1.test(c.text) && X.replied.test(c.text), c.text);
    check(tag + '… mit Ansagen für „richtig“ und für die Antwort', (X.sayRight.test(said) || X.sayReply.test(said)) && X.sayReply.test(await announce(p)), said + ' ¦ ' + (await announce(p)));
    check(tag + '… noch nichts gewertet', !(await state(p)).profile.traps[IT[1]]);
    await mv(p, 'c3', 'd5');
    await trapState(p, 'solved', IT[1]);
    s = await state(p);
    c = await card(p);
    const e1 = s.profile.traps[IT[1]];
    check(tag + 'Zweiter Zug: gelöst mit der ganzen Zugfolge und der Erklärung', X.solvedLine.test(c.text) && (await p.textContent('#trapExplain')) === legal.explain[lang] && s.training.moves.length === 15, c.text);
    check(tag + 'Auf Anhieb gelöst: gewertet, Wiederholung morgen', (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '1' && X.first.test(c.text) && e1 && e1.seen === 1 && e1.ok === 1 && e1.streak === 1
      && Math.abs(e1.due - Date.now() - DAY) < 60000, JSON.stringify(e1));
    check(tag + '… mit Ansage', X.sayFirst.test(await announce(p)) && (await announce(p)).includes(legal.explain[lang]), await announce(p));
    await clean(p, 'gelöste Falle ohne deutsche Texte');

    // --- Falle 3 (bestrafen): zwei Fehlversuche, Sprachwechsel, dann bietet der Coach den Zug an ---
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', IT[2]);
    const philidor = await trapItem(p, IT[2]), n3 = philidor.line.length;
    await mv(p, 'a2', 'a3');
    await trapState(p, 'wrong');
    s = await state(p);
    c = await card(p);
    check(tag + 'Falscher Zug: kurze, sachliche Rückmeldung, der Zug wird nicht gespielt', X.wrong.test(c.text) && X.tryAgain.test(c.text) && s.training.moves.length === n3 && X.sayWrong.test(await announce(p)) && !!(await p.$('.board.interactive')), c.text);
    check(tag + '… gewertet als nicht auf Anhieb; nach einem Fehlversuch wird noch kein Zug angeboten', s.profile.traps[IT[2]].seen === 1 && s.profile.traps[IT[2]].ok === 0 && !(await p.$('#trapCard [data-act="trap-reveal"]')));
    // Sprachwechsel mitten in der Aufgabe
    await p.evaluate((l) => window.SchachCoach.language(l), X.other);
    c = await card(p);
    s = await state(p);
    check(tag + 'Sprachwechsel mitten in der Aufgabe: Karte in der anderen Sprache, Aufgabe unverändert', X.otherKicker.test(c.text) && X.wrongOther.test(c.text) && c.state === 'wrong' && s.training.trap === IT[2] && s.training.moves.length === n3
      && (await p.textContent('#chipSide')) === TXT[X.other].chip && (await p.textContent('#trapName')) === philidor.name[X.other], c.text);
    if (lang === 'de') { const g = await germanLines(p); check(tag + '… auf Englisch ohne deutsche Texte', g.length === 0, g.slice(0, 4).join(' ¦ ')); }
    await p.evaluate((l) => window.SchachCoach.language(l), lang);
    c = await card(p);
    check(tag + '… und zurück', X.kicker(3, 4).test(c.text) && X.wrong.test(c.text) && c.state === 'wrong');
    await clean(p, 'nach dem Sprachwechsel zurück ohne deutsche Texte');
    await mv(p, 'h2', 'h3');
    await p.waitForSelector('#trapCard [data-act="trap-reveal"]');
    check(tag + 'Nach zwei Fehlversuchen bietet der Coach den Zug an', (await p.$eval('#trapCard [data-act="trap-reveal"]', (e) => e.textContent)) === X.reveal && (await state(p)).profile.traps[IT[2]].seen === 1);
    await p.click('#trapCard [data-act="trap-reveal"]');
    c = await card(p);
    check(tag + '„Zug zeigen“: Text und Pfeil nennen den Zug, gespielt wird er von dir', X.theMove.test(c.text) && X.playIt.test(c.text) && X.sayMove.test(await announce(p)) && (await p.$$('.arrows .arrow-plan')).length === 1
      && c.state === 'ask' && (await state(p)).training.moves.length === n3, c.text);
    await mv(p, 'd1', 'd5');
    await p.waitForSelector('#trapCard[data-state="ask"][data-step="2"]', { timeout: 15000 });
    await mv(p, 'c1', 'h6');
    await trapState(p, 'solved', IT[2]);
    s = await state(p);
    check(tag + 'Mit Hilfe zu Ende gespielt: gelöst, aber nicht auf Anhieb', (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '0' && s.profile.traps[IT[2]].seen === 1 && s.profile.traps[IT[2]].ok === 0 && s.training.moves.slice(n3).join() === philidor.solution.join() && philidor.solution.join() === 'd1d5,g8h6,c1h6', s.training.moves.slice(n3).join());

    // --- Falle 4: Lösung zeigen ---
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', IT[3]);
    check(tag + 'Letzte Aufgabe: „Überspringen“ schließt die Runde ab', (await p.$eval('#trapCard [data-act="trap-next"]', (e) => e.textContent)) === X.skipLast);
    await p.click('#trapCard [data-act="trap-solution"]');
    await trapState(p, 'shown');
    await p.waitForFunction(() => window.SchachCoach.state().training.preview === 3, null, { timeout: 15000 });
    s = await state(p);
    c = await card(p);
    const ungarisch = await trapItem(p, IT[3]);
    check(tag + '„Lösung zeigen“: Zugfolge im Text und auf dem Brett, mit Erklärung', X.solution.test(c.text) && (await p.textContent('#trapExplain')) === ungarisch.explain[lang] && (await text(p, '#strip')).includes(X.solutionTitle)
      && (await p.$$eval('#strip .mv', (els) => els.length)) === 3 && s.training.moves.length === ungarisch.line.length, c.text);
    check(tag + '… gewertet als nicht auf Anhieb, die Lösung lässt sich noch einmal ansehen', s.profile.traps[IT[3]].seen === 1 && s.profile.traps[IT[3]].ok === 0 && (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '0'
      && (await cardButtons(p)) === [X.finish, X.again, X.buttons.split('|')[3]].join('|'), await cardButtons(p));
    await clean(p, 'gezeigte Lösung ohne deutsche Texte');
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'done');
    t = await text(p, '#trapCard');
    check(tag + 'Runde geschafft: Auswertung nennt, was auf Anhieb gelang', X.roundDone.test(t) && X.score(1, 4).test(t) && (await p.$eval('#trapScore', (e) => e.dataset.clean + '/' + e.dataset.total)) === '1/4'
      && (await p.$eval('#trapCard [data-act="trap-more"]', (e) => e.textContent)) === X.more && (await p.$$('#trapCard .btn-primary')).length === 1, t);
    await clean(p, 'Auswertung der Runde ohne deutsche Texte');
    await p.click('#tabTrain');
    t = await text(p, '#trapsCard');
    check(tag + 'Training während der Auswertung: Stand und fällige Wiederholungen', X.info(4, 1).test(t) && X.due(3).test(t) && X.running.test(await text(p, '#panelTrain')) && !(await p.$eval('#btnTrapsDue', (e) => e.disabled)), t);

    // --- neue Runde: nur die offenen Fallen; Überspringen wertet nicht; Zurück zur Partie ---
    await p.click('#tabCoach');
    await p.click('#trapCard [data-act="trap-more"]');
    await trapState(p, 'ask', IT[0]);
    s = await state(p);
    check(tag + '„Weitere Fallen“: Die neue Runde enthält nur, was noch nicht auf Anhieb gelöst ist', s.training.queue.join() === [IT[0], IT[2], IT[3]].join() && s.training.idx === 0);
    const before = JSON.stringify(s.profile.traps);
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', IT[2]);
    s = await state(p);
    check(tag + '„Überspringen“: nächste Aufgabe, nichts gewertet', s.training.idx === 1 && JSON.stringify(s.profile.traps) === before && X.kicker(2, 3).test(await text(p, '#trapCard')));
    await p.click('#tabTrain');
    check(tag + 'Training während der Runde: Die Schaltfläche führt zurück zur Aufgabe', (await p.$eval('#btnTraps', (e) => e.textContent)) === X.resume);
    await p.click('#btnTraps');
    check(tag + '… ohne neu zu beginnen', (await tabOpen(p, 'Coach')) && (await state(p)).training.idx === 1);
    await p.click('#trapCard [data-act="train-stop"]');
    await p.waitForSelector('.board.interactive');
    s = await state(p);
    check(tag + '„Zurück zur Partie“: Die Partie steht genau so da wie vorher', s.training === null && JSON.stringify(s.game) === gameBefore && !(await p.$('#trapCard')) && (await p.textContent('#chipName')) === X.italian
      && (await p.textContent('#chipSide')) !== X.chip && !(await flipped(p)) && (await p.$$eval('.board .piece:not(.gone)', (els) => els.length)) === 32 && X.blackKnight.test(await sqLabel(p, 'c6')) && X.whiteKnight.test(await sqLabel(p, 'f3')),
      diff(gameBefore, JSON.stringify(s.game)) + ' ' + (await p.textContent('#chipSide')) + ' ' + (await p.$$eval('.board .piece:not(.gone)', (els) => els.length)));
    await play(p, 'f1c4');
    s = await state(p);
    check(tag + '… und lässt sich weiterspielen', s.game.moves.length === 6 && s.game.moves[4] === 'f1c4');
    const paused2 = s.game.moves.join(' ');

    // --- Neuladen mitten in der Aufgabe ---
    await p.click('#tabTrain');
    await p.click('#btnTraps');
    await trapState(p, 'ask', IT[0]);
    await mv(p, 'f3', 'e5'); // mitten in der gezeigten Widerlegung
    await trapState(p, 'fell');
    await reloadSaved(p);
    await p.waitForSelector('.board.interactive');
    s = await state(p);
    check(tag + 'Neuladen mitten in der Aufgabe: Die Partie ist wieder da, das Training beendet, kein Fehler', s.training === null && s.game.moves.join(' ') === paused2 && !(await p.$('#trapCard')) && !(await p.$('dialog[open]')) && s.settings.lang === lang);
    check(tag + '… der Lernstand der Fallen ist gespeichert', s.profile.traps[IT[0]].seen === 2 && s.profile.traps[IT[0]].ok === 0 && s.profile.traps[IT[1]].ok === 1 && s.profile.traps[IT[1]].streak === 1 && s.profile.traps[IT[2]].seen === 1
      && s.profile.traps[IT[3]].seen === 1 && Object.keys(s.profile.traps).length === 4 && JSON.stringify((await stored(p)).profile.traps) === JSON.stringify(s.profile.traps), JSON.stringify(s.profile.traps));

    // --- Lernpfad: drei Fallen auf Anhieb → Stufe „Fallen kennen“ ---
    await p.click('#tabTrain');
    check(tag + 'Lernpfad vor der dritten Falle: Stufe offen', (await p.$eval('#pathList [data-stage="traps"]', (e) => e.dataset.state)) === 'open' && X.info(4, 1).test(await text(p, '#trapsCard')));
    if (lang === 'de') await analysis(p, 'own'); // siehe analysis(): d3 gilt nur dem eigenen Rechenkern als „auch gut“
    await p.click('#btnTraps');
    await trapState(p, 'ask', IT[0]);
    if (lang === 'de') {
      // ein anderer guter Zug zählt wie die Lösung der Falle, auch auf Anhieb
      await mv(p, 'd2', 'd3');
      await trapState(p, 'solved', IT[0]);
      c = await card(p);
      check(tag + 'Anderer guter Zug auf Anhieb: angenommen als „auch gut“ mit dem Kernpunkt, gewertet als auf Anhieb', X.alsoGood.test(c.text) && X.keyWas.test(c.text) && (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '1', c.text);
    } else {
      await solveTrap(p, 1); // der zweite richtige Zug der Falle: die Rochade
      c = await card(p);
      check(tag + 'Zweiter richtiger Zug der Falle (Rochade): gelöst auf Anhieb, der andere wird genannt', X.castleOk.test(c.text) && X.alsoTake.test(c.text) && (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '1', c.text);
    }
    check(tag + 'Zwei Fallen auf Anhieb: noch keine Bestätigung des Lernpfads', !(await hint(p, 'trap')) && (await state(p)).profile.traps[IT[0]].ok === 1);
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', IT[2]);
    // diesmal mit Tipp: gelöst, aber nicht auf Anhieb
    await p.click('#btnHint');
    check(tag + '„Tipp“ unter dem Brett zeigt denselben Tipp', X.hint.test(await p.textContent('#trapHint')) && (await p.textContent('#trapHint')).includes((await trapItem(p, IT[2])).hint[lang]) && (await tabOpen(p, 'Coach')));
    await solveTrap(p);
    s = await state(p);
    check(tag + 'Mit Tipp gelöst zählt nicht als auf Anhieb', (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '0' && X.withHint.test(await text(p, '#trapCard')) && s.profile.traps[IT[2]].ok === 0 && s.profile.traps[IT[2]].seen === 2 && !(await hint(p, 'trap')));
    await p.click('#trapCard [data-act="trap-next"]');
    await solveTrap(p);
    s = await state(p);
    let h1 = await hint(p, 'trap');
    check(tag + 'Dritte Falle auf Anhieb: Stufe „Fallen kennen“ geschafft, die Karte bestätigt es', h1 && h1.fresh && h1.done === 1 && h1.total === 6 && X.stageDone.test(h1.text) && s.profile.traps[IT[3]].ok === 1, JSON.stringify(h1));
    check(tag + '… mit Ansage', X.sayFirst.test(await announce(p)) && X.stageDone.test(await announce(p)), await announce(p));
    await clean(p, 'Bestätigung des Lernpfads ohne deutsche Texte');
    await p.click('#tabTrain');
    t = await text(p, '#pathList [data-stage="traps"]');
    check(tag + 'Training: Stufe als geschafft markiert, mit Stand', (await p.$eval('#pathList [data-stage="traps"]', (e) => e.dataset.state)) === 'done' && X.stageDetail.test(t) && X.info(4, 3).test(await text(p, '#trapsCard')), t);

    // --- fällige Wiederholungen über „Alle fälligen Fallen“ ---
    t = await text(p, '#trapsCard');
    check(tag + 'Eine Falle steht noch zur Wiederholung an', X.due(1).test(t) && (await p.$eval('#trapsCard', (e) => e.dataset.due)) === '1', t);
    await p.click('#tabCoach');
    await p.click('#trapCard [data-act="trap-next"]'); // Runde abschließen
    await trapState(p, 'done');
    check(tag + 'Auswertung der zweiten Runde', X.score(2, 3).test(await text(p, '#trapCard')));
    await p.click('#trapCard [data-act="train-back"]');
    await p.waitForSelector('.board.interactive');
    await p.click('#tabTrain');
    await p.click('#btnTrapsDue');
    await trapState(p, 'ask', IT[2]);
    s = await state(p);
    check(tag + '„Alle fälligen Fallen“ startet eine Runde nur mit dem, was ansteht', s.training.queue.join() === IT[2] && X.kicker(1, 1).test(await text(p, '#trapCard')));
    await solveTrap(p);
    check(tag + '… einzige Aufgabe: Die Schaltfläche schließt die Runde ab', (await p.$eval('#trapCard [data-act="trap-next"]', (e) => e.textContent)) === X.finish);
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'done');
    t = await text(p, '#trapCard');
    check(tag + '… danach steht nichts mehr an', X.score(1, 1).test(t) && !(await p.$('#trapCard [data-act="trap-more"]')), t);
    await p.click('#trapCard [data-act="train-back"]');
    await p.waitForSelector('.board.interactive');
    await p.click('#tabTrain');
    t = await text(p, '#trapsCard');
    check(tag + 'Alles auf Anhieb gelöst, nichts fällig', X.info(4, 4).test(t) && X.noneDue.test(t) && (await p.$eval('#btnTrapsDue', (e) => e.disabled)));
    await p.click('#btnTraps');
    await p.waitForSelector('#trapCard');
    s = await state(p);
    check(tag + '„Fallen üben“ ohne offene und fällige Fallen: Die ganze Sammlung der Eröffnung wird wiederholt', s.training.queue.join() === IT.join());
    await p.click('#trapCard [data-act="train-stop"]');
    s = await state(p);
    check(tag + 'Am Ende: Partie unverändert, Lernstand vollständig', s.training === null && s.game.moves.join(' ') === paused2 && IT.every((id) => s.profile.traps[id].ok >= 1));
    check(tag + '1280 px: nichts ragt seitlich hinaus', (await overflow(p)) === 0);
    await p.context().close();

    // =====================================================================================================
    // (B) Telefon (390 px): fällige Fallen beider Farben, Umwandlungen in den Widerlegungen, nichts ragt hinaus
    // =====================================================================================================
    const dueProfile = { v: 1, games: [], bank: [], drills: {}, traps: {
      'sizilianisch-bauer-e4': { seen: 1, ok: 1, streak: 1, t: T0 - 2 * DAY, due: T0 - DAY }, // fällig, mit Schwarz
      'italienisch-legal': { seen: 2, ok: 2, streak: 2, t: T0 - 5 * DAY, due: T0 - 1000 }, // fällig, mit Weiß
      'spanisch-tarrasch': { seen: 1, ok: 1, streak: 1, t: T0, due: T0 + DAY }, // erst morgen
      'caro-kann-matt-d6': { seen: 4, ok: 4, streak: 4, t: T0 - 30 * DAY, due: 0 }, // gelernt
      'gibt-es-nicht': { seen: 1, ok: 1, streak: 1, t: T0 - DAY, due: T0 - DAY }, // unbekannt: fällt weg
    } };
    p = await mk({ locale: X.locale, viewport: { width: 390, height: 844 }, touch: true, dark: lang === 'de',
      store: { v: 1, settings: Object.assign({ lang }, SETTINGS, { openingId: 'koenigsgambit', theme: lang === 'de' ? 'dark' : 'light', predict: 'off' }), profile: dueProfile } });
    await p.waitForSelector('.board.interactive');
    await p.click('#tabTrain');
    s = await state(p);
    t = await text(p, '#trapsCard');
    check(tag + '390 px: gespeicherter Lernstand – zwei Fallen fällig, Unbekanntes entfernt', Object.keys(s.profile.traps).length === 4 && !s.profile.traps['gibt-es-nicht'] && X.due(2).test(t) && X.info(4, 0).test(t), t);
    check(tag + '390 px: Abschnitt „Fallen“ passt in die Breite', (await overflow(p)) === 0 && (await inside(p, '#trapsCard, #trapsCard p, #trapsCard button')));
    await p.click('#btnTrapsDue');
    await trapState(p, 'ask', 'sizilianisch-bauer-e4');
    s = await state(p);
    check(tag + '390 px: fällige Fallen über alle Eröffnungen, die mit weniger Lösungen zuerst', s.training.queue.join() === 'sizilianisch-bauer-e4,italienisch-legal');
    check(tag + '390 px: Falle mit Schwarz – Brett aus Sicht von Schwarz, Kopfzeile nennt ihre Eröffnung', (await flipped(p)) && (await p.textContent('#chipName')) === X.sicilian && (await p.$$eval('#trapCard .tag', (els) => els[0].textContent)) === X.sicilian);
    check(tag + '390 px: Aufgabe passt in die Breite', (await overflow(p)) === 0 && (await inside(p, '#trapCard, #trapCard p, #trapCard button, #trapCard .tag, #trapCard .mv')));
    check(tag + '390 px: Name der Falle und Aufgabe sind ohne Rollen zu sehen', await p.evaluate(() => {
      const panel = document.getElementById('panelCoach').getBoundingClientRect();
      return ['trapName', 'trapAsk'].every((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= panel.top - 1 && r.bottom <= Math.min(panel.bottom, window.innerHeight) + 1; });
    }));
    await solveTrap(p);
    s = await state(p);
    const e2 = s.profile.traps['sizilianisch-bauer-e4'];
    check(tag + '390 px: Wiederholung auf Anhieb gelöst → nächste in vier Tagen', e2.seen === 2 && e2.ok === 2 && e2.streak === 2 && Math.abs(e2.due - Date.now() - 4 * DAY) < 60000, JSON.stringify(e2));
    check(tag + '390 px: gelöste Aufgabe passt in die Breite', (await overflow(p)) === 0 && (await inside(p, '#trapCard, #trapCard p, #trapCard button, #trapCard .mv')));
    await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', 'italienisch-legal');
    check(tag + '390 px: nächste Falle mit Weiß – Brett wieder aus Sicht von Weiß', !(await flipped(p)) && (await p.textContent('#chipName')) === X.italian);
    await solveTrap(p);
    const e3 = (await state(p)).profile.traps['italienisch-legal'];
    check(tag + '390 px: dritte Lösung in Folge → nächste Wiederholung in zwölf Tagen', e3.streak === 3 && e3.ok === 3 && Math.abs(e3.due - Date.now() - 12 * DAY) < 60000, JSON.stringify(e3));
    await p.click('#trapCard [data-act="train-stop"]');
    await p.waitForSelector('.board.interactive');

    // Umwandlung in der Widerlegung: Königsgambit (Dame auf h1)
    const kg = await trapsOf(p, 'koenigsgambit');
    await p.click('#tabTrain');
    await p.click('#btnTraps');
    await p.waitForSelector('#trapCard');
    s = await state(p);
    check(tag + '390 px: Runde der gewählten Eröffnung, leichte Fallen zuerst', s.training.queue.length === 4 && s.training.queue.slice().sort().join() === kg.slice().sort().join() && s.training.queue[0] === 'koenigsgambit-lc5' && s.training.queue[3] === 'koenigsgambit-falkbeer', s.training.queue.join());
    while ((await state(p)).training.trap !== 'koenigsgambit-g3') await p.click('#trapCard [data-act="trap-next"]');
    await trapState(p, 'ask', 'koenigsgambit-g3');
    const g3 = await trapItem(p, 'koenigsgambit-g3');
    await mv(p, g3.tempting.slice(0, 2), g3.tempting.slice(2, 4));
    await trapState(p, 'fell');
    check(tag + '390 px: gezeigte Widerlegung mit Leiste passt in die Breite', (await overflow(p)) === 0 && (await inside(p, '#trapCard, #trapCard p, #trapCard button')) && (await p.$eval('#strip', (e) => e.scrollWidth <= e.clientWidth + 1)));
    await p.waitForFunction((n) => window.SchachCoach.state().training.preview === n, 1 + g3.refute.length, { timeout: 20000 });
    check(tag + 'Widerlegung mit Umwandlung: Der Bauer wird auf h1 zur Dame', g3.refute[g3.refute.length - 1] === 'g2h1q' && X.blackQueen.test(await sqLabel(p, 'h1')) && X.empty.test(await sqLabel(p, 'g2'))
      && (await p.$$eval('.board .piece', (els) => els.filter((e) => !e.classList.contains('gone')).length)) === (await p.$$eval('.board .sq', (els) => els.filter((e) => !/leer|empty/.test(e.getAttribute('aria-label'))).length)), await sqLabel(p, 'h1'));
    await p.click('#trapCard [data-act="trap-retry"]');
    await trapState(p, 'ask');
    check(tag + '… „Noch einmal versuchen“ führt zurück zur Aufgabe', X.whitePawn.test(await sqLabel(p, 'g2')) && !X.blackQueen.test(await sqLabel(p, 'h1')) && (await state(p)).training.preview === -1 && X.second.test(await text(p, '#trapCard')));
    await p.click('#trapCard [data-act="train-stop"]');
    await p.waitForSelector('.board.interactive');

    // Unterverwandlung in der Widerlegung: Albins Gegengambit (Springer auf g1), Start über den Strategie-Reiter
    await p.click('#tabTrain');
    await p.selectOption('#trainOpening', 'damengambit');
    check(tag + '390 px: Eröffnungswahl gilt auch für die Fallen', (await p.$eval('#trapsCard', (e) => e.dataset.op + '/' + e.dataset.total)) === 'damengambit/5');
    await p.click('#btnTraps');
    await p.waitForSelector('#trapCard');
    while ((await state(p)).training.trap !== 'damengambit-albin-lasker') await p.click('#trapCard [data-act="trap-next"]');
    const al = await trapItem(p, 'damengambit-albin-lasker');
    await asking(p);
    await mv(p, al.tempting.slice(0, 2), al.tempting.slice(2, 4));
    await trapState(p, 'fell');
    // mit „Weiter“ in der Leiste von Hand bis zum Ende
    for (let i = 0; i < al.refute.length; i++) await p.click('#strip .strip-head .btn:nth-of-type(2)');
    await p.waitForTimeout(1300);
    check(tag + 'Widerlegung mit Unterverwandlung: von Hand durchgeblättert, der Bauer wird auf g1 zum Springer', al.refute[al.refute.length - 1] === 'f2g1n' && (await state(p)).training.preview === 1 + al.refute.length
      && X.blackKnight.test(await sqLabel(p, 'g1')) && X.empty.test(await sqLabel(p, 'f2')), await sqLabel(p, 'g1'));
    await p.click('#trapCard [data-act="train-stop"]');
    await p.waitForSelector('.board.interactive');
    check(tag + '390 px: zurück in der Partie, nichts ragt hinaus', (await state(p)).training === null && (await overflow(p)) === 0);
    await p.context().close();

    // =====================================================================================================
    // (C) Laufende Partie: Die Falle wird erkannt – hineingetappt (über die Buchvariante der Schottischen Partie)
    // =====================================================================================================
    const SC4 = 'schottisch-springer-d4';
    p = await mk({ locale: X.locale, fixRandom: true, store: { v: 1, settings: Object.assign({ lang }, SETTINGS, { openingId: 'schottisch', predict: 'off' }), profile: { v: 1, games: [], bank: [], drills: {} } } });
    await p.waitForSelector('.board.interactive');
    const sc = await trapItem(p, SC4);
    check(tag + 'Partie: vor der Falle kein Warnhinweis', !(await p.$('[data-note="trap-warn"]')));
    for (const uci of sc.line.filter((u, i) => i % 2 === 0)) await play(p, uci);
    s = await state(p);
    check(tag + 'Partie: Mit den Buchzügen steht die Aufgabenstellung der Falle auf dem Brett', s.game.moves.join() === sc.line.join() && s.training === null, s.game.moves.join(' '));
    await p.waitForSelector('[data-note="trap-warn"]');
    t = await text(p, '#panelCoach');
    const tempt = await p.evaluate(([line, u]) => { const pos = SC.Chess.replay(SC.Chess.START_FEN, line); return SC.Chess.sanDe(pos.san(pos.moveFromUci(u))); }, [sc.line, sc.tempting]);
    check(tag + 'Modus „Begleiten“: Warnhinweis in der Plankarte, ohne Zug und ohne Namen der Falle', (await p.textContent('[data-note="trap-warn"]')) === X.warn && !X.warn.includes(tempt) && !t.includes(sc.name[lang]) && !(await p.$('[data-note="trap"]')), t);
    const cands = await p.$$eval('#panelCoach .cand', (els) => els.map((e) => e.textContent));
    check(tag + '… der Coach empfiehlt den verlockenden Zug nicht', cands.length >= 1 && !cands.some((x) => x.startsWith(tempt)), cands.join(' ¦ '));
    await clean(p, 'Warnhinweis ohne deutsche Texte');
    await mv(p, sc.tempting.slice(0, 2), sc.tempting.slice(2, 4));
    await p.waitForFunction((n) => window.SchachCoach.state().game.moves.length >= n + 2, sc.line.length, { timeout: 30000 });
    const saidLive = await announce(p);
    await p.waitForSelector('.board.interactive', { timeout: 30000 });
    s = await state(p);
    check(tag + 'Hineingetappt: Der Coach nennt die Falle nach dem Zug', (await p.$eval('[data-note="trap"]', (e) => e.dataset.kind + '|' + e.dataset.trap + '|' + e.querySelector('p').textContent)) === `fell|${SC4}|${X.fellNote(sc.name[lang])}`,
      await text(p, '[data-note="trap"]'));
    check(tag + '… auch in der Ansage', saidLive.includes(X.fellNote(sc.name[lang])), saidLive);
    check(tag + '… die Falle ist an der Partie vermerkt und im Training sofort fällig', JSON.stringify(s.game.traps) === JSON.stringify([{ ply: sc.line.length, id: SC4, kind: 'fell' }]) && s.profile.traps[SC4] && s.profile.traps[SC4].seen === 0
      && s.profile.traps[SC4].ok === 0 && s.profile.traps[SC4].due <= Date.now(), JSON.stringify([s.game.traps, s.profile.traps]));
    await p.waitForFunction((n) => { const fb = window.SchachCoach.state().game.fb[n]; return fb && !fb.pending; }, sc.line.length, { timeout: 30000 });
    const clash = await p.$('[data-note="trap-clash"]'), verdict = (await state(p)).game.fb[sc.line.length].quality;
    check(tag + '… hält die kurze Berechnung den Zug für gut, sagt der Hinweis das offen dazu (sonst nicht)', !!clash === ['book', 'best', 'good'].includes(verdict), verdict);
    await clean(p, 'Hinweis auf die Falle ohne deutsche Texte');
    await p.click('#tabTrain');
    await p.selectOption('#trainOpening', 'schottisch');
    t = await text(p, '#trapsCard');
    check(tag + 'Training: Die Falle steht zur Wiederholung an', X.due(1).test(t) && !(await p.$eval('#btnTrapsDue', (e) => e.disabled)), t);
    // Neuladen: Vermerk und Hinweis bleiben
    await reloadSaved(p);
    await p.waitForSelector('.board.interactive');
    await p.evaluate(() => { Math.random = () => 0; });
    s = await state(p);
    await p.click('#navPrev');
    check(tag + 'Neuladen: Vermerk bleibt, der Hinweis steht beim Zug', JSON.stringify(s.game.traps) === JSON.stringify([{ ply: sc.line.length, id: SC4, kind: 'fell' }]) && (await p.$eval('[data-note="trap"] p', (e) => e.textContent)) === X.fellNote(sc.name[lang]));
    // direkt aus dem Hinweis üben
    check(tag + 'Der Hinweis bietet an, die Falle gleich zu üben', (await p.$eval('[data-note="trap"] [data-act="trap-practice"]', (e) => e.textContent)) === X.practiceNow);
    const liveMoves = s.game.moves.join(' ');
    await p.click('[data-note="trap"] [data-act="trap-practice"]');
    await trapState(p, 'ask', SC4);
    s = await state(p);
    check(tag + '… das startet genau diese Falle und unterbricht die Partie', s.training.queue.join() === SC4 && s.game.moves.join(' ') === liveMoves && X.kicker(1, 1).test(await text(p, '#trapCard')) && (await p.textContent('#trapName')) === sc.name[lang]);
    await solveTrap(p);
    s = await state(p);
    check(tag + '… auf Anhieb gelöst: nicht mehr fällig', s.profile.traps[SC4].seen === 1 && s.profile.traps[SC4].ok === 1 && s.profile.traps[SC4].due > Date.now());
    await p.click('#trapCard [data-act="train-stop"]');
    await p.waitForSelector('.board.interactive');
    check(tag + '… zurück in der Partie', (await state(p)).training === null && (await state(p)).game.moves.join(' ') === liveMoves);
    // Partieende: Liste der Fallen dieser Partie
    await p.click('#btnResign'); await p.waitForSelector('#dlgConfirm[open]');
    await p.click('#dlgConfirm button[type="submit"]');
    await p.waitForFunction(() => !!window.SchachCoach.state().game.result);
    t = await text(p, '#overTraps');
    check(tag + 'Nach der Partie: Liste der Fallen dieser Partie mit Zug, Name und Ausgang', X.overTitle.test(t) && t.includes(sc.name[lang]) && X.overFell.test(t) && new RegExp(`6\\. ${tempt.replace('+', '\\+')}`).test(t)
      && (await p.$$eval('#overTraps li', (els) => els.length + ':' + els[0].dataset.kind)) === '1:fell' && !!(await p.$('#overTraps [data-act="trap-practice"]')), t);
    await clean(p, 'Karte nach der Partie ohne deutsche Texte');
    s = await state(p);
    check(tag + 'Die Partie mit der Falle ist gewertet wie jede andere', s.profile.games.length === 1 && s.profile.games[0].op === 'schottisch');
    await p.context().close();

    // =====================================================================================================
    // (D) Laufende Partie: Widerlegung gefunden (gespeicherte Partie in der Aufgabenstellung des Seekadettenmatts)
    // =====================================================================================================
    p = await mk({ locale: X.locale });
    const legalLine = (await trapItem(p, IT[1])).line, legalName = (await trapItem(p, IT[1])).name[lang];
    await p.context().close();
    p = await mk({ locale: X.locale, store: { v: 1, settings: Object.assign({ lang }, SETTINGS, { predict: 'off' }), profile: { v: 1, games: [], bank: [], drills: {} },
      game: { moves: legalLine, userSide: 0, openingId: 'italienisch', level: 2, loyalty: 'high' } } });
    await p.waitForSelector('.board.interactive');
    check(tag + 'Falle zum Bestrafen: kein Warnhinweis vor dem Zug (auch nicht in „Begleiten“)', !(await p.$('[data-note="trap-warn"]')) && (await state(p)).game.moves.length === 12);
    await play(p, 'c4f7');
    check(tag + 'Widerlegung gefunden: Der Coach sagt es nach dem Zug', (await p.$eval('[data-note="trap"]', (e) => e.dataset.kind + '|' + e.querySelector('p').textContent)) === `found|${X.foundNote(legalName)}` && !(await p.$('[data-note="trap"] button')),
      await text(p, '[data-note="trap"]'));
    s = await state(p);
    check(tag + '… vermerkt an der Partie, aber ohne Eintrag im Training', JSON.stringify(s.game.traps) === JSON.stringify([{ ply: 12, id: IT[1], kind: 'found' }]) && !s.profile.traps[IT[1]] && s.game.moves[13] === 'e8e7');
    await mv(p, 'c3', 'd5');
    await p.waitForFunction(() => !!window.SchachCoach.state().game.result, null, { timeout: 15000 });
    t = await text(p, '#overTraps');
    check(tag + 'Matt gesetzt: Die Karte nach der Partie nennt die Falle', X.overTitle.test(t) && t.includes(legalName) && X.overFound.test(t), t);
    await p.context().close();

    // =====================================================================================================
    // (E) Laufende Partie: Zugumstellung, andere Coaching-Stufe, Zurücknehmen, ausgewichen
    // =====================================================================================================
    p = await mk({ locale: X.locale, store: { v: 1, settings: Object.assign({ lang }, SETTINGS, { coach: 'errors', predict: 'off' }), profile: { v: 1, games: [], bank: [], drills: {} },
      // dieselbe Stellung wie in der Blackburne-Falle, aber über 2. Lc4 und 3. Sf3 erreicht; dazu ein gefälschter Vermerk
      game: { moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'g1f3', 'c6d4'], userSide: 0, openingId: 'italienisch', level: 2, loyalty: 'high',
        traps: [{ ply: 2, id: IT[0], kind: 'fell' }, { ply: 99, id: IT[0], kind: 'fell' }, { ply: 2, id: 'gibt-es-nicht', kind: 'fell' }, { ply: 4, id: IT[1], kind: '<b>' }, 'x', null] } } });
    await p.waitForSelector('.board.interactive');
    s = await state(p);
    check(tag + 'Gespeicherte Vermerke werden geprüft: nur bekannte Fallen, gültige Halbzüge und Arten', JSON.stringify(s.game.traps) === JSON.stringify([{ ply: 2, id: IT[0], kind: 'fell' }]), JSON.stringify(s.game.traps));
    await p.waitForTimeout(1500);
    check(tag + 'Modus „Nur Fehler“: kein Warnhinweis vor dem Zug', !(await p.$('[data-note="trap-warn"]')));
    await play(p, 'f3e5');
    s = await state(p);
    check(tag + 'Zugumstellung: Die Falle wird an der Stellung erkannt, nicht an der Zugfolge', s.game.traps.some((x) => x.ply === 6 && x.id === IT[0] && x.kind === 'fell') && s.profile.traps[IT[0]] && s.profile.traps[IT[0]].due <= Date.now()
      && (await p.$eval('[data-note="trap"] p', (e) => e.textContent)) === X.fellNote(blackburne.name[lang]), JSON.stringify(s.game.traps));
    await p.click('#btnUndo');
    await p.waitForFunction(() => window.SchachCoach.state().game.moves.length === 6 && !!document.querySelector('.board.interactive'));
    s = await state(p);
    check(tag + 'Zug zurück: Der Vermerk an der Partie fällt weg, die Falle bleibt im Training fällig', !s.game.traps.some((x) => x.ply >= 6) && s.profile.traps[IT[0]].due <= Date.now() && !(await p.$('[data-note="trap"][data-kind="fell"]')));
    await play(p, 'f3d4');
    s = await state(p);
    check(tag + 'Richtiger Zug in der Aufgabenstellung: Der Coach lobt, dass du nicht hineingetappt bist', s.game.traps.some((x) => x.ply === 6 && x.kind === 'avoided')
      && (await p.$eval('[data-note="trap"]', (e) => e.dataset.kind + '|' + e.querySelector('p').textContent)) === `avoided|${X.avoidedNote(blackburne.name[lang])}`, JSON.stringify(s.game.traps));
    await clean(p, 'Partie mit erkannter Falle ohne deutsche Texte');
    await p.context().close();

    // Falle, deren verlockenden Zug die kurze eigene Berechnung oft für gut hält (Skandinavisch, mit Schwarz): Der Hinweis
    // des Coachs darf dem Urteil nicht stumm widersprechen
    const SK = 'skandinavisch-bauer-c2';
    p = await mk({ locale: X.locale });
    const sk = await trapItem(p, SK);
    await p.context().close();
    p = await mk({ locale: X.locale, store: { v: 1, settings: Object.assign({ lang }, SETTINGS, { side: 'b', openingId: 'skandinavisch', predict: 'off' }), profile: { v: 1, games: [], bank: [], drills: {} },
      game: { moves: sk.line, userSide: 1, openingId: 'skandinavisch', level: 2, loyalty: 'high', flipped: true } } });
    await p.waitForSelector('.board.interactive');
    await p.waitForSelector('[data-note="trap-warn"]');
    await p.waitForFunction((n) => { const tn = window.SchachCoach.state().game.turns[n]; return tn && tn.plan && tn.plan.source !== 'pending'; }, sk.line.length, { timeout: 30000 });
    const skTempt = await p.evaluate(([line, u]) => { const pos = SC.Chess.replay(SC.Chess.START_FEN, line); return SC.Chess.sanDe(pos.san(pos.moveFromUci(u))); }, [sk.line, sk.tempting]);
    const skCands = await p.$$eval('#panelCoach .cand', (els) => els.map((e) => e.textContent));
    check(tag + 'Partie mit Schwarz in der Aufgabenstellung: Warnhinweis, und der Plan empfiehlt den verlockenden Zug nicht', skCands.length >= 1 && !skCands.some((x) => x.startsWith(skTempt)), skTempt + ' ¦ ' + skCands.join(' ¦ '));
    await play(p, sk.tempting);
    await p.waitForFunction((n) => { const fb = window.SchachCoach.state().game.fb[n]; return fb && !fb.pending; }, sk.line.length, { timeout: 30000 });
    const skVerdict = (await state(p)).game.fb[sk.line.length].quality, skClash = await p.$('[data-note="trap-clash"]');
    check(tag + 'Hineingetappt mit Schwarz: Hinweis auf die Falle', (await p.$eval('[data-note="trap"] p', (e) => e.textContent)) === X.fellNote(sk.name[lang]) && (await state(p)).profile.traps[SK].due <= Date.now());
    check(tag + '… hält die Berechnung den Zug für gut, nennt der Hinweis die bekannte Widerlegung (sonst nicht)', !!skClash === ['book', 'best', 'good'].includes(skVerdict)
      && (!skClash || (await p.textContent('[data-note="trap-clash"]')).includes(await p.evaluate(([line, ucis]) => SC.Coach.lineText(line.length, SC.Coach.sansOfLine(SC.Chess.replay(SC.Chess.START_FEN, line), ucis)), [sk.line, [sk.tempting].concat(sk.refute)]))),
      skVerdict + (skClash ? ' ¦ ' + (await p.textContent('[data-note="trap-clash"]')) : ''));
    await clean(p, 'Hinweis mit Widerlegung ohne deutsche Texte');
    // Freies Spiel: alle Fallen der Sammlung
    await p.click('#btnNew');
    if (await p.$('#dlgConfirm[open]')) await p.click('#dlgConfirm button[type="submit"]');
    await p.waitForSelector('#dlgSetup[open]');
    await p.check('#setupOpening-frei', { force: true });
    await p.click('#setupStart');
    await p.waitForFunction(() => window.SchachCoach.state().game.openingId === 'frei' && !!document.querySelector('.board.interactive'));
    await p.click('#tabPlan');
    check(tag + 'Freies Spiel: Der Strategie-Reiter bietet die ganze Sammlung an', X.planAll.test((await text(p, '#planTraps')).trim()), await text(p, '#planTraps'));
    await p.click('#planTraps [data-act="plan-traps"]');
    await p.waitForSelector('#trapCard');
    s = await state(p);
    const levels = await p.evaluate((ids) => ids.map((id) => SC_TRAPS.find((x) => x.id === id).level), s.training.queue);
    check(tag + '… eine Runde mit acht Fallen quer durch die Eröffnungen, leichte zuerst', s.training.queue.length === 8 && levels.every((l) => l === 1) && new Set(s.training.queue.map((id) => id.split('-')[0])).size > 2
      && (await tabOpen(p, 'Coach')), s.training.queue.join(' '));
    await p.click('#trapCard [data-act="train-stop"]');
    await p.context().close();
  }

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 4).join(' | '));
  await b.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
