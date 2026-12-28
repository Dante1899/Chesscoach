// Prüft eine englische Übersetzung der Buchtexte gegen das deutsche Original.
// Aufruf: node tools/i18n-check.js <Eröffnungs-ID> [weitere …]   (liest i18n/work/<id>.json und i18n/work/<id>.en.json)
//         node tools/i18n-check.js --all                          (liest die fertigen Dateien i18n/en/<id>.json)
// Geprüft wird: Anzahl, keine leeren Texte, dieselben Züge und Felder wie im Original (Figurenbuchstaben umgerechnet:
// S→N, L→B, T→R, D→Q, 0-0→O-O), keine deutschen Reste, plausible Länge.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'i18n');
const MAP = { S: 'N', L: 'B', T: 'R', D: 'Q', K: 'K' };
const ALLOWED = /Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Löwenthal|Fegatello|Najdorf/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Läufer|Springer|Bauer|Turm|Dame|König|Weiß|Schwarz|Rochade|Fesselung|aber|oder|wird|kann|nach)\b/;
function tokensDe(s) {
  const moves = new Set(), squares = new Set();
  let m;
  const reP = /(?<![A-Za-zÄÖÜäöüß])([KDTLS])([a-h1-8]?)(x?)([a-h][1-8])(?![a-h0-9])/g;
  while ((m = reP.exec(s))) moves.add(MAP[m[1]] + m[2] + m[3] + m[4]);
  const reC = /(?<![A-Za-z])([a-h])x([a-h][1-8])/g;
  while ((m = reC.exec(s))) moves.add(m[1] + 'x' + m[2]);
  if (/0-0-0/.test(s)) moves.add('O-O-O');
  if (/0-0(?!-0)/.test(s)) moves.add('O-O');
  const reS = /(?<![A-Za-z0-9])([a-h][1-8])(?![0-9])/g;
  const flat = s.replace(/[KDTLS](?=[a-h1-8]?x?[a-h][1-8])/g, ' ').replace(/x(?=[a-h][1-8])/g, ' ');
  while ((m = reS.exec(flat))) squares.add(m[1]);
  return { moves, squares };
}
function tokensEn(s) {
  const moves = new Set(), squares = new Set();
  let m;
  const reP = /(?<![A-Za-z])([KQRBN])([a-h1-8]?)(x?)([a-h][1-8])(?![a-h0-9])/g;
  while ((m = reP.exec(s))) moves.add(m[1] + m[2] + m[3] + m[4]);
  const reC = /(?<![A-Za-z])([a-h])x([a-h][1-8])/g;
  while ((m = reC.exec(s))) moves.add(m[1] + 'x' + m[2]);
  if (/O-O-O/.test(s)) moves.add('O-O-O');
  if (/O-O(?!-O)/.test(s)) moves.add('O-O');
  const reS = /(?<![A-Za-z0-9])([a-h][1-8])(?![0-9])/g;
  const flat = s.replace(/[KQRBN](?=[a-h1-8]?x?[a-h][1-8])/g, ' ').replace(/x(?=[a-h][1-8])/g, ' ');
  while ((m = reS.exec(flat))) squares.add(m[1]);
  return { moves, squares };
}
const diff = (a, b) => Array.from(a).filter((x) => !b.has(x));
function checkPair(de, en, where, errs) {
  if (typeof en !== 'string' || !en.trim()) { errs.push(`${where}: leer`); return; }
  const a = tokensDe(de), b = tokensEn(en);
  const mm = diff(a.moves, b.moves), em = diff(b.moves, a.moves), ms = diff(a.squares, b.squares), es = diff(b.squares, a.squares);
  if (mm.length) errs.push(`${where}: move(s) missing in English: ${mm.join(', ')}  | DE: ${de}`);
  if (em.length) errs.push(`${where}: move(s) only in English: ${em.join(', ')}  | DE: ${de}`);
  if (ms.length) errs.push(`${where}: square(s) missing in English: ${ms.join(', ')}  | DE: ${de}`);
  if (es.length) errs.push(`${where}: square(s) only in English: ${es.join(', ')}  | DE: ${de}`);
  if (/(?<![A-Za-z])[SLTD]x?[a-h][1-8]/.test(en) || /0-0/.test(en)) errs.push(`${where}: German notation left in English: ${en}`);
  const g = GERMAN.exec(en.replace(ALLOWED, ''));
  if (g) errs.push(`${where}: German word/umlaut left in English ("${g[0]}"): ${en}`);
  if (en.length < de.length * 0.45 || en.length > de.length * 2.2 + 20) errs.push(`${where}: implausible length (${de.length} → ${en.length})`);
  if (/\s{2,}|^\s|\s$/.test(en)) errs.push(`${where}: stray whitespace`);
}
function pairsOf(id, all) {
  if (all) {
    const f = JSON.parse(fs.readFileSync(path.join(root, 'en', id + '.json'), 'utf8'));
    const out = f.items.map((p, i) => [p.de, p.en, `item ${i}`]);
    for (const k of ['summary', 'idea']) out.push([f.meta[k].de, f.meta[k].en, 'meta.' + k]);
    for (const k of ['plans', 'watch']) f.meta[k].forEach((p, i) => out.push([p.de, p.en, `meta.${k}[${i}]`]));
    return out;
  }
  const src = JSON.parse(fs.readFileSync(path.join(root, 'work', id + '.json'), 'utf8'));
  const enFile = path.join(root, 'work', id + '.en.json');
  if (!fs.existsSync(enFile)) return { error: `missing file ${enFile}` };
  let en; try { en = JSON.parse(fs.readFileSync(enFile, 'utf8')); } catch (e) { return { error: `invalid JSON in ${enFile}: ${e.message}` }; }
  if (!en.meta || !Array.isArray(en.items)) return { error: 'expected { "meta": {...}, "items": [...] }' };
  if (en.items.length !== src.items.length) return { error: `items: expected ${src.items.length} entries, found ${en.items.length}` };
  const out = src.items.map((it, i) => [it.de, en.items[i], `item ${i}`]);
  for (const k of ['summary', 'idea']) out.push([src.meta[k], en.meta[k], 'meta.' + k]);
  for (const k of ['plans', 'watch']) {
    if (!Array.isArray(en.meta[k]) || en.meta[k].length !== src.meta[k].length) return { error: `meta.${k}: expected ${src.meta[k].length} entries` };
    src.meta[k].forEach((p, i) => out.push([p, en.meta[k][i], `meta.${k}[${i}]`]));
  }
  return out;
}
const args = process.argv.slice(2), all = args.includes('--all');
const ids = all ? fs.readdirSync(path.join(root, 'en')).filter((f) => f.endsWith('.json') && f !== 'names.json').map((f) => f.replace(/\.json$/, '')) : args;
let bad = 0, n = 0;
for (const id of ids) {
  const pairs = pairsOf(id, all), errs = [];
  if (pairs.error) { console.log(`FAIL ${id}: ${pairs.error}`); bad++; continue; }
  for (const [de, en, where] of pairs) { n++; checkPair(de, en, where, errs); }
  for (const e of errs) console.log(`FAIL ${id} ${e}`);
  bad += errs.length;
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${id}: ${pairs.length} texts, ${errs.length} problem(s)`);
}
console.log(bad ? `${bad} problem(s)` : `All ${n} texts consistent.`);
process.exit(bad ? 1 : 0);
