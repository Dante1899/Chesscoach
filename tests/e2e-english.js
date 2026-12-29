// Die App auf Englisch: Oberfläche, Coach, Eröffnungsbuch und Notation; Umschalten der Sprache mitten in der Partie.
// Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie)\b/;
/** Alle sichtbaren Texte und Beschriftungen der Seite; liefert die Zeilen, die deutsch aussehen. */
const germanLines = async (p) => {
  const lines = await p.evaluate(() => {
    const out = (document.body.innerText || '').split('\n');
    for (const el of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) {
      if (!el.getClientRects().length) continue; // geschlossene Dialoge und ausgeblendete Teile zählen nicht
      for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (el.hasAttribute(a)) out.push(el.getAttribute(a));
    }
    out.push(document.title);
    return out;
  });
  return Array.from(new Set(lines.map((l) => l.trim()).filter((l) => l && GERMAN.test(l.replace(PROPER, '')))));
};
const clean = async (p, name) => { const g = await germanLines(p); check(name, g.length === 0, g.slice(0, 4).join(' ¦ ')); };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (opts) => {
    opts = opts || {};
    const c = await b.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: opts.locale || 'en-US' });
    if (opts.settings) {
      const store = { v: 1, settings: Object.assign({ side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', theme: 'light', arrows: true, evalbar: true, sound: false, split: 57, onboarded: true }, opts.settings) };
      await c.addInitScript(`if (!localStorage.getItem('schachcoach.v1')) localStorage.setItem('schachcoach.v1', ${JSON.stringify(JSON.stringify(store))})`);
    }
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board .piece');
    // erster Start ohne gespeicherte Einstellungen: die Begrüßung überspringen (eigener Test: e2e-onboarding.js)
    if (await p.$('#dlgWelcome[open]')) await p.keyboard.press('Escape');
    return p;
  };
  const play = async (p, uci) => {
    const n0 = (await state(p)).game.moves.length;
    await p.click(`[data-sq="${uci.slice(0, 2)}"]`); await p.click(`[data-sq="${uci.slice(2, 4)}"]`);
    await p.waitForFunction((n) => window.SchachCoach.state().game.moves.length >= n + 2 && document.querySelector('.board.interactive'), n0, { timeout: 30000 });
  };
  const text = (p, sel) => p.evaluate((s) => document.querySelector(s).innerText, sel);
  const lang = (p) => p.evaluate(() => document.documentElement.lang);

  // (a) Erster Start auf einem englischen Gerät
  let p = await mk();
  await p.waitForSelector('.board.interactive');
  await clean(p, 'Erster Start ohne deutsche Texte');
  await p.click('#btnNew');
  await p.waitForSelector('#dlgSetup[open]');
  check('Englisches Gerät: Sprache Englisch', (await lang(p)) === 'en' && (await p.evaluate(() => window.SchachCoach.language())) === 'en');
  check('Sprachwahl im Startdialog steht auf English', (await p.$eval('#setupLang', (e) => e.value)) === 'en');
  let t = await text(p, '#dlgSetup');
  check('Startdialog nennt englische Eröffnungsnamen', /Italian Game/.test(t) && /Ruy Lopez/.test(t) && /London System/.test(t) && /Scotch Gambit/.test(t), t.replace(/\s+/g, ' ').slice(0, 80));
  await clean(p, 'Startdialog ohne deutsche Texte');
  await p.click('#setupStart');
  await p.waitForSelector('.board.interactive');

  // (b) Partie auf Englisch
  await play(p, 'e2e4'); await play(p, 'g1f3'); await play(p, 'f1c4');
  let s = await state(p);
  check('Einstellung gespeichert: lang = en', s.settings.lang === 'en', String(s.settings.lang));
  await p.click('#tabGame');
  t = await text(p, '#panelGame');
  check('Mitschrift in englischer Notation (Nf3, Bc4)', /Nf3/.test(t) && /Bc4/.test(t) && !/Sf3|Lc4/.test(t), t.replace(/\s+/g, ' ').slice(0, 90));
  await clean(p, 'Reiter „Game“ ohne deutsche Texte');
  await p.click('#tabCoach');
  await p.waitForSelector('.cand[data-uci]');
  t = await text(p, '#panelCoach');
  check('Coach spricht Englisch', /\b(the|your|you)\b/i.test(t) && /Italian Game|Giuoco|Two Knights|Hungarian/.test(t + (await text(p, '#panelPlan').catch(() => ''))), t.replace(/\s+/g, ' ').slice(0, 120));
  await clean(p, 'Reiter „Coach“ ohne deutsche Texte');
  await p.click('#tabPlan');
  t = await text(p, '#panelPlan');
  check('Strategie: englischer Name, Idee und Pläne', /Italian Game/.test(t) && /bishop/.test(t) && /knight/i.test(t), t.replace(/\s+/g, ' ').slice(0, 100));
  await clean(p, 'Reiter „Strategy“ ohne deutsche Texte');
  await p.click('#tabTrain');
  await clean(p, 'Reiter „Training“ ohne deutsche Texte');
  await p.click('#tabCoach');
  const king = await p.$eval('[data-sq="e1"]', (e) => e.getAttribute('aria-label'));
  check('Brettbeschriftung englisch', /white king/i.test(king) && /^e1/.test(king), king);

  // (c) Umschalten mitten in der Partie und zurück
  const movesBefore = (await state(p)).game.moves.join(' ');
  await p.click('#btnSettings');
  await p.waitForSelector('#dlgSettings[open]');
  await clean(p, 'Einstellungen ohne deutsche Texte');
  await p.selectOption('#setLang', 'de');
  await p.waitForFunction(() => document.documentElement.lang === 'de');
  await p.click('#dlgSettings button[type="submit"]');
  s = await state(p);
  check('Umschalten auf Deutsch: Partie unverändert', s.game.moves.join(' ') === movesBefore && s.settings.lang === 'de');
  await p.click('#tabGame');
  t = await text(p, '#panelGame');
  check('Deutsch: Mitschrift in deutscher Notation (Sf3, Lc4)', /Sf3/.test(t) && /Lc4/.test(t) && !/Nf3|Bc4/.test(t), t.replace(/\s+/g, ' ').slice(0, 90));
  await p.click('#tabCoach');
  t = await text(p, '#panelCoach');
  check('Deutsch: Coach spricht Deutsch', /\b(der|die|das|dein|du)\b/i.test(t) && !/\b(the|your)\b/.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  await p.click('#tabPlan');
  t = await text(p, '#panelPlan');
  check('Deutsch: Strategie heißt wieder Italienische Partie', /Italienische Partie/.test(t) && !/Italian Game/.test(t));
  check('Deutsch: Brettbeschriftung deutsch', /weißer König/i.test(await p.$eval('[data-sq="e1"]', (e) => e.getAttribute('aria-label'))));
  await p.evaluate(() => window.SchachCoach.language('en'));
  await p.click('#tabCoach');
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  await clean(p, 'Zurück auf Englisch: Coach ohne deutsche Texte');
  await p.click('#tabGame');
  await clean(p, 'Zurück auf Englisch: Mitschrift ohne deutsche Texte');
  await play(p, 'c2c3');
  s = await state(p);
  check('Nach dem Umschalten lässt sich weiterspielen', s.game.moves.length === 8, String(s.game.moves.length));

  // (d) Die Sprache bleibt nach dem Neuladen erhalten
  await p.reload();
  await p.waitForSelector('.board.interactive');
  s = await state(p);
  check('Nach dem Neuladen: Englisch und dieselbe Partie', (await lang(p)) === 'en' && s.game.moves.length === 8 && s.settings.lang === 'en');
  await p.click('#tabCoach');
  await clean(p, 'Nach dem Neuladen ohne deutsche Texte');

  // (e) Hilfe, Aufgeben und Rückblick
  await p.evaluate(() => window.SchachCoach.command('help'));
  await p.waitForSelector('dialog[open]');
  t = await p.evaluate(() => document.querySelector('dialog[open]').innerText);
  check('Hilfe erklärt die englische Notation', /\bN\b/.test(t) && /knight/i.test(t) && /O-O/.test(t) && /gambit/i.test(t), t.replace(/\s+/g, ' ').slice(0, 80));
  await clean(p, 'Hilfe ohne deutsche Texte');
  await p.keyboard.press('Escape');
  await p.click('#btnResign');
  await p.waitForSelector('#dlgConfirm[open]');
  await clean(p, 'Rückfrage ohne deutsche Texte');
  await p.click('#dlgConfirm button[type="submit"]');
  await p.waitForFunction(() => window.SchachCoach.state().game.status !== 'playing');
  await p.waitForTimeout(400);
  for (const tab of ['#tabCoach', '#tabGame', '#tabTrain']) { await p.click(tab); await clean(p, `Nach der Partie: ${tab} ohne deutsche Texte`); }
  await p.context().close();

  // (f) Erkennung einer anderen Eröffnung, auf Englisch
  p = await mk({ settings: { lang: 'en' } });
  if (await p.$('dialog[open]')) await p.keyboard.press('Escape');
  await play(p, 'e2e4'); await play(p, 'g1f3'); await play(p, 'd2d4');
  s = await state(p);
  t = await text(p, '#panelCoach');
  check('Schottisch wird erkannt und englisch gemeldet', s.game.openingId === 'schottisch' && /Opening recognized: Scotch Game/i.test(t) && /Italian Game/.test(t), t.replace(/\s+/g, ' ').slice(0, 140));
  await clean(p, 'Hinweis auf den Wechsel ohne deutsche Texte');
  await p.context().close();

  // (g) Schwarz, Modus „Vorschlagen“, Telefon
  p = await mk({ settings: { lang: 'en', side: 'b', openingId: 'sizilianisch', coach: 'propose', theme: 'dark' }, viewport: { width: 390, height: 844 } });
  if (await p.$('dialog[open]')) await p.keyboard.press('Escape');
  await p.waitForFunction(() => window.SchachCoach.state().game.moves.length >= 1 && document.querySelector('.board.interactive'), null, { timeout: 30000 });
  await p.click('[data-sq="c7"]'); await p.click('[data-sq="c5"]');
  await p.waitForSelector('[data-act="play-own"]', { timeout: 30000 });
  await p.click('#tabCoach');
  t = await text(p, '#panelCoach');
  check('Vorschlag wird englisch beurteilt', /Sicilian|book move|Book move/i.test(t), t.replace(/\s+/g, ' ').slice(0, 120));
  await clean(p, 'Telefon, Schwarz, Vorschlagen: ohne deutsche Texte');
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('Telefon: kein seitliches Überlaufen', overflow <= 1, String(overflow));
  await p.context().close();

  // (h) Deutsches Gerät bleibt deutsch; gespeicherte Sprache geht vor
  p = await mk({ locale: 'de-DE' });
  await p.waitForSelector('.board.interactive');
  await p.click('#btnNew');
  await p.waitForSelector('#dlgSetup[open]');
  check('Deutsches Gerät: Sprache Deutsch', (await lang(p)) === 'de' && /Italienische Partie/.test(await text(p, '#dlgSetup')));
  await p.selectOption('#setupLang', 'en');
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  t = await text(p, '#dlgSetup');
  check('Sprachwahl im Startdialog wirkt sofort', /Italian Game/.test(t) && !/Italienische Partie/.test(t));
  await clean(p, 'Startdialog nach dem Umschalten ohne deutsche Texte');
  await p.context().close();
  p = await mk({ locale: 'en-US', settings: { lang: 'de' } });
  check('Gespeicherte Sprache geht vor der Gerätesprache', (await lang(p)) === 'de');
  await p.context().close();

  // (i) Urteil über einen eigenen Zug außerhalb des Buchs: Es folgt dem Sprachwechsel, solange die Berechnung noch
  //     vorliegt; nach dem Neuladen bleibt die Begründung in ihrer Sprache, und die Karte sagt das dazu
  p = await mk({ locale: 'de-DE', settings: { lang: 'de', coach: 'full' } });
  await p.waitForSelector('.board.interactive');
  await play(p, 'e2e4');
  await play(p, 'h2h4'); // kein Buchzug: Der Coach rechnet nach
  const verdict = () => p.evaluate(() => {
    const card = Array.from(document.querySelectorAll('#panelCoach .card')).find((c) => /^(Dein Zug|Your move)/i.test(c.innerText.trim()));
    if (!card || card.querySelector('.thinking')) return null;
    return { head: card.querySelector('.move-head').innerText.replace(/\s+/g, ' ').trim(), text: Array.from(card.querySelectorAll(':scope > p:not(.help)')).map((e) => e.innerText).join(' '),
      note: (card.querySelector('[data-note="kept-lang"]') || { innerText: '' }).innerText, all: card.innerText };
  });
  await p.click('#tabCoach');
  await p.waitForFunction(() => { const fb = window.SchachCoach.state().game.fb; return fb && fb[2] && !fb[2].pending; }, null, { timeout: 30000 }).catch(() => {});
  s = await state(p);
  const judgedDe = s.game.fb && s.game.fb[2];
  check('Zug außerhalb des Buchs: Urteil berechnet, auf Deutsch', !!judgedDe && !judgedDe.pending && judgedDe.lang === 'de' && judgedDe.text.length > 0, JSON.stringify(judgedDe || null).slice(0, 160));
  let vDe = await verdict();
  check('… die Karte „Dein Zug“ zeigt es auf Deutsch', !!vDe && vDe.text.length > 20 && GERMAN.test(vDe.text) && /2\. h4/.test(vDe.head) && !vDe.note, JSON.stringify(vDe).slice(0, 200));
  await p.evaluate(() => window.SchachCoach.language('en'));
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  s = await state(p);
  let vEn = await verdict();
  check('Sprachwechsel bei laufender Partie: das berechnete Urteil steht jetzt auf Englisch',
    !!vEn && vEn.text.length > 20 && vEn.text !== vDe.text && !GERMAN.test(vEn.all.replace(PROPER, '')) && !vEn.note && s.game.fb[2].lang === 'en' && s.game.fb[2].quality === judgedDe.quality,
    JSON.stringify(vEn).slice(0, 220));
  await clean(p, '… und der ganze Coach-Bereich ist ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.waitForFunction(() => document.documentElement.lang === 'de');
  let vBack = await verdict();
  check('Zurück auf Deutsch: wieder derselbe deutsche Text', !!vBack && vBack.text === vDe.text && vBack.head === vDe.head, JSON.stringify(vBack).slice(0, 200));
  // Neuladen: Die Berechnung liegt nicht mehr vor (gespeichert wird mit kurzer Verzögerung – erst abwarten)
  await p.waitForFunction(() => { const st = JSON.parse(localStorage.getItem('schachcoach.v1') || 'null'); return !!st && st.settings.lang === 'de' && !!st.game.fb[2] && !st.game.fb[2].pending && st.game.fb[2].lang === 'de'; });
  await p.reload();
  await p.waitForSelector('.board.interactive');
  await p.click('#tabCoach');
  let vLoad = await verdict();
  check('Nach dem Neuladen: Urteil unverändert auf Deutsch, ohne Hinweis', !!vLoad && vLoad.text === vDe.text && !vLoad.note, JSON.stringify(vLoad).slice(0, 200));
  await p.evaluate(() => window.SchachCoach.language('en'));
  await p.waitForFunction(() => document.documentElement.lang === 'en');
  s = await state(p);
  vEn = await verdict();
  check('Sprachwechsel nach dem Neuladen: Zugangabe und Bewertung englisch, die Begründung bleibt deutsch',
    !!vEn && /2\. h4/.test(vEn.head) && !GERMAN.test(vEn.head) && vEn.text === vDe.text && s.game.fb[2].lang === 'de' && s.game.fb[2].quality === judgedDe.quality, JSON.stringify(vEn).slice(0, 220));
  check('… und die Karte sagt dazu, dass die Begründung auf Deutsch bleibt', !!vEn && /stays in German/.test(vEn.note), vEn && vEn.note);
  const rest = (await germanLines(p)).filter((l) => !vDe.text.includes(l));
  check('… sonst steht nichts Deutsches auf der Seite', rest.length === 0, rest.slice(0, 3).join(' ¦ '));
  await play(p, 'd2d3');
  s = await state(p);
  check('… und es lässt sich weiterspielen', s.game.moves.length === 6 && s.settings.lang === 'en', String(s.game.moves.length));
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.waitForFunction(() => document.documentElement.lang === 'de');
  await p.click('#navPrev'); await p.click('#navPrev'); await p.click('#navPrev');
  vBack = await verdict();
  check('Zurück auf Deutsch: Begründung und Karte wieder einheitlich, ohne Hinweis', !!vBack && vBack.text === vDe.text && !vBack.note && vBack.head === vDe.head, JSON.stringify(vBack).slice(0, 200));
  await p.context().close();

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(failed ? failed + ' FAIL' : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
