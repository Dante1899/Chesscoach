// Weitere Abläufe im Browser: Umwandlung, Zurücknehmen während der Computer rechnet, Aufgeben,
// gespeicherte Partien, Modi „Nur Fehler“ und „Vorschlagen“, Betrieb ohne Web Worker, Wiederaufnahme.
// Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (init, opts) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 1280, height: 800 }, locale: 'de-DE' }, opts || {}));
    if (init) await c.addInitScript(init);
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board .piece');
    // erster Start ohne gespeicherte Einstellungen: die Begrüßung überspringen (eigener Test: e2e-onboarding.js)
    if (await p.$('#dlgWelcome[open]')) await p.keyboard.press('Escape');
    return p;
  };
  // (a) Umwandlung
  const saved = { v: 1, settings: { side: 'w', openingId: 'frei', level: 1, coach: 'full', loyalty: 'high', theme: 'auto', arrows: true, evalbar: true, split: 57, onboarded: true },
    game: { start: 'x', moves: ['e2e4', 'd7d5', 'e4d5', 'c7c6', 'd5c6', 'g8f6', 'c6b7', 'b8d7'], turns: {}, fb: {}, evals: {}, result: null, userSide: 0, openingId: 'frei', level: 1, flipped: false } };
  let p = await mk(`localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(saved))})`);
  let s = await state(p);
  check('Gespeicherte Partie wird geladen', s.game.moves.length === 8 && s.game.openingId === 'frei');
  await p.waitForSelector('.board.interactive');
  // per Ziehen-und-Ablegen
  const from = await (await p.$('[data-sq="b7"]')).boundingBox(), to = await (await p.$('[data-sq="a8"]')).boundingBox();
  await p.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await p.mouse.down();
  await p.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 }); await p.mouse.up();
  await p.waitForSelector('.promo:not([hidden])');
  // die Auswahl nimmt Tasten erst an, wenn sie den Fokus hat (das Brett richtet beides einen Augenblick nach dem Einblenden ein)
  await p.waitForFunction(() => !!document.activeElement && document.activeElement.classList.contains('promo-btn'));
  await p.keyboard.press('Escape');
  s = await state(p);
  check('Abbruch der Umwandlung lässt den Zug offen', s.game.moves.length === 8 && !!(await p.$('.board.interactive')));
  await p.click('[data-sq="b7"]'); await p.click('[data-sq="a8"]');
  await p.click('.promo-btn[aria-label="Umwandeln in Dame"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 9);
  s = await state(p);
  check('Umwandlung in Dame', s.game.moves[8] === 'b7a8q', s.game.moves[8]);
  // (d) Zurücknehmen während der Computer rechnet
  await p.click('#btnUndo');
  s = await state(p);
  check('Zurücknehmen während der Computer überlegt', s.game.moves.length === 8);
  await p.waitForTimeout(1500);
  s = await state(p);
  check('Kein verspäteter Computerzug nach dem Zurücknehmen', s.game.moves.length === 8 && !!(await p.$('.board.interactive')));
  // (e) Aufgeben
  await p.click('#btnResign'); await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForTimeout(300);
  s = await state(p);
  check('Aufgeben beendet die Partie', s.game.result && s.game.result.type === 'aufgabe' && (await p.textContent('#panelCoach')).includes('Partie aufgegeben'));
  await p.click('#navPrev');
  check('Rückblick nach Partieende möglich', (await p.textContent('#strip')).includes('Rückblick'));
  await p.close();

  // (c) Modus „Nur Fehler“ und (g) Computer am Zug beim Laden
  const saved2 = JSON.parse(JSON.stringify(saved));
  saved2.settings.coach = 'errors'; saved2.game.moves = ['e2e4']; 
  p = await mk(`localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(saved2))})`);
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 2 && document.querySelector('.board.interactive'), null, { timeout: 15000 });
  check('Computer zieht nach dem Laden weiter', true);
  check('Nur Fehler: keine Zugvorschläge ohne Nachfrage', (await p.$$('.cand')).length === 0 && (await p.textContent('#panelCoach')).includes('Antwort von Schwarz'));
  await p.close();

  // (f) ohne Web Worker
  p = await mk('delete window.Worker; window.Worker = undefined;');
  await p.click('[data-sq="e2"]'); await p.click('[data-sq="e4"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 2 && document.querySelector('.board.interactive'), null, { timeout: 15000 });
  await p.click('[data-sq="h2"]'); await p.click('[data-sq="h4"]');
  await p.waitForFunction(() => { const g = window.SchachCoach.state().game; return g.fb[2] && !g.fb[2].pending && g.moves.length >= 4; }, null, { timeout: 20000 });
  check('Ohne Web Worker läuft das Spiel im Hauptfenster weiter', true, (await state(p)).game.fb[2].title);
  await p.close();

  // (h) Wiederaufnahme über die Artefakt-Schnittstelle
  p = await mk(`window.claude = { hot: { snapshot(fn) { window.__snap = fn; }, ready(cb) { setTimeout(() => cb(${JSON.stringify(saved)}), 0); } } };`);
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length === 8);
  check('Zustand aus der Wiederaufnahme-Schnittstelle', await p.evaluate(() => typeof window.__snap === 'function' && window.__snap().game.moves.length === 8));
  await p.close();
  // (i) Modus „Vorschlagen“: erst vorschlagen, dann bestätigen oder die Alternative nehmen
  const proposeSettings = { v: 1, settings: { side: 'w', openingId: 'italienisch', level: 2, coach: 'propose', loyalty: 'high', theme: 'auto', arrows: true, evalbar: true, split: 57, onboarded: true } };
  p = await mk(`localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(proposeSettings))})`);
  await p.waitForSelector('.board.interactive');
  if (await p.$('dialog[open]')) await p.keyboard.press('Escape');
  const verdictOf = async () => { await p.waitForSelector('#proposalCard:not([data-kind="pending"])', { timeout: 20000 }); return p.getAttribute('#proposalCard', 'data-kind'); };
  check('Vorschlagen: zunächst keine Zugempfehlung', (await p.$$('.cand')).length === 0 && (await p.$$('.arrow-plan')).length === 0 && (await p.textContent('#panelCoach')).includes('Welchen Zug würdest du spielen'));
  await p.click('[data-sq="e2"]'); await p.click('[data-sq="e4"]');
  let kind = await verdictOf();
  s = await state(p);
  check('Vorschlagen: Zug wird geprüft, aber noch nicht gespielt', s.game.moves.length === 0 && (await p.$$('.arrow-own')).length === 1, kind);
  check('Vorschlagen: Buchzug wird bestätigt', kind === 'confirm' && (await p.textContent('#proposalCard')).includes('Einverstanden'));
  await p.click('[data-act="play-own"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 2 && document.querySelector('.board.interactive'), null, { timeout: 15000 });
  s = await state(p);
  check('Vorschlagen: bestätigter Zug wird gespielt, Computer antwortet', s.game.moves[0] === 'e2e4' && s.game.moves.length === 2, s.game.moves.join(' '));
  check('Vorschlagen: Antwort des Computers wird kommentiert', (await p.textContent('#panelCoach')).includes('Antwort von Schwarz'));
  // schwacher Vorschlag: irgendein Läuferzug, der eine Figur einstellt
  const reply = s.game.moves[1];
  const bad = reply === 'e7e5' || reply === 'c7c5' || reply === 'e7e6' || reply === 'c7c6' ? ['f1', 'a6'] : ['d1', 'h5'];
  await p.click(`[data-sq="${bad[0]}"]`); await p.click(`[data-sq="${bad[1]}"]`);
  kind = await verdictOf();
  const cardText = await p.textContent('#proposalCard');
  check('Vorschlagen: schwacher Zug → Alternative mit Begründung', ['warn', 'alt'].includes(kind) && !!(await p.$('[data-act="play-alt"]')) && (await p.$$('.arrow-plan')).length === 1, kind + ' – ' + cardText.slice(0, 160));
  await p.click('[data-act="rethink"]');
  s = await state(p);
  check('Vorschlagen: „Neu überlegen“ verwirft den Vorschlag', !(await p.$('#proposalCard')) && s.game.moves.length === 2 && (await p.$$('.arrow-own')).length === 0);
  await p.click(`[data-sq="${bad[0]}"]`); await p.click(`[data-sq="${bad[1]}"]`);
  await verdictOf();
  const altUci = await p.getAttribute('[data-act="play-alt"]', 'data-uci');
  await p.click('[data-act="play-alt"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 4 && document.querySelector('.board.interactive'), null, { timeout: 15000 });
  s = await state(p);
  check('Vorschlagen: Alternative des Coachs wird gespielt', s.game.moves[2] === altUci, s.game.moves.join(' '));
  await p.close();

  // (j) Außerhalb des Buchs: Plan in Schritten, Stellungsbild, Feldmarkierung, Chance nach einem Patzer des Computers
  const saved3 = JSON.parse(JSON.stringify(saved));
  saved3.settings.coach = 'full'; saved3.settings.side = 'w'; saved3.settings.openingId = 'frei';
  saved3.game = Object.assign({}, saved3.game, { moves: ['e2e4', 'a7a6', 'd2d4', 'h7h6'], sans: [], sanEn: [], turns: {}, fb: {}, evals: {}, result: null, userSide: 0, openingId: 'frei', flipped: false });
  p = await mk(`localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(saved3))})`);
  await p.waitForSelector('#planSteps .step', { timeout: 15000 });
  const stepText = await p.textContent('#planSteps');
  check('Plan in Schritten aus der Stellung', /Entwicklung|Eröffnungsaufbau/.test(stepText), stepText.slice(0, 100));
  check('Stellungsbild nennt das Bauernzentrum', /Bauernzentrum/.test((await p.textContent('#panelCoach'))));
  await p.click('#planInsights .step');
  check('Antippen eines Merkmals markiert die Felder auf dem Brett', (await p.$$('.mark-info')).length >= 2 && await p.getAttribute('#planInsights .step', 'aria-pressed') === 'true');
  await p.click('#planInsights .step');
  check('Erneutes Antippen nimmt die Markierung zurück', (await p.$$('.mark-info')).length === 0);
  await p.close();

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 4).join(' | '));
  await b.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
