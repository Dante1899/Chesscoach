// „Vorausdenken“ im Browser: Der Coach fragt, bevor er erklärt. Frage „Was antwortet der Gegner?“ (Antwort bleibt
// zurück, richtig/falsch, Überspringen, Tipp, Zurücknehmen, Neuladen, Sprachwechsel, Reiterwechsel, Übung dazwischen),
// Frage „Welcher Plan passt jetzt?“ beim Verlassen des Buchs, Wertung nach der Partie und im Reiter „Training“,
// Häufigkeit (aus / gelegentlich / oft), Modus „Vorschlagen“, Einstellung in „Neue Partie“, in den Einstellungen und im
// Einstieg, Telefonansicht, Englisch. Aufruf wie tests/e2e.js (Server auf Port 8765).
const { chromium } = require('playwright');
let failed = 0;
const check = (n, ok, info) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + n + (info ? ' – ' + info : '')); };
const state = (p) => p.evaluate(() => window.SchachCoach.state());
const PROPER = /Schachcoach|Sprache \/ Language|Deutsch|Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie|Vorausdenken|Vorausgedacht|Frage|Fragen|richtig|Gespielt|Überspringen|gelegentlich|oft)\b/;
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
const SETTINGS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', predict: 'often', theme: 'auto', arrows: true, evalbar: true, sound: false, split: 57, intro: 1 };
const store = (over) => ({ v: 1, settings: Object.assign({}, SETTINGS, over) });

