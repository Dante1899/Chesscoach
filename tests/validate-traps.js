// Prüft die Fallensammlung (web/js/traps.js) ohne Stockfish: Aufbau, Züge, Buchbezug und Texte in beiden Sprachen –
// auch, ob das Erkennungsmerkmal (sign) zur Aufgabenstellung passt und jeder Merksatz (rule) nur einmal vorkommt.
// Aufruf: node tests/validate-traps.js
// Was hier nicht geprüft wird – ob die Züge wirklich gewinnen oder verlieren –, prüft tests/traps-stockfish.js.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
require(path.join(dir, 'traps.js'));
const C = globalThis.SC.Chess, B = globalThis.SC.Book, O = globalThis.SC_OPENINGS || [], T = globalThis.SC_TRAPS;

const LIMIT = { name: 60, ask: 220, hint: 160, sign: 170, rule: 140, explain: 420 };
const KEYS = {
  punish: ['id', 'openingId', 'side', 'type', 'name', 'line', 'solution', 'ask', 'hint', 'sign', 'rule', 'explain', 'level'],
  avoid: ['id', 'openingId', 'side', 'type', 'name', 'line', 'tempting', 'refute', 'safe', 'ask', 'hint', 'sign', 'rule', 'explain', 'level']
};
// Ab diesem Halbzug darf auch der Lernende das Buch verlassen (vorher nur der Gegner)
const OWN_DEVIATION_FROM = 6;

