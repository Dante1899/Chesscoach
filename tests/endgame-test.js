// Prüft die Endspiel-Grundlagen: die Tabellen (Dame, Turm, Bauer gegen König) und die Lektionen darauf.
//   node tests/endgame-test.js              schnelle Fassung mit festen Erwartungswerten (gehört in die normale Testreihe)
//   node tests/endgame-test.js --stockfish  zusätzlich der Abgleich mit Stockfish (/usr/games/stockfish), dauert einige Minuten
//   SC_STOCKFISH=1 node tests/endgame-test.js   dasselbe über die Umgebung
const fs = require('fs'), path = require('path'), vm = require('vm');
const I18n = require('../web/js/i18n.js');
require('../web/js/chess.js');
const E = require('../web/js/engine.js');
const TB = require('../web/js/tablebase.js');
const G = require('../web/js/endgames.js');
const SC = globalThis.SC, C = SC.Chess;
const WITH_SF = process.argv.includes('--stockfish') || process.env.SC_STOCKFISH === '1';
const SF_PATH = process.env.SC_STOCKFISH_PATH || '/usr/games/stockfish';

let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function rngOf(seed) {
  let s = seed | 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Kurzschrift → FEN: fen('Kd4 Pe4 ke7 w'). */
function fen(text) {
  const parts = text.split(' '), b = {};
  for (const p of parts.slice(0, -1)) b[p.slice(1)] = p[0];
  let f = '';
  for (let r = 8; r >= 1; r--) {
    let e = 0;
    for (const c of 'abcdefgh') { const x = b[c + r]; if (!x) e++; else { if (e) f += e; e = 0; f += x; } }
    if (e) f += e;
    if (r > 1) f += '/';
  }
  return `${f} ${parts[parts.length - 1]} - - 0 1`;
}
/** Zufällige zulässige Stellung K + Figur gegen K, beide Farben und beide Zugrechte. */
function randomFen(kind, rnd, withMoves) {
  for (;;) {
    const wk = (rnd() * 64) | 0, bk = (rnd() * 64) | 0, x = (rnd() * 64) | 0;
    if (wk === bk || wk === x || bk === x) continue;
    if (kind === 'KPK' && ((x >> 3) === 0 || (x >> 3) === 7)) continue;
    if (Math.abs((wk & 7) - (bk & 7)) <= 1 && Math.abs((wk >> 3) - (bk >> 3)) <= 1) continue;
    const sq = (i) => 'abcdefgh'[i & 7] + ((i >> 3) + 1);
    const strongBlack = rnd() < 0.5, ch = kind[1];
    const text = `${strongBlack ? 'k' : 'K'}${sq(wk)} ${strongBlack ? ch.toLowerCase() : ch}${sq(x)} ${strongBlack ? 'K' : 'k'}${sq(bk)} ${rnd() < 0.5 ? 'w' : 'b'}`;
    const f = fen(text), pos = new C.Position(f);
    pos.side ^= 1; const illegal = pos.inCheck(); pos.side ^= 1;
    if (illegal || (withMoves && !pos.legal().length)) continue;
    return f;
  }
}

// ---------- 1. Tabellen: Rechenzeit, Größe, feste Kennzahlen ----------

TB.release();
const mem0 = process.memoryUsage().arrayBuffers;
const gen = TB.KINDS.map((k) => TB.generate(k));
const memTables = process.memoryUsage().arrayBuffers - mem0;
console.log('     Tabellen: ' + gen.map((g) => `${g.kind} ${g.ms} ms, ${(g.bytes / 1024) | 0} KB`).join(' · ') + ` · Speicher gesamt ${(memTables / 1024) | 0} KB`);
check('Jede Tabelle ist in unter 1,5 s berechnet', gen.every((g) => g.ms < 1500), gen.map((g) => g.ms + ' ms').join(', '));
check('Jede Tabelle belegt 512 KB (ein Byte je Stellung)', gen.every((g) => g.bytes === 524288) && TB.ready() && TB.ready('KQK'));
check('Längster Gewinnweg: Dame 10 Züge, Turm 16 Züge, Bauer 19 Züge bis zur Umwandlung',
  same(gen.map((g) => g.maxPlies), [20, 32, 38]), JSON.stringify(gen.map((g) => g.maxPlies)));

function census(kind) {
  const out = { win: [0, 0], draw: [0, 0], sum: 0 };
  for (let stm = 0; stm < 2; stm++) {
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let x = 0; x < 64; x++) {
      const v = TB.value(kind, stm === 0, wk, bk, x);
      if (v === TB.ILLEGAL) continue;
      if (v) { out.win[stm]++; out.sum += v; } else out.draw[stm]++;
    }
  }
  return out;
}
const CENSUS = {
  KQK: { win: [144508, 200896], draw: [0, 23048], sum: 4392544 },
  KRK: { win: [175168, 201700], draw: [0, 22244], sum: 8297692 },
  KPK: { win: [124960, 97604], draw: [38368, 70420], sum: 1805876 },
};
for (const k of TB.KINDS) {
  const c = census(k);
  check(`${k}: Anzahl der Gewinn- und Remisstellungen wie festgehalten`, same(c, CENSUS[k]), JSON.stringify(c));
}

// ---------- 2. Tabellen gegen den Zuggenerator: jede Stellung folgt aus ihren Nachfolgern ----------

for (const kind of TB.KINDS) {
  const rnd = rngOf(kind.charCodeAt(1) * 977);
  let bad = 0, n = 0, example = '';
  for (let i = 0; i < 4000; i++) {
    const f = randomFen(kind, rnd, false);
    const pos = new C.Position(f), pr = TB.probe(pos), legal = pos.legal();
    n++;
    let ok = !!pr;
    if (ok && !legal.length) ok = pos.inCheck() ? pr.result === 'loss' && pr.plies === 0 : pr.result === 'draw';
    else if (ok) {
      // der beste Nachfolger bestimmt den Wert (bei Umwandlungen zählt KPK bis zur Umwandlung)
      const top = pr.moves.find((m) => m.uci === pr.best[0]);
      ok = top && top.result === pr.result && (pr.result === 'draw' || top.plies === pr.plies)
        && pr.moves.every((m) => (pr.result === 'win' ? (m.result !== 'win' || m.plies >= pr.plies)
          : pr.result === 'draw' ? m.result !== 'win' : m.result === 'loss' && m.plies <= pr.plies));
    }
    if (!ok) { bad++; example = example || f; }
  }
  check(`${kind}: ${n} Zufallsstellungen stimmen mit ihren Nachfolgestellungen überein`, bad === 0, bad ? `${bad} Abweichungen, z. B. ${example}` : '');
}

// ---------- 3. Bekannte Theoriestellungen ----------

