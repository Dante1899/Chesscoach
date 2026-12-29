// Einstieg mit Empfehlung im Browser: Begrüßung beim ersten Start, vier Fragen, Vorschlag mit Begründungen,
// Übernehmen / selbst einstellen / überspringen, erneuter Aufruf aus „Neue Partie“ und den Einstellungen,
// Vorschläge des Coachs nach einer Partie (Stärke, Coaching), Englisch, Telefonansicht.
// Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie)\b/;
/** Alle sichtbaren Texte und Beschriftungen der Seite; liefert die Zeilen, die deutsch aussehen (wie in e2e-english.js). */
const germanLines = async (p) => {
  const lines = await p.evaluate(() => {
    const out = (document.body.innerText || '').split('\n');
    for (const el of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) {
      if (!el.getClientRects().length) continue;
      for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (el.hasAttribute(a)) out.push(el.getAttribute(a));
    }
    out.push(document.title);
    return out;
  });
  return Array.from(new Set(lines.map((l) => l.trim()).filter((l) => l && GERMAN.test(l.replace(PROPER, '')))));
};
const clean = async (p, name) => { const g = await germanLines(p); check(name, g.length === 0, g.slice(0, 4).join(' ¦ ')); };
const KEY = 'schachcoach.v1';
const DEFAULT = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high' };
const same = (s, want) => Object.keys(want).every((k) => s[k] === want[k]);
const setupOf = (s) => JSON.stringify({ side: s.side, openingId: s.openingId, level: s.level, coach: s.coach, loyalty: s.loyalty });

