// Prüft den Lernstand: Partiearchiv, Fehlersammlung mit Wiederholungsplan, Statistik, Schutz vor kaputten Daten.
const P = require('../web/js/profile.js');
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
const DAY = P.DAY, T0 = 1_800_000_000_000;

let p = P.empty();
P.addMistake(p, { moves: ['e2e4', 'e7e5'], side: 0, bad: 'f1a6', best: 'g1f3', op: 'italienisch', q: 'blunder' }, T0);
P.addMistake(p, { moves: ['e2e4', 'e7e5'], side: 0, bad: 'd1h5', best: 'g1f3', op: 'italienisch', q: 'mistake' }, T0 + 5);
check('Dieselbe Stellung landet nur einmal in der Sammlung', p.bank.length === 1 && p.bank[0].bad === 'd1h5');
check('Neue Aufgabe ist sofort fällig', P.due(p, T0 + 10).length === 1);
const id = p.bank[0].id;
check('Richtig gelöst → morgen wieder', P.grade(p, id, true, T0) === 'later' && P.due(p, T0 + DAY - 1).length === 0 && P.due(p, T0 + DAY).length === 1);
check('Falsch gelöst → sofort wieder fällig, Zähler zurück', P.grade(p, id, false, T0 + DAY) === 'again' && p.bank[0].ok === 0 && P.due(p, T0 + DAY).length === 1);
let last = '';
for (let i = 0; i < 4; i++) last = P.grade(p, id, true, T0 + i);
check('Nach vier richtigen Lösungen in Folge gilt die Aufgabe als gelernt', last === 'learned' && p.bank.length === 0, last);

for (let i = 0; i < 70; i++) P.addMistake(p, { moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'a2a3', 'a7a6'].slice(0, 2 + (i % 5)).concat([`${'abcdefgh'[i % 8]}2${'abcdefgh'[i % 8]}3`, `${'abcdefgh'[(i >> 3) % 8]}7${'abcdefgh'[(i >> 3) % 8]}6`]), side: 0, bad: 'a2a3', best: 'g1f3', op: 'x', q: 'mistake' }, T0 + i);
check('Sammlung ist begrenzt', p.bank.length <= 60, String(p.bank.length));

p = P.empty();
const game = (i, res, acc, op) => ({ id: 'g' + i, t: T0 + i, op: op || 'italienisch', side: 0, level: 2, res, acc, n: 30, book: 6, mis: 1, bl: i % 2 });
for (let i = 0; i < 12; i++) P.recordGame(p, game(i, i % 3 === 0 ? 'w' : i % 3 === 1 ? 'l' : 'd', 60 + i * 2, i < 8 ? 'italienisch' : 'spanisch'));
P.recordGame(p, Object.assign(game(11, 'w', 99, 'spanisch')));
let s = P.stats(p);
check('Partie mit gleicher Kennung wird aktualisiert, nicht doppelt gezählt', s.n === 12 && p.games[11].acc === 99);
check('Bilanz und Eröffnungen werden zusammengefasst', s.w + s.d + s.l === 12 && s.openings.length === 2 && s.openings[0].op === 'italienisch' && s.openings[0].n === 8, JSON.stringify(s.openings));
check('Trend: letzte fünf gegen die fünf davor', s.accRecent > s.accBefore, `${s.accBefore} → ${s.accRecent}`);
P.drillResult(p, 'italienisch', 9, 12, T0); P.drillResult(p, 'italienisch', 12, 12, T0 + 1); P.drillResult(p, 'italienisch', 10, 12, T0 + 2);
check('Übungsergebnis: letzter Lauf und Bestwert', p.drills.italienisch.runs === 3 && p.drills.italienisch.known === 10 && p.drills.italienisch.best === 100);

// kaputte oder manipulierte Daten
const dirty = P.sanitize({ games: [{ res: 'x' }, null, { res: 'w', acc: 'viel', op: 5, level: 99, id: {} }], bank: [{ moves: ['e2e4', '<script>'], bad: 'a2a3', best: 'a2a4' }, { moves: ['e2e4'], bad: 'e7e5', best: 'c7c5', ok: 50, due: 'x' }, 'x'], drills: { a: { runs: -5, best: 900 }, b: 7 } });
check('Unbrauchbare Einträge werden verworfen, Werte begrenzt', dirty.games.length === 1 && dirty.games[0].level === 6 && dirty.games[0].acc === null && dirty.games[0].op === ''
  && dirty.bank.length === 1 && dirty.bank[0].ok === 9 && dirty.bank[0].due === 0 && dirty.drills.a.runs === 0 && dirty.drills.a.best === 100 && !dirty.drills.b, JSON.stringify(dirty));
