/* Schachcoach – eigene Partien einlesen (PGN, z. B. aus Chess.com oder Lichess) und für den Rückblick aufbereiten.
 * Reine Funktionen: kein DOM, kein Speicher, kein Netz. Der Text stammt vom Nutzer und wird entsprechend misstrauisch
 * gelesen: feste Obergrenzen, Zeichen für Zeichen statt mit verschachtelten Suchmustern, jeder Zug wird nachgespielt.
 * Die Urteile selbst kommen unverändert aus coach.js – hier wird nur die Reihenfolge der Aufrufe nachgebildet,
 * die app.js bei einer laufenden Partie einhält (userMove, cpuMove, beginUserTurn, recordGame). */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;
  const { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING } = C;
  /** Text der eingestellten Sprache – immer erst beim Aufruf gewählt. */
  const t = (de, en) => (SC.I18n && SC.I18n.lang === 'en' ? en : de);

  const LIMITS = { text: 300000, games: 20, plies: 600, header: 120, headerName: 40, headers: 40, token: 24, shown: 16 };
  const STD_HEADERS = ['Event', 'Site', 'Date', 'White', 'Black', 'Result', 'WhiteElo', 'BlackElo', 'ECO', 'Opening', 'TimeControl', 'Termination'];
  const RESULTS = { '1-0': '1-0', '0-1': '0-1', '1/2-1/2': '1/2-1/2', '½-½': '1/2-1/2', '*': '*' };
  const STANDARD_VARIANTS = ['standard', 'from position', 'fromposition', 'normal', 'chess'];
  const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

  // ---------- Fehlermeldungen (immer beide Sprachen; die Oberfläche wählt beim Anzeigen) ----------

  const SIDE_DE = ['Weiß', 'Schwarz'], SIDE_EN = ['White', 'Black'];
  const MESSAGES = {
    empty: () => ['Der Text ist leer. Füge die Notation einer Partie ein (PGN).', 'The text is empty. Paste the notation of a game (PGN).'],
    tooLong: () => ['Der Text ist zu lang (mehr als 300 000 Zeichen). Füge bitte nur einzelne Partien ein.',
      'The text is too long (more than 300,000 characters). Please paste single games only.'],
    headersOnly: () => ['Der Text enthält nur die Kopfzeilen einer Partie, aber keine Züge.', 'The text contains only the header lines of a game but no moves.'],
    noMoves: () => ['Im Text wurden keine Schachzüge gefunden.', 'No chess moves were found in the text.'],
    variant: (e) => [`Die Schachvariante „${e.variant}“ wird nicht unterstützt. Der Coach bespricht nur Partien nach den normalen Schachregeln.`,
      `The chess variant “${e.variant}” is not supported. The coach only reviews games played by the standard rules of chess.`],
    badFen: () => ['Die Ausgangsstellung dieser Partie (FEN) ist ungültig.', 'The starting position of this game (FEN) is invalid.'],
    illegalMove: (e) => [`Zug ${e.moveNo} von ${SIDE_DE[e.side]} („${e.token}“) ist in dieser Stellung nicht möglich.`,
      `Move ${e.moveNo} by ${SIDE_EN[e.side]} (“${e.token}”) is not possible in this position.`],
    ambiguousMove: (e) => [`Zug ${e.moveNo} von ${SIDE_DE[e.side]} („${e.token}“) ist nicht eindeutig: Mehrere Figuren können so ziehen.`,
      `Move ${e.moveNo} by ${SIDE_EN[e.side]} (“${e.token}”) is ambiguous: more than one piece can make this move.`],
    badToken: (e) => [`Zug ${e.moveNo} von ${SIDE_DE[e.side]}: „${e.token}“ ist kein lesbarer Schachzug.`,
      `Move ${e.moveNo} by ${SIDE_EN[e.side]}: “${e.token}” is not a readable chess move.`],
  };
  function makeError(code, info) {
    const e = Object.assign({ code, de: '', en: '' }, info || {});
    const m = MESSAGES[code](e);
    e.de = m[0]; e.en = m[1];
    return e;
  }

  // ---------- Text vorbereiten ----------

  /** BOM, Zeilenenden, geschützte und unsichtbare Leerzeichen sowie Steuerzeichen vereinheitlichen (ein Durchlauf je Regel). */
  function normalize(text) {
    let s = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
    s = s.replace(/\r\n?|[\u2028\u2029]/g, '\n');
    return s.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u00A0\u1680\u2000-\u200D\u202F\u205F\u2060\u3000\uFEFF]/g, ' ');
  }

  const isDigit = (c) => c >= 48 && c <= 57;
  const isAlpha = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  const isNameChar = (c) => isAlpha(c) || isDigit(c) || c === 95;
  /** Ende eines Zug-Tokens: Leerraum, Kommentar, Variante. */
  const isDelim = (c) => c === 32 || c === 10 || c === 123 || c === 125 || c === 40 || c === 41 || c === 59;

  /** Kopfzeile `[Name "Wert"]` ab Index i lesen. Liefert { name, value, end } oder null, wenn dort keine steht. */
  function readTag(s, i) {
    const n = s.length;
    let j = i + 1;
    while (j < n && s[j] === ' ') j++;
    const a = j;
    while (j < n && j - a <= LIMITS.headerName && isNameChar(s.charCodeAt(j))) j++;
    if (j === a || j - a > LIMITS.headerName || !isAlpha(s.charCodeAt(a))) return null;
    const name = s.slice(a, j);
    while (j < n && s[j] === ' ') j++;
    if (s[j] !== '"') return null;
    j++;
    let value = '', closed = false;
    while (j < n) {
      const ch = s[j];
      if (ch === '\n') break;
      if (ch === '\\' && (s[j + 1] === '"' || s[j + 1] === '\\')) { if (value.length < LIMITS.header) value += s[j + 1]; j += 2; continue; }
      if (ch === '"') { closed = true; j++; break; }
      if (value.length < LIMITS.header) value += ch;
      j++;
    }
    if (closed) {
      while (j < n && s[j] === ' ') j++;
      if (s[j] === ']') j++;
    }
    return { name, value: value.trim(), end: j };
  }

  /** Kopfzeilen aus fremder Quelle: nur einfache Namen, nur Text, alles gekürzt. */
  function cleanHeaders(raw) {
    const h = {};
    for (const k of STD_HEADERS) h[k] = '';
    if (!raw || typeof raw !== 'object') return h;
    let n = 0;
    for (const k of Object.keys(raw)) {
      if (n >= LIMITS.headers) break;
      if (typeof raw[k] !== 'string' || k.length > LIMITS.headerName || !/^[A-Za-z][A-Za-z0-9_]*$/.test(k) || (k in Object.prototype)) continue;
      h[k] = raw[k].replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, LIMITS.header).trim();
      n++;
    }
    return h;
  }

  // ---------- Ausgangsstellung ----------

  /** Stellung aus einer FEN – nur, wenn das Regelwerk sie annimmt und sie spielbar ist. Sonst null. */
  function safePosition(fen) {
    if (typeof fen !== 'string' || fen.length > 100) return null;
    const f = fen.trim().split(' ').filter(Boolean).join(' ');
    if (!/^[1-8pnbrqkPNBRQK/]{15,71} [wb] (?:-|[KQkq]{1,4}) (?:-|[a-h][36])(?: \d{1,4}){0,2}$/.test(f)) return null;
    let pos;
    try { pos = new C.Position(f); } catch (err) { return null; }
    const b = pos.board, count = [0, 0];
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      count[p >> 3]++;
      if ((p & 7) === PAWN && ((sq >> 4) === 0 || (sq >> 4) === 7)) return null;
    }
    if (count[0] > 16 || count[1] > 16) return null;
    // die Seite, die nicht am Zug ist, darf nicht im Schach stehen
    if (pos.attacked(pos.king[pos.side ^ 1], pos.side)) return null;
    pos.half = Math.max(0, Math.min(150, pos.half));
    pos.full = Math.max(1, Math.min(999, pos.full));
    return pos;
  }
  const plyOf = (pos) => (pos.full - 1) * 2 + (pos.side === WHITE ? 0 : 1);

  // ---------- Züge lesen ----------

  const FIGURINES = { '♔': KING, '♕': QUEEN, '♖': ROOK, '♗': BISHOP, '♘': KNIGHT, '♚': KING, '♛': QUEEN, '♜': ROOK, '♝': BISHOP, '♞': KNIGHT };
  const LETTERS_EN = Object.assign({ K: KING, Q: QUEEN, R: ROOK, B: BISHOP, N: KNIGHT }, FIGURINES);
  const LETTERS_DE = Object.assign({ K: KING, D: QUEEN, T: ROOK, L: BISHOP, S: KNIGHT }, FIGURINES);
  const PROMO_LOWER = { q: QUEEN, r: ROOK, b: BISHOP, n: KNIGHT };
  const isFile = (ch) => ch >= 'a' && ch <= 'h';
  const isRank = (ch) => ch >= '1' && ch <= '8';
  const GLYPHS = '!?+-=/~#∞±∓⩲⩱□';
  const SUFFIX = '!?+#‼⁇⁈⁉';
  const SKIP = { kind: 'skip' };

  function stripSuffix(s) {
    let e = s.length;
    while (e > 0 && SUFFIX.indexOf(s[e - 1]) >= 0) e--;
    return e === s.length ? s : s.slice(0, e);
  }

  /** Ordnet ein Token des Zugteils ein: überspringen (Zugnummer, NAG, Bewertungszeichen), Ergebnis oder Zug. */
  function classify(raw) {
    if (raw.length > LIMITS.token) return { kind: 'move', text: '', shown: raw.slice(0, LIMITS.shown) + '…' };
    if (raw.charCodeAt(0) === 36) return SKIP; // NAG wie $1
    let tok = raw;
    for (let i = 0; i < raw.length; i++) {
      // typografische Striche und Auslassungspunkte (O–O, 1–0, 12…) nur dort ersetzen, wo welche stehen
      if (raw.charCodeAt(i) > 127) { tok = raw.replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\u2026/g, '...'); break; }
    }
    if (RESULTS[tok]) return { kind: 'result', value: RESULTS[tok] };
    // Zugnummer: „12.“, „12...“, auch direkt am Zug („12.e4“)
    let k = 0;
    while (k < tok.length && isDigit(tok.charCodeAt(k))) k++;
    if (k === tok.length) return SKIP;
    if (tok[k] === '.') {
      while (k < tok.length && tok[k] === '.') k++;
      tok = tok.slice(k);
      if (!tok) return SKIP;
      if (RESULTS[tok]) return { kind: 'result', value: RESULTS[tok] };
    }
    const shown = tok.slice(0, LIMITS.shown);
    let glyphOnly = true;
    for (let i = 0; i < tok.length; i++) if (GLYPHS.indexOf(tok[i]) < 0) { glyphOnly = false; break; }
    if (glyphOnly) return tok === '--' ? { kind: 'move', text: '', shown } : SKIP; // „--“ wäre ein Nullzug: nicht darstellbar
    let text = stripSuffix(tok);
    const low = text.toLowerCase();
    for (const ep of ['e.p.', 'e.p', 'ep']) {
      if (low === ep) return SKIP;
      if (low.length > ep.length + 2 && low.endsWith(ep)) { text = stripSuffix(text.slice(0, text.length - ep.length)); break; }
    }
    return { kind: 'move', text, shown };
  }

  /** Zerlegt einen Zug in Figur, Herkunftsangaben, Zielfeld und Umwandlung. `map`: Figurenbuchstaben einer Sprache. */
  function shapeOf(tok, map) {
    let i = 0, piece = 0;
    if (map[tok[0]]) { piece = map[tok[0]]; i = 1; }
    let cs = '';
    for (; i < tok.length; i++) {
      const ch = tok[i];
      if (ch === 'x' || ch === 'X' || ch === ':' || ch === '-' || ch === '×') continue;
      if (!isFile(ch) && !isRank(ch)) break;
      cs += ch;
      if (cs.length > 5) return null;
    }
    let promo = 0, rest = tok.slice(i);
    if (rest) {
      if (rest[0] === '=' || rest[0] === '/') rest = rest.slice(1);
      else if (rest[0] === '(' && rest[rest.length - 1] === ')') rest = rest.slice(1, -1);
      if (rest.length !== 1) return null;
      promo = map[rest] || PROMO_LOWER[rest] || 0;
      if (!promo || promo === KING) return null;
    }
    if (cs.length === 5) {
      // Rechenkern-Schreibweise mit Läuferumwandlung: a7a8b
      if (cs[4] !== 'b' || promo || piece) return null;
      promo = BISHOP; cs = cs.slice(0, 4);
    }
    const sh = { piece, promo, fromFile: -1, fromRank: -1, toFile: -1, toRank: -1, full: false, shorthand: false };
    const file = (ch) => ch.charCodeAt(0) - 97, rank = (ch) => ch.charCodeAt(0) - 49;
    if (cs.length === 2 && isFile(cs[0]) && isRank(cs[1])) { sh.toFile = file(cs[0]); sh.toRank = rank(cs[1]); }
    else if (cs.length === 2 && isFile(cs[0]) && isFile(cs[1]) && !piece) { sh.fromFile = file(cs[0]); sh.toFile = file(cs[1]); sh.shorthand = true; }
    else if (cs.length === 3 && isFile(cs[0]) && isFile(cs[1]) && isRank(cs[2])) { sh.fromFile = file(cs[0]); sh.toFile = file(cs[1]); sh.toRank = rank(cs[2]); }
    else if (cs.length === 3 && isRank(cs[0]) && isFile(cs[1]) && isRank(cs[2])) { sh.fromRank = rank(cs[0]); sh.toFile = file(cs[1]); sh.toRank = rank(cs[2]); }
    else if (cs.length === 4 && isFile(cs[0]) && isRank(cs[1]) && isFile(cs[2]) && isRank(cs[3])) {
      sh.fromFile = file(cs[0]); sh.fromRank = rank(cs[1]); sh.toFile = file(cs[2]); sh.toRank = rank(cs[3]); sh.full = true;
    } else return null;
    return sh;
  }

  /** Alle regelgerechten Züge, die zur Angabe passen. */
  function matching(legal, sh) {
    const found = [];
    for (const m of legal) {
      const from = C.mFrom(m), to = C.mTo(m), type = C.mPiece(m) & 7, castle = !!(C.mFlags(m) & C.F_CASTLE);
      if (sh.piece ? type !== sh.piece : (!sh.full && type !== PAWN)) continue;
      if (castle && !sh.full) continue; // „Kg1“ ist kein Rochadezug – siehe unten
      if ((to & 7) !== sh.toFile) continue;
      if (sh.toRank >= 0 && (to >> 4) !== sh.toRank) continue;
      if (sh.fromFile >= 0 && (from & 7) !== sh.fromFile) continue;
      if (sh.fromRank >= 0 && (from >> 4) !== sh.fromRank) continue;
      if (type === PAWN && !sh.piece) {
        if (sh.fromFile < 0 && (from & 7) !== (to & 7)) continue; // „d5“ meint den Vorstoß, nicht das Schlagen
        if (sh.shorthand && !C.mCap(m)) continue;
      }
      const pr = C.mPromo(m);
      if (pr) { if (pr !== (sh.promo || QUEEN)) continue; } else if (sh.promo) continue; // ohne Angabe: Dame
      found.push(m);
    }
    if (!found.length && sh.piece === KING && !sh.full) {
      // manche Notationen schreiben die Rochade als Königszug über zwei Felder
      for (const m of legal) {
        if ((C.mFlags(m) & C.F_CASTLE) && (C.mTo(m) & 7) === sh.toFile && (sh.toRank < 0 || (C.mTo(m) >> 4) === sh.toRank)) found.push(m);
      }
    }
    return found;
  }

  /**
   * Findet den Zug zu einem Token: Rochade (O-O, 0-0), Kurznotation, lange Notation (Ng1-f3, e2-e4), Rechenkern-Schreibweise
   * (e2e4). Englische Figurenbuchstaben haben Vorrang; passt so kein Zug, gelten die deutschen (K D T L S).
   * Liefert { move, legal, german } oder { move: 0, why: 'syntax' | 'illegal' | 'ambiguous' }.
   */
  function resolve(pos, tok) {
    if (!tok) return { move: 0, why: 'syntax' };
    const legal = pos.legal();
    const up = tok.toUpperCase().replace(/0/g, 'O');
    if (up === 'O-O' || up === 'OO' || up === 'O-O-O' || up === 'OOO') {
      const long = up.length > 3 || up === 'OOO';
      for (const m of legal) if ((C.mFlags(m) & C.F_CASTLE) && (C.mTo(m) > C.mFrom(m)) === !long) return { move: m, legal, german: false };
      return { move: 0, why: 'illegal' };
    }
    let why = 'syntax';
    for (const map of [LETTERS_EN, LETTERS_DE]) {
      const sh = shapeOf(tok, map);
      if (!sh) continue;
      const found = matching(legal, sh);
      if (found.length === 1) return { move: found[0], legal, german: map === LETTERS_DE };
      if (found.length > 1) why = 'ambiguous';
      else if (why === 'syntax') why = 'illegal';
    }
    return { move: 0, why };
  }

  // ---------- Partie zusammensetzen ----------

  /** Wie ist die Partie ausgegangen? type wie in app.js (matt, patt, material, wiederholung, 50zuege, aufgabe) plus
   * zeit, abbruch, remis, ergebnis (entschieden, Grund unbekannt) und offen (kein Ergebnis). winner: 0, 1 oder -1. */
  function endOf(headers, result, pos, boardKnown) {
    if (boardKnown && !pos.legal().length) {
      if (pos.inCheck()) return { type: 'matt', winner: pos.side ^ 1, result: pos.side === WHITE ? '0-1' : '1-0' };
      return { type: 'patt', winner: -1, result: '1/2-1/2' };
    }
    const term = String(headers.Termination || '').toLowerCase();
    if (result === '1/2-1/2') {
      let type = 'remis';
      if (/insufficient|material/.test(term) || (boardKnown && pos.insufficientMaterial())) type = 'material';
      else if (/repetition|wiederholung/.test(term) || (boardKnown && pos.repetitions() >= 2)) type = 'wiederholung';
      else if (/50/.test(term) || (boardKnown && pos.half >= 100)) type = '50zuege';
      return { type, winner: -1, result };
    }
    if (result === '1-0' || result === '0-1') {
      const type = /time|zeit/.test(term) ? 'zeit' : /abandon|abgebrochen/.test(term) ? 'abbruch' : /resign|aufg|^normal$/.test(term) ? 'aufgabe' : 'ergebnis';
      return { type, winner: result === '1-0' ? WHITE : BLACK, result };
    }
    return { type: 'offen', winner: -1, result: '*' };
  }

  function assemble(p) {
    const headers = cleanHeaders(p.headers);
    const result = p.partial ? '*' : (RESULTS[p.result] || RESULTS[headers.Result] || '*');
    const end = endOf(headers, result, p.pos, !p.truncated && !p.partial);
    const game = {
      headers, start: p.start, moves: p.moves.slice(), sans: p.sans.slice(), result: end.result, plies: p.moves.length,
      truncated: !!p.truncated, fromPosition: p.start !== C.START_FEN, startPly: p.startPly, notation: p.german ? 'de' : 'en',
      end: { type: end.type, winner: end.winner },
    };
    if (p.partial) game.partial = true;
    return game;
  }

  /**
   * Liest einen PGN-Text. Liefert { ok: true, games, skipped, more } oder { ok: false, error, partial, games: [] }.
   * opts: { maxGames (1–20), maxPlies (1–600) }.
   */
  function parse(text, opts) {
    const fail = (error, partial) => ({ ok: false, error, partial: partial || null, games: [], skipped: [], more: false });
    if (typeof text !== 'string') return fail(makeError('empty'));
    if (text.length > LIMITS.text) return fail(makeError('tooLong'));
    const lim = (v, max) => (Number.isInteger(v) && v >= 1 && v <= max ? v : max);
    const maxGames = lim(opts && opts.maxGames, LIMITS.games), maxPlies = lim(opts && opts.maxPlies, LIMITS.plies);
    const s = normalize(text), n = s.length;
    const games = [], skipped = [];
    let cur = null, depth = 0, any = false, headerOnly = 0, more = false;
    let i = 0, lineStart = true, nlAt = -2, closeAt = -2;
    // nächstes Zeilenende bzw. nächste „]“ – gemerkt, damit lange Zeilen nicht immer wieder durchsucht werden
    const eol = (from) => { if (nlAt !== -1 && nlAt < from) nlAt = s.indexOf('\n', from); return nlAt < 0 ? n : nlAt; };
    const nextClose = (from) => { if (closeAt !== -1 && closeAt < from) closeAt = s.indexOf(']', from); return closeAt; };
    const full = () => games.length + skipped.length >= maxGames;
    const fresh = () => ({ headers: {}, nHeaders: 0, movetext: false, pos: null, start: '', startPly: 0, moves: [], sans: [], result: '', error: null, skip: false, truncated: false, german: false });

    const finish = () => {
      const g = cur;
      cur = null; depth = 0;
      if (!g) return;
      const index = games.length + skipped.length;
      if (g.error) {
        g.error.game = index;
        skipped.push({ index, error: g.error, partial: g.moves.length ? assemble(Object.assign(g, { partial: true })) : null });
      } else if (!g.moves.length) { if (g.nHeaders) headerOnly++; }
      else games.push(assemble(g));
    };
    const setError = (g, code, info) => { g.error = makeError(code, info); g.skip = true; };
    /** Variante und Ausgangsstellung prüfen, sobald der erste Zug kommt (dann sind alle Kopfzeilen gelesen). */
    const setup = (g) => {
      const variant = String(g.headers.Variant || '').trim();
      if (variant && STANDARD_VARIANTS.indexOf(variant.toLowerCase()) < 0) { setError(g, 'variant', { variant: variant.slice(0, 40) }); return false; }
      const fen = g.headers.FEN;
      if (fen && g.headers.SetUp !== '0') {
        g.pos = safePosition(fen);
        if (!g.pos) { setError(g, 'badFen'); return false; }
      } else g.pos = new C.Position();
      g.start = g.pos.fen(); g.startPly = plyOf(g.pos);
      return true;
    };
    const play = (g, c) => {
      if (!g.pos && !setup(g)) return;
      if (g.moves.length >= maxPlies) { g.truncated = true; g.skip = true; return; }
      const r = resolve(g.pos, c.text);
      if (!r.move) {
        const info = { ply: g.moves.length, moveNo: g.pos.full, side: g.pos.side, token: c.shown };
        // ein Text, der gar nicht mit einem Zug beginnt, ist keine Partie
        if (r.why === 'syntax' && !g.moves.length && !g.nHeaders) setError(g, 'noMoves');
        else setError(g, r.why === 'ambiguous' ? 'ambiguousMove' : r.why === 'illegal' ? 'illegalMove' : 'badToken', info);
        return;
      }
      if (r.german) g.german = true;
      g.sans.push(g.pos.san(r.move, r.legal)); g.moves.push(g.pos.uci(r.move));
      g.pos.make(r.move);
    };

    while (i < n) {
      const ch = s[i];
      if (ch === '\n') { lineStart = true; i++; continue; }
      if (ch === ' ') { i++; continue; }
      const atStart = lineStart;
      lineStart = false; any = true;
      if (ch === ';' || (ch === '%' && atStart)) { i = eol(i); continue; }
      if (ch === '{') { const j = s.indexOf('}', i + 1); i = j < 0 ? n : j + 1; continue; }
      if (ch === '[') {
        // in einer Variante gilt nur eine Kopfzeile am Zeilenanfang als Beginn der nächsten Partie
        const tag = depth === 0 || atStart ? readTag(s, i) : null;
        if (tag) {
          if (cur && cur.movetext) finish();
          if (!cur) {
            if (full()) { more = true; break; }
            cur = fresh();
          }
          if (cur.nHeaders < LIMITS.headers && !(tag.name in Object.prototype)) { cur.headers[tag.name] = tag.value.slice(0, LIMITS.header); cur.nHeaders++; }
          i = tag.end;
          continue;
        }
        // eckige Klammer im Zugteil (z. B. [%clk 0:03:00] ohne geschweifte Klammern): bis zur „]“ derselben Zeile überspringen
        const close = nextClose(i);
        i = close >= 0 && close < eol(i) ? close + 1 : i + 1;
        continue;
      }
      if (ch === '(') { depth++; i++; continue; }
      if (ch === ')') { if (depth > 0) depth--; i++; continue; }
      if (ch === '}') { i++; continue; }
      let j = i + 1;
      while (j < n && !isDelim(s.charCodeAt(j))) j++;
      const raw = s.slice(i, j);
      i = j;
      if (depth > 0) continue; // Varianten werden übersprungen
      // nach einem Fehler oder hinter der Zuggrenze zählt nur noch, wo die Partie endet: Züge nicht mehr einzeln ansehen
      if (cur && cur.skip && isAlpha(raw.charCodeAt(0))) continue;
      const c = classify(raw);
      if (c.kind === 'skip') { if (cur) cur.movetext = true; continue; }
      if (!cur) {
        if (full()) {
          if (c.kind === 'result') continue;
          more = true; break;
        }
        cur = fresh();
      }
      cur.movetext = true;
      if (c.kind === 'result') { cur.result = c.value; finish(); continue; }
      if (!cur.skip) play(cur, c);
    }
    finish();

    if (!any) return fail(makeError('empty'));
    const total = games.length + skipped.length;
    if (total > 1 || more) {
      for (const x of skipped) { x.error.de = `Partie ${x.index + 1}: ${x.error.de}`; x.error.en = `Game ${x.index + 1}: ${x.error.en}`; }
    }
    if (games.length) return { ok: true, games, skipped, more };
    if (skipped.length) { const r = fail(skipped[0].error, skipped[0].partial); r.skipped = skipped; r.more = more; return r; }
    return fail(makeError(headerOnly ? 'headersOnly' : 'noMoves'));
  }

  /**
   * Prüft ein Partieobjekt aus fremder Quelle (z. B. aus dem Speicher) und baut es neu auf: Die Notation wird aus der
   * Zugliste abgeleitet, nichts Gespeichertes wird ungeprüft übernommen. Liefert die Partie oder null.
   */
  function sanitizeGame(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.moves) || raw.moves.length > LIMITS.plies) return null;
    const pos = raw.start === undefined || raw.start === C.START_FEN ? new C.Position() : safePosition(raw.start);
    if (!pos) return null;
    const p = { headers: raw.headers, start: pos.fen(), startPly: plyOf(pos), moves: [], sans: [], pos, result: raw.result, truncated: !!raw.truncated, german: raw.notation === 'de', partial: !!raw.partial };
    for (const u of raw.moves) {
      if (typeof u !== 'string' || !UCI.test(u)) return null;
      const m = pos.moveFromUci(u);
      if (!m) return null;
      p.sans.push(pos.san(m)); p.moves.push(u);
      pos.make(m);
    }
    return assemble(p);
  }

  /** Auf welcher Seite saß der Nutzer? names: ein Name oder mehrere (Groß-/Kleinschreibung egal). Liefert 0, 1 oder null. */
  function guessSide(game, names) {
    const list = (Array.isArray(names) ? names : [names]).filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().toLowerCase());
    if (!game || !game.headers || !list.length) return null;
    const w = list.indexOf(String(game.headers.White || '').trim().toLowerCase()) >= 0;
    const b = list.indexOf(String(game.headers.Black || '').trim().toLowerCase()) >= 0;
    return w === b ? null : w ? WHITE : BLACK;
  }

  /** Überschrift zum Ausgang der Partie aus Sicht des Lernenden, in der eingestellten Sprache. */
  function resultText(game, userSide) {
    const end = (game && game.end) || { type: 'offen', winner: -1 };
    const won = end.winner === userSide;
    switch (end.type) {
      case 'matt': return won ? t('Schachmatt – du hast gewonnen', 'Checkmate – you won') : t('Schachmatt – du hast verloren', 'Checkmate – you lost');
      case 'patt': return t('Patt – Remis', 'Stalemate – draw');
      case 'material': return t('Remis – zu wenig Material zum Mattsetzen', 'Draw – not enough material to deliver checkmate');
      case 'wiederholung': return t('Remis durch Stellungswiederholung', 'Draw by repetition');
      case '50zuege': return t('Remis nach der 50-Züge-Regel', 'Draw by the 50-move rule');
      case 'remis': return t('Remis', 'Draw');
      case 'zeit': return won ? t('Auf Zeit gewonnen', 'Won on time') : t('Auf Zeit verloren', 'Lost on time');
      case 'aufgabe': return won ? t('Dein Gegner hat aufgegeben', 'Your opponent resigned') : t('Du hast aufgegeben', 'You resigned');
      case 'abbruch': return won ? t('Partie abgebrochen – du hast gewonnen', 'Game abandoned – you won') : t('Partie abgebrochen – du hast verloren', 'Game abandoned – you lost');
      case 'ergebnis': return won ? t('Du hast gewonnen', 'You won') : t('Du hast verloren', 'You lost');
      default: return t('Partie ohne Ergebnis', 'Game without a result');
    }
  }

  // ---------- Eröffnung erkennen ----------

  const rawOpenings = () => root.SC_OPENINGS || [];
  const localized = (o) => (o && SC.I18n ? SC.I18n.opening(o) : o);
  /** „Freies Spiel“ als Ersatz, wenn die Oberfläche keine eigene Fassung mitgibt (app.js hat eine ausführlichere). */
  function freeOpening() {
    return { id: 'frei', name: t('Freies Spiel', 'Free play'), nameDe: 'Freies Spiel', side: 'wb', eco: '', level: 1, tags: [], summary: '', idea: '', plans: [], watch: [], pgn: '' };
  }

  /**
   * Welcher Eröffnung der App (für die Seite des Lernenden) folgt die Partie, und wie weit?
   * Jedes Buch wird vom ersten Zug an mitgespielt; es gewinnt das Buch, das die Partie am längsten kennt. Bei Gleichstand
   * entscheidet SC.Book.recognize (Hauptvariante vor Nebenvariante, einfachere Eröffnung zuerst).
   * Liefert null, wenn kein Buch mindestens die ersten beiden Halbzüge kennt, sonst
   * { id, opening (in der eingestellten Sprache), book, plies (so viele Halbzüge ab Partiebeginn stehen im Buch),
   *   userPlies (davon Züge des Lernenden), line / lineDe (Name der erreichten Variante, sonst ''),
   *   ambiguous (mehrere Eröffnungen passen gleich weit), candidates: [{ id, plies }] }.
   */
  function detectOpening(game, userSide, openings) {
    const g = sanitizeGame(game);
    if (!g || !SC.Book) return null;
    const side = userSide === BLACK ? 'b' : 'w';
    const alive = [];
    for (const o of openings || rawOpenings()) {
      if (!o || !o.pgn || o.side !== side) continue;
      const book = SC.Book.forOpening(o);
      if (book) alive.push({ o, book, plies: 0, on: true });
    }
    if (!alive.length) return null;
    const pos = new C.Position(g.start);
    let left = alive.length;
    for (let i = 0; i < g.moves.length && left; i++) {
      for (const a of alive) {
        if (!a.on) continue;
        if (a.book.find(pos, g.moves[i])) a.plies = i + 1; else { a.on = false; left--; }
      }
      pos.make(pos.moveFromUci(g.moves[i]));
    }
    const depth = Math.max.apply(null, alive.map((a) => a.plies));
    if (depth < 2) return null;
    const tied = alive.filter((a) => a.plies === depth);
    let best = tied[0], ambiguous = false;
    const before = C.replay(g.start, g.moves.slice(0, depth - 1));
    if (tied.length > 1) {
      const found = SC.Book.recognize(tied.map((a) => a.o), before, { side, uci: g.moves[depth - 1], moves: g.moves.slice(0, depth - 1) });
      if (found) { best = tied.find((a) => a.o.id === found.opening.id) || best; ambiguous = !!found.ambiguous; }
    }
    const opening = localized(best.o), book = SC.Book.forOpening(opening);
    const last = book.find(before, g.moves[depth - 1]);
    let userPlies = 0;
    for (let i = 0; i < depth; i++) if (((g.startPly + i) % 2 === 0) === (userSide === WHITE)) userPlies++;
    return {
      id: best.o.id, opening, book, plies: depth, userPlies, line: last ? last.line || '' : '', lineDe: last ? last.lineDe || '' : '', ambiguous,
      candidates: alive.filter((a) => a.plies >= 2).sort((x, y) => y.plies - x.plies).map((a) => ({ id: a.o.id, plies: a.plies })),
    };
  }

  /**
   * opening: weggelassen = selbst erkennen; Kennung oder Eröffnungsobjekt = diese nehmen; null = ohne Buch.
   * Eine mehrdeutige Erkennung (nur der gemeinsame Anfang mehrerer Eröffnungen, z. B. 1. e4 e5) wählt kein Buch: Sonst
   * hieße es „Damit verlässt du die Theorie“ zu einer Eröffnung, die gar nicht auf dem Brett stand.
   */
  function pickOpening(g, userSide, opening, book, fallback) {
    let detected = null;
    if (opening === undefined) { detected = detectOpening(g, userSide); opening = detected && !detected.ambiguous ? detected.opening : null; }
    if (typeof opening === 'string') opening = rawOpenings().find((o) => o.id === opening) || null;
    if (opening && opening.pgn) {
      opening = localized(rawOpenings().find((o) => o.id === opening.id) || opening);
      return { opening, book: book || SC.Book.forOpening(opening), detected };
    }
    return { opening: (opening && opening.id ? opening : null) || fallback || freeOpening(), book: null, detected };
  }

  // ---------- Rückblick ----------

  /** Rechenaufträge wie in app.js (requestAnalysis und der Nachtrag über evalMove). */
  const ENGINE = { multipv: 3, timeMs: 1100, minDepth: 8, maxMs: 6000, evalMs: 450, evalMaxMs: 4000 };
  const toWhite = (score, side) => (side === WHITE ? score : -score);
  const num = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : dflt);

  /**
   * Welche Stellungen müssen gerechnet werden? Jede Stellung, in der der Lernende am Zug ist (wie beginUserTurn).
   * opts: { opening, book, skipBook (Buchzüge nicht rechnen), timeMs, minDepth, maxMs, multipv, evalMs, evalMaxMs }.
   * Liefert { userSide, openingId, total, steps: [{ ply, move, inBook, cmd, args, evalMove: { cmd, args } | null }] } oder null.
   * `evalMove` ist nur nötig, wenn der gespielte Zug nicht unter den Linien der Analyse ist: siehe needsEval().
   */
  function reviewPlan(game, userSide, opts) {
    const g = sanitizeGame(game);
    if (!g) return null;
    opts = opts || {};
    userSide = userSide === BLACK ? BLACK : WHITE;
    const picked = pickOpening(g, userSide, opts.opening, opts.book, opts.fallbackOpening);
    const book = picked.book;
    const E = {
      multipv: num(opts.multipv, 1, 5, ENGINE.multipv), timeMs: num(opts.timeMs, 50, 10000, ENGINE.timeMs), minDepth: num(opts.minDepth, 0, 16, ENGINE.minDepth),
      maxMs: num(opts.maxMs, 50, 30000, ENGINE.maxMs), evalMs: num(opts.evalMs, 50, 10000, ENGINE.evalMs), evalMaxMs: num(opts.evalMaxMs, 50, 30000, ENGINE.evalMaxMs),
    };
    const steps = [];
    const pos = new C.Position(g.start);
    for (let i = 0; i <= g.moves.length; i++) {
      const uci = g.moves[i] || null;
      if (pos.side === userSide && (uci || pos.legal().length)) {
        const before = g.moves.slice(0, i);
        const inBook = !!(uci && book && book.find(pos, uci));
        if (!(inBook && opts.skipBook)) {
          steps.push({
            ply: i, move: uci, inBook, cmd: 'analyze',
            args: { start: g.start, moves: before, multipv: E.multipv, timeMs: E.timeMs, minDepth: E.minDepth, maxMs: E.maxMs },
            evalMove: uci && !inBook ? { cmd: 'evalMove', args: { start: g.start, moves: before, move: uci, timeMs: E.evalMs, minDepth: E.minDepth, maxMs: E.evalMaxMs } } : null,
          });
        }
      }
      if (uci) pos.make(pos.moveFromUci(uci));
    }
    return { userSide, openingId: picked.opening.id, total: steps.length, steps };
  }

  /** Fehlt der gespielte Zug unter den Linien der Analyse, braucht er eine eigene Bewertung (evalMove). */
  function needsEval(step, an) {
    return !!(step && step.evalMove && an && Array.isArray(an.lines) && !an.lines.some((l) => l && l.move === step.move));
  }

  /** Ergebnis des Rechenkerns grob prüfen, bevor der Coach damit arbeitet. */
  function cleanLine(l) {
    if (!l || typeof l !== 'object' || typeof l.move !== 'string' || !UCI.test(l.move) || !Number.isFinite(l.score)) return null;
    return Object.assign({}, l, { pv: Array.isArray(l.pv) ? l.pv.filter((u) => typeof u === 'string' && UCI.test(u)).slice(0, 40) : [l.move] });
  }
  function cleanAnalysis(an) {
    if (!an || typeof an !== 'object' || !Array.isArray(an.lines)) return null;
    const lines = an.lines.map(cleanLine).filter(Boolean).slice(0, 8);
    if (!lines.length) return null;
    let threat = null;
    if (an.threat && typeof an.threat === 'object' && typeof an.threat.move === 'string' && UCI.test(an.threat.move) && Number.isFinite(an.threat.score) && Number.isFinite(an.threat.gain)) {
      threat = Object.assign({}, an.threat, { pv: Array.isArray(an.threat.pv) ? an.threat.pv.filter((u) => typeof u === 'string' && UCI.test(u)).slice(0, 40) : [] });
    }
    return Object.assign({}, an, { lines, threat });
  }

  /** Bekannte Theorie aus den Büchern der Gegenseite (wie theoryReply in app.js): Ist der Zug dort der Hauptzug? */
  function theoryLine(pos, uci, userSide) {
    const side = userSide === WHITE ? 'b' : 'w';
    for (const raw of rawOpenings()) {
      if (!raw.pgn || raw.side !== side) continue;
      const o = localized(raw), e = SC.Book.forOpening(o).lookup(pos)[0];
      if (e && e.uci === uci) return e.line || o.name;
    }
    return '';
  }

  /**
   * Baut aus Partie und Rechenergebnissen den fertigen Rückblick – mit denselben Coach-Aufrufen wie eine laufende Partie.
   * analyses: { [ply]: { an: Ergebnis von 'analyze' | null, played: Ergebnis von 'evalMove' | null } } (fehlende Einträge sind erlaubt).
   * opening: weggelassen = selbst erkennen (siehe pickOpening), Kennung/Objekt = diese Eröffnung, null = ohne Buch. book: optional dazu.
   * fallbackOpening: „Freies Spiel“ der Oberfläche für Partien ohne Buch.
   * Liefert ein Objekt im Format einer Partie aus app.js (start, moves, sans, sanEn, turns, fb, evals, an, result, userSide,
   * opening, book, pos, status 'over' …) plus headers, summary, record, mistakes, detected, analyses, lang – oder null bei
   * ungültiger Partie. Texte stehen in der Sprache, die beim Aufruf eingestellt ist.
   */
  function buildReview(game, userSide, analyses, opening, book, fallbackOpening) {
    const g = sanitizeGame(game);
    if (!g || !SC.Coach) return null;
    const Coach = SC.Coach;
    userSide = userSide === BLACK ? BLACK : WHITE;
    analyses = analyses && typeof analyses === 'object' ? analyses : {};
    const picked = pickOpening(g, userSide, opening, book, fallbackOpening);
    opening = picked.opening; book = picked.book;
    const turns = {}, fb = {}, evals = {}, an = {}, sans = [], mistakes = [];
    const pos = new C.Position(g.start);
    const len = g.moves.length;

    for (let i = 0; i <= len; i++) {
      const uci = g.moves[i] || null, ply = g.startPly + i; // ply: Zählung für Zugnummern, i: Platz in der Zugliste
      const m = uci ? pos.moveFromUci(uci) : 0;
      if (uci) sans.push(C.sanDe(g.sans[i]));
      if (pos.side === userSide && (uci || pos.legal().length)) {
        const got = analyses[i] && typeof analyses[i] === 'object' ? analyses[i] : {};
        const a = cleanAnalysis(got.an);
        // wie beginUserTurn: Plan, Bewertung, Drohung, Chance
        const turn = turns[i] || (turns[i] = { ply: i });
        turn.plan = Coach.buildPlan({ pos, book, analysis: a, userSide, ply, opening });
        if (a) {
          an[i] = a;
          turn.eval = a.lines[0].score;
          evals[i] = toWhite(a.lines[0].score, userSide);
          turn.threat = Coach.threatWarning(pos, a, userSide, turn.reply ? turn.reply.warnings : []) || null;
          if (turn.reply) {
            const prev = evals[i - 1];
            turn.chance = Coach.chance(pos, a, userSide, typeof prev === 'number' ? toWhite(prev, userSide) : undefined, ply) || null;
          }
        }
        if (uci) {
          // wie userMove: Buchzug sofort, sonst Urteil aus Analyse und Bewertung des gespielten Zugs
          const bookEntries = book ? book.lookup(pos) : [];
          const entry = book ? book.find(pos, uci) : null;
          let judged;
          if (entry) judged = Coach.judgeMove({ pos, move: m, entry, bookEntries, userSide, ply, opening });
          else {
            const played = a ? (a.lines.find((l) => l.move === uci) || cleanLine(got.played)) : null;
            judged = Coach.judgeMove({ pos, move: m, entry: null, bookEntries, analysis: a, played: played && played.move === uci ? played : null, userSide, ply, opening });
            if (played && played.move === uci) evals[i + 1] = toWhite(played.score, userSide);
            if (!g.fromPosition && ['mistake', 'blunder'].indexOf(judged.quality) >= 0 && judged.best && judged.best.uci !== uci) {
              mistakes.push({ moves: g.moves.slice(0, i), side: userSide, bad: uci, best: judged.best.uci, op: opening.id, q: judged.quality });
            }
          }
          judged.ply = i;
          fb[i] = judged;
        }
      } else if (uci) {
        // wie cpuMove: den Zug des Gegners erklären
        const entry = book ? book.find(pos, uci) : null;
        const reply = Coach.describeReply({ pos, move: m, entry, userSide, ply });
        reply.sideLine = !!entry && !entry.main;
        if (!entry && book && ply < 24) { const th = theoryLine(pos, uci, userSide); if (th) reply.theory = th; }
        turns[i + 1] = { ply: i + 1, reply };
      }
      if (m) pos.make(m);
    }

    const end = g.end;
    if (end.type === 'matt') evals[len] = end.winner === WHITE ? 30000 : -30000; // wie finish()
    // wie gameSummary() und recordGame()
    const summary = Coach.summary(Object.keys(fb).map((k) => ({ feedback: fb[k] })), userSide);
    let bookMoves = 0;
    for (const k of Object.keys(fb).map(Number).sort((x, y) => x - y)) { if (fb[k].quality !== 'book') break; bookMoves++; }
    const decided = end.type !== 'offen';
    return {
      start: g.start, moves: g.moves.slice(), sans, sanEn: g.sans.slice(), turns, fb, evals, an,
      result: { type: end.type, winner: end.winner }, userSide, opening, book, openingId: opening.id, home: opening.id, switches: [],
      pos, status: 'over', view: null, preview: null, anP: {}, hint: 0, selCand: null, proposal: null,
      imported: true, headers: g.headers, pgnResult: g.result, fromPosition: g.fromPosition, startPly: g.startPly, truncated: g.truncated,
      title: resultText(g, userSide), summary, detected: picked.detected, analyses, lang: (SC.I18n && SC.I18n.lang) || 'de',
      record: { op: opening.id, side: userSide, res: !decided ? null : end.winner < 0 ? 'd' : end.winner === userSide ? 'w' : 'l', acc: summary.accuracy, n: summary.moves, book: bookMoves, mis: summary.counts.mistake, bl: summary.counts.blunder },
      mistakes,
    };
  }

  /**
   * Ganzer Rückblick in einem Aufruf. analyze(cmd, args) hat die Signatur von EngineClient.request (Promise oder Wert).
   * opts: wie reviewPlan, dazu onProgress(done, total) und isCancelled() (wird zwischen den Zügen gefragt).
   * Liefert ein Promise mit dem Ergebnis von buildReview – oder null nach einem Abbruch. Das Promise trägt cancel().
   */
  function review(game, userSide, analyze, opts) {
    opts = opts || {};
    let stop = false;
    const cancelled = () => stop || (typeof opts.isCancelled === 'function' && !!opts.isCancelled());
    const ask = async (cmd, args) => { try { return (await analyze(cmd, args)) || null; } catch (err) { return null; } };
    const job = (async () => {
      const g = sanitizeGame(game);
      if (!g) return null;
      const side = userSide === BLACK ? BLACK : WHITE;
      const picked = pickOpening(g, side, opts.opening, opts.book, opts.fallbackOpening);
      const plan = reviewPlan(g, side, Object.assign({}, opts, { opening: picked.book ? picked.opening : null, book: picked.book }));
      const analyses = {};
      const progress = (done) => { if (typeof opts.onProgress === 'function') opts.onProgress(done, plan.total); };
      progress(0);
      for (let k = 0; k < plan.steps.length; k++) {
        if (cancelled()) return null;
        const step = plan.steps[k];
        const an = await ask(step.cmd, step.args);
        if (cancelled()) return null;
        const played = needsEval(step, an) ? await ask(step.evalMove.cmd, step.evalMove.args) : null;
        if (cancelled()) return null;
        analyses[step.ply] = { an, played };
        progress(k + 1);
      }
      const out = buildReview(g, side, analyses, picked.book ? picked.opening : null, picked.book, picked.opening);
      if (out) out.detected = picked.detected;
      return out;
    })();
    job.cancel = () => { stop = true; };
    return job;
  }

  SC.Pgn = {
    LIMITS, ENGINE, parse, sanitizeGame, guessSide, resultText, detectOpening,
    reviewPlan, needsEval, buildReview, review,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Pgn;
})(typeof self !== 'undefined' ? self : globalThis);
