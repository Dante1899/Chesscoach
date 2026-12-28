// Prüft den Lernpfad je Eröffnung (web/js/path.js): Stufen und ihr Stand für verschiedene Lernstände, Reihenfolge,
// die Stufe „Fallen kennen“ (Fallen aus traps.js, Stand aus dem Lernstand), alte Lernstände ohne die neuen Felder, Freies Spiel, Erweiterbarkeit, Prüfung der gespeicherten Daten, beide Sprachen.
// Aufruf: node tests/path-test.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
require(path.join(dir, 'i18n.js')); require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const P = require(path.join(dir, 'profile.js'));
require(path.join(dir, 'traps.js'));
const Path = require(path.join(dir, 'path.js'));
const SC = globalThis.SC, C = SC.Chess, O = globalThis.SC_OPENINGS, TRAPS = globalThis.SC_TRAPS;
const trapsOf = (id) => TRAPS.filter((x) => x.openingId === id);
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
const T0 = 1_800_000_000_000;
const IT = O.find((o) => o.id === 'italienisch'), SI = O.find((o) => o.id === 'sizilianisch');
const R = Path.RULES;
const states = (o, p) => Path.stages(o, p).map((s) => s.id + ':' + s.state).join(' ');
const st = (o, p, id) => Path.stages(o, p).find((s) => s.id === id);
let seq = 0;
const game = (over) => Object.assign({ id: 'g' + (++seq), t: T0 + seq, op: 'italienisch', side: 0, level: 2, res: 'l', acc: 50, n: 20, book: 0, mis: 1, bl: 0, loy: 'high' }, over);

// ---------- Aufbau ----------
const ids = Path.STAGES.map((s) => s.id);
check('Sechs Stufen in fester Reihenfolge', ids.join(' ') === 'idea main loyal traps vary side', ids.join(' '));
check('Jede Stufe hat Titel in beiden Sprachen, eine Prüfung und eine Startangabe',
  Path.STAGES.every((s) => s.title && s.title.de && s.title.en && s.title.de !== s.title.en && typeof s.done === 'function' && s.action && typeof s.action.kind === 'string'));
const acts = Path.stages(IT, P.empty()).map((s) => s.action);
check('Startangaben: Vorschau, Übung, Partie (treu), Fallen, Partie (weicht ab), Übung mit Abweichungen',
  acts[0].kind === 'preview' && acts[1].kind === 'drill' && acts[1].vary === false && acts[2].kind === 'game' && acts[2].loyalty.join() === 'high'
  && acts[3].kind === 'traps' && acts[4].kind === 'game' && acts[4].loyalty.join() === 'mid,low' && acts[5].kind === 'drill' && acts[5].vary === true, JSON.stringify(acts));
acts[2].loyalty.push('low');
check('Die Liste liefert Kopien: Ändern am Ergebnis verändert die Tabelle nicht', Path.stages(IT, P.empty())[2].action.loyalty.join() === 'high');

// ---------- leerer Lernstand ----------
let p = P.empty();
check('Leerer Lernstand: erste Stufe ist dran, spätere offen, „Nebenvarianten“ wartet auf die Hauptvariante',
  states(IT, p) === 'idea:next main:open loyal:open traps:open vary:open side:locked', states(IT, p));
check('… Fortschritt 0 von 6, nächste Stufe „idea“, Schritte 1 bis 6',
  JSON.stringify(Path.progress(IT, p)) === '{"done":0,"total":6}' && Path.next(IT, p).id === 'idea' && Path.stages(IT, p).map((s) => s.step).join('') === '123456');
check('… gesperrte Stufe nennt, was fehlt', st(IT, p, 'side').needs.join() === 'main' && st(IT, p, 'main').needs.length === 0);
check('Ohne Lernstand (null, kaputt) gilt dasselbe', states(IT, null) === states(IT, p) && states(IT, 'x') === states(IT, p) && states(IT, { games: 5, drills: 'x', path: [] }) === states(IT, p));

// ---------- Stufe für Stufe ----------
const f0 = Path.facts(IT, p);
check('Schwellen der Italienischen Partie: 27 Halbzüge, 14 eigene Züge, durchspielen bis Halbzug 17, fünf Buchzüge',
  f0.opening.plies === 27 && f0.opening.ownMoves === 14 && f0.ideaNeed === 17 && f0.loyalNeed === 5, JSON.stringify([f0.opening, f0.ideaNeed, f0.loyalNeed]));