check('Leere oder fehlende Daten ergeben einen leeren Lernstand', P.sanitize(null).games.length === 0 && P.sanitize('x').bank.length === 0 && P.stats(P.empty()).acc === null);

// Fallen-Training: Lernstand je Falle mit Wiederholungsplan wie in der Fehlersammlung
p = P.empty();
check('Leerer Lernstand hat ein leeres Feld für Fallen', p.traps && typeof p.traps === 'object' && Object.keys(p.traps).length === 0);
check('Unbekannte Falle: nicht gelöst, nicht fällig, kein Eintrag', !P.trapSolved(p, 'a') && !P.trapIsDue(p, 'a', T0) && P.trapEntry(p, 'a') === null && Object.keys(p.traps).length === 0);
check('Auf Anhieb gelöst → morgen wieder', P.trapResult(p, 'a', true, T0) === 'later' && P.trapSolved(p, 'a') && !P.trapIsDue(p, 'a', T0 + DAY - 1) && P.trapIsDue(p, 'a', T0 + DAY),
  JSON.stringify(p.traps.a));
check('Zweite Lösung in Folge → nach vier Tagen, dritte → nach zwölf', P.trapResult(p, 'a', true, T0 + DAY) === 'later' && p.traps.a.due === T0 + 5 * DAY
  && P.trapResult(p, 'a', true, T0 + 5 * DAY) === 'later' && p.traps.a.due === T0 + 17 * DAY, JSON.stringify(p.traps.a));
check('Vierte Lösung in Folge → gelernt, nicht mehr fällig', P.trapResult(p, 'a', true, T0 + 17 * DAY) === 'learned' && !P.trapIsDue(p, 'a', T0 + 400 * DAY) && p.traps.a.seen === 4 && p.traps.a.ok === 4,
  JSON.stringify(p.traps.a));
check('Nicht auf Anhieb → sofort wieder fällig, Serie zurück, „gelöst“ bleibt', P.trapResult(p, 'a', false, T0 + 20 * DAY) === 'again' && p.traps.a.streak === 0 && P.trapIsDue(p, 'a', T0 + 20 * DAY)
  && P.trapSolved(p, 'a') && p.traps.a.seen === 5 && p.traps.a.ok === 4, JSON.stringify(p.traps.a));
check('Erster Versuch misslingt → gesehen, nicht gelöst, fällig', P.trapResult(p, 'b', false, T0) === 'again' && !P.trapSolved(p, 'b') && P.trapIsDue(p, 'b', T0) && p.traps.b.seen === 1 && p.traps.b.ok === 0);
P.trapResult(p, 'c', true, T0); P.trapResult(p, 'c', true, T0 + DAY);
P.trapDue(p, 'c', T0 + 2 * DAY);
check('In der Partie hineingetappt → sofort fällig, Serie zurück, Zähler bleiben', P.trapIsDue(p, 'c', T0 + 2 * DAY) && p.traps.c.streak === 0 && p.traps.c.seen === 2 && p.traps.c.ok === 2, JSON.stringify(p.traps.c));
P.trapDue(p, 'neu', T0);
check('Hineingetappt ohne Eintrag → Eintrag entsteht und ist fällig', P.trapIsDue(p, 'neu', T0) && p.traps.neu.seen === 0 && !P.trapSolved(p, 'neu'), JSON.stringify(p.traps.neu));
check('Ungültige Kennungen werden nicht gespeichert', P.trapResult(p, '<script>', true, T0) === '' && P.trapResult(p, '', true, T0) === '' && P.trapResult(p, '__proto__', true, T0) === ''
  && (P.trapDue(p, 'A B', T0), true) && Object.keys(p.traps).sort().join(' ') === 'a b c neu', Object.keys(p.traps).join(' '));