// ---- Notation in Texten: dieselbe Zerlegung wie tools/i18n-check.js ----
const MAP = { S: 'N', L: 'B', T: 'R', D: 'Q', K: 'K' };
const ALLOWED = /Sämisch|Jänisch|Göring|Maróczy|Gligorić|Réti|Grünfeld|Löwenthal|Fegatello|Najdorf/g;
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Läufer|Springer|Bauer|Turm|Dame|König|Weiß|Schwarz|Rochade|Fesselung|aber|oder|wird|kann|nach)\b/;
function tokens(s, letters, castle) {
  const moves = new Set(), squares = new Set(), marked = [];
  let m;
  const reP = new RegExp('(?<![A-Za-zÄÖÜäöüß])([' + letters + '])([a-h1-8]?)(x?)([a-h][1-8])(?![a-h0-9])([+#]?)', 'g');
  while ((m = reP.exec(s))) { const san = (MAP[m[1]] || m[1]) + m[2] + m[3] + m[4]; moves.add(san); marked.push(san + m[5]); }
  const reC = /(?<![A-Za-z])([a-h])x([a-h][1-8])([+#]?)/g;
  while ((m = reC.exec(s))) { moves.add(m[1] + 'x' + m[2]); marked.push(m[1] + 'x' + m[2] + m[3]); }
  if (s.includes(castle + '-' + castle + '-' + castle)) moves.add('O-O-O');
  if (new RegExp(castle + '-' + castle + '(?!-' + castle + ')').test(s)) moves.add('O-O');
  const flat = s.replace(new RegExp('[' + letters + '](?=[a-h1-8]?x?[a-h][1-8])', 'g'), ' ').replace(/x(?=[a-h][1-8])/g, ' ');
  const reS = /(?<![A-Za-z0-9])([a-h][1-8])(?![0-9])/g;
  while ((m = reS.exec(flat))) squares.add(m[1]);
  return { moves, squares, marked };
}
const tokensDe = (s) => tokens(s, 'KDTLS', '0');
const tokensEn = (s) => tokens(s, 'KQRBN', 'O');
const diff = (a, b) => Array.from(a).filter((x) => !b.has(x));

// ---- Brett ----
/** Spielt UCI-Züge ab der Stellung nach; liefert { ok, sans, at } – at = Index des ersten unzulässigen Zugs. */
function play(pos, ucis, sans, visit) {
  for (let i = 0; i < ucis.length; i++) {
    if (visit) visit(pos);
    const m = typeof ucis[i] === 'string' ? pos.moveFromUci(ucis[i]) : 0;
    if (!m) return i;
    if (sans) sans.push(pos.san(m));
    pos.make(m);
  }
  if (visit) visit(pos);
  return -1;
}
/** Dieselbe Stellung mit der anderen Seite am Zug (für Drohungen, die ein Text nennt); null, wenn das unzulässig wäre. */
function passed(pos) {
  if (pos.inCheck()) return null;
  const f = pos.fen().split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-';
  try { const p = new C.Position(f.join(' ')); return p; } catch (e) { return null; }
}
const strip = (san) => san.replace(/[+#]/g, '');
const isUci = (u) => typeof u === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u);
const isPair = (p) => p && typeof p === 'object' && typeof p.de === 'string' && typeof p.en === 'string' && Object.keys(p).length === 2;

// ---- sign („Woran du die Falle erkennst“): Was der Text über die Aufgabenstellung sagt, muss auf dem Brett stimmen ----
// Erkannt werden feste Muster: „Springer (auf) d4“ / „knight on d4“ / „the e5 pawn“ (die Figur muss dort stehen; mit
// „weiß/schwarz/dein/gegnerisch“ auch in der richtigen Farbe), „kein Springer auf f6“ / „no knight on f6“ (dort darf
// keiner stehen), „ungedeckter Turm a1“ / „Turm a1 ist ungedeckt“ (keine eigene Figur deckt das Feld) und
// „offene e-Linie“ / „e-Linie ist offen“ (kein Bauer auf der Linie). Alles andere – Fesselungen, Drohungen, was nach
// einem Zug wäre – prüft das nicht. Löst eine Formulierung zu Unrecht aus, wird der Text umgestellt, nicht die Prüfung.
const PIECE_OF = {
  springer: 2, springers: 2, läufer: 3, läufers: 3, turm: 4, turms: 4, turmes: 4, türme: 4, türmen: 4,
  dame: 5, damen: 5, könig: 6, königs: 6, bauer: 1, bauern: 1,
  pawn: 1, pawns: 1, knight: 2, knights: 2, bishop: 3, bishops: 3, rook: 4, rooks: 4, queen: 5, queens: 5, king: 6, kings: 6
};
const PIECE_NAME = { de: ['', 'Bauer', 'Springer', 'Läufer', 'Turm', 'Dame', 'König'] };
const SIDE_NAME = ['weiß', 'schwarz'];
const WORDS = { de: '[A-Za-zÄÖÜäöüß]+', en: "[A-Za-z']+" };
const NO_LETTER = { de: '(?<![A-Za-zÄÖÜäöüß])', en: "(?<![A-Za-z'])" };
const PRED = {
  de: '(?<pred>\\s+(?:ist|sind|steht|stehen|bleibt)(?:\\s+[a-zäöüß]+)?\\s+(?:ungedeckt|ungeschützt)(?![a-zäöüß]))?',
  en: '(?<pred>\\s+(?:is|are|stands|stand)(?:\\s+[a-z]+)?\\s+(?:undefended|unprotected)(?![a-z]))?'
};
const pre = (l) => `${NO_LETTER[l]}(?<pre>(?:${WORDS[l]}\\s+){0,2})`;
const RE_PIECE = {
  de: [new RegExp(`${pre('de')}(?<piece>Springers?|Läufers?|Turm(?:e?s)?|Türmen?|Damen?|Königs?|Bauern?)\\s+(?:auf\\s+)?(?<sq>[a-h][1-8])(?![a-h0-9])${PRED.de}`, 'g')],
  en: [new RegExp(`${pre('en')}(?<piece>pawn|knight|bishop|rook|queen|king)s?\\s+on\\s+(?<sq>[a-h][1-8])(?![a-h0-9])${PRED.en}`, 'gi'),
    new RegExp(`${pre('en')}(?<![A-Za-z0-9])(?<sq>[a-h][1-8])\\s+(?<piece>pawn|knight|bishop|rook|queen|king)s?(?![A-Za-z])${PRED.en}`, 'gi')]
};
const RE_OPEN_FILE = {
  de: /(?<![A-Za-zÄÖÜäöüß])offene[nrms]?\s+([a-h])-Linie|(?<![A-Za-z])([a-h])-Linie\s+(?:ist|steht|bleibt)\s+(?:[a-zäöüß]+\s+)?offen(?![a-zäöüß])/g,
  en: /(?<![A-Za-z-])open\s+([a-h])-file|(?<![A-Za-z])([a-h])-file\s+(?:is|stands|stays)\s+(?:[a-z]+\s+)?open(?![a-z])/gi
};
const SIDE_WORD = {
  de: (w) => (/^wei(ß|ss)e[rnms]?$/.test(w) ? 0 : /^schwarze[rnms]?$/.test(w) ? 1 : /^(dein(e[rnms]?)?|eigene[rnms]?)$/.test(w) ? 'own' : /^gegnerische[rnms]?$/.test(w) ? 'opp' : null),
  en: (w) => (/^white('s)?$/.test(w) ? 0 : /^black('s)?$/.test(w) ? 1 : /^(your|own)$/.test(w) ? 'own' : /^(enemy|opponent's)$/.test(w) ? 'opp' : null)
};
const NEGATION = {
  de: (ws) => ws.some((w) => /^kein(e[rnms]?)?$/.test(w)) || (ws.includes('ohne') && !ws.some((w) => /^(den|die|das|dem|der)$/.test(w))),
  en: (ws) => ws.includes('no') || (ws.includes('without') && !ws.includes('the'))
};
const UNDEFENDED = { de: /^unge(deckte|schützte)[rnms]?$/, en: /^(undefended|unprotected)$/ };
/** Feldnamen, die es nicht gibt („i4“, „e9“). */
function badSquares(s) {
  const out = [], re = /(?<![A-Za-z0-9ÄÖÜäöüß])([a-z])([0-9])(?![0-9A-Za-zÄÖÜäöüß])/g;
  let m;
  while ((m = re.exec(s))) if (!/^[a-h][1-8]$/.test(m[1] + m[2])) out.push(m[0]);
  return out;
}
/** Prüft die erkannten Aussagen von sign gegen die Aufgabenstellung; mine = Farbe des Lernenden (0 Weiß, 1 Schwarz). */
function signFacts(s, l, pos, mine) {
  const out = [];
  for (const re of RE_PIECE[l]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s))) {
      const g = m.groups, words = g.pre.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const type = PIECE_OF[g.piece.toLowerCase()], sq = g.sq.toLowerCase(), on = pos.board[C.sqFromName(sq)];
      let side = null;
      for (const w of words) { const c = SIDE_WORD[l](w); if (c !== null) side = c === 'own' ? mine : c === 'opp' ? mine ^ 1 : c; }
      const what = PIECE_NAME.de[type] + (side === null ? '' : ', ' + SIDE_NAME[side]);
      const there = (on & 7) === type && (side === null || (on >> 3) === side);
      const quote = `„${m[0].trim()}“`;
      if (NEGATION[l](words)) {
        if (there) out.push(`${quote}: auf ${sq} steht in der Aufgabe doch ein solcher Stein (${what})`);
        continue;
      }
      if (!there) { out.push(`${quote}: auf ${sq} steht in der Aufgabe kein solcher Stein (${what})`); continue; }
      if (g.pred || words.some((w) => UNDEFENDED[l].test(w))) {
        const by = pos.attackers(C.sqFromName(sq), on >> 3).map(C.sqName);
        if (by.length) out.push(`${quote}: ${sq} ist nicht ungedeckt (gedeckt von ${by.join(', ')})`);
      }
    }
  }
  const re = RE_OPEN_FILE[l];
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(s))) {
    const f = (m[1] || m[2]).toLowerCase(), pawns = [];
    for (let r = 1; r <= 8; r++) if ((pos.board[C.sqFromName(f + r)] & 7) === C.PAWN) pawns.push(f + r);
    if (pawns.length) out.push(`„${m[0]}“: die ${f}-Linie ist in der Aufgabe nicht offen (Bauern auf ${pawns.join(', ')})`);
  }
  return out;
}