check('Idee: Durchspielen wird festgehalten', Path.record(p, { type: 'idea', op: 'italienisch', seen: f0.ideaNeed - 1 }) === true && P.fact(p, 'italienisch', 'idea') === f0.ideaNeed - 1);
check('Idee: kurz vor dem Ziel noch nicht geschafft, Stand steht im Hinweis', st(IT, p, 'idea').state === 'next' && /Bis Zug 8 von 14/.test(st(IT, p, 'idea').detail.de) && /move 8 of 14/.test(st(IT, p, 'idea').detail.en), st(IT, p, 'idea').detail.de);
check('Idee: ein kleinerer Wert überschreibt den Stand nicht', Path.record(p, { type: 'idea', op: 'italienisch', seen: 3 }) === false && P.fact(p, 'italienisch', 'idea') === f0.ideaNeed - 1);
Path.record(p, { type: 'idea', op: 'italienisch', seen: f0.ideaNeed });
check('Idee geschafft → Hauptvariante ist dran', states(IT, p) === 'idea:done main:next loyal:open traps:open vary:open side:locked' && Path.next(IT, p).id === 'main' && Path.progress(IT, p).done === 1, states(IT, p));
check('Der Stand gilt nur für diese Eröffnung', Path.progress(SI, p).done === 0 && Path.next(SI, p).id === 'idea');

P.drillResult(p, 'italienisch', 11, 14, T0, false); // 79 %
check('Hauptvariante: 79 % reichen nicht', st(IT, p, 'main').state === 'next' && st(IT, p, 'main').detail.de === 'Bestes Ergebnis: 79 %.' && st(IT, p, 'main').detail.en === 'Best result: 79%.', st(IT, p, 'main').detail.de);
P.drillResult(p, 'italienisch', 12, 15, T0 + 1, false); // 80 %
P.drillResult(p, 'italienisch', 2, 14, T0 + 2, false); // ein schlechter Durchgang danach schadet nicht
check('Hauptvariante: ab 80 % geschafft (Bestwert zählt) → Partie ist dran, „Nebenvarianten“ ist frei',
  states(IT, p) === 'idea:done main:done loyal:next traps:open vary:open side:open', states(IT, p));

P.recordGame(p, game({ loy: 'high', book: f0.loyalNeed - 1, res: 'w', acc: 95 }));
check('Treuer Gegner: zu früh aus dem Buch → noch nicht geschafft', st(IT, p, 'loyal').state === 'next' && /Beste Partie: 4 Buchzüge/.test(st(IT, p, 'loyal').detail.de));
P.recordGame(p, game({ loy: 'mid', book: 12 }));
P.recordGame(p, game({ loy: 'high', book: 12, op: 'spanisch' }));
check('Treuer Gegner: Partien mit Abweichungen oder in anderer Eröffnung zählen dafür nicht', st(IT, p, 'loyal').state === 'next');
P.recordGame(p, game({ loy: 'high', book: f0.loyalNeed, res: 'l', acc: 20 }));
check('Treuer Gegner: genug Buchzüge → geschafft, auch bei verlorener Partie', states(IT, p) === 'idea:done main:done loyal:done traps:next vary:open side:open', states(IT, p));

// Fallen kennen: drei Fallen der Eröffnung auf Anhieb gelöst (bei weniger als drei Fallen: alle)
const itTraps = trapsOf('italienisch').map((x) => x.id), siTraps = trapsOf('sizilianisch').map((x) => x.id);
check('Fallen: Italienisch hat vier Fallen, verlangt sind drei', itTraps.length === 4 && Path.facts(IT, p).trapsTotal === 4 && Path.facts(IT, p).trapsNeed === R.trapsNeed && R.trapsNeed === 3 && Path.facts(IT, p).trapsSolved === 0);
check('Fallen: ohne gelöste Falle steht das im Hinweis', st(IT, p, 'traps').detail.de === 'Noch keine Falle auf Anhieb gelöst.' && st(IT, p, 'traps').detail.en === 'No trap solved on the first try yet.');
P.trapResult(p, itTraps[0], true, T0); P.trapResult(p, itTraps[1], true, T0);
check('Fallen: zwei auf Anhieb gelöst reichen nicht, der Stand steht im Hinweis', st(IT, p, 'traps').state === 'next' && st(IT, p, 'traps').detail.de === '2 von 4 Fallen auf Anhieb gelöst.'
  && st(IT, p, 'traps').detail.en === '2 of 4 traps solved on the first try.', st(IT, p, 'traps').detail.de);
