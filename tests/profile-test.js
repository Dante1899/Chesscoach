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

console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
process.exit(failed ? 1 : 0);
