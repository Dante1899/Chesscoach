// Erkennung der tatsächlich gespielten Eröffnung: Der Coach folgt der Theorie der Stellung auf dem Brett,
// auch wenn eine andere Strategie eingestellt war. Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (settings) => {
    const store = { v: 1, settings: Object.assign({ side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, onboarded: true }, settings || {}) };
    const c = await b.newContext({ viewport: { width: 1280, height: 860 }, locale: 'de-DE' });
    await c.addInitScript(`if (!localStorage.getItem('schachcoach.v1')) localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(store))})`);
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board.interactive');
    if (await p.$('dialog[open]')) await p.keyboard.press('Escape');
    return p;
  };
  const play = async (p, uci, wait) => {
    const n0 = (await state(p)).game.moves.length;
    await p.click(`[data-sq="${uci.slice(0, 2)}"]`); await p.click(`[data-sq="${uci.slice(2, 4)}"]`);
    if (wait !== false) await p.waitForFunction((n) => window.SchachCoach.state().game.moves.length >= n + 2 && document.querySelector('.board.interactive'), n0, { timeout: 25000 });
  };
  const coachText = (p) => p.evaluate(() => document.querySelector('#panelCoach').innerText);
  const recommended = async (p) => { await p.waitForSelector('.cand[data-uci]'); return p.evaluate(() => document.querySelector('.cand .cand-move').textContent); };

  // (a) Italienisch eingestellt, Schottisch gespielt
  let p = await mk();
  await play(p, 'e2e4'); await play(p, 'g1f3');
  let s = await state(p);
  check('Vor der Abweichung gilt die gewählte Strategie', s.game.openingId === 'italienisch' && s.game.moves.join(' ') === 'e2e4 e7e5 g1f3 b8c6', s.game.moves.join(' '));
  await play(p, 'd2d4');
  s = await state(p);
  // der Computer darf hier auch eine Nebenvariante wählen – für die folgenden Prüfungen wird 3… exd4 gebraucht
  for (let i = 0; i < 12 && s.game.moves[5] !== 'e5d4'; i++) { await p.click('#btnUndo'); await play(p, 'd2d4'); s = await state(p); }
  check('3. d4 wird als Schottische Partie erkannt', s.game.openingId === 'schottisch', s.game.openingId);
  check('Die Einstellung für neue Partien bleibt unverändert', s.settings.openingId === 'italienisch');
  check('Der Computer antwortet mit Theorie (3… exd4)', s.game.moves[5] === 'e5d4', s.game.moves[5]);
  let txt = await coachText(p);
  check('Hinweis „Eröffnung erkannt“ wird gezeigt', /Eröffnung erkannt/.test(txt) && /Schottische Partie/.test(txt));
  check('Der Zug gilt als Buchzug, nicht als Abweichung', s.game.fb[4] && s.game.fb[4].quality === 'book', s.game.fb[4] && s.game.fb[4].quality);
  check('Empfehlung in der Schottischen Partie: Sxd4', (await recommended(p)) === 'Sxd4', await recommended(p));
  check('Im Buch wird 4. Lc4 als Schottisches Gambit genannt', /Lc4/.test(txt) && /Schottisches Gambit/i.test(txt));
  // 4. Lc4: Wechsel ins Gambit-Buch
  await play(p, 'f1c4');
  s = await state(p);
  check('4. Lc4 wird als Schottisches Gambit erkannt', s.game.openingId === 'schottisches-gambit', s.game.openingId);
  check('Lc4 gilt als Buchzug', s.game.fb[6] && s.game.fb[6].quality === 'book');
  // (c) Zurücknehmen macht die Erkennung rückgängig
  await p.click('#btnUndo');
  s = await state(p);
  check('Zurücknehmen: wieder Schottische Partie', s.game.openingId === 'schottisch' && s.game.moves.length === 6, s.game.openingId + ' ' + s.game.moves.length);
  await p.click('#btnUndo');
  s = await state(p);
  check('Zweimal zurück: wieder Italienische Partie', s.game.openingId === 'italienisch' && s.game.moves.length === 4, s.game.openingId + ' ' + s.game.moves.length);
  check('In der Italienischen Partie empfiehlt der Coach Lc4', (await recommended(p)) === 'Lc4', await recommended(p));
  // (g) Erkennung übersteht das Neuladen
  await play(p, 'd2d4');
  await p.reload(); await p.waitForSelector('.board.interactive');
  s = await state(p);
  check('Nach dem Neuladen bleibt die erkannte Eröffnung', s.game.openingId === 'schottisch' && s.game.home === 'italienisch', s.game.openingId + '/' + s.game.home);
  await p.click('#btnUndo');
  s = await state(p);
  check('Zurücknehmen nach dem Neuladen stellt die gewählte Strategie her', s.game.openingId === 'italienisch', s.game.openingId);
  await p.context().close();

  // (b) Königsgambit aus der Italienischen Partie heraus
  p = await mk();
  await play(p, 'e2e4'); await play(p, 'f2f4');
  s = await state(p);
  check('2. f4 wird als Königsgambit erkannt', s.game.openingId === 'koenigsgambit' && s.game.fb[2].quality === 'book', s.game.openingId);
  await p.context().close();

  // (b1) Mehrdeutiger Zug: 1. e4 mit eingestelltem Damengambit passt zu vielen Eröffnungen
  p = await mk({ openingId: 'damengambit' });
  await play(p, 'e2e4');
  s = await state(p);
  txt = await coachText(p);
  check('1. e4 statt Damengambit: vorerst einfachste e4-Eröffnung, ohne falsche Gewissheit', s.game.openingId === 'italienisch' && /passt zu mehreren Eröffnungen/.test(txt) && !/Eröffnung erkannt/.test(txt), s.game.openingId);
  if (s.game.moves[1] === 'e7e5') {
    await play(p, 'f2f4');
    s = await state(p); txt = await coachText(p);
    check('Danach 2. f4: eindeutig Königsgambit', s.game.openingId === 'koenigsgambit' && /Eröffnung erkannt/.test(txt), s.game.openingId);
  }
  await p.context().close();

  // (b2) Evans-Gambit
  p = await mk();
  await play(p, 'e2e4'); await play(p, 'g1f3'); await play(p, 'f1c4');
  s = await state(p);
  if (s.game.moves[5] === 'f8c5') {
    await play(p, 'b2b4');
    s = await state(p);
    check('4. b4 wird als Evans-Gambit erkannt', s.game.openingId === 'evans-gambit', s.game.openingId);
  } else check('4. b4 wird als Evans-Gambit erkannt (übersprungen: Schwarz spielte nicht Lc5)', true, s.game.moves[5]);
  await p.context().close();

  // (d) Modus „Vorschlagen“: erst beurteilen, beim Spielen wechseln
  p = await mk({ coach: 'propose' });
  await play(p, 'e2e4', false);
  await p.waitForSelector('#proposalCard [data-act="play-own"]'); await p.click('#proposalCard [data-act="play-own"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 2 && document.querySelector('.board.interactive'));
  await play(p, 'f2f4', false);
  await p.waitForSelector('#proposalCard [data-act="play-own"]');
  s = await state(p);
  txt = await p.evaluate(() => document.querySelector('#proposalCard').innerText);
  check('Vorschlag aus anderer Eröffnung: noch kein Wechsel', s.game.openingId === 'italienisch');
  check('Vorschlag wird als Zug des Königsgambits erklärt', /Königsgambit/.test(txt) && /andere[rn]? Eröffnung/.test(txt), txt.slice(0, 160).replace(/\n/g, ' | '));
  await p.click('#proposalCard [data-act="play-own"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 4 && document.querySelector('.board.interactive'));
  s = await state(p);
  check('Nach dem Spielen des Vorschlags: Königsgambit', s.game.openingId === 'koenigsgambit', s.game.openingId);
  await p.context().close();

  // (e) Schwarz: Sizilianisch eingestellt, 1… e5 gespielt
  p = await mk({ side: 'b', openingId: 'sizilianisch' });
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 1 && document.querySelector('.board.interactive'));
  await play(p, 'e7e5');
  s = await state(p);
  check('1… e5 statt Sizilianisch: Offenes Spiel erkannt', s.game.openingId === 'offenes-spiel' && s.game.fb[1].quality === 'book', s.game.openingId);
  check('Der Computer bleibt in der Theorie des Offenen Spiels', ['g1f3', 'f2f4', 'b1c3', 'f1c4'].includes(s.game.moves[2]), s.game.moves[2]);
  await p.context().close();

  // (f) Wiener Partie: nur aus den Büchern der Gegenseite bekannt – der Computer antwortet trotzdem mit Theorie
  p = await mk();
  await play(p, 'e2e4'); await play(p, 'b1c3');
  s = await state(p);
  txt = await coachText(p);
  check('Unbekannt für Weiß: Strategie bleibt, Computer antwortet mit Theorie', s.game.openingId === 'italienisch' && s.game.moves[3] === 'g8f6' && /Theorie: /.test(txt), s.game.moves[3] + ' ' + (/Theorie: [^\n]*/.exec(txt) || [''])[0]);
  // (h) neue Partie beginnt wieder mit der Einstellung
  await p.context().close();
  p = await mk();
  await play(p, 'e2e4'); await play(p, 'f2f4');
  await p.evaluate(() => { window.SchachCoach.command('new'); });
  await p.waitForSelector('#dlgConfirm[open] button[type="submit"]'); await p.click('#dlgConfirm[open] button[type="submit"]');
  await p.waitForSelector('#setupStart'); await p.click('#setupStart');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length === 0 && document.querySelector('.board.interactive'));
  s = await state(p);
  check('Neue Partie beginnt mit der eingestellten Strategie', s.game.openingId === 'italienisch' && s.game.moves.length === 0, s.game.openingId + ' ' + s.game.moves.length);
  await p.context().close();

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen` : 'Alle Prüfungen bestanden');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