P.trapResult(p, itTraps[2], false, T0); P.trapDue(p, itTraps[3], T0);
check('Fallen: nicht auf Anhieb gelöst oder in der Partie hineingetappt zählt nicht', st(IT, p, 'traps').state === 'next' && Path.facts(IT, p).trapsSolved === 2);
siTraps.forEach((id) => P.trapResult(p, id, true, T0));
p.traps['gibt-es-nicht'] = { seen: 1, ok: 1, streak: 1, t: T0, due: T0 };
check('Fallen: gelöste Fallen anderer Eröffnungen und unbekannte Einträge zählen nicht', st(IT, p, 'traps').state === 'next' && Path.facts(IT, p).trapsSolved === 2 && st(SI, p, 'traps').state === 'done');
P.trapResult(p, itTraps[0], true, T0 + 1);
check('Fallen: dieselbe Falle noch einmal gelöst zählt nicht doppelt', st(IT, p, 'traps').state === 'next' && Path.facts(IT, p).trapsSolved === 2);
P.trapResult(p, itTraps[2], true, T0 + 2);
check('Fallen: die dritte auf Anhieb gelöste Falle → geschafft', states(IT, p) === 'idea:done main:done loyal:done traps:done vary:next side:open', states(IT, p));
P.trapResult(p, itTraps[0], false, T0 + 3);
check('Fallen: ein späterer Fehlversuch nimmt die Stufe nicht zurück', st(IT, p, 'traps').state === 'done');
delete p.traps['gibt-es-nicht']; siTraps.forEach((id) => { delete p.traps[id]; });

check('Abweichungen: die zu ungenaue Partie reicht nicht', st(IT, p, 'vary').state === 'next' && st(IT, p, 'vary').detail.de === 'Beste Genauigkeit: 50 %.');
P.recordGame(p, game({ loy: 'low', acc: 90, n: R.varyMinMoves - 1 }));
P.recordGame(p, game({ loy: 'mid', acc: null, n: 30 }));
P.recordGame(p, game({ loy: 'high', acc: 99, n: 30 }));
check('Abweichungen: zu kurze, unbewertete oder „treue“ Partien zählen nicht', st(IT, p, 'vary').state === 'next');
P.recordGame(p, game({ loy: 'low', acc: R.varyAccuracy, n: R.varyMinMoves, res: 'l' }));
check('Abweichungen: genaue Partie mit „weicht früh ab“ → geschafft', states(IT, p) === 'idea:done main:done loyal:done traps:done vary:done side:next', states(IT, p));

P.drillResult(p, 'italienisch', 9, 13, T0 + 3, true); // 69 %
check('Nebenvarianten: 69 % reichen nicht', st(IT, p, 'side').state === 'next' && Path.progress(IT, p).done === 5);
P.drillResult(p, 'italienisch', 7, 10, T0 + 4, true); // 70 %
check('Nebenvarianten: ab 70 % geschafft → alles erledigt',
  states(IT, p) === 'idea:done main:done loyal:done traps:done vary:done side:done' && Path.next(IT, p) === null && JSON.stringify(Path.progress(IT, p)) === '{"done":6,"total":6}', states(IT, p));
check('Geschaffte Stufen als Liste', Path.doneIds(IT, p).join(' ') === 'idea main loyal traps vary side' && Path.doneIds(SI, p).length === 0);
const again = P.sanitize(JSON.parse(JSON.stringify(p)));
check('Speichern und Laden erhält den ganzen Pfad', states(IT, again) === states(IT, p) && JSON.stringify(again) === JSON.stringify(p));

// ---------- andere Reihenfolge ----------
p = P.empty();
P.recordGame(p, game({ loy: 'mid', acc: 80, n: 25 }));
check('Vorgezogen: Partie mit Abweichungen zuerst → geschafft, empfohlen wird weiter Stufe 1',
  states(IT, p) === 'idea:next main:open loyal:open traps:open vary:done side:locked' && Path.progress(IT, p).done === 1 && Path.next(IT, p).step === 1, states(IT, p));