const P = (text) => TB.probe(fen(text));
const res = (text) => { const r = P(text); return r.result + (r.result === 'draw' ? '' : ' ' + (r.dtc !== undefined ? r.dtc : r.dtm)); };
const theory = [
  ['Opposition: Ke3/Be2 gegen Ke5, Weiß am Zug – remis', 'Ke3 Pe2 ke5 w', 'draw'],
  ['Opposition: dieselbe Stellung, Schwarz am Zug – Weiß gewinnt', 'Ke3 Pe2 ke5 b', 'loss 12'],
  ['König auf der sechsten Reihe vor dem Bauern gewinnt mit Anzug', 'Ke6 Pe5 ke8 w', 'win 5'],
  ['König auf der sechsten Reihe vor dem Bauern gewinnt auch ohne Anzug', 'Ke6 Pe5 ke8 b', 'loss 4'],
  ['Schlüsselfeld: Kd4 nimmt mit Ke5 die Opposition und gewinnt', 'Kd4 Pe4 ke7 w', 'win 7'],
  ['Kein Schlüsselfeld: Ke5/Be4 gegen Ke7 mit Anzug ist remis', 'Ke5 Pe4 ke7 w', 'draw'],
  ['Bauer auf der sechsten, König daneben: mit Anzug gewonnen (e7 ohne Schach)', 'Kd6 Pe6 ke8 w', 'win 3'],
  ['Bauer auf der sechsten, König daneben: ohne Anzug remis (Kd8)', 'Kd6 Pe6 ke8 b', 'draw'],
  ['Gerade zurück: Ke5/Be6 gegen Ke7 ist remis', 'Ke5 Pe6 ke7 b', 'draw'],
  ['Randbauer: König in der Ecke hält remis', 'Kb6 Pa6 ka8 w', 'draw'],
  ['Randbauer: auch der König auf der sechsten Reihe gewinnt nicht', 'Kb6 Pa5 kb8 w', 'draw'],
  ['Randbauer: der eingesperrte Angreifer (Ka7/Ba6 gegen Kc7) kommt nicht heraus', 'Ka7 Pa6 kc7 b', 'draw'],
  ['Randbauer: Verteidiger abgeschnitten – gewonnen', 'Kb7 Pa5 kd6 b', 'loss 3'],
  ['Quadratregel: Ba4, König f4 außerhalb, Weiß am Zug – der Bauer läuft durch', 'Kh1 Pa4 kf4 w', 'win 4'],
  ['Quadratregel: dieselbe Stellung, Schwarz am Zug – der König tritt ins Quadrat', 'Kh1 Pa4 kf4 b', 'draw'],
  ['Quadratregel vom Startfeld: der Doppelschritt zählt (Ba2, König g3)', 'Kh1 Pa2 kg3 w', 'win 5'],
  ['Quadratregel vom Startfeld: König f3 steht im Quadrat', 'Kh1 Pa2 kf3 w', 'draw'],
  ['Unterverwandlung: Kf6/Bf7 gegen Kh7 gewinnt in einem Zug', 'Kf6 Pf7 kh7 w', 'win 1'],
  ['Längster Weg zur Umwandlung: 19 Züge', 'Ka2 Pg2 kb5 w', 'win 19'],
  ['Farben vertauscht: schwarzer Bauer e2, Weiß am Zug verliert', 'kf3 pe2 Ke1 w', 'loss 2'],
  ['Farben vertauscht: Weiß ist patt', 'ke3 pe2 Ke1 w', 'draw'],
  ['Dame: Matt in einem Zug', 'Kf6 Qa1 kh8 w', 'win 2'],
  ['Dame: Patt ist remis', 'Ka1 Qf7 kh8 b', 'draw'],
  ['Dame: längstes Matt dauert 10 Züge', 'Ka1 Qb2 kf5 w', 'win 10'],
  ['Turm: Matt in einem Zug', 'Kb6 Rh1 ka8 w', 'win 1'],
  ['Turm: längste Verteidigung dauert 16 Züge', 'Ka1 Rb2 kc3 b', 'loss 16'],
  ['Turm: ungedeckt angegriffen und Schwarz am Zug – remis', 'Ka1 Rd4 kd5 b', 'draw'],
];
for (const [name, pos, want] of theory) check(name, res(pos) === want, `${pos}: ${res(pos)}`);
{
  const r = P('Kf6 Pf7 kh7 w'), q = r.moves.find((m) => m.uci === 'f7f8q'), n = r.moves.find((m) => m.uci === 'f7f8n');
  check('Unterverwandlung: nur der Turm gewinnt sofort, die Dame setzt patt, der Springer reicht nicht',
    same(r.best, ['f7f8r']) && q.result === 'draw' && n.result === 'draw', JSON.stringify(r.best));
  const g = P('Kd7 Pe7 kf7 w');
  check('Dame und Turm gewinnen beide: als bester Zug gilt die Dame', same(g.best, ['e7e8q']) && g.moves.find((m) => m.uci === 'e7e8r').result === 'win', JSON.stringify(g.best));
  const o = P('Ke3 Pe2 ke5 w');
  check('Remisstellung: alle haltenden Züge werden genannt', same(o.best.slice().sort(), ['e3d2', 'e3d3', 'e3f2', 'e3f3']), o.best.join(' '));
  check('Außerhalb der Tabellen: zwei Türme → null, König gegen König → remis',
    TB.probe('8/8/8/3k4/8/8/8/KRR5 w - - 0 1') === null && TB.probe('8/8/8/3k4/8/8/8/K7 w - - 0 1').result === 'draw' && TB.kindOf(fen('Ke3 Pe2 ke5 w')) === 'KPK');
}

// ---------- 4. Lektionen: Aufbau und Texte ----------

const texts = []; // alle Textpaare, die unterwegs entstehen
const note = (pair, where) => { if (pair) texts.push([pair, where]); return pair; };
const LESSONS = G.lessons();
check('Sechs Lektionen in der vorgesehenen Reihenfolge', same(LESSONS.map((l) => l.id), ['ladder', 'queen', 'rook', 'square', 'pawn', 'draw']));
{
  let ok = true, info = '';
  for (const l of LESSONS) {
    for (const t of [l.title, l.goal, l.intro].concat(l.rules, l.exercises.map((e) => e.label))) note(t, 'lesson ' + l.id);
    const sentences = l.intro.de.split(/(?<=[.!?])\s+/).length, sentencesEn = l.intro.en.split(/(?<=[.!?])\s+/).length;
    if (sentences < 3 || sentences > 6 || sentencesEn < 3 || sentencesEn > 6 || l.rules.length < 2 || l.rules.length > 4 || l.steps !== 5 || l.exercises.length !== 5
      || !(l.difficulty >= 1 && l.difficulty <= 3)) { ok = false; info += ` ${l.id}(${sentences}/${sentencesEn} Sätze, ${l.rules.length} Regeln)`; }
  }
  check('Jede Lektion: Titel, Ziel, Einführung (3–6 Sätze), 2–4 Merkregeln, fünf Stufen', ok, info);
  check('Die Lektionsdaten sind reine Daten (gehen unverändert durch postMessage)', same(JSON.parse(JSON.stringify(LESSONS)), LESSONS));
}

// ---------- 5. Aufgaben: gültige Ausgangsstellungen, bester Lernender löst sie im Rahmen ----------

const PATTERNS = {};
const seen = (v) => { PATTERNS[v.pattern] = (PATTERNS[v.pattern] || 0) + 1; };
const VALID_QUALITY = new Set(G.QUALITY), VALID_LOST = new Set([null, 'stalemate', 'piece', 'draw', 'win-thrown']);