const round = P.sanitize(JSON.parse(JSON.stringify(p)));
check('Speichern und Laden erhält den Stand der Fallen', JSON.stringify(round.traps) === JSON.stringify(p.traps), JSON.stringify(round.traps));
check('Aufräumen entfernt Einträge zu Fallen, die es nicht mehr gibt', P.pruneTraps(p, ['a', 'c', 'x']) === 2 && Object.keys(p.traps).sort().join(' ') === 'a c' && P.pruneTraps(p, ['a', 'c']) === 0);

const old = P.sanitize({ v: 1, games: [game(1, 'w', 80)], bank: [{ moves: ['e2e4'], bad: 'e7e5', best: 'c7c5' }], drills: { italienisch: { runs: 2, known: 5, total: 12, best: 50, t: T0 } } });
check('Alter Lernstand ohne Fallen lädt unverändert und bekommt ein leeres Feld', old.games.length === 1 && old.bank.length === 1 && old.drills.italienisch.runs === 2 && JSON.stringify(old.traps) === '{}');
const many = {};
for (let i = 0; i < 400; i++) many['falle-' + i] = { seen: 1, ok: 1, streak: 1, t: T0, due: T0 };
const dirtyTraps = P.sanitize({ traps: {
  gut: { seen: 3, ok: 2, streak: 1, t: T0, due: T0 + DAY },
  'zu-viel': { seen: 2, ok: 50, streak: 99, t: -5, due: 'morgen' },
  krumm: { seen: 2.7, ok: '1', streak: null },
  '<img src=x>': { seen: 1, ok: 1, streak: 1, t: T0, due: T0 }, 'Gross': { seen: 1 }, ['x'.repeat(61)]: { seen: 1 },
  text: 'kaputt', leer: null, liste: [1, 2],
} });
check('Fallen: unbrauchbare Einträge werden verworfen, Werte begrenzt',
  Object.keys(dirtyTraps.traps).sort().join(' ') === 'gut krumm zu-viel'
  && JSON.stringify(dirtyTraps.traps.gut) === JSON.stringify({ seen: 3, ok: 2, streak: 1, t: T0, due: T0 + DAY })
  && dirtyTraps.traps['zu-viel'].ok === 2 && dirtyTraps.traps['zu-viel'].streak === 2 && dirtyTraps.traps['zu-viel'].t === 0 && dirtyTraps.traps['zu-viel'].due === 0
  && Object.values(dirtyTraps.traps.krumm).every((v) => Number.isInteger(v) && v >= 0), JSON.stringify(dirtyTraps.traps));
check('Fallen: Zahl der Einträge ist begrenzt', Object.keys(P.sanitize({ traps: many }).traps).length === 300, String(Object.keys(P.sanitize({ traps: many }).traps).length));
check('Fallen: kein Objekt → leeres Feld', JSON.stringify(P.sanitize({ traps: 'x' }).traps) === '{}' && JSON.stringify(P.sanitize({ traps: [1, 2] }).traps) === '{}' && JSON.stringify(P.sanitize({ traps: null }).traps) === '{}');
check('Fallen: „__proto__“ aus gespeicherten Daten verändert nichts', (() => {
  const evil = P.sanitize(JSON.parse('{"traps":{"__proto__":{"seen":1,"ok":1,"streak":1,"t":1,"due":1},"constructor":{"seen":1}}}'));
  return !Object.keys(evil.traps).includes('__proto__') && ({}).seen === undefined && !P.trapSolved(evil, '__proto__') && !P.trapSolved(P.empty(), 'constructor');
})());