P.drillResult(p, 'italienisch', 10, 10, T0, true);
check('Vorgezogen: Nebenvarianten ohne Hauptvariante geübt → geschafft statt gesperrt', states(IT, p) === 'idea:next main:open loyal:open traps:open vary:done side:done', states(IT, p));
check('… die Übung mit Abweichungen zählt nicht als Hauptvariante', Path.facts(IT, p).drillMain.runs === 0 && st(IT, p, 'main').detail.de === 'Noch nicht geübt.');
Path.record(p, { type: 'idea', op: 'italienisch', seen: 27 });
P.recordGame(p, game({ loy: 'high', book: 9 }));
check('Lücke in der Mitte: empfohlen wird die erste offene Stufe', states(IT, p) === 'idea:done main:next loyal:done traps:open vary:done side:done' && Path.next(IT, p).id === 'main' && Path.next(IT, p).step === 2, states(IT, p));
trapsOf('italienisch').slice(1).forEach((x) => P.trapResult(p, x.id, true, T0));
check('Vorgezogen: Fallen vor der Hauptvariante gelöst → geschafft', states(IT, p) === 'idea:done main:next loyal:done traps:done vary:done side:done', states(IT, p));

// ---------- alter Lernstand ohne die neuen Felder ----------
const oldRaw = { v: 1, games: [
  { id: 'a', t: T0, op: 'italienisch', side: 0, level: 2, res: 'w', acc: 81, n: 30, book: 7, mis: 1, bl: 0 },
  { id: 'b', t: T0 + 1, op: 'sizilianisch', side: 1, level: 2, res: 'l', acc: 40, n: 22, book: 2, mis: 3, bl: 2 },
], bank: [], drills: { italienisch: { runs: 3, known: 12, total: 14, best: 86, t: T0 }, sizilianisch: { runs: 1, known: 5, total: 12, best: 42, t: T0 } } };
const old = P.sanitize(JSON.parse(JSON.stringify(oldRaw)));
check('Alter Lernstand lädt unverändert (neue Felder leer)', old.games.length === 2 && old.games[0].book === 7 && old.games[0].acc === 81 && old.games[0].loy === ''
  && old.drills.italienisch.best === 86 && old.drills.italienisch.runs === 3 && old.drills.italienisch.runsMain === 0 && old.drills.italienisch.bestVary === 0 && JSON.stringify(old.path) === '{}'
  && JSON.stringify(old.traps) === '{}', JSON.stringify(old.drills.italienisch));
check('Alter Lernstand: frühere Übungen gelten für die Hauptvariante, Partien ohne Angabe als „bleibt in der Theorie“',
  states(IT, old) === 'idea:next main:done loyal:done traps:open vary:open side:open', states(IT, old));
check('… und was nicht reichte, bleibt offen', states(SI, old) === 'idea:next main:open loyal:open traps:open vary:open side:locked' && st(SI, old, 'main').detail.de === 'Bestes Ergebnis: 42 %.', states(SI, old));
check('Auch ungeprüft (ohne path- und traps-Feld) lässt sich der alte Lernstand auswerten', states(IT, oldRaw) === states(IT, old) && Path.facts(IT, oldRaw).trapsSolved === 0);
check('Kaputtes traps-Feld im Lernstand: nichts gelöst, kein Fehler', [{ traps: 'x' }, { traps: [1] }, { traps: { [trapsOf('italienisch')[0].id]: 'x' } }, { traps: { [trapsOf('italienisch')[0].id]: { ok: 'viel' } } }]
  .every((pr) => Path.facts(IT, pr).trapsSolved === 0 && st(IT, pr, 'traps').state !== 'done'));
P.drillResult(old, 'italienisch', 5, 10, T0 + 5, false);
check('Alter und neuer Stand gemischt: der frühere Bestwert bleibt für die Hauptvariante gültig',
  old.drills.italienisch.runs === 4 && old.drills.italienisch.runsMain === 1 && old.drills.italienisch.bestMain === 50 && st(IT, old, 'main').state === 'done');
p = P.empty();
P.drillResult(p, 'italienisch', 9, 12, T0); // Aufruf wie in älteren Fassungen: ohne Angabe der Art
check('Übungsergebnis ohne Angabe der Art zählt wie früher nur in der Gesamtwertung', p.drills.italienisch.runs === 1 && p.drills.italienisch.runsMain === 0 && p.drills.italienisch.runsVary === 0 && p.drills.italienisch.best === 75);