function validStart(ex, lesson) {
  const pos = new C.Position(ex.fen), legal = pos.legal();
  const pieces = ex.fen.split(' ')[0].replace(/[^a-zA-Z]/g, '');
  if (pos.side !== ex.userSide || !legal.length) return 'nicht am Zug oder ohne Zug';
  pos.side ^= 1; const illegal = pos.inCheck(); pos.side ^= 1;
  if (illegal) return 'unzulässige Stellung';
  if (pieces.length !== (lesson.kind === 'KRRK' ? 4 : 3)) return 'falsche Figurenzahl';
  if (ex.target === 'mate' || ex.target === 'promote') {
    if (!(ex.optimal >= 2)) return 'zu kurz: ' + ex.optimal;
    if (!(ex.budget >= ex.optimal + 5 && ex.budget <= 45)) return 'Zugrahmen ' + ex.budget;
  } else if (!(ex.budget >= 6 && ex.budget <= 12)) return 'Zugrahmen ' + ex.budget;
  for (const m of legal) { pos.make(m); const mate = pos.inCheck() && !pos.legal().length; pos.unmake(); if (mate) return 'Matt in einem Zug'; }
  if (lesson.kind !== 'KRRK') {
    const pr = TB.probe(pos);
    const want = ex.role === 'attack' ? 'win' : 'draw';
    if (pr.result !== want) return `Tabelle sagt ${pr.result}`;
    if (ex.role === 'attack' && (pr.dtm || pr.dtc) !== ex.optimal) return 'optimal stimmt nicht';
  }
  return '';
}

/** Spielt eine Aufgabe: choose(ex, moves, pos) liefert den Zug des Lernenden. Jede Antwort wird geprüft. */
function play(ex, choose, maxMoves) {
  const moves = [];
  let st = G.status(ex, null, moves), problems = '';
  note(st.text, 'status');
  for (let i = 0; st.state === 'running' && i < (maxMoves || 60); i++) {
    const pos = C.replay(ex.fen, moves);
    const mv = choose(ex, moves, pos);
    const before = TB.probe(pos);
    const v = G.judge(ex, moves, mv);
    if (!v || !VALID_QUALITY.has(v.quality) || !VALID_LOST.has(v.lost) || !v.text || !v.pattern) { problems += ` Urteil fehlt (${mv})`; break; }
    note(v.text, `judge ${ex.lesson} ${v.pattern}`); seen(v);
    if (before) {
      // das Urteil muss zur Tabelle passen: Patzer genau dann, wenn das Ergebnis kippt
      const e = before.moves.find((m) => m.uci === mv);
      const worse = e.result !== before.result;
      if ((v.quality === 'blunder') !== worse) problems += ` Urteil ${v.quality} bei ${before.result}→${e.result} (${mv})`;
      if (worse !== (v.lost !== null)) problems += ` lost=${v.lost} bei ${before.result}→${e.result} (${mv})`;
      if (!worse && before.best.includes(mv) && before.result !== 'loss' && v.quality !== 'best') problems += ` bester Zug als ${v.quality} (${mv})`;
    }
    moves.push(mv);
    st = G.status(ex, null, moves);
    note(st.text, 'status');
    if (st.state !== 'running') break;
    const r = G.reply(ex, moves);
    if (!r.move || !C.replay(ex.fen, moves).moveFromUci(r.move)) { problems += ' Gegenzug fehlt'; break; }
    moves.push(r.move);
    st = G.status(ex, null, moves);
    note(st.text, 'status');
  }
  return { st, moves, problems };
}
const bestLearner = (ex, moves) => { const h = G.hint(ex, moves, 3); note(h.text, 'hint3'); return h.move; };

const tGen = Date.now();
for (const lesson of LESSONS) {
  const seeds = lesson.kind === 'KRRK' ? [1, 2] : [1, 2, 3, 4, 5, 6];
  let n = 0, bad = '', solved = 0, exact = 0, whites = 0;
  const fens = new Set(), t0 = Date.now();
  for (let step = 0; step < lesson.steps; step++) {
    for (const seed of seeds) {
      const ex = G.start(lesson.id, seed * 17 + step, { step });
      n++; fens.add(ex.fen); if (ex.userSide === 0) whites++;
      note(ex.task, 'task'); note(ex.label, 'label');
      const why = validStart(ex, lesson);
      if (why) { bad += ` [${lesson.id}/${step}/${seed}: ${why} ${ex.fen}]`; continue; }
      if (!same(G.start(lesson.id, seed * 17 + step, { step }), ex)) bad += ` [${lesson.id}/${step}/${seed}: nicht reproduzierbar]`;
      for (let level = 1; level <= 3; level++) {
        const h = G.hint(ex, [], level);
        if (!h || !h.text || (level === 3) !== !!h.move || (level >= 2) !== !!h.from) bad += ` [Tipp ${level} ${ex.fen}]`;
        else note(h.text, `hint${level} ${lesson.id} ${h.pattern}`);
      }
      const g = play(ex, bestLearner);
      if (g.problems) bad += ` [${ex.fen}:${g.problems}]`;
      if (g.st.state === 'solved' && g.st.movesUsed <= ex.budget) solved++; else bad += ` [${ex.fen}: ${g.st.state}/${g.st.reason} nach ${g.st.movesUsed}]`;
      if (ex.optimal && g.st.movesUsed === ex.optimal) exact++;
      else if (ex.optimal && lesson.kind !== 'KRRK') bad += ` [${ex.fen}: ${g.st.movesUsed} statt ${ex.optimal} Züge]`;
      else if (ex.optimal && g.st.movesUsed > ex.optimal + 1) bad += ` [${ex.fen}: ${g.st.movesUsed} statt ${ex.optimal} Züge]`;
    }
  }
  check(`${lesson.id}: ${n} Aufgaben gültig, mit besten Zügen im Rahmen gelöst`, !bad && solved === n,
    bad || `${fens.size} verschiedene Stellungen, ${whites}× Weiß, ${Date.now() - t0} ms`);
}
{
  const a = G.start('rook', 5), b = G.start('rook', 5, { step: 0 }), c = G.start('nix', 1);
  check('Ohne Stufenangabe bestimmt der Startwert die Stufe; unbekannte Lektion → null', a.step === 0 && same(a, b) && c === null && G.start('queen', 7).step === 2);
  const grades = [0, 1, 2, 3, 4].map((s) => [1, 2, 3, 4, 5, 6].map((seed) => G.start('rook', seed, { step: s }).optimal).reduce((x, y) => x + y) / 6);
  check('Stufen werden schwerer: frühe Aufgaben kurz, späte lang', grades.every((g, i) => !i || g > grades[i - 1]), grades.map((g) => g.toFixed(1)).join(' < '));
}

// ---------- 6. Gezielte Fehler: der Coach erkennt das Muster ----------

