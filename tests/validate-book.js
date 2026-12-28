// Prüft alle Eröffnungsbäume: jeder Zug muss regelkonform sein, jeder Zug braucht einen Kommentar.
const fs = require('fs');
const path = require('path');
require('../web/js/chess.js');
require('../web/js/book.js');
const dir = path.join(__dirname, '../web/js');
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));

const SC = globalThis.SC;
const list = globalThis.SC_OPENINGS || [];
let failed = 0;
const ids = new Set();
for (const o of list) {
  const problems = [];
  if (ids.has(o.id)) problems.push('doppelte id');
  ids.add(o.id);
  for (const f of ['id', 'name', 'side', 'eco', 'summary', 'idea']) if (!o[f]) problems.push(`Feld „${f}“ fehlt`);
  if (!['w', 'b'].includes(o.side)) problems.push('side muss w oder b sein');
  if (![1, 2, 3].includes(o.level)) problems.push('level muss 1, 2 oder 3 sein');
  for (const f of ['tags', 'plans', 'watch']) if (!Array.isArray(o[f]) || !o[f].length) problems.push(`Liste „${f}“ fehlt`);
  const book = new SC.Book.Book(o);
  problems.push(...book.errors);
  let uncommented = 0;
  for (const entries of book.map.values()) for (const e of entries) if (!e.comment) uncommented++;
  if (uncommented) problems.push(`${uncommented} Züge ohne Kommentar`);
  if (book.mainLine.length < 12) problems.push(`Hauptvariante zu kurz (${book.mainLine.length} Halbzüge)`);
  if (problems.length) failed++;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${o.side} ${o.id.padEnd(22)} ${String(book.nodes).padStart(4)} Züge, Hauptvariante ${book.mainLine.length} Halbzüge, Tiefe ${book.maxDepth}`);
  for (const p of problems) console.log('       - ' + p);
}
console.log(`${list.length} Eröffnungen geprüft.`);
process.exit(failed || !list.length ? 1 : 0);