// ---------- Freies Spiel und Eröffnungen ohne Buch ----------
const FREE = { id: 'frei', name: 'Freies Spiel', side: 'wb', pgn: '' };
check('Freies Spiel hat keinen Lernpfad', Path.has(FREE) === false && Path.stages(FREE, again).length === 0 && Path.next(FREE, again) === null && JSON.stringify(Path.progress(FREE, again)) === '{"done":0,"total":0}');
check('Ohne Eröffnung oder ohne Buch: kein Pfad, kein Fehler', Path.stages(null, again).length === 0 && Path.stages({ id: 'x', side: 'w', pgn: '' }, again).length === 0 && Path.progress(undefined, null).total === 0 && Path.has({ id: 'frei', plies: 20 }) === false);
const SYN = { id: 'probe', side: 'b', plies: 20 };
const fs2 = Path.facts(SYN, P.empty());
check('Eröffnung nur mit Längenangabe (ohne Buch): Schwellen aus der Länge', Path.has(SYN) && fs2.opening.ownMoves === 10 && fs2.ideaNeed === 12 && fs2.loyalNeed === 3, JSON.stringify([fs2.ideaNeed, fs2.loyalNeed]));
check('Eröffnung ohne Fallen: die Stufe „Fallen kennen“ fehlt, die übrigen fünf sind durchnummeriert', fs2.trapsTotal === 0 && fs2.trapsNeed === 0
  && Path.stages(SYN, P.empty()).map((s) => s.id + s.step).join(' ') === 'idea1 main2 loyal3 vary4 side5' && Path.progress(SYN, P.empty()).total === 5
  && Path.stages(SYN, P.empty(), { all: true }).find((s) => s.id === 'traps').state === 'unavailable');
globalThis.SC_TRAPS = undefined;
const noData = Path.stages(IT, again).map((s) => s.id).join(' '), noDataProgress = JSON.stringify(Path.progress(IT, again));
globalThis.SC_TRAPS = 'kaputt';
const badData = Path.stages(IT, again).map((s) => s.id).join(' ');
globalThis.SC_TRAPS = TRAPS;
check('Ohne die Sammlung der Fallen (nicht geladen oder kaputt): fünf Stufen, kein Fehler', noData === 'idea main loyal vary side' && noDataProgress === '{"done":5,"total":5}' && badData === noData
  && Path.stages(IT, again).length === 6, noData);
const tiny = Path.facts({ id: 'kurz', side: 'w', plies: 5 }, P.empty());
check('Sehr kurze Hauptvariante: Schwellen übersteigen nie die Länge', tiny.ideaNeed === 5 && tiny.loyalNeed === 3 && tiny.opening.ownMoves === 3);

// ---------- alle Eröffnungen: Schwellen sind erreichbar ----------
const unreachable = [], odd = [];
for (const o of O) {
  const f = Path.facts(o, P.empty()), book = SC.Book.forOpening(o), user = o.side === 'b' ? 1 : 0;
  if (!(f.loyalNeed >= R.loyalMin && f.loyalNeed <= R.loyalMax && f.ideaNeed >= R.ideaMinPlies && f.ideaNeed <= f.opening.plies)) odd.push(o.id);
  // kürzeste Buchvariante, wenn der Lernende stets den Hauptzug spielt und der Computer beliebig im Buch antwortet
  let min = Infinity;
  const walk = (pos, ply, n) => {
    const es = book.lookup(pos);
    if (!es.length) { min = Math.min(min, n); return; }
    const mine = (ply % 2 === 0) === (user === 0);
    for (const e of mine ? es.slice(0, 1) : es) { const m = pos.moveFromUci(e.uci); pos.make(m); walk(pos, ply + 1, n + (mine ? 1 : 0)); pos.unmake(); }
  };
  walk(new C.Position(), 0, 0);
  if (min < f.loyalNeed) unreachable.push(`${o.id}: ${min} < ${f.loyalNeed}`);
}
check(`Alle ${O.length} Eröffnungen haben einen Pfad mit sechs Stufen und Schwellen in den Grenzen`, O.every((o) => Path.stages(o, P.empty()).length === 6) && odd.length === 0, odd.join(', '));
const trapNeeds = O.map((o) => { const f = Path.facts(o, P.empty()); return { id: o.id, total: f.trapsTotal, need: f.trapsNeed }; });
check('Fallen: jede Eröffnung hat welche; verlangt sind drei, bei weniger Fallen alle', trapNeeds.every((x) => x.total === trapsOf(x.id).length && x.total >= 1 && x.need === Math.min(3, x.total))
  && trapNeeds.reduce((a, x) => a + x.total, 0) === TRAPS.length, JSON.stringify(trapNeeds.filter((x) => x.need !== 3)));