const EX = {};
for (const l of LESSONS) EX[l.id] = G.start(l.id, 3, { step: 1 });
EX.squareDef = G.start('square', 3, { step: 0 }); EX.squareAtt = G.start('square', 3, { step: 1 }); EX.squareDouble = G.start('square', 4, { step: 3 });
function verdictOf(ex, position, uci, quality, pattern, lost, name, contains) {
  const f = position.includes('/') ? position : fen(position);
  const v = G.judge(ex, f, uci);
  const ok = !!v && v.quality === quality && v.pattern === pattern && v.lost === lost && (!contains || contains.every((c) => v.text.de.includes(c) || v.text.en.includes(c)));
  if (v) { note(v.text, 'scripted ' + pattern); seen(v); }
  check(name, ok, v ? `${v.quality}/${v.pattern}/${v.lost}: ${v.text.de}` : 'kein Urteil');
  return v;
}
verdictOf(EX.queen, 'Kf7 Qg1 kh8 w', 'g1g6', 'blunder', 'stalemate', 'stalemate', 'Dame: Patt wird erkannt', ['Patt!', 'Stalemate!']);
verdictOf(EX.queen, 'Ka1 Qb1 kd5 w', 'b1e4', 'blunder', 'hung', 'piece', 'Dame: eingestellte Dame wird erkannt', ['ungedeckt', 'undefended']);
verdictOf(EX.queen, 'Kg6 Qa2 kh8 w', 'a2a8', 'best', 'mate', null, 'Dame: Matt wird erkannt', ['Matt!', 'Checkmate!']);
verdictOf(EX.queen, 'Kg6 Qa2 kh8 w', 'a2b1', 'slow', 'missed-mate', null, 'Dame: ausgelassenes Matt in einem Zug', ['#']);
verdictOf(EX.queen, 'Ka1 Qh1 ke5 w', 'h1f3', 'best', 'knight-distance', null, 'Dame: Springerabstand wird gelobt', ['Springerabstand', 'knight’s move']);
verdictOf(EX.queen, 'Kc6 Qf4 ka1 w', 'f4c7', 'slow', 'box-released', null, 'Dame: geöffneter Kasten wird erkannt', ['Kasten geöffnet', 'opened the box']);
verdictOf(EX.rook, 'Ka1 Re1 kd5 w', 'e1e4', 'blunder', 'hung', 'piece', 'Turm: eingestellter Turm wird erkannt', ['Turm', 'rook']);
verdictOf(EX.rook, 'Ka8 Rd7 ka5 w', 'd7b7', 'best', 'box-shrunk', null, 'Turm: der Kasten wird kleiner', ['6 Felder', '6 squares']);
verdictOf(EX.rook, 'Kd6 Rh1 kd8 w', 'h1h8', 'best', 'mate', null, 'Turm: Matt bei Opposition am Rand');
verdictOf(EX.rook, 'Ke6 Ra7 ke8 w', 'a7a8', 'best', 'mate', null, 'Turm: Grundreihenmatt');
verdictOf(EX.rook, 'Kd5 Ra8 kd7 w', 'a8a7', 'best', 'opposition-check', null, 'Turm: Schach bei Opposition treibt den König zurück', ['gegenüber', 'face each other']);
verdictOf(EX.rook, 'Ke6 Rb7 kd8 w', 'b7g7', 'best', 'waiting', null, 'Turm: Wartezug wird erkannt', ['Wartezug', 'waiting move']);
verdictOf(EX.rook, 'Kb6 Rh7 ka8 w', 'h7b7', 'blunder', 'stalemate', 'stalemate', 'Turm: Patt in der Ecke wird erkannt');
verdictOf(EX.ladder, '8/8/8/3k4/8/7R/8/K1R5 w - - 0 1', 'c1c4', 'blunder', 'hung', 'piece', 'Treppe: eingestellter Turm wird erkannt', ['c4']);
verdictOf(EX.ladder, 'k7/8/8/8/8/8/7R/KR6 w - - 0 1', 'h2h7', 'blunder', 'stalemate', 'stalemate', 'Treppe: Patt wird erkannt');
verdictOf(EX.ladder, '8/8/2k5/7R/6R1/8/8/K7 w - - 0 1', 'g4g6', 'best', 'ladder-check', null, 'Treppe: die nächste Stufe wird gelobt', ['Treppe', 'ladder']);
verdictOf(EX.ladder, '8/8/5k2/7R/6R1/8/8/K7 w - - 0 1', 'h5a5', 'best', 'swing', null, 'Treppe: Ausweichen auf die andere Seite wird gelobt', ['nicht mehr angreifen', 'no longer attack']);
verdictOf(EX.pawn, 'Kd4 Pe4 ke7 w', 'd4e5', 'best', 'opposition', null, 'Bauer: Opposition nehmen wird gelobt', ['Opposition!']);
verdictOf(EX.pawn, 'Kd4 Pe4 ke7 w', 'd4d5', 'blunder', 'opposition-lost', 'win-thrown', 'Bauer: aufgegebene Opposition wird erkannt', ['Opposition aufgegeben', 'given up the opposition']);
verdictOf(EX.pawn, 'Ke1 Pe2 ke8 w', 'e2e4', 'blunder', 'pawn-too-early', 'win-thrown', 'Bauer: zu früher Bauernzug wird erkannt', ['Erst der König, dann der Bauer', 'King first, then the pawn']);
verdictOf(EX.pawn, 'Kd2 Pe2 ke7 w', 'd2e1', 'blunder', 'king-behind', 'win-thrown', 'Bauer: König hinter statt vor dem Bauern wird erkannt', ['vor den Bauern', 'in front of the pawn']);
verdictOf(EX.pawn, 'Kf6 Pf7 kh7 w', 'f7f8q', 'blunder', 'stalemate', 'stalemate', 'Bauer: Patt durch die Damenumwandlung wird erkannt', ['f8=T', 'f8=R']);
verdictOf(EX.pawn, 'Kf6 Pf7 kh7 w', 'f7f8r', 'best', 'promoted', null, 'Bauer: die rettende Turmumwandlung wird gelobt');
verdictOf(EX.pawn, 'Kf6 Pf7 kh7 w', 'f7f8n', 'blunder', 'underpromotion', 'win-thrown', 'Bauer: Springerumwandlung verschenkt den Gewinn');
verdictOf(EX.pawn, 'Kf6 Pg7 kh7 w', 'g7g8q', 'blunder', 'hung', 'piece', 'Bauer: ungedeckte Umwandlung wird erkannt', ['Kf7']);
verdictOf(EX.pawn, 'Kd6 Pe6 ke8 w', 'e6e7', 'best', 'no-check', null, 'Bauer: siebte Reihe ohne Schach wird gelobt', ['ohne Schach', 'without giving check']);
verdictOf(EX.pawn, 'Kd7 Pc4 kb6 w', 'c4c5', 'blunder', 'hung', 'piece', 'Bauer: eingestellter Bauer wird erkannt', ['Kd6']);
verdictOf(EX.draw, 'Kd5 Pe5 ke7 b', 'e7d7', 'best', 'opposition', null, 'Remis: Opposition halten wird gelobt', ['Opposition!']);
verdictOf(EX.draw, 'Kd5 Pe5 ke7 b', 'e7e8', 'blunder', 'opposition-lost', 'draw', 'Remis: aufgegebene Opposition wird erkannt', ['Opposition aufgegeben', 'given up the opposition']);
verdictOf(EX.draw, 'Ke5 Pe6 ke7 b', 'e7e8', 'best', 'straight-back', null, 'Remis: gerade zurück wird gelobt', ['Gerade zurück', 'Straight back']);
verdictOf(EX.draw, 'Ke5 Pe6 ke7 b', 'e7d8', 'blunder', 'not-straight-back', 'draw', 'Remis: zur Seite zurück wird erkannt', ['Ke8']);
verdictOf(EX.draw, 'Kb6 Pa6 kb8 b', 'b8a8', 'best', 'corner', null, 'Remis: Randbauer – in die Ecke', ['Ecke', 'corner']);
verdictOf(EX.draw, 'Kb6 Pa6 kb8 b', 'b8c8', 'blunder', 'draw-lost', 'draw', 'Remis: Randbauer – die Ecke verlassen verliert');
verdictOf(EX.draw, 'Ka7 Pa6 kc7 b', 'c7c8', 'best', 'edge-trap', null, 'Remis: Randbauer – der Angreifer wird eingesperrt');
verdictOf(EX.squareDef, 'Kh1 Pa4 kf4 b', 'f4e5', 'best', 'square-kept', null, 'Quadrat: ins Quadrat treten wird gelobt', ['im Quadrat', 'inside the square']);
verdictOf(EX.squareDef, 'Kh1 Pa4 kf4 b', 'f4f5', 'blunder', 'square-left', 'draw', 'Quadrat: das Quadrat verfehlen wird erkannt', ['Quadrat', 'square']);
verdictOf(EX.squareDef, 'Kh1 Pa4 ke4 b', 'e4f5', 'blunder', 'square-left', 'draw', 'Quadrat: das Quadrat verlassen wird erkannt', ['Quadrat verlassen', 'left the square']);
verdictOf(EX.squareAtt, 'Kh1 Pa4 kf4 w', 'a4a5', 'best', 'run', null, 'Quadrat: loslaufen wird gelobt', ['außerhalb des Quadrats', 'outside the square']);
verdictOf(EX.squareAtt, 'Kh1 Pa4 kf4 w', 'h1g1', 'blunder', 'square-entered', 'win-thrown', 'Quadrat: gezögert – der König tritt ins Quadrat', ['a5']);
verdictOf(EX.squareDouble, 'Kh1 Pa2 kg3 w', 'a2a3', 'blunder', 'square-entered', 'win-thrown', 'Quadrat: einfacher Schritt statt Doppelschritt', ['Doppelschritt', 'double step']);
verdictOf(EX.squareDouble, 'Kh1 Pa2 kg3 w', 'a2a4', 'best', 'run', null, 'Quadrat: der Doppelschritt gewinnt', ['Doppelschritt', 'double step']);
check('Unzulässiger Zug → kein Urteil', G.judge(EX.queen, fen('Kf7 Qg1 kh8 w'), 'g1g9') === null && G.judge(EX.queen, fen('Kf7 Qg1 kh8 w'), 'f7g8') === null);
{
  const v = G.judge(EX.queen, fen('Ka1 Qh1 ke5 w'), 'a1a2');
  check('Abstände im Urteil: vor dem Zug 9, danach bleiben 9 statt 8', v.dtmBefore === 9 && v.dtmAfter === 9 && v.quality === 'good' && !!v.better, `${v.dtmBefore}→${v.dtmAfter} ${v.quality}`);
  const sq = G.squareOf(fen('Kh1 Pa4 kf4 b')), keys = G.keySquares(fen('Kd4 Pe4 ke7 w'));
  check('Zum Anzeigen: Quadrat des Bauern und Schlüsselfelder', sq.length === 25 && sq.includes('a4') && sq.includes('e8') && !sq.includes('f4') && same(keys, ['d6', 'e6', 'f6']), `${sq.length} Felder, ${keys}`);
  check('Schlüsselfelder für einen schwarzen Bauern sind gespiegelt', same(G.keySquares(fen('kd5 pe5 Ke2 b')), ['d3', 'e3', 'f3']));
}

