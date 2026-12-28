// Durchlauftest im Browser (Playwright): Start, Buchzüge, Coaching, Vorschau, Rückblick, Zurücknehmen,
// Coaching-Modi, Telefonansicht und eine komplette Partie bis zum Ende.
// Aufruf: zuerst  python3 -m http.server 8765 --directory web   dann  node tests/e2e.js
const { chromium } = require('playwright');
const URL = process.env.SC_URL || 'http://localhost:8765/index.html';

let failed = 0;
function check(name, ok, info) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
}
const state = (p) => p.evaluate(() => window.SchachCoach.state());
async function move(p, uci) {
  await p.click(`[data-sq="${uci.slice(0, 2)}"]`);
  await p.click(`[data-sq="${uci.slice(2, 4)}"]`);
  if (uci.length > 4) await p.click(`.promo-btn[aria-label$="${{ q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer' }[uci[4]]}"]`);
}
async function waitUserTurn(p, plies) {
  await p.waitForFunction((n) => {
    const g = window.SchachCoach.state().game;
    return g.result || (g.moves.length >= n && document.querySelector('.board.interactive'));
  }, plies, { timeout: 20000 });
}
async function setup(p, { side, opening, level, coach, loyalty }) {
  await p.click('#btnNew');
  if (await p.$('#dlgConfirm[open]')) await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForSelector('#dlgSetup[open]');
  if (side) await p.check('#setupSide-' + side, { force: true });
  if (opening) await p.check('#setupOpening-' + opening, { force: true });
  if (level) await p.$eval('#setupLevel', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, String(level));
  if (coach) await p.check('#setupCoach-' + coach, { force: true });
  if (loyalty) await p.selectOption('#setupLoyalty', loyalty);
  await p.click('#setupStart');
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (opts) => {
    const ctx = await browser.newContext(Object.assign({ locale: 'de-DE' }, opts));
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push('Seitenfehler: ' + e.message));
    await page.goto(URL);
    await page.waitForSelector('.board .piece');
    // erster Start ohne gespeicherte Einstellungen: die Begrüßung überspringen (eigener Test: e2e-onboarding.js)
    if (await page.$('#dlgWelcome[open]')) await page.keyboard.press('Escape');
    return page;
  };

  // --- 1. Start: Italienisch mit Weiß, Buchzüge ---
  let p = await open({ viewport: { width: 1280, height: 800 } });
  let s = await state(p);
  check('Startet mit einer spielbereiten Partie', s.game && s.game.openingId === 'italienisch' && s.game.moves.length === 0);
  check('32 Figuren stehen auf dem Brett', (await p.$$('.board .piece')).length === 32);
  check('Coach zeigt den Hauptzug e4', (await p.textContent('#panelCoach')).includes('e4'));
  await move(p, 'e2e4');
  await waitUserTurn(p, 2);
  let coach = await p.textContent('#panelCoach');
  check('Eigener Buchzug wird als Buchzug erkannt', coach.includes('Buchzug'));
  check('Coach reagiert auf den Computerzug', coach.includes('Antwort von Schwarz') && coach.includes('1… e5'));
  check('Coach nennt den nächsten Plan', coach.includes('Dein Plan') && coach.includes('Sf3'));
  check('Pfeil für den empfohlenen Zug ist sichtbar', (await p.$$('.arrow-plan')).length === 1);
  // dem jeweils empfohlenen Hauptzug folgen, egal welche Buchantwort der Computer wählt
  for (const n of [4, 6]) {
    await move(p, await p.getAttribute('.cand', 'data-uci'));
    await waitUserTurn(p, n);
  }
  s = await state(p);
  check('Drei Buchzüge gespielt, Computer antwortet aus dem Buch', s.game.moves.length === 6 && [0, 2, 4].every((i) => s.game.fb[i].quality === 'book'));

  // --- 2. Vorausdenken ---
  await p.click('text=Auf dem Brett durchspielen');
  check('Vorschau-Leiste erscheint', await p.isVisible('#strip'));
  check('Brett ist in der Vorschau gesperrt', !(await p.$('.board.interactive')));
  await p.click('#strip >> text=Weiter');
  await p.click('#strip >> text=Zur Partie');
  check('Zurück in der Partie', !(await p.isVisible('#strip')) && !!(await p.$('.board.interactive')));

  // --- 3. Abweichung vom Buch: grober Fehler wird erkannt ---
  const before = (await state(p)).game.moves.length;
  // einen Zug suchen, der Material einstellt (laut Rechenkern mindestens drei Bauern schlechter als der beste)
  const bad = await p.evaluate(() => {
    const g = window.SchachCoach.state().game;
    const pos = SC.Chess.replay(g.start, g.moves);
    const best = SC.Engine.search(pos, { depth: 4, timeMs: 400 }).score;
    for (const m of pos.legal()) {
      const r = SC.Engine.search(pos, { depth: 4, timeMs: 200, only: [m] });
      if (best - r.score > 350 && best - r.score < 2000) return pos.uci(m);
    }
    return null;
  });
  await move(p, bad);
  await p.waitForFunction((n) => { const g = window.SchachCoach.state().game; return g.fb[n] && !g.fb[n].pending; }, before, { timeout: 15000 });
  s = await state(p);
  check('Figureneinsteller wird als grober Fehler bewertet', s.game.fb[before].quality === 'blunder', bad + ': ' + s.game.fb[before].title);
  await waitUserTurn(p, before + 2);
  check('Angebot zum Zurücknehmen', (await p.textContent('#panelCoach')).includes('Zug zurücknehmen und neu versuchen'));
  await p.click('#btnUndo');
  s = await state(p);
  check('Zug zurück stellt die Stellung wieder her', s.game.moves.length === before && !s.game.fb[before]);

  // --- 4. Rückblick und Reiter ---
  await p.click('#tabGame');
  const cells = await p.$$('#panelGame .movetable .mv');
  check('Mitschrift enthält alle Züge', cells.length === before);
  await cells[1].click();
  check('Rückblick zeigt Hinweisleiste', (await p.textContent('#strip')).includes('Rückblick'));
  await p.click('#navLast');
  await p.click('#tabPlan');
  check('Strategie-Reiter zeigt Hauptvariante und Pläne', (await p.textContent('#panelPlan')).includes('Hauptvariante') && (await p.textContent('#panelPlan')).includes('Typische Pläne'));
  await (await p.$$('#panelPlan .mainline .mv'))[4].click();
  check('Hauptvariante lässt sich auf dem Brett durchspielen', (await p.textContent('#strip')).includes('Hauptvariante'));
  await p.click('#strip >> text=Zur Partie');
  await p.click('#tabCoach');

  // --- 5. Einstellungen ---
  await p.click('#btnSettings');
  await p.selectOption('#setTheme', 'dark');
  check('Dunkle Darstellung wird gesetzt', (await p.getAttribute('html', 'data-theme')) === 'dark');
  await p.uncheck('#setEval');
  await p.click('#dlgSettings button[type="submit"]');
  check('Bewertungsbalken lässt sich ausblenden', await p.$eval('#evalbar', (e) => e.classList.contains('off')));

  // --- 6. Spielstand bleibt nach dem Neuladen erhalten ---
  await p.waitForTimeout(500);
  await p.reload();
  await p.waitForSelector('.board .piece');
  s = await state(p);
  check('Partie und Einstellungen nach Neuladen wiederhergestellt', s.game.moves.length === before && s.settings.theme === 'dark');

  // --- 7. Schwarz, Modus „Fordern“ ---
  await setup(p, { side: 'b', opening: 'sizilianisch', level: 1, coach: 'ask' });
  await waitUserTurn(p, 1);
  s = await state(p);
  check('Mit Schwarz eröffnet der Computer aus dem Buch', s.game.moves[0] === 'e2e4' && s.game.userSide === 1);
  check('Brett ist für Schwarz gedreht', (await p.$eval('[data-sq="a8"]', (e) => e.style.gridRow)) === '8');
  check('Im Modus „Fordern“ bleibt der Zug zunächst verborgen', (await p.$$('.cand')).length === 0 && (await p.$$('.arrow-plan')).length === 0);
  await p.click('#btnHint');
  check('Erster Tipp markiert nur die Figur', (await p.$$('.mark-plan')).length === 1 && (await p.$$('.cand')).length === 0);
  await p.click('#btnHint');
  check('Zweiter Tipp zeigt den Zug', (await p.$$('.cand')).length >= 1 && (await p.$$('.arrow-plan')).length === 1);
  await p.close();

  // --- 8. Komplette Partie gegen Stufe 1 (freies Spiel), Züge vom Rechenkern ---
  p = await open({ viewport: { width: 1100, height: 760 } });
  await setup(p, { side: 'w', opening: 'frei', level: 1, coach: 'full' });
  let guard = 0;
  for (;;) {
    await waitUserTurn(p, 0);
    s = await state(p);
    if (s.game.result || ++guard > 150) break;
    const uci = await p.evaluate(() => {
      const g = window.SchachCoach.state().game;
      const pos = SC.Chess.replay(g.start, g.moves);
      const r = SC.Engine.search(pos, { depth: 5, timeMs: 250 });
      return pos.uci(r.move);
    });
    const n = s.game.moves.length;
    await move(p, uci);
    await p.waitForFunction((k) => window.SchachCoach.state().game.moves.length > k, n, { timeout: 10000 });
  }
  check('Partie gegen Stufe 1 endet regulär', !!s.game.result, s.game.result ? `${s.game.result.type} nach ${s.game.moves.length} Halbzügen` : 'kein Ergebnis');
  check('Sieg durch Matt', s.game.result && s.game.result.type === 'matt' && s.game.result.winner === 0);
  const over = await p.textContent('#panelCoach');
  check('Rückblick mit Auswertung erscheint', over.includes('Partie beendet') && over.includes('Genauigkeit'));
  check('Brett ist nach Partieende gesperrt', !(await p.$('.board.interactive')));
  await p.close();

  // --- 9. Telefon: gestapelte Ansicht ohne Querscrollen ---
  p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const box = await p.$eval('#board', (e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, right: r.right }; });
  check('Brett passt auf den Telefonbildschirm', Math.abs(box.w - box.h) < 1 && box.right <= 390 && box.w > 300, `${Math.round(box.w)} px`);
  check('Kein Querscrollen, Fenster wird nicht aufgeweitet', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && innerWidth === 390));
  await p.tap('[data-sq="e2"]'); await p.tap('[data-sq="e4"]');
  await waitUserTurn(p, 2);
  check('Tippen zieht auf dem Telefon', (await state(p)).game.moves.length === 2);
  await p.close();

  check('Keine Fehler in der Konsole', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