const SK = O.find((o) => o.id === 'skandinavisch');
p = P.empty();
P.trapResult(p, trapsOf('skandinavisch')[0].id, true, T0);
const skOne = st(SK, p, 'traps').state;
P.trapResult(p, trapsOf('skandinavisch')[1].id, true, T0);
check('Fallen: Eröffnung mit nur zwei Fallen → beide verlangt, der Text sagt „alle 2“', trapsOf('skandinavisch').length === 2 && skOne !== 'done' && st(SK, p, 'traps').state === 'done'
  && /alle 2 Fallen/.test(st(SK, p, 'traps').text.de) && /all 2 traps/.test(st(SK, p, 'traps').text.en) && /3 der 4 Fallen/.test(st(IT, p, 'traps').text.de) && /3 of the 4 traps/.test(st(IT, p, 'traps').text.en),
  st(SK, p, 'traps').text.de);
check('„Partie mit treuem Gegner“ ist in jeder Buchvariante erreichbar', unreachable.length === 0, unreachable.join(' ¦ '));

// ---------- Erweiterbarkeit ----------
const before = Path.STAGES.length;
const extra = Path.addStage({
  id: 'endings', title: { de: 'Endspiele kennen', en: 'Know the endgames' }, text: { de: 'Löse die Endspiele dieser Eröffnung.', en: 'Solve the endgames of this opening.' },
  done: (f) => f.fact('endings') >= 2, detail: (f) => ({ de: `${f.fact('endings')} von 2 gelöst.`, en: `${f.fact('endings')} of 2 solved.` }), action: { kind: 'endings' },
}, 'loyal');
p = JSON.parse(JSON.stringify(again));
check('Neue Stufe hinter „loyal“: sieben Stufen, Fortschritt 6 von 7, sie ist als Nächstes dran',
  !!extra && Path.STAGES.length === before + 1 && Path.stages(IT, p).map((s) => s.id).join(' ') === 'idea main loyal endings traps vary side'
  && JSON.stringify(Path.progress(IT, p)) === '{"done":6,"total":7}' && Path.next(IT, p).id === 'endings' && Path.next(IT, p).step === 4 && st(IT, p, 'side').step === 7, states(IT, p));
check('Neue Stufe: eigene Tatsache festhalten und auswerten', Path.record(p, { type: 'fact', op: 'italienisch', key: 'endings', value: 1 }) && st(IT, p, 'endings').state === 'next' && st(IT, p, 'endings').detail.en === '1 of 2 solved.'
  && Path.record(p, { type: 'fact', op: 'italienisch', key: 'endings', value: 1, mode: 'add' }) && st(IT, p, 'endings').state === 'done' && Path.progress(IT, p).done === 7 && Path.next(IT, p) === null);
check('… und sie übersteht Speichern und Laden', P.sanitize(JSON.parse(JSON.stringify(p))).path.italienisch.endings === 2);
Path.addStage(Object.assign({}, extra, { available: false }));
check('„Gibt es noch nicht“: Stufe fehlt in der Liste und zählt nicht mit', Path.STAGES.length === before + 1 && Path.stages(IT, again).length === 6 && JSON.stringify(Path.progress(IT, again)) === '{"done":6,"total":6}'
  && Path.stages(IT, P.empty()).map((s) => s.step).join('') === '123456');
const all = Path.stages(IT, again, { all: true });
check('… mit opts.all steht sie als „unavailable“ ohne Schrittnummer dabei', all.length === 7 && all[3].id === 'endings' && all[3].state === 'unavailable' && all[3].step === 0 && all[4].step === 4);
Path.addStage(Object.assign({}, extra, { available: (o) => o.id === 'italienisch' }));
check('Stufe nur für einzelne Eröffnungen: dort sieben, sonst sechs', Path.stages(IT, P.empty()).length === 7 && Path.stages(SI, P.empty()).length === 6);
Path.addStage({ id: 'kaputt', title: { de: 'Kaputt', en: 'Broken' }, text: () => { throw new Error('x'); }, done: () => { throw new Error('x'); }, action: null, requires: ['gibtesnicht'] });
const broken = st(IT, P.empty(), 'kaputt');
check('Fehlerhafte Stufe (wirft, kennt ihre Voraussetzung nicht) bricht die Liste nicht', !!broken && broken.state === 'open' && broken.text.de === '' && broken.action === null && Path.stages(IT, P.empty()).length === 8);
check('Ungültige Stufen werden nicht aufgenommen', Path.addStage(null) === null && Path.addStage({ id: 'x' }) === null && Path.addStage({ id: '', done: () => true, title: {} }) === null);
check('Stufen lassen sich wieder entfernen', Path.removeStage('kaputt') && Path.removeStage('endings') && !Path.removeStage('endings') && Path.STAGES.map((s) => s.id).join(' ') === 'idea main loyal traps vary side');

