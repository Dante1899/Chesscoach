// Baut die englische Fassung der Eröffnungsbücher.
//   node tools/build-i18n.js --import   übernimmt fertige Übersetzungen aus i18n/work/<id>.en.json nach i18n/en/<id>.json
//   node tools/build-i18n.js            erzeugt web/js/book-en.js aus i18n/en/*.json
// i18n/en/<id>.json hält deutschen und englischen Text nebeneinander; das ist die Quelle, die man pflegt.
// Im Programm wird ein Kommentar über die Prüfsumme seines deutschen Textes gefunden: Ändert sich der deutsche Text,
// fehlt die Übersetzung (das Programm zeigt dann den deutschen Text, tests/i18n-test.js meldet die Stelle).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), work = path.join(root, 'i18n', 'work'), enDir = path.join(root, 'i18n', 'en');
const I = require(path.join(root, 'web', 'js', 'i18n.js'));

if (process.argv.includes('--import')) {
  let n = 0;
  for (const f of fs.readdirSync(work).filter((x) => x.endsWith('.en.json'))) {
    const id = f.replace(/\.en\.json$/, '');
    const src = JSON.parse(fs.readFileSync(path.join(work, id + '.json'), 'utf8'));
    const en = JSON.parse(fs.readFileSync(path.join(work, f), 'utf8'));
    if (en.items.length !== src.items.length) throw new Error(`${id}: ${en.items.length} statt ${src.items.length} Einträge`);
    const pair = (de, e) => ({ de, en: e });
    const out = {
      id, name: src.name, youPlay: src.youPlay,
      meta: {
        summary: pair(src.meta.summary, en.meta.summary), idea: pair(src.meta.idea, en.meta.idea),
        plans: src.meta.plans.map((p, i) => pair(p, en.meta.plans[i])), watch: src.meta.watch.map((p, i) => pair(p, en.meta.watch[i])),
      },
      items: src.items.map((it, i) => ({ moves: it.moves, by: it.by, de: it.de, en: en.items[i] })),
    };
    fs.writeFileSync(path.join(enDir, id + '.json'), JSON.stringify(out, null, 1) + '\n');
    n++;
  }
  console.log(n, 'Eröffnungen übernommen.');
}

const names = JSON.parse(fs.readFileSync(path.join(enDir, 'names.json'), 'utf8'));
const data = { names: names.names, tags: names.tags, meta: {}, comments: {} };
const owner = new Map();
let count = 0;
for (const f of fs.readdirSync(enDir).filter((x) => x.endsWith('.json') && x !== 'names.json').sort()) {
  const o = JSON.parse(fs.readFileSync(path.join(enDir, f), 'utf8'));
  data.meta[o.id] = {
    summary: o.meta.summary.en, idea: o.meta.idea.en,
    plans: o.meta.plans.map((p) => p.en), watch: o.meta.watch.map((p) => p.en),
    // Prüfsummen der deutschen Texte, damit der Test veraltete Übersetzungen erkennt
    src: I.hash([o.meta.summary.de, o.meta.idea.de].concat(o.meta.plans.map((p) => p.de), o.meta.watch.map((p) => p.de)).join('\n')),
  };
  for (const it of o.items) {
    const key = I.hash(it.de);
    if (owner.has(key) && owner.get(key) !== it.de) throw new Error(`Gleiche Prüfsumme für zwei Texte: „${it.de}“ und „${owner.get(key)}“`);
    owner.set(key, it.de);
    data.comments[key] = it.en;
    count++;
  }
}
const js = '/* Schachcoach – englische Fassung der Eröffnungsbücher. Erzeugt von tools/build-i18n.js aus i18n/en/*.json – nicht von Hand ändern. */\n'
  + '(function (root) { root.SC_OPENINGS_EN = ' + JSON.stringify(data) + '; })(typeof self !== \'undefined\' ? self : globalThis);\n';
fs.writeFileSync(path.join(root, 'web', 'js', 'book-en.js'), js);
console.log(`book-en.js: ${count} Kommentare, ${Object.keys(data.meta).length} Eröffnungen, ${Object.keys(data.names).length} Namen, ${js.length} Zeichen`);