// ---------- 7. Gegenzug, Tipps, Stand ----------

{
  const ex = EX.queen;
  const r = G.reply(ex, fen('Kc3 Qb1 kd5 b'));
  const pr = TB.probe(fen('Kc3 Qb1 kd5 b'));
  check('Gegenzug: längster Widerstand laut Tabelle', pr.best.includes(r.move), `${r.move} ∈ ${pr.best}`);
  check('Gegenzug: eine ungedeckte Dame wird geschlagen', G.reply(ex, fen('Ka1 Qe4 kd5 b')).move === 'd5e4');
  check('Gegenzug: ein ungedeckter Turm der Treppe wird geschlagen', G.reply(EX.ladder, '8/8/8/3k4/2R5/7R/8/K7 b - - 0 1').move === 'd5c4');
  const variety = new Set(), rnd = rngOf(77);
  let several, choice = [];
  for (let i = 0; i < 5000 && choice.length < 3; i++) {
    several = randomFen('KQK', rnd, true);
    const pr = TB.probe(several);
    choice = pr.result === 'loss' ? pr.best : [];
  }
  for (let seed = 0; seed < 60; seed++) variety.add(G.reply(Object.assign({}, ex, { seed }), several).move);
  check('Gegenzug: unter gleich guten Zügen wechselt die Wahl mit dem Startwert', choice.length > 1 && variety.size === choice.length, `${[...variety].join(' ')} von ${choice.join(' ')}`);
  const d = G.reply(EX.draw, fen('Kd5 Pd6 kd8 w'));
  const trap = d.move ? C.replay(fen('Kd5 Pd6 kd8 w'), [d.move]) : null;
  check('Gegenzug im Remis: der Angreifer stellt eine Falle (nur ein Zug hält)',
    !!trap && TB.probe(trap).moves.filter((m) => m.result === 'draw').length === 1 && TB.probe(trap).moves.length >= 2, d.move);
  check('Gegenzug: ohne zulässigen Zug kommt null', G.reply(ex, fen('Kf7 Qg6 kh8 b')).move === null);
}
{
  const ex = Object.assign({}, EX.queen, { fen: fen('Kf6 Qa1 kg8 w'), budget: 3, optimal: 2 });
  const st = (moves) => { const s = G.status(ex, null, moves); note(s.text, 'status'); return `${s.state}/${s.reason}/${s.movesUsed}/${s.movesLeft}`; };
  check('Stand: läuft', st([]) === 'running/null/0/3' && st(['a1a7']) === 'running/null/1/2');
  check('Stand: gelöst mit Matt', st(['a1a7', 'g8h8', 'a7g7']) === 'solved/mate/2/1', st(['a1a7', 'g8h8', 'a7g7']));
  const stale = G.status(Object.assign({}, ex, { fen: fen('Kb1 Qf1 kh8 w') }), null, ['f1f7']);
  check('Stand: Patt ist gescheitert', stale.state === 'failed' && stale.reason === 'stalemate' && stale.movesUsed === 1, `${stale.state}/${stale.reason}`);
  check('Stand: Zugrahmen aufgebraucht', st(['a1b1', 'g8h8', 'b1c1', 'h8g8', 'c1d1']) === 'failed/budget/3/0', st(['a1b1', 'g8h8', 'b1c1', 'h8g8', 'c1d1']));
  check('Stand: Stellungswiederholung', st.call(null, ['a1b1', 'g8h8', 'b1a1', 'h8g8', 'a1b1', 'g8h8', 'b1a1', 'h8g8']).startsWith('failed/'));
  const rep = Object.assign({}, ex, { budget: 20 });
  check('Stand: dreimal dieselbe Stellung beim Mattsetzen = gescheitert',
    G.status(rep, null, ['a1b1', 'g8h8', 'b1a1', 'h8g8', 'a1b1', 'g8h8', 'b1a1', 'h8g8']).reason === 'repetition');
  const hung = Object.assign({}, EX.queen, { fen: fen('Ka1 Qb1 kd5 w') });
  check('Stand: Dame verloren', G.status(hung, null, ['b1e4', 'd5e4']).reason === 'piece' && G.status(hung, null, ['b1e4']).state === 'running');
  const lad = Object.assign({}, EX.ladder, { fen: '8/8/8/3k4/8/7R/8/K1R5 w - - 0 1' });
  check('Stand: Turm der Treppe verloren', G.status(lad, null, ['c1c4', 'd5c4']).reason === 'piece');
  const pw = Object.assign({}, EX.pawn, { fen: fen('Kd6 Pe6 ke8 w'), budget: 12, optimal: 3 });
  check('Stand: Bauer umgewandelt und gewonnen = gelöst', G.status(pw, null, ['e6e7', 'e8f7', 'd6d7', 'f7f6', 'e7e8q']).reason === 'promoted');
  check('Stand: Gewinn verschenkt = sofort gescheitert', G.status(Object.assign({}, EX.pawn, { fen: fen('Kd4 Pe4 ke7 w') }), null, ['d4d5']).reason === 'win-thrown');
  check('Stand: Patt nach der Umwandlung', G.status(Object.assign({}, EX.pawn, { fen: fen('Kf6 Pf7 kh7 w') }), null, ['f7f8q']).reason === 'stalemate');
  const dr = Object.assign({}, EX.draw, { fen: fen('Ke5 Pe6 ke7 b'), budget: 10 });
  check('Stand: Remis verloren = gescheitert', G.status(dr, null, ['e7d8']).reason === 'draw-lost');
  check('Stand: Patt des Verteidigers = gelöst', G.status(dr, null, ['e7e8', 'e5d6', 'e8d8', 'e6e7', 'd8e8', 'd6e6']).reason === 'stalemate-draw');
  check('Stand: durchgehalten = gelöst', G.status(Object.assign({}, dr, { budget: 2 }), null, ['e7e8', 'e5d6', 'e8d8']).reason === 'held');
  const sqd = Object.assign({}, EX.squareDef, { fen: fen('Kh1 Pa4 kb6 b'), budget: 8 });
  check('Stand: Bauer geschlagen = gelöst', G.status(sqd, null, ['b6a5', 'h1g1', 'a5a4']).reason === 'pawn-captured');
  check('Stand nimmt auch eine Stellung als FEN', G.status(dr, fen('Ke5 Pe6 kd8 w')).reason === 'draw-lost');
}
{
  const ex = EX.pawn, f = fen('Kd4 Pe4 ke7 w');
  const h = [1, 2, 3].map((lv) => G.hint(ex, f, lv));
  h.forEach((x) => note(x.text, 'hint'));
  check('Tipp: erst die Idee, dann die Figur, dann der Zug',
    h[0].move === null && h[0].from === null && h[0].text.de.includes('Opposition') && h[1].from === 'd4' && h[1].move === null && h[1].text.de.includes('König')
    && h[2].move === 'd4e5' && h[2].text.de.includes('Ke5') && same(h[0].squares, ['d6', 'e6', 'f6']), h.map((x) => x.text.de).join(' | '));
  const q = G.hint(EX.queen, fen('Kf7 Qg1 kh8 w'), 3), q1 = G.hint(EX.queen, fen('Kf7 Qg1 kh8 w'), 1);
  check('Tipp: Matt in einem Zug wird angesagt', TB.probe(fen('Kf7 Qg1 kh8 w')).best.includes(q.move) && q1.pattern === 'mate', q.move);
  const s = G.hint(EX.squareDef, fen('Kh1 Pa4 kf4 b'), 1);
  check('Tipp zur Quadratregel nennt das Quadrat', s.squares.length === 25 && s.text.de.includes('Quadrat'), s.text.de);
}