// ---------- Festhalten: nur gültige Angaben ----------
p = P.empty();
const bad = [
  { type: 'idea', op: 'Italienisch!', seen: 5 }, { type: 'idea', op: '__proto__', seen: 5 }, { type: 'idea', op: 'italienisch', seen: NaN }, { type: 'idea', op: 'italienisch', seen: '9' },
  { type: 'fact', op: 'italienisch', key: '__proto__', value: 1 }, { type: 'fact', op: 'italienisch', key: 'Ein Schlüssel', value: 1 }, { type: 'fact', op: 'italienisch', key: 'x'.repeat(30), value: 1 },
  { type: 'unbekannt', op: 'italienisch', seen: 5 }, null, 'x', { type: 'idea', op: 'italienisch', seen: 0 },
];
check('Unzulässige Angaben werden abgelehnt und ändern nichts', bad.every((e) => Path.record(p, e) === false) && JSON.stringify(p.path) === '{}' && Path.record(null, { type: 'idea', op: 'italienisch', seen: 3 }) === false, JSON.stringify(p.path));
check('Werte werden begrenzt und gerundet', Path.record(p, { type: 'fact', op: 'italienisch', key: 'x', value: 1e30 }) && p.path.italienisch.x === 1e14 && Path.record(p, { type: 'fact', op: 'italienisch', key: 'y', value: 2.6 }) && p.path.italienisch.y === 3
  && Path.record(p, { type: 'fact', op: 'italienisch', key: 'y', value: -5, mode: 'set' }) && p.path.italienisch.y === 0);
for (let i = 0; i < 40; i++) Path.record(p, { type: 'fact', op: 'italienisch', key: 'k' + i, value: 1 });
for (let i = 0; i < 90; i++) Path.record(p, { type: 'idea', op: 'op-' + i, seen: 2 });
check('Anzahl der Tatsachen und Eröffnungen ist begrenzt', Object.keys(p.path.italienisch).length === 16 && Object.keys(p.path).length === 60);
const lone = { v: 1, games: [], bank: [], drills: {} };
check('Lernstand ohne path-Feld bekommt es beim ersten Festhalten', Path.record(lone, { type: 'idea', op: 'spanisch', seen: 4 }) && lone.path.spanisch.idea === 4);

// ---------- Prüfung der gespeicherten Daten ----------
const dirtyPath = { italienisch: { idea: 12.4, traps: -3, 'böse': 4, __proto__x: 1, text: '<script>', big: 1e99, nan: NaN, obj: { a: 1 } }, 'Nicht Gültig': { idea: 3 }, spanisch: 'x', leer: {}, liste: [1, 2], zahl: 7 };
Object.defineProperty(dirtyPath, '__proto__', { value: { idea: 9 }, enumerable: true });
for (let i = 0; i < 80; i++) dirtyPath['viele-' + i] = { idea: i + 1 };
const dirty = P.sanitize({
  games: [{ res: 'w', loy: 'high' }, { res: 'w', loy: 'mittel' }, { res: 'l', loy: 5 }, { res: 'd', loy: 'low' }, { res: 'd' }],
  drills: { a: { runs: 5, best: 70, runsMain: -2, bestMain: 500, runsVary: 2.4, bestVary: 'viel' } },
  path: dirtyPath,
});
check('Partien: nur bekannte Eröffnungstreue bleibt', dirty.games.map((g) => g.loy).join(',') === 'high,,,low,', dirty.games.map((g) => g.loy).join(','));
check('Übungen: neue Zähler werden begrenzt', dirty.drills.a.runsMain === 0 && dirty.drills.a.bestMain === 100 && dirty.drills.a.runsVary === 2 && dirty.drills.a.bestVary === 0, JSON.stringify(dirty.drills.a));
check('Pfad: nur Zahlen unter zulässigen Namen bleiben, begrenzt und gerundet', JSON.stringify(dirty.path.italienisch) === '{"idea":12,"traps":0,"big":100000000000000}', JSON.stringify(dirty.path.italienisch));
check('Pfad: unzulässige Kennungen, leere und falsche Einträge fallen weg, die Anzahl ist begrenzt',
  !Object.keys(dirty.path).some((k) => /Nicht|spanisch|leer|liste|zahl|proto/.test(k)) && Object.keys(dirty.path).length === 60 && Object.getPrototypeOf(dirty.path) === Object.prototype, Object.keys(dirty.path).slice(0, 4).join(','));