let failed = 0;
const rules = { de: new Map(), en: new Map() };     // Merksatz → id der Falle, die ihn zuerst verwendet
const ids = new Set(), perOpening = new Map(O.map((o) => [o.id, { punish: 0, avoid: 0 }]));
const typeCount = { punish: 0, avoid: 0 };
if (!Array.isArray(T) || !T.length) { console.log('FAIL SC_TRAPS fehlt oder ist leer'); process.exit(1); }

for (const t of T) {
  const p = [];                                   // Probleme dieser Falle
  const id = t && typeof t.id === 'string' ? t.id : '(ohne id)';
  const op = O.find((o) => o.id === (t && t.openingId));
  let info = '';
  check: {
    if (!t || typeof t !== 'object') { p.push('kein Objekt'); break check; }
    if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(id)) p.push('id muss aus Kleinbuchstaben, Ziffern und Bindestrichen bestehen');
    if (ids.has(id)) p.push('doppelte id');
    ids.add(id);
    if (!op) { p.push(`unbekannte openingId „${t.openingId}“`); break check; }
    if (!id.startsWith(op.id + '-')) p.push('id muss mit der openingId beginnen');
    if (t.side !== op.side) p.push(`side „${t.side}“ passt nicht zur Eröffnung (${op.side})`);
    if (t.type !== 'punish' && t.type !== 'avoid') { p.push('type muss punish oder avoid sein'); break check; }
    if (![1, 2, 3].includes(t.level)) p.push('level muss 1, 2 oder 3 sein');
    const extra = Object.keys(t).filter((k) => !KEYS[t.type].includes(k)), missing = KEYS[t.type].filter((k) => !(k in t));
    if (extra.length) p.push('unerwartete Felder: ' + extra.join(', '));
    if (missing.length) { p.push('fehlende Felder: ' + missing.join(', ')); break check; }

    // Texte: beide Sprachen, Länge, dieselben Züge und Felder
    for (const k of ['name', 'ask', 'hint', 'sign', 'rule', 'explain']) {
      if (!isPair(t[k])) { p.push(`${k}: erwartet { de, en }`); continue; }
      for (const l of ['de', 'en']) {
        const s = t[k][l];
        if (!s.trim()) p.push(`${k}.${l} ist leer`);
        if (s.length > LIMIT[k]) p.push(`${k}.${l} ist zu lang (${s.length} > ${LIMIT[k]})`);
        if (/\s{2,}|^\s|\s$/.test(s)) p.push(`${k}.${l}: überflüssige Leerzeichen`);
        if (k !== 'sign' && k !== 'rule') continue;
        // Erkennungsmerkmal und Merksatz: je genau ein Satz, echte Felder; der Merksatz ohne Züge und nur einmal vergeben
        if (/[\r\n]/.test(s)) p.push(`${k}.${l}: kein Zeilenumbruch erlaubt`);
        if (!/[.!]$/.test(s)) p.push(`${k}.${l} muss mit Punkt oder Ausrufezeichen enden`);
        if (/[.!?]\s/.test(s)) p.push(`${k}.${l}: nur ein Satz erlaubt`);
        for (const b of badSquares(s)) p.push(`${k}.${l}: „${b}“ ist kein Feld`);
        if (k !== 'rule') continue;
        if ((l === 'de' ? tokensDe(s) : tokensEn(s)).moves.size || /(?<![A-Za-z\d])\d+\s*(?:\.|…)/.test(s)) p.push(`rule.${l}: ein Merksatz nennt keine Züge und keine Zugnummern`);
        const same = rules[l].get(s.trim().toLowerCase());
        if (same) p.push(`rule.${l} ist wortgleich mit dem Merksatz von ${same}`);
        else rules[l].set(s.trim().toLowerCase(), id);
      }
      const de = t[k].de, en = t[k].en, a = tokensDe(de), b = tokensEn(en);
      const mm = diff(a.moves, b.moves), em = diff(b.moves, a.moves), ms = diff(a.squares, b.squares), es = diff(b.squares, a.squares);
      if (mm.length) p.push(`${k}: Züge fehlen im Englischen: ${mm.join(', ')}`);
      if (em.length) p.push(`${k}: Züge nur im Englischen: ${em.join(', ')}`);
      if (ms.length) p.push(`${k}: Felder fehlen im Englischen: ${ms.join(', ')}`);
      if (es.length) p.push(`${k}: Felder nur im Englischen: ${es.join(', ')}`);
      if (/(?<![A-Za-z])[SLTD]x?[a-h][1-8]/.test(en) || /0-0/.test(en)) p.push(`${k}.en: deutsche Notation`);
      if (/(?<![A-Za-zÄÖÜäöüß])[NBRQ][a-h1-8]?x?[a-h][1-8]/.test(de) || /O-O/.test(de)) p.push(`${k}.de: englische Notation`);
      const g = GERMAN.exec(en.replace(ALLOWED, ''));
      if (g) p.push(`${k}.en: deutscher Rest („${g[0]}“)`);
      if (k !== 'name' && (en.length < de.length * 0.45 || en.length > de.length * 2.2 + 20)) p.push(`${k}: Längen passen nicht zusammen (${de.length} → ${en.length})`);
      if (/\bSie\b|\bIhnen\b|\bIhr\b/.test(de)) p.push(`${k}.de: Du-Form verwenden`);
      if (/"/.test(de + en)) p.push(`${k}: typografische Anführungszeichen verwenden`);
    }

    // Zugfolge bis zur Aufgabenstellung
    if (!Array.isArray(t.line) || t.line.length < 2 || !t.line.every(isUci)) { p.push('line: erwartet UCI-Züge'); break check; }
    const pos = new C.Position(), book = B.forOpening(op), mine = op.side === 'b' ? 1 : 0;
    const known = new Set(), marks = [];           // Züge, die in der Aufgabe vorkommen oder möglich sind (ohne +/#)
    const note = (q) => {
      for (const r of [q, passed(q)]) {
        if (!r) continue;
        for (const m of r.legal()) {
          const san = r.san(m); known.add(strip(san));
          // dieselbe Schreibweise ohne Zusatz für Ausgangslinie/-reihe (so nennt man den Zug im Fließtext)
          known.add(strip(san).replace(/^([KQRBN])[a-h1-8](x?[a-h][1-8])$/, '$1$2'));
          if (/[+#]$/.test(san)) marks.push(san);
        }
      }
    };
    let bookPlies = 0, off = false;
    for (let i = 0; i < t.line.length; i++) {
      note(pos);
      const m = pos.moveFromUci(t.line[i]);
      if (!m) { p.push(`line: unzulässiger Zug ${t.line[i]} (Halbzug ${i + 1})`); break check; }
      if (!off) {
        if (book.find(pos, t.line[i])) bookPlies++;
        else {
          off = true;
          if (i < 2) p.push('line: die ersten Züge müssen Buchzüge der Eröffnung sein');
          else if (pos.side === mine && i < OWN_DEVIATION_FROM) p.push(`line: der Lernende verlässt das Buch zu früh (${pos.san(m)} im Halbzug ${i + 1})`);
        }
      }
      pos.make(m);
    }
    if (pos.side !== mine) p.push('nach line muss der Lernende am Zug sein');
    if (!pos.legal().length) p.push('nach line ist die Partie schon zu Ende');
    info = `${String(t.line.length).padStart(2)} Halbzüge, ${String(bookPlies).padStart(2)} im Buch`;
    const fen = pos.fen();
    const sans = { first: '', tempting: '', safe: [] };
    if (isPair(t.sign)) for (const l of ['de', 'en']) for (const x of signFacts(t.sign[l], l, pos, mine)) p.push(`sign.${l}: ${x}`);

    if (t.type === 'punish') {
      if (!Array.isArray(t.solution) || !t.solution.length || t.solution.length > 7 || !t.solution.every(isUci)) { p.push('solution: erwartet 1–7 UCI-Züge'); break check; }
      const q = new C.Position(fen), s = [];
      const bad = play(q, t.solution, s, note);
      if (bad >= 0) { p.push(`solution: unzulässiger Zug ${t.solution[bad]} (Zug ${bad + 1})`); break check; }
      if (t.solution.length < 2 && !/#$/.test(s[0])) p.push('solution: mindestens zwei Halbzüge, außer bei Matt in einem Zug');
      if (t.solution.length % 2 === 0 && !/#$/.test(s[s.length - 1])) p.push('solution: muss mit einem Zug des Lernenden enden');
      sans.first = s[0];
    } else {
      if (!isUci(t.tempting)) { p.push('tempting: erwartet einen UCI-Zug'); break check; }
      if (!Array.isArray(t.refute) || !t.refute.length || t.refute.length > 7 || !t.refute.every(isUci)) { p.push('refute: erwartet 1–7 UCI-Züge'); break check; }
      if (!Array.isArray(t.safe) || !t.safe.length || t.safe.length > 3 || !t.safe.every(isUci)) { p.push('safe: erwartet 1–3 UCI-Züge'); break check; }
      const q = new C.Position(fen), s = [];
      const bad = play(q, [t.tempting].concat(t.refute), s, note);
      if (bad === 0) { p.push(`tempting: unzulässiger Zug ${t.tempting}`); break check; }
      if (bad > 0) { p.push(`refute: unzulässiger Zug ${t.refute[bad - 1]} (Zug ${bad})`); break check; }
      if (t.refute.length % 2 === 0 && !/#$/.test(s[s.length - 1])) p.push('refute: muss mit einem Zug des Gegners enden');
      sans.tempting = s[0];
      if (new Set(t.safe).size !== t.safe.length) p.push('safe: doppelte Züge');
      if (t.safe.includes(t.tempting)) p.push('tempting darf nicht in safe stehen');
      for (const u of t.safe) {
        const r = new C.Position(fen), m = r.moveFromUci(u);
        if (!m) { p.push(`safe: unzulässiger Zug ${u}`); continue; }
        sans.safe.push(r.san(m)); r.make(m); note(r);
      }
    }

    // Die Aufgabe darf die Lösung nicht verraten
    const said = (text, lang, san) => (lang === 'de' ? tokensDe(text) : tokensEn(text)).moves.has(strip(san));
    for (const l of ['de', 'en']) {
      if (!isPair(t.ask) || !isPair(t.hint)) break;
      if (t.type === 'punish') {
        if (said(t.ask[l], l, sans.first)) p.push(`ask.${l} verrät den Lösungszug`);
        if (said(t.hint[l], l, sans.first)) p.push(`hint.${l} verrät den Lösungszug`);
      } else {
        for (const s of sans.safe) if (said(t.ask[l], l, s)) p.push(`ask.${l} verrät einen richtigen Zug`);
        if (said(t.ask[l], l, sans.tempting)) p.push(`ask.${l} nennt den verlockenden Zug`);
      }
    }

    // Züge, die die Texte nennen, müssen in der Aufgabe vorkommen oder dort möglich sein; „+“ und „#“ müssen stimmen
    for (const k of ['ask', 'hint', 'sign', 'rule', 'explain']) {
      if (!isPair(t[k])) continue;
      const tok = tokensDe(t[k].de);
      for (const mv of tok.moves) if (mv !== 'O-O' && mv !== 'O-O-O' && !known.has(mv)) p.push(`${k}: der Zug ${mv} kommt in der Aufgabe nicht vor`);
      for (const mk of tok.marked) {
        if (!/[+#]$/.test(mk) || !known.has(strip(mk))) continue;
        const sign = mk.slice(-1), base = strip(mk);
        const hit = marks.some((s) => (strip(s) === base || strip(s).replace(/^([KQRBN])[a-h1-8](x?[a-h][1-8])$/, '$1$2') === base) && (sign === '#' ? s.endsWith('#') : true));
        if (!hit) p.push(`${k}: ${mk} ist in der Aufgabe ${sign === '#' ? 'kein Matt' : 'kein Schach'}`);
      }
    }
    perOpening.get(op.id)[t.type]++; typeCount[t.type]++;
  }
  if (p.length) failed++;
  console.log(`${p.length ? 'FAIL' : 'ok  '} ${id.padEnd(40)} ${(t && t.type || '').padEnd(6)} ${info}`);
  for (const x of p) console.log('       - ' + x);
}

console.log('');
for (const o of O) {
  const c = perOpening.get(o.id), n = c.punish + c.avoid, ok = n >= 2;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${o.side} ${o.id.padEnd(24)} ${n} Fallen (${c.punish} bestrafen, ${c.avoid} vermeiden)${ok ? '' : ' – mindestens 2 nötig'}`);
}
if (!typeCount.punish || !typeCount.avoid) { failed++; console.log('FAIL beide Aufgabenarten müssen vorkommen'); }
console.log(failed ? `${failed} Problem(e) in ${T.length} Fallen.` : `${T.length} Fallen geprüft (${typeCount.punish} bestrafen, ${typeCount.avoid} vermeiden), ${O.length} Eröffnungen abgedeckt.`);
process.exit(failed ? 1 : 0);