(async () => {
  const b = await chromium.launch();
  const errs = [];
  /** Neuer Browser-Kontext; `store`: Speicherinhalt, der vor dem ersten Laden angelegt wird (sonst: allererster Start). */
  const mk = async (opts) => {
    opts = opts || {};
    const c = await b.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: opts.locale || 'de-DE', hasTouch: !!opts.touch });
    if (opts.store) await c.addInitScript(`if (!localStorage.getItem('${KEY}')) localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(opts.store))})`);
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board .piece');
    return p;
  };
  const answer = async (p, a) => { for (const k of Object.keys(a)) await p.check(`#about-${k}-${a[k]}`, { force: true }); };
  const welcomeOpen = (p) => p.evaluate(() => !!document.querySelector('#dlgWelcome[open]'));
  const recOnPage = (p) => p.$eval('#welcomeRec', (e) => ({ side: e.dataset.side, openingId: e.dataset.opening, level: +e.dataset.level, coach: e.dataset.coach, loyalty: e.dataset.loyalty }));
  const expected = (p, a) => p.evaluate((x) => { const r = SC.Advisor.recommend(x, SC_OPENINGS); return { side: r.side, openingId: r.openingId, level: r.level, coach: r.coach, loyalty: r.loyalty }; }, a);
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const reloadSaved = async (p) => { await p.waitForTimeout(450); await p.reload(); await p.waitForSelector('.board .piece'); };
  const text = (p, sel) => p.evaluate((s) => document.querySelector(s).innerText, sel);

  // ---------- (a) Erster Start auf Deutsch: Fragen, Empfehlung, „So starten“ ----------
  let p = await mk();
  await p.waitForSelector('#dlgWelcome[open]');
  let s = await state(p);
  check('Erster Start: Begrüßung erscheint über einer spielbereiten Partie', s.game && s.game.moves.length === 0 && s.settings.onboarded === false && s.settings.about === null);
  let t = await text(p, '#dlgWelcome');
  check('Begrüßung: Titel, vier Fragen, Sprachwahl', /Willkommen bei Schachcoach/.test(t) && (await p.$$('#dlgWelcome fieldset')).length === 4 && (await p.$eval('#welcomeLang', (e) => e.value)) === 'de', t.replace(/\s+/g, ' ').slice(0, 90));
  check('Nichts ist vorausgewählt', (await p.$$('#dlgWelcome input[type="radio"]:checked')).length === 0 && (await p.$$('#dlgWelcome input[type="radio"]')).length === 14);
  check('Dialog ist benannt (aria-labelledby)', (await p.$eval('#dlgWelcome', (d) => document.getElementById(d.getAttribute('aria-labelledby')).textContent)) === 'Willkommen bei Schachcoach');
  await p.click('#welcomeNext');
  check('Ohne Antworten: Hinweis statt Empfehlung, erste offene Frage hat den Fokus', (await p.isVisible('#welcomeMissing')) && !(await p.$('#welcomeRec'))
    && (await p.evaluate(() => document.activeElement.id)) === 'about-experience-rules' && (await p.$$('#dlgWelcome .field-missing')).length === 4);
  // Tastatur: Leertaste wählt, Pfeiltaste wandert in der Gruppe weiter
  await p.keyboard.press('Space');
  check('Tastatur: Leertaste wählt die Antwort', await p.isChecked('#about-experience-rules'));
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  check('Tastatur: Pfeiltasten wechseln die Antwort', await p.isChecked('#about-experience-regular'));
  check('Beantwortete Frage ist nicht mehr markiert', (await p.$$('#dlgWelcome .field-missing')).length === 3);
  const A1 = { experience: 'regular', goal: 'planning', style: 'calm', side: 'b' };
  await answer(p, { goal: 'planning', style: 'calm' });
  // Sprachwechsel bei offenem Dialog: Texte wechseln, Antworten bleiben
  await p.evaluate(() => window.SchachCoach.language('en'));
  t = await text(p, '#dlgWelcome');
  check('Sprachwechsel baut die offenen Fragen neu auf', /Welcome to Schachcoach/.test(t) && /How well do you know chess/i.test(t) && !/Willkommen/.test(t)
    && (await p.isChecked('#about-experience-regular')) && (await p.isChecked('#about-goal-planning')) && (await welcomeOpen(p)), t.replace(/\s+/g, ' ').slice(0, 80));
  check('… und der Fokus bleibt auf der zuletzt gewählten Antwort', (await p.evaluate(() => document.activeElement.id)) === 'about-style-calm');
  await p.selectOption('#welcomeLang', 'de');
  await p.waitForFunction(() => document.documentElement.lang === 'de');
  check('Sprachwahl im Dialog wirkt sofort und behält die Antworten', /Wie gut kennst du Schach/i.test(await text(p, '#dlgWelcome')) && (await p.isChecked('#about-style-calm')));
  await p.click('#welcomeNext');
  check('Drei von vier Fragen beantwortet: weiter nur mit allen', !(await p.$('#welcomeRec')) && (await p.evaluate(() => document.activeElement.id)) === 'about-side-w');
  await answer(p, { side: 'b' });
  await p.keyboard.press('Enter');
  await p.waitForSelector('#welcomeRec');
  let rec = await recOnPage(p), want = await expected(p, A1);
  check('Empfehlung entspricht dem Berater', JSON.stringify(rec) === JSON.stringify(want) && rec.side === 'b' && rec.coach === 'propose' && rec.level === 3, JSON.stringify(rec));
  t = await text(p, '#welcomeRec');
  const opName = await p.evaluate((id) => SC_OPENINGS.find((o) => o.id === id).name, rec.openingId);
  const opSum = await p.evaluate((id) => SC_OPENINGS.find((o) => o.id === id).summary, rec.openingId);
  check('Vorschlag nennt Farbe, Eröffnung mit Kurzbeschreibung, Stufe mit Namen, Coaching und Eröffnungstreue',
    t.includes('Schwarz') && t.includes(opName) && t.includes(opSum) && /Stufe 3 – Gelegenheitsspieler/.test(t) && t.includes('Vorschlagen') && t.includes('Du schlägst zuerst selbst einen Zug vor') && /Weicht gelegentlich ab/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  const whys = await p.$$eval('#welcomeRec .rec-why', (els) => els.map((e) => e.textContent));
  check('Jede der sechs Entscheidungen ist begründet („Weil du …“)', whys.length === 6 && whys.every((w) => /^Weil (du|dir) /.test(w)), whys.join(' ¦ ').slice(0, 140));
  check('Fokus liegt auf „So starten“', (await p.evaluate(() => document.activeElement.id)) === 'welcomeStart');
  s = await state(p);
  check('Antworten sind gespeichert, die Einstellungen noch unverändert', JSON.stringify(s.settings.about) === JSON.stringify(A1) && same(s.settings, DEFAULT));
  await p.evaluate(() => window.SchachCoach.language('en'));
  t = await text(p, '#dlgWelcome');
  check('Sprachwechsel baut die offene Empfehlung neu auf', /My suggestion for you/.test(t) && /Because you/.test(t) && /Level 3 – Casual player/.test(t) && !/Weil du/.test(t) && JSON.stringify(await recOnPage(p)) === JSON.stringify(rec));
  await clean(p, 'Empfehlung nach dem Umschalten ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.click('#welcomeBack');
  check('„Antworten ändern“ führt zurück zu den Fragen, Antworten bleiben', !(await p.$('#welcomeRec')) && (await p.isChecked('#about-side-b')) && (await p.isChecked('#about-goal-planning')));
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  await p.click('#welcomeStart');
  await p.waitForFunction(() => !document.querySelector('dialog[open]') && window.SchachCoach.state().game.moves.length >= 1 && document.querySelector('.board.interactive'), null, { timeout: 30000 });
  s = await state(p);
  check('„So starten“ übernimmt die Empfehlung in die Einstellungen', setupOf(s.settings) === JSON.stringify(rec) && s.settings.onboarded === true, setupOf(s.settings));
  check('… und beginnt die empfohlene Partie', s.game.openingId === rec.openingId && s.game.userSide === 1 && s.game.level === 3 && (await p.textContent('#chipName')) === opName && /Schwarz/.test(await p.textContent('#chipSide')));
  check('Coaching-Modus gilt ab jetzt (Zeitpunkt gemerkt)', s.settings.coachSince > 0);
  await reloadSaved(p);
  s = await state(p);
  check('Nach dem Neuladen: keine Begrüßung mehr, Einstellungen und Antworten erhalten', !(await welcomeOpen(p)) && setupOf(s.settings) === JSON.stringify(rec) && JSON.stringify(s.settings.about) === JSON.stringify(A1) && s.settings.onboarded === true);

  // ---------- (b) Später noch einmal: aus den Einstellungen und aus „Neue Partie“ ----------
  await p.click('#btnSettings');
  await p.waitForSelector('#dlgSettings[open]');
  t = await p.textContent('#aboutSummary');
  check('Einstellungen zeigen die Angaben', /Ich spiele regelmäßig/.test(t) && /Vorausplanen lernen/.test(t) && /Ruhig und solide/.test(t) && /Schwarz/.test(t), t);
  await p.click('#btnAdvice');
  await p.waitForSelector('#dlgWelcome[open]');
  t = await text(p, '#dlgWelcome');
  check('Erneut aufgerufen: bisherige Antworten sind eingetragen, „Abbrechen“ statt „Überspringen“', !(await p.$('#dlgSettings[open]')) && /Empfehlung für dich/.test(t)
    && (await p.isChecked('#about-experience-regular')) && (await p.isChecked('#about-side-b')) && (await p.textContent('#welcomeSkip')) === 'Abbrechen');
  await answer(p, { goal: 'openings', style: 'attack' });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  const rec2 = await recOnPage(p);
  check('Neue Antworten ergeben eine andere Empfehlung', rec2.coach === 'ask' && rec2.loyalty === 'high' && rec2.side === 'b' && rec2.openingId !== rec.openingId, JSON.stringify(rec2));
  await p.click('#welcomeCustom');
  await p.waitForSelector('#dlgSetup[open]');
  check('„Selbst einstellen“ öffnet „Neue Partie“ mit der Empfehlung', !(await welcomeOpen(p)) && (await p.isChecked('#setupSide-b')) && (await p.isChecked('#setupOpening-' + rec2.openingId))
    && (await p.$eval('#setupLevel', (e) => e.value)) === '3' && (await p.isChecked('#setupCoach-ask')) && (await p.$eval('#setupLoyalty', (e) => e.value)) === 'high');
  s = await state(p);
  check('Bis zum Start bleiben die Einstellungen, die Antworten sind neu gespeichert', setupOf(s.settings) === JSON.stringify(rec) && s.settings.about.goal === 'openings' && s.settings.about.style === 'attack');
  await p.check('#setupSide-w', { force: true });
  await p.click('#setupAdvice');
  await p.waitForSelector('#dlgWelcome[open]');
  check('„Empfehlung für mich“ in „Neue Partie“ öffnet die Fragen', !(await p.$('#dlgSetup[open]')) && (await p.isChecked('#about-goal-openings')));
  await p.keyboard.press('Escape');
  await p.waitForSelector('#dlgSetup[open]');
  check('Abbrechen führt zurück zu „Neue Partie“ mit der begonnenen Auswahl', !(await welcomeOpen(p)) && (await p.isChecked('#setupSide-w')));
  await p.click('#setupAdvice');
  await p.waitForSelector('#dlgWelcome[open]');
  await answer(p, { side: 'w', experience: 'rules', style: 'calm' });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  const rec3 = await recOnPage(p);
  await p.click('#welcomeStart');
  await p.waitForFunction(() => !document.querySelector('dialog[open]') && document.querySelector('.board.interactive'), null, { timeout: 30000 });
  s = await state(p);
  check('Aus „Neue Partie“ heraus: „So starten“ beginnt die Partie ohne Umweg', setupOf(s.settings) === JSON.stringify(rec3) && s.game.openingId === rec3.openingId && s.game.userSide === 0 && s.game.level === 1 && rec3.coach === 'full', JSON.stringify(rec3));
  // laufende Partie: vor dem Ersetzen wird nachgefragt
  const n0 = s.game.moves.length;
  await p.waitForSelector('.cand[data-uci]');
  const uci = await p.getAttribute('.cand[data-uci]', 'data-uci');
  await p.click(`[data-sq="${uci.slice(0, 2)}"]`); await p.click(`[data-sq="${uci.slice(2, 4)}"]`);
  await p.waitForFunction((n) => window.SchachCoach.state().game.moves.length >= n + 2 && document.querySelector('.board.interactive'), n0, { timeout: 30000 });
  const running = (await state(p)).game;
  await p.evaluate(() => window.SchachCoach.command('settings'));
  await p.click('#btnAdvice');
  await p.waitForSelector('#dlgWelcome[open]');
  await answer(p, { experience: 'club' });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  await p.click('#welcomeStart');
  await p.waitForSelector('#dlgConfirm[open]');
  await p.click('#dlgConfirm button:not([type="submit"]):not(.btn-icon)');
  await p.waitForFunction(() => !document.querySelector('#dlgConfirm[open]'));
  s = await state(p);
  check('Laufende Partie: Rückfrage, „Abbrechen“ lässt Partie und Empfehlung stehen', (await welcomeOpen(p)) && !!(await p.$('#welcomeRec')) && s.game.id === running.id && s.game.moves.length === running.moves.length && s.settings.level === 1);
  await p.click('#welcomeStart');
  await p.waitForSelector('#dlgConfirm[open]');
  await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForFunction((id) => !document.querySelector('dialog[open]') && window.SchachCoach.state().game.id !== id, running.id);
  s = await state(p);
  check('Nach der Bestätigung beginnt die neue Partie mit der neuen Empfehlung', s.settings.level === 5 && s.game.level === 5 && s.game.moves.length <= 1);
  await p.context().close();

  // ---------- (c) Überspringen: Escape, Kreuz und Schaltfläche lassen die Grundeinstellungen stehen ----------
  for (const [how, act] of [['Escape', (q) => q.keyboard.press('Escape')], ['Kreuz', (q) => q.click('#dlgWelcome .dialog-head .btn-icon')], ['„Überspringen“', (q) => q.click('#welcomeSkip')]]) {
    p = await mk();
    await p.waitForSelector('#dlgWelcome[open]');
    if (how === 'Kreuz') { await answer(p, { experience: 'club', goal: 'play' }); }
    await act(p);
    await p.waitForFunction(() => !document.querySelector('dialog[open]'));
    s = await state(p);
    const first = s.game.id;
    check(`${how}: Begrüßung schließt, Grundeinstellungen bleiben, Partie läuft weiter`, same(s.settings, DEFAULT) && s.settings.about === null && s.settings.onboarded === true && s.game.openingId === 'italienisch' && !!(await p.$('.board.interactive')));
    await reloadSaved(p);
    s = await state(p);
    check(`${how}: nach dem Neuladen keine Begrüßung`, !(await welcomeOpen(p)) && same(s.settings, DEFAULT) && s.game.id === first);
    if (how === 'Escape') {
      // später trotzdem erreichbar
      await p.click('#btnSettings');
      check('Ohne Angaben bieten die Einstellungen „Empfehlung für mich“ an', (await p.textContent('#btnAdvice')) === 'Empfehlung für mich' && /Beantworte vier kurze Fragen/.test(await p.textContent('#aboutSummary')));
      await p.click('#btnAdvice');
      await p.waitForSelector('#dlgWelcome[open]');
      check('Später aufgerufen: wieder nichts vorausgewählt', (await p.$$('#dlgWelcome input[type="radio"]:checked')).length === 0);
      await p.keyboard.press('Escape');
    }
    await p.context().close();
  }
  // Neuladen, solange die Begrüßung noch offen ist: Sie kommt wieder, bis sie erledigt ist
  p = await mk();
  await p.waitForSelector('#dlgWelcome[open]');
  await reloadSaved(p);
  check('Vor dem Schließen neu geladen: Begrüßung erscheint noch einmal', await welcomeOpen(p));
  await p.context().close();

  // ---------- (d) Bestehende Nutzer und beschädigte Daten ----------
  const OLD = { side: 'b', openingId: 'caro-kann', level: 4, coach: 'ask', loyalty: 'mid', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, lang: 'de' };
  p = await mk({ store: { v: 1, settings: OLD } });
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 1 && document.querySelector('.board.interactive'), null, { timeout: 30000 });
  s = await state(p);
  // Wer die App schon vor dem Einstieg benutzt hat, bekommt die vier Fragen einmal angeboten – als Neuerung, nicht als Begrüßung
  check('Gespeicherte Einstellungen aus einer älteren Fassung: Die Fragen erscheinen einmal, als Neuerung angekündigt', (await welcomeOpen(p)) && s.settings.onboarded === false && s.settings.about === null
    && same(s.settings, { side: 'b', openingId: 'caro-kann', level: 4, coach: 'ask', loyalty: 'mid' })
    && (await p.textContent('#welcomeTitle')) === 'Neu: Empfehlung für dich' && /Deine Einstellungen und dein Lernstand bleiben/.test(await text(p, '#dlgWelcome')) && (await p.textContent('#welcomeSkip')) === 'Überspringen',
    await p.textContent('#welcomeTitle'));
  const movesOld = s.game.moves.join(' ');
  await p.click('#welcomeSkip');
  await p.waitForFunction(() => !document.querySelector('dialog[open]'));
  s = await state(p);
  check('… „Überspringen“ lässt Einstellungen und Partie, wie sie waren', s.settings.onboarded === true && s.settings.about === null && same(s.settings, { side: 'b', openingId: 'caro-kann', level: 4, coach: 'ask', loyalty: 'mid' })
    && s.game.moves.join(' ') === movesOld && !!(await p.$('.board.interactive')));
  await reloadSaved(p);
  check('… und danach wird nicht noch einmal gefragt', !(await welcomeOpen(p)) && !(await p.$('dialog[open]')));
  await p.context().close();
  p = await mk({ store: { v: 1, settings: Object.assign({}, OLD, { intro: 1, about: { experience: '<img src=x>', goal: 'openings', style: 'calm', side: 'w' }, snooze: { mode: 'x', 'level-up': -5, fremd: 7 }, coachSince: 'gestern' }) } });
  s = await state(p);
  check('Beschädigte Angaben werden beim Laden verworfen', s.settings.about === null && JSON.stringify(s.settings.snooze) === '{}' && s.settings.coachSince === 0 && !(await welcomeOpen(p)), JSON.stringify([s.settings.about, s.settings.snooze, s.settings.coachSince]));
  await p.context().close();
  p = await mk({ store: { v: 1, settings: Object.assign({}, OLD, { onboarded: 'nein', about: { experience: 'club', goal: 'play', style: 'attack', side: 'b' } }) } });
  s = await state(p);
  check('Beantwortete Fragen gelten als erledigt, auch ohne Vermerk; gültige Angaben bleiben', !(await welcomeOpen(p)) && s.settings.onboarded === true && s.settings.intro === 1 && s.settings.about.experience === 'club');
  await p.context().close();
  // genau der Fall aus der Praxis: Eine Zwischenfassung hat „onboarded: true“ gespeichert, ohne die Fragen je zu zeigen
  p = await mk({ store: { v: 1, settings: Object.assign({}, OLD, { onboarded: true }) } });
  s = await state(p);
  check('Alter Vermerk „onboarded“ ohne gezeigte Fragen: Die Fragen erscheinen trotzdem einmal', (await welcomeOpen(p)) && s.settings.onboarded === false && s.settings.intro === 0 && (await p.textContent('#welcomeTitle')) === 'Neu: Empfehlung für dich');
  await p.click('#welcomeSkip');
  await p.waitForFunction(() => !document.querySelector('dialog[open]'));
  await reloadSaved(p);
  s = await state(p);
  check('… nach „Überspringen“ ist es gemerkt', !(await welcomeOpen(p)) && s.settings.intro === 1 && s.settings.onboarded === true);
  await p.context().close();

  // ---------- (e) Vorschläge des Coachs nach einer Partie ----------
  const NOW = Date.now(), HOUR = 3600000;
  const archive = (list, level) => ({ v: 1, bank: [], drills: {}, games: list.map((code, i) => ({ id: 'x' + i, t: NOW - (list.length - i) * HOUR, op: 'italienisch', side: 0, level, res: code[0], acc: +code.slice(1), n: 30, book: 6, mis: 1, bl: 0 })) });
  const seeded = (settings, games, level, opts) => mk(Object.assign({ store: { v: 1, settings: Object.assign({ side: 'w', openingId: 'italienisch', level: 2, coach: 'ask', loyalty: 'high', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, lang: 'de', intro: 1 }, settings), profile: archive(games, level) } }, opts));
  const resign = async (q) => {
    await q.waitForSelector('.board.interactive');
    await q.click('#btnResign');
    await q.waitForSelector('#dlgConfirm[open]');
    await q.click('#dlgConfirm button[type="submit"]');
    await q.waitForFunction(() => !!window.SchachCoach.state().game.result);
  };
  // Stufe höher: übernehmen
  p = await seeded({}, ['l60', 'w80', 'w78', 'w84'], 2);
  check('Während der Partie gibt es keinen Vorschlag', !(await p.$('#adviceCard')));
  await resign(p);
  await p.waitForSelector('#adviceCard');
  t = await text(p, '#adviceCard');
  check('Nach drei klaren Siegen: Vorschlag „Stufe 3“ in der Auswertung', (await p.getAttribute('#adviceCard', 'data-kind')) === 'level-up' && (await p.getAttribute('#adviceCard', 'data-to')) === '3'
    && /Vorschlag des Coachs/i.test(t) && /Stufe 3 \(Gelegenheitsspieler\)/.test(t) && /klar gewonnen/.test(t) && /Übernehmen/.test(t) && /Nicht jetzt/.test(t), t.replace(/\s+/g, ' ').slice(0, 140));
  check('Vorschlag steht in der Karte „Partie beendet“', await p.evaluate(() => /Partie beendet/.test(document.getElementById('adviceCard').closest('.card').textContent)));
  await p.focus('#adviceAccept');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#adviceDone');
  s = await state(p);
  check('„Übernehmen“ stellt die Stufe um und bestätigt es', s.settings.level === 3 && /Übernommen/.test(await p.textContent('#adviceDone')) && !(await p.$('#adviceAccept')) && (await p.evaluate(() => document.activeElement.id)) === 'btnAgain');
  check('Bestätigung wird vorgelesen (aria-live)', /Stufe 3/.test(await p.textContent('#announce')));
  await p.click('#btnAgain');
  await p.waitForSelector('.board.interactive');
  s = await state(p);
  check('Die nächste Partie läuft auf der neuen Stufe, der Vorschlag ist erledigt', s.game.level === 3 && !(await p.$('#adviceCard')) && /Stufe 3/.test(await p.textContent('#playerTop')));
  await p.context().close();
  // Stufe tiefer: ablehnen
  p = await seeded({ level: 3 }, ['w70', 'l40', 'l52', 'l45'], 3);
  await resign(p);
  await p.waitForSelector('#adviceCard');
  check('Nach drei Niederlagen: Vorschlag „Stufe 2“', (await p.getAttribute('#adviceCard', 'data-kind')) === 'level-down' && (await p.getAttribute('#adviceCard', 'data-to')) === '2' && /Stufe 2 \(Anfänger\)/.test(await text(p, '#adviceCard')));
  await p.click('#adviceDismiss');
  s = await state(p);
  check('„Nicht jetzt“ lässt die Stufe stehen und merkt sich die Ablehnung', !(await p.$('#adviceCard')) && s.settings.level === 3 && s.settings.snooze['level-down'] >= NOW && (await p.evaluate(() => document.activeElement.id)) === 'btnAgain');
  await reloadSaved(p);
  s = await state(p);
  check('Nach dem Neuladen bleibt der abgelehnte Vorschlag weg', !!s.game.result && /Partie beendet/.test(await p.textContent('#panelCoach')) && !(await p.$('#adviceCard')) && s.settings.snooze['level-down'] >= NOW);
  await p.context().close();
  // Abgelehnt, aber seither drei weitere Partien: darf wiederkommen
  p = await seeded({ level: 3, snooze: { 'level-down': NOW - 3.5 * HOUR } }, ['w70', 'l40', 'l52', 'l45'], 3);
  await resign(p);
  check('Drei Partien nach der Ablehnung darf der Vorschlag wiederkommen', !!(await p.waitForSelector('#adviceCard', { timeout: 3000 }).catch(() => null)));
  await p.context().close();
  // mehr Eigenständigkeit: Modus „Fordern“
  p = await seeded({ coach: 'full' }, ['d88', 'l90', 'w86', 'd95'], 2);
  await resign(p);
  await p.waitForSelector('#adviceCard');
  t = await text(p, '#adviceCard');
  check('Vier sehr genaue Partien im Modus „Begleiten“: Vorschlag „Fordern“', (await p.getAttribute('#adviceCard', 'data-kind')) === 'mode' && /„Fordern“/.test(t) && /sehr genau gespielt/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  await p.evaluate(() => window.SchachCoach.language('en'));
  t = await text(p, '#adviceCard');
  check('Vorschlag wechselt mit der Sprache', /Suggestion from the coach/i.test(t) && /“Challenge”/.test(t) && /Apply/.test(t) && /Not now/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  await clean(p, 'Vorschlag nach der Partie ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.click('#adviceAccept');
  s = await state(p);
  check('„Übernehmen“ stellt das Coaching um', s.settings.coach === 'ask' && s.settings.coachSince >= NOW && /„Fordern“/.test(await p.textContent('#adviceDone')));
  await p.click('#btnSettings');
  check('Einstellungen zeigen den neuen Modus', (await p.$eval('#setCoach', (e) => e.value)) === 'ask');
  await p.context().close();
  // kein Anlass: kein Vorschlag
  p = await seeded({}, ['w80', 'l60', 'w75', 'd70'], 2);
  await resign(p);
  await p.waitForFunction(() => /Partie beendet/.test(document.getElementById('panelCoach').textContent));
  check('Gemischte Ergebnisse: kein Vorschlag', !(await p.$('#adviceCard')));
  await p.context().close();

  // ---------- (f) Telefon (390 px), Deutsch ----------
  const PHONE = { viewport: { width: 390, height: 844 }, touch: true };
  const fits = (q, sel) => q.$eval(sel, (d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 && d.querySelector('.dialog-body').scrollWidth <= d.querySelector('.dialog-body').clientWidth + 1; });
  p = await mk(PHONE);
  await p.waitForSelector('#dlgWelcome[open]');
  check('Telefon: Fragen passen ohne Querscrollen', (await overflow(p)) <= 1 && (await fits(p, '#dlgWelcome')), String(await overflow(p)));
  await p.tap('#welcomeNext');
  check('Telefon: Hinweis auf offene Fragen ist sichtbar', await p.evaluate(() => { const r = document.getElementById('welcomeMissing').getBoundingClientRect(), b = document.querySelector('#dlgWelcome .dialog-body').getBoundingClientRect(); return r.height > 0 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1; }));
  for (const id of ['about-experience-casual', 'about-goal-blunders', 'about-style-attack', 'about-side-any']) await p.tap(`label:has(#${id})`);
  check('Telefon: Antippen wählt die Antworten', (await p.$$('#dlgWelcome input[type="radio"]:checked')).length === 4);
  await p.tap('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  rec = await recOnPage(p);
  check('Telefon: Empfehlung passt ohne Querscrollen', (await overflow(p)) <= 1 && (await fits(p, '#dlgWelcome')) && rec.side === 'w' && rec.coach === 'propose', JSON.stringify(rec));
  check('Telefon: alle drei Aktionen sind erreichbar', await p.evaluate(() => ['welcomeSkip', 'welcomeCustom', 'welcomeStart'].every((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.width > 40 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })));
  await p.tap('#welcomeCustom');
  await p.waitForSelector('#dlgSetup[open]');
  check('Telefon: „Neue Partie“ mit Empfehlungsknopf ohne Querscrollen', (await overflow(p)) <= 1 && (await fits(p, '#dlgSetup')) && (await p.isVisible('#setupAdvice')) && (await p.isChecked('#setupOpening-' + rec.openingId)));
  await p.tap('#setupStart');
  await p.waitForFunction(() => !document.querySelector('dialog[open]') && document.querySelector('.board.interactive'));
  s = await state(p);
  check('Telefon: Partie startet mit der Empfehlung', setupOf(s.settings) === JSON.stringify(rec) && s.game.openingId === rec.openingId && (await overflow(p)) <= 1);
  await p.context().close();
  p = await seeded({}, ['l60', 'w80', 'w78', 'w84'], 2, PHONE);
  await resign(p);
  await p.waitForSelector('#adviceCard');
  check('Telefon: Vorschlag nach der Partie ohne Querscrollen', (await overflow(p)) <= 1 && await p.$eval('#adviceCard', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
  await p.context().close();

  // ---------- (g) Englisch: erster Start auf einem englischen Gerät (Telefon und Schreibtisch) ----------
  for (const [name, opts] of [['Englisch', { locale: 'en-US' }], ['Englisch, Telefon', Object.assign({ locale: 'en-US' }, PHONE)]]) {
    p = await mk(opts);
    await p.waitForSelector('#dlgWelcome[open]');
    t = await text(p, '#dlgWelcome');
    check(`${name}: Begrüßung auf Englisch`, /Welcome to Schachcoach/.test(t) && /Four short questions/.test(t) && /I only know the rules/.test(t) && /Show recommendation/.test(t) && /Skip/.test(t) && (await p.$eval('#welcomeLang', (e) => e.value)) === 'en', t.replace(/\s+/g, ' ').slice(0, 80));
    await clean(p, `${name}: Fragen ohne deutsche Texte`);
    await p.click('#welcomeNext');
    check(`${name}: Hinweis auf offene Fragen auf Englisch`, /Please answer all four questions/.test(await p.textContent('#welcomeMissing')));
    await clean(p, `${name}: Hinweis ohne deutsche Texte`);
    const A2 = name === 'Englisch' ? { experience: 'club', goal: 'openings', style: 'attack', side: 'w' } : { experience: 'rules', goal: 'play', style: 'any', side: 'any' };
    await answer(p, A2);
    await p.click('#welcomeNext');
    await p.waitForSelector('#welcomeRec');
    rec = await recOnPage(p); want = await expected(p, A2);
    t = await text(p, '#dlgWelcome');
    const enName = await p.evaluate((id) => (id === 'frei' ? 'Free play' : SC.I18n.opening(SC_OPENINGS.find((o) => o.id === id)).name), rec.openingId);
    check(`${name}: Empfehlung auf Englisch`, JSON.stringify(rec) === JSON.stringify(want) && t.includes(enName) && /Because you/.test(t) && /Start like this/.test(t) && /Adjust it myself/.test(t) && /White/.test(t), `${rec.openingId}: ${t.replace(/\s+/g, ' ').slice(0, 70)}`);
    const whysEn = await p.$$eval('#welcomeRec .rec-why', (els) => els.map((e) => e.textContent));
    check(`${name}: sechs Begründungen (“Because you …”)`, whysEn.length === 6 && whysEn.every((w) => /^Because you /.test(w)), whysEn.join(' ¦ ').slice(0, 120));
    await clean(p, `${name}: Empfehlung ohne deutsche Texte`);
    check(`${name}: kein Querscrollen`, (await overflow(p)) <= 1 && (await fits(p, '#dlgWelcome')));
    await p.click('#welcomeStart');
    await p.waitForFunction(() => !document.querySelector('dialog[open]') && document.querySelector('.board.interactive'));
    s = await state(p);
    check(`${name}: „Start like this“ beginnt die empfohlene Partie`, setupOf(s.settings) === JSON.stringify(rec) && s.game.openingId === rec.openingId && s.settings.lang === 'en' && (await p.textContent('#chipName')) === enName, setupOf(s.settings));
    await clean(p, `${name}: Partie nach dem Einstieg ohne deutsche Texte`);
    await p.click('#btnSettings');
    await p.waitForSelector('#dlgSettings[open]');
    check(`${name}: Einstellungen nennen die Angaben auf Englisch`, /Your answers/.test(await p.textContent('#aboutSummary')) && (await p.textContent('#btnAdvice')) === 'Answer the questions again');
    await clean(p, `${name}: Einstellungen ohne deutsche Texte`);
    await p.click('#btnAdvice');
    await p.waitForSelector('#dlgWelcome[open]');
    await clean(p, `${name}: erneuter Aufruf ohne deutsche Texte`);
    await p.keyboard.press('Escape');
    await p.click('#btnNew');
    await p.waitForSelector('#dlgSetup[open]');
    check(`${name}: „Neue Partie“ bietet die Empfehlung an`, (await p.textContent('#setupAdvice')) === 'Suggest a setup for me');
    await clean(p, `${name}: „Neue Partie“ ohne deutsche Texte`);
    await p.context().close();
  }
  p = await mk({ locale: 'en-US', store: { v: 1, settings: { side: 'w', openingId: 'italienisch', level: 2, coach: 'ask', loyalty: 'high', theme: 'dark', arrows: true, evalbar: true, sound: false, split: 57, lang: 'en', intro: 1 }, profile: archive(['l60', 'w80', 'w78', 'w84'], 2) } });
  await resign(p);
  await p.waitForSelector('#adviceCard');
  t = await text(p, '#adviceCard');
  check('Englisch: Vorschlag nach der Partie', /level 3 \(Casual player\)/.test(t) && /clearly won/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  await clean(p, 'Englisch: Auswertung mit Vorschlag ohne deutsche Texte');
  await p.click('#adviceAccept');
  check('Englisch: Bestätigung', /Done: In the next game the computer plays at level 3/.test(await p.textContent('#adviceDone')));
  await clean(p, 'Englisch: Bestätigung ohne deutsche Texte');
  await p.context().close();

  // ---------- (h) „Gespeicherte Daten löschen“ beginnt wieder mit der Begrüßung ----------
  p = await mk({ store: { v: 1, settings: Object.assign({}, OLD, { side: 'w', openingId: 'london', about: A1, intro: 1 }) } });
  await p.click('#btnSettings');
  await p.click('#btnReset');
  await p.waitForSelector('#dlgConfirm[open]');
  await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForSelector('#dlgWelcome[open]');
  s = await state(p);
  check('Nach dem Löschen: Begrüßung wie beim ersten Start, Angaben entfernt', /Willkommen bei Schachcoach/.test(await text(p, '#dlgWelcome')) && s.settings.about === null && same(s.settings, DEFAULT) && (await p.$$('#dlgWelcome input[type="radio"]:checked')).length === 0);
  await p.context().close();

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(failed ? failed + ' FAIL' : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
