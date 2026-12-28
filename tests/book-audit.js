// Faktencheck der Eröffnungsbücher: gleicht Aussagen in den Zugkommentaren mit der Stellung auf dem Brett ab.
//   – genannte Figuren („Springer f6“, „Läufer auf c5“) müssen dort stehen (vor oder nach dem Zug)
//   – „greift … an“ / „deckt …“ müssen auf dem Brett stimmen
//   – genannte Züge („Dh4+“, „Sxe4“) müssen in Reichweite sein
//   – Fesselungen müssen existieren; Schlagen, Rochade und Schach dürfen nicht fälschlich behauptet werden
//   – Perspektive: Kommentare zu deinen Zügen sprechen dich an, Kommentare zu Gegnerzügen nennen die Farbe
// Die Prüfungen sind Heuristiken. Bereits von Hand geprüfte Fundstellen stehen in book-audit-reviewed.json;
// jede NEUE Fundstelle lässt den Test fehlschlagen. Aufruf: node tests/book-audit.js [--update] [Eröffnungs-IDs…]
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
require(path.join(dir, 'chess.js')); require(path.join(dir, 'book.js'));
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const C = globalThis.SC.Chess, B = globalThis.SC.Book;
const args = process.argv.slice(2), update = args.includes('--update'), only = args.filter((a) => !a.startsWith('--'));
const reviewedFile = path.join(__dirname, 'book-audit-reviewed.json');
const reviewed = new Set(fs.existsSync(reviewedFile) ? JSON.parse(fs.readFileSync(reviewedFile, 'utf8')) : []);

const TYPES = { 'König': 6, 'Dame': 5, 'Turm': 4, 'Läufer': 3, 'Springer': 2, 'Bauer': 1, 'Bauern': 1 };
const LETTER = { K: 6, D: 5, T: 4, L: 3, S: 2 };
const FEN_OF = { 6: 'K', 5: 'Q', 4: 'R', 3: 'B', 2: 'N', 1: 'P' };
const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 99 };
const SQUARES = []; for (let r = 1; r <= 8; r++) for (const f of 'abcdefgh') SQUARES.push(f + r);
const typeAt = (pos, sq) => pos.board[sq] & 7;
function grid(pos) {
  const g = {};
  pos.fen().split(' ')[0].split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { g['abcdefgh'[f] + (8 - i)] = ch; f++; } } });
  return g;
}
const own = (ch, side) => !!ch && ((ch === ch.toUpperCase()) === (side === 0));
/** Gibt es eine Fesselung (Figur vor wertvollerer Figur oder vor dem König) durch irgendeine Seite? */
function hasPin(pos) {
  const g = grid(pos), dB = [[1, 1], [1, -1], [-1, 1], [-1, -1]], dR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const side of [0, 1]) for (const sq of Object.keys(g)) {
    const t = g[sq].toUpperCase(); if (!own(g[sq], side) || !'BRQ'.includes(t)) continue;
    for (const [df, dr] of (t === 'B' ? dB : t === 'R' ? dR : dB.concat(dR))) {
      let f = sq.charCodeAt(0) - 97 + df, r = +sq[1] + dr, first = null;
      while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
        const c2 = g['abcdefgh'[f] + r];
        if (c2) {
          if (!first) { if (!own(c2, side ^ 1)) break; first = c2; }
          else { if (own(c2, side ^ 1) && VAL[c2.toUpperCase()] >= VAL[first.toUpperCase()] && c2.toUpperCase() !== 'P') return true; break; }
        }
        f += df; r += dr;
      }
    }
  }
  return false;
}
/** Kann eine Figur der Art t das Feld sq in dieser Stellung (für irgendeine Seite) erreichen? */
function reachable(p, t, sq) {
  for (const side of [0, 1]) {
    const q = p.clone();
    if (q.side !== side) { if (q.inCheck()) continue; q.makeNull(); }
    for (const mv of q.gen(false)) if (C.mTo(mv) === sq && (q.board[C.mFrom(mv)] & 7) === t) return true;
  }
  return false;
}

