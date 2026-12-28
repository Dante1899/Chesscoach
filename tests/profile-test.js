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

console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
process.exit(failed ? 1 : 0);