check('Pfad: kaputtes Feld ergibt einen leeren Pfad', JSON.stringify(P.sanitize({ path: 'x' }).path) === '{}' && JSON.stringify(P.sanitize({ path: [1] }).path) === '{}' && JSON.stringify(P.sanitize({ path: null }).path) === '{}' && JSON.stringify(P.empty().path) === '{}');
check('Stufen lesen nur eigene Felder (keine geerbten wie „constructor“)', Path.facts(IT, { path: { italienisch: {} } }).fact('constructor') === 0 && Path.facts({ id: 'constructor', side: 'w', plies: 20 }, { path: {}, drills: {} }).drillMain.runs === 0);

// ---------- beide Sprachen ----------
const PROPER = /Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Löwenthal/g;
const GERMAN = /[äöüßÄÖÜ„]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Zügen|Partie|Buch|Buchzüge|noch|bis|geübt|Ergebnis|Genauigkeit|aber|oder|wird|kann|nach)\b/;
const ENGLISH = /”|\b(the|and|your|you|game|games|move|moves|book|not|yet|best|accuracy|with|played)\b/i;
const partTraps = (() => { const x = P.empty(); P.trapResult(x, trapsOf('italienisch')[0].id, true, T0); P.trapResult(x, trapsOf('skandinavisch')[0].id, true, T0); return x; })();
const profiles = [P.empty(), again, old, partTraps, (() => { const x = P.empty(); P.recordGame(x, game({ loy: 'mid', acc: 70, n: 3, book: 1 })); P.recordGame(x, game({ loy: 'high', book: 1 })); Path.record(x, { type: 'idea', op: 'italienisch', seen: 2 }); return x; })()];
const missing = [], leftDe = [], leftEn = [];
let texts = 0;
for (const o of O) {
  for (const pr of profiles) {
    for (const s of Path.stages(o, pr)) {
      for (const [what, t] of [['title', s.title], ['text', s.text], ['detail', s.detail]]) {
        if (what === 'detail' && t === null) continue;
        texts++;
        if (!t || typeof t.de !== 'string' || typeof t.en !== 'string' || !t.de || !t.en || t.de === t.en) { missing.push(`${o.id} ${s.id} ${what}`); continue; }
        if (GERMAN.test(t.en.replace(PROPER, ''))) leftEn.push(`${s.id} ${what}: ${t.en}`);
        if (ENGLISH.test(t.de)) leftDe.push(`${s.id} ${what}: ${t.de}`);
        if (/\d%/.test(t.de) || /\d %/.test(t.en)) leftDe.push(`${s.id} ${what}: Prozentschreibweise ${t.de} / ${t.en}`);
      }
    }
  }
}
check(`Alle ${texts} Texte der Stufen gibt es auf Deutsch und Englisch`, texts > 800 && missing.length === 0, Array.from(new Set(missing)).slice(0, 4).join(' ¦ '));
check('Englische Texte ohne deutsche Reste', leftEn.length === 0, Array.from(new Set(leftEn)).slice(0, 3).join(' ¦ '));
check('Deutsche Texte ohne englische Reste, Prozent in der Schreibweise der Sprache', leftDe.length === 0, Array.from(new Set(leftDe)).slice(0, 3).join(' ¦ '));
const one = Path.stages(IT, P.empty());
check('Texte nennen die Schwellen der Eröffnung', /mindestens bis Zug 9/.test(one[0].text.de) && /up to move 9/.test(one[0].text.en) && /80 %/.test(one[1].text.de) && /80%/.test(one[1].text.en)
  && /mindestens 5 Züge/.test(one[2].text.de) && /at least 5 moves/.test(one[2].text.en) && /3 der 4 Fallen/.test(one[3].text.de) && /on the first try/.test(one[3].text.en)
  && /60 %/.test(one[4].text.de) && /70%/.test(one[5].text.en), one[0].text.de);

console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
process.exit(failed ? 1 : 0);
