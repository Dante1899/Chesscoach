// „Eigene Partie einlesen“ im Browser, einmal ganz auf Deutsch und einmal ganz auf Englisch: Einstiege (Reiter „Partie“
// und „Training“, Befehl), Einfügen, Datei wählen, Hineinziehen, Fehlerfälle (kein Schach, unmöglicher Zug mit „Bis hierher
// ansehen“, Partie ab Stellung, zu große Datei), Auswahl aus mehreren Partien, Frage nach der Farbe und gemerkter Name,
// erkannte Eröffnung und andere Wahl, Fortschritt und Abbrechen der Analyse, Rückblick mit Urteilen und Markierungen,
// Übernahme der Fehler ins Fehlertraining, Liste der eingelesenen Partien, unveränderte laufende Partie und Bilanz,
// Neuladen, Sprachwechsel, fremder Text in den Kopfzeilen (kein HTML), Telefonansicht, dunkles Farbschema.
// Aufruf wie tests/e2e.js (Server auf Port 8765). Die Analyse rechnet in den Tests mit kleinem Budget
// (window.SchachCoach.importBudget), damit der Durchlauf kurz bleibt; wo es auf den Fortschritt ankommt, mit dem normalen.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + String(info).replace(/\s+/g, ' ').slice(0, 260) : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
// Eigennamen und Texte aus den Test-Partien selbst (Spielernamen, Turniere) zählen nicht als deutsche Reste
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Légal|tim_lernt_schach|Krüger, Sabine|Öztürk, Deniz|Stadtmeisterschaft Musterstadt|der Wilde|<b>fett<\/b>/g;
const GERMAN = /[äöüßÄÖÜ„]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Partien|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie|Lernpfad|Schritt|Weiter|Aufgabe|Fehler|Datei|Analyse|Gegner|Abbrechen|Erkannt|Buch|Stellung|Stellungen|Sekunden|eingelesen|Eingelesene|Farbe|ohne|Genauigkeit)\b/;
/** Alle sichtbaren Texte und Beschriftungen der Seite samt Ansage; liefert die Zeilen, die deutsch aussehen. */
const germanLines = async (p) => {
  const lines = await p.evaluate(() => {
    const out = (document.body.innerText || '').split('\n');
    for (const el of document.querySelectorAll('[aria-label],[title],[alt],[placeholder],optgroup[label]')) {
      if (!el.getClientRects().length && el.tagName !== 'OPTGROUP') continue;
      for (const a of ['aria-label', 'title', 'alt', 'placeholder', 'label']) if (el.hasAttribute(a)) out.push(el.getAttribute(a));
    }
    for (const el of document.querySelectorAll('dialog[open] option')) out.push(el.textContent);
    out.push(document.getElementById('announce').textContent, document.title);
    const say = document.getElementById('importSay');
    if (say) out.push(say.textContent);
    return out;
  });
  return Array.from(new Set(lines.map((l) => l.trim()).filter((l) => l && GERMAN.test(l.replace(PROPER, '')))));
};
const KEY = 'schachcoach.v1';
const SETTINGS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', predict: 'off', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, onboarded: true };
const FX = path.join(__dirname, 'fixtures');
const fx = (name) => fs.readFileSync(path.join(FX, name), 'utf8');
/** Rechenbudget der Tests: wenige Hundertstelsekunden je Stellung. */
const TINY = { timeMs: 50, minDepth: 2, maxMs: 300, evalMs: 50, evalMaxMs: 200 };
/** Etwas mehr, wenn die Analyse ein paar Sekunden laufen soll (Sprachwechsel mittendrin). */
const MEDIUM = { timeMs: 250, minDepth: 4, maxMs: 700, evalMs: 120, evalMaxMs: 400 };

const ILLEGAL = '[White "Anton"]\n[Black "Berta"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc7 Nf6 *';
const VARIANT = '[Variant "Chess960"]\n[FEN "bnrqkrnb/pppppppp/8/8/8/8/PPPPPPPP/BNRQKRNB w KQkq - 0 1"]\n\n1. e4 e5 *';
// fremder Text mit HTML in den Kopfzeilen: muss wörtlich erscheinen, es darf kein Element daraus entstehen
const XSS = '[Event "<b>fett</b>"]\n[White "<img src=x onerror=window.__xss=1>"]\n[Black "<script>window.__xss=2</script>"]\n[Date "2025.01.05"]\n[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1';

