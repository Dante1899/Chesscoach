// Endspiel-Grundlagen im Browser, einmal ganz auf Deutsch und einmal ganz auf Englisch: Abschnitt im Reiter „Training“,
// Einführung, Aufgaben lösen (beste Züge aus der Endspieltabelle), Patt, Figurverlust, aufgebrauchte Züge, Tipps in drei
// Stufen mit Markierungen auf dem Brett, Quadratregel in beiden Rollen, Aufgaben mit Schwarz am Zug, Treppenmatt, Zug
// zurück, Zurück zur Partie, Neuladen und Sprachwechsel mitten in der Aufgabe, Betrieb ohne Web Worker, Hinweis nach
// einer Partie, Empfehlung beim ersten Start, Hilfe, Telefonansicht.
// Die Urteile stammen aus exakten Endspieltabellen und hängen nicht von der Rechenzeit ab. Damit die Aufgaben feststehen,
// gibt der Test den Startwert vor (Math.random liefert auf Wunsch einen festen Wert).
// Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
const path = require('path');
const GAMES = require(path.join(__dirname, 'fixtures', 'endgame-games.json'));
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + String(info).replace(/\s+/g, ' ').slice(0, 260) : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
const tr = async (p) => (await state(p)).training;
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Légal/g;
const GERMAN = /[äöüßÄÖÜ„]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie|Lernpfad|Schritt|Schritte|geschafft|Weiter|Aufgabe|Aufgaben|Lektion|Endspiel|Matt|Patt|Quadrat|Wertung|gelöst|Starten|Wiederholen|Merksätze|noch|Kasten|Treppe)\b/;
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
const T0 = Date.now();
const SETTINGS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', predict: 'off', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, onboarded: true };
/** Laufende Partie, die während der Lektionen gesichert bleibt: Weiß (der Lernende) ist am Zug. */
const RUNNING = ['e2e4', 'e7e5', 'g1f3', 'b8c6'];
const LESSONS = ['ladder', 'queen', 'rook', 'square', 'pawn', 'draw'];
// Startwerte mit bekannten Eigenschaften (nachgerechnet mit web/js/endgames.js)
const SEED = 104729, SEED_EDGE = 523645, SEED_DRAW = 209458;

