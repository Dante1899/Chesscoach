// Training im Browser: Eröffnung üben, Fehlertraining mit Wiederholungsplan, Fortschritt, Partieverlauf,
// Rückkehr in die unterbrochene Partie. Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const T0 = Date.now(), DAY = 86400000;
  const games = [];
  for (let i = 0; i < 9; i++) games.push({ id: 'x' + i, t: T0 - (9 - i) * DAY, op: i % 3 ? 'italienisch' : 'sizilianisch', side: i % 3 ? 0 : 1, level: 2, res: ['w', 'l', 'd'][i % 3], acc: 55 + i * 4, n: 28, book: 5 + (i % 4), mis: 2, bl: i % 2 });
  const profile = { v: 1, games, bank: [
    { moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'], side: 0, bad: 'c4a6', best: 'd2d3', op: 'italienisch', q: 'blunder', t: T0, ok: 0, due: 0 },
    { moves: ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4'], side: 1, bad: 'g8f6', best: 'g7g6', op: 'offenes-spiel', q: 'blunder', t: T0, ok: 0, due: 0 },
    { moves: ['e2e4', 'zz99'], side: 0, bad: 'a2a3', best: 'a2a4', op: 'italienisch', q: 'mistake', t: T0, ok: 0, due: 0 },
  ], drills: {} };
  const store = { v: 1, settings: { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', theme: 'auto', arrows: true, evalbar: true, sound: true, split: 57, onboarded: true }, profile };
  const c = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: 'de-DE' });
  await c.addInitScript(`if (!localStorage.getItem('schachcoach.v1')) localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(store))})`);
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
  await p.waitForSelector('.board.interactive');
  if (await p.$('dialog[open]')) await p.keyboard.press('Escape');
  const st = () => p.evaluate(() => window.SchachCoach.state());
  const mv = async (a, z) => { await p.click(`[data-sq="${a}"]`); await p.click(`[data-sq="${z}"]`); };
  const text = (sel) => p.textContent(sel);

  let s = await st();
  check('Beschädigte Aufgabe wird beim Laden verworfen', s.profile.bank.length === 2);
  await mv('e2', 'e4');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 2 && document.querySelector('.board.interactive'));
  const paused = (await st()).game.moves.join(' ');

  // --- Reiter Training und Fortschritt ---
  await p.click('#tabTrain');
  const prog = await text('#progressCard');
  check('Fortschritt: Bilanz, Trend und Eröffnungen', /9\s*Partien/.test(prog) && prog.includes('Italienische Partie') && prog.includes('Sizilianische Verteidigung') && /besser als in den fünf davor/.test(prog), prog.slice(0, 120));
  check('Fortschritt: Verlaufslinie der Genauigkeit', !!(await p.$('#progressCard .spark-line')));

  // --- Eröffnung üben ---
  await p.click('#btnDrillMain');
  await p.waitForSelector('#drillCard');
  s = await st();
  check('Übung startet, laufende Partie bleibt gesichert', s.training && s.training.kind === 'drill' && s.training.moves.length === 0 && s.game.moves.join(' ') === paused);
  check('Während der Übung sind Zurück und Aufgeben gesperrt', await p.isDisabled('#btnUndo') && await p.isDisabled('#btnResign'));
  await mv('d2', 'd4');
  check('Übung: falscher Zug wird nicht gespielt', (await st()).training.moves.length === 0 && (await text('#drillCard')).includes('steht nicht in deinem Eröffnungsbuch'));
  await mv('a2', 'a3');
  check('Übung: nach zwei Fehlversuchen zeigt der Coach den Buchzug', (await text('#drillCard')).includes('Der Buchzug ist e4') && (await p.$$('.arrow-plan')).length === 1);
  const main = await p.evaluate(() => SC.Book.forOpening(SC_OPENINGS.find((o) => o.id === 'italienisch')).mainLine.map((e) => e.uci));
  for (let i = 0; i < main.length; i += 2) {
    await p.waitForFunction(() => { const t = window.SchachCoach.state().training; return t && (t.status === 'user' || t.state === 'done'); }, null, { timeout: 15000 });
    if ((await st()).training.state === 'done') break;
    if (i === 6) { await p.click('#btnHint'); check('Übung: Tipp nennt die Figur', /Tipp: Es zieht/.test(await text('#drillCard'))); }
    await mv(main[i].slice(0, 2), main[i].slice(2, 4));
  }
  await p.waitForFunction(() => window.SchachCoach.state().training.state === 'done', null, { timeout: 15000 });
  s = await st();
  const d = s.profile.drills.italienisch;
  check('Übung: Ergebnis zählt nur ohne Hilfe gewusste Züge', d && d.runs === 1 && d.total === Math.ceil(main.length / 2) && d.known === d.total - 2, JSON.stringify(d));
  check('Übung: Auswertung nennt die Züge zum Wiederholen', (await text('#drillCard')).includes('Noch einmal ansehen') && (await text('#drillCard')).includes('1. e4'));
  await p.click('[data-act="train-stop"]');
  await p.waitForSelector('.board.interactive');
  s = await st();
  check('Nach der Übung geht die unterbrochene Partie weiter', s.training === null && s.game.moves.join(' ') === paused && (await text('#panelCoach')).includes('Antwort von Schwarz'));

  // --- Fehlertraining ---
  await p.click('#tabTrain'); await p.click('#btnPuzzles');
  await p.waitForSelector('#puzzleCard[data-state="ask"]');
  check('Fehlertraining: Stellung aus der eigenen Partie, damaliger Zug als roter Pfeil', (await text('#puzzleCard')).includes('4. La6') && (await p.$$('.arrow-danger')).length === 1);
  await mv('c4', 'a6');
  await p.waitForSelector('#puzzleCard[data-state="wrong"]', { timeout: 20000 });
  check('Fehlertraining: derselbe Fehler wird erkannt und begründet', /war dein Zug aus der Partie/.test(await text('#puzzleCard')) && /bxa6/.test(await text('#puzzleCard')));
  await mv('d2', 'd3');
  await p.waitForSelector('#puzzleCard[data-state="solved"]', { timeout: 20000 });
  check('Fehlertraining: besserer Zug wird bestätigt', (await text('#puzzleCard')).includes('Richtig – d3'));
  await p.click('[data-act="puzzle-next"]');
  await p.waitForSelector('#puzzleCard[data-state="ask"]');
  check('Fehlertraining: Aufgabe mit Schwarz dreht das Brett', (await text('#puzzleCard')).includes('mit Schwarz am Zug') && await p.evaluate(() => { const r = (q) => document.querySelector(`[data-sq="${q}"]`).getBoundingClientRect(); return r('a8').top > r('a1').top; }));
  await mv('g7', 'g6');
  await p.waitForSelector('#puzzleCard[data-state="solved"]', { timeout: 20000 });
  await p.click('[data-act="puzzle-next"]');
  await p.waitForSelector('#puzzleCard[data-state="done"]');
  s = await st();
  const first = s.profile.bank.find((x) => x.bad === 'c4a6'), second = s.profile.bank.find((x) => x.bad === 'g8f6');
  check('Wiederholungsplan: nicht auf Anhieb → sofort wieder fällig; auf Anhieb → morgen', first && first.ok === 0 && first.due <= Date.now() && second && second.ok === 1 && second.due > Date.now() + DAY / 2, JSON.stringify([first, second]));
  check('Fehlertraining: Abschluss mit Ergebnis', (await text('#puzzleCard')).includes('1 von 2 Aufgaben'));
  await p.click('[data-act="train-back"]');
  await p.waitForSelector('.board.interactive');
  s = await st();
  check('Nach dem Fehlertraining geht die unterbrochene Partie weiter', s.training === null && s.game.moves.join(' ') === paused);

  // --- Aus der Übung in eine echte Partie ---
  await p.click('#tabTrain'); await p.selectOption('#trainOpening', 'sizilianisch'); await p.click('#btnDrillVary');
  await p.waitForFunction(() => { const t = window.SchachCoach.state().training; return t && t.status === 'user' && t.moves.length >= 1; }, null, { timeout: 15000 });
  for (let i = 0; i < 400; i++) {
    const t = (await st()).training;
    if (!t || t.state === 'done') break;
    if (t.status !== 'user') { await p.waitForTimeout(150); continue; }
    const uci = await p.evaluate(() => { const g = window.SchachCoach.state().training; const pos = SC.Chess.replay(SC.Chess.START_FEN, g.moves); return SC.Book.forOpening(SC_OPENINGS.find((o) => o.id === 'sizilianisch')).lookup(pos)[0].uci; });
    await mv(uci.slice(0, 2), uci.slice(2, 4));
    await p.waitForTimeout(120);
  }
  await p.waitForFunction(() => window.SchachCoach.state().training.state === 'done', null, { timeout: 20000 });
  const drilled = (await st()).training.moves.join(' ');
  await p.click('[data-act="drill-playon"]');
  if (await p.$('#dlgConfirm[open]')) { const bs = await p.$$('#dlgConfirm button'); await bs[bs.length - 1].click(); }
  await p.waitForFunction(() => { const x = window.SchachCoach.state(); return x.training === null && x.game.userSide === 1 && document.querySelector('.board.interactive'); }, null, { timeout: 30000 });
  s = await st();
  check('Aus der Übung wird eine Partie ab der erreichten Stellung', s.game.moves.join(' ').startsWith(drilled) && s.game.openingId === 'sizilianisch' && s.settings.side === 'b', s.game.moves.length + ' Halbzüge');

  // --- Partie beenden: Archiv und Verlauf ---
  await p.click('#btnResign'); await p.waitForSelector('#dlgConfirm[open]');
  { const bs = await p.$$('#dlgConfirm button'); await bs[bs.length - 1].click(); }
  await p.waitForFunction(() => window.SchachCoach.state().profile.games.length === 10, null, { timeout: 10000 });
  s = await st();
  const g = s.profile.games[9];
  check('Beendete Partie landet im Archiv', g.op === 'sizilianisch' && g.res === 'l' && g.side === 1 && g.book >= 5, JSON.stringify(g));
  await p.waitForTimeout(500);
  await p.reload(); await p.waitForSelector('.board .piece');
  s = await st();
  check('Lernstand übersteht das Neuladen', s.profile.games.length === 10 && s.profile.bank.length === 2 && s.profile.drills.italienisch.runs === 1 && s.profile.drills.sizilianisch.runs === 1);
  await p.click('#btnSettings'); await p.click('#setSound');
  check('Töne lassen sich abschalten', (await st()).settings.sound === false);
  await p.close();
  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 4).join(' | '));
  await b.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