(async () => {
  const b = await chromium.launch();
  const errs = [];
  /**
   * Neuer Browser-Kontext; `store`: Speicherinhalt, der vor dem ersten Laden angelegt wird (sonst: allererster Start).
   * Der Zufall ist bei jedem Laden festgelegt, damit Buchzüge und Reihenfolge der Antworten wiederholbar sind.
   */
  const mk = async (opts) => {
    opts = opts || {};
    const c = await b.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, locale: opts.locale || 'de-DE', hasTouch: !!opts.touch, colorScheme: opts.dark ? 'dark' : 'light' });
    await c.addInitScript('Math.random = () => 0.5;');
    if (opts.store) await c.addInitScript(`if (!localStorage.getItem('${KEY}')) localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(opts.store))})`);
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(process.env.SC_URL || 'http://localhost:8765/index.html');
    await p.waitForSelector('.board .piece');
    return p;
  };
  const mv = async (p, a, z) => { await p.click(`[data-sq="${a}"]`); await p.click(`[data-sq="${z}"]`); };
  const mvUci = (p, uci) => mv(p, uci.slice(0, 2), uci.slice(2, 4));
  const text = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
  const announce = (p) => p.textContent('#announce');
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const tabOpen = (p, name) => p.evaluate((n) => document.getElementById('tab' + n).getAttribute('aria-selected') === 'true' && !document.getElementById('panel' + n).hidden, name);
  const reloadSaved = async (p) => { await p.waitForTimeout(450); await p.reload(); await p.waitForSelector('.board .piece'); };
  /** Die offene Frage, wie sie im Reiter „Coach“ steht – oder null. */
  const quiz = (p) => p.evaluate(() => {
    const c = document.getElementById('quizCard');
    if (!c || !c.getClientRects().length) return null;
    return {
      kind: c.dataset.kind, state: c.dataset.state, why: c.dataset.why || '', title: c.querySelector('#quizTitle').textContent, text: c.innerText,
      opts: Array.from(c.querySelectorAll('.quiz-opt')).map((e) => ({ text: e.textContent, uci: e.dataset.uci || '', key: e.dataset.key || '', disabled: e.disabled })),
      skip: !!c.querySelector('[data-act="quiz-skip"]'),
    };
  });
  /** Steht auf dem Feld eine Figur? Gelesen vom Brett der Seite (Beschriftung des Felds), nicht aus dem Spielstand. */
  const pieceOn = (p, sq) => p.evaluate((s) => { const e = document.querySelector(`[data-sq="${s}"]`); return !!e && !/, (leer|empty)$/.test(e.getAttribute('aria-label')); }, sq);
  /** Deutsch aussehende Zeilen in einem Teil der Seite (für Stellen, an denen der Rest der Seite nicht zur Prüfung gehört). */
  const cleanIn = async (p, sel, name) => {
    const lines = await p.evaluate((x) => (document.querySelector(x).innerText || '').split('\n').concat([document.getElementById('announce').textContent]), sel);
    const g = lines.map((l) => l.trim()).filter((l) => l && GERMAN.test(l.replace(PROPER, '')));
    check(name, g.length === 0, g.slice(0, 4).join(' ¦ '));
  };
  /** Schreibweise eines Zugs in der Stellung nach `moves`, in der Sprache der Seite. */
  const sanOf = (p, moves, uci) => p.evaluate(([list, u]) => { const pos = SC.Chess.replay(SC.Chess.START_FEN, list); return SC.Chess.sanDe(pos.san(pos.moveFromUci(u))); }, [moves, uci]);
  const bookMove = (p, opId, moves) => p.evaluate(([id, list]) => {
    const pos = SC.Chess.replay(SC.Chess.START_FEN, list), e = SC.Book.forOpening(SC_OPENINGS.find((o) => o.id === id)).lookup(pos)[0];
    return e ? e.uci : null;
  }, [opId, moves]);
  /** Wartet nach einem eigenen Zug, bis die Frage offen ist oder der Computer geantwortet hat. Liefert 'quiz' | 'moved'. */
  const afterMove = async (p, n) => {
    await p.waitForFunction((len) => {
      const s = window.SchachCoach.state();
      return (s.quiz && s.quiz.kind === 'reply' && !!document.getElementById('quizCard')) || s.game.moves.length >= len + 2 || !!s.game.result;
    }, n, { timeout: 20000 });
    const s = await state(p);
    return s.quiz && s.quiz.kind === 'reply' ? 'quiz' : 'moved';
  };
  const userTurn = (p) => p.waitForFunction(() => { const s = window.SchachCoach.state(); return !s.training && !!document.querySelector('.board.interactive') && (s.game.moves.length % 2 === 0) === (s.game.userSide === 0); }, null, { timeout: 30000 });
  /** Eigenen Zug spielen und auf die Frage warten; liefert die Frage (oder null, wenn keine kam). */
  const moveAndAsk = async (p, uci) => {
    await userTurn(p);
    const n = (await state(p)).game.moves.length;
    await mvUci(p, uci);
    return (await afterMove(p, n)) === 'quiz' ? quiz(p) : null;
  };
  const replied = (p, n) => p.waitForFunction((len) => window.SchachCoach.state().game.moves.length >= len, n, { timeout: 20000 });
  const resign = async (p) => {
    await p.waitForSelector('.board.interactive', { timeout: 30000 });
    await p.click('#btnResign'); await p.waitForSelector('#dlgConfirm[open]');
    await p.click('#dlgConfirm button[type="submit"]');
    await p.waitForFunction(() => !!window.SchachCoach.state().game.result, null, { timeout: 10000 });
  };
  const result = (p, kind) => p.evaluate((k) => { const e = document.querySelector(`[data-quiz-result="${k}"]`); return e && e.getClientRects().length ? { right: e.dataset.right, text: e.innerText } : null; }, kind);
  /** Spielt die Hauptvariante weiter (höchstens `count` eigene Züge) und überspringt jede Frage; liefert, wie oft gefragt wurde. */
  const playBook = async (p, opId, count) => {
    let asked = 0, played = 0;
    for (let i = 0; i < count; i++) {
      await userTurn(p);
      const s = await state(p);
      const uci = await bookMove(p, opId, s.game.moves);
      if (!uci) break;
      await mvUci(p, uci);
      played++;
      if ((await afterMove(p, s.game.moves.length)) === 'quiz') { asked++; await p.click('#quizCard [data-act="quiz-skip"]'); }
      await replied(p, s.game.moves.length + 2);
    }
    return { asked, played };
  };

  // ---------- (a) Oft: Frage „Was antwortet der Gegner?“ auf Deutsch ----------
  let p = await mk({ store: store() });
  let s = await state(p);
  check('Einstellung „oft“ aus dem Speicher übernommen', s.settings.predict === 'often' && s.quiz === null && JSON.stringify(s.game.pq.r) === '[0,0]');
  let q = await moveAndAsk(p, 'e2e4');
  await replied(p, 2);
  s = await state(p);
  check('Zum ersten Zug wird nicht gefragt', q === null && s.quiz === null && s.game.moves.length === 2 && s.game.pq.last === -1 && !(await p.$('#quizCard')));

  q = await moveAndAsk(p, 'g1f3');
  s = await state(p);
  const hold1 = s.game.pq.hold;
  check('Nach dem zweiten Zug erscheint die Frage', !!q && q.kind === 'reply' && q.state === 'ask' && q.title === 'Was antwortet Schwarz?' && q.skip, q ? q.title : 'keine Frage');
  check('Die Antwort des Computers steht fest, ist aber noch nicht gespielt', !!hold1 && hold1.ply === 3 && s.game.moves.length === 3 && s.game.moves.join(' ') === 'e2e4 e7e5 g1f3'
    && (await pieceOn(p, hold1.uci.slice(0, 2))) && !(await pieceOn(p, hold1.uci.slice(2, 4))), JSON.stringify(hold1));
  const realSan = await sanOf(p, s.game.moves, hold1.uci);
  check('Drei verschiedene Antworten in deutscher Schreibweise, die tatsächliche ist dabei', q.opts.length === 3 && new Set(q.opts.map((o) => o.text)).size === 3 && q.opts.some((o) => o.uci === hold1.uci && o.text === realSan)
    && q.opts.every((o) => /^[KDTLS]?[a-h]?[1-8]?x?[a-h][1-8]\+?$|^O-O(-O)?$/.test(o.text) && !o.disabled), q.opts.map((o) => o.text).join(' '));
  check('Alle Antworten sind regelgerechte Züge der Stellung', await p.evaluate(([list, ucis]) => { const pos = SC.Chess.replay(SC.Chess.START_FEN, list); return ucis.every((u) => !!pos.moveFromUci(u)); }, [s.game.moves, q.opts.map((o) => o.uci)]));
  check('Der Reiter „Coach“ ist offen und die Frage steht ganz oben', (await tabOpen(p, 'Coach')) && (await p.evaluate(() => document.getElementById('panelCoach').firstElementChild.id === 'quizCard' && document.getElementById('panelCoach').scrollTop === 0)));
  check('Die Frage wird angesagt (mit den Antworten)', /^Frage: Was antwortet Schwarz\? Zur Wahl stehen /.test(await announce(p)) && (await announce(p)).includes(realSan), await announce(p));
  check('Das Urteil über den eigenen Zug wartet (nur Zug und Etikett, kein Text, der die Antwort verrät)', /Dein Zug\s+2\. Sf3/i.test(await text(p, '#panelCoach')) && !(await text(p, '#panelCoach')).includes('Antwort von'));
  check('Spieleranzeige: Der Computer wartet auf den Tipp (statt „überlegt“)', /wartet auf deinen Tipp/.test(await text(p, '#playerTop')) && !/überlegt/.test(await text(p, '#playerTop')), (await text(p, '#playerTop')).replace(/\s+/g, ' '));
  check('Tipp und Zurücknehmen sind bedienbar, das Brett wartet', !(await p.isDisabled('#btnHint')) && !(await p.isDisabled('#btnUndo')) && !(await p.$('.board.interactive')));
  check('Die Frage ist eine benannte Gruppe aus Schaltflächen', await p.evaluate(() => { const g = document.querySelector('#quizCard .quiz-opts'); return g.getAttribute('role') === 'group' && g.getAttribute('aria-labelledby') === 'quizTitle' && Array.from(g.children).every((e) => e.tagName === 'BUTTON' && e.type === 'button'); }));
  // Tastatur: Antwort mit Tab erreichen und mit der Eingabetaste wählen
  await p.focus(`#quizCard .quiz-opt[data-uci="${hold1.uci}"]`);
  check('Antworten sind mit der Tastatur erreichbar', (await p.evaluate(() => document.activeElement.className)).includes('quiz-opt'));
  await p.waitForTimeout(1200); // währenddessen trifft das Urteil über den eigenen Zug ein und der Reiter wird neu gezeichnet
  check('Der Fokus bleibt auf der Antwort, auch wenn der Reiter neu gezeichnet wird', (await p.evaluate(() => document.activeElement.dataset.uci || '')) === hold1.uci);
  await p.keyboard.press('Enter');
  await replied(p, 4);
  await userTurn(p);
  s = await state(p);
  let res = await result(p, 'reply');
  check('Richtige Antwort: Der Zug wird gespielt wie angekündigt', s.game.moves[3] === hold1.uci && s.quiz === null && s.game.pq.hold === null && !(await p.$('#quizCard')));
  check('… mit Rückmeldung „Richtig gesehen“ über der gewohnten Erklärung', !!res && res.right === '1' && res.text.includes(`Richtig gesehen: Schwarz spielt ${realSan}.`) && res.text.includes('Zur Wahl standen:') && res.text.includes(realSan + ' ✓'), res ? res.text.replace(/\s+/g, ' ') : '');
  const replyText = await p.evaluate(() => window.SchachCoach.state().game.turns[4].reply.paragraphs.join(' '));
  check('… und die Erklärung des Coachs folgt wie gewohnt', replyText.length > 20 && (await text(p, '#panelCoach')).replace(/\s+/g, ' ').includes(replyText.replace(/\s+/g, ' ').slice(0, 60)), replyText.slice(0, 60));
  check('Ansage: „Richtig.“ und der gespielte Zug', (await announce(p)) === `Richtig. Schwarz spielt ${realSan}.`, await announce(p));
  check('Wertung der Partie: eine Frage, eine richtig', JSON.stringify(s.game.pq.r) === '[1,1]' && s.game.pq.top === 3 && s.profile.predict.reply.n === 1 && s.profile.predict.reply.ok === 1 && s.profile.predict.log === '1');
  check('Ergebnis hängt am Zug des Computers', JSON.stringify(s.game.turns[4].predict.opts.slice().sort()) === JSON.stringify(q.opts.map((o) => o.uci).sort()) && s.game.turns[4].predict.right === true && s.game.turns[4].predict.chosen === hold1.uci);
  check('Der Plan erscheint danach wie gewohnt (im Buch: Kandidaten)', (await p.$$('#panelCoach .cand')).length >= 1);

  // falsche Antwort
  q = await moveAndAsk(p, 'f1c4');
  s = await state(p);
  const hold2 = s.game.pq.hold, real2 = await sanOf(p, s.game.moves, hold2.uci);
  const wrong = q.opts.find((o) => o.uci !== hold2.uci);
  await p.click(`#quizCard .quiz-opt[data-uci="${wrong.uci}"]`);
  await replied(p, 6);
  await userTurn(p);
  s = await state(p);
  res = await result(p, 'reply');
  const pr2 = s.game.turns[6].predict;
  check('Falsche Antwort: gespielt wird trotzdem der feststehende Zug', s.game.moves[5] === hold2.uci && !!pr2 && pr2.right === false && pr2.chosen === wrong.uci && pr2.real === hold2.uci);
  check('… mit Rückmeldung, was gespielt wurde und was getippt war', !!res && res.right === '0' && res.text.includes(`Gespielt wurde ${real2}`) && res.text.includes(wrong.text) && res.text.includes(real2 + ' ✓') && res.text.includes(wrong.text + ' ✗ (dein Tipp)'), res ? res.text.replace(/\s+/g, ' ') : '');
  {
    // behauptet wird nur, was die Daten hergeben: Buchzug → „ebenfalls Theorie“, Kandidat der Berechnung → „unter den Kandidaten“, sonst neutral
    const inBook = await p.evaluate(([list, u]) => { const pos = SC.Chess.replay(SC.Chess.START_FEN, list); return !!SC.Book.forOpening(SC_OPENINGS.find((o) => o.id === 'italienisch')).find(pos, u); }, [s.game.moves.slice(0, 5), wrong.uci]);
    const t = res ? res.text : '';
    const okText = pr2.via === 'book' ? inBook && /ist ebenfalls Theorie/.test(t) : pr2.via === 'engine' ? /unter den Kandidaten/.test(t) && !/Theorie/.test(t) : new RegExp(`Gespielt wurde ${real2.replace(/[+]/g, '\\+')}, nicht `).test(t) && !/Theorie|Kandidaten/.test(t);
    check('… und behauptet über den getippten Zug nur, was die Daten hergeben', okText && (pr2.via === 'book') === inBook, `via ${pr2.via}, Buch ${inBook}: ${t.replace(/\s+/g, ' ').slice(0, 110)}`);
  }
  check('Ansage: „Nicht ganz.“', (await announce(p)).startsWith(`Nicht ganz. Schwarz spielt ${real2}.`), await announce(p));
  check('Wertung: zwei Fragen, eine richtig', JSON.stringify(s.game.pq.r) === '[2,1]' && s.profile.predict.log === '10');

  // Überspringen
  let next = await bookMove(p, 'italienisch', s.game.moves);
  q = await moveAndAsk(p, next);
  s = await state(p);
  const hold3 = s.game.pq.hold;
  await p.click('#quizCard [data-act="quiz-skip"]');
  await replied(p, 8);
  await userTurn(p);
  s = await state(p);
  check('Überspringen: Der Zug wird gespielt, nichts wird gewertet, keine Rückmeldung', !!q && s.game.moves[7] === hold3.uci && JSON.stringify(s.game.pq.r) === '[2,1]' && !s.game.turns[8].predict && !(await result(p, 'reply')) && s.quiz === null && s.profile.predict.reply.n === 2);
  check('… und die Erklärung des Zugs steht wie gewohnt da', /Antwort von Schwarz/i.test(await text(p, '#panelCoach')));

  // Zurücknehmen bei offener Frage
  next = await bookMove(p, 'italienisch', s.game.moves);
  q = await moveAndAsk(p, next);
  check('Nächste Frage offen', !!q && (await state(p)).game.moves.length === 9);
  await p.click('#btnUndo');
  await userTurn(p);
  s = await state(p);
  check('Zurücknehmen bei offener Frage: Zug und Frage sind weg, du bist wieder am Zug', s.game.moves.length === 8 && s.quiz === null && s.game.pq.hold === null && !(await p.$('#quizCard')) && JSON.stringify(s.game.pq.r) === '[2,1]' && s.game.pq.last < 9);
  await p.waitForTimeout(800);
  check('… und der zurückgehaltene Zug wird nicht nachträglich gespielt', (await state(p)).game.moves.length === 8);

  // Neuladen bei offener Frage
  q = await moveAndAsk(p, next);
  s = await state(p);
  const hold4 = s.game.pq.hold;
  check('Nach dem Zurücknehmen wird zum selben Zug wieder gefragt', !!q && !!hold4 && hold4.ply === 9);
  await reloadSaved(p);
  await p.waitForSelector('#quizCard[data-kind="reply"]', { timeout: 15000 });
  s = await state(p);
  q = await quiz(p);
  check('Neuladen bei offener Frage: Die Frage steht wieder da – mit demselben feststehenden Zug', s.game.moves.length === 9 && !!s.game.pq.hold && s.game.pq.hold.uci === hold4.uci && q.opts.length === 3 && q.opts.some((o) => o.uci === hold4.uci) && s.quiz.kind === 'reply'
    && (await pieceOn(p, hold4.uci.slice(0, 2))) && (await p.evaluate(([list, u]) => { const pos = SC.Chess.replay(SC.Chess.START_FEN, list); return document.querySelector(`[data-sq="${u.slice(2, 4)}"]`).getAttribute('aria-label').endsWith(pos.board[SC.Chess.sqFromName(u.slice(2, 4))] ? '' : 'leer'); }, [s.game.moves, hold4.uci])));
  check('… ohne doppelt zu zählen', JSON.stringify(s.game.pq.r) === '[2,1]' && s.game.pq.last === 9);

  // Sprachwechsel bei offener Frage
  await p.evaluate(() => window.SchachCoach.language('en'));
  q = await quiz(p);
  const enSan = await sanOf(p, s.game.moves, hold4.uci);
  check('Sprachwechsel bei offener Frage: Frage und Züge erscheinen auf Englisch', !!q && q.title === 'What will Black reply?' && q.opts.length === 3 && q.opts.some((o) => o.uci === hold4.uci && o.text === enSan) && q.opts.every((o) => !/^[DTLS]/.test(o.text)) && /Skip/.test(q.text), q ? q.title + ': ' + q.opts.map((o) => o.text).join(' ') : '');
  await clean(p, 'Offene Frage auf Englisch ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  q = await quiz(p);
  check('… und zurück auf Deutsch; der feststehende Zug bleibt', !!q && q.title === 'Was antwortet Schwarz?' && (await state(p)).game.pq.hold.uci === hold4.uci && (await state(p)).game.moves.length === 9);

  // Reiterwechsel bei offener Frage
  await p.click('#tabGame');
  check('Reiterwechsel: Die Partie-Ansicht ist erreichbar', await tabOpen(p, 'Game'));
  await p.click('#tabPlan'); await p.click('#tabTrain'); await p.click('#tabCoach');
  q = await quiz(p);
  check('… und die Frage wartet im Reiter „Coach“', !!q && q.state === 'ask' && (await state(p)).game.moves.length === 9);

  // Tipp bei offener Frage
  await p.click('#btnHint');
  q = await quiz(p);
  const cut = q.opts.filter((o) => o.disabled);
  check('Tipp bei offener Frage: Eine falsche Antwort wird gestrichen', cut.length === 1 && cut[0].uci !== hold4.uci && (await p.isDisabled('#btnHint')) && /Tipp: .* ist es nicht\./.test(await announce(p)) && /zählt die Frage nicht/.test(q.text), await announce(p));
  await p.click(`#quizCard .quiz-opt[data-uci="${hold4.uci}"]`);
  await replied(p, 10);
  await userTurn(p);
  s = await state(p);
  res = await result(p, 'reply');
  check('… die Antwort wird gezeigt, aber mit Tipp nicht gewertet', s.game.moves[9] === hold4.uci && !!res && res.right === '1' && JSON.stringify(s.game.pq.r) === '[2,1]' && s.profile.predict.reply.n === 2);

  // Übung dazwischen: Die Frage wartet nicht im Hintergrund und wird danach neu gestellt
  next = await bookMove(p, 'italienisch', s.game.moves);
  if (next) {
    q = await moveAndAsk(p, next);
    const hold5 = (await state(p)).game.pq.hold;
    await p.click('#tabTrain');
    await p.click('#btnDrillMain');
    await p.waitForSelector('#drillCard');
    s = await state(p);
    check('Übung bei offener Frage: Die Übung startet ohne Frage', !!q && !!hold5 && s.training && s.training.kind === 'drill' && s.quiz === null && !(await p.$('#quizCard')));
    // in der Übung wird nie gefragt
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction(() => { const t = window.SchachCoach.state().training; return t && (t.status === 'user' || t.state === 'done'); }, null, { timeout: 20000 });
      const tr = (await state(p)).training;
      const u = await bookMove(p, 'italienisch', tr.moves);
      if (!u || tr.state === 'done') break;
      await mvUci(p, u);
      await p.waitForFunction((n) => { const t = window.SchachCoach.state().training; return t && (t.moves.length > n + 1 || t.state === 'done'); }, tr.moves.length, { timeout: 15000 });
    }
    s = await state(p);
    check('In der Übung wird nicht gefragt', s.training && s.training.moves.length >= 4 && s.quiz === null && !(await p.$('#quizCard')) && JSON.stringify(s.game.pq.r) === '[2,1]', s.training ? s.training.moves.join(' ') : '');
    await p.click('[data-act="train-stop"]');
    await p.waitForSelector('#quizCard[data-kind="reply"]', { timeout: 15000 });
    s = await state(p);
    check('Nach der Übung steht die Frage wieder da – mit demselben Zug', s.training === null && s.game.pq.hold && s.game.pq.hold.uci === hold5.uci && (await quiz(p)).opts.some((o) => o.uci === hold5.uci));
    await p.click('#quizCard [data-act="quiz-skip"]');
    await replied(p, s.game.moves.length + 1);
  } else check('Übung bei offener Frage: Hauptvariante lang genug', false);

  // Wertung nach der Partie und im Reiter „Training“
  await userTurn(p);
  await resign(p);
  s = await state(p);
  let score = await p.$eval('#predictScore', (e) => ({ text: e.textContent, asked: e.dataset.asked, right: e.dataset.right })).catch(() => null);
  check('Nach der Partie: „Vorausgedacht: 1 von 2 Fragen richtig.“', !!score && score.text === 'Vorausgedacht: 1 von 2 Fragen richtig.' && score.asked === '2' && score.right === '1', score ? score.text : 'fehlt');
  await p.click('#tabTrain');
  let line = await text(p, '#predictStats');
  check('Reiter „Training“: Zeile im Abschnitt Fortschritt', line === 'Vorausgedacht: 1 von 2 Fragen richtig.' && (await p.$eval('#predictStats', (e) => e.closest('#progressCard') !== null)) && !(await p.$('#predictSpark')), line);
  check('Kein Querscrollen', (await overflow(p)) <= 1);
  await reloadSaved(p);
  s = await state(p);
  check('Wertung übersteht das Neuladen', s.profile.predict.reply.n === 2 && s.profile.predict.reply.ok === 1 && JSON.stringify(s.game.pq.r) === '[2,1]' && (await text(p, '#predictScore')) === 'Vorausgedacht: 1 von 2 Fragen richtig.');
  await p.context().close();

  // ---------- (b) Frage „Welcher Plan passt jetzt?“ beim Verlassen des Buchs ----------
  /** Spielt 1. e4 e5 2. Sf3 Sc6 3. a3 – der dritte Zug steht nicht im Buch; überspringt die Fragen nach der Antwort. */
  const leaveBook = async (pg) => {
    for (const u of ['e2e4', 'g1f3', 'a2a3']) {
      await userTurn(pg);
      const n = (await state(pg)).game.moves.length;
      await mvUci(pg, u);
      if ((await afterMove(pg, n)) === 'quiz') await pg.click('#quizCard [data-act="quiz-skip"]');
      await replied(pg, n + 2);
    }
  };
  const planKey = (pg) => pg.evaluate(() => { const g = window.SchachCoach.state().game, pos = SC.Chess.replay(SC.Chess.START_FEN, g.moves); const ch = SC.Coach.planChoices(pos, g.userSide, g.moves.length); return { key: ch.top && ch.top.key, label: ch.top && ch.top.label, text: ch.top && (ch.top.reason || ch.top.text), keys: ch.keys, pool: ch.pool }; });
  p = await mk({ store: store() });
  await leaveBook(p);
  await p.waitForFunction(() => { const x = window.SchachCoach.state(); return x.quiz && x.quiz.kind === 'plan'; }, null, { timeout: 10000 }).catch(() => {});
  s = await state(p);
  check('Buch verlassen: Die Planfrage ist vorbereitet, du bist am Zug', s.game.moves.length === 6 && !!s.quiz && s.quiz.kind === 'plan' && !!(await p.$('.board.interactive')), JSON.stringify(s.quiz));
  if (s.quiz && s.quiz.state === 'wait') check('Solange der Coach rechnet, verrät die Plan-Karte den Plan nicht', !(await p.$('#planSteps')) && !(await p.$('#panelCoach .cand')) && /Der Coach rechnet/.test(await text(p, '#panelCoach')));
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 15000 });
  q = await quiz(p);
  let pk = await planKey(p);
  check('Planfrage: Titel, Anlass und drei verschiedene Pläne', q.title === 'Welcher Plan passt jetzt?' && q.why === 'exit' && /Ihr habt das Buch verlassen/.test(q.text) && q.opts.length === 3 && new Set(q.opts.map((o) => o.text)).size === 3 && q.skip, q.opts.map((o) => o.text).join(' ¦ '));
  check('Ein Plan ist der des Coachs, zwei passen hier nicht', q.opts.filter((o) => o.key === pk.key).length === 1 && q.opts.filter((o) => o.key !== pk.key).every((o) => !pk.keys.includes(o.key) && pk.pool.some((x) => x.key === o.key && x.label === o.text)), `${pk.key} ¦ ${q.opts.map((o) => o.key).join(',')}`);
  check('Vor der Antwort: kein Plan, keine Kandidaten, keine Pfeile', !(await p.$('#planSteps')) && !(await p.$('#panelCoach .cand')) && (await p.$$('.arrow-plan')).length === 0);
  check('Die Planfrage wird angesagt und ist sichtbar', /^Frage: Welcher Plan passt jetzt\?/.test(await announce(p)) && (await tabOpen(p, 'Coach')) && (await p.evaluate(() => { const r = document.getElementById('quizCard').getBoundingClientRect(), v = document.getElementById('panelCoach').getBoundingClientRect(); return r.bottom <= v.bottom + 2 && r.top >= v.top - 2; })));
  check('Das Brett bleibt bedienbar: Die Frage hält niemanden vom Ziehen ab', !!(await p.$('.board.interactive')) && !(await p.isDisabled('#btnUndo')));
  // Sprachwechsel bei offener Planfrage
  await p.evaluate(() => window.SchachCoach.language('en'));
  q = await quiz(p);
  const pkEn = await planKey(p);
  check('Sprachwechsel bei offener Planfrage: Frage und Pläne auf Englisch', !!q && q.title === 'Which plan fits now?' && q.opts.some((o) => o.key === pk.key && o.text === pkEn.label) && pkEn.label !== pk.label);
  // (nur die Frage selbst: Das Urteil über einen Zug außerhalb des Buchs bleibt beim Wechsel im laufenden Betrieb schon bisher deutsch)
  await cleanIn(p, '#quizCard', 'Offene Planfrage auf Englisch ohne deutsche Texte');
  await p.evaluate(() => window.SchachCoach.language('de'));
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]');
  // richtige Antwort mit der Tastatur
  await p.focus(`#quizCard .quiz-opt[data-key="${pk.key}"]`);
  await p.keyboard.press('Enter');
  s = await state(p);
  res = await result(p, 'plan');
  check('Richtiger Plan: Rückmeldung mit der Begründung aus dem Stellungsbild des Coachs', !!res && res.right === '1' && res.text.includes(`Richtig gesehen: „${pk.label}“.`) && res.text.includes(pk.text), res ? res.text.replace(/\s+/g, ' ').slice(0, 150) : 'fehlt');
  check('… danach erscheint die Plan-Karte wie gewohnt', !!(await p.$('#planSteps')) && (await p.$$('#panelCoach .cand')).length >= 1 && !(await p.$('#quizCard')) && s.quiz === null);
  check('Wertung: eine Planfrage, eine richtig; nach dieser Planart wird nicht noch einmal gefragt', JSON.stringify(s.game.pq.p) === '[1,1]' && s.game.pq.keys.includes(pk.key) && s.game.pq.planPly === 6 && s.profile.predict.plan.n === 1 && s.profile.predict.plan.ok === 1);
  check('Ansage: „Richtig.“', (await announce(p)) === 'Richtig.');
  check('Der Fokus bleibt im Reiter „Coach“', await p.evaluate(() => document.getElementById('panelCoach').contains(document.activeElement) || document.activeElement.id === 'panelCoach' || document.activeElement.id === 'tabCoach'));
  await reloadSaved(p);
  await userTurn(p);
  await p.waitForSelector('#planSteps', { timeout: 15000 });
  s = await state(p);
  res = await result(p, 'plan');
  check('Nach dem Neuladen: Antwort bleibt, es wird nicht noch einmal gefragt', s.quiz === null && !(await p.$('#quizCard')) && !!res && res.right === '1' && JSON.stringify(s.game.pq.p) === '[1,1]');
  await resign(p);
  score = await text(p, '#predictScore');
  check('Nach der Partie zählt die Planfrage mit', /^Vorausgedacht: \d+ von \d+ Fragen? richtig\.$/.test(score) && (await p.$eval('#predictScore', (e) => +e.dataset.asked >= 1 && +e.dataset.right >= 1)), score);
  await p.context().close();

  // falscher Plan, Überspringen, Weiterspielen
  p = await mk({ store: store() });
  await leaveBook(p);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  q = await quiz(p); pk = await planKey(p);
  const decoy = q.opts.find((o) => o.key !== pk.key), why = pk.pool.find((x) => x.key === decoy.key).why;
  await p.click(`#quizCard .quiz-opt[data-key="${decoy.key}"]`);
  s = await state(p); res = await result(p, 'plan');
  check('Falscher Plan: richtiger Plan mit Begründung, dazu was dem getippten Plan fehlt', !!res && res.right === '0' && res.text.includes(`Hier passt ein anderer Plan: „${pk.label}“.`) && res.text.includes(pk.text) && res.text.includes(`Dein Tipp „${decoy.text}“ passt hier nicht: ${why}`), res ? res.text.replace(/\s+/g, ' ').slice(0, 200) : 'fehlt');
  check('… gezählt als falsch, Plan-Karte erscheint', JSON.stringify(s.game.pq.p) === '[1,0]' && !!(await p.$('#planSteps')) && /^Nicht ganz\. Hier passt: /.test(await announce(p)), await announce(p));
  await p.context().close();

  p = await mk({ store: store() });
  await leaveBook(p);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  pk = await planKey(p);
  await p.click('#quizCard [data-act="quiz-skip"]');
  s = await state(p);
  check('Planfrage überspringen: Plan-Karte ohne Rückmeldung, nichts gezählt', !(await result(p, 'plan')) && !!(await p.$('#planSteps')) && JSON.stringify(s.game.pq.p) === '[0,0]' && s.game.pq.keys.includes(pk.key) && s.quiz === null);
  await p.context().close();

  p = await mk({ store: store() });
  await leaveBook(p);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  s = await state(p);
  {
    const n = s.game.moves.length;
    await mv(p, 'd2', 'd3'); // einfach weiterspielen
    await afterMove(p, n);
    const mid = await state(p);
    check('Weiterspielen bei offener Planfrage: Die Frage entfällt still, der Zug gilt', mid.game.moves.length >= n + 1 && mid.game.moves[n] === 'd2d3' && (!mid.quiz || mid.quiz.kind === 'reply') && JSON.stringify(mid.game.pq.p) === '[0,0]' && !(await p.$('#quizCard[data-kind="plan"]')));
    if (mid.quiz) await p.click('#quizCard [data-act="quiz-skip"]');
    await replied(p, n + 2);
  }
  // nach derselben Planart wird in dieser Partie nicht noch einmal gefragt
  await userTurn(p);
  await p.waitForFunction(() => { const g = window.SchachCoach.state().game, tn = g.turns[g.moves.length]; return tn && tn.plan && tn.plan.source !== 'pending'; }, null, { timeout: 20000 });
  s = await state(p);
  {
    const now = await planKey(p);
    check('Die entfallene Frage zählt nicht, und nach derselben Planart wird nicht noch einmal gefragt', JSON.stringify(s.game.pq.p) === '[0,0]' && s.game.pq.keys.length >= 1 && (s.game.pq.keys.includes(now.key) ? s.quiz === null : true), `${s.game.pq.keys.join(',')} ¦ jetzt ${now.key} ¦ ${JSON.stringify(s.quiz)}`);
  }
  await p.context().close();

  // Tipp bei offener Planfrage: Der Tipp zeigt den Plan, die Frage entfällt
  p = await mk({ store: store() });
  await leaveBook(p);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  pk = await planKey(p);
  await p.click('#btnHint');
  s = await state(p);
  check('Tipp bei offener Planfrage: Der Plan erscheint, die Frage entfällt und zählt nicht', s.quiz === null && !(await p.$('#quizCard')) && JSON.stringify(s.game.pq.p) === '[0,0]' && s.game.pq.keys.includes(pk.key) && !(await result(p, 'plan'))
    && (await p.$$('#panelCoach .cand')).length >= 1 && !!(await p.$('#planSteps')));
  // Zurücknehmen bei offener Planfrage (in der nächsten Stellung kann wieder eine anstehen – hier genügt: nichts bleibt hängen)
  await p.click('#btnUndo');
  await userTurn(p);
  s = await state(p);
  check('Zurücknehmen danach: Partie läuft normal weiter', s.game.moves.length === 4 && s.quiz === null && !(await p.$('#quizCard')) && !!(await p.$('.board.interactive')));
  await p.context().close();

  p = await mk({ store: store() });
  await leaveBook(p);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  await p.click('#btnUndo');
  await userTurn(p);
  s = await state(p);
  check('Zurücknehmen bei offener Planfrage: Frage weg, nichts gezählt, du bist am Zug', s.game.moves.length === 4 && s.quiz === null && !(await p.$('#quizCard')) && JSON.stringify(s.game.pq.p) === '[0,0]' && s.game.pq.keys.length === 0);
  await p.context().close();

  // ---------- (c) Häufigkeit: aus – gelegentlich – oft über dieselbe Partie ----------
  const counts = {};
  for (const mode of ['off', 'some', 'often']) {
    p = await mk({ store: store({ predict: mode }) });
    const r = await playBook(p, 'italienisch', 9);
    s = await state(p);
    counts[mode] = r.asked;
    counts[mode + 'Moves'] = s.game.moves.join(' ');
    counts[mode + 'Played'] = r.played;
    if (mode === 'off') check('Aus: Über die ganze Partie keine einzige Frage', r.asked === 0 && r.played >= 6 && s.quiz === null && JSON.stringify(s.game.pq) === JSON.stringify({ r: [0, 0], p: [0, 0], last: -1, prev: -1, top: -1, keys: [], planPly: -99, hold: null }), `${r.played} Züge`);
    if (mode === 'some') {
      await resign(p);
      check('Ohne beantwortete Frage erscheint nach der Partie keine Wertung', !(await p.$('#predictScore')));
      await p.click('#tabTrain');
      check('… und im Reiter „Training“ keine Zeile', !(await p.$('#predictStats')));
    }
    await p.context().close();
  }
  check('Dieselbe Partie in allen drei Einstellungen', counts.offMoves === counts.someMoves && counts.someMoves === counts.oftenMoves && counts.offPlayed === counts.oftenPlayed, `${counts.offPlayed}/${counts.somePlayed}/${counts.oftenPlayed} Züge`);
  check('Oft: nach jedem Zug ab dem zweiten', counts.often === counts.oftenPlayed - 1, `${counts.often} Fragen in ${counts.oftenPlayed} Zügen`);
  check('Gelegentlich: deutlich seltener als oft, aber nicht nie', counts.some >= 1 && counts.some * 2 <= counts.often, `gelegentlich ${counts.some}, oft ${counts.often}`);

  // ---------- (d) Modus „Vorschlagen“ ----------
  p = await mk({ store: store({ coach: 'propose' }) });
  await userTurn(p);
  await mv(p, 'e2', 'e4');
  await p.waitForSelector('[data-act="play-own"]', { timeout: 15000 });
  await p.click('[data-act="play-own"]');
  await replied(p, 2);
  await userTurn(p);
  await mv(p, 'g1', 'f3');
  await p.waitForSelector('[data-act="play-own"]', { timeout: 15000 });
  s = await state(p);
  check('Vorschlagen: Solange der Zug nur vorgeschlagen ist, kommt keine Frage', s.game.moves.length === 2 && s.quiz === null && !(await p.$('#quizCard')));
  await p.click('[data-act="play-own"]');
  await p.waitForSelector('#quizCard[data-kind="reply"]', { timeout: 15000 });
  s = await state(p);
  const holdP = s.game.pq.hold;
  check('Vorschlagen: Nach dem Bestätigen folgt die Frage nach der Antwort', s.game.moves.length === 3 && !!holdP && (await tabOpen(p, 'Coach')));
  await p.click(`#quizCard .quiz-opt[data-uci="${holdP.uci}"]`);
  await replied(p, 4);
  await userTurn(p);
  s = await state(p);
  check('… danach Rückmeldung und wieder die Aufforderung, selbst einen Zug vorzuschlagen', !!(await result(p, 'reply')) && /Welchen Zug würdest du spielen\?/.test(await text(p, '#panelCoach')) && JSON.stringify(s.game.pq.r) === '[1,1]');
  // Buch verlassen: Vorschlag a3 trotz Warnung spielen
  await mv(p, 'a2', 'a3');
  await p.waitForSelector('[data-act="play-own"]', { timeout: 15000 });
  await p.click('[data-act="play-own"]');
  if ((await afterMove(p, 5)) === 'quiz') await p.click('#quizCard [data-act="quiz-skip"]');
  await replied(p, 6);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  check('Vorschlagen: Die Planfrage steht anstelle der Aufforderung zum Vorschlag', !/Welchen Zug würdest du spielen\?/.test(await text(p, '#panelCoach')) && !!(await p.$('.board.interactive')));
  await mv(p, 'd2', 'd3');
  await p.waitForSelector('.proposal:not(.quiz)', { timeout: 15000 });
  s = await state(p);
  check('Vorschlagen: Ein Vorschlag lässt die Planfrage still entfallen und wird wie gewohnt geprüft', s.quiz === null && !(await p.$('#quizCard')) && s.game.moves.length === 6 && JSON.stringify(s.game.pq.p) === '[0,0]');
  await p.waitForSelector('[data-act="play-own"]', { timeout: 15000 });
  await p.click('[data-act="rethink"]');
  await p.waitForFunction(() => !document.querySelector('[data-act="rethink"]'));
  check('„Neu überlegen“: zurück zur Aufforderung, keine neue Planfrage in diesem Zug', /Welchen Zug würdest du spielen\?/.test(await text(p, '#panelCoach')) && (await state(p)).quiz === null);
  await p.context().close();

  // ---------- (e) Einstellung: „Neue Partie“, Einstellungen, alte Spielstände ----------
  p = await mk({ store: { v: 1, settings: (() => { const x = Object.assign({}, SETTINGS); delete x.predict; return x; })() } });
  s = await state(p);
  check('Spielstand aus einer älteren Fassung: Vorausdenken ist aus', s.settings.predict === 'off' && JSON.stringify(s.profile.predict) === JSON.stringify({ reply: { n: 0, ok: 0 }, plan: { n: 0, ok: 0 }, log: '' }));
  await p.click('#btnNew');
  await p.waitForSelector('#setupPredict');
  check('„Neue Partie“: Auswahl „Vorausdenken“ mit drei Stufen und Beschreibung', (await p.$$eval('#setupPredict option', (els) => els.map((e) => e.value + ':' + e.textContent).join(' '))) === 'off:Aus some:Gelegentlich often:Oft'
    && (await p.$eval('#setupPredict', (e) => e.value)) === 'off' && /keine Zwischenfragen/.test(await text(p, '#setupPredictHelp')) && (await p.$eval('label[for="setupPredict"]', (e) => e.textContent)) === 'Vorausdenken');
  await p.selectOption('#setupPredict', 'some');
  check('Die Beschreibung folgt der Auswahl', /Etwa bei jedem dritten Zug/.test(await text(p, '#setupPredictHelp')));
  await p.selectOption('#setupPredict', 'often');
  check('… auch für „oft“', /Bei jeder passenden Gelegenheit/.test(await text(p, '#setupPredictHelp')) && (await overflow(p)) <= 1);
  await p.click('#dlgSetup button[type="submit"]').catch(async () => { await p.click('dialog[open] .btn-primary'); });
  await p.waitForFunction(() => !document.querySelector('dialog[open]'));
  s = await state(p);
  check('Partie starten übernimmt die Einstellung', s.settings.predict === 'often' && s.game.moves.length === 0);
  await moveAndAsk(p, 'e2e4'); await replied(p, 2);
  q = await moveAndAsk(p, 'g1f3');
  check('… und der Coach fragt', !!q && q.kind === 'reply');
  // Einstellungen: ausschalten bei offener Frage
  await p.click('#btnSettings');
  await p.waitForSelector('#setPredict');
  check('Einstellungen: Auswahl „Vorausdenken“ mit Beschreibung', (await p.$eval('#setPredict', (e) => e.value)) === 'often' && (await p.$$('#setPredict option')).length === 3 && /Bei jeder passenden Gelegenheit/.test(await text(p, '#setPredictHelp')));
  await p.selectOption('#setPredict', 'off');
  await replied(p, 4);
  s = await state(p);
  check('Ausschalten bei offener Frage: Der Computer zieht einfach, nichts wird gewertet', s.settings.predict === 'off' && s.quiz === null && s.game.moves.length === 4 && JSON.stringify(s.game.pq.r) === '[0,0]' && /keine Zwischenfragen/.test(await text(p, '#setPredictHelp')));
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !document.querySelector('dialog[open]'));
  await userTurn(p);
  check('… die Frage ist weg, die Erklärung steht da', !(await p.$('#quizCard')) && /Antwort von Schwarz/i.test(await text(p, '#panelCoach')) && !(await result(p, 'reply')));
  q = await moveAndAsk(p, 'f1c4');
  check('Aus: keine weitere Frage', q === null);
  await p.context().close();

  p = await mk({ store: { v: 1, settings: Object.assign({}, SETTINGS, { predict: '<img src=x>' }), game: { moves: ['e2e4', 'e7e5', 'g1f3'], openingId: 'italienisch', userSide: 0, pq: { r: ['x', 9], hold: { ply: 3, uci: 'zz' }, keys: [1, 2] }, turns: { 2: { ply: 2, predict: { opts: 'x' }, planQuiz: 7 } } } } });
  await replied(p, 4);
  s = await state(p);
  check('Beschädigte Angaben im Speicher werden verworfen', s.settings.predict === 'off' && s.game.moves.length === 4 && s.game.pq.hold === null && JSON.stringify(s.game.pq.r) === '[0,0]' && s.game.pq.keys.length === 0 && !s.game.turns[2].predict && !s.game.turns[2].planQuiz);
  await p.context().close();

  // zurückgehaltener Zug aus dem Speicher: wird nur übernommen, wenn er zur Stellung passt
  p = await mk({ store: { v: 1, settings: SETTINGS, game: { moves: ['e2e4', 'e7e5', 'g1f3'], openingId: 'italienisch', userSide: 0, pq: { r: [0, 0], p: [0, 0], last: 3, prev: -1, top: -1, keys: [], planPly: -99, hold: { ply: 3, uci: 'g8f6' } }, turns: {} } } });
  await p.waitForSelector('#quizCard[data-kind="reply"]', { timeout: 15000 });
  s = await state(p);
  check('Gespeicherte offene Frage: Der gespeicherte Zug wird wieder zur Frage', s.game.pq.hold.uci === 'g8f6' && (await quiz(p)).opts.some((o) => o.uci === 'g8f6'));
  await p.click('#quizCard .quiz-opt[data-uci="g8f6"]');
  await replied(p, 4);
  check('… und nach der Antwort gespielt', (await state(p)).game.moves[3] === 'g8f6');
  await p.context().close();
  p = await mk({ store: { v: 1, settings: SETTINGS, game: { moves: ['e2e4', 'e7e5', 'g1f3'], openingId: 'italienisch', userSide: 0, pq: { last: 3, hold: { ply: 3, uci: 'e2e4' } }, turns: {} } } });
  await p.waitForSelector('#quizCard[data-kind="reply"]', { timeout: 15000 });
  s = await state(p);
  check('Gespeicherter Zug, der nicht zur Stellung passt, wird verworfen – die Partie läuft weiter', !!s.game.pq.hold && s.game.pq.hold.uci !== 'e2e4' && s.game.moves.length === 3);
  await p.context().close();

  // Verlaufslinie im Reiter „Training“
  p = await mk({ store: Object.assign(store(), { profile: { v: 1, games: [], bank: [], drills: {}, predict: { reply: { n: 20, ok: 12 }, plan: { n: 4, ok: 3 }, log: '000100' + '101010' + '110111' + '111111' } } }) });
  await p.click('#tabTrain');
  line = await text(p, '#predictStats');
  check('Training: Zeile mit beiden Arten von Fragen', line === 'Vorausgedacht: 15 von 24 Fragen richtig (Antwort des Gegners 12 von 20, Plan 3 von 4).', line);
  check('Training: Verlaufslinie der Trefferquote mit Beschreibung', (await p.$$('#predictSpark .spark-pt')).length === 4 && (await p.$eval('#predictSpark', (e) => e.getAttribute('role') + ' ¦ ' + e.getAttribute('aria-label'))) === 'img ¦ Trefferquote je sechs Fragen: von 17 auf 100 Prozent.'
    && (await overflow(p)) <= 1, await p.$eval('#predictSpark', (e) => e.getAttribute('aria-label')).catch(() => 'fehlt'));
  await p.context().close();

  // ---------- (f) Einstieg: Empfehlung schaltet das Vorausdenken ein ----------
  p = await mk();
  await p.waitForSelector('#dlgWelcome[open]');
  for (const id of ['about-experience-regular', 'about-goal-planning', 'about-style-calm', 'about-side-w']) await p.check('#' + id).catch(async () => { await p.click(`label[for="${id}"]`); });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  let rec = await p.$eval('#welcomeRec', (e) => ({ predict: e.dataset.predict, text: e.innerText }));
  check('Einstieg: Wer vorausplanen lernen möchte, bekommt „Vorausdenken: Oft“ mit Begründung', rec.predict === 'often' && /Vorausdenken\s+Oft/i.test(rec.text) && /Weil du vorausplanen lernen möchtest/.test(rec.text), rec.text.replace(/\s+/g, ' ').slice(-200));
  await p.click('#welcomeStart');
  await p.waitForFunction(() => !document.querySelector('dialog[open]'));
  s = await state(p);
  check('„So starten“ übernimmt das Vorausdenken', s.settings.predict === 'often');
  await p.context().close();
  p = await mk();
  await p.waitForSelector('#dlgWelcome[open]');
  for (const id of ['about-experience-rules', 'about-goal-blunders', 'about-style-calm', 'about-side-w']) await p.check('#' + id).catch(async () => { await p.click(`label[for="${id}"]`); });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  rec = await p.$eval('#welcomeRec', (e) => ({ predict: e.dataset.predict, text: e.innerText }));
  check('Einstieg: Für andere Ziele bleibt es aus – ebenfalls begründet', rec.predict === 'off' && /Vorausdenken\s+Aus/i.test(rec.text) && /Zwischenfragen/.test(rec.text), rec.text.replace(/\s+/g, ' ').slice(-200));
  await p.click('#welcomeCustom');
  await p.waitForSelector('#setupPredict');
  check('„Selbst einstellen“ zeigt die Empfehlung in „Neue Partie“', (await p.$eval('#setupPredict', (e) => e.value)) === 'off');
  await p.context().close();

  // ---------- (g) Telefon (390 px) ----------
  p = await mk({ store: store(), viewport: { width: 390, height: 844 }, touch: true });
  const tapMove = async (uci) => { await p.tap(`[data-sq="${uci.slice(0, 2)}"]`); await p.tap(`[data-sq="${uci.slice(2, 4)}"]`); };
  await userTurn(p); await tapMove('e2e4'); await replied(p, 2);
  await userTurn(p); await tapMove('g1f3');
  await p.waitForSelector('#quizCard[data-kind="reply"]', { timeout: 15000 });
  const inView = (sel) => p.evaluate((x) => Array.from(document.querySelectorAll(x)).every((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth; }), sel);
  check('Telefon: Frage und alle drei Antworten sind ohne Suchen sichtbar', (await tabOpen(p, 'Coach')) && (await inView('#quizCard #quizTitle')) && (await inView('#quizCard .quiz-opt')), JSON.stringify(await p.evaluate(() => { const r = document.getElementById('quizCard').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), window.innerHeight]; })));
  check('Telefon: kein Querscrollen, Antworten groß genug zum Tippen', (await overflow(p)) <= 1 && (await p.$$eval('#quizCard .quiz-opt', (els) => els.every((e) => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().width >= 44))));
  s = await state(p);
  await p.tap(`#quizCard .quiz-opt[data-uci="${s.game.pq.hold.uci}"]`);
  await replied(p, 4);
  await userTurn(p);
  check('Telefon: Antwort per Tippen, Rückmeldung erscheint', !!(await result(p, 'reply')) && (await overflow(p)) <= 1);
  await tapMove('a2a3');
  if ((await afterMove(p, 5)) === 'quiz') { check('Telefon: auch die nächste Frage ist sichtbar', await inView('#quizCard .quiz-opt')); await p.tap('#quizCard [data-act="quiz-skip"]'); }
  await replied(p, 6);
  await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 });
  check('Telefon: Planfrage ohne Querscrollen, im Reiter „Coach“', (await overflow(p)) <= 1 && (await tabOpen(p, 'Coach')) && (await p.$$eval('#quizCard .quiz-opt', (els) => els.every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth && r.height >= 44; }))));
  // (je nach Länge der Pläne passt der dritte nicht immer ganz hinein – die Frage und die ersten beiden müssen ohne Rollen zu sehen sein)
  check('Telefon: Die Planfrage und mindestens zwei Antworten sind ohne Rollen zu sehen', await p.evaluate(() => { const v = document.getElementById('panelCoach').getBoundingClientRect(); return Array.from(document.querySelectorAll('#quizCard #quizTitle, #quizCard .quiz-opt:nth-child(-n+2)')).every((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= v.top - 2 && r.bottom <= Math.min(v.bottom, window.innerHeight) + 2; }); }));
  // das Urteil über den eigenen Zug trifft oft erst nach der Frage ein und verlängert den Text darüber – die Frage bleibt an ihrem Platz
  await p.waitForFunction(() => { const g = window.SchachCoach.state().game; return g.fb[4] && !g.fb[4].pending; }, null, { timeout: 20000 });
  await p.waitForTimeout(150);
  check('Telefon: Die Planfrage steht im sichtbaren Teil des Coach-Bereichs – auch nachdem das Urteil über den eigenen Zug eingetroffen ist', await p.evaluate(() => { const r = document.querySelector('#quizCard #quizTitle').getBoundingClientRect(), v = document.getElementById('panelCoach').getBoundingClientRect(); return r.top >= v.top - 2 && r.bottom <= Math.min(v.bottom, window.innerHeight) + 2; }),
    JSON.stringify(await p.evaluate(() => { const r = document.getElementById('quizCard').getBoundingClientRect(), v = document.getElementById('panelCoach').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(v.top), Math.round(v.bottom), window.innerHeight, window.scrollY]; })));
  await p.tap('#quizCard .quiz-opt');
  check('Telefon: Rückmeldung zum Plan ohne Querscrollen', !!(await result(p, 'plan')) && (await overflow(p)) <= 1);
  await p.context().close();

  // dunkles Farbschema: Karte lesbar (Text hebt sich vom Hintergrund ab)
  p = await mk({ store: store(), dark: true });
  await moveAndAsk(p, 'e2e4'); await replied(p, 2);
  q = await moveAndAsk(p, 'g1f3');
  check('Dunkles Farbschema: Antworten heben sich vom Hintergrund ab', !!q && await p.evaluate(() => {
    const e = document.querySelector('#quizCard .quiz-opt'), cs = getComputedStyle(e);
    const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
    return Math.abs(lum(cs.color) - lum(cs.backgroundColor)) > 110;
  }));
  await p.context().close();

  // ---------- (h) Englisch ----------
  p = await mk({ store: store({ lang: 'en' }), locale: 'en-US' });
  q = await moveAndAsk(p, 'e2e4'); await replied(p, 2);
  q = await moveAndAsk(p, 'g1f3');
  s = await state(p);
  const holdE = s.game.pq.hold, realE = await sanOf(p, s.game.moves, holdE.uci);
  check('English: question, options in English notation, skip', !!q && q.title === 'What will Black reply?' && /You played 2\. Nf3\./.test(q.text) && q.opts.some((o) => o.text === realE) && q.opts.every((o) => !/^[DTLS]/.test(o.text)) && /Skip/.test(q.text), q ? q.text.replace(/\s+/g, ' ').slice(0, 120) : '');
  check('English: question announced', /^Question: What will Black reply\? The choices are /.test(await announce(p)), await announce(p));
  await clean(p, 'English: open question without German leftovers');
  await p.click('#btnHint');
  check('English: hint rules out one answer', /^Hint: It is not .+\.$/.test(await announce(p)) && (await quiz(p)).opts.filter((o) => o.disabled).length === 1);
  await clean(p, 'English: hint without German leftovers');
  await p.click(`#quizCard .quiz-opt[data-uci="${holdE.uci}"]`);
  await replied(p, 4); await userTurn(p);
  res = await result(p, 'reply');
  check('English: feedback on the right answer', !!res && res.text.includes(`Well spotted: Black plays ${realE}.`) && res.text.includes('The choices were:') && (await announce(p)) === `Correct. Black plays ${realE}.`, res ? res.text.replace(/\s+/g, ' ') : '');
  await clean(p, 'English: feedback without German leftovers');
  q = await moveAndAsk(p, 'f1c4');
  s = await state(p);
  const wrongE = q.opts.find((o) => o.uci !== s.game.pq.hold.uci), real3 = await sanOf(p, s.game.moves, s.game.pq.hold.uci);
  await p.click(`#quizCard .quiz-opt[data-uci="${wrongE.uci}"]`);
  await replied(p, 6); await userTurn(p);
  res = await result(p, 'reply');
  check('English: feedback on a wrong answer', !!res && res.right === '0' && res.text.includes(`The move played was ${real3}`) && res.text.includes(wrongE.text + ' ✗ (your guess)') && (await announce(p)).startsWith('Not quite. Black plays '), res ? res.text.replace(/\s+/g, ' ') : '');
  await clean(p, 'English: wrong answer without German leftovers');
  // leave the book → plan question
  {
    const n = (await state(p)).game.moves.length;
    await mv(p, 'a2', 'a3');
    if ((await afterMove(p, n)) === 'quiz') await p.click('#quizCard [data-act="quiz-skip"]');
    await replied(p, n + 2);
  }
  const planEn = await p.waitForSelector('#quizCard[data-kind="plan"][data-state="ask"]', { timeout: 20000 }).then(() => true).catch(() => false);
  if (planEn) {
    q = await quiz(p); pk = await planKey(p);
    check('English: plan question with three plans', q.title === 'Which plan fits now?' && q.opts.length === 3 && q.opts.some((o) => o.key === pk.key && o.text === pk.label) && /^Question: Which plan fits now\?/.test(await announce(p)), q.opts.map((o) => o.text).join(' ¦ '));
    await clean(p, 'English: plan question without German leftovers');
    const dE = q.opts.find((o) => o.key !== pk.key);
    await p.click(`#quizCard .quiz-opt[data-key="${dE.key}"]`);
    res = await result(p, 'plan');
    check('English: feedback on a wrong plan with the reason', !!res && res.right === '0' && res.text.includes(`A different plan fits here: “${pk.label}”.`) && res.text.includes(`Your guess “${dE.text}” does not fit here: `) && /^Not quite\. What fits here: /.test(await announce(p)), res ? res.text.replace(/\s+/g, ' ').slice(0, 200) : '');
    await clean(p, 'English: plan feedback without German leftovers');
  } else {
    // Welcher Zug vom Computer kommt, ist hier offen. Liegt danach etwas Konkretes in der Stellung (Chance, Drohung, Taktik),
    // entfällt die Planfrage zu Recht – das meldet die App mit dem Grund. Ohne Grund fehlt die Frage.
    const st = await state(p), skip = st.planSkip;
    check('English: no plan question only because the position is tactical', !!skip && skip.ply === st.game.moves.length
      && ['chance', 'threat', 'mate', 'only-move', 'hanging', 'wins-piece'].includes(skip.why) && !(await p.$('#quizCard')), JSON.stringify(skip));
  }
  await userTurn(p);
  await resign(p);
  s = await state(p);
  score = await text(p, '#predictScore');
  const tot = s.game.pq.r[0] + s.game.pq.p[0], okN = s.game.pq.r[1] + s.game.pq.p[1];
  check('English: score after the game', score === `Thinking ahead: ${okN} of ${tot} ${tot === 1 ? 'question' : 'questions'} correct.` && tot >= (planEn ? 2 : 1), score);
  await clean(p, 'English: game over without German leftovers');
  await p.click('#tabTrain');
  line = await text(p, '#predictStats');
  check('English: line in the Training tab', /^Thinking ahead: \d+ of \d+ questions? correct( \(reply of your opponent \d+ of \d+, plan \d+ of \d+\))?\.$/.test(line), line);
  await clean(p, 'English: Training tab without German leftovers');
  await p.click('#btnNew');
  await p.waitForSelector('#setupPredict');
  check('English: setting in “New game”', (await p.$$eval('#setupPredict option', (els) => els.map((e) => e.textContent).join(' ¦ '))) === 'Off ¦ Now and then ¦ Often' && (await p.$eval('label[for="setupPredict"]', (e) => e.textContent)) === 'Thinking ahead' && /At every suitable opportunity/.test(await text(p, '#setupPredictHelp')));
  await clean(p, 'English: “New game” without German leftovers');
  await p.keyboard.press('Escape');
  await p.click('#btnSettings');
  await p.waitForSelector('#setPredict');
  check('English: setting in the settings', (await p.$eval('label[for="setPredict"]', (e) => e.textContent)) === 'Thinking ahead' && /At every suitable opportunity/.test(await text(p, '#setPredictHelp')));
  await clean(p, 'English: settings without German leftovers');
  await p.keyboard.press('Escape');
  await p.evaluate(() => window.SchachCoach.command('help'));
  await p.waitForSelector('dialog[open]');
  check('English: help explains the questions', /“Thinking ahead”/.test(await text(p, 'dialog[open]')));
  await clean(p, 'English: help without German leftovers');
  await p.context().close();
  // English first start: recommendation
  p = await mk({ locale: 'en-US' });
  await p.waitForSelector('#dlgWelcome[open]');
  for (const id of ['about-experience-club', 'about-goal-openings', 'about-style-calm', 'about-side-w']) await p.check('#' + id).catch(async () => { await p.click(`label[for="${id}"]`); });
  await p.click('#welcomeNext');
  await p.waitForSelector('#welcomeRec');
  rec = await p.$eval('#welcomeRec', (e) => ({ predict: e.dataset.predict, text: e.innerText }));
  check('English: experienced learner of openings gets “Thinking ahead: Now and then”', rec.predict === 'some' && /Thinking ahead\s+Now and then/i.test(rec.text) && /Because you want to learn openings and already have experience/.test(rec.text), rec.text.replace(/\s+/g, ' ').slice(-220));
  await clean(p, 'English: recommendation without German leftovers');
  await p.context().close();

  check('Keine Fehler in der Konsole', errs.length === 0, errs.slice(0, 3).join(' ¦ '));
  await b.close();
  console.log(failed ? `\n${failed} Prüfung(en) fehlgeschlagen.` : '\nAlle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