// Texte der Oberfläche, die die Prüfungen erwarten – je Sprache
const TXT = {
  de: {
    locale: 'de-DE', other: 'en', name: 'Endspiel-Grundlagen',
    titles: ['Treppenmatt', 'Matt mit der Dame', 'Matt mit dem Turm', 'Quadratregel', 'Bauer zur Dame führen', 'Remis halten'],
    sectionInfo: (k) => new RegExp(`${k} von 30 Aufgaben gelöst\\.`), sectionLead: /6 kurze Lektionen für das Ende der Partie/, start: 'Starten', cont: 'Weiter', repeat: 'Wiederholen', resume: 'Weiter üben',
    solvedOf: (k) => (k >= 5 ? 'Alle 5 Aufgaben gelöst' : `${k} von 5 Aufgaben gelöst`), best: (n) => `beste Wertung ${n} von 100`, levels: ['Für Einsteiger', 'Mittel', 'Anspruchsvoll'],
    rookGoal: 'Setze mit König und Turm den blanken König matt.', running: /Du übst gerade: Endspiel-Grundlagen – Matt mit dem Turm\./,
    introKicker: /Endspiel-Grundlagen · Lektion 3 von 6/i, introText: /Der Turm sperrt den König in einen Kasten/, demo: /Auf dem Brett: Die Könige stehen sich auf d4 und d6 gegenüber\. .*Turmschach auf h6 \(Pfeil\)/,
    startStep: (n) => `Aufgabe ${n} starten`, repeatFirst: 'Aufgabe 1 wiederholen', back: 'Zurück zur Partie', stepStates: ['Als Nächstes', 'Noch gesperrt', 'Gelöst', 'Läuft gerade'],
    kicker: (n) => new RegExp(`Endspiel-Grundlagen · Aufgabe ${n} von 5`, 'i'), edge: 'Der König steht schon am Rand', box: 'Kleiner Kasten',
    task: (b, o) => `Setze matt. Du hast ${b} Züge Zeit – es geht in ${o}.`, white: 'Du spielst Weiß', black: 'Du spielst Schwarz', left: (n) => `noch ${n} ${n === 1 ? 'Zug' : 'Züge'}`, played: (n) => `${n} ${n === 1 ? 'Zug' : 'Züge'} gespielt`,
    go: /Zieh auf dem Brett\./, sayStart: /^Aufgabe 1 von 5: Der König steht schon am Rand\. Du spielst Weiß\. Setze matt\./,
    bestMate2: 'Bester Zug: Matt in 2.', bestLabel: /Bester Zug\s*!/, replied: (side, mv) => `${side} hat ${mv} geantwortet. Du bist am Zug.`, sayReply: (side, san) => `${side} antwortet ${san}.`,
    sideW: 'Weiß', sideB: 'Schwarz', rookLine: '1. Kc6 Ka7 2. Tg8 Ka6', rookLineOther: '1. Kc6 Ka7 2. Rg8 Ka6', rookMove: '2. Tg8', mateNext: 'Bester Zug: Jetzt ist es Matt im nächsten Zug.',
    hintBtn: ['Tipp', 'Welche Figur?', 'Zug zeigen'], hint1: /^Tipp: Es gibt ein Matt in einem Zug: Such das Schach, nach dem der schwarze König kein Feld mehr hat\./, hint2: 'Zieh den Turm von g8.', hint3: 'Spiel Ta8#.',
    markFrom: 'Das Feld g8 ist markiert.', markArrow: 'Der Pfeil zeigt den Zug.', sayHint: /^Tipp: /,
    solved: 'Aufgabe gelöst', mateText: 'Matt – Aufgabe gelöst!', mateVerdict: /Matt! Der schwarze König steht im Schach und hat kein Feld mehr\./,
    score: (s, u, o) => new RegExp(`Wertung: ${s} von 100\\. Du hast ${u} Züge gebraucht, möglich waren ${o}\\.`), withHint: /Gelöst mit Tipp\./, undoCounts: /1 zurückgenommener Zug zählt mit\./,
    progress: (k, n) => new RegExp(`${k} von 5 Aufgaben dieser Lektion gelöst\\.${n ? ` Aufgabe ${n} ist jetzt offen\\.` : ''}`),
    doneButtons: 'Nächste Aufgabe|Noch einmal|Alle Aufgaben|Zurück zur Partie', failButtons: 'Noch einmal|Zug zurück|Alle Aufgaben|Zurück zur Partie', playButtons: 'Tipp|Zug zurück|Merksätze|Zurück zur Partie',
    undone: 'Zug zurückgenommen. Du bist am Zug.', failed: 'Noch nicht geschafft',
    stalemate: /Patt! Der schwarze König hat kein Feld mehr und steht nicht im Schach – das ist nur remis\./, stalemateText: 'Patt – nur remis. Versuch es noch einmal.', blunder: /Grober Fehler/,
    hung: /Der Turm steht ungedeckt neben dem schwarzen König: Er schlägt/, pieceText: 'Die Figur ist verloren – damit ist der Gewinn weg. Versuch es noch einmal.', takes: 'Kxh7',
    budgetText: 'Die Züge sind aufgebraucht. Versuch es noch einmal – denk an die Methode.', slow: /Dauert länger/, slowText: /Das dauert länger: Matt erst in \d+ Zügen statt in \d+\./,
    catchTask: 'Du bist am Zug. Hol den Bauern ein, bevor er sich umwandelt.', firstBlack: '1… Ke7', replyWhite: '2. a5', squareKept: 'Richtig: Dein König steht im Quadrat des Bauern – du holst ihn ein.',
    squareHint: /^Tipp: Zähl das Quadrat des Bauern und tritt hinein\./, squareMarks: 'Getönt ist das Quadrat des Bauern: von a4 bis e8.', captured: 'Der Bauer ist geschlagen: remis – Aufgabe gelöst!',
    plainScore: /^Wertung: 100 von 100\.$/, squareLeft: /Dein König steht nicht im Quadrat: Der Bauer läuft durch, du kommst einen Zug zu spät\. Richtig war Ke7\./, lostText: 'Jetzt kommt der Bauer durch – die Stellung ist verloren. Versuch es noch einmal.',
    runTask: 'Du bist am Zug. Läuft der Bauer durch? Bring ihn zur Umwandlung.', runHint: /Der schwarze König steht draußen – also lauf!/, runMarks: 'Getönt ist das Quadrat des Bauern: von c5 bis f8.',
    promoted: 'Der Bauer ist umgewandelt und die Stellung gewonnen – Aufgabe gelöst!', promoLine: /3\. f8=D/, queenBtn: 'Umwandeln in Dame',
    keyMarks: 'Getönt sind die Schlüsselfelder f6, g6, h6, f7, g7 und h7.', drawTask: /Halte remis: Überstehe 10 Züge, ohne dass der Bauer durchkommt\./, straightBack: /Gerade zurück – genau richtig\./,
    ladderTitle: 'Die Treppe steht schon', preparing: /Aufgabe 1 wird vorbereitet/, planTitle: 'Matt mit dem Turm', rules: 'Merksätze', exercises: 'Die Aufgaben', listTitle: 'Mitschrift',
    chip: ['Endspiel-Grundlagen', 'Matt mit dem Turm'], chipGame: 'Italienische Partie', kingOn: /König/, rookOn: /Turm/, browsing: /Du blätterst gerade in der Zugfolge/,
    adviceKicker: /Tipp für das Endspiel/i, advice: {
      queenStalemate: /Patt statt Matt – das passiert vielen\. Das Matt mit der Dame kannst du unter Training → Endspiel-Grundlagen üben\./,
      rookLost: /Gegen den blanken König lässt sich das Matt erzwingen\. Das Matt mit dem Turm kannst du unter Training → Endspiel-Grundlagen üben\./,
      pawnDraw: /König und Bauer gegen König: Das lässt sich oft gewinnen\. Wie du den Bauern sicher zur Dame führst, kannst du unter Training → Endspiel-Grundlagen üben\./,
      pawnLost: /König gegen König und Bauer: Das lässt sich oft noch remis halten\. Wie das geht, kannst du unter Training → Endspiel-Grundlagen üben\./,
      queenSlow: /Gewonnen – aber das Matt hat lange gedauert\. Das Matt mit der Dame kannst du unter Training → Endspiel-Grundlagen üben\./,
    }, adviceOpen: (t) => `Lektion öffnen: ${t}`,
    tip: /^Tipp: Im Reiter „Training“ findest du die Endspiel-Grundlagen/, help: /^Endspiel-Grundlagen: 6 Lektionen mit je fünf Aufgaben, unabhängig von der Eröffnung: Treppenmatt, Matt mit der Dame, .*„Tipp“ hilft in drei Stufen: Idee, Figur, Zug\./,
  },
  en: {
    locale: 'en-US', other: 'de', name: 'Endgame basics',
    titles: ['Ladder mate', 'Checkmate with the queen', 'Checkmate with the rook', 'The square of the pawn', 'Queening a pawn', 'Holding the draw'],
    sectionInfo: (k) => new RegExp(`${k} of 30 exercises solved\\.`), sectionLead: /6 short lessons for the end of the game/, start: 'Start', cont: 'Continue', repeat: 'Repeat', resume: 'Continue practicing',
    solvedOf: (k) => (k >= 5 ? 'All 5 exercises solved' : `${k} of 5 exercises solved`), best: (n) => `best score ${n} out of 100`, levels: ['For beginners', 'Intermediate', 'Advanced'],
    rookGoal: 'Checkmate the lone king with king and rook.', running: /You are practicing: Endgame basics – Checkmate with the rook\./,
    introKicker: /Endgame basics · Lesson 3 of 6/i, introText: /the rook locks the king in a box/, demo: /On the board: The kings face each other on d4 and d6\. .*rook check on h6 \(arrow\)/,
    startStep: (n) => `Start exercise ${n}`, repeatFirst: 'Repeat exercise 1', back: 'Back to the game', stepStates: ['Up next', 'Still locked', 'Solved', 'In progress'],
    kicker: (n) => new RegExp(`Endgame basics · Exercise ${n} of 5`, 'i'), edge: 'The king is already on the edge', box: 'A small box',
    task: (b, o) => `Deliver checkmate. You have ${b} moves – it can be done in ${o}.`, white: 'You play White', black: 'You play Black', left: (n) => `${n} ${n === 1 ? 'move' : 'moves'} left`, played: (n) => `${n} ${n === 1 ? 'move' : 'moves'} played`,
    go: /Make your move on the board\./, sayStart: /^Exercise 1 of 5: The king is already on the edge\. You play White\. Deliver checkmate\./,
    bestMate2: 'Best move: mate in 2.', bestLabel: /Best move\s*!/, replied: (side, mv) => `${side} has replied ${mv}. It is your move.`, sayReply: (side, san) => `${side} replies ${san}.`,
    sideW: 'White', sideB: 'Black', rookLine: '1. Kc6 Ka7 2. Rg8 Ka6', rookLineOther: '1. Kc6 Ka7 2. Tg8 Ka6', rookMove: '2. Rg8', mateNext: 'Best move: now it is mate next move.',
    hintBtn: ['Hint', 'Which piece?', 'Show the move'], hint1: /^Hint: There is a mate in one: look for the check that leaves the black king no square\./, hint2: 'Move the rook from g8.', hint3: 'Play Ra8#.',
    markFrom: 'The square g8 is marked.', markArrow: 'The arrow shows the move.', sayHint: /^Hint: /,
    solved: 'Exercise solved', mateText: 'Checkmate – exercise solved!', mateVerdict: /Checkmate! The black king is in check and has no square left\./,
    score: (s, u, o) => new RegExp(`Score: ${s} out of 100\\. You needed ${u} moves; ${o} were possible\\.`), withHint: /Solved with a hint\./, undoCounts: /1 move taken back counts as well\./,
    progress: (k, n) => new RegExp(`${k} of 5 exercises of this lesson solved\\.${n ? ` Exercise ${n} is now open\\.` : ''}`),
    doneButtons: 'Next exercise|Again|All exercises|Back to the game', failButtons: 'Again|Take back move|All exercises|Back to the game', playButtons: 'Hint|Take back move|Rules of thumb|Back to the game',
    undone: 'Move taken back. It is your move.', failed: 'Not solved yet',
    stalemate: /Stalemate! The black king has no square left and is not in check – that is only a draw\./, stalemateText: 'Stalemate – only a draw. Try again.', blunder: /Blunder/,
    hung: /The rook stands undefended next to the black king: it captures/, pieceText: 'The piece is lost – and with it the win. Try again.', takes: 'Kxh7',
    budgetText: 'You have used up your moves. Try again – remember the method.', slow: /Takes longer/, slowText: /That takes longer: mate in \d+ moves instead of \d+\./,
    catchTask: 'It is your move. Catch the pawn before it promotes.', firstBlack: '1… Ke7', replyWhite: '2. a5', squareKept: 'Right: your king is inside the square of the pawn – you will catch it.',
    squareHint: /^Hint: Count the square of the pawn and step into it\./, squareMarks: 'Shaded is the square of the pawn: from a4 to e8.', captured: 'The pawn has been captured: a draw – exercise solved!',
    plainScore: /^Score: 100 out of 100\.$/, squareLeft: /Your king is not inside the square: the pawn runs through and you arrive one move too late\. Ke7 was correct\./, lostText: 'Now the pawn gets through – the position is lost. Try again.',
    runTask: 'It is your move. Does the pawn run through? Promote it.', runHint: /the black king is outside – so run!/, runMarks: 'Shaded is the square of the pawn: from c5 to f8.',
    promoted: 'The pawn has promoted and the position is won – exercise solved!', promoLine: /3\. f8=Q/, queenBtn: 'Promote to queen',
    keyMarks: 'Shaded: the key squares f6, g6, h6, f7, g7 and h7.', drawTask: /Hold the draw: survive 10 moves without letting the pawn through\./, straightBack: /Straight back – exactly right\./,
    ladderTitle: 'The ladder is already built', preparing: /Preparing exercise 1/, planTitle: 'Checkmate with the rook', rules: 'Rules of thumb', exercises: 'The exercises', listTitle: 'Move list',
    chip: ['Endgame basics', 'Checkmate with the rook'], chipGame: 'Italian Game', kingOn: /king/, rookOn: /rook/, browsing: /You are stepping through the moves/,
    adviceKicker: /A tip for the endgame/i, advice: {
      queenStalemate: /Stalemate instead of checkmate – that happens to many players\. Checkmating with the queen is something you can practice under Training → Endgame basics\./,
      rookLost: /Against a lone king, checkmate can be forced\. Checkmating with the rook is something you can practice under Training → Endgame basics\./,
      pawnDraw: /King and pawn against king: that can often be won\. How to queen the pawn safely is something you can practice under Training → Endgame basics\./,
      pawnLost: /King against king and pawn: that can often still be drawn\. How that works is something you can practice under Training → Endgame basics\./,
      queenSlow: /You won – but the checkmate took a long time\. Checkmating with the queen is something you can practice under Training → Endgame basics\./,
    }, adviceOpen: (t) => `Open the lesson: ${t}`,
    tip: /^Tip: In the “Training” tab you will find the endgame basics/, help: /^Endgame basics: 6 lessons with five exercises each, independent of the opening: Ladder mate, Checkmate with the queen, .*“Hint” helps in three steps: idea, piece, move\./,
  },
};