// ---------- 8. Zufällig ziehender Lernender: nichts stürzt ab, jedes Urteil passt zur Tabelle ----------

{
  let games = 0, bad = '', ended = 0;
  const outcome = {};
  for (const lesson of LESSONS) {
    const seeds = lesson.kind === 'KRRK' ? [11] : [11, 12, 13, 14, 15, 16, 17, 18];
    for (const seed of seeds) {
      for (let step = 0; step < lesson.steps; step += lesson.kind === 'KRRK' ? 2 : 1) {
        const ex = G.start(lesson.id, seed, { step });
        const rnd = rngOf(seed * 131 + step);
        // meist zufällig, manchmal der beste Zug: so entstehen auch längere Partien
        const choose = (e, moves, pos) => {
          const legal = pos.legal();
          if (rnd() < 0.35) return G.hint(e, moves, 3).move;
          return pos.uci(legal[(rnd() * legal.length) | 0]);
        };
        let g;
        try { g = play(ex, choose, lesson.kind === 'KRRK' ? 8 : 50); } catch (err) { bad += ` [${ex.fen}: ${err.message}]`; continue; }
        games++;
        if (g.problems) bad += ` [${ex.fen}:${g.problems}]`;
        if (g.st.state !== 'running') ended++;
        const key = g.st.state + '/' + g.st.reason;
        outcome[key] = (outcome[key] || 0) + 1;
      }
    }
  }
  check(`Zufälliger Lernender: ${games} Partien ohne Absturz, Urteile stimmen mit der Tabelle überein`, !bad, bad || Object.keys(outcome).map((k) => `${k} ${outcome[k]}`).join(', '));
  const wanted = ['mate', 'stalemate', 'hung', 'knight-distance', 'box-shrunk', 'box-released', 'king-approach', 'opposition-check', 'waiting',
    'ladder-check', 'swing', 'run', 'square-kept', 'square-left', 'square-entered', 'opposition', 'opposition-lost', 'king-first', 'key-square',
    'pawn-too-early', 'king-behind', 'promoted', 'straight-back', 'not-straight-back', 'corner', 'edge-trap', 'pawn-captured', 'blockade', 'no-check'];
  const missing = wanted.filter((p) => !PATTERNS[p]);
  check('Alle Lehrmuster kommen vor', !missing.length, missing.length ? 'fehlt: ' + missing.join(', ') : Object.keys(PATTERNS).length + ' verschiedene Muster');
}

// ---------- 9. Sprache ----------

{
  const GERMAN = /[äöüÄÖÜß„]|\b(der|das|und|nicht|ist|dein|deine|König|Dame|Turm|Bauer|Bauern|Zug|Züge|Feld|Felder|Schach|Matt|Patt|remis|Reihe|Linie|du|mit|auf|eine|noch|jetzt|kein|Richtig|Spiel|Zieh)\b/;
  const ENGLISH = /\b(the|and|your|you|king|queen|rook|pawn|move|moves|square|squares|check|checkmate|stalemate|draw|rank|file|with|not)\b/i;
  const DE_MOVE = /(^|[^A-Za-zÄÖÜäöüß])[DTLS][a-h1-8]?x?[a-h][1-8]|=[DTLS]/, EN_MOVE = /(^|[^A-Za-z])[QRBN][a-h1-8]?x?[a-h][1-8]|=[QRBN]/;
  let bad = '', n = 0;
  const before = I18n.lang;
  for (const [pair, where] of texts) {
    n++;
    if (!pair || typeof pair.de !== 'string' || typeof pair.en !== 'string' || !pair.de.trim() || !pair.en.trim()) { bad += ` [leer: ${where}]`; continue; }
    if (/[{}]|undefined|null|NaN/.test(pair.de + pair.en)) bad += ` [Platzhalter: ${where}: ${pair.de}]`;
    if (pair.de === pair.en) bad += ` [gleich: ${where}: ${pair.de}]`;
    if (GERMAN.test(pair.en) || DE_MOVE.test(pair.en)) bad += ` [Deutsch im Englischen: ${where}: ${pair.en}]`;
    if (ENGLISH.test(pair.de) || EN_MOVE.test(pair.de)) bad += ` [Englisch im Deutschen: ${where}: ${pair.de}]`;
    I18n.set('en'); if (G.say(pair) !== pair.en) bad += ' [say en]';
    I18n.set('de'); if (G.say(pair) !== pair.de) bad += ' [say de]';
  }
  I18n.set(before);
  check(`${n} Texte (${new Set(texts.map((t) => t[0] && t[0].de)).size} verschiedene) deutsch und englisch, ohne Reste der anderen Sprache`, !bad, bad.slice(0, 600));

  I18n.set('en');
  const v = G.judge(EX.queen, fen('Ka1 Qh1 kd4 w'), 'h1h8');
  const h = G.hint(EX.queen, fen('Ka1 Qh1 kd4 w'), 3);
  const vDe = v.text.de, hDe = h.text.de;
  check('Englisch eingestellt: Züge in englischer Notation, kein deutscher Rest',
    I18n.lang === 'en' && /\bQ[a-h][1-8]/.test(G.say(v.text)) && /^Play [KQ]/.test(G.say(h.text)) && !GERMAN.test(G.say(v.text)) && !DE_MOVE.test(G.say(v.text)), `${G.say(v.text)} | ${G.say(h.text)}`);
  I18n.set('de');
  const v2 = G.judge(EX.queen, fen('Ka1 Qh1 kd4 w'), 'h1h8');
  check('Deutsch eingestellt: dieselben Texte, Züge in deutscher Notation (K D T)',
    same(v2.text, v.text) && /\bD[a-h][1-8]/.test(G.say(v2.text)) && /^Spiel [KD]/.test(G.say(G.hint(EX.queen, fen('Ka1 Qh1 kd4 w'), 3).text)) && vDe === v2.text.de && hDe.startsWith('Spiel'), G.say(v2.text));
  const black = G.judge(Object.assign({}, EX.queen, { userSide: 1 }), fen('kf7 qg1 Kh8 b'), 'g1g6');
  check('Farben vertauscht: der Text nennt den weißen König', black.text.de.includes('Der weiße König') && black.text.en.includes('The white king') && black.lost === 'stalemate', black.text.de);
}