const TXT = {
  de: {
    locale: 'de-DE', other: 'en', title: 'Eigene Partie einlesen', entry: 'Eigene Partie einlesen …', chip: 'Eingelesene Partie', kicker: /Eingelesene Partie/i,
    privacy: /nur auf diesem Gerät gelesen und ausgewertet – nichts davon wird übertragen/, where: /Chess\.com und Lichess bieten bei jeder beendeten Partie/,
    errEmpty: /Der Text ist leer/, errGarbage: /keine Schachzüge gefunden/, errLong: /Der Text ist zu lang/, errVariant: /Schachvariante „Chess960“ wird nicht unterstützt/,
    errPosition: /beginnt nicht in der Grundstellung/, errSize: /Die Datei ist zu groß \(mehr als 200 KB\)/, errKind: /Das ist keine Textdatei/,
    errIllegal: /Zug 4 von Weiß \(„Bxc7“\) ist in dieser Stellung nicht möglich/, partial: 'Bis hierher ansehen (3 Züge)', partialNote: /Besprochen wird der lesebare|Besprochen wird der lesbare Anfang der Notation \(3 Züge\)/,
    pickAsk: /Der Text enthält 4 Partien\. Welche möchtest du besprechen\?/, game1: 'tim_lernt_schach – speedy_gonzo', meta1: '01.06.2024 · Rated Bullet game · 0-1 · 2 Züge', noResult: /ohne Ergebnis/,
    notFromStart: /beginnt nicht in der Grundstellung und kann noch nicht besprochen werden/, skipped: /^Nicht gelesen wurde: /,
    sideAsk: 'Welche Farbe hattest du?', sideW: (n) => `Weiß – ${n}`, sideB: (n) => `Schwarz – ${n}`, youHad: (c, n) => `Du hattest ${c} (${n}).`, white: 'Weiß', black: 'Schwarz',
    noOpening: /keine Eröffnung aus seinem Buch erkannt/, noBook: 'Ohne Eröffnungsbuch', detected: (name, n) => `Erkannt: ${name}, ${n} Züge nach Buch.`, several: /Der Anfang passt zu mehreren Eröffnungen/,
    italian: 'Italienische Partie', openGame: 'Offenes Spiel mit 1…e5', fits: 'Passt zum Anfang der Partie',
    full: /^Gründlich: so genau wie in einer laufenden Partie\. (\d+) Stellungen, /, fast: /^Schnell: kürzere Berechnung; Züge aus dem Eröffnungsbuch werden nicht nachgerechnet\. (\d+) Stellungen, /,
    progress: (n) => new RegExp(`^Zug \\d+ von ${n}$`), quarter: /^Analyse: 25 Prozent, \d+ von 18 Stellungen\.$/, running: /^Die Analyse läuft: 18 Stellungen\.$/, eta: /^Noch (etwa \d+ Sekunden|wenige Sekunden)\.$/,
    canceled: 'Die Analyse wurde abgebrochen.', cancel: 'Analyse abbrechen',
    mated: 'Schachmatt – du hast verloren', resigned: 'Dein Gegner hat aufgegeben', who: (pair, date, c) => `${pair}, ${date} · Du hattest ${c}.`,
    withoutBook: /Besprochen ohne Eröffnungsbuch/, withBook: (n) => `Besprochen mit dem Eröffnungsbuch „${n}“.`,
    take: (n) => `${n} Fehler ins Fehlertraining übernehmen`, taken: (n) => new RegExp(`^${n === 1 ? '1 Fehler steht' : n + ' Fehler stehen'} jetzt im Fehlertraining`), practice: 'Diese Aufgaben jetzt üben',
    yourMove: /^Dein Zug$/i, replyBy: /Antwort von/i, review: /^Rückblick: /, overview: 'Zur Übersicht', back: 'Zurück zur Partie', walk: 'Partie Zug für Zug durchgehen',
    listTitle: 'Eingelesene Partien', listMeta: /^01\.06\.2024 · Genauigkeit \d+ % · ohne Eröffnungsbuch$/, listMetaBook: /^02\.11\.2024 · Genauigkeit \d+ % · Italienische Partie$/, again: (n) => `${n} noch einmal besprechen`,
    showBest: /^\S+ auf dem Brett zeigen$/, refute: 'Widerlegung zeigen', closePreview: 'Vorschau schließen',
    trainRunning: /Du siehst dir eine eingelesene Partie an\./, ready: /^Der Rückblick ist fertig: /, opponent: 'Gegner',
    stored: /Ebenfalls nur auf diesem Gerät gespeichert: /, cleared: 'Namen und eingelesene Partien sind gelöscht.', help: /Eigene Partien einlesen: Hast du anderswo gespielt/,
    krueger: 'Krüger, Sabine – Öztürk, Deniz', date3: '05.01.2025',
    errStored: /Diese gespeicherte Partie lässt sich nicht mehr lesen/, won: 'Schachmatt – du hast gewonnen', metaPlain: 'ohne Eröffnungsbuch', metaBad: 'Genauigkeit 77 % · Italienische Partie',
  },
  en: {
    locale: 'en-US', other: 'de', title: 'Import a game of your own', entry: 'Import a game of your own…', chip: 'Imported game', kicker: /Imported game/i,
    privacy: /read and analyzed on this device only – none of it is transmitted/, where: /Chess\.com and Lichess offer a share or export function/,
    errEmpty: /The text is empty/, errGarbage: /No chess moves were found/, errLong: /The text is too long/, errVariant: /chess variant “Chess960” is not supported/,
    errPosition: /does not start from the initial position/, errSize: /The file is too large \(more than 200 KB\)/, errKind: /This is not a text file/,
    errIllegal: /Move 4 by White \(“Bxc7”\) is not possible in this position/, partial: 'Review up to here (3 moves)', partialNote: /The readable start of the notation will be reviewed \(3 moves\)/,
    pickAsk: /The text contains 4 games\. Which one would you like to review\?/, game1: 'tim_lernt_schach – speedy_gonzo', meta1: 'Jun 1, 2024 · Rated Bullet game · 0-1 · 2 moves', noResult: /no result/,
    notFromStart: /does not start from the initial position and cannot be reviewed yet/, skipped: /^Not read: /,
    sideAsk: 'Which color did you play?', sideW: (n) => `White – ${n}`, sideB: (n) => `Black – ${n}`, youHad: (c, n) => `You played ${c} (${n}).`, white: 'White', black: 'Black',
    noOpening: /did not recognize an opening from its book/, noBook: 'Without an opening book', detected: (name, n) => `Recognized: ${name}, ${n} moves by the book.`, several: /The start fits several openings/,
    italian: 'Italian Game', openGame: 'Open Game with 1…e5', fits: 'Fits the start of the game',
    full: /^Thorough: as precise as in a live game\. (\d+) positions, /, fast: /^Quick: shorter calculation; moves from the opening book are not recalculated\. (\d+) positions, /,
    progress: (n) => new RegExp(`^Move \\d+ of ${n}$`), quarter: /^Analysis: 25 percent, \d+ of 18 positions\.$/, running: /^The analysis is running: 18 positions\.$/, eta: /^(About \d+ seconds left|A few seconds left)\.$/,
    canceled: 'The analysis was canceled.', cancel: 'Cancel analysis',
    mated: 'Checkmate – you lost', resigned: 'Your opponent resigned', who: (pair, date, c) => `${pair}, ${date} · You played ${c}.`,
    withoutBook: /Reviewed without an opening book/, withBook: (n) => `Reviewed with the opening book “${n}”.`,
    take: (n) => `Add ${n} ${n === 1 ? 'mistake' : 'mistakes'} to mistake training`, taken: (n) => new RegExp(`^${n === 1 ? '1 mistake is' : n + ' mistakes are'} now in mistake training`), practice: 'Practice these exercises now',
    yourMove: /^Your move$/i, replyBy: /Reply by/i, review: /^Review: /, overview: 'Go to overview', back: 'Back to the game', walk: 'Go through the game move by move',
    listTitle: 'Imported games', listMeta: /^Jun 1, 2024 · accuracy \d+% · no opening book$/, listMetaBook: /^Nov 2, 2024 · accuracy \d+% · Italian Game$/, again: (n) => `Review ${n} again`,
    showBest: /^Show \S+ on the board$/, refute: 'Show refutation', closePreview: 'Close preview',
    trainRunning: /You are looking at an imported game\./, ready: /^The review is ready: /, opponent: 'Opponent',
    stored: /Also stored on this device only: /, cleared: 'Names and imported games have been deleted.', help: /Importing your own games: Did you play somewhere else/,
    krueger: 'Krüger, Sabine – Öztürk, Deniz', date3: 'Jan 5, 2025',
    errStored: /This saved game can no longer be read/, won: 'Checkmate – you won', metaPlain: 'no opening book', metaBad: 'accuracy 77% · Italian Game',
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
  const text = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.trim() : ''; }, sel);
  const announce = (p) => p.textContent('#announce');
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const flipped = (p) => p.evaluate(() => { const r = (q) => document.querySelector(`[data-sq="${q}"]`).getBoundingClientRect(); return r('a8').top > r('a1').top; });
  const focusId = (p) => p.evaluate(() => (document.activeElement ? document.activeElement.id || document.activeElement.getAttribute('data-act') || document.activeElement.tagName : ''));
  const saved = (p) => p.waitForTimeout(450); // gespeichert wird mit kurzer Verzögerung
  const reloadSaved = async (p) => { await saved(p); await p.reload(); await p.waitForSelector('.board .piece'); };
  const play = async (p, uci) => {
    const n0 = (await state(p)).game.moves.length;
    await mv(p, uci.slice(0, 2), uci.slice(2, 4));
    await p.waitForFunction((n) => { const s = window.SchachCoach.state(); return (s.game.moves.length >= n + 2 || !!s.game.result) && (!!s.game.result || !!document.querySelector('.board.interactive')); }, n0, { timeout: 30000 });
  };
  /** Unterschiede zweier Spielstände (für die Fehlermeldung). */
  const diff = (a, b2) => {
    const out = [];
    const walk = (x, y, where) => {
      if (JSON.stringify(x) === JSON.stringify(y)) return;
      if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set(Object.keys(x).concat(Object.keys(y)))) walk(x[k], y[k], where + '.' + k); return; }
      out.push(`${where}: ${String(JSON.stringify(x)).slice(0, 60)} → ${String(JSON.stringify(y)).slice(0, 60)}`);
    };
    walk(JSON.parse(a), JSON.parse(b2), 'game');
    return out.join(' ¦ ');
  };
  const gameOf = async (p) => JSON.stringify((await state(p)).game);
  /** Kern eines Spielstands: Züge, Urteile, Ausgang – ohne das, was der Coach zur aktuellen Stellung nach dem Neuladen neu berechnet. */
  const core = (json) => { const g = JSON.parse(json); return JSON.stringify({ moves: g.moves, fb: Object.keys(g.fb || {}).map((k) => [k, g.fb[k].quality, g.fb[k].label]), result: g.result || null, side: g.userSide, opening: g.openingId, status: g.status }); };
  /** Spielstand, sobald er sich nicht mehr ändert: Empfehlung und Bewertung zur aktuellen Stellung treffen nach dem Zug ein. */
  const settled = async (p) => {
    await p.waitForFunction(() => { const g = window.SchachCoach.state().game; return !!g.result || g.evals[g.moves.length] !== undefined; }, null, { timeout: 30000 });
    let last = await gameOf(p);
    for (let i = 0; i < 40; i++) { await p.waitForTimeout(400); const now = await gameOf(p); if (now === last) return now; last = now; }
    return last;
  };
  /** Lernstand ohne die Felder, die das Einlesen ändern darf (eigene Liste; Aufgabensammlung erst nach der Übernahme). */
  const profileOf = async (p, withBank) => { const pr = (await state(p)).profile; delete pr.imports; if (!withBank) delete pr.bank; return JSON.stringify(pr); };
  const budget = (p, v) => p.evaluate((x) => { window.SchachCoach.importBudget = x; }, v);
  const dlgOpen = (p) => p.evaluate(() => document.getElementById('dlgImport').open);
  const step = (p, name) => p.waitForSelector(`#dlgImport[open][data-step="${name}"]`, { timeout: 15000 });
  const openDlg = async (p) => { await p.evaluate(() => window.SchachCoach.command('import')); await step(p, 'input'); };
  const closeDlg = async (p) => { await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.getElementById('dlgImport').open); };
  const paste = async (p, pgn) => { await p.fill('#importText', pgn); await p.click('#importNext'); };
  const error = (p) => p.evaluate(() => { const e = document.getElementById('importError'); return e && !e.hidden ? e.innerText.trim() : ''; });
  const review = (p) => p.waitForSelector('#importCard', { timeout: 120000 });
  const tab = async (p, name) => { await p.click('#tab' + name); };
  /** Elemente, die aus fremdem Text entstanden sein könnten. */
  const foreign = (p) => p.evaluate(() => ({ img: document.querySelectorAll('img:not([src^="img/pieces/"])').length, script: document.scripts.length, b: document.querySelectorAll('#dlgImport b b, .imp-names *, .player-name *, #importWho *, #importList .linkbtn *').length, flag: window.__xss }));
  const inViewport = (p, sel) => p.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(); return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.width > 0; }, sel);

  for (const lang of ['de', 'en']) {
    const X = TXT[lang], tag = `[${lang}] `;
    const clean = async (p, name) => { if (lang !== 'en') return; const g = await germanLines(p); check(tag + name, g.length === 0, g.slice(0, 4).join(' ¦ ')); };
    const store = () => ({ v: 1, settings: Object.assign({ lang }, SETTINGS), profile: { v: 1, games: [], bank: [], drills: {} } });

    // =====================================================================================================
    // (A) 1280 px: Einstiege, Fehlerfälle, Auswahl, Farbe, Rückblick, Fehlertraining, Liste
    // =====================================================================================================
    let p = await mk({ locale: X.locale, store: store(), fixRandom: true });
    await budget(p, TINY);
    await play(p, 'e2e4'); await play(p, 'g1f3');
    let game0 = await settled(p);
    const prof0 = await profileOf(p), profBank0 = await profileOf(p, true);
    const foreign0 = await foreign(p);
    const trainOrder = () => p.$$eval('#panelTrain > section', (els) => els.map((e) => e.id).join(' '));

    // ----- Einstiege -----
    await tab(p, 'Game');
    check(tag + 'Reiter „Partie“: Schaltfläche zum Einlesen', (await p.textContent('#btnImportGame')) === X.entry);
    await p.focus('#btnImportGame'); await p.keyboard.press('Enter');
    await step(p, 'input');
    check(tag + 'Dialog offen, Titel und Fokus im Textfeld', (await p.textContent('#importTitle')) === X.title && (await focusId(p)) === 'importText', await focusId(p));
    check(tag + 'Dialog ist beschriftet (aria-labelledby)', await p.evaluate(() => { const d = document.getElementById('dlgImport'); return d.getAttribute('aria-labelledby') === 'importTitle' && d.matches(':modal'); }));
    check(tag + 'Hinweis: nichts verlässt das Gerät', X.privacy.test(await p.textContent('#importPrivacy')));
    check(tag + 'Hilfe: wo die Notation zu finden ist, ohne Links', X.where.test(await p.textContent('#importWhere')) && (await p.$$('#dlgImport a')).length === 0);
    check(tag + 'Dateiauswahl nimmt .pgn und .txt', (await p.getAttribute('#importFile', 'accept')) === '.pgn,.txt,text/plain');
    await clean(p, 'Dialog (Eingabe) ohne deutsche Texte');
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.getElementById('dlgImport').open);
    check(tag + 'Escape schließt den Dialog', (await state(p)).import === null);
    await tab(p, 'Train');
    check(tag + 'Reiter „Training“: Abschnitte unverändert, Einstieg im Fortschritt', (await trainOrder()) === 'pathCard practiceCard trapsCard bankCard endgameCard progressCard'
      && (await p.$eval('#progressCard #btnImportTrain', (e) => e.textContent)) === X.entry && (await p.textContent('#importsTitle')) === X.listTitle && (await p.$('#importList')) === null, await trainOrder());
    await p.click('#btnImportTrain');
    await step(p, 'input');
    await p.click('#dlgImport .dialog-head button');
    await p.waitForFunction(() => !document.getElementById('dlgImport').open);
    await p.waitForFunction(() => window.SchachCoach.state().import === null);
    check(tag + 'Kreuz schließt den Dialog', true);
    await openDlg(p);
    check(tag + 'Befehl „import“ öffnet den Dialog', await dlgOpen(p));
    await p.evaluate(() => window.SchachCoach.command('import'));
    check(tag + 'zweiter Aufruf lässt den offenen Dialog stehen', (await dlgOpen(p)) && (await state(p)).import.step === 'input');

    // ----- Fehlerfälle -----
    await p.click('#importNext');
    check(tag + 'leeres Feld: Meldung neben dem Feld', X.errEmpty.test(await error(p)) && (await p.getAttribute('#importText', 'aria-invalid')) === 'true'
      && (await p.getAttribute('#importError', 'role')) === 'alert' && (await focusId(p)) === 'importText', await error(p));
    await paste(p, 'hello world, this is not chess');
    check(tag + 'kein Schach: Meldung', X.errGarbage.test(await error(p)) && (await state(p)).import.step === 'input', await error(p));
    check(tag + 'der eingegebene Text bleibt stehen', (await p.inputValue('#importText')) === 'hello world, this is not chess');
    await clean(p, 'Fehlermeldung ohne deutsche Texte');
    await p.evaluate(() => { document.getElementById('importText').value = '1. e4 e5 '.repeat(22300); });
    await p.click('#importNext');
    check(tag + 'zu langer Text: Meldung', X.errLong.test(await error(p)), await error(p));
    await paste(p, VARIANT);
    check(tag + 'Schachvariante: freundliche Absage', X.errVariant.test(await error(p)), await error(p));
    await p.setInputFiles('#importFile', path.join(FX, 'from-position.pgn'));
    await p.waitForFunction(() => { const e = document.getElementById('importError'); return e && !e.hidden && /Grundstellung|initial position/.test(e.textContent); });
    check(tag + 'Partie ab Stellung: freundliche Absage', X.errPosition.test(await error(p)) && (await p.$('#importPartial')) === null, await error(p));
    await p.setInputFiles('#importFile', { name: 'gross.pgn', mimeType: 'application/x-chess-pgn', buffer: Buffer.from('1. e4 e5 2. Nf3 Nc6 '.repeat(10001)) });
    await p.waitForFunction(() => /200 KB/.test(document.getElementById('importError').textContent));
    check(tag + 'zu große Datei: Meldung, nichts gelesen', X.errSize.test(await error(p)) && (await state(p)).import.step === 'input', await error(p));
    await p.setInputFiles('#importFile', { name: 'bild.pgn', mimeType: 'text/plain', buffer: Buffer.from([80, 75, 3, 4, 0, 0, 0, 0, 49, 46, 32, 101, 52]) });
    await p.waitForFunction(() => /Textdatei|text file/.test(document.getElementById('importError').textContent));
    check(tag + 'keine Textdatei: Meldung', X.errKind.test(await error(p)), await error(p));
    await clean(p, 'Meldungen zur Datei ohne deutsche Texte');
    await paste(p, ILLEGAL);
    check(tag + 'unmöglicher Zug: Meldung nennt den Zug', X.errIllegal.test(await error(p)), await error(p));
    check(tag + '… mit „Bis hierher ansehen“', (await p.textContent('#importPartial')) === X.partial);
    await p.click('#importPartial');
    await step(p, 'side');
    check(tag + '… führt zur Frage nach der Farbe', (await p.textContent('#importSideAsk')) === X.sideAsk && (await p.textContent('#importSideW')) === X.sideW('Anton') && (await p.textContent('#importSideB')) === X.sideB('Berta')
      && (await focusId(p)) === 'importSideW', await text(p, '#dlgImport .dialog-body'));
    await p.keyboard.press('Enter');
    await step(p, 'options');
    check(tag + '… und bespricht den lesbaren Anfang', X.partialNote.test(await p.textContent('#importPartialNote')) && (await focusId(p)) === 'importStart', await p.textContent('#importPartialNote'));
    await clean(p, 'Einstellungen der Analyse ohne deutsche Texte');
    await p.click('#importBack');
    await step(p, 'input');
    check(tag + '„Zurück“ führt zur Eingabe, Text bleibt, Meldung weg', (await p.inputValue('#importText')) === ILLEGAL && (await error(p)) === '');

    // ----- mehrere Partien -----
    await paste(p, fx('multi.pgn') + '\n\n' + fx('from-position.pgn') + '\n\n' + ILLEGAL);
    await step(p, 'pick');
    const games = await p.$$eval('#importGames .imp-game', (els) => els.map((e) => ({ names: e.querySelector('.imp-names').textContent, meta: e.querySelector('.imp-meta').textContent, off: e.disabled })));
    check(tag + 'Auswahl: vier Partien mit Namen, Datum, Turnier, Ergebnis, Länge', X.pickAsk.test(await p.textContent('#importPickAsk')) && games.length === 4 && games[0].names === X.game1 && games[0].meta === X.meta1
      && games[1].names === 'speedy_gonzo – tim_lernt_schach' && X.noResult.test(games[2].meta), JSON.stringify(games));
    check(tag + '… Partie ab Stellung ist gesperrt, mit Begründung', games[3] && games[3].off && X.notFromStart.test(games[3].meta) && !games[0].off, JSON.stringify(games[3]));
    check(tag + '… eine Zeile zur nicht gelesenen Partie', X.skipped.test(await p.textContent('#importMore')) && /Bxc7/.test(await p.textContent('#importMore')), await p.textContent('#importMore'));
    check(tag + '… Fokus auf der ersten Partie', (await focusId(p)) === 'importGame0', await focusId(p));
    await clean(p, 'Auswahl ohne deutsche Texte');
    await p.keyboard.press('Enter');
    await step(p, 'side');
    check(tag + 'kein Name gemerkt: Frage nach der Farbe mit beiden Namen', (await p.textContent('#importSideW')) === X.sideW('tim_lernt_schach') && (await p.textContent('#importSideB')) === X.sideB('speedy_gonzo'));
    await clean(p, 'Frage nach der Farbe ohne deutsche Texte');
    await p.click('#importBack');
    await step(p, 'pick');
    check(tag + '„Zurück“ führt wieder zur Auswahl', (await p.$$('#importGames .imp-game')).length === 4);
    await p.click('#importGame0');
    await step(p, 'side');
    await p.click('#importSideW');
    await step(p, 'options');
    check(tag + 'Einstellungen: Partie, Seite, keine Eröffnung erkannt, ohne Buch vorgewählt', (await p.$eval('#importGameLine b', (e) => e.textContent)) === X.game1
      && (await p.textContent('#importSideLine')).startsWith(X.youHad(X.white, 'tim_lernt_schach')) && X.noOpening.test(await p.textContent('#importDetected'))
      && (await p.inputValue('#importOpening')) === '' && (await p.$eval('#importOpening', (e) => e.selectedOptions[0].textContent)) === X.noBook, await text(p, '#dlgImport .dialog-body'));
    check(tag + '… Schätzung nennt die Zahl der Stellungen', X.full.test(await p.textContent('#importEstimate')) && +X.full.exec(await p.textContent('#importEstimate'))[1] === 2, await p.textContent('#importEstimate'));
    await p.keyboard.press('Enter'); // Fokus steht auf „Analyse starten“
    await review(p);

    // ----- Rückblick -----
    let s = await state(p);
    check(tag + 'Rückblick als Training über der Partie', s.training && s.training.kind === 'import' && s.import === null && !(await dlgOpen(p)) && s.training.side === 0 && s.training.moves.length === 4 && s.training.lang === lang, JSON.stringify(s.training).slice(0, 200));
    check(tag + 'gespeichert bleibt die laufende Partie', JSON.stringify(s.game) === game0, diff(game0, JSON.stringify(s.game)));
    check(tag + 'Überschrift und Kopfzeile', (await p.textContent('#importHeadline')) === X.mated && (await p.textContent('#importWho')) === X.who(X.game1, lang === 'de' ? '01.06.2024' : 'Jun 1, 2024', X.white)
      && X.kicker.test(await text(p, '#importCard .kicker')) && X.withoutBook.test(await p.textContent('#importBook')), (await p.textContent('#importHeadline')) + ' | ' + (await p.textContent('#importWho')));
    check(tag + 'Kopf der Seite und Namen am Brett', (await p.textContent('#chipSide')) === X.chip && (await text(p, '#playerTop .player-name')) === 'speedy_gonzo' && (await text(p, '#playerBottom .player-sub')) === `${X.white} · tim_lernt_schach`
      && !(await flipped(p)), (await text(p, '#playerTop')) + ' | ' + (await text(p, '#playerBottom')));
    check(tag + 'Ansage und Fokus im Coach-Reiter', X.ready.test(await announce(p)) && (await p.getAttribute('#tabCoach', 'aria-selected')) === 'true', await announce(p));
    check(tag + 'Urteile zu beiden eigenen Zügen, Fehler erkannt', Object.keys(s.training.fb).length === 2 && s.training.mistakes >= 1 && s.training.evals >= 2, `fb ${Object.keys(s.training.fb)} mistakes ${s.training.mistakes} evals ${s.training.evals}`);
    check(tag + 'Auswertung in Zahlen', (await p.$$('#importCard .stat')).length >= 5 && (await p.$$('#importMoments li')).length >= 1, await text(p, '#importCard .stats'));
    check(tag + 'Züge und Tipp sind im Rückblick gesperrt', await p.evaluate(() => document.getElementById('btnHint').disabled && document.getElementById('btnUndo').disabled && document.getElementById('btnResign').disabled && !document.querySelector('.board.interactive')));
    await clean(p, 'Rückblick (Übersicht) ohne deutsche Texte');
    check(tag + 'Lernstand: Bilanz, Lernpfad und Sammlung unverändert', (await profileOf(p, true)) === profBank0, diff(profBank0, await profileOf(p, true)));
    s = await state(p);
    check(tag + 'Lernstand: Eintrag in der eigenen Liste, Name gemerkt', s.profile.imports.list.length === 1 && s.profile.imports.list[0].white === 'tim_lernt_schach' && s.profile.imports.list[0].op === 'frei'
      && s.profile.imports.list[0].moves === 'f2f3 e7e5 g2g4 d8h4' && JSON.stringify(s.profile.imports.names) === '["tim_lernt_schach"]' && s.profile.games.length === 0, JSON.stringify(s.profile.imports));

    // Zug für Zug: Urteil, Antwort, Markierungen, Verlauf
    check(tag + 'Schaltfläche zum Durchgehen', (await p.textContent('[data-act="import-walk"]')) === X.walk);
    await p.click('[data-act="import-walk"]');
    await p.waitForFunction(() => window.SchachCoach.state().training.view === 1);
    const walk = await p.evaluate(() => Array.from(document.querySelectorAll('#panelCoach .card')).map((c) => ({ kicker: (c.querySelector('.kicker') || {}).textContent || '', head: (c.querySelector('.move-head') || {}).textContent || '', badge: !!c.querySelector('.badge'), text: c.innerText })));
    check(tag + 'Zug 1: Urteil des Coachs mit Text', walk.length >= 1 && X.yourMove.test(walk[0].kicker) && /^1\. f3/.test(walk[0].head) && walk[0].badge && walk[0].text.split('\n').length >= 3, JSON.stringify(walk[0]).slice(0, 240));
    check(tag + 'Leiste: Rückblick mit „Zur Übersicht“', X.review.test(await text(p, '#strip')) && (await p.textContent('#strip [data-act="view-end"]')) === X.overview, await text(p, '#strip'));
    check(tag + 'Bewertungsleiste ist im Rückblick sichtbar', await p.evaluate(() => !document.getElementById('evalbar').classList.contains('off')));
    await clean(p, 'Rückblick (Zug) ohne deutsche Texte');
    await p.keyboard.press('ArrowRight');
    await p.waitForFunction(() => window.SchachCoach.state().training.view === 2);
    const reply = await p.evaluate(() => Array.from(document.querySelectorAll('#panelCoach .card')).map((c) => ((c.querySelector('.kicker') || {}).textContent || '') + ': ' + ((c.querySelector('.move-head') || {}).textContent || '')));
    check(tag + 'einen Schritt weiter: die Antwort des Gegners mit Erklärung', reply.some((c) => X.replyBy.test(c) && /1… e5/.test(c)) && X.review.test(await text(p, '#strip')), reply.join(' | '));
    await clean(p, 'Rückblick (Antwort) ohne deutsche Texte');
    await p.keyboard.press('ArrowRight');
    await p.waitForFunction(() => window.SchachCoach.state().training.view === 3);
    const second = await text(p, '#panelCoach');
    check(tag + 'Pfeiltasten blättern: Zug 2 mit seinem Urteil', /2\. g4/.test(second), second.slice(0, 160));
    // Vorschau des besseren Zugs: danach wieder beim besprochenen Zug, nicht am Ende der Partie
    const shows = await p.$$eval('#panelCoach .card .actions button', (els) => els.map((e) => e.textContent));
    check(tag + 'Zug 2: Schaltflächen zum Zeigen des besseren Zugs und der Widerlegung', shows.some((x) => X.showBest.test(x)) && shows.includes(X.refute), shows.join(' | '));
    await p.click(`#panelCoach .card .actions button:has-text("${X.refute}")`);
    await p.waitForSelector('#strip [data-act="preview-end"]');
    check(tag + '… Vorschau läuft auf dem Brett', (await p.textContent('#strip [data-act="preview-end"]')) === X.closePreview && (await state(p)).training.kind === 'import');
    await clean(p, 'Vorschau im Rückblick ohne deutsche Texte');
    await p.click('#strip [data-act="preview-end"]');
    await p.waitForFunction(() => !document.querySelector('#strip [data-act="preview-end"]'));
    check(tag + '… nach dem Schließen wieder bei Zug 2', (await state(p)).training.view === 3 && (await text(p, '#panelCoach')) === second && X.review.test(await text(p, '#strip')), String((await state(p)).training.view));
    // Sprachwechsel im Rückblick: alle Texte neu, Stelle bleibt
    await p.evaluate((l) => window.SchachCoach.language(l), X.other);
    s = await state(p);
    const O = TXT[X.other];
    check(tag + 'Sprachwechsel im Rückblick: Texte in der anderen Sprache, Stelle bleibt', s.training.kind === 'import' && s.training.lang === X.other && s.training.view === 3 && s.training.title === O.mated
      && O.yourMove.test(await text(p, '#panelCoach .card .kicker')) && (await p.textContent('#chipSide')) === O.chip && (await p.textContent('#strip [data-act="view-end"]')) === O.overview, JSON.stringify({ lang: s.training.lang, view: s.training.view, title: s.training.title }));
    if (lang === 'de') { const g = await germanLines(p); check(tag + '… auf Englisch ohne deutsche Texte', g.length === 0, g.slice(0, 4).join(' ¦ ')); }
    await p.click('#strip [data-act="view-end"]');
    await p.waitForSelector('#importCard');
    check(tag + '… Übersicht ebenfalls', (await p.textContent('#importHeadline')) === O.mated && (await p.getAttribute('#importCard', 'data-lang')) === X.other);
    if (lang === 'de') { const g = await germanLines(p); check(tag + '… Übersicht auf Englisch ohne deutsche Texte', g.length === 0, g.slice(0, 4).join(' ¦ ')); }
    await p.evaluate((l) => window.SchachCoach.language(l), lang);
    await p.keyboard.press('ArrowLeft');
    await p.waitForFunction(() => window.SchachCoach.state().training.view === 3);
    check(tag + 'zurück in der Sprache: derselbe Text wie vorher', (await text(p, '#panelCoach')) === second, (await text(p, '#panelCoach')).slice(0, 160));
    // die unterbrochene Partie wird beim Sprachwechsel mit übersetzt; ihre Züge bleiben dieselben
    check(tag + '… die unterbrochene Partie behält ihre Züge', JSON.stringify((await state(p)).game.moves) === JSON.stringify(JSON.parse(game0).moves));
    game0 = await gameOf(p);
    await tab(p, 'Game');
    const list = await p.evaluate(() => ({ moves: document.querySelectorAll('.movetable .mv').length, marks: Array.from(document.querySelectorAll('.movetable .mv .q')).map((e) => e.className.replace(/^q\s*/, '')),
      graph: !!document.getElementById('evalGraph'), kicker: document.getElementById('gameKicker').textContent, copy: !!document.getElementById('btnCopyPgn'), entry: !!document.getElementById('btnImportGame'), current: (document.querySelector('.movetable .mv.current') || {}).textContent }));
    check(tag + 'Reiter „Partie“: Mitschrift mit Markierungen an den eigenen Zügen', list.moves === 4 && list.marks[0] !== '' && list.marks[2] !== '' && list.marks[1] === '' && list.marks[3] === '' && /blunder|mistake/.test(list.marks.join(' ')), JSON.stringify(list));
    check(tag + '… Verlaufskurve, Kopfzeile mit den Namen, Einlesen erreichbar', list.graph && list.kicker.includes('tim_lernt_schach – speedy_gonzo') && list.entry && !list.copy && /g4/.test(list.current || ''), JSON.stringify(list));
    await p.click('.movetable .mv:nth-of-type(1)');
    await p.waitForFunction(() => window.SchachCoach.state().training.view === 1);
    check(tag + 'Antippen eines Zugs springt zur Stellung', true);
    await clean(p, 'Reiter „Partie“ im Rückblick ohne deutsche Texte');
    await tab(p, 'Train');
    check(tag + 'Reiter „Training“ im Rückblick: Hinweis und Liste', X.trainRunning.test(await text(p, '#panelTrain')) && (await p.$$('#importList li')).length === 1, (await text(p, '#panelTrain')).slice(0, 200));
    await clean(p, 'Reiter „Training“ im Rückblick ohne deutsche Texte');
    await tab(p, 'Plan');
    await clean(p, 'Reiter „Strategie“ im Rückblick ohne deutsche Texte');
    await tab(p, 'Coach');
    await p.click('#strip [data-act="view-end"]');
    await p.waitForSelector('#importCard');

    // ----- Fehler ins Fehlertraining -----
    const n = (await state(p)).training.mistakes;
    check(tag + 'eine Schaltfläche: N Fehler übernehmen', (await p.textContent('#btnImportMistakes')) === X.take(n) && (await p.$$('#importMistakes button')).length === 1, await p.textContent('#btnImportMistakes'));
    await p.click('#btnImportMistakes');
    s = await state(p);
    check(tag + 'Sammlung wächst um N Aufgaben', s.profile.bank.length === n && s.training.taken && X.taken(n).test(await p.textContent('#importTaken')) && (await p.$('#btnImportMistakes')) === null, `bank ${s.profile.bank.length}, n ${n}`);
    check(tag + '… Ansage und Fokus auf „jetzt üben“', X.taken(n).test(await announce(p)) && (await focusId(p)) === 'import-train' && (await p.textContent('[data-act="import-train"]')) === X.practice, (await announce(p)) + ' | ' + (await focusId(p)));
    check(tag + '… Bilanz und Lernpfad weiter unverändert', (await profileOf(p)) === prof0, diff(prof0, await profileOf(p)));
    await clean(p, 'Übernahme ohne deutsche Texte');
    await p.click('[data-act="import-train"]');
    await p.waitForSelector('#puzzleCard[data-state="ask"]');
    s = await state(p);
    check(tag + 'eine übernommene Aufgabe startet im Fehlertraining', s.training.kind === 'puzzle' && s.training.status === 'user' && ['', 'f2f3', 'f2f3 e7e5'].includes(s.training.moves.join(' ')) && JSON.stringify(s.game) === game0, JSON.stringify(s.training).slice(0, 200));
    await clean(p, 'Aufgabe aus der eingelesenen Partie ohne deutsche Texte');
    await p.click('#puzzleCard [data-act="train-stop"]');
    await p.waitForFunction(() => !window.SchachCoach.state().training);
    check(tag + 'Zurück zur Partie: laufende Partie genau wie vorher', (await gameOf(p)) === game0 && !(await flipped(p)) && (await p.$('.board.interactive')) !== null && (await p.textContent('#chipSide')) !== X.chip, diff(game0, await gameOf(p)));
    await play(p, 'f1c4');
    s = await state(p);
    check(tag + '… und sie geht normal weiter (Coach bewertet den nächsten Zug)', s.game.moves.length === 6 && !!s.game.fb && Object.keys(s.game.fb).length === 3, JSON.stringify(Object.keys(s.game.fb || {})));
    game0 = await settled(p);

    // ----- Liste im Reiter „Training“ -----
    await tab(p, 'Train');
    let items = await p.$$eval('#importList li', (els) => els.map((e) => ({ name: e.querySelector('.linkbtn').textContent, label: e.querySelector('.linkbtn').getAttribute('aria-label'), meta: e.querySelector('.imp-meta').textContent })));
    check(tag + 'Liste „Eingelesene Partien“: Namen, Datum, Genauigkeit, Eröffnung', items.length === 1 && items[0].name === X.game1 && items[0].label === X.again(X.game1) && X.listMeta.test(items[0].meta) && (await trainOrder()) === 'pathCard practiceCard trapsCard bankCard endgameCard progressCard'
      && (await p.$('#progressCard #importList')) !== null, JSON.stringify(items));
    await clean(p, 'Reiter „Training“ mit Liste ohne deutsche Texte');

    // ----- gemerkter Name, erkannte Eröffnung, andere Wahl -----
    await p.click('#btnImportTrain');
    await step(p, 'input');
    await paste(p, fx('multi.pgn'));
    await step(p, 'pick');
    check(tag + 'drei Partien, keine Zeile zu ausgelassenen', (await p.$$('#importGames .imp-game')).length === 3 && (await p.$('#importMore')) === null);
    await p.click('#importGame1');
    await step(p, 'options');
    const openName = await p.$eval('#importOpening', (e) => e.selectedOptions[0].textContent);
    check(tag + 'gemerkter Name: Seite ohne Frage erkannt (Schwarz)', (await p.getAttribute('#importSideLine', 'data-side')) === 'b' && (await p.textContent('#importSideLine')).startsWith(X.youHad(X.black, 'tim_lernt_schach')));
    check(tag + 'Eröffnung erkannt und vorgewählt', (await p.textContent('#importDetected')) === X.detected(X.openGame, 6) && openName === X.openGame && (await p.inputValue('#importOpening')) === 'offenes-spiel', (await p.textContent('#importDetected')) + ' | ' + openName);
    await p.click('#importSideChange');
    await step(p, 'side');
    await p.click('#importSideW');
    await step(p, 'options');
    const groups = await p.$$eval('#importOpening optgroup', (els) => els.map((g) => ({ label: g.label, ids: Array.from(g.children).map((o) => o.value) })));
    const all = await p.$$eval('#importOpening option', (els) => els.map((o) => o.value));
    check(tag + '„ändern“: andere Seite, andere Eröffnung (Italienisch, 6 Züge nach Buch)', (await p.getAttribute('#importSideLine', 'data-side')) === 'w' && (await p.textContent('#importDetected')) === X.detected(X.italian, 6) && (await p.inputValue('#importOpening')) === 'italienisch');
    check(tag + 'Auswahl: erst die passenden, dann die übrigen dieser Farbe, zuletzt „ohne Buch“', groups.length === 2 && groups[0].label === X.fits && groups[0].ids[0] === 'italienisch' && groups[0].ids.includes('spanisch') && groups[1].ids.length > 0
      && !groups[1].ids.includes('italienisch') && !all.includes('sizilianisch') && !all.includes('offenes-spiel') && all[all.length - 1] === '' && new Set(all).size === all.length, JSON.stringify(groups).slice(0, 240));
    const steps = async () => { const tx = await p.textContent('#importEstimate'); const m = X.full.exec(tx) || X.fast.exec(tx); return m ? +m[1] : -1; };
    const fullSteps = await steps();
    await p.click('label:has(#importDepth-fast)');
    const fastSteps = await steps();
    check(tag + 'Gründlich und Schnell: ehrliche Angabe, Schnell lässt die Buchzüge aus', X.fast.test(await p.textContent('#importEstimate')) && fullSteps === 6 && fastSteps === 0, `${fullSteps} / ${fastSteps} – ${await p.textContent('#importEstimate')}`);
    await p.selectOption('#importOpening', '');
    check(tag + 'ohne Buch rechnet auch „Schnell“ jede Stellung', (await steps()) === 6, await p.textContent('#importEstimate'));
    await clean(p, 'Einstellungen mit erkannter Eröffnung ohne deutsche Texte');
    await p.click('#importSideChange');
    await step(p, 'side');
    await p.click('#importSideB');
    await step(p, 'options');
    await p.selectOption('#importOpening', '');
    await p.click('#importStart');
    await review(p);
    s = await state(p);
    check(tag + 'andere Wahl gilt: Rückblick ohne Eröffnungsbuch, aus Sicht von Schwarz', s.training.kind === 'import' && s.training.side === 1 && !s.training.book && X.withoutBook.test(await p.textContent('#importBook')) && (await flipped(p))
      && (await text(p, '#playerTop .player-name')) === 'speedy_gonzo' && (await text(p, '#playerBottom .player-sub')) === `${X.black} · tim_lernt_schach`, JSON.stringify({ side: s.training.side, book: s.training.book }));
    check(tag + 'Liste hat zwei Einträge, Namen bleiben einmalig', s.profile.imports.list.length === 2 && s.profile.imports.names.length === 1 && s.profile.imports.list[1].side === 1, JSON.stringify(s.profile.imports.list.map((e) => [e.white, e.side, e.op])));
    await clean(p, 'Rückblick aus Sicht von Schwarz ohne deutsche Texte');
    // dieselbe Partie noch einmal, mitten im Rückblick: als Weiß, mit Buch und „Schnell“ – alle Züge stehen im Buch, nichts zu rechnen
    await openDlg(p);
    await paste(p, fx('multi.pgn'));
    await step(p, 'pick');
    await p.click('#importGame1');
    await step(p, 'options');
    await p.click('#importSideChange');
    await step(p, 'side');
    await p.click('#importSideW');
    await step(p, 'options');
    await p.click('label:has(#importDepth-fast)');
    await p.click('#importStart');
    await p.waitForSelector('#importCard[data-side="w"]', { timeout: 60000 });
    s = await state(p);
    check(tag + 'neuer Rückblick über dem alten: nur Buchzüge, nichts zu rechnen', s.training.kind === 'import' && s.training.side === 0 && s.training.book && s.training.opening === 'italienisch' && Object.keys(s.training.fb).length === 6
      && Object.keys(s.training.fb).every((k) => s.training.fb[k].quality === 'book') && !(await flipped(p)) && JSON.stringify(s.game) === game0, JSON.stringify(Object.keys(s.training.fb).map((k) => s.training.fb[k].quality)));
    check(tag + '… die bestätigte Seite merkt sich auch diesen Namen', JSON.stringify(s.profile.imports.names) === '["speedy_gonzo","tim_lernt_schach"]', JSON.stringify(s.profile.imports.names));
    check(tag + '… dieselbe Partie ersetzt ihren Eintrag in der Liste', s.profile.imports.list.length === 2 && s.profile.imports.list[1].side === 0 && s.profile.imports.list[1].op === 'italienisch', JSON.stringify(s.profile.imports.list.map((e) => [e.white, e.side, e.op])));

    // ----- Neuladen im Rückblick -----
    await reloadSaved(p);
    await budget(p, TINY);
    s = await state(p);
    check(tag + 'Neuladen im Rückblick: zurück in der laufenden Partie', !s.training && s.import === null && core(JSON.stringify(s.game)) === core(game0) && s.game.moves.length === 6 && !(await dlgOpen(p)) && (await p.$('#importCard')) === null && (await p.$('.board.interactive')) !== null && !(await flipped(p)), diff(game0, JSON.stringify(s.game)));
    check(tag + '… Liste und Name sind gespeichert', s.profile.imports.list.length === 2 && JSON.stringify(s.profile.imports.names) === '["speedy_gonzo","tim_lernt_schach"]' && s.profile.bank.length === n, JSON.stringify(s.profile.imports.names));
    // nach dem Neuladen bewertet der Coach die aktuelle Stellung neu (Bewertung und Empfehlung können sich leicht ändern):
    // bis zum nächsten Zug zählt deshalb der Kern des Spielstands
    game0 = core(game0);

    // ----- Datei wählen, Eröffnungsbuch behalten -----
    await openDlg(p);
    await p.setInputFiles('#importFile', path.join(FX, 'chesscom-live.pgn'));
    await step(p, 'side');
    check(tag + 'Datei gewählt: Partie gelesen, Farbe gefragt (anderer Name)', (await p.textContent('#importSideW')) === X.sideW('anna_k84') && (await p.$eval('#importGameLine b', (e) => e.textContent)) === 'anna_k84 – BenTheRook');
    await p.click('#importSideW');
    await step(p, 'options');
    check(tag + 'erkannt: Italienische Partie, 6 Züge nach Buch', (await p.textContent('#importDetected')) === X.detected(X.italian, 6) && (await p.inputValue('#importOpening')) === 'italienisch' && (await steps()) === 18, await p.textContent('#importDetected'));
    await p.click('#importStart');
    await review(p);
    s = await state(p);
    check(tag + 'Rückblick mit Eröffnungsbuch', s.training.book && s.training.opening === 'italienisch' && (await p.textContent('#importBook')) === X.withBook(X.italian) && (await p.textContent('#importHeadline')) === X.resigned
      && (await p.textContent('#chipName')) === X.italian && Object.keys(s.training.fb).length === 18, (await p.textContent('#importBook')) + ' | ' + (await p.textContent('#importHeadline')));
    await tab(p, 'Game');
    const marks = await p.$$eval('.movetable .mv .q', (els) => els.map((e) => e.className.replace(/^q\s*/, '')));
    check(tag + 'Markierungen: Buchzüge am Anfang, jede eigene Stellung bewertet', marks.length === 35 && marks.filter((m, i) => i % 2 === 0 && m).length === 18 && marks.filter((m, i) => i % 2 === 1 && m).length === 0 && marks[0] === 'book', marks.join(','));
    await clean(p, 'Rückblick mit Buch ohne deutsche Texte');
    await tab(p, 'Coach');
    check(tag + 'Lernstand: weiterhin keine gespielte Partie, Lernpfad unverändert', (await profileOf(p)) === prof0 && s.profile.imports.list.length === 3 && JSON.stringify(s.profile.imports.names) === '["anna_k84","speedy_gonzo","tim_lernt_schach"]', diff(prof0, await profileOf(p)));
    await p.click('#importCard [data-act="train-back"]');
    await p.waitForFunction(() => !window.SchachCoach.state().training);
    check(tag + '„Zurück zur Partie“ aus dem Rückblick: Partie wie vorher', core(await gameOf(p)) === game0 && (await p.textContent('#importCard [data-act="train-back"]').catch(() => '')) === '' && (await p.$('.board.interactive')) !== null, diff(game0, await gameOf(p)));

    // ----- Eintrag der Liste wieder öffnen -----
    await tab(p, 'Train');
    items = await p.$$eval('#importList li', (els) => els.map((e) => ({ name: e.querySelector('.linkbtn').textContent, meta: e.querySelector('.imp-meta').textContent })));
    check(tag + 'Liste: neueste zuerst, mit Eröffnung', items.length === 3 && items[0].name === 'anna_k84 – BenTheRook' && X.listMetaBook.test(items[0].meta) && items[2].name === X.game1, JSON.stringify(items));
    await p.click('#importList li:first-child .linkbtn');
    await step(p, 'options');
    check(tag + 'Eintrag antippen: gleich zu den Einstellungen, Seite und Eröffnung wie zuvor', (await p.getAttribute('#importSideLine', 'data-side')) === 'w' && (await p.inputValue('#importOpening')) === 'italienisch' && (await p.$('#importBack')) === null
      && (await focusId(p)) === 'importStart' && (await p.$eval('#importGameLine b', (e) => e.textContent)) === 'anna_k84 – BenTheRook', await text(p, '#dlgImport .dialog-body'));
    await p.click('#importStart');
    await review(p);
    s = await state(p);
    check(tag + '… die Analyse läuft neu, die Liste wächst nicht', s.training.kind === 'import' && s.training.book && s.training.moves.length === 35 && s.profile.imports.list.length === 3 && (await p.textContent('#importHeadline')) === X.resigned, String(s.profile.imports.list.length));
    await p.click('#importCard [data-act="train-back"]');
    await p.waitForFunction(() => !window.SchachCoach.state().training);

    // ----- mehrdeutiger Anfang, Umlaute aus älteren Dateien, Hineinziehen -----
    await openDlg(p);
    await p.setInputFiles('#importFile', path.join(FX, 'lichess-blitz.pgn'));
    await step(p, 'side');
    await p.click('#importSideW');
    await step(p, 'options');
    check(tag + 'mehrdeutiger Anfang: „ohne Eröffnungsbuch“ vorgewählt, Auswahl bleibt möglich', (await p.getAttribute('#importDetected', 'data-ambiguous')) === '1' && X.several.test(await p.textContent('#importDetected')) && (await p.inputValue('#importOpening')) === ''
      && (await p.$$eval('#importOpening optgroup', (els) => els[0].label)) === X.fits, await p.textContent('#importDetected'));
    await clean(p, 'mehrdeutiger Anfang ohne deutsche Texte');
    await closeDlg(p);
    await openDlg(p);
    await p.setInputFiles('#importFile', { name: 'alt.pgn', mimeType: 'application/x-chess-pgn', buffer: Buffer.from(fx('german.pgn'), 'latin1') });
    await step(p, 'side');
    check(tag + 'Datei in älterer Kodierung: Umlaute stimmen, deutsche Notation gelesen', (await p.$eval('#importGameLine b', (e) => e.textContent)) === X.krueger && /½-½/.test(await p.textContent('#importGameLine')), await p.textContent('#importGameLine'));
    await closeDlg(p);
    await openDlg(p);
    await p.evaluate((pgn) => {
      const dt = new DataTransfer();
      dt.items.add(new File([pgn], 'partie.pgn', { type: 'application/x-chess-pgn' }));
      const d = document.getElementById('dlgImport');
      d.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
      d.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    }, fx('annotated.pgn'));
    await step(p, 'side');
    check(tag + 'Datei hineinziehen: Partie gelesen', (await p.$eval('#importGameLine b', (e) => e.textContent)) === 'Meier, Jonas – Schulz, Lena' && !(await p.evaluate(() => document.getElementById('dlgImport').classList.contains('dropping'))));
    await closeDlg(p);

    // ----- Fortschritt, Ansagen, Abbrechen (normales Rechenbudget) -----
    await budget(p, null);
    await openDlg(p);
    await paste(p, fx('chesscom-live.pgn'));
    await step(p, 'options'); // anna_k84 ist gemerkt
    check(tag + 'zweiter gemerkter Name: Seite wieder ohne Frage', (await p.getAttribute('#importSideLine', 'data-side')) === 'w');
    await p.click('#importStart');
    await step(p, 'run');
    check(tag + 'Analyse läuft: Fortschritt „Zug k von n“, Balken, Schätzung, Fokus auf Abbrechen', X.progress(18).test(await p.textContent('#importProgress')) && (await p.getAttribute('#importBar', 'max')) === '18' && X.eta.test(await p.textContent('#importEta'))
      && (await focusId(p)) === 'importCancel' && (await p.textContent('#importCancel')) === X.cancel, (await p.textContent('#importProgress')) + ' | ' + (await p.textContent('#importEta')));
    check(tag + '… Ansage zum Start (aria-live)', X.running.test(await p.textContent('#importSay')) && (await p.getAttribute('#importSay', 'aria-live')) === 'polite', await p.textContent('#importSay'));
    await clean(p, 'laufende Analyse ohne deutsche Texte');
    await p.waitForFunction(() => /25 (Prozent|percent)/.test(document.getElementById('importSay').textContent), null, { timeout: 60000 });
    s = await state(p);
    check(tag + '… Ansage bei einem Viertel, Balken rückt vor', X.quarter.test(await p.textContent('#importSay')) && s.import.done >= 5 && s.import.done < 18 && +(await p.$eval('#importBar', (e) => e.value)) >= 5 && !s.training, (await p.textContent('#importSay')) + ' | ' + s.import.done);
    await clean(p, 'Ansage ohne deutsche Texte');
    await p.click('#importCancel');
    await step(p, 'options');
    check(tag + 'Abbrechen: zurück zu den Einstellungen, mit Hinweis', (await p.textContent('#importNote')) === X.canceled && (await focusId(p)) === 'importStart' && (await state(p)).import.step === 'options', await text(p, '#importNote'));
    await p.waitForTimeout(1500);
    s = await state(p);
    check(tag + '… die abgebrochene Analyse meldet sich nicht mehr', !s.training && s.import.step === 'options' && core(JSON.stringify(s.game)) === game0 && s.profile.imports.list.length === 3, `${!!s.training} ${s.import.step} ${s.profile.imports.list.length}`);
    await p.click('#importStart');
    await step(p, 'run');
    await p.waitForFunction(() => window.SchachCoach.state().import.done >= 1, null, { timeout: 30000 });
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.getElementById('dlgImport').open);
    await p.waitForTimeout(1500);
    s = await state(p);
    check(tag + 'Escape während der Analyse: Dialog zu, Analyse beendet, Partie unberührt', !s.training && s.import === null && core(JSON.stringify(s.game)) === game0, core(JSON.stringify(s.game)));
    await play(p, 'c2c3');
    s = await state(p);
    check(tag + '… der Coach rechnet danach normal weiter', s.game.moves.length === 8 && Object.keys(s.game.fb).length === 4 && !s.game.fb[Object.keys(s.game.fb).pop()].pending, JSON.stringify(Object.keys(s.game.fb)));
    game0 = await settled(p);

    // ----- Sprachwechsel während der Analyse -----
    await budget(p, MEDIUM);
    await openDlg(p);
    await paste(p, fx('chesscom-live.pgn'));
    await step(p, 'options');
    await p.click('#importStart');
    await step(p, 'run');
    await p.waitForFunction(() => window.SchachCoach.state().import.done >= 2, null, { timeout: 30000 });
    await p.evaluate((l) => window.SchachCoach.language(l), X.other);
    s = await state(p);
    check(tag + 'Sprachwechsel während der Analyse: Dialog in der anderen Sprache, Analyse läuft weiter', s.import && s.import.step === 'run' && (await p.textContent('#importTitle')) === O.title && O.progress(18).test(await p.textContent('#importProgress'))
      && (await p.textContent('#importCancel')) === O.cancel, (await p.textContent('#importTitle')) + ' | ' + (await p.textContent('#importProgress')));
    if (lang === 'de') { const g = await germanLines(p); check(tag + '… auf Englisch ohne deutsche Texte', g.length === 0, g.slice(0, 4).join(' ¦ ')); }
    await review(p);
    s = await state(p);
    check(tag + '… der Rückblick entsteht in der neuen Sprache', s.training.lang === X.other && (await p.textContent('#importHeadline')) === O.resigned && (await p.textContent('#importBook')) === O.withBook(O.italian) && (await p.textContent('#chipName')) === O.italian, await p.textContent('#importBook'));
    if (lang === 'de') { const g = await germanLines(p); check(tag + '… Rückblick auf Englisch ohne deutsche Texte', g.length === 0, g.slice(0, 4).join(' ¦ ')); }
    await p.evaluate((l) => window.SchachCoach.language(l), lang);
    check(tag + '… und wechselt mit zurück', (await p.textContent('#importHeadline')) === X.resigned && (await p.textContent('#importBook')) === X.withBook(X.italian));
    await p.click('#importCard [data-act="train-back"]');
    await p.waitForFunction(() => !window.SchachCoach.state().training);
    check(tag + 'laufende Partie nach Sprachwechseln unverändert', JSON.stringify(JSON.parse(await gameOf(p)).moves) === JSON.stringify(JSON.parse(game0).moves) && (await p.$('.board.interactive')) !== null);
    game0 = await settled(p);

    // ----- Neuladen während der Analyse -----
    await budget(p, null);
    await openDlg(p);
    await paste(p, fx('chesscom-live.pgn'));
    await step(p, 'options');
    await p.click('#importStart');
    await step(p, 'run');
    await p.waitForFunction(() => window.SchachCoach.state().import.done >= 1, null, { timeout: 30000 });
    await reloadSaved(p);
    await budget(p, TINY);
    s = await state(p);
    check(tag + 'Neuladen während der Analyse: normale Partie, kein Dialog, nichts hängt', !s.training && s.import === null && !(await dlgOpen(p)) && core(JSON.stringify(s.game)) === core(game0) && (await p.$('.board.interactive')) !== null, diff(game0, JSON.stringify(s.game)));
    await play(p, 'd2d3');
    check(tag + '… und sie lässt sich weiterspielen', (await state(p)).game.moves.length === 10);
    game0 = await settled(p);

    // ----- fremder Text in den Kopfzeilen -----
    await openDlg(p);
    await paste(p, XSS);
    await step(p, 'side');
    let f = await foreign(p);
    check(tag + 'HTML in den Kopfzeilen erscheint wörtlich (Frage nach der Farbe)', (await p.textContent('#importSideW')) === X.sideW('<img src=x onerror=window._…') && (await p.textContent('#importSideB')) === X.sideB('<script>window.__xss=2</scr…')
      && (await p.textContent('#importGameLine')).includes('<b>fett</b>') && f.img === foreign0.img && f.script === foreign0.script && f.b === 0 && f.flag === undefined, (await p.textContent('#importSideW')) + ' | ' + JSON.stringify(f));
    await p.click('#importSideB');
    await step(p, 'options');
    await p.click('#importStart');
    await review(p);
    f = await foreign(p);
    check(tag + '… ebenso im Rückblick und am Brett', (await p.textContent('#importWho')).startsWith('<img src=x onerror=window._… – <script>window.__xss=2</scr…, ' + X.date3) && (await text(p, '#playerTop .player-name')) === '<img src=x onerror=wi…'
      && f.img === foreign0.img && f.script === foreign0.script && f.b === 0 && f.flag === undefined, (await p.textContent('#importWho')) + ' | ' + (await text(p, '#playerTop .player-name')) + ' | ' + JSON.stringify(f));
    await tab(p, 'Game');
    check(tag + '… in der Kopfzeile der Mitschrift', (await p.textContent('#gameKicker')).includes('<img src=x onerror=wi… – <script>window.__xss=…') && (await foreign(p)).img === foreign0.img, await p.textContent('#gameKicker'));
    await tab(p, 'Train');
    f = await foreign(p);
    check(tag + '… und in der Liste', (await p.textContent('#importList li:first-child .linkbtn')) === '<img src=x onerror=wi… – <script>window.__xss=…' && f.img === foreign0.img && f.script === foreign0.script && f.b === 0 && f.flag === undefined, await p.textContent('#importList li:first-child .linkbtn'));
    await tab(p, 'Coach');
    await p.click('#importCard [data-act="train-back"]');
    await p.waitForFunction(() => !window.SchachCoach.state().training);
    check(tag + 'laufende Partie danach unverändert', (await gameOf(p)) === game0, diff(game0, await gameOf(p)));

    // ----- Einstellungen: Gemerktes löschen; Hilfe -----
    await p.click('#btnSettings');
    await p.waitForSelector('#dlgSettings[open] #importStored');
    f = await foreign(p);
    check(tag + 'Einstellungen: gemerkte Namen und Partien werden genannt', X.stored.test(await text(p, '#importStored')) && (await p.getAttribute('#importStored', 'data-names')) === '4' && (await p.getAttribute('#importStored', 'data-games')) === '4'
      && (await text(p, '#importStored')).includes('<script>window.__xss=2<…') && f.img === foreign0.img && f.script === foreign0.script, await text(p, '#importStored'));
    await clean(p, 'Einstellungen ohne deutsche Texte');
    await p.click('#btnClearImports');
    await p.waitForFunction(() => !document.getElementById('importStored'));
    s = await state(p);
    check(tag + '… und lassen sich löschen (alles andere bleibt)', s.profile.imports.list.length === 0 && s.profile.imports.names.length === 0 && s.profile.bank.length === n && (await announce(p)) === X.cleared && (await p.evaluate(() => document.getElementById('dlgSettings').open))
      && (await focusId(p)) === 'btnReset' && JSON.stringify(s.game) === game0, `${await announce(p)} | ${await focusId(p)} | ${s.profile.bank.length} | ${diff(game0, JSON.stringify(s.game))}`);
    await p.keyboard.press('Escape');
    await tab(p, 'Train');
    check(tag + '… die Liste ist leer, der Einstieg bleibt', (await p.$('#importList')) === null && (await p.$('#btnImportTrain')) !== null);
    await p.click('#btnHelp');
    await p.waitForSelector('#dlgHelp[open]');
    check(tag + 'Hilfe erklärt das Einlesen', X.help.test(await text(p, '#dlgHelp')));
    await p.keyboard.press('Escape');
    await p.click('#btnImportTrain');
    await step(p, 'input');
    await paste(p, fx('multi.pgn'));
    await step(p, 'pick');
    await p.click('#importGame0');
    await step(p, 'side');
    check(tag + 'nach dem Löschen wird die Farbe wieder gefragt', (await p.textContent('#importSideAsk')) === X.sideAsk);
    await closeDlg(p);
    await reloadSaved(p);
    s = await state(p);
    check(tag + 'gelöscht bleibt gelöscht (nach dem Neuladen)', s.profile.imports.list.length === 0 && s.profile.imports.names.length === 0 && core(JSON.stringify(s.game)) === core(game0));
    await p.context().close();

    // =====================================================================================================
    // (B) Telefon (390 px), einmal hell und einmal dunkel: jeder Schritt ohne Überlauf
    // =====================================================================================================
    p = await mk({ locale: X.locale, store: store(), fixRandom: true, viewport: { width: 390, height: 844 }, touch: true, dark: lang === 'en' });
    await budget(p, TINY);
    await tab(p, 'Game');
    await p.tap('#btnImportGame');
    await step(p, 'input');
    check(tag + '390 px: Eingabe ohne Überlauf, Dialog im Bild', (await overflow(p)) === 0 && (await inViewport(p, '#dlgImport')) && (await inViewport(p, '#importText')) && (await inViewport(p, '#importNext')));
    check(tag + '390 px: Schrift im Textfeld mindestens 16 px', await p.$eval('#importText', (e) => parseFloat(getComputedStyle(e).fontSize) >= 16));
    await paste(p, '[White "Ein_sehr_langer_Spielername_ohne_Leerzeichen_1234567890"]\n[Black "Noch_ein_sehr_langer_Spielername_ohne_Leerzeichen"]\n[Event "Ein Turnier mit einem ausgesprochen langen Namen 2024"]\n\n' + ILLEGAL.split('\n\n')[1]);
    check(tag + '390 px: Fehlermeldung ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#importError')) && (await inViewport(p, '#importPartial')));
    await paste(p, fx('multi.pgn') + '\n\n' + fx('from-position.pgn'));
    await step(p, 'pick');
    check(tag + '390 px: Auswahl ohne Überlauf', (await overflow(p)) === 0 && (await p.$$eval('#importGames .imp-game', (els) => els.every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; }))));
    await p.tap('#importBack');
    await step(p, 'input');
    await paste(p, '[White "Ein_sehr_langer_Spielername_ohne_Leerzeichen_1234567890"]\n[Black "Noch_ein_sehr_langer_Spielername_ohne_Leerzeichen"]\n[Event "Ein Turnier mit einem ausgesprochen langen Namen 2024"]\n[Date "2024.12.24"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d3 d6 6. O-O O-O 1/2-1/2');
    await step(p, 'side');
    check(tag + '390 px: Frage nach der Farbe, lange Namen gekürzt', (await overflow(p)) === 0 && (await inViewport(p, '#importSideW')) && (await inViewport(p, '#importSideB')) && (await p.textContent('#importSideW')).endsWith('…'), await p.textContent('#importSideW'));
    await p.tap('#importSideW');
    await step(p, 'options');
    check(tag + '390 px: Einstellungen ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#importOpening')) && (await inViewport(p, '#dlgImport .seg')) && (await inViewport(p, '#importStart')) && (await inViewport(p, '#importGameLine')));
    await budget(p, MEDIUM);
    await p.tap('#importStart');
    await step(p, 'run');
    check(tag + '390 px: Fortschritt ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#importBar')) && (await inViewport(p, '#importCancel')));
    await review(p);
    check(tag + '390 px: Rückblick ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#importCard')) && (await inViewport(p, '#playerTop')) && (await inViewport(p, '#importCard .actions')), String(await overflow(p)));
    check(tag + '390 px: Remis, lange Namen gekürzt', (await p.textContent('#importWho')).includes('…') && (await state(p)).training.result !== null, await p.textContent('#importWho'));
    await clean(p, '390 px: Rückblick ohne deutsche Texte');
    await p.tap('[data-act="import-walk"]');
    await p.waitForFunction(() => window.SchachCoach.state().training.view === 1);
    await p.tap('#navNext');
    check(tag + '390 px: Zugansicht ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#strip')));
    await tab(p, 'Game');
    check(tag + '390 px: Mitschrift ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#gameKicker')) && (await inViewport(p, '.movetable')));
    await tab(p, 'Train');
    check(tag + '390 px: Liste ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#importList')) && (await inViewport(p, '#btnImportTrain')));
    await p.tap('#btnSettings');
    await p.waitForSelector('#dlgSettings[open] #importStored');
    check(tag + '390 px: Einstellungen ohne Überlauf', (await overflow(p)) === 0 && (await inViewport(p, '#importStored')) && (await inViewport(p, '#btnClearImports')));
    await p.context().close();

    // =====================================================================================================
    // (C) veränderte gespeicherte Daten: Liste und Namen werden gesäubert, Züge vor dem Öffnen neu geprüft
    // =====================================================================================================
    const dirty = store();
    dirty.profile.imports = { names: ['<b>x</b>', 5, null], extra: 'weg', list: [
      { id: 'a1', t: 1, white: '<img src=x onerror=window.__xss=3>', black: 'B', date: '2024.01.01', result: '1-0', side: 0, op: 'italienisch', acc: 77, n: 3, moves: 'e2e4 e7e5 e4e5' },
      { id: 'a0', t: 2, white: 'Kaputt', black: 'Kaputt', moves: 'quatsch' }, 'unsinn', null,
      { id: 'a2', t: 3, white: 'Gut', black: 'Besser', date: '??', result: '0-1', side: 1, op: 'gibt-es-nicht', acc: null, n: 2, moves: 'f2f3 e7e5 g2g4 d8h4' },
    ] };
    p = await mk({ locale: X.locale, store: dirty, fixRandom: true });
    await budget(p, TINY);
    const img0 = (await foreign(p)).img;
    await tab(p, 'Train');
    items = await p.$$eval('#importList li', (els) => els.map((e) => ({ name: e.querySelector('.linkbtn').textContent, meta: e.querySelector('.imp-meta').textContent })));
    f = await foreign(p);
    check(tag + 'veränderter Speicher: unbrauchbare Einträge fallen weg, Namen erscheinen wörtlich', items.length === 2 && items[0].name === 'Gut – Besser' && items[0].meta === X.metaPlain && items[1].name === '<img src=x onerror=wi… – B'
      && items[1].meta.endsWith(X.metaBad) && f.img === img0 && f.b === 0 && f.flag === undefined && JSON.stringify((await state(p)).profile.imports.names) === '["<b>x</b>"]', JSON.stringify(items));
    await p.click('#importList li:nth-child(2) .linkbtn');
    await step(p, 'input');
    check(tag + '… unmögliche Züge im Speicher: Meldung statt Analyse', X.errStored.test(await error(p)) && (await state(p)).import.step === 'input' && (await p.$('#importPartial')) === null, await error(p));
    await clean(p, 'Meldung zur gespeicherten Partie ohne deutsche Texte');
    await closeDlg(p);
    await p.click('#importList li:nth-child(1) .linkbtn');
    await step(p, 'options');
    check(tag + '… unbekannte Eröffnung im Speicher: ohne Buch, Seite wie gespeichert', (await p.getAttribute('#importSideLine', 'data-side')) === 'b' && (await p.inputValue('#importOpening')) === '');
    await p.click('#importStart');
    await review(p);
    s = await state(p);
    check(tag + '… die geprüfte Partie wird besprochen', s.training.kind === 'import' && s.training.side === 1 && (await p.textContent('#importHeadline')) === X.won && (await flipped(p)) && s.profile.imports.list.length === 2, await p.textContent('#importHeadline'));
    await p.context().close();
  }

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 4).join(' | '));
  await b.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