(async () => {
  const b = await chromium.launch();
  const errs = [];
  /** Neuer Browser-Kontext; `store`: Speicherinhalt vor dem ersten Laden; `init`: Skript vor dem Laden der Seite. */
  const mk = async (opts) => {
    opts = opts || {};
    const c = await b.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: opts.locale || 'de-DE', colorScheme: opts.dark ? 'dark' : 'light' });
    if (opts.store) await c.addInitScript(`if (!localStorage.getItem('${KEY}')) localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(opts.store))})`);
    // Startwert der Aufgaben vorgeben: Solange window.__rnd gesetzt ist, liefert Math.random diesen Wert
    await c.addInitScript('(() => { const orig = Math.random; window.__rnd = null; Math.random = () => (window.__rnd === null ? orig() : window.__rnd); })();');
    if (opts.init) await c.addInitScript(opts.init);
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board .piece');
    return p;
  };
  const store = (endgames, game) => ({
    v: 1, settings: SETTINGS,
    game: game === undefined ? { moves: RUNNING, userSide: 0, openingId: 'italienisch', level: 2 } : game,
    profile: { v: 1, games: [], bank: [], drills: {}, endgames: endgames || {} },
  });
  const text = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
  const announce = (p) => p.textContent('#announce');
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const tabOpen = (p, name) => p.evaluate((n) => document.getElementById('tab' + n).getAttribute('aria-selected') === 'true' && !document.getElementById('panel' + n).hidden, name);
  const sqLabel = (p, sq) => p.$eval(`[data-sq="${sq}"]`, (e) => e.getAttribute('aria-label') || '');
  const flipped = (p) => p.evaluate(() => { const r = (q) => document.querySelector(`[data-sq="${q}"]`).getBoundingClientRect(); return r('a8').top > r('a1').top; });
  const card = (p) => p.$eval('#egCard', (e) => Object.assign({ text: e.innerText }, e.dataset));
  const cardButtons = (p) => p.$$eval('#egCard .actions button', (els) => els.map((e) => e.textContent).join('|'));
  /** Zahl der Figuren auf dem Brett; mit `n` wartet die Abfrage kurz, bis das Brett so weit ist (geschlagene Figuren blenden aus). */
  const pieces = async (p, n) => {
    if (n !== undefined) await p.waitForFunction((k) => document.querySelectorAll('.board .piece').length === k, n, { timeout: 3000 }).catch(() => {});
    return p.$$eval('.board .piece', (els) => els.length);
  };
  /** Startet aus dem Reiter „Strategie“ die Aufgabe `step` neu und wartet auf eine andere Stellung als `prevFen`. */
  const restartFromPlan = async (p, step, seed, prevFen) => {
    await p.click('#tabPlan');
    await setSeed(p, seed === undefined ? null : seed);
    await p.click(`#egPlanSteps [data-step="${step}"] button`);
    await p.waitForFunction((f) => { const x = window.SchachCoach.state().training; return x.state === 'play' && x.loading === null && x.exercise.fen !== f; }, prevFen, { timeout: 45000 });
    await setSeed(p, null);
    return tr(p);
  };
  const marks = (p) => p.evaluate(() => ({ zone: document.querySelectorAll('.board .mark-zone').length, ring: document.querySelectorAll('.board .mark').length, arrow: document.querySelectorAll('.board .arrow').length }));
  const lessonRows = (p) => p.$$eval('#endgameList > li', (els) => els.map((e) => ({
    id: e.dataset.lesson, done: +e.dataset.done, best: +e.dataset.best, title: e.querySelector('.path-title').lastChild.textContent, level: e.querySelector('.path-state').textContent,
    goal: e.querySelector('.path-text').textContent, detail: e.querySelector('.path-detail').textContent, button: e.querySelector('button').textContent, label: e.querySelector('button').getAttribute('aria-label'),
  })));
  const stepRows = (p, where) => p.$$eval(`#${where || 'eg'}Steps > li`, (els) => els.map((e) => ({ state: e.dataset.state, word: e.querySelector('.eg-step-state').textContent, button: e.querySelector('button') ? e.querySelector('button').textContent : '' })));
  const savedStore = async (p) => { await p.waitForTimeout(450); return p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY); }; // gespeichert wird mit kurzer Verzögerung
  const reloadSaved = async (p) => { await p.waitForTimeout(450); await p.reload(); await p.waitForSelector('.board .piece'); };
  /** Setzt den Startwert der nächsten Aufgabe (null: wieder zufällig). */
  const setSeed = (p, seed) => p.evaluate((s) => { window.__rnd = s === null ? null : (s - 0.5) / 2147480000; }, seed);
  const playing = (p, step) => p.waitForSelector(`#egCard[data-state="play"]${step === undefined ? '' : `[data-step="${step}"]`}`, { timeout: 45000 });
  /** Öffnet die Lektion aus dem Reiter „Training“ (Einführung). */
  const openLesson = async (p, lesson) => {
    await p.click('#tabTrain');
    await p.click(`#endgameList [data-lesson="${lesson}"] [data-act="eg-open"]`);
    await p.waitForSelector(`#egCard[data-state="intro"][data-lesson="${lesson}"]`);
  };
  /** Startet aus der Einführung die Aufgabe `step` mit dem Startwert `seed`. */
  const startStep = async (p, step, seed) => {
    await setSeed(p, seed === undefined ? null : seed);
    await p.click(`#egSteps [data-step="${step}"] button`);
    await playing(p, step);
    await setSeed(p, null);
    return tr(p);
  };
  /**
   * Sucht in der Seite einen Zug für die laufende Aufgabe: 'best' = bester Zug der Endspieltabelle, 'slow' = ein Zug, der
   * nichts verdirbt, aber möglichst lange braucht, sonst ein Zug mit diesem Verlust ('stalemate', 'piece', 'draw') –
   * gibt es gerade keinen solchen, der beste Zug.
   */
  const pick = (p, mode) => p.evaluate((mode) => {
    const st = window.SchachCoach.state().training, x = st.exercise, E = SC.Endgames, C = SC.Chess;
    const ex = E.start(st.lesson, x.seed, { step: st.step }), pos = C.replay(x.fen, st.moves);
    const legal = pos.legal().map((m) => pos.uci(m));
    const best = () => { const pr = SC.Tablebase.probe(pos); return pr && pr.best[0]; };
    if (mode === 'best') return best();
    if (mode === 'slow') {
      let found = null, far = -1;
      for (const u of legal) { const v = E.judge(ex, st.moves, u); if (!v || v.lost) continue; const d = v.dtmAfter == null ? 0 : v.dtmAfter; if (d > far) { far = d; found = u; } }
      return found;
    }
    for (const u of legal) { const v = E.judge(ex, st.moves, u); if (v && v.lost === mode) return u; }
    return best();
  }, mode);
  /** Zieht auf dem Brett (samt Umwandlung) und wartet, bis Urteil und Antwort da sind. */
  const move = async (p, uci, nowait) => {
    const n = (await tr(p)).moves.length;
    await p.click(`[data-sq="${uci.slice(0, 2)}"]`); await p.click(`[data-sq="${uci.slice(2, 4)}"]`);
    if (uci.length > 4) { await p.waitForSelector('.promo:not([hidden])'); await p.click(`.promo-btn:nth-child(${'qnrb'.indexOf(uci[4]) + 1})`); }
    if (!nowait) await settled(p, n);
  };
  const settled = (p, n) => p.waitForFunction((n) => { const x = window.SchachCoach.state().training; return !!x && !x.busy && x.moves.length > n; }, n, { timeout: 30000 });
  /** Spielt nach der Regel `mode`, bis die Aufgabe nicht mehr läuft (höchstens `max` Züge). */
  const playOut = async (p, mode, max) => {
    for (let i = 0; i < (max || 45); i++) {
      const x = await tr(p);
      if (x.state !== 'play' || x.result !== 'running') break;
      const uci = await pick(p, mode);
      if (!uci) break;
      await move(p, uci);
    }
    return tr(p);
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
  const focusIn = (p, sel) => p.evaluate((s) => { const a = document.activeElement, e = document.querySelector(s); return !!a && !!e && e.contains(a); }, sel);

  for (const lang of ['de', 'en']) {
    const L = TXT[lang], O = TXT[L.other], tag = `[${lang}] `;
    const noGerman = async (p, where) => { if (lang === 'en') { const g = await germanLines(p); check(`${tag}keine deutschen Reste: ${where}`, g.length === 0, g.join(' | ')); } };

    // ---------- (a) Abschnitt im Reiter „Training“, Einführung, erste Aufgabe lösen ----------
    let p = await mk({ locale: L.locale, store: store() });
    const gameBefore = (await state(p)).game;
    await p.click('#tabTrain');
    check(tag + 'Training: Abschnitt „Endspiel-Grundlagen“ zwischen Fehlertraining und Lernstand',
      (await p.$$eval('#panelTrain > section', (els) => els.map((e) => e.id).join(' '))) === 'pathCard practiceCard trapsCard bankCard endgameCard progressCard');
    let rows = await lessonRows(p), t = await text(p, '#endgameCard');
    check(tag + 'Sechs Lektionen in fester Reihenfolge mit Titel, Ziel und Schwierigkeit', rows.map((r) => r.id).join() === LESSONS.join() && rows.map((r) => r.title).join('|') === L.titles.join('|')
      && rows[2].goal === L.rookGoal && rows.map((r) => r.level).join('|') === [0, 0, 1, 0, 1, 2].map((i) => L.levels[i]).join('|'), JSON.stringify(rows.map((r) => [r.title, r.level])));
    check(tag + 'Neuer Lernstand: nichts gelöst, überall „Starten“', rows.every((r) => r.done === 0 && r.detail === L.solvedOf(0) && r.button === L.start) && rows[2].label === `${L.start}: ${L.titles[2]}`
      && L.sectionInfo(0).test(t) && L.sectionLead.test(t) && (await p.$eval('#endgameCard', (e) => e.dataset.total)) === '30', t);
    await noGerman(p, 'Abschnitt im Training');
    await p.focus('#endgameList [data-lesson="rook"] button');
    await p.keyboard.press('Enter');
    await p.waitForSelector('#egCard[data-state="intro"][data-lesson="rook"]');
    let c = await card(p), x = await tr(p);
    check(tag + 'Einführung: Lektion, Erklärung, Beispiel, Merksätze', (await tabOpen(p, 'Coach')) && L.introKicker.test(c.text) && c.text.includes(L.titles[2]) && L.introText.test(c.text) && L.demo.test(await text(p, '#egDemo'))
      && (await p.$$('#egRules li')).length === 4 && x.kind === 'endgame' && x.state === 'intro' && x.lesson === 'rook' && x.exercise === null, c.text);
    check(tag + '… Fokus liegt im Coach-Bereich, Ansage nennt die Lektion', (await focusIn(p, '#panelCoach')) && (await announce(p)) === `${L.name}: ${L.titles[2]}.`, await announce(p));
    let m = await marks(p);
    check(tag + '… Beispielstellung mit Pfeil auf dem Brett, Brett nicht bespielbar', (await pieces(p, 3)) === 3 && m.arrow === 1 && !(await p.$('.board.interactive')) && (await p.isDisabled('#btnHint')) && (await p.isDisabled('#btnUndo')), JSON.stringify(m));
    let steps = await stepRows(p);
    check(tag + '… fünf Aufgaben: die erste offen, die anderen gesperrt', steps.length === 5 && steps[0].state === 'next' && steps[0].word === L.stepStates[0] && steps[0].button === L.start
      && steps.slice(1).every((s) => s.state === 'locked' && s.word === L.stepStates[1] && !s.button), JSON.stringify(steps));
    check(tag + '… Kopfzeile zeigt die Lektion, Knöpfe „Aufgabe 1 starten“ und „Zurück zur Partie“', (await text(p, '#chipSide')).toLowerCase() === L.chip[0].toLowerCase() && (await text(p, '#chipName')) === L.chip[1]
      && (await cardButtons(p)).startsWith(`${L.startStep(1)}|${L.back}`), `${await text(p, '#chipSide')} / ${await text(p, '#chipName')} / ${await cardButtons(p)}`);
    await noGerman(p, 'Einführung');
    await p.click('#tabTrain');
    t = await text(p, '#panelTrain');
    check(tag + 'Training nennt die laufende Lektion; ihr Knopf führt zurück', L.running.test(t) && (await lessonRows(p))[2].button === L.resume, t.slice(0, 200));
    await p.click('#endgameList [data-lesson="rook"] button');
    check(tag + '… zurück in der Einführung', (await tabOpen(p, 'Coach')) && (await card(p)).state === 'intro');

    await setSeed(p, SEED);
    await p.click('#egCard [data-act="eg-start"]');
    await playing(p, 0);
    await setSeed(p, null);
    x = await tr(p); c = await card(p);
    check(tag + 'Aufgabe 1: Stellung der Aufgabe auf dem Brett, Weiß unten, am Zug', x.exercise.fen === '1k6/8/3K4/8/8/6R1/8/8 w - - 0 1' && x.exercise.seed === SEED && (await pieces(p, 3)) === 3
      && !(await flipped(p)) && !!(await p.$('.board.interactive')) && x.status === 'user' && x.result === 'running', JSON.stringify(x.exercise));
    check(tag + '… Karte: Titel, Auftrag, Seite, verbleibende Züge', L.kicker(1).test(c.text) && c.text.includes(L.edge) && (await text(p, '#egTask')) === L.task(14, 3) && (await text(p, '#egSide')) === L.white
      && (await text(p, '#egBudget')) === L.left(14) && L.go.test(c.text) && (await cardButtons(p)) === L.playButtons, c.text);
    check(tag + '… Ansage beschreibt die Aufgabe; Fokus im Coach-Bereich', L.sayStart.test(await announce(p)) && (await focusIn(p, '#panelCoach')), await announce(p));
    check(tag + '… „Zug zurück“ ist noch gesperrt, „Tipp“ frei', (await p.isDisabled('#btnUndo')) && (await p.isDisabled('#egCard [data-act="eg-undo"]')) && !(await p.isDisabled('#btnHint')));
    await noGerman(p, 'Aufgabe');
    // erster Zug mit der Tastatur
    await kbMove(p, 'd6', 'c6');
    await settled(p, 0);
    x = await tr(p); c = await card(p);
    check(tag + 'Zug mit der Tastatur: Urteil „Bester Zug“ aus der Endspieltabelle, Antwort auf dem Brett', x.moves.join() === 'd6c6,b8a7' && x.verdicts[0].quality === 'best' && (await text(p, '#egVerdict')) === L.bestMate2
      && L.bestLabel.test(await text(p, '#egVerdictHead')) && (await p.$eval('#egVerdictHead .badge', (e) => e.className)) === 'badge good' && (await text(p, '#egReply')) === L.replied(L.sideB, '1… Ka7'), c.text);
    check(tag + '… Ansage: Urteil und Antwort; verbleibende Züge zählen herunter', (await announce(p)) === `${L.bestMate2} ${L.sayReply(L.sideB, 'Ka7')}` && (await text(p, '#egBudget')) === L.left(13) && x.movesLeft === 13, await announce(p));
    await move(p, 'g3g8');
    check(tag + 'Zweiter Zug: Zugfolge mit Zugnummern', (await text(p, '#egLine')).replace(/\s+/g, ' ').includes(L.rookLine) && (await text(p, '#egVerdict')) === L.mateNext, await text(p, '#egLine'));

    // Sprachwechsel mitten in der Aufgabe
    await p.evaluate((l) => window.SchachCoach.language(l), L.other);
    c = await card(p); x = await tr(p);
    check(tag + 'Sprachwechsel in der Aufgabe: Karte, Urteil und Notation wechseln, der Stand bleibt', O.kicker(1).test(c.text) && c.text.includes(O.edge) && (await text(p, '#egTask')) === O.task(14, 3)
      && (await text(p, '#egVerdict')) === O.mateNext && (await text(p, '#egLine')).replace(/\s+/g, ' ').includes(O.rookLine) && c.text.includes(O.rookMove) && (await text(p, '#egBudget')) === O.left(12)
      && x.moves.join() === 'd6c6,b8a7,g3g8,a7a6' && x.state === 'play' && (await text(p, '#chipName')) === O.chip[1], c.text);
    await p.click('#tabGame');
    t = await text(p, '#panelGame');
    check(tag + '… auch die Mitschrift im Reiter „Partie“', t.toLowerCase().includes(O.listTitle.toLowerCase()) && /Kc6\s*Ka7/.test(t) && t.includes(O.rookMove.slice(3)) && (await p.$$('#egTable .q.best')).length === 2, t);
    await p.evaluate((l) => window.SchachCoach.language(l), lang);
    t = await text(p, '#panelGame');
    check(tag + '… und zurück', t.toLowerCase().includes(L.listTitle.toLowerCase()) && t.includes(L.rookMove.slice(3)) && (await text(p, '#gameKicker')).toLowerCase().includes(L.titles[2].toLowerCase()), t);
    await noGerman(p, 'Reiter „Partie“ in der Aufgabe');
    await p.click('#tabPlan');
    t = await text(p, '#panelPlan');
    check(tag + 'Reiter „Strategie“ zeigt Methode, Merksätze und Aufgaben der Lektion', t.includes(L.planTitle) && t.toLowerCase().includes(L.rules.toLowerCase()) && t.toLowerCase().includes(L.exercises.toLowerCase()) && (await p.$$('#egPlanRules li')).length === 4
      && (await stepRows(p, 'egPlan'))[0].word === L.stepStates[3], t.slice(0, 200));
    await noGerman(p, 'Reiter „Strategie“ in der Aufgabe');
    await p.click('#tabCoach');
    // Blättern: zurück in der Zugfolge, dann wieder nach vorn
    await p.click('#egLine .mv:first-of-type');
    check(tag + 'Blättern in der Zugfolge: Hinweis, Brett gesperrt, Tipp gesperrt', L.browsing.test(await text(p, '#egCard')) && !(await p.$('.board.interactive')) && (await p.isDisabled('#egCard [data-act="eg-hint"]')));
    check(tag + '… das Brett zeigt die Stellung nach dem ersten Zug', (await pieces(p, 3)) === 3 && L.kingOn.test(await sqLabel(p, 'c6')) && L.kingOn.test(await sqLabel(p, 'b8')) && L.rookOn.test(await sqLabel(p, 'g3')),
      `${await sqLabel(p, 'c6')} / ${await sqLabel(p, 'b8')} / ${await sqLabel(p, 'g3')}`);
    await p.keyboard.press('ArrowRight');
    check(tag + '… Pfeiltaste blättert weiter', L.kingOn.test(await sqLabel(p, 'a7')) && L.browsing.test(await text(p, '#egCard')), await sqLabel(p, 'a7'));
    await p.click('#navLast');
    check(tag + '… zurück zur aktuellen Stellung', !!(await p.$('.board.interactive')) && !L.browsing.test(await text(p, '#egCard')) && L.rookOn.test(await sqLabel(p, 'g8')));
    await p.click('#btnFlip');
    check(tag + '„Brett drehen“ wirkt auch in der Aufgabe', (await flipped(p)) && !!(await p.$('.board.interactive')));
    await p.click('#btnFlip');

    // Tipp in drei Stufen
    check(tag + 'Tipp: Knopf heißt zuerst „Tipp“', (await text(p, '#egCard [data-act="eg-hint"]')) === L.hintBtn[0] && !(await p.$('#egHint')));
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="1"]');
    m = await marks(p);
    check(tag + 'Tipp Stufe 1: die Idee, noch keine Markierung', L.hint1.test(await text(p, '#egHint')) && m.ring === 0 && m.arrow === 0 && (await text(p, '#egCard [data-act="eg-hint"]')) === L.hintBtn[1]
      && L.sayHint.test(await announce(p)) && (await focusIn(p, '#egCard')), await text(p, '#egHint'));
    await p.click('#btnHint'); // der Knopf unter dem Brett führt dieselben Stufen weiter
    await p.waitForSelector('#egHint[data-level="2"]');
    m = await marks(p); x = await tr(p);
    check(tag + 'Tipp Stufe 2: die Figur – Feld markiert und im Text genannt', (await text(p, '#egHint')).includes(L.hint2) && (await text(p, '#egMarks')) === L.markFrom && m.ring === 1 && m.arrow === 0
      && x.hint.from === 'g8' && x.hint.level === 2 && (await text(p, '#egCard [data-act="eg-hint"]')) === L.hintBtn[2], await text(p, '#egHint'));
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="3"]');
    m = await marks(p); x = await tr(p);
    check(tag + 'Tipp Stufe 3: der Zug – Pfeil auf dem Brett und im Text genannt', (await text(p, '#egHint')).includes(L.hint3) && (await text(p, '#egMarks')) === L.markArrow && m.arrow === 1 && m.ring === 0
      && x.hint.move === 'g8a8' && x.hints === 1 && (await p.isDisabled('#egCard [data-act="eg-hint"]')), await text(p, '#egHint'));
    check(tag + '… alle drei Stufen bleiben lesbar', L.hint1.test(await text(p, '#egHint')) && (await text(p, '#egHint')).includes(L.hint2));
    await noGerman(p, 'Tipp');
    await move(p, 'g8a8');
    await p.waitForSelector('#egCard[data-state="done"][data-result="solved"]');
    c = await card(p); x = await tr(p);
    check(tag + 'Matt: Aufgabe gelöst, Ergebnis mit Wertung', c.reason === 'mate' && (await text(p, '#egResult')) === L.solved && (await text(p, '#egResultText')) === L.mateText && L.mateVerdict.test(await text(p, '#egVerdict'))
      && L.score(100, 3, 3).test(await text(p, '#egScore')) && L.withHint.test(await text(p, '#egScore')) && x.score === 100 && (await text(p, '#egBudget')) === L.played(3), c.text);
    check(tag + '… Fortschritt: nächste Aufgabe offen und angeboten', L.progress(1, 2).test(await text(p, '#egProgress')) && (await cardButtons(p)) === L.doneButtons && x.progress.done === 1 && x.progress.best === 100
      && (await p.$eval('#egCard [data-act="eg-next"]', (e) => e.classList.contains('btn-primary'))), `${await text(p, '#egProgress')} / ${await cardButtons(p)}`);
    check(tag + '… Ansage nennt das Ergebnis; Brett gesperrt; Hinweis verschwunden', (await announce(p)).endsWith(L.mateText) && !(await p.$('.board.interactive')) && !(await p.$('#egHint')) && (await marks(p)).arrow === 0
      && (await p.isDisabled('#btnUndo')), await announce(p));
    let st = await savedStore(p);
    check(tag + '… gespeichert: Lernstand der Lektion; gesichert bleibt die unterbrochene Partie', st.profile.endgames.rook.done === 1 && st.profile.endgames.rook.best === 100 && st.profile.endgames.rook.t >= T0
      && Object.keys(st.profile.endgames).join() === 'rook' && st.game.moves.join() === RUNNING.join() && st.profile.games.length === 0, JSON.stringify(st.profile.endgames));
    await noGerman(p, 'Ergebnis');

    // „Noch einmal“ stellt dieselbe Stellung; „Nächste Aufgabe“ die nächste Stufe
    await p.click('#egCard [data-act="eg-again"]');
    await playing(p, 0);
    x = await tr(p);
    check(tag + '„Noch einmal“: dieselbe Stellung, frischer Stand', x.exercise.seed === SEED && x.exercise.fen === '1k6/8/3K4/8/8/6R1/8/8 w - - 0 1' && x.moves.length === 0 && x.hints === 0 && x.undos === 0 && (await text(p, '#egBudget')) === L.left(14));
    // Zug zurück: eigener Zug samt Antwort; zählt in der Wertung mit
    await move(p, 'g3g7'); // sperrt den König auf der letzten Reihe ein, dauert aber länger
    x = await tr(p);
    check(tag + 'Umständlicher Zug: Urteil mit dem schnelleren Zug', x.moves.length === 2 && ['good', 'slow', 'mistake'].includes(x.verdicts[0].quality) && (await text(p, '#egVerdict')).includes('Kc6'), await text(p, '#egVerdict'));
    await p.click('#btnUndo');
    x = await tr(p);
    check(tag + '„Zug zurück“ nimmt Zug und Antwort zurück', x.moves.length === 0 && x.undos === 1 && x.result === 'running' && x.movesLeft === 14 && (await pieces(p, 3)) === 3 && (await announce(p)) === L.undone
      && Object.keys(x.verdicts).length === 0 && (await p.isDisabled('#btnUndo')) && !!(await p.$('.board.interactive')), JSON.stringify(x.moves));
    x = await playOut(p, 'best');
    check(tag + '… danach gelöst: der zurückgenommene Zug zählt in der Wertung mit', x.result === 'solved' && x.score === 75 && L.score(75, 3, 3).test(await text(p, '#egScore')) && L.undoCounts.test(await text(p, '#egScore'))
      && x.progress.done === 1 && x.progress.best === 100 && L.progress(1, 0).test(await text(p, '#egProgress')), await text(p, '#egScore'));
    await p.click('#egCard [data-act="eg-next"]');
    await playing(p, 1);
    x = await tr(p);
    check(tag + '„Nächste Aufgabe“: Stufe 2 mit neuer Stellung', x.step === 1 && (await card(p)).text.includes(L.box) && x.exercise.fen !== '1k6/8/3K4/8/8/6R1/8/8 w - - 0 1' && (await focusIn(p, '#panelCoach')), x.exercise.fen);
    await p.click('#tabPlan');
    steps = await stepRows(p, 'egPlan');
    check(tag + 'Aufgabenliste: gelöst (wiederholbar), läuft, gesperrt', steps[0].state === 'done' && steps[0].button === L.repeat && steps[1].state === 'next' && steps[1].word === L.stepStates[3] && steps[2].state === 'locked', JSON.stringify(steps));
    await p.click('#tabCoach');

    // Zug gespielt und sofort gegangen: die verspätete Antwort des Rechenkerns stört nicht
    const uci = await pick(p, 'best');
    await move(p, uci, true);
    await p.click('#egCard [data-act="train-stop"]');
    await p.waitForTimeout(900);
    let s = await state(p);
    check(tag + 'Zurück zur Partie: die unterbrochene Partie steht unverändert da', s.training === null && JSON.stringify(s.game.moves) === JSON.stringify(gameBefore.moves) && s.game.id === gameBefore.id && s.game.userSide === 0
      && (await pieces(p, 32)) === 32 && !(await flipped(p)) && !!(await p.$('.board.interactive')) && (await text(p, '#chipName')) === L.chipGame && !(await p.$('#egCard')), JSON.stringify(s.game.moves));
    await p.click('#tabTrain');
    rows = await lessonRows(p);
    check(tag + 'Training: Lektion mit Stand „1 von 5“, bester Wertung und „Weiter“', rows[2].done === 1 && rows[2].detail === `${L.solvedOf(1)} · ${L.best(100)}` && rows[2].button === L.cont && rows[0].button === L.start
      && L.sectionInfo(1).test(await text(p, '#endgameInfo')), rows[2].detail);

    // ---------- (b) Patt, Figurverlust, aufgebrauchte Züge ----------
    await openLesson(p, 'queen');
    x = await startStep(p, 0, SEED_EDGE);
    check(tag + 'Dame, Aufgabe 1: Stellung am Rand', x.exercise.fen === '8/3Q1K2/7k/8/8/8/8/8 w - - 0 1' && x.exercise.budget === 12, x.exercise.fen);
    await move(p, await pick(p, 'stalemate'));
    await p.waitForSelector('#egCard[data-state="done"][data-result="failed"]');
    c = await card(p); x = await tr(p);
    check(tag + 'Patt gesetzt: genaues Urteil, Aufgabe nicht geschafft', c.reason === 'stalemate' && x.verdicts[0].lost === 'stalemate' && L.stalemate.test(await text(p, '#egVerdict')) && L.blunder.test(await text(p, '#egVerdictHead'))
      && (await text(p, '#egResult')) === L.failed && (await text(p, '#egResultText')) === L.stalemateText && (await p.$eval('#egVerdictHead .badge', (e) => e.className)) === 'badge worse', c.text);
    check(tag + '… Knöpfe: „Noch einmal“ zuerst, keine nächste Aufgabe; nichts gewertet', (await cardButtons(p)) === L.failButtons && !(await p.$('#egScore')) && x.progress.done === 0 && x.progress.best === 0
      && (await announce(p)).endsWith(L.stalemateText), await cardButtons(p));
    st = await savedStore(p);
    check(tag + '… gespeichert: Versuch vermerkt, nichts gelöst', st.profile.endgames.queen.done === 0 && st.profile.endgames.queen.best === 0 && st.profile.endgames.queen.t >= T0, JSON.stringify(st.profile.endgames.queen));
    await noGerman(p, 'Fehlschlag');
    await p.click('#egCard [data-act="eg-undo"]');
    x = await tr(p);
    check(tag + '„Zug zurück“ nach dem Fehlschlag: Aufgabe läuft wieder', x.state === 'play' && x.result === 'running' && x.moves.length === 0 && x.undos === 1 && (await card(p)).state === 'play' && !!(await p.$('.board.interactive')));
    x = await playOut(p, 'best');
    check(tag + '… und lässt sich doch noch lösen (mit Abzug)', x.result === 'solved' && x.score === 67 && x.progress.done === 1 && x.progress.best === 67, `${x.result} ${x.score}`);

    await p.click('#egCard [data-act="eg-overview"]');
    await p.waitForSelector('#egCard[data-state="intro"][data-lesson="queen"]');
    check(tag + '„Alle Aufgaben“ führt zur Einführung mit dem neuen Stand', (await stepRows(p))[0].state === 'done' && (await stepRows(p))[1].state === 'next' && (await cardButtons(p)).startsWith(L.startStep(2)) && (await pieces(p, 3)) === 3);
    x = await startStep(p, 0, SEED);
    check(tag + 'Dame, Aufgabe 1 wiederholen: andere Stellung', x.exercise.fen === '8/8/8/8/4K2k/8/8/3Q4 w - - 0 1', x.exercise.fen);
    await move(p, await pick(p, 'slow'));
    x = await tr(p);
    check(tag + 'Langsamer Zug: Urteil nennt den Umweg, die Aufgabe läuft weiter', x.result === 'running' && ['slow', 'mistake'].includes(x.verdicts[0].quality) && L.slowText.test(await text(p, '#egVerdict'))
      && (await text(p, '#egBudget')) === L.left(11), await text(p, '#egVerdict'));
    x = await playOut(p, 'slow');
    c = await card(p);
    check(tag + 'Züge aufgebraucht: Aufgabe nicht geschafft', x.result === 'failed' && c.reason === 'budget' && x.movesUsed === 12 && x.movesLeft === 0 && (await text(p, '#egResultText')) === L.budgetText && (await text(p, '#egBudget')) === L.played(12), c.text.slice(0, 200));
    await p.click('#tabGame');
    check(tag + '… Mitschrift mit Urteilen als Punkten', (await p.$$('#egTable .mv')).length === x.moves.length && (await p.$$('#egTable .q.inacc, #egTable .q.mistake')).length >= 3 && (await p.$$('#egTable .q.blunder')).length === 0);
    await p.click('#tabCoach');

    await p.click('#egCard [data-act="train-stop"]');
    await openLesson(p, 'rook');
    x = await startStep(p, 0, SEED_EDGE);
    await move(p, await pick(p, 'piece'));
    await p.waitForSelector('#egCard[data-state="done"][data-result="failed"]');
    c = await card(p); x = await tr(p);
    check(tag + 'Turm eingestellt: genaues Urteil, der König schlägt, Aufgabe nicht geschafft', c.reason === 'piece' && x.verdicts[0].lost === 'piece' && L.hung.test(await text(p, '#egVerdict')) && (await text(p, '#egResultText')) === L.pieceText
      && (await text(p, '#egLine')).includes(L.takes) && (await pieces(p, 2)) === 2 && x.moves.join() === 'b7h7,h8h7', c.text);

    // Startwerte: nicht zweimal hintereinander dieselbe Stellung
    await p.click('#egCard [data-act="eg-overview"]');
    const fenA = (await startStep(p, 0, SEED)).exercise.fen;
    await p.click('#egCard [data-act="eg-rules"]');
    check(tag + '„Merksätze“ führt in den Reiter „Strategie“', (await tabOpen(p, 'Plan')) && (await focusIn(p, '#panelPlan')));
    x = await restartFromPlan(p, 0, SEED, fenA);
    check(tag + 'Derselbe Startwert zweimal hintereinander: Es kommt trotzdem eine andere Stellung', x.exercise.fen !== fenA && x.exercise.seed !== SEED && (await tabOpen(p, 'Coach')), `${fenA} → ${x.exercise.fen}`);
    const fens = new Set([x.exercise.fen]);
    for (let i = 0; i < 3; i++) { x = await restartFromPlan(p, 0, undefined, x.exercise.fen); fens.add(x.exercise.fen); }
    check(tag + 'Ohne Vorgabe wechseln die Stellungen von Versuch zu Versuch', fens.size >= 3, [...fens].join(' | '));

    // Neuladen mitten in der Aufgabe: Die unterbrochene Partie steht da, der Lernstand bleibt
    await move(p, await pick(p, 'best'));
    await reloadSaved(p);
    s = await state(p);
    check(tag + 'Neuladen in der Aufgabe: zurück in der unterbrochenen Partie, Lernstand erhalten', s.training === null && s.game.moves.join() === RUNNING.join() && (await pieces(p, 32)) === 32 && !(await p.$('#egCard'))
      && s.profile.endgames.rook.done === 1 && s.profile.endgames.queen.done === 1 && s.profile.endgames.queen.best === 67 && (await text(p, '#chipName')) === L.chipGame, JSON.stringify(s.profile.endgames));
    await p.click('#tabTrain');
    rows = await lessonRows(p);
    check(tag + '… die Lektion lässt sich mit „Weiter“ fortsetzen', rows[2].button === L.cont && rows[1].button === L.cont && L.sectionInfo(2).test(await text(p, '#endgameInfo')));
    await p.click('#btnHelp');
    await p.waitForSelector('#dlgHelp[open]');
    check(tag + 'Hilfe erklärt die Endspiel-Grundlagen', L.help.test(await text(p, '#helpEndgames')), await text(p, '#helpEndgames'));
    await noGerman(p, 'Hilfe');
    await p.keyboard.press('Escape');
    await p.close();

    // ---------- (c) Quadratregel in beiden Rollen, Schwarz am Zug, Bauernendspiele, Treppenmatt ----------
    p = await mk({ locale: L.locale, store: store({ queen: { done: 5, best: 90, t: T0 }, square: { done: 4, best: 100, t: T0 }, pawn: { done: 2, best: 80, t: T0 }, draw: { done: 1, best: 100, t: T0 }, unbekannt: { done: 3, best: 50, t: 1 } }) });
    await p.click('#tabTrain');
    rows = await lessonRows(p);
    check(tag + 'Gespeicherter Lernstand: „Wiederholen“, „Weiter“, „Starten“ und beste Wertung', rows[1].button === L.repeat && rows[1].detail === `${L.solvedOf(5)} · ${L.best(90)}` && rows[3].button === L.cont
      && rows[3].detail === `${L.solvedOf(4)} · ${L.best(100)}` && rows[0].button === L.start && L.sectionInfo(12).test(await text(p, '#endgameInfo'))
      && (await p.$eval('#endgameList [data-lesson="queen"]', (e) => e.classList.contains('path-done'))), JSON.stringify(rows.map((r) => r.detail)));
    check(tag + '… unbekannte Lektionen aus dem Speicher sind verworfen', Object.keys((await state(p)).profile.endgames).sort().join() === 'draw,pawn,queen,square');
    await openLesson(p, 'square');
    m = await marks(p);
    check(tag + 'Quadratregel, Einführung: das Quadrat des Bauern ist getönt (25 Felder) und im Text beschrieben', m.zone === 25 && /a4 (bis|to) e8/.test(await text(p, '#egDemo')), `${JSON.stringify(m)} ${await text(p, '#egDemo')}`);
    steps = await stepRows(p);
    check(tag + '… vier Aufgaben gelöst und wiederholbar, die fünfte offen', steps.slice(0, 4).every((r) => r.state === 'done' && r.button === L.repeat) && steps[4].state === 'next' && (await cardButtons(p)).startsWith(L.startStep(5)));
    check(tag + '… wer die Lektion kennt, findet die Knöpfe über dem Einführungstext', await p.evaluate(() => {
      const a = document.querySelector('#egCard .actions'), i = document.getElementById('egIntro');
      return !!(a.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING);
    }));
    x = await startStep(p, 0, SEED);
    c = await card(p);
    check(tag + 'Einholen (Schwarz am Zug): Brett gedreht, Schwarz unten', x.exercise.userSide === 1 && x.exercise.role === 'defend' && x.exercise.fen === '5k2/8/8/8/P7/8/8/6K1 b - - 0 1' && (await flipped(p))
      && (await text(p, '#egSide')) === L.black && (await text(p, '#egTask')) === L.catchTask && c.side === 'b' && !!(await p.$('.board.interactive')), c.text);
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="1"]');
    m = await marks(p);
    check(tag + '… Tipp: Quadrat des Bauern getönt und in Worten', m.zone === 25 && L.squareHint.test(await text(p, '#egHint')) && (await text(p, '#egMarks')) === L.squareMarks && (await announce(p)).endsWith(L.squareMarks), await text(p, '#egHint'));
    await kbMove(p, 'f8', 'e7');
    await settled(p, 0);
    x = await tr(p);
    check(tag + '… erster Zug von Schwarz: Zählung „1… “, Antwort „2. “', x.moves.join() === 'f8e7,a4a5' && (await text(p, '#egVerdictHead')).includes(L.firstBlack) && (await text(p, '#egVerdict')) === L.squareKept
      && (await text(p, '#egReply')) === L.replied(L.sideW, L.replyWhite) && /^1…\s*Ke7\s*2\.\s*a5$/.test((await text(p, '#egLine')).replace(/^\S+\s+/, '').trim()) && (await marks(p)).zone === 0, await text(p, '#egLine'));
    await p.click('#tabGame');
    check(tag + '… Mitschrift: Platz des weißen Zugs bleibt leer', /1\.\s*…\s*Ke7\s*2\.\s*a5/.test(await text(p, '#egTable')) && (await p.$$('#egTable .mv-gap')).length === 1, await text(p, '#egTable'));
    await p.click('#tabCoach');
    check(tag + '… Spieleranzeige: du Schwarz, Computer Weiß', (await text(p, '#playerBottom')).includes(L.sideB) && (await text(p, '#playerTop')).includes(L.sideW), `${await text(p, '#playerTop')} / ${await text(p, '#playerBottom')}`);
    x = await playOut(p, 'best');
    c = await card(p);
    check(tag + '… Bauer eingeholt: gelöst, Wertung ohne Zugvergleich', x.result === 'solved' && c.reason === 'pawn-captured' && (await text(p, '#egResultText')) === L.captured && x.score === 100
      && /100/.test(await text(p, '#egScore')) && !/möglich|possible/.test(await text(p, '#egScore')) && (await pieces(p, 2)) === 2, await text(p, '#egScore'));
    await p.click('#egCard [data-act="eg-again"]');
    await playing(p, 0);
    await p.waitForFunction(() => window.SchachCoach.state().training.moves.length === 0);
    await move(p, 'f8f7');
    await p.waitForSelector('#egCard[data-state="done"][data-result="failed"]');
    c = await card(p);
    check(tag + 'Quadrat verlassen: Urteil mit dem richtigen Zug, Aufgabe nicht geschafft', c.reason === 'draw-lost' && L.squareLeft.test(await text(p, '#egVerdict')) && (await text(p, '#egResultText')) === L.lostText, c.text);

    await p.click('#egCard [data-act="eg-overview"]');
    x = await startStep(p, 1, SEED);
    check(tag + 'Durchlaufen (Angreifer, Weiß am Zug): Brett aus Sicht von Weiß', x.exercise.userSide === 0 && x.exercise.role === 'attack' && x.exercise.fen === '8/8/8/5P2/1k6/8/8/1K6 w - - 0 1' && !(await flipped(p))
      && (await text(p, '#egTask')) === L.runTask && (await text(p, '#egSide')) === L.white, x.exercise.fen);
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="1"]');
    check(tag + '… Tipp: Quadrat (16 Felder), der König steht draußen', (await marks(p)).zone === 16 && L.runHint.test(await text(p, '#egHint')) && (await text(p, '#egMarks')) === L.runMarks, await text(p, '#egHint'));
    x = await playOut(p, 'best');
    c = await card(p);
    check(tag + '… Umwandlung auf dem Brett: gelöst', x.result === 'solved' && c.reason === 'promoted' && x.moves[x.moves.length - 1] === 'f7f8q' && (await text(p, '#egResultText')) === L.promoted
      && L.promoLine.test((await text(p, '#egLine')).replace(/\s+/g, ' ')) && L.score(100, 3, 3).test(await text(p, '#egScore')), c.text);
    check(tag + '… nach einer wiederholten Aufgabe: Fortschritt unverändert, nächste Aufgabe angeboten', x.progress.done === 4 && !!(await p.$('#egCard [data-act="eg-next"]')) && L.progress(4, 0).test(await text(p, '#egProgress')));

    // Bauernendspiel: Schlüsselfelder als Tipp
    await p.click('#egCard [data-act="train-stop"]');
    await openLesson(p, 'pawn');
    m = await marks(p);
    check(tag + 'Bauer zur Dame, Einführung: drei Schlüsselfelder getönt und genannt', m.zone === 3 && /d5, e5 (und|and) f5/.test(await text(p, '#egDemo')), await text(p, '#egDemo'));
    x = await startStep(p, 0, SEED);
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="1"]');
    check(tag + '… Tipp in der Aufgabe: Schlüsselfelder getönt und in Worten', (await marks(p)).zone === 6 && (await text(p, '#egMarks')) === L.keyMarks, await text(p, '#egMarks'));
    await noGerman(p, 'Tipp mit Schlüsselfeldern');
    x = await playOut(p, 'best');
    check(tag + '… gelöst mit Umwandlung', x.result === 'solved' && x.moves[x.moves.length - 1] === 'g7g8q' && x.progress.done === 2);

    // Remis halten: Der Lernende verteidigt mit Schwarz
    await p.click('#egCard [data-act="train-stop"]');
    await openLesson(p, 'draw');
    check(tag + 'Remis halten, Einführung: Brett aus Sicht von Schwarz', (await flipped(p)) && (await marks(p)).zone === 3 && /(du bist Schwarz|you are Black)/.test(await text(p, '#egDemo')), await text(p, '#egDemo'));
    x = await startStep(p, 0, SEED_DRAW);
    check(tag + 'Remis halten: Schwarz am Zug, Auftrag nennt die Zahl der Züge', x.exercise.userSide === 1 && (await flipped(p)) && L.drawTask.test(await text(p, '#egTask')) && (await text(p, '#egBudget')) === L.left(10), await text(p, '#egTask'));
    await move(p, 'c7c8');
    check(tag + '… „Gerade zurück“ wird erkannt', L.straightBack.test(await text(p, '#egVerdict')) && (await text(p, '#egVerdictHead')).includes('1… Kc8'), await text(p, '#egVerdict'));
    x = await playOut(p, 'best');
    check(tag + '… gehalten: gelöst', x.result === 'solved' && ['stalemate-draw', 'repetition', 'held', 'pawn-captured'].includes(x.reason) && x.score === 100 && x.progress.done === 1 && x.progress.best === 100, `${x.result} ${x.reason}`);
    check(tag + '… schon gelöste erste Aufgabe: nächste ist nicht neu freigeschaltet, wird aber angeboten', !!(await p.$('#egCard [data-act="eg-next"]')) && L.progress(1, 0).test(await text(p, '#egProgress')));

    // Treppenmatt: Die Aufgabe rechnet der Schachcomputer aus
    await p.click('#egCard [data-act="train-stop"]');
    await openLesson(p, 'ladder');
    check(tag + 'Treppenmatt, Einführung: zwei Türme und ein Pfeil', (await pieces(p, 4)) === 4 && (await marks(p)).arrow === 1);
    await p.click('#egCard [data-act="eg-start"]');
    await playing(p, 0);
    x = await tr(p); c = await card(p);
    check(tag + 'Treppenmatt startet: zwei Türme gegen den blanken König, Weiß am Zug', (await pieces(p, 4)) === 4 && c.text.includes(L.ladderTitle) && x.exercise.userSide === 0 && x.exercise.budget > 0 && x.status === 'user', x.exercise.fen);
    for (let i = 1; i <= 3; i++) { await p.click('#egCard [data-act="eg-hint"]'); await p.waitForSelector(`#egHint[data-level="${i}"]`, { timeout: 30000 }); }
    x = await tr(p);
    check(tag + '… Tipp bis zum Zug', /^[a-h][1-8][a-h][1-8]$/.test(x.hint.move || '') && (await marks(p)).arrow === 1, JSON.stringify(x.hint));
    await move(p, x.hint.move);
    x = await tr(p);
    check(tag + '… der gezeigte Zug wird beurteilt, und es geht weiter', !!x.verdicts[0] && !x.verdicts[0].lost && (x.result === 'running' || x.result === 'solved') && (await text(p, '#egVerdict')).length > 10, await text(p, '#egVerdict'));
    await noGerman(p, 'Treppenmatt');
    check(tag + 'Kein waagerechtes Rollen (1280 px)', (await overflow(p)) <= 0);
    await p.close();

    // ---------- (d) ohne Web Worker: Die Endspiel-Logik läuft im Hauptfenster ----------
    p = await mk({ locale: L.locale, store: store(), init: 'delete window.Worker; window.Worker = undefined;' });
    await openLesson(p, 'queen');
    x = await startStep(p, 0, SEED);
    check(tag + 'Ohne Web Worker: Aufgabe startet', x.exercise.fen === '8/8/8/8/4K2k/8/8/3Q4 w - - 0 1' && (await pieces(p, 3)) === 3);
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="1"]', { timeout: 30000 });
    x = await playOut(p, 'best');
    check(tag + '… Tipp, Urteile und Antworten kommen, Aufgabe gelöst', x.result === 'solved' && x.reason === 'mate' && x.score === 100 && x.verdicts[0].quality === 'best' && x.progress.done === 1, `${x.result} ${x.score}`);
    await p.close();

    // ---------- (e) Telefon (390 px), dunkel ----------
    p = await mk({ locale: L.locale, store: store({ square: { done: 2, best: 100, t: T0 } }), viewport: { width: 390, height: 844 }, dark: true });
    await p.click('#tabTrain');
    await p.evaluate(() => window.SchachCoach.command('endgames'));
    check(tag + 'Telefon: Befehl „endgames“ führt zum Abschnitt; kein waagerechtes Rollen', (await tabOpen(p, 'Train')) && (await focusIn(p, '#endgameCard')) && (await overflow(p)) <= 0);
    await openLesson(p, 'square');
    check(tag + 'Telefon: Einführung ohne waagerechtes Rollen', (await overflow(p)) <= 0 && (await marks(p)).zone === 25);
    check(tag + 'Telefon: Die Seite selbst wird durch die Aufgabenliste nicht länger als der Bildschirm', await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1));
    x = await startStep(p, 0, SEED);
    await p.click('#egCard [data-act="eg-hint"]');
    await p.waitForSelector('#egHint[data-level="1"]');
    check(tag + 'Telefon: Aufgabe mit Tipp ohne waagerechtes Rollen', (await overflow(p)) <= 0 && (await marks(p)).zone === 25);
    x = await playOut(p, 'best');
    check(tag + 'Telefon: Ergebnis ohne waagerechtes Rollen', x.result === 'solved' && (await overflow(p)) <= 0 && (await p.$eval('#egCard', (e) => e.scrollWidth <= e.clientWidth + 1)));
    await noGerman(p, 'Telefon, Ergebnis');
    await p.click('#tabPlan');
    check(tag + 'Telefon: Reiter „Strategie“ ohne waagerechtes Rollen', (await overflow(p)) <= 0);
    await p.close();

    // ---------- (f) Hinweis nach einer Partie ----------
    for (const name of ['queenStalemate', 'rookLost', 'pawnDraw', 'pawnLost', 'queenSlow', 'plain']) {
      const g = GAMES[name];
      p = await mk({ locale: L.locale, store: store({}, { moves: g.moves, userSide: g.userSide, openingId: 'italienisch', level: 2, result: g.result.type === 'aufgabe' ? g.result : undefined }) });
      await p.waitForFunction(() => !document.querySelector('.board.interactive'));
      const adv = await p.evaluate(() => { const e = document.getElementById('endgameAdvice'); return e ? { lesson: e.dataset.lesson, why: e.dataset.why, text: e.innerText, button: e.querySelector('button').textContent } : null; });
      if (!g.lesson) check(tag + 'Nach einer gewöhnlichen Partie: kein Hinweis auf eine Lektion', adv === null && (await pieces(p)) > 20);
      else {
        check(tag + `Nach der Partie (${name}): Hinweis auf die passende Lektion`, !!adv && adv.lesson === g.lesson && adv.why === g.why && L.adviceKicker.test(adv.text) && L.advice[name].test(adv.text.replace(/\s+/g, ' '))
          && adv.button === L.adviceOpen(L.titles[LESSONS.indexOf(g.lesson)]), adv ? adv.text : 'fehlt');
        if (name === 'queenStalemate') {
          await noGerman(p, 'Hinweis nach der Partie');
          await p.click('#endgameAdviceOpen');
          await p.waitForSelector('#egCard[data-state="intro"][data-lesson="queen"]');
          check(tag + '… der Knopf öffnet die Lektion', (await tr(p)).lesson === 'queen' && !(await p.$('#endgameAdvice')));
          await p.click('#egCard [data-act="train-stop"]');
          check(tag + '… und „Zurück zur Partie“ zeigt wieder die beendete Partie mit dem Hinweis', (await tr(p)) === null && !!(await p.$('#endgameAdvice')) && (await state(p)).game.moves.length === g.moves.length);
        }
      }
      await p.close();
    }

    // ---------- (g) Erster Start: Empfehlung mit Hinweis auf die Endspiel-Grundlagen ----------
    p = await mk({ locale: L.locale });
    await p.waitForSelector('#dlgWelcome[open]');
    await p.evaluate(() => { for (const f of document.querySelectorAll('#dlgWelcome fieldset')) f.querySelector('input[type="radio"]').click(); });
    check(tag + 'Begrüßung: „Ich kenne die Regeln“ gewählt', await p.isChecked('#about-experience-rules'));
    await p.click('#welcomeNext');
    await p.waitForSelector('#welcomeRec');
    check(tag + 'Empfehlung für Einsteiger nennt die Endspiel-Grundlagen', L.tip.test(await text(p, '#welcomeTip')), await text(p, '#welcomeTip'));
    await noGerman(p, 'Empfehlung');
    await p.click('#welcomeBack');
    await p.click('#about-experience-regular');
    await p.click('#welcomeNext');
    await p.waitForSelector('#welcomeRec');
    check(tag + '… für geübte Spieler nicht', !(await p.$('#welcomeTip')));
    await p.close();
  }

  check('Keine Fehler in der Konsole', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