// ---------- Eingelesene Partien (eigene Liste neben dem Partiearchiv) ----------
p = P.empty();
check('Eingelesene Partien: leeres Feld im neuen Lernstand', JSON.stringify(p.imports) === '{"names":[],"list":[]}' && P.importList(p).length === 0 && P.importNames(p).length === 0);
check('… alter Lernstand ohne das Feld lädt unverändert und bekommt es leer', JSON.stringify(old.imports) === '{"names":[],"list":[]}' && old.games.length === 1);
const imp = (i, extra) => Object.assign({ white: 'anna_k84', black: 'Gegner ' + i, date: '2024.11.02', event: 'Live Chess', result: '1-0', term: 'Normal', side: 0, op: 'italienisch', acc: 80 + i, n: 20, mis: 1, bl: 0, part: false,
  moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'].concat(['a2a3', 'h2h3', 'b2b3', 'g2g3', 'c2c3', 'd2d3', 'a2a4', 'h2h4', 'b2b4', 'g2g4', 'c2c4', 'd2d4'][i % 12]).join(' ') }, extra);
const first = P.importAdd(p, imp(0), T0);
check('… Eintrag wird abgelegt und bekommt Kennung und Zeit', !!first && /^[a-z0-9]+$/.test(first.id) && first.t === T0 && first.moves === 'e2e4 e7e5 g1f3 b8c6 a2a3' && P.importList(p).length === 1, JSON.stringify(first));
const again = P.importAdd(p, imp(0, { acc: 55, side: 1, op: 'frei' }), T0 + 5);
check('… dieselbe Partie wird aktualisiert, nicht doppelt geführt', P.importList(p).length === 1 && again.id === first.id && P.importList(p)[0].acc === 55 && P.importList(p)[0].side === 1 && P.importList(p)[0].t === T0 + 5);
for (let i = 1; i < 14; i++) P.importAdd(p, imp(i % 12, { black: 'Gegner ' + i }), T0 + 10 + i);
const il = P.importList(p);
check('… höchstens zehn, die jüngste zuerst', il.length === 10 && il[0].black === 'Gegner 13' && il[9].black === 'Gegner 4' && new Set(il.map((e) => e.id)).size === 10, il.map((e) => e.black).join(','));
check('… das Partiearchiv und die Statistik bleiben davon unberührt', p.games.length === 0 && P.stats(p).n === 0 && p.bank.length === 0);
check('… ohne brauchbare Züge wird nichts abgelegt', P.importAdd(p, imp(0, { moves: 'e2e4 quatsch' }), T0) === null && P.importAdd(p, imp(0, { moves: '' }), T0) === null && P.importAdd(p, null, T0) === null
  && P.importAdd(p, imp(0, { moves: Array(601).fill('e2e4').join(' ') }), T0) === null && P.importList(p).length === 10);
check('… Namen: der zuletzt bestätigte zuerst, ohne Dopplung (Großschreibung egal), höchstens fünf', (() => {
  const q = P.empty();
  for (const nm of ['anna_k84', 'Tim', 'ANNA_K84', 'b', 'c', 'd', 'e']) P.importName(q, nm);
  return JSON.stringify(P.importNames(q)) === '["e","d","c","b","ANNA_K84"]';
})());
check('… Platzhalter und leere Namen werden nicht gemerkt', (() => {
  const q = P.empty();
  return ['?', '???', '', '   ', 'Anonymous', 'NN', 'unknown', null, 42, { a: 1 }].every((nm) => P.importName(q, nm) === false) && P.importNames(q).length === 0;
})());
check('… Namen werden gekürzt und von Steuerzeichen befreit', (() => {
  const q = P.empty();
  P.importName(q, '  Zeile\n\tzwei\u202E\u0000 ' + 'x'.repeat(100));
  const nm = P.importNames(q)[0];
  return nm.length === 40 && nm.startsWith('Zeile zwei x') && !/[\u0000-\u001F\u202E]/.test(nm);
})());
const dirtyImports = P.sanitize({ imports: {
  names: ['anna_k84', 'Anna_K84', 7, null, '', '<img src=x onerror=alert(1)>', 'a'.repeat(200), 'b', 'c', 'd', 'e', 'f'],
  list: [
    imp(1, { id: 'gut1', t: T0 }),
    imp(2, { id: 'Böse Kennung!', t: T0 + 1, white: 'x'.repeat(300), black: '<script>alert(1)</script>', date: 'x'.repeat(99), result: 'gewonnen', side: 'w', op: '<b>', acc: 250, n: -3, mis: 'viele', bl: 1e9, part: 'ja', extra: 'weg' }),
    imp(3, { moves: 'e2e4 e7e5 zz' }), imp(4, { moves: 12 }), imp(5, { op: 123, acc: 'hoch', id: 99, t: T0 + 2 }), null, 'kaputt', [1, 2],
  ].concat(Array.from({ length: 14 }, (_, i) => imp(i % 12, { id: 'voll' + i, t: T0 + 100 + i, black: 'Reihe ' + i }))),
} });
check('… gespeicherte Daten: Namen gesäubert, ohne Dopplung, höchstens fünf', dirtyImports.imports.names.length === 5 && dirtyImports.imports.names[0] === 'anna_k84' && dirtyImports.imports.names[1] === '<img src=x onerror=alert(1)>'
  && dirtyImports.imports.names[2] === 'a'.repeat(40) && dirtyImports.imports.names.every((x) => typeof x === 'string' && x.length <= 40), JSON.stringify(dirtyImports.imports.names));
check('… gespeicherte Daten: Liste auf die letzten zehn begrenzt, kaputte Einträge verworfen', dirtyImports.imports.list.length === 10 && dirtyImports.imports.list[9].black === 'Reihe 13' && dirtyImports.imports.list.every((e) => /^([a-h][1-8][a-h][1-8][qrbn]? ?)+$/.test(e.moves)));
check('… gespeicherte Daten: Felder eines Eintrags werden begrenzt', (() => {
  const one = P.sanitize({ imports: { names: [], list: [imp(2, { id: 'Böse Kennung!', t: T0 + 1, white: 'x'.repeat(300), black: '<script>alert(1)</script>', date: 'x'.repeat(99), result: 'gewonnen', side: 'w', op: '<b>', acc: 250, n: -3, mis: 'viele', bl: 1e9, part: 'ja', extra: 'weg' }),
    imp(5, { op: 123, acc: 'hoch', id: 99, t: T0 + 2 })] } }).imports.list;
  const e = one[0], f = one[1];
  return one.length === 2 && /^[a-z0-9]+$/.test(e.id) && e.white.length === 60 && e.black === '<script>alert(1)</script>' && e.date.length === 20 && e.result === '*' && e.side === 0 && e.op === 'frei' && e.acc === 100 && e.n === 0 && e.mis === 0
    && e.bl === 400 && e.part === false && !('extra' in e) && f.op === 'frei' && f.acc === null && typeof f.id === 'string' && /^[a-z0-9]+$/.test(f.id);
})());
check('… kein Objekt → leeres Feld', ['x', [1, 2], null, 7, { names: 'x', list: 'y' }].every((v) => JSON.stringify(P.sanitize({ imports: v }).imports) === '{"names":[],"list":[]}'));
check('… „__proto__“ aus gespeicherten Daten verändert nichts', (() => {
  const evil = P.sanitize(JSON.parse('{"imports":{"__proto__":{"names":["x"]},"names":{"__proto__":["y"]},"list":[{"__proto__":{"moves":"e2e4"},"moves":"e2e4 e7e5","white":"a","black":"b"}]}}'));
  return evil.imports.names.length === 0 && evil.imports.list.length === 1 && ({}).names === undefined && ({}).moves === undefined;
})());
check('… Löschen vergisst Namen und Liste, sonst nichts', (() => {
  const q = P.empty();
  P.recordGame(q, game(1, 'w', 80)); P.addMistake(q, { moves: ['e2e4', 'e7e5'], side: 0, bad: 'f1a6', best: 'g1f3', op: 'italienisch', q: 'blunder' }, T0);
  P.importName(q, 'anna_k84'); P.importAdd(q, imp(0), T0);
  const had = P.importsClear(q), none = P.importsClear(q);
  return had === true && none === false && P.importList(q).length === 0 && P.importNames(q).length === 0 && q.games.length === 1 && q.bank.length === 1;
})());
check('… übersteht Speichern und Laden unverändert', (() => {
  const q = P.empty();
  P.importName(q, 'Krüger, Sabine'); P.importAdd(q, imp(0, { white: 'Krüger, Sabine', black: 'Öztürk, Deniz', result: '1/2-1/2', part: true }), T0);
  const back = P.sanitize(JSON.parse(JSON.stringify(q)));
  return JSON.stringify(back.imports) === JSON.stringify(q.imports) && back.imports.list[0].white === 'Krüger, Sabine' && back.imports.list[0].result === '1/2-1/2' && back.imports.list[0].part === true;
})());

// ---------- Endspiel-Grundlagen (Fortschritt je Lektion) ----------
check('Endspiel-Grundlagen: leeres Feld im neuen Lernstand', JSON.stringify(P.empty().endgames) === '{}');
check('… alter Lernstand ohne das Feld lädt unverändert und bekommt es leer', (() => {
  const before = { v: 1, games: [game(1, 'w', 80)], bank: [], drills: { italienisch: { runs: 2, known: 9, total: 12, best: 75, t: T0 } } };
  const back = P.sanitize(JSON.parse(JSON.stringify(before)));
  return JSON.stringify(back.endgames) === '{}' && back.games.length === 1 && back.games[0].acc === 80 && back.drills.italienisch.best === 75;
})());
const dirtyEg = P.sanitize({ endgames: {
  rook: { done: 3, best: 86, t: T0, extra: 'weg' }, queen: { done: 99, best: 250, t: -5 }, pawn: { done: 'viele', best: null, t: 'gestern' },
  ladder: 'kaputt', square: null, draw: [1, 2], 'Böse Kennung!': { done: 1, best: 1, t: 1 }, '<script>': { done: 1, best: 1, t: 1 }, neu: { done: 2.4, best: 33.6, t: 1e20 },
} });
check('… gespeicherte Daten: Zahlen in den Grenzen, zusätzliche Felder fallen weg', JSON.stringify(dirtyEg.endgames.rook) === `{"done":3,"best":86,"t":${T0}}`
  && dirtyEg.endgames.queen.done === 20 && dirtyEg.endgames.queen.best === 100 && dirtyEg.endgames.queen.t === 0
  && JSON.stringify(dirtyEg.endgames.pawn) === '{"done":0,"best":0,"t":0}' && JSON.stringify(dirtyEg.endgames.neu) === '{"done":2,"best":34,"t":100000000000000}', JSON.stringify(dirtyEg.endgames));
check('… kaputte Einträge und unzulässige Kennungen werden verworfen', Object.keys(dirtyEg.endgames).sort().join() === 'neu,pawn,queen,rook', Object.keys(dirtyEg.endgames).join());
check('… kein Objekt → leeres Feld', ['x', [1, 2], null, 7].every((v) => JSON.stringify(P.sanitize({ endgames: v }).endgames) === '{}'));
check('… höchstens 24 Lektionen', (() => {
  const many = {};
  for (let i = 0; i < 60; i++) many['lektion' + i] = { done: 1, best: 50, t: T0 };
  return Object.keys(P.sanitize({ endgames: many }).endgames).length === 24;
})());
check('… „__proto__“ aus gespeicherten Daten verändert nichts', (() => {
  const evil = P.sanitize(JSON.parse('{"endgames":{"__proto__":{"done":5},"constructor":{"done":5,"best":5,"t":5},"rook":{"__proto__":{"done":4},"best":70}}}'));
  return ({}).done === undefined && evil.endgames.rook.done === 0 && evil.endgames.rook.best === 70 && !Object.prototype.hasOwnProperty.call(evil.endgames, '__proto__');
})());
check('… zusammen mit endgames.js: nur bekannte Lektionen, Aufgaben in den Grenzen der Lektion, Eintragen eines Ergebnisses', (() => {
  global.SC = global.SC || {};
  for (const f of ['i18n.js', 'chess.js', 'engine.js', 'tablebase.js']) require('../web/js/' + f);
  const E = require('../web/js/endgames.js');
  const q = P.sanitize({ endgames: { rook: { done: 3, best: 86, t: T0 }, queen: { done: 99, best: 250, t: -5 }, neu: { done: 2, best: 30, t: 1 } } });
  q.endgames = E.sanitizeProgress(q.endgames);
  const ex = E.start('rook', 7, { step: 3 });
  q.endgames = E.record(q.endgames, ex, { state: 'solved', movesUsed: ex.optimal }, T0 + 5);
  const failedRun = E.record(JSON.parse(JSON.stringify(q.endgames)), E.start('rook', 8, { step: 4 }), { state: 'failed', movesUsed: 3 }, T0 + 9);
  const back = P.sanitize(JSON.parse(JSON.stringify(q)));
  return Object.keys(q.endgames).sort().join() === 'queen,rook' && q.endgames.queen.done === 5 && q.endgames.queen.best === 100
    && q.endgames.rook.done === 4 && q.endgames.rook.best === 100 && q.endgames.rook.t === T0 + 5
    && failedRun.rook.done === 4 && failedRun.rook.t === T0 + 9
    && JSON.stringify(back.endgames) === JSON.stringify(q.endgames);
})());

console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
process.exit(failed ? 1 : 0);