// ---------- 10. Lernstand ----------

{
  const dirty = G.sanitizeProgress({ queen: { done: 99, best: 'x', t: -5 }, rook: { done: 2.4, best: 87.6, t: 1e9 }, nix: { done: 1 }, pawn: 'kaputt', draw: null, __proto__: { ladder: { done: 1 } } });
  check('Lernstand: kaputte Werte werden begrenzt, Unbekanntes verworfen',
    same(dirty.queen, { done: 5, best: 0, t: 0 }) && same(dirty.rook, { done: 2, best: 88, t: 1e9 }) && !dirty.nix && !dirty.pawn && !dirty.draw && !dirty.ladder
    && same(G.sanitizeProgress(null), {}) && same(G.sanitizeProgress('x'), {}), JSON.stringify(dirty));
  const ex = G.start('queen', 1, { step: 0 });
  let p = G.record({}, ex, { state: 'solved', movesUsed: ex.optimal }, 1000);
  check('Lernstand: gelöste Stufe zählt, beste Wertung 100', same(p.queen, { done: 1, best: 100, t: 1000 }), JSON.stringify(p));
  p = G.record(p, ex, { state: 'failed', movesUsed: 5 }, 2000);
  p = G.record(p, G.start('queen', 2, { step: 1 }), { state: 'solved', movesUsed: 8 }, 3000);
  p = G.record(p, G.start('queen', 2, { step: 4 }), { state: 'solved', movesUsed: 9 }, 4000);
  check('Lernstand: nur die nächste Stufe schaltet weiter, Zeitstempel folgt', p.queen.done === 2 && p.queen.best === 100 && p.queen.t === 4000, JSON.stringify(p));
  check('Wertung: mehr Züge als nötig geben weniger Punkte', G.score({ optimal: 5 }, 5) === 100 && G.score({ optimal: 5 }, 10) === 50 && G.score({ optimal: null }, 7) === 100);
}

// ---------- 11. Nachrichtenschnittstelle: Hauptfenster und Worker ----------

{
  const ex = G.run('eg.start', { lesson: 'rook', seed: 4, step: 1 });
  check('run: eg.start liefert dieselbe Aufgabe wie start()', same(ex, G.start('rook', 4, { step: 1 })));
  const first = G.hint(ex, [], 3).move;
  const turn = G.run('eg.turn', { exercise: ex, moves: [], move: first });
  check('run: eg.turn = Urteil + Stand + Gegenzug + Stand danach',
    same(turn.verdict, G.judge(ex, [], first)) && same(turn.status, G.status(ex, null, [first])) && same(turn.reply, G.reply(ex, [first]))
    && same(turn.after, G.status(ex, null, [first, turn.reply.move])) && same(JSON.parse(JSON.stringify(turn)), turn));
  check('run: eg.lessons, eg.hint, eg.status, eg.judge, eg.reply, eg.probe, eg.warm',
    same(G.run('eg.lessons'), G.lessons()) && same(G.run('eg.hint', { exercise: ex, moves: [], level: 2 }), G.hint(ex, [], 2))
    && same(G.run('eg.status', { exercise: ex, moves: [first] }), G.status(ex, null, [first])) && same(G.run('eg.judge', { exercise: ex, moves: [], move: first }), G.judge(ex, [], first))
    && same(G.run('eg.reply', { exercise: ex, moves: [first] }), G.reply(ex, [first])) && G.run('eg.probe', { fen: ex.fen }).result === 'win'
    && G.run('eg.warm', { kinds: ['KPK'] })[0].kind === 'KPK' && G.run('eg.unbekannt', {}) === null && G.run('eg.turn', { exercise: ex, moves: [], move: 'a1a1' }) === null);

  // der Worker in einer nachgebauten Worker-Umgebung
  const dir = path.join(__dirname, '../web/js');
  const posted = [], loaded = [];
  const sandbox = { console, performance, postMessage: (m) => posted.push(m) };
  sandbox.self = sandbox;
  const ctx = vm.createContext(sandbox);
  sandbox.importScripts = (...files) => { for (const f of files) { loaded.push(f); vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f }); } };
  vm.runInContext(fs.readFileSync(path.join(dir, 'worker.js'), 'utf8'), ctx, { filename: 'worker.js' });
  const ask = (cmd, args) => { sandbox.onmessage({ data: { id: posted.length + 1, cmd, args } }); return JSON.parse(JSON.stringify(posted[posted.length - 1])); };
  const reset = ask('reset', {});
  const mv = ask('play', { start: C.START_FEN, moves: ['e2e4'], level: 1 });
  check('Worker: die bisherigen Befehle des Schachcomputers laufen unverändert, Endspieldateien werden noch nicht geladen',
    reset.result === true && reset.error === null && /^[a-h][1-8][a-h][1-8]/.test(mv.result.move) && same(loaded, ['chess.js', 'engine.js']), loaded.join(','));
  const wl = ask('eg.lessons'), ws = ask('eg.start', { lesson: 'rook', seed: 4, step: 1 }), wt = ask('eg.turn', { exercise: ws.result, moves: [], move: first });
  check('Worker: eg.-Befehle liefern dasselbe wie im Hauptfenster',
    same(wl.result, JSON.parse(JSON.stringify(G.lessons()))) && same(ws.result, ex) && same(wt.result, JSON.parse(JSON.stringify(turn))) && wt.error === null
    && same(loaded, ['chess.js', 'engine.js', 'i18n.js', 'tablebase.js', 'endgames.js']), loaded.join(','));
  const lad = ask('eg.start', { lesson: 'ladder', seed: 2, step: 0 });
  const lh = ask('eg.hint', { exercise: lad.result, moves: [], level: 3 });
  const lt = ask('eg.turn', { exercise: lad.result, moves: [], move: lh.result.move });
  check('Worker: das Treppenmatt rechnet mit dem Schachcomputer im Worker', lt.error === null && lt.result.verdict.quality === 'best' && !!lt.result.reply.move, JSON.stringify(lt.result && lt.result.verdict.text));
  const err = ask('eg.judge', { exercise: null, moves: [], move: 'e2e4' });
  check('Worker: Fehler kommen als Meldung zurück, nicht als Absturz', err.result === null && typeof err.error === 'string' && ask('eg.lessons').result.length === 6, err.error);
}
console.log(`     Lektionen und Aufgaben insgesamt: ${Date.now() - tGen} ms`);