const found = []; const seen = new Set(); let total = 0;
for (const o of globalThis.SC_OPENINGS) {
  if (!o.pgn || (only.length && !only.includes(o.id))) continue;
  const user = o.side === 'b' ? 1 : 0;
  const pos = new C.Position();
  const walk = (node, line) => {
    for (const ch of node.children) {
      const m = pos.moveFromSan(ch.san); if (!m) continue;
      const before = pos.clone(), mover = before.side;
      pos.make(m);
      const l2 = line.concat([ch.san]), text = ch.comment || '', id = pos.key() + '|' + text;
      if (text && !seen.has(id)) {
        seen.add(id); total++;
        const flag = (problem) => found.push({ id: o.id, line: l2.join(' '), text, problem });
        const first = text.split(/(?<=[.!?:])\s/)[0];
        const mine = mover === user, meName = user === 0 ? 'Weiß' : 'Schwarz', oppName = user === 0 ? 'Schwarz' : 'Weiß';
        const moverName = mover === 0 ? 'Weiß' : 'Schwarz';
        let x;
        // genannte Figur auf Feld
        const reA = /(König|Dame|Turm|Läufer|Springer|Bauern|Bauer)s? (?:auf )?([a-h][1-8])(?![1-8\-–])/g;
        while ((x = reA.exec(text))) {
          const t = TYPES[x[1]], sq = C.sqFromName(x[2]);
          if (typeAt(pos, sq) !== t && typeAt(before, sq) !== t) flag(`Figur: „${x[0]}“ steht dort nicht`);
        }
        // Angriff auf ein Feld
        const reB = /greift (?:(?:den|die|das|deinen|deine|dein|seinen|ihn|sofort|direkt|nun|jetzt|auch|gleich|zugleich|zusätzlich|zweimal) )*(?:(?:König|Dame|Turm|Läufer|Springer|Bauern|Bauer|Punkt|Feld) )?(?:auf )?([a-h][1-8]) (?:[a-zäöü ]{0,24})?an\b/g;
        while ((x = reB.exec(text))) {
          const sq = C.sqFromName(x[1]);
          if (!pos.attacked(sq, mover)) flag(`Angriff: „${x[0]}“ – ${x[1]} wird vom Ziehenden nicht angegriffen`);
        }
        // Angriff auf eine Figurenart (erster Satz)
        const reB2 = /greif(?:t|st) (?:(?:den|die|das|deinen|deine|dein|sofort|direkt|nun|jetzt|auch|gleich|zugleich|zusätzlich|wieder|erneut) )*(?:(?:weißen|schwarzen|gegnerischen|ungedeckten|gefesselten) )?(König|Dame|Turm|Läufer|Springer|Bauern)(?! (?:auf )?[a-h][1-8])[^.]{0,30}? an\b/g;
        const g = grid(pos);
        while ((x = reB2.exec(first))) {
          const want = FEN_OF[TYPES[x[1]]];
          const hit = [0, 1].some((side) => SQUARES.some((sq) => g[sq] && g[sq].toUpperCase() === want && own(g[sq], side ^ 1) && pos.attacked(C.sqFromName(sq), side)));
          if (!hit) flag(`Angriff: „${x[0]}“ – keine solche Figur ist angegriffen`);
        }
        // Deckung
        const reC = /deck(?:t|st) (?:(?:den|die|das|deinen|deine|dein|seinen|seine|zugleich|auch|nun|jetzt|zusätzlich|weiter|damit|so|gleich|wieder) )*(?:(König|Dame|Turm|Läufer|Springer|Bauern|Bauer|Punkt|Feld) )?(?:auf )?([a-h][1-8])\b/g;
        while ((x = reC.exec(text))) {
          const sq = C.sqFromName(x[2]);
          if (!pos.attacked(sq, mover) && !pos.attacked(sq, mover ^ 1)) flag(`Deckung: „${x[0]}“ – ${x[2]} ist von niemandem gedeckt`);
        }
        // genannte Figurenzüge
        const reE = /(?<![A-Za-zÄÖÜäöü0-9–\-])([KDTLS])([a-h1-8])?(x)?([a-h][1-8])(?![–\-0-9a-h])/g;
        while ((x = reE.exec(text))) {
          const t = LETTER[x[1]], sq = C.sqFromName(x[4]);
          let ok = reachable(pos, t, sq) || reachable(before, t, sq);
          if (!ok) for (const mv of pos.legal()) { pos.make(mv); ok = reachable(pos, t, sq); pos.unmake(); if (ok) break; }
          if (!ok) flag(`Zug: „${x[0]}“ ist weder jetzt noch nach einem weiteren Zug möglich`);
        }
        // Fesselung im ersten Satz
        if (/fesselt|fesselst/.test(first) && !/(nicht|später|sobald|entfesselt|will|droht)/.test(first) && !hasPin(pos)) flag('Fesselung: keine Fesselung auf dem Brett');
        // Schlagen, Rochade, Schach
        const takes = mine ? /^(Du )?(schlägst|nimmst|tauschst)\b(?! dir| deinem| sich)/ : new RegExp('^' + moverName + ' (schlägt|nimmt|tauscht)\\b(?! sich| dir| deine[mn]?\\b| das Zentrum| das Idealzentrum| d4 fest)');
        if (takes.test(first) && !/x/.test(ch.san) && !/(nicht|später|will|kann)\b/.test(first)) flag('Schlagen: Kommentar spricht vom Schlagen, der Zug schlägt nicht');
        if (/^(Du rochierst|Weiß rochiert|Schwarz rochiert)/.test(first) && !/^O-O/.test(ch.san)) flag('Rochade: behauptet, aber der Zug ist keine');
        if (/^(Schach\b|Mit Schach|Das Schach|Der \w+ gibt Schach|Die Dame gibt Schach)/.test(first) && !pos.inCheck()) flag('Schach: behauptet, aber der Zug gibt keins');
        // Perspektive
        if (mine && new RegExp('^' + meName + ' ').test(first)) flag('Perspektive: Kommentar zu deinem Zug nennt deine Farbe statt „du“');
        if (mine && new RegExp('^' + oppName + ' (entwickelt|schlägt|nimmt|tauscht|zieht|rochiert|stellt|greift|deckt|fesselt)').test(first)) flag('Perspektive: Gegner als Handelnder bei deinem Zug');
        if (!mine && /^Du (?!hast|bist|stehst|musst|kannst|darfst|solltest|bekommst|willst|behältst|bleibst|brauchst)/.test(first)) flag('Perspektive: Kommentar zum Gegnerzug beginnt mit „Du …“');
        if (!mine && new RegExp('^' + meName + ' ').test(first)) flag('Perspektive: Kommentar zum Gegnerzug nennt deine Farbe als Handelnden');
      }
      walk(ch, l2);
      pos.unmake();
    }
  };
  walk(B.parseTree(o.pgn), []);
}
const key = (f) => f.problem.split(':')[0] + '|' + f.text;
if (update) {
  fs.writeFileSync(reviewedFile, JSON.stringify(Array.from(new Set(found.map(key))).sort(), null, 1) + '\n');
  console.log(`${found.length} Fundstellen als geprüft gespeichert.`);
  process.exit(0);
}
const fresh = found.filter((f) => !reviewed.has(key(f)));
for (const f of fresh) console.log(`FAIL ${f.id} | ${f.line}\n     {${f.text}}\n     ! ${f.problem}`);
console.log(`${total} Kommentare geprüft, ${found.length} Fundstellen der Heuristik, davon ${found.length - fresh.length} bereits von Hand geprüft, ${fresh.length} neu.`);
process.exit(fresh.length ? 1 : 0);
