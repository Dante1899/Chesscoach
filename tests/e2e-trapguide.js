// Prüft im Browser (Playwright, Chromium), dass das Fallen-Training sagt, worum es geht:
//  - über jeder Aufgabe der Rahmen „Worum es geht“ (wer stellt wem die Falle, was ist die Aufgabe) – ohne die Lösung,
//  - mit Tipp ein roter Ring um das Feld, auf dem der Köder liegt,
//  - nach der Aufgabe „Die Falle auf einen Blick“: Köder bzw. Fehler, Strafe, Erkennungszeichen und Merksatz.
// Auslöser war die Rückmeldung, es sei nicht klar, was die Falle genau darstellt und worauf man achten soll.
// Aufruf: node tests/e2e-trapguide.js   (Server wie in README; SC_URL für eine andere Adresse)
'use strict';
const { chromium } = require('playwright');
const URL0 = process.env.SC_URL || 'http://localhost:8765/index.html';
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|ein|eine|mit|auf|für|von|du|dein|Zug|Läufer|Springer|Bauer|Turm|Dame|Weiß|Schwarz|Falle|Köder|Fehler|Strafe|Merke)\b/;

let failed = 0;
function check(name, ok, info) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const lang of ['de', 'en']) {
      const de = lang === 'de', L = de ? 'Deutsch' : 'Englisch';
      const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      p.on('pageerror', (e) => errors.push('Seitenfehler: ' + e.message));
      await p.goto(URL0);
      await p.evaluate((lang) => localStorage.setItem('schachcoach.v1', JSON.stringify({ v: 1, settings: { lang, openingId: 'italienisch', intro: 1, sound: false, analysis: 'own' } })), lang);
      await p.reload();
      await p.waitForFunction(() => window.SchachCoach && window.SchachCoach.state().game);
      const item = (id) => p.evaluate((k) => SC_TRAPS.find((x) => x.id === k), id);
      const txt = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
      const rows = () => p.evaluate(() => [...document.querySelectorAll('#trapGist .gist-row')].map((r) => [r.dataset.row, r.querySelector('dt').textContent, r.querySelector('dd').textContent]));
      const st = (s) => p.waitForSelector(`#trapCard[data-state="${s}"]`, { timeout: 30000 });
      const mv = async (a, b) => { await p.click(`[data-sq="${a}"]`); await p.click(`[data-sq="${b}"]`); };
      await p.click('#tabTrain'); await p.click('#btnTraps');
      await st('ask');

      // --- Falle 1: nicht hereinfallen (Blackburne) ---
      const bl = await item('italienisch-blackburne');
      check(`${L}: Die erste Aufgabe ist die Blackburne-Falle`, (await p.$eval('#trapCard', (e) => e.dataset.trap)) === bl.id);
      check(`${L}: „Worum es geht“ sagt, wer die Falle stellt und was zu tun ist`, (await txt('#trapWhat')) === (de ? 'Schwarz stellt dir eine Falle. In dieser Stellung sieht ein Zug verlockend aus, verliert aber.'
        : 'Black is setting a trap for you. In this position one move looks tempting but loses.')
        && (await txt('#trapTask')) === (de ? 'Deine Aufgabe: Finde einen guten Zug – und lass den Köder liegen.' : 'Your task: Find a good move – and leave the bait alone.'), `${await txt('#trapWhat')} / ${await txt('#trapTask')}`);
      check(`${L}: … steht über der Frage der Falle und verrät weder den Köder noch die Lösung`, (await p.evaluate(() => !!(document.querySelector('#trapBrief').compareDocumentPosition(document.querySelector('#trapAsk')) & Node.DOCUMENT_POSITION_FOLLOWING)))
        && !/[SN]xe5|[SN]xd4|0-0|O-O/.test(await txt('#trapBrief')) && !(await p.$('#trapGist')));
      check(`${L}: Ohne Tipp ist kein Feld markiert`, (await p.$$eval('.board .mark-danger', (e) => e.length)) === 0);
      await p.click('#trapCard [data-act="trap-hint"]');
      await p.waitForSelector('.board .mark-danger');
      check(`${L}: Mit Tipp bekommt das Feld des Köders (e5) einen roten Ring`, (await p.$$eval('.board .mark-danger', (e) => e.length)) === 1);
      await mv('f3', 'e5');
      await st('fell');
      let r = await rows();
      check(`${L}: Hereingefallen: Erkennungszeichen und Merksatz stehen dabei (Köder und Strafe nennt die Karte darüber schon)`, r.map((x) => x[0]).join() === 'sign,rule' && r[0][2] === bl.sign[lang] && r[1][2] === bl.rule[lang]
        && r[0][1] === (de ? 'Woran du die Falle erkennst' : 'How to recognise the trap') && r[1][1] === (de ? 'Merke' : 'Remember'), JSON.stringify(r));
      await p.click('#trapCard [data-act="trap-retry"]');
      await st('ask');
      check(`${L}: Zweiter Anlauf: Der Rahmen steht wieder da`, !!(await p.$('#trapBrief')) && !(await p.$('#trapGist')));
      await mv('f3', 'd4');
      await st('solved');
      r = await rows();
      check(`${L}: Gelöst: „Die Falle auf einen Blick“ mit Köder, Strafe, Erkennungszeichen und Merksatz`, r.map((x) => x[0]).join() === 'bait,punish,sign,rule'
        && r[0][2] === (de ? '4. Sxe5 – sieht gut aus, verliert aber.' : '4. Nxe5 – looks good but loses.') && r[1][2] === (de ? '4… Dg5 5. Sxf7 Dxg2 6. Tf1 Dxe4+ 7. Le2 Sf3#.' : '4… Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#.')
        && r[2][2] === bl.sign[lang] && r[3][2] === bl.rule[lang] && (await txt('.trap-gist-box .kicker')) === (de ? 'DIE FALLE AUF EINEN BLICK' : 'THE TRAP AT A GLANCE'), JSON.stringify(r));
      check(`${L}: … kein Rahmen mehr über der gelösten Aufgabe, die Erklärung bleibt`, !(await p.$('#trapBrief')) && (await p.textContent('#trapExplain')) === bl.explain[lang]);

      // --- Falle 2: Fehler bestrafen (Seekadettenmatt) ---
      await p.click('#trapCard [data-act="trap-next"]');
      await st('ask');
      const lg = await item('italienisch-legal');
      check(`${L}: Die zweite Aufgabe ist das Seekadettenmatt`, (await p.$eval('#trapCard', (e) => e.dataset.trap)) === lg.id);
      check(`${L}: „Worum es geht“ nennt den Fehler des Gegners und die Länge der Lösung`, (await txt('#trapWhat')) === (de ? 'Schwarz ist in eine Falle gegangen. Der letzte Zug 6… Lxd1 war ein Fehler.' : 'Black has walked into a trap. The last move 6… Bxd1 was a mistake.')
        && (await txt('#trapTask')) === (de ? 'Deine Aufgabe: Finde die Zugfolge, die den Fehler bestraft – 2 Züge von dir, einer nach dem anderen.' : 'Your task: Find the sequence that punishes the mistake – 2 moves of yours, one at a time.'),
        `${await txt('#trapWhat')} / ${await txt('#trapTask')}`);
      await p.click('#trapCard [data-act="trap-hint"]');
      await p.waitForSelector('#trapHint');
      check(`${L}: Beim Bestrafen markiert der Tipp kein Feld`, (await p.$$eval('.board .mark-danger', (e) => e.length)) === 0);
      await mv('c4', 'f7');
      await p.waitForFunction(() => { const c = document.querySelector('#trapCard'); return c && c.dataset.state === 'ask' && c.dataset.step === '2'; }, null, { timeout: 30000 });
      check(`${L}: Mitten in der Zugfolge steht der Rahmen nicht mehr da`, !(await p.$('#trapBrief')));
      await mv('c3', 'd5');
      await st('solved');
      r = await rows();
      check(`${L}: Gelöst: Fehler, Erkennungszeichen und Merksatz`, r.map((x) => x[0]).join() === 'mistake,sign,rule' && r[0][1] === (de ? 'Der Fehler' : 'The mistake') && r[0][2] === (de ? '6… Lxd1.' : '6… Bxd1.')
        && r[1][2] === lg.sign[lang] && r[2][2] === lg.rule[lang], JSON.stringify(r));

      // --- Lösung zeigen lassen: derselbe Überblick ---
      await p.click('#trapCard [data-act="trap-next"]');
      await st('ask');
      const third = await item(await p.$eval('#trapCard', (e) => e.dataset.trap));
      await p.click('#trapCard [data-act="trap-solution"]');
      await st('shown');
      r = await rows();
      check(`${L}: Lösung gezeigt: Überblick mit Erkennungszeichen und Merksatz der dritten Falle`, r.length >= 3 && r[r.length - 2][2] === third.sign[lang] && r[r.length - 1][2] === third.rule[lang], JSON.stringify(r));
      if (!de) check('Englisch: Rahmen und Überblick ohne deutsche Texte', !GERMAN.test(r.map((x) => x[1] + ' ' + x[2]).join(' ')) && !GERMAN.test((await txt('.trap-gist-box')) || ''), r.map((x) => x[2]).join(' ¦ '));
      await p.close();
    }
    check('Keine Fehler in der Konsole', errors.length === 0, errors.join(' | ').slice(0, 300));
  } catch (err) {
    failed++;
    console.log('FAIL Abbruch: ' + (err && err.message ? err.message : err));
  }
  await browser.close();
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})();
