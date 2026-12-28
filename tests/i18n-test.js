// Prüft die englische Fassung der Eröffnungsbücher: Vollständigkeit, Aktualität und Übereinstimmung mit dem Original.
// Aufruf: node tests/i18n-test.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const dir = path.join(__dirname, '..', 'web', 'js');
const I = require(path.join(dir, 'i18n.js'));
require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
require(path.join(dir, 'book-en.js'));
const B = globalThis.SC.Book, C = globalThis.SC.Chess, EN = globalThis.SC_OPENINGS_EN, O = globalThis.SC_OPENINGS;
let fail = 0;
const check = (ok, text) => { if (!ok) { fail++; console.log('FAIL ' + text); } };
const report = (name, list) => {
  for (const x of list.slice(0, 8)) console.log('FAIL ' + name + ': ' + x);
  if (list.length > 8) console.log(`     … und ${list.length - 8} weitere`);
  fail += list.length;
  if (!list.length) console.log('ok   ' + name);
};
const PROPER = /Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Löwenthal/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Läufer|Springer|Bauer|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach)\b/;
const german = (s) => GERMAN.test(String(s).replace(PROPER, ''));

// 1. Jeder deutsche Text hat eine englische Fassung
const missC = [], missN = [], missT = [], stale = [];
let comments = 0;
for (const o of O) {
  if (!EN.names[o.name]) missN.push(o.name);
  for (const t of o.tags || []) if (!EN.tags[t]) missT.push(t);
  const m = EN.meta[o.id];
  const src = I.hash([o.summary, o.idea].concat(o.plans || [], o.watch || []).join('\n'));
  if (!m) stale.push(o.id + ': keine Beschreibung'); else if (m.src !== src) stale.push(o.id + ': Beschreibung wurde auf Deutsch geändert, Übersetzung veraltet');
  else if (m.plans.length !== o.plans.length || m.watch.length !== o.watch.length) stale.push(o.id + ': Anzahl der Pläne/Warnungen passt nicht');
  const walk = (n) => {
    for (const ch of n.children) {
      if (ch.name && !EN.names[ch.name]) missN.push(ch.name);
      if (ch.comment) { comments++; if (!EN.comments[I.hash(ch.comment)]) missC.push(`${o.id}: ${ch.comment}`); }
      walk(ch);
    }
  };
  walk(B.parseTree(o.pgn));
}
report(`Alle ${comments} Zugkommentare haben eine englische Fassung`, missC);
report('Alle Eröffnungs- und Variantennamen haben eine englische Fassung', Array.from(new Set(missN)));
report('Alle Schlagwörter haben eine englische Fassung', Array.from(new Set(missT)));
report('Beschreibungen, Pläne und Warnungen sind aktuell', stale);

// 2. Englische Bücher: Texte, Namen und Notation
I.set('en');
const left = [], notation = [];
let entries = 0;
for (const o of O) {
  const lo = I.opening(o), book = B.forOpening(lo);
  for (const s of [lo.name, lo.summary, lo.idea].concat(lo.tags, lo.plans, lo.watch)) if (german(s)) left.push(`${o.id}: ${s}`);
  check(lo.id === o.id && lo.pgn === o.pgn && lo.side === o.side, `${o.id}: Kennung und Züge bleiben gleich`);
  for (const list of book.map.values()) {
    for (const e of list) {
      entries++;
      if (e.comment && german(e.comment)) left.push(`${o.id} ${e.san}: ${e.comment}`);
      if (e.name && german(e.name)) left.push(`${o.id}: Name ${e.name}`);
      if (e.line && german(e.line)) left.push(`${o.id}: Linie ${e.line}`);
      if (e.sanDe !== e.san) notation.push(`${o.id}: ${e.san} wird als ${e.sanDe} angezeigt`);
    }
  }
  if (german(book.intro || '')) left.push(`${o.id}: Einleitung ${book.intro}`);
}
report(`Englische Bücher ohne deutsche Reste (${entries} Buchzüge)`, Array.from(new Set(left)));
report('Englische Notation K Q R B N und O-O', notation);
check(C.sanDe('Nf3') === 'Nf3' && C.sanDe('O-O-O') === 'O-O-O' && C.sanDe('Qxd8+') === 'Qxd8+', 'Englisch: Notation bleibt SAN');

// 3. Zurück auf Deutsch: alles wie vorher
I.set('de');
const it = O.find((o) => o.id === 'italienisch'), bde = B.forOpening(I.opening(it));
check(I.opening(it) === it, 'Deutsch: Eröffnung unverändert');
check(bde.mainLine[2].sanDe === 'Sf3' && /[a-zäöü]/.test(bde.mainLine[2].comment) && german(bde.mainLine.map((m) => m.comment).join(' ')), 'Deutsch: Buch bleibt deutsch (Sf3)');
check(C.sanDe('Nf3') === 'Sf3' && C.sanDe('O-O') === '0-0' && C.sanDe('Qxd8+') === 'Dxd8+', 'Deutsch: Notation K D T L S und 0-0');
I.set('en');
check(B.forOpening(I.opening(it)).mainLine[2].sanDe === 'Nf3' && I.opening(it).name === 'Italian Game', 'Englisch nach Umschalten: Nf3, Italian Game');
I.set('de');
check(I.detect.call(null) === 'de' || I.detect.call(null) === 'en', 'Geräte-Sprache wird erkannt');
if (!fail) console.log('ok   Umschalten zwischen den Sprachen');

// 4. Züge und Felder stimmen mit dem deutschen Original überein
const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'i18n-check.js'), '--all'], { encoding: 'utf8' });
const lines = r.stdout.trim().split('\n');
const checked = Number((/All (\d+) texts/.exec(lines[lines.length - 1]) || [0, 0])[1]);
if (r.status === 0 && checked < comments * 0.8) { fail++; console.log(`FAIL Züge und Felder: nur ${checked} Texte geprüft`); }
else if (r.status !== 0) { fail++; console.log(lines.filter((l) => l.startsWith('FAIL')).slice(0, 12).join('\n')); console.log('FAIL Züge und Felder: ' + lines[lines.length - 1]); }
else console.log('ok   Züge und Felder wie im Original: ' + lines[lines.length - 1]);

console.log(fail ? `${fail} FAIL` : 'Englische Fassung vollständig.');
process.exit(fail ? 1 : 0);
