// Stellt die zu übersetzenden Texte der Eröffnungsbücher zusammen: je Eröffnung eine Datei i18n/work/<id>.json
// mit Beschreibung (meta) und den Zugkommentaren (items) samt Zugfolge als Kontext. Jeder Kommentar kommt nur einmal vor.
// Außerdem i18n/work/names.json mit allen Eröffnungs-, Varianten- und Schlagwortnamen.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js'), out = path.join(__dirname, '..', 'i18n', 'work');
require(path.join(dir, 'i18n.js')); require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const C = globalThis.SC.Chess, B = globalThis.SC.Book;
fs.mkdirSync(out, { recursive: true });
const seen = new Set(), names = new Set(), tags = new Set();
let total = 0;
for (const o of globalThis.SC_OPENINGS) {
  if (!o.pgn) continue;
  names.add(o.name); (o.tags || []).forEach((t) => tags.add(t));
  const user = o.side === 'b' ? 1 : 0, items = [];
  const pos = new C.Position();
  const tree = B.parseTree(o.pgn);
  const walk = (node, line) => {
    for (const ch of node.children) {
      const m = pos.moveFromSan(ch.san); if (!m) continue;
      const mover = pos.side, ply = line.length;
      const label = (ply % 2 === 0 ? (ply / 2 + 1) + '. ' : '') + ch.san;
      pos.make(m);
      const l2 = line.concat([label]);
      if (ch.name) names.add(ch.name);
      if (ch.comment && !seen.has(ch.comment)) {
        seen.add(ch.comment);
        items.push({ i: items.length, moves: l2.join(' '), by: mover === user ? 'you' : 'opponent', variation: ch.name || undefined, de: ch.comment });
      }
      walk(ch, l2);
      pos.unmake();
    }
  };
  walk(tree, []);
  total += items.length;
  fs.writeFileSync(path.join(out, o.id + '.json'), JSON.stringify({
    id: o.id, name: o.name, youPlay: user === 0 ? 'White' : 'Black',
    meta: { summary: o.summary, idea: o.idea, plans: o.plans || [], watch: o.watch || [] }, items,
  }, null, 1) + '\n');
  console.log(o.id, items.length, 'Kommentare,', JSON.stringify(items).length, 'Zeichen');
}
fs.writeFileSync(path.join(out, 'names.json'), JSON.stringify({ names: Array.from(names), tags: Array.from(tags) }, null, 1) + '\n');
console.log(total, 'Kommentare,', names.size, 'Namen,', tags.size, 'Schlagwörter');
