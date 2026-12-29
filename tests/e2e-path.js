// Lernpfad je Eröffnung im Browser: Pfad im Reiter „Training“, jede Stufe wird gestartet und geschafft (Hauptvariante
// durchspielen, Übung, Partie mit treuem Gegner, Fallen-Training, Partie mit Abweichungen, Übung mit Abweichungen), Hinweise in
// „Neue Partie“, im Strategie-Reiter, nach der Partie und im Einstieg, Neuladen, Sprachwechsel, Englisch, Telefonansicht.
// Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie|Lernpfad|Schritt|Schritte|geschafft|Weiter)\b/;
/** Alle sichtbaren Texte und Beschriftungen der Seite; liefert die Zeilen, die deutsch aussehen (wie in e2e-english.js). */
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
const clean = async (p, name) => { const g = await germanLines(p); check(name, g.length === 0, g.slice(0, 4).join(' ¦ ')); };
const KEY = 'schachcoach.v1';
const T0 = Date.now(), DAY = 86400000;
const SETTINGS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'mid', theme: 'auto', arrows: true, evalbar: true, sound: false, split: 57, onboarded: true };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  /** Neuer Browser-Kontext; `store`: Speicherinhalt, der vor dem ersten Laden angelegt wird (sonst: allererster Start). */
  const mk = async (opts) => {
    opts = opts || {};
    const c = await b.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: opts.locale || 'de-DE', hasTouch: !!opts.touch, colorScheme: opts.dark ? 'dark' : 'light' });
    if (opts.store) await c.addInitScript(`if (!localStorage.getItem('${KEY}')) localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(opts.store))})`);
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
  /** Stand des Pfads, wie ihn der Reiter „Training“ zeigt: „idea:done main:next …“. */
  const shown = (p) => p.$$eval('#pathList .path-step', (els) => els.map((e) => e.dataset.stage + ':' + e.dataset.state).join(' '));
  const pathCard = (p) => p.$eval('#pathCard', (e) => ({ op: e.dataset.op, done: +e.dataset.done, total: +e.dataset.total }));
  const hint = (p, where) => p.evaluate((w) => {
    const e = document.querySelector(`[data-path-hint="${w}"]`);
    if (!e || !e.getClientRects().length) return null;
    const next = e.querySelector('[data-act="path-next"]');
    return { text: e.querySelector('p').textContent, done: +e.dataset.done, total: +e.dataset.total, op: e.dataset.op, fresh: e.classList.contains('path-hint-done'), next: next ? next.textContent : '', stage: next ? next.dataset.stage : '' };
  }, where);
  /** Hauptzug des Buchs in der Stellung nach `moves`. */
  const bookMove = (p, opId, moves) => p.evaluate(([id, list]) => {
    const pos = SC.Chess.replay(SC.Chess.START_FEN, list), e = SC.Book.forOpening(SC_OPENINGS.find((o) => o.id === id)).lookup(pos)[0];
    return e ? e.uci : null;
  }, [opId, moves]);
  /** Spielt in der laufenden Partie `count` eigene Buchzüge; liefert, wie viele es wurden. */
  const playBook = async (p, opId, count) => {
    for (let i = 0; i < count; i++) {
      await p.waitForFunction(() => { const s = window.SchachCoach.state(); return !s.training && !!document.querySelector('.board.interactive') && (s.game.moves.length % 2 === 0) === (s.game.userSide === 0); }, null, { timeout: 30000 });
      const moves = (await state(p)).game.moves, uci = await bookMove(p, opId, moves);
      if (!uci) return i;
      await mv(p, uci.slice(0, 2), uci.slice(2, 4));
      await p.waitForFunction((n) => window.SchachCoach.state().game.moves.length > n, moves.length, { timeout: 15000 });
    }
    await p.waitForSelector('.board.interactive', { timeout: 30000 });
    return count;
  };
  /** Spielt eine Eröffnungsübung fehlerfrei mit den Hauptzügen des Buchs zu Ende. */
  const driveDrill = async (p, opId) => {
    for (let i = 0; i < 80; i++) {
      await p.waitForFunction(() => { const t = window.SchachCoach.state().training; return t && (t.status === 'user' || t.state === 'done'); }, null, { timeout: 20000 });
      const tr = (await state(p)).training;
      if (tr.state === 'done') return;
      const uci = await bookMove(p, opId, tr.moves);
      await mv(p, uci.slice(0, 2), uci.slice(2, 4));
      await p.waitForFunction((n) => { const t = window.SchachCoach.state().training; return t && (t.moves.length > n || t.state === 'done'); }, tr.moves.length, { timeout: 15000 });
    }
  };
  const resign = async (p) => {
    await p.waitForSelector('.board.interactive', { timeout: 30000 });
    await p.click('#btnResign'); await p.waitForSelector('#dlgConfirm[open]');
    await p.click('#dlgConfirm button[type="submit"]');
    await p.waitForFunction(() => !!window.SchachCoach.state().game.result, null, { timeout: 10000 });
  };
  /** Löst die laufende Aufgabe des Fallen-Trainings auf Anhieb – mit den Zügen aus der Sammlung; liefert die Kennung der Falle. */
  const solveTrap = async (p) => {
    await p.waitForFunction(() => { const x = window.SchachCoach.state().training; return x && x.kind === 'trap' && x.state === 'ask'; }, null, { timeout: 15000 });
    const id = (await state(p)).training.trap;
    const item = await p.evaluate((k) => SC_TRAPS.find((x) => x.id === k), id);
    const mine = item.type === 'punish' ? item.solution.filter((u, i) => i % 2 === 0) : [item.safe[0]];
    for (const uci of mine) {
      await p.waitForFunction(() => { const x = window.SchachCoach.state().training; return x && x.state === 'ask' && x.status === 'user'; }, null, { timeout: 15000 });
      await mv(p, uci.slice(0, 2), uci.slice(2, 4));
    }
    await p.waitForSelector(`#trapCard[data-trap="${id}"][data-state="solved"]`, { timeout: 15000 });
    return id;
  };
  const need = (p, opId) => p.evaluate((id) => { const f = SC.Path.facts(SC_OPENINGS.find((o) => o.id === id), null); return { idea: f.ideaNeed, loyal: f.loyalNeed, plies: f.opening.plies }; }, opId);
  const reloadSaved = async (p) => { await p.waitForTimeout(450); await p.reload(); await p.waitForSelector('.board .piece'); };

  // =====================================================================================================
  // (A) Deutsch, 1280 px: der ganze Pfad der Italienischen Partie, Stufe für Stufe
  // =====================================================================================================
  let p = await mk({ store: { v: 1, settings: SETTINGS, profile: { v: 1, games: [], bank: [], drills: {} } } });
  await p.waitForSelector('.board.interactive');
  let s = await state(p);
  check('Start: Lernstand ohne Pfad-Feld lädt, keine Begrüßung', !(await p.$('dialog[open]')) && JSON.stringify(s.profile.path) === '{}' && s.settings.loyalty === 'mid');
  let h1 = await hint(p, 'intro');
  check('Coach-Reiter: Hinweis auf den Lernpfad in der Strategie-Karte', h1 && /Dein Lernpfad: Schritt 1 von 6 – Idee verstehen\./.test(h1.text) && h1.next === 'Weiter: Idee verstehen', JSON.stringify(h1));
  await mv(p, 'e2', 'e4');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 2 && document.querySelector('.board.interactive'), null, { timeout: 15000 });
  const paused = (await state(p)).game.moves.join(' ');

  // --- Reiter „Training“: der Pfad steht oben ---
  await p.click('#tabTrain');
  check('Training: Pfad, freies Üben, Fallen, Fehlertraining, Fortschritt – in dieser Reihenfolge',
    (await p.$$eval('#panelTrain > section', (els) => els.map((e) => e.id).join(' '))) === 'pathCard practiceCard trapsCard bankCard endgameCard progressCard');
  check('Training: eine einzige Eröffnungswahl für den ganzen Reiter', (await p.$$('#panelTrain select')).length === 1 && (await p.$eval('#trainOpening', (e) => e.value)) === 'italienisch');
  check('Pfad: sechs Stufen, die erste ist dran, „Nebenvarianten“ wartet auf die Hauptvariante', (await shown(p)) === 'idea:next main:open loyal:open traps:open vary:open side:locked', await shown(p));
  let t = await text(p, '#pathCard');
  check('Pfad: Titel, Stand und Beschreibungen', /Dein Lernpfad/i.test(t) && /0 von 6 Schritten geschafft/.test(t) && /Idee verstehen/.test(t) && /Hauptvariante üben/.test(t) && /Partie mit treuem Gegner/.test(t)
    && /Fallen kennen/.test(t) && /3 der 4 Fallen dieser Eröffnung auf Anhieb/.test(t) && /Noch keine Falle auf Anhieb gelöst/.test(t) && /Partie mit Abweichungen/.test(t) && /Nebenvarianten üben/.test(t) && /mindestens bis Zug 9/.test(t) && /mindestens 5 Züge im Buch/.test(t) && /Noch nicht geübt/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  check('Pfad: Stand steht als Text da (nicht nur als Farbe)', (await p.$$eval('#pathList .path-state', (els) => els.map((e) => e.textContent).join('|'))) === 'Als Nächstes|Offen|Offen|Offen|Offen|Erst nach Schritt 2');
  check('Pfad: Liste ist als Liste ausgezeichnet, die nächste Stufe als aktueller Schritt', (await p.$eval('#pathList', (e) => e.tagName + e.getAttribute('role'))) === 'OLlist'
    && (await p.$$eval('#pathList [aria-current="step"]', (els) => els.map((e) => e.dataset.stage).join())) === 'idea' && (await p.$$eval('#pathList .path-mark', (els) => els.every((e) => e.getAttribute('aria-hidden') === 'true'))));
  check('Pfad: genau eine Hauptschaltfläche „Weiter: …“, gesperrte Stufe ohne Schaltfläche',
    (await p.$$eval('#pathCard [data-act="path-next"]', (els) => els.map((e) => e.textContent).join('|'))) === 'Weiter: Idee verstehen'
    && (await p.$$('#pathList [data-stage="side"] button')).length === 0 && (await p.$$('#pathCard .btn-primary')).length === 1);
  const labels = await p.$$eval('#pathList button', (els) => els.map((e) => e.getAttribute('aria-label')));
  check('Pfad: jede Schaltfläche nennt ihre Stufe; die laufende Partie (Computer weicht gelegentlich ab) zählt für „Partie mit Abweichungen“',
    labels.join('|') === 'Weiter: Idee verstehen|Starten: Hauptvariante üben|Starten: Partie mit treuem Gegner|Starten: Fallen kennen|Fortsetzen: Partie mit Abweichungen' && /Deine laufende Partie zählt dafür/.test(await text(p, '#pathList [data-stage="vary"]')), labels.join('|'));
  check('Freies Üben bleibt möglich, ohne den Pfad zu doppeln', !!(await p.$('#practiceCard #btnDrillMain')) && !!(await p.$('#practiceCard #btnDrillVary')) && (await p.$$('#practiceCard .btn-primary')).length === 0);

  // --- andere Eröffnung wählen: Pfad wechselt; Stufe 1 dort unterbricht die Partie wie eine Übung ---
  await p.focus('#trainOpening');
  await p.selectOption('#trainOpening', 'sizilianisch');
  check('Eröffnungswahl: Pfad wechselt, Fokus bleibt auf der Auswahl', (await pathCard(p)).op === 'sizilianisch' && (await p.evaluate(() => document.activeElement.id)) === 'trainOpening'
    && /„Sizilianische Verteidigung“/.test(await text(p, '#practiceCard')) && !/zählt dafür/.test(await text(p, '#pathList')));
  const nSi = await need(p, 'sizilianisch');
  await p.focus('#pathCard [data-act="path-next"]');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#strip:not([hidden])');
  s = await state(p);
  check('Stufe 1 einer anderen Eröffnung: Partie wird unterbrochen und bleibt gesichert, Strategie-Reiter mit Vorschau',
    s.training && s.training.kind === 'study' && s.game.moves.join(' ') === paused && (await tabOpen(p, 'Plan')) && /Sizilianische Verteidigung/.test(await text(p, '#panelPlan'))
    && (await p.textContent('#chipSide')) === 'Lernpfad' && (await p.textContent('#chipName')) === 'Sizilianische Verteidigung' && /Hauptvariante/.test(await text(p, '#strip')));
  check('… Brett steht aus Sicht von Schwarz, gezogen wird nicht', (await p.evaluate(() => { const r = (q) => document.querySelector(`[data-sq="${q}"]`).getBoundingClientRect(); return r('a8').top > r('a1').top; })) && !(await p.$('.board.interactive')));
  for (let i = 0; i < nSi.idea - 1; i++) await p.keyboard.press('ArrowRight');
  s = await state(p);
  check('Durchspielen mit der Pfeiltaste wird mitgezählt, kurz vor dem Ziel ist die Stufe noch offen', s.profile.path.sizilianisch.idea === nSi.idea - 1 && (await hint(p, 'plan')).done === 0, JSON.stringify(s.profile.path));
  await p.keyboard.press('ArrowRight');
  s = await state(p);
  h1 = await hint(p, 'plan');
  check('Stufe 1 geschafft: Ansage für Vorlesehilfen', /Lernpfad: Schritt 1 geschafft – Idee verstehen\. Als Nächstes: Hauptvariante üben\./.test(await announce(p)), await announce(p));
  check('… Strategie-Reiter bestätigt es und bietet die nächste Stufe an', s.profile.path.sizilianisch.idea === nSi.idea && h1.fresh && h1.done === 1 && /Schritt 1 geschafft/.test(h1.text) && h1.next === 'Weiter: Hauptvariante üben', JSON.stringify(h1));
  await p.click('#tabCoach');
  t = await text(p, '#studyCard');
  check('Coach-Reiter während des Ansehens: Karte mit Rückweg zur Partie', /Lernpfad · Idee verstehen/i.test(t) && /Sizilianische Verteidigung/.test(t) && /unterbrochene Partie wartet/.test(t), t.replace(/\s+/g, ' ').slice(0, 100));
  await p.click('#studyCard [data-act="train-stop"]');
  await p.waitForSelector('.board.interactive');
  s = await state(p);
  check('Zurück zur Partie: sie geht an derselben Stelle weiter', s.training === null && s.game.moves.join(' ') === paused && (await p.textContent('#chipName')) === 'Italienische Partie');

  // --- Stufe 1 der gespielten Eröffnung: Hauptvariante im Strategie-Reiter durchspielen ---
  await p.click('#tabPlan');
  h1 = await hint(p, 'plan');
  check('Strategie-Reiter: Stand des Lernpfads mit Schaltfläche', h1 && h1.op === 'italienisch' && /Dein Lernpfad: Schritt 1 von 6 – Idee verstehen\./.test(h1.text) && h1.next === 'Weiter: Idee verstehen', JSON.stringify(h1));
  await p.click('[data-path-hint="plan"] [data-act="path-show"]');
  check('„Lernpfad ansehen“ führt in den Reiter „Training“ zu dieser Eröffnung', (await tabOpen(p, 'Train')) && (await pathCard(p)).op === 'italienisch' && (await p.$eval('#trainOpening', (e) => e.value)) === 'italienisch');
  const nIt = await need(p, 'italienisch');
  await p.click('#pathCard [data-act="path-next"]');
  await p.waitForSelector('#strip:not([hidden])');
  s = await state(p);
  check('Stufe 1 der laufenden Eröffnung: Strategie-Reiter mit Vorschau, ohne die Partie zu unterbrechen', s.training === null && (await tabOpen(p, 'Plan')) && /Hauptvariante/.test(await text(p, '#strip')) && /Schritt für Schritt/.test(await text(p, '#strip')));
  for (let i = 0; i < nIt.idea - 1; i++) await p.click('#strip .strip-head .btn:nth-of-type(2)');
  check('Durchspielen mit „Weiter“: kurz vor dem Ziel noch offen', (await state(p)).profile.path.italienisch.idea === nIt.idea - 1 && !(await hint(p, 'plan')).fresh);
  // den letzten nötigen Zug direkt in der Zugliste antippen
  await (await p.$$('#panelPlan .mainline .mv'))[nIt.idea - 1].click();
  s = await state(p);
  h1 = await hint(p, 'plan');
  check('Stufe 1 geschafft (Zug in der Hauptvariante angetippt)', s.profile.path.italienisch.idea === nIt.idea && h1.fresh && h1.done === 1 && h1.stage === 'main' && /Lernpfad: Schritt 1 geschafft/.test(await announce(p)), JSON.stringify(h1));
  check('Die Partie ist dabei unverändert geblieben', s.game.moves.join(' ') === paused);
  h1 = await hint(p, 'strip');
  check('… die Bestätigung steht auch gleich an der Vorschauleiste', h1 && h1.fresh && h1.next === 'Weiter: Hauptvariante üben', JSON.stringify(h1));

  // --- Stufe 2: die Schaltfläche startet die Übung der Hauptvariante ---
  await p.click('[data-path-hint="plan"] [data-act="path-next"]');
  await p.waitForSelector('#drillCard');
  s = await state(p);
  check('Nach dem Start liegt der Fokus im Coach-Reiter (die angeklickte Schaltfläche gibt es nicht mehr)', (await p.evaluate(() => document.activeElement.id)) === 'panelCoach');
  check('„Weiter: Hauptvariante üben“ startet die Übung', s.training && s.training.kind === 'drill' && s.training.moves.length === 0 && (await tabOpen(p, 'Coach')) && /Hauptvariante/i.test(await text(p, '#drillCard')) && s.game.moves.join(' ') === paused);
  await p.click('#tabTrain');
  check('Während der Übung: Stufe 2 zeigt „Fortsetzen“ und führt zurück zur Übung', /Fortsetzen: Hauptvariante üben/.test(await text(p, '#pathList [data-stage="main"]')) && /Läuft gerade/.test(await text(p, '#pathList [data-stage="main"]')));
  await p.click('#pathList [data-stage="main"] button');
  check('… ohne sie neu zu beginnen', (await tabOpen(p, 'Coach')) && (await state(p)).training.kind === 'drill');
  await driveDrill(p, 'italienisch');
  s = await state(p);
  const dr = s.profile.drills.italienisch;
  check('Übung fehlerfrei beendet: Ergebnis als Hauptvariante gezählt', dr && dr.runs === 1 && dr.runsMain === 1 && dr.bestMain === 100 && dr.runsVary === 0 && dr.bestVary === 0, JSON.stringify(dr));
  h1 = await hint(p, 'drill');
  check('Stufe 2 geschafft: Auswertung der Übung bestätigt es und bietet die Partie an', h1 && h1.fresh && h1.done === 2 && /Lernpfad: Schritt 2 geschafft – Hauptvariante üben\. Als Nächstes: Partie mit treuem Gegner\./.test(h1.text) && h1.next === 'Weiter: Partie mit treuem Gegner', JSON.stringify(h1));
  check('… mit Ansage, und nur eine Hauptschaltfläche in der Karte', /Lernpfad: Schritt 2 geschafft/.test(await announce(p)) && (await p.$$('#drillCard .btn-primary')).length === 1);

  // --- Sprachwechsel mittendrin ---
  await p.click('#tabTrain');
  await p.evaluate(() => window.SchachCoach.language('en'));
  t = await text(p, '#pathCard');
  check('Sprachwechsel: Pfad erscheint sofort auf Englisch, der Stand bleibt', /Your learning path/i.test(t) && /2 of 6 steps complete/.test(t) && /Understand the idea/.test(t) && /Game against a loyal opponent/.test(t) && /Know the traps/.test(t) && /Best result: 100%/.test(t)
    && (await shown(p)) === 'idea:done main:done loyal:next traps:open vary:open side:open', t.replace(/\s+/g, ' ').slice(0, 120));
  await clean(p, 'Sprachwechsel: Reiter „Training“ ohne deutsche Texte');
  await p.click('#tabCoach');
  h1 = await hint(p, 'drill');
  check('Sprachwechsel: Bestätigung in der Übungskarte auf Englisch', h1 && /Learning path: step 2 complete – Practice the main line\. Up next: Game against a loyal opponent\./.test(h1.text) && h1.next === 'Next: Game against a loyal opponent', JSON.stringify(h1));
  await clean(p, 'Sprachwechsel: Übungskarte ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  h1 = await hint(p, 'drill');
  check('Zurück auf Deutsch: wieder deutsche Texte', h1 && /Lernpfad: Schritt 2 geschafft/.test(h1.text) && h1.next === 'Weiter: Partie mit treuem Gegner');

  // --- Stufe 3: neue Partie mit „bleibt in der Theorie“; vorher Rückfrage wegen der laufenden Partie ---
  await p.click('[data-path-hint="drill"] [data-act="path-next"]');
  await p.waitForSelector('#dlgConfirm[open]');
  check('Partie-Stufe bei laufender Partie: Rückfrage wie bei „Neue Partie“', /Neue Partie beginnen\?/.test(await text(p, '#dlgConfirm')) && /nicht gewertet/.test(await text(p, '#dlgConfirm')));
  await p.keyboard.press('Escape');
  s = await state(p);
  check('Abbrechen: nichts ändert sich', s.training && s.training.kind === 'drill' && s.game.moves.join(' ') === paused && s.settings.loyalty === 'mid');
  await p.click('[data-path-hint="drill"] [data-act="path-next"]');
  await p.waitForSelector('#dlgConfirm[open]');
  await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForFunction(() => { const x = window.SchachCoach.state(); return x.training === null && x.game.moves.length === 0 && !!document.querySelector('.board.interactive'); });
  s = await state(p);
  check('Stufe 3 startet eine neue Partie: Eröffnung und Farbe passen, der Computer bleibt in der Theorie',
    s.game.openingId === 'italienisch' && s.game.userSide === 0 && s.game.loyalty === 'high' && s.settings.loyalty === 'high' && s.settings.openingId === 'italienisch' && s.settings.side === 'w' && s.settings.level === 2 && s.settings.coach === 'full', JSON.stringify([s.game.loyalty, s.settings.loyalty]));
  check('… mit Ansage und Fokus im Coach-Reiter', /Neue Partie: Italienische Partie\. Der Computer: Bleibt in der Theorie\./.test(await announce(p)) && (await p.evaluate(() => document.activeElement.id)) === 'panelCoach', await announce(p));
  h1 = await hint(p, 'intro');
  check('Coach-Reiter: Diese Partie zählt für die Stufe (keine Schaltfläche, die sie neu starten würde)', h1 && /Schritt 3 von 6 – Partie mit treuem Gegner\. Diese Partie zählt dafür\./.test(h1.text) && h1.next === '', JSON.stringify(h1));
  check('Gespielt wurden die Buchzüge', (await playBook(p, 'italienisch', nIt.loyal)) === nIt.loyal);
  await resign(p);
  s = await state(p);
  let g = s.profile.games[s.profile.games.length - 1];
  check('Beendete Partie im Archiv: mit Eröffnungstreue und Buchzügen', s.profile.games.length === 1 && g.op === 'italienisch' && g.loy === 'high' && g.book === nIt.loyal && g.res === 'l', JSON.stringify(g));
  h1 = await hint(p, 'over');
  check('Stufe 3 geschafft (auch bei Aufgabe): Karte nach der Partie bestätigt es und bietet die nächste Stufe an',
    h1 && h1.fresh && h1.done === 3 && /Lernpfad: Schritt 3 geschafft – Partie mit treuem Gegner\. Als Nächstes: Fallen kennen\./.test(h1.text) && h1.next === 'Weiter: Fallen kennen', JSON.stringify(h1));
  check('… mit Ansage zusammen mit dem Ergebnis', /Der Computer hat gewonnen\. Lernpfad: Schritt 3 geschafft/.test(await announce(p)), await announce(p));

  // --- Hinweis in „Neue Partie“ ---
  await p.click('#btnNew');
  await p.waitForSelector('#dlgSetup[open]');
  const marks = await p.$$eval('#dlgSetup .op', (els) => els.filter((e) => e.querySelector('.op-path')).map((e) => e.querySelector('input').value + '=' + e.querySelector('.op-path').textContent));
  check('„Neue Partie“: Stand des Lernpfads neben der Schwierigkeit (nur wo schon etwas geschafft ist)', marks.join() === 'italienisch=Lernpfad 3 / 6' && /Für Einsteiger/.test(await text(p, '#dlgSetup .op')), marks.join());
  check('… mit ausgeschriebener Erklärung', (await p.$eval('#dlgSetup .op-path', (e) => e.getAttribute('title'))) === 'Lernpfad: 3 von 6 Schritten geschafft');
  await p.check('#setupSide-b', { force: true });
  const marksB = await p.$$eval('#dlgSetup .op-path', (els) => els.map((e) => e.textContent));
  check('… auch bei den Eröffnungen mit Schwarz', marksB.join() === 'Lernpfad 1 / 6' && (await p.$eval('#dlgSetup .op-path', (e) => e.closest('.op').querySelector('input').value)) === 'sizilianisch', marksB.join());
  await p.keyboard.press('Escape');

  // --- Stufe 4: Fallen kennen – drei Fallen der Eröffnung auf Anhieb lösen ---
  await p.click('[data-path-hint="over"] [data-act="path-next"]');
  await p.waitForSelector('#trapCard');
  s = await state(p);
  check('„Weiter: Fallen kennen“ startet das Fallen-Training dieser Eröffnung', s.training && s.training.kind === 'trap' && s.training.queue.length === 4 && s.training.queue.every((id) => /^italienisch-/.test(id))
    && (await tabOpen(p, 'Coach')) && (await p.textContent('#chipSide')) === 'Fallen-Training' && (await p.evaluate(() => document.activeElement.id)) === 'panelCoach', JSON.stringify(s.training));
  await p.click('#tabTrain');
  check('Während des Trainings: Stufe 4 zeigt „Fortsetzen“ und führt zurück zur Aufgabe', /Fortsetzen: Fallen kennen/.test(await text(p, '#pathList [data-stage="traps"]')) && /Läuft gerade/.test(await text(p, '#pathList [data-stage="traps"]')));
  await p.click('#pathList [data-stage="traps"] button');
  check('… ohne es neu zu beginnen', (await tabOpen(p, 'Coach')) && (await state(p)).training.idx === 0 && (await state(p)).training.trap === s.training.queue[0]);
  const solvedTraps = [await solveTrap(p)];
  check('Erste Falle auf Anhieb gelöst: noch keine Bestätigung des Lernpfads', (await p.$eval('#trapWhen', (e) => e.dataset.first)) === '1' && !(await hint(p, 'trap')) && !/Lernpfad/.test(await announce(p)), await announce(p));
  await p.click('#trapCard [data-act="trap-next"]');
  solvedTraps.push(await solveTrap(p));
  await p.click('#tabTrain');
  check('Zwei Fallen gelöst: Stufe noch offen, der Hinweis nennt den Stand', /2 von 4 Fallen auf Anhieb gelöst/.test(await text(p, '#pathList [data-stage="traps"]')) && (await pathCard(p)).done === 3
    && /4 Fallen in dieser Eröffnung, 2 auf Anhieb gelöst/.test(await text(p, '#trapsCard')), (await text(p, '#pathList [data-stage="traps"]')).replace(/\s+/g, ' '));
  await p.click('#tabCoach');
  await p.click('#trapCard [data-act="trap-next"]');
  solvedTraps.push(await solveTrap(p));
  s = await state(p);
  h1 = await hint(p, 'trap');
  check('Stufe 4 geschafft: Die Karte der dritten auf Anhieb gelösten Falle bestätigt es und bietet die nächste Stufe an',
    h1 && h1.fresh && h1.done === 4 && /Lernpfad: Schritt 4 geschafft – Fallen kennen\. Als Nächstes: Partie mit Abweichungen\./.test(h1.text) && h1.next === 'Weiter: Partie mit Abweichungen'
    && new Set(solvedTraps).size === 3 && solvedTraps.every((id) => s.profile.traps[id] && s.profile.traps[id].ok === 1 && s.profile.traps[id].seen === 1), JSON.stringify([h1, solvedTraps]));
  check('… mit Ansage, und nur eine Hauptschaltfläche in der Karte', /Auf Anhieb gelöst|auf Anhieb gelöst/.test(await announce(p)) && /Lernpfad: Schritt 4 geschafft – Fallen kennen/.test(await announce(p)) && (await p.$$('#trapCard .btn-primary')).length === 1, await announce(p));

  // --- Stufe 5: neue Partie mit Abweichungen (Zufall festgelegt: der Computer wählt stets den Hauptzug) ---
  await p.click('[data-path-hint="trap"] [data-act="path-next"]');
  await p.waitForFunction(() => { const x = window.SchachCoach.state(); return x.training === null && x.game.moves.length === 0 && !x.game.result && !!document.querySelector('.board.interactive'); });
  check('Nach beendeter Partie startet Stufe 5 ohne Rückfrage, das Fallen-Training ist beendet', !(await p.$('dialog[open]')) && !(await p.$('#trapCard')));
  await p.evaluate(() => { Math.random = () => 0.5; });
  s = await state(p);
  check('Stufe 5 startet eine Partie mit „weicht gelegentlich ab“', s.game.openingId === 'italienisch' && s.game.loyalty === 'mid' && s.settings.loyalty === 'mid' && /Der Computer: Weicht gelegentlich ab\./.test(await announce(p)), JSON.stringify([s.game.loyalty, s.settings.loyalty]));
  check('Gespielt wurden zehn Buchzüge', (await playBook(p, 'italienisch', 10)) === 10);
  await resign(p);
  s = await state(p);
  g = s.profile.games[s.profile.games.length - 1];
  check('Partie im Archiv: Eröffnungstreue „mid“, lang und genau genug', s.profile.games.length === 2 && g.loy === 'mid' && g.n >= 10 && g.acc >= 60, JSON.stringify(g));
  h1 = await hint(p, 'over');
  check('Stufe 5 geschafft', h1 && h1.fresh && h1.done === 5 && /Schritt 5 geschafft – Partie mit Abweichungen\. Als Nächstes: Nebenvarianten üben\./.test(h1.text) && h1.next === 'Weiter: Nebenvarianten üben', JSON.stringify(h1));

  // --- Neuladen mittendrin ---
  await reloadSaved(p);
  await p.evaluate(() => { Math.random = () => 0.5; });
  await p.click('#tabTrain');
  check('Neuladen: der Stand bleibt', (await shown(p)) === 'idea:done main:done loyal:done traps:done vary:done side:next' && (await pathCard(p)).done === 5 && /5 von 6 Schritten geschafft/.test(await text(p, '#pathCard')), await shown(p));
  check('… geschaffte Stufen treten zurück (ohne Aufgabenbeschreibung), die nächste ist ausführlich',
    (await p.$$eval('#pathList .path-done .path-text', (els) => els.length)) === 0 && (await p.$$eval('#pathList .path-next .path-text', (els) => els.length)) === 1);
  check('… Hinweise der Stufen nennen die Ergebnisse', /Bis Zug 9 von 14 durchgespielt/.test(await text(p, '#pathList [data-stage="idea"]')) && /Bestes Ergebnis: 100 %/.test(await text(p, '#pathList [data-stage="main"]'))
    && /Beste Partie: 5 Buchzüge/.test(await text(p, '#pathList [data-stage="loyal"]')) && /3 von 4 Fallen auf Anhieb gelöst/.test(await text(p, '#pathList [data-stage="traps"]')) && /Beste Genauigkeit: 100 %/.test(await text(p, '#pathList [data-stage="vary"]')));
  await p.click('#tabCoach');
  h1 = await hint(p, 'over');
  check('… die Karte nach der Partie zeigt nach dem Neuladen den Stand statt der Bestätigung', h1 && !h1.fresh && /Dein Lernpfad: Schritt 6 von 6 – Nebenvarianten üben\./.test(h1.text) && h1.next === 'Weiter: Nebenvarianten üben', JSON.stringify(h1));

  // --- Stufe 6: Übung mit Abweichungen ---
  await p.click('[data-path-hint="over"] [data-act="path-next"]');
  await p.waitForSelector('#drillCard');
  check('Stufe 6 startet die Übung mit Abweichungen', /mit Abweichungen/i.test(await text(p, '#drillCard')) && (await state(p)).training.kind === 'drill');
  await driveDrill(p, 'italienisch');
  s = await state(p);
  check('Übung mit Abweichungen wird getrennt gezählt', s.profile.drills.italienisch.runs === 2 && s.profile.drills.italienisch.runsVary === 1 && s.profile.drills.italienisch.bestVary === 100 && s.profile.drills.italienisch.runsMain === 1, JSON.stringify(s.profile.drills.italienisch));
  h1 = await hint(p, 'drill');
  check('Stufe 6 geschafft: der ganze Pfad ist erledigt', h1 && h1.fresh && h1.done === 6 && /Schritt 6 geschafft – Nebenvarianten üben\. Damit hast du alle 6 Schritte dieser Eröffnung geschafft\./.test(h1.text) && h1.next === '', JSON.stringify(h1));
  await p.click('#tabTrain');
  t = await text(p, '#pathCard');
  check('Training: alles geschafft, keine „Weiter“-Schaltfläche mehr, jede Stufe lässt sich wiederholen', (await shown(p)) === 'idea:done main:done loyal:done traps:done vary:done side:done' && /Alle 6 Schritte geschafft/.test(t)
    && (await p.$$('#pathCard [data-act="path-next"]')).length === 0 && (await p.$$eval('#pathList button', (els) => els.map((e) => e.textContent).join('|'))) === 'Noch einmal|Noch einmal|Noch einmal|Noch einmal|Noch einmal|Noch einmal'
    && (await p.$$eval('#pathList .path-mark', (els) => els.map((e) => e.textContent).join(''))) === '✓✓✓✓✓✓', t.replace(/\s+/g, ' ').slice(0, 100));
  await p.click('#btnNew');
  await p.waitForSelector('#dlgSetup[open]');
  check('„Neue Partie“: erledigter Pfad ist markiert', /^✓ Lernpfad 6 \/ 6$/.test(await p.$eval('#dlgSetup .op-path', (e) => e.textContent)), await p.$eval('#dlgSetup .op-path', (e) => e.textContent));
  await p.keyboard.press('Escape');
  await reloadSaved(p);
  await p.click('#tabTrain');
  s = await state(p);
  check('Neuladen am Ende: Pfad, Archiv und Übungen sind erhalten', (await pathCard(p)).done === 6 && s.profile.path.italienisch.idea === nIt.idea && s.profile.path.sizilianisch.idea === nSi.idea
    && s.profile.games.map((x) => x.loy).join() === 'high,mid' && s.profile.drills.italienisch.bestVary === 100 && solvedTraps.every((id) => s.profile.traps[id] && s.profile.traps[id].ok === 1));
  await p.selectOption('#trainOpening', 'sizilianisch');
  check('Andere Eröffnung: eigener Stand', (await shown(p)) === 'idea:done main:next loyal:open traps:open vary:open side:locked');
  check('1280 px: nichts ragt seitlich hinaus', (await overflow(p)) === 0);
  await p.context().close();

  // =====================================================================================================
  // (B) Einstieg: Die Empfehlung kündigt den Pfad an, „So starten“ führt zu Stufe 1
  // =====================================================================================================
  p = await mk();
  await p.waitForSelector('#dlgWelcome[open]');
  const answer = async (a) => { for (const k of Object.keys(a)) await p.check(`#about-${k}-${a[k]}`, { force: true }); };
  await answer({ experience: 'casual', goal: 'play', style: 'any', side: 'any' });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  check('Empfehlung „Freies Spiel“: kein Hinweis auf einen Lernpfad', (await p.$eval('#welcomeRec', (e) => e.dataset.opening)) === 'frei' && !(await p.$('#welcomePath')));
  await p.click('#welcomeBack');
  await answer({ goal: 'openings', style: 'calm' });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  const recOp = await p.$eval('#welcomeRec', (e) => e.dataset.opening);
  t = await p.textContent('#welcomePath');
  check('Empfehlung mit Eröffnung: kündigt den Lernpfad mit seinen Schritten an', recOp !== 'frei' && /Lernpfad in 6 Schritten: Idee verstehen → Hauptvariante üben → Partie mit treuem Gegner → Fallen kennen → Partie mit Abweichungen → Nebenvarianten üben\./.test(t) && /Nach „So starten“/.test(t) && /Reiter „Training“/.test(t), t);
  await p.evaluate(() => window.SchachCoach.language('en'));
  t = await p.textContent('#welcomePath');
  check('… nach dem Umschalten auf Englisch', /learning path in 6 steps: Understand the idea → Practice the main line → Game against a loyal opponent → Know the traps → /.test(t) && /After “Start like this”/.test(t), t);
  await clean(p, 'Empfehlung mit Lernpfad ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.click('#welcomeStart');
  await p.waitForFunction(() => !document.querySelector('dialog[open]') && !!document.querySelector('.board.interactive'), null, { timeout: 30000 });
  h1 = await hint(p, 'intro');
  check('„So starten“: Die erste Karte des Coachs führt zu Stufe 1', (await state(p)).game.openingId === recOp && h1 && h1.op === recOp && /Dein Lernpfad: Schritt 1 von 6 – Idee verstehen\./.test(h1.text) && h1.next === 'Weiter: Idee verstehen', JSON.stringify(h1));
  await p.click('[data-path-hint="intro"] [data-act="path-next"]');
  await p.waitForSelector('#strip:not([hidden])');
  check('… ein Klick öffnet Strategie und Hauptvariante', (await tabOpen(p, 'Plan')) && (await state(p)).training === null && (await p.evaluate(() => document.activeElement.id)) === 'panelPlan');
  await p.click('#btnNew');
  await p.waitForSelector('#dlgSetup[open]');
  await p.check('#setupOpening-frei', { force: true });
  await p.click('#setupStart');
  await p.waitForFunction(() => window.SchachCoach.state().game.openingId === 'frei' && !!document.querySelector('.board.interactive'));
  await p.click('#tabPlan');
  check('Freies Spiel: kein Hinweis im Coach- und im Strategie-Reiter', !(await p.$('[data-path-hint]')));
  await p.click('#tabTrain');
  check('Freies Spiel: der Reiter „Training“ zeigt den Pfad einer wählbaren Eröffnung', (await pathCard(p)).total === 6 && (await pathCard(p)).op !== 'frei');
  await p.context().close();

  // =====================================================================================================
  // (C) Englisch, mit einem Lernstand aus der Zeit vor dem Lernpfad
  // =====================================================================================================
  const oldProfile = { v: 1, bank: [], games: [
    { id: 'alt1', t: T0 - 3 * DAY, op: 'italienisch', side: 0, level: 2, res: 'w', acc: 74, n: 31, book: 7, mis: 2, bl: 0 },
    { id: 'alt2', t: T0 - 2 * DAY, op: 'spanisch', side: 0, level: 2, res: 'l', acc: 51, n: 24, book: 2, mis: 3, bl: 1 },
  ], drills: { italienisch: { runs: 2, known: 13, total: 14, best: 93, t: T0 - DAY } } };
  p = await mk({ locale: 'en-US', store: { v: 1, settings: Object.assign({}, SETTINGS, { loyalty: 'high' }), profile: oldProfile } });
  await p.waitForSelector('.board.interactive');
  check('Englisch: Sprache folgt dem Gerät', (await p.evaluate(() => document.documentElement.lang)) === 'en');
  await p.click('#tabTrain');
  check('Alter Lernstand: frühere Übung gilt für die Hauptvariante, frühere Partie als „stays in theory“', (await shown(p)) === 'idea:next main:done loyal:done traps:open vary:open side:open', await shown(p));
  t = await text(p, '#pathCard');
  check('Englisch: Pfad mit Titel, Stand, Stufen und Hinweisen', /Your learning path/i.test(t) && /2 of 6 steps complete/.test(t) && /Understand the idea/.test(t) && /Practice the main line/.test(t) && /Game against a loyal opponent/.test(t)
    && /Know the traps/.test(t) && /No trap solved on the first try yet/.test(t) && /Game with deviations/.test(t) && /Practice the sidelines/.test(t) && /Best result: 93%/.test(t) && /Best game: 7 book moves/.test(t) && /at least up to move 9/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  check('Englisch: Stand und Schaltflächen', (await p.$$eval('#pathList .path-state', (els) => els.map((e) => e.textContent).join('|'))) === 'Up next|Done|Done|Open|Open|Open'
    && (await p.$$eval('#pathList button', (els) => els.map((e) => e.getAttribute('aria-label')).join('|'))) === 'Next: Understand the idea|Again: Practice the main line|Again: Game against a loyal opponent|Start: Know the traps|Start: Game with deviations|Start: Practice the sidelines');
  await clean(p, 'Englisch: Reiter „Training“ ohne deutsche Texte');
  await p.click('#pathCard [data-act="path-next"]');
  await p.waitForSelector('#strip:not([hidden])');
  for (let i = 0; i < nIt.idea; i++) await p.click('#strip .strip-head .btn:nth-of-type(2)');
  h1 = await hint(p, 'plan');
  check('Englisch: Stufe 1 geschafft, Ansage und Hinweis', /Learning path: step 1 complete – Understand the idea\. Up next: Know the traps\./.test(await announce(p)) && h1.fresh && h1.done === 3 && h1.next === 'Next: Know the traps', (await announce(p)) + ' ' + JSON.stringify(h1));
  await clean(p, 'Englisch: Strategie-Reiter mit Vorschau ohne deutsche Texte');
  // Stufe 4 auf Englisch: drei Fallen auf Anhieb
  await p.click('[data-path-hint="plan"] [data-act="path-next"]');
  await p.waitForSelector('#trapCard');
  check('Englisch: Stufe 4 startet das Fallen-Training', (await state(p)).training.kind === 'trap' && (await p.textContent('#chipSide')) === 'Trap training' && /Trap training · Exercise 1 of 4/i.test(await text(p, '#trapCard')));
  await clean(p, 'Englisch: Aufgabe des Fallen-Trainings ohne deutsche Texte');
  await solveTrap(p);
  await p.click('#trapCard [data-act="trap-next"]');
  await solveTrap(p);
  await p.click('#trapCard [data-act="trap-next"]');
  await solveTrap(p);
  h1 = await hint(p, 'trap');
  check('Englisch: Stufe 4 geschafft, Ansage und Hinweis', /Learning path: step 4 complete – Know the traps\. Up next: Game with deviations\./.test(await announce(p)) && h1 && h1.fresh && h1.done === 4 && h1.next === 'Next: Game with deviations', (await announce(p)) + ' ' + JSON.stringify(h1));
  await clean(p, 'Englisch: gelöste Falle mit Bestätigung ohne deutsche Texte');
  await p.click('[data-path-hint="trap"] [data-act="path-next"]');
  await p.waitForFunction(() => { const x = window.SchachCoach.state(); return x.training === null && x.game.loyalty === 'mid' && !!document.querySelector('.board.interactive'); });
  s = await state(p);
  h1 = await hint(p, 'intro');
  check('Englisch: Stufe 5 startet die Partie mit „deviates occasionally“', s.settings.loyalty === 'mid' && s.game.moves.length === 0 && /New game: Italian Game\. The computer: Deviates occasionally\./.test(await announce(p))
    && h1 && /Your learning path: step 5 of 6 – Game with deviations\. This game counts toward it\./.test(h1.text) && h1.next === '', (await announce(p)) + ' ' + JSON.stringify(h1));
  await clean(p, 'Englisch: Coach-Reiter mit Hinweis ohne deutsche Texte');
  await playBook(p, 'italienisch', 4);
  await resign(p);
  h1 = await hint(p, 'over');
  check('Englisch: zu kurze Partie schafft die Stufe nicht – die Karte zeigt den Stand und bietet sie wieder an', h1 && !h1.fresh && h1.done === 4 && /Your learning path: step 5 of 6 – Game with deviations\./.test(h1.text) && h1.next === 'Next: Game with deviations'
    && !/Learning path/.test(await announce(p)), JSON.stringify(h1));
  await clean(p, 'Englisch: Karte nach der Partie ohne deutsche Texte');
  await p.click('[data-path-hint="over"] [data-act="path-show"]');
  check('Englisch: Hinweis der Stufe erklärt, was fehlt', (await tabOpen(p, 'Train')) && /No game of at least 10 moves so far/.test(await text(p, '#pathList [data-stage="vary"]')));
  await clean(p, 'Englisch: Reiter „Training“ nach der Partie ohne deutsche Texte');
  await p.click('#btnNew');
  await p.waitForSelector('#dlgSetup[open]');
  check('Englisch: Stand in „New game“', (await p.$eval('#dlgSetup .op-path', (e) => e.textContent + '|' + e.getAttribute('title'))) === 'Path 4 / 6|Learning path: 4 of 6 steps complete');
  await clean(p, 'Englisch: „New game“ ohne deutsche Texte');
  await p.keyboard.press('Escape');
  await p.evaluate(() => window.SchachCoach.command('help'));
  await p.waitForSelector('#dlgHelp[open]');
  check('Englisch: Hilfe erklärt den Lernpfad', /Learning path: In the “Training” tab every opening guides you step by step: Understand the idea → Practice the main line → Game against a loyal opponent → Know the traps → /.test(await text(p, '#dlgHelp')));
  await clean(p, 'Englisch: Hilfe ohne deutsche Texte');
  await p.keyboard.press('Escape');
  // Übung mit Fehlversuchen: unter 80 % ist die Stufe nicht geschafft (hier: Spanisch, noch nie geübt)
  await p.click('#tabTrain');
  await p.selectOption('#trainOpening', 'spanisch');
  check('Englisch: alte Partie mit zu wenigen Buchzügen zählt nicht', (await shown(p)) === 'idea:next main:open loyal:open traps:open vary:open side:locked' && /Best game: 2 book moves/.test(await text(p, '#pathList [data-stage="loyal"]')));
  await p.click('#pathList [data-stage="main"] button');
  await p.waitForSelector('#drillCard');
  for (let i = 0; i < 4; i++) {
    // viermal: zwei Fehlversuche, dann der gezeigte Buchzug
    await p.waitForFunction(() => { const x = window.SchachCoach.state().training; return x && x.status === 'user'; }, null, { timeout: 20000 });
    const moves = (await state(p)).training.moves, uci = await bookMove(p, 'spanisch', moves);
    await mv(p, 'a2', 'a3'); await mv(p, 'h2', 'h3');
    await mv(p, uci.slice(0, 2), uci.slice(2, 4));
    await p.waitForFunction((n) => window.SchachCoach.state().training.moves.length > n, moves.length);
  }
  await driveDrill(p, 'spanisch');
  s = await state(p);
  h1 = await hint(p, 'drill');
  check('Englisch: Übung mit vier Hilfen bleibt unter 80 % – Stufe nicht geschafft, Stand statt Bestätigung', s.profile.drills.spanisch.bestMain < 80 && s.profile.drills.spanisch.runsMain === 1 && h1 && !h1.fresh && h1.done === 0 && /Your learning path: step 1 of 6/.test(h1.text), JSON.stringify([s.profile.drills.spanisch, h1]));
  await clean(p, 'Englisch: Übungskarte ohne deutsche Texte');
  await p.click('#tabTrain');
  check('Englisch: Hinweis nennt das beste Ergebnis', new RegExp(`Best result: ${s.profile.drills.spanisch.bestMain}%`).test(await text(p, '#pathList [data-stage="main"]')) && (await shown(p)).startsWith('idea:next main:open'));
  await p.evaluate(() => window.SchachCoach.language('de'));
  check('Englisch → Deutsch im laufenden Betrieb: Pfad wechselt die Sprache', /Dein Lernpfad/i.test(await text(p, '#pathCard')) && /Bestes Ergebnis: \d+ %/.test(await text(p, '#pathList [data-stage="main"]')) && /Spanische Partie/.test(await text(p, '#practiceCard')));
  await p.context().close();

  // =====================================================================================================
  // (D) Telefon (390 px), dunkel: nichts ragt seitlich hinaus – deutsch und englisch
  // =====================================================================================================
  const midProfile = { v: 1, bank: [], games: [
    { id: 'm1', t: T0 - DAY, op: 'damengambit-abgelehnt', side: 1, level: 2, res: 'd', acc: 66, n: 30, book: 6, mis: 1, bl: 0, loy: 'high' },
  ], drills: { 'damengambit-abgelehnt': { runs: 3, known: 12, total: 14, best: 86, t: T0, runsMain: 3, bestMain: 86, runsVary: 0, bestVary: 0 } }, path: { 'damengambit-abgelehnt': { idea: 28 } },
  // diese Eröffnung hat genau drei Fallen: Alle sind auf Anhieb gelöst; dazu ein Eintrag zu einer Falle, die es nicht gibt
  traps: Object.fromEntries(['damengambit-abgelehnt-elefantenfalle', 'damengambit-abgelehnt-lxb4', 'damengambit-abgelehnt-london-gabel', 'gibt-es-nicht'].map((id) => [id, { seen: 2, ok: 1, streak: 1, t: T0 - DAY, due: T0 + DAY }])) };
  p = await mk({ viewport: { width: 390, height: 844 }, touch: true, dark: true, store: { v: 1, settings: Object.assign({}, SETTINGS, { side: 'b', openingId: 'damengambit-abgelehnt', theme: 'dark', loyalty: 'high' }), profile: midProfile } });
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 1 && !!document.querySelector('.board.interactive'), null, { timeout: 30000 });
  const inside = (sel) => p.evaluate((q) => {
    const panel = document.querySelector('.tabpanel:not([hidden])').getBoundingClientRect();
    return Array.from(document.querySelectorAll(q)).filter((e) => e.getClientRects().length).every((e) => { const r = e.getBoundingClientRect(); return r.left >= panel.left - 1 && r.right <= panel.right + 1; });
  }, sel);
  s = await state(p);
  check('390 px: gespeicherte Fallen zählen für die Stufe; der Eintrag zu einer unbekannten Falle ist entfernt', Object.keys(s.profile.traps).length === 3 && !s.profile.traps['gibt-es-nicht'], Object.keys(s.profile.traps).join(' '));
  for (const lang of ['de', 'en']) {
    await p.evaluate((l) => window.SchachCoach.language(l), lang);
    await p.click('#tabTrain');
    check(`390 px (${lang}): Pfad passt in die Breite`, (await overflow(p)) === 0 && (await inside('#pathCard, #pathCard .path-step, #pathCard button, #pathCard .tag, #practiceCard button, #trapsCard, #trapsCard p, #trapsCard button'))
      && (await shown(p)) === 'idea:done main:done loyal:done traps:done vary:next side:open', await shown(p));
    await p.click('#tabPlan');
    check(`390 px (${lang}): Hinweis im Strategie-Reiter passt in die Breite`, (await overflow(p)) === 0 && (await inside('[data-path-hint="plan"], [data-path-hint="plan"] button')) && (await hint(p, 'plan')).done === 4);
    await p.click('#tabCoach');
  }
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.click('#btnNew');
  if (await p.$('#dlgConfirm[open]')) await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForSelector('#dlgSetup[open]');
  check('390 px: „Neue Partie“ mit Stand des Lernpfads passt in die Breite', (await overflow(p)) === 0 && (await p.$eval('#dlgSetup .op-path', (e) => { const r = e.getBoundingClientRect(), d = document.getElementById('dlgSetup').getBoundingClientRect(); return e.textContent === 'Lernpfad 4 / 6' && r.right <= d.right && r.left >= d.left; })));
  await p.keyboard.press('Escape');
  await p.click('#tabTrain');
  await p.click('#pathCard [data-act="path-next"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.loyalty === 'mid' && window.SchachCoach.state().game.moves.length >= 1 && !!document.querySelector('.board.interactive'), null, { timeout: 30000 });
  s = await state(p);
  check('390 px: Stufe startet die Partie mit Schwarz und „weicht gelegentlich ab“', s.game.userSide === 1 && s.game.openingId === 'damengambit-abgelehnt' && s.settings.side === 'b' && (await tabOpen(p, 'Coach')) && (await overflow(p)) === 0);
  await p.context().close();

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 4).join(' | '));
  await b.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