// ---------- 12. Abgleich mit Stockfish (nur mit --stockfish) ----------

class Stockfish {
  constructor() {
    this.p = require('child_process').spawn(SF_PATH);
    this.buf = ''; this.on = null;
    this.p.stdout.on('data', (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf('\n')) >= 0) { const line = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); if (this.on) this.on(line); }
    });
    this.send('setoption name Hash value 64');
  }
  send(s) { this.p.stdin.write(s + '\n'); }
  go(f, limit) {
    return new Promise((resolve) => {
      let last = null;
      this.on = (line) => {
        const m = line.startsWith('info') && !/bound/.test(line) && line.match(/score (cp|mate) (-?\d+)/);
        if (m) last = { type: m[1], v: +m[2] };
        if (line.startsWith('bestmove')) { this.on = null; resolve(Object.assign({ best: line.split(' ')[1] }, last)); }
      };
      this.send('position fen ' + f); this.send('go ' + limit);
    });
  }
  quit() { this.send('quit'); }
}

async function stockfishChecks() {
  const sf = new Stockfish();
  // Dame und Turm: Ergebnis gleich; Stockfishs Matts sind echt, also darf keines kürzer sein als die (exakte) Tabelle.
  // Kurze Matts (bis 6 Züge, stärkere Seite am Zug) sucht Stockfish gezielt mit „go mate“ – dort muss der Abstand genau stimmen.
  // Bei langen Matts findet Stockfish ohne Endspieltabellen in vertretbarer Zeit oft nur ein längeres Matt.
  for (const [kind, n, depth] of [['KQK', 300, 24], ['KRK', 300, 26]]) {
    const rnd = rngOf(kind.charCodeAt(1) * 31337), t0 = Date.now();
    let equal = 0, longer = 0, noMate = 0, short = 0, shortEqual = 0, bad = '';
    for (let i = 0; i < n; i++) {
      const f = randomFen(kind, rnd, true), tb = TB.probe(f);
      const exact = tb.result === 'win' && tb.dtm <= 6;
      const r = exact ? await sf.go(f, `mate ${tb.dtm} movetime 5000`) : await sf.go(f, 'depth ' + depth);
      const sfResult = r.type === 'mate' ? (r.v > 0 ? 'win' : 'loss') : r.v > 250 ? 'win' : r.v < -250 ? 'loss' : 'draw';
      if (exact) short++;
      if (sfResult !== tb.result) { bad += ` [${f}: Tabelle ${tb.result} ${tb.dtm}, Stockfish ${r.type} ${r.v}]`; continue; }
      if (tb.result === 'draw') { equal++; continue; }
      if (r.type !== 'mate') { noMate++; continue; }
      if (Math.abs(r.v) === tb.dtm) { equal++; if (exact) shortEqual++; }
      else if (Math.abs(r.v) > tb.dtm) longer++;
      else bad += ` [${f}: Tabelle Matt in ${tb.dtm}, Stockfish kürzer: ${r.v}]`;
    }
    check(`Stockfish ${kind}: ${n} Stellungen – Ergebnis gleich, kein kürzeres Matt als in der Tabelle`, !bad,
      bad.slice(0, 500) || `${equal} genau gleich, ${longer}× meldet Stockfish ein längeres Matt, ${noMate}× nur Gewinn ohne Mattansage, ${Date.now() - t0} ms`);
    // dazu gezielt gezogene kurze Matts, damit auch beim Turm genug davon dabei sind
    for (let tries = 0; short < 80 && tries < 200000; tries++) {
      const f = randomFen(kind, rnd, true), tb = TB.probe(f);
      if (tb.result !== 'win' || tb.dtm > 6 || tb.dtm < 2) continue;
      const r = await sf.go(f, `mate ${tb.dtm} movetime 5000`);
      short++;
      if (r.type === 'mate' && r.v === tb.dtm) shortEqual++;
      else bad += ` [${f}: Tabelle Matt in ${tb.dtm}, Stockfish ${r.type} ${r.v}]`;
    }
    check(`Stockfish ${kind}: kurze Matts (2 bis 6 Züge) stimmen im Abstand genau`, short >= 80 && shortEqual === short, `${shortEqual} von ${short}${bad.slice(0, 300)}`);
  }
  {
    const rnd = rngOf(20251), t0 = Date.now(), n = 1200;
    let bad = '', count = { win: 0, draw: 0, loss: 0 }, keeps = 0, asked = 0;
    for (let i = 0; i < n; i++) {
      const f = randomFen('KPK', rnd, true), tb = TB.probe(f);
      const r = await sf.go(f, 'depth 20');
      const sfResult = r.type === 'mate' ? (r.v > 0 ? 'win' : 'loss') : r.v > 200 ? 'win' : r.v < -200 ? 'loss' : 'draw';
      count[tb.result]++;
      if (sfResult !== tb.result) bad += ` [${f}: Tabelle ${tb.result}, Stockfish ${r.type} ${r.v}]`;
      if (tb.result !== 'loss') { asked++; const e = tb.moves.find((m) => m.uci === r.best); if (e && e.result === tb.result) keeps++; }
    }
    check(`Stockfish KPK: ${n} Stellungen – Gewinn/Remis-Einstufung identisch`, !bad, bad.slice(0, 500) || `${count.win} Gewinn, ${count.draw} Remis, ${count.loss} Verlust, ${Date.now() - t0} ms`);
    check('Stockfish KPK: Stockfishs Zug hält laut Tabelle das Ergebnis', keeps >= asked * 0.99, `${keeps} von ${asked}`);
  }
  {
    // Treppenmatt: Der eigene Schachcomputer muss in jeder Ausgangsstellung ein Matt finden, und Stockfish muss
    // bestätigen, dass es in so vielen Zügen wirklich geht. Der Abstand des eigenen Rechners ist eine obere Schranke
    // (er hört beim ersten gefundenen Matt auf) – wie oft er genau stimmt, wird ausgegeben.
    let n = 0, bad = '', equal = 0, gap = 0, t0 = Date.now();
    for (let step = 0; step < 5; step++) {
      for (let seed = 21; seed <= 26; seed++) {
        const ex = G.start('ladder', seed, { step });
        n++;
        if (!(ex.optimal >= 2 && ex.optimal <= 5)) { bad += ` [${ex.fen}: Matt in ${ex.optimal}]`; continue; }
        let r = null;
        for (let m = 1; m <= ex.optimal && !(r && r.type === 'mate' && r.v > 0); m++) r = await sf.go(ex.fen, `mate ${m} movetime 4000`);
        if (r.type !== 'mate' || r.v <= 0 || r.v > ex.optimal) { bad += ` [${ex.fen}: Stockfish findet kein Matt in ${ex.optimal}]`; continue; }
        if (r.v === ex.optimal) equal++;
        gap = Math.max(gap, ex.optimal - r.v);
      }
    }
    check(`Stockfish Treppenmatt: ${n} Ausgangsstellungen – das Matt des eigenen Rechners gibt es wirklich, höchstens zwei Züge über dem kürzesten`,
      !bad && gap <= 2 && equal >= n * 0.6, bad.slice(0, 500) || `${equal} genau das kürzeste Matt, größter Abstand ${gap}, ${Date.now() - t0} ms`);
  }
  sf.quit();
}

(async () => {
  if (WITH_SF) await stockfishChecks();
  else console.log('     (Abgleich mit Stockfish übersprungen – mit --stockfish oder SC_STOCKFISH=1 einschalten)');
  console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
  process.exit(failed ? 1 : 0);
})();
