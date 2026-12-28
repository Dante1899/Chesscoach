/* Schachcoach – Regelwerk: Brett, Zuggenerator, FEN, Notation.
 * Läuft im Fenster, im Web Worker und unter Node. Keine Abhängigkeiten. */
(function (root) {
  'use strict';

  const WHITE = 0, BLACK = 1;
  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  const F_EP = 1, F_CASTLE = 2, F_DOUBLE = 4;
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const KNIGHT_D = [-33, -31, -18, -14, 14, 18, 31, 33];
  const KING_D = [-17, -16, -15, -1, 1, 15, 16, 17];
  const BISHOP_D = [-17, -15, 15, 17];
  const ROOK_D = [-16, -1, 1, 16];
  const PIECE_CHARS = ' PNBRQK';
  const VALUE = [0, 100, 320, 330, 500, 900, 20000];

  // Rochaderechte: 1 = Weiß kurz, 2 = Weiß lang, 4 = Schwarz kurz, 8 = Schwarz lang
  const CASTLE_MASK = new Uint8Array(128).fill(15);
  CASTLE_MASK[0x00] = 13; CASTLE_MASK[0x07] = 14; CASTLE_MASK[0x04] = 12;
  CASTLE_MASK[0x70] = 7; CASTLE_MASK[0x77] = 11; CASTLE_MASK[0x74] = 3;

  // Zobrist-Schlüssel (fester Startwert, damit Ergebnisse reproduzierbar sind)
  let seed = 0x2F6E2B1;
  function rnd() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  }
  const ZP_LO = new Int32Array(16 * 128), ZP_HI = new Int32Array(16 * 128);
  const ZC_LO = new Int32Array(16), ZC_HI = new Int32Array(16);
  const ZE_LO = new Int32Array(128), ZE_HI = new Int32Array(128);
  for (let i = 0; i < ZP_LO.length; i++) { ZP_LO[i] = rnd(); ZP_HI[i] = rnd(); }
  for (let i = 0; i < 16; i++) { ZC_LO[i] = rnd(); ZC_HI[i] = rnd(); }
  for (let i = 0; i < 128; i++) { ZE_LO[i] = rnd(); ZE_HI[i] = rnd(); }
  const ZS_LO = rnd(), ZS_HI = rnd();

  function mk(from, to, piece, cap, promo, flags) {
    return from | (to << 7) | (piece << 14) | (cap << 18) | (promo << 22) | (flags << 26);
  }
  const mFrom = (m) => m & 127;
  const mTo = (m) => (m >> 7) & 127;
  const mPiece = (m) => (m >> 14) & 15;
  const mCap = (m) => (m >> 18) & 15;
  const mPromo = (m) => (m >> 22) & 15;
  const mFlags = (m) => m >> 26;

  function sqName(sq) { return 'abcdefgh'[sq & 7] + ((sq >> 4) + 1); }
  function sqFromName(s) {
    if (!/^[a-h][1-8]$/.test(s)) return -1;
    return (s.charCodeAt(0) - 97) + ((s.charCodeAt(1) - 49) << 4);
  }

  class Position {
    constructor(fen) {
      this.board = new Uint8Array(128);
      this.king = [0, 0];
      this.hMove = []; this.hCastle = []; this.hEp = []; this.hHalf = []; this.hLo = []; this.hHi = [];
      this.load(fen || START_FEN);
    }

    load(fen) {
      const parts = String(fen).trim().split(/\s+/);
      if (parts.length < 4) throw new Error('Ungültige FEN');
      const b = this.board; b.fill(0);
      const rows = parts[0].split('/');
      if (rows.length !== 8) throw new Error('Ungültige FEN');
      let kings = [0, 0];
      for (let r = 0; r < 8; r++) {
        let file = 0;
        for (const ch of rows[r]) {
          if (ch >= '1' && ch <= '8') { file += +ch; continue; }
          const t = PIECE_CHARS.indexOf(ch.toUpperCase());
          if (t < 1 || file > 7) throw new Error('Ungültige FEN');
          const color = ch === ch.toUpperCase() ? WHITE : BLACK;
          const sq = ((7 - r) << 4) + file;
          b[sq] = t | (color << 3);
          if (t === KING) { this.king[color] = sq; kings[color]++; }
          file++;
        }
        if (file !== 8) throw new Error('Ungültige FEN');
      }
      if (kings[0] !== 1 || kings[1] !== 1) throw new Error('Ungültige FEN');
      this.side = parts[1] === 'b' ? BLACK : WHITE;
      this.castle = 0;
      if (parts[2].includes('K') && b[0x04] === KING && b[0x07] === ROOK) this.castle |= 1;
      if (parts[2].includes('Q') && b[0x04] === KING && b[0x00] === ROOK) this.castle |= 2;
      if (parts[2].includes('k') && b[0x74] === (KING | 8) && b[0x77] === (ROOK | 8)) this.castle |= 4;
      if (parts[2].includes('q') && b[0x74] === (KING | 8) && b[0x70] === (ROOK | 8)) this.castle |= 8;
      this.ep = -1;
      const ep = sqFromName(parts[3]);
      if (ep >= 0) {
        // nur merken, wenn tatsächlich ein Bauer en passant schlagen könnte
        const pawn = PAWN | (this.side << 3);
        const from = this.side === WHITE ? ep - 16 : ep + 16;
        if (b[from - 1] === pawn && !((from - 1) & 0x88)) this.ep = ep;
        if (b[from + 1] === pawn && !((from + 1) & 0x88)) this.ep = ep;
      }
      this.half = parseInt(parts[4], 10) || 0;
      this.full = parseInt(parts[5], 10) || 1;
      this.ply = 0;
      this.computeHash();
      return this;
    }

    computeHash() {
      let lo = 0, hi = 0;
      const b = this.board;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = b[sq];
        if (p) { lo ^= ZP_LO[p * 128 + sq]; hi ^= ZP_HI[p * 128 + sq]; }
      }
      lo ^= ZC_LO[this.castle]; hi ^= ZC_HI[this.castle];
      if (this.ep >= 0) { lo ^= ZE_LO[this.ep]; hi ^= ZE_HI[this.ep]; }
      if (this.side === BLACK) { lo ^= ZS_LO; hi ^= ZS_HI; }
      this.lo = lo; this.hi = hi;
    }

    fen() {
      const b = this.board;
      let s = '';
      for (let r = 7; r >= 0; r--) {
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = b[(r << 4) + f];
          if (!p) { empty++; continue; }
          if (empty) { s += empty; empty = 0; }
          const ch = PIECE_CHARS[p & 7];
          s += (p >> 3) ? ch.toLowerCase() : ch;
        }
        if (empty) s += empty;
        if (r) s += '/';
      }
      let c = '';
      if (this.castle & 1) c += 'K';
      if (this.castle & 2) c += 'Q';
      if (this.castle & 4) c += 'k';
      if (this.castle & 8) c += 'q';
      return `${s} ${this.side ? 'b' : 'w'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
    }

    /** Schlüssel einer Stellung ohne Zugzähler (für Eröffnungsbuch und Zugumstellungen). */
    key() { return this.fen().split(' ').slice(0, 4).join(' '); }

    clone() {
      const p = new Position(this.fen());
      return p;
    }

    attacked(sq, by) {
      const b = this.board, c = by << 3;
      if (by === WHITE) {
        if (b[sq - 15] === PAWN && !((sq - 15) & 0x88)) return true;
        if (b[sq - 17] === PAWN && !((sq - 17) & 0x88)) return true;
      } else {
        if (b[sq + 15] === (PAWN | 8) && !((sq + 15) & 0x88)) return true;
        if (b[sq + 17] === (PAWN | 8) && !((sq + 17) & 0x88)) return true;
      }
      const kn = KNIGHT | c, kg = KING | c;
      for (let i = 0; i < 8; i++) {
        let s = sq + KNIGHT_D[i];
        if (!(s & 0x88) && b[s] === kn) return true;
        s = sq + KING_D[i];
        if (!(s & 0x88) && b[s] === kg) return true;
      }
      const bi = BISHOP | c, ro = ROOK | c, qu = QUEEN | c;
      for (let i = 0; i < 4; i++) {
        let d = BISHOP_D[i], s = sq + d;
        while (!(s & 0x88)) {
          const p = b[s];
          if (p) { if (p === bi || p === qu) return true; break; }
          s += d;
        }
        d = ROOK_D[i]; s = sq + d;
        while (!(s & 0x88)) {
          const p = b[s];
          if (p) { if (p === ro || p === qu) return true; break; }
          s += d;
        }
      }
      return false;
    }

    /** Felder aller Figuren der Farbe `by`, die das Feld `sq` angreifen. */
    attackers(sq, by) {
      const b = this.board, c = by << 3, out = [];
      const pd = by === WHITE ? [-15, -17] : [15, 17];
      for (const d of pd) { const s = sq + d; if (!(s & 0x88) && b[s] === (PAWN | c)) out.push(s); }
      for (let i = 0; i < 8; i++) {
        let s = sq + KNIGHT_D[i];
        if (!(s & 0x88) && b[s] === (KNIGHT | c)) out.push(s);
        s = sq + KING_D[i];
        if (!(s & 0x88) && b[s] === (KING | c)) out.push(s);
      }
      for (let i = 0; i < 4; i++) {
        let d = BISHOP_D[i], s = sq + d;
        while (!(s & 0x88)) {
          const p = b[s];
          if (p) { if (p === (BISHOP | c) || p === (QUEEN | c)) out.push(s); break; }
          s += d;
        }
        d = ROOK_D[i]; s = sq + d;
        while (!(s & 0x88)) {
          const p = b[s];
          if (p) { if (p === (ROOK | c) || p === (QUEEN | c)) out.push(s); break; }
          s += d;
        }
      }
      return out;
    }

    inCheck() { return this.attacked(this.king[this.side], this.side ^ 1); }

    /** Pseudolegale Züge (König darf noch im Schach stehen bleiben). */
    gen(capsOnly) {
      const moves = [];
      const b = this.board, us = this.side, them = us ^ 1;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = b[sq];
        if (!p || (p >> 3) !== us) continue;
        const t = p & 7;
        if (t === PAWN) {
          const dir = us === WHITE ? 16 : -16;
          const rank = sq >> 4;
          const promoRank = us === WHITE ? 6 : 1, startRank = us === WHITE ? 1 : 6;
          for (let k = -1; k <= 1; k += 2) {
            const to = sq + dir + k;
            if (to & 0x88) continue;
            const cap = b[to];
            if (cap && (cap >> 3) === them) {
              if (rank === promoRank) {
                moves.push(mk(sq, to, p, cap, QUEEN, 0), mk(sq, to, p, cap, KNIGHT, 0),
                  mk(sq, to, p, cap, ROOK, 0), mk(sq, to, p, cap, BISHOP, 0));
              } else moves.push(mk(sq, to, p, cap, 0, 0));
            } else if (to === this.ep) {
              moves.push(mk(sq, to, p, PAWN | (them << 3), 0, F_EP));
            }
          }
          const to = sq + dir;
          if (!b[to]) {
            if (rank === promoRank) {
              moves.push(mk(sq, to, p, 0, QUEEN, 0));
              if (!capsOnly) moves.push(mk(sq, to, p, 0, KNIGHT, 0), mk(sq, to, p, 0, ROOK, 0), mk(sq, to, p, 0, BISHOP, 0));
            } else if (!capsOnly) {
              moves.push(mk(sq, to, p, 0, 0, 0));
              if (rank === startRank && !b[to + dir]) moves.push(mk(sq, to + dir, p, 0, 0, F_DOUBLE));
            }
          }
        } else if (t === KNIGHT || t === KING) {
          const D = t === KNIGHT ? KNIGHT_D : KING_D;
          for (let i = 0; i < 8; i++) {
            const to = sq + D[i];
            if (to & 0x88) continue;
            const cap = b[to];
            if (!cap) { if (!capsOnly) moves.push(mk(sq, to, p, 0, 0, 0)); }
            else if ((cap >> 3) === them) moves.push(mk(sq, to, p, cap, 0, 0));
          }
        } else {
          if (t !== ROOK) {
            for (let i = 0; i < 4; i++) {
              const d = BISHOP_D[i];
              let to = sq + d;
              while (!(to & 0x88)) {
                const cap = b[to];
                if (!cap) { if (!capsOnly) moves.push(mk(sq, to, p, 0, 0, 0)); }
                else { if ((cap >> 3) === them) moves.push(mk(sq, to, p, cap, 0, 0)); break; }
                to += d;
              }
            }
          }
          if (t !== BISHOP) {
            for (let i = 0; i < 4; i++) {
              const d = ROOK_D[i];
              let to = sq + d;
              while (!(to & 0x88)) {
                const cap = b[to];
                if (!cap) { if (!capsOnly) moves.push(mk(sq, to, p, 0, 0, 0)); }
                else { if ((cap >> 3) === them) moves.push(mk(sq, to, p, cap, 0, 0)); break; }
                to += d;
              }
            }
          }
        }
      }
      if (!capsOnly) {
        if (us === WHITE) {
          if ((this.castle & 1) && !b[0x05] && !b[0x06] &&
            !this.attacked(0x04, BLACK) && !this.attacked(0x05, BLACK) && !this.attacked(0x06, BLACK))
            moves.push(mk(0x04, 0x06, KING, 0, 0, F_CASTLE));
          if ((this.castle & 2) && !b[0x03] && !b[0x02] && !b[0x01] &&
            !this.attacked(0x04, BLACK) && !this.attacked(0x03, BLACK) && !this.attacked(0x02, BLACK))
            moves.push(mk(0x04, 0x02, KING, 0, 0, F_CASTLE));
        } else {
          if ((this.castle & 4) && !b[0x75] && !b[0x76] &&
            !this.attacked(0x74, WHITE) && !this.attacked(0x75, WHITE) && !this.attacked(0x76, WHITE))
            moves.push(mk(0x74, 0x76, KING | 8, 0, 0, F_CASTLE));
          if ((this.castle & 8) && !b[0x73] && !b[0x72] && !b[0x71] &&
            !this.attacked(0x74, WHITE) && !this.attacked(0x73, WHITE) && !this.attacked(0x72, WHITE))
            moves.push(mk(0x74, 0x72, KING | 8, 0, 0, F_CASTLE));
        }
      }
      return moves;
    }

    make(m) {
      const b = this.board, us = this.side, them = us ^ 1;
      const from = m & 127, to = (m >> 7) & 127, piece = (m >> 14) & 15;
      const cap = (m >> 18) & 15, promo = (m >> 22) & 15, flags = m >> 26;
      const i = this.ply++;
      this.hMove[i] = m; this.hCastle[i] = this.castle; this.hEp[i] = this.ep;
      this.hHalf[i] = this.half; this.hLo[i] = this.lo; this.hHi[i] = this.hi;
      let lo = this.lo, hi = this.hi;
      if (this.ep >= 0) { lo ^= ZE_LO[this.ep]; hi ^= ZE_HI[this.ep]; }
      lo ^= ZC_LO[this.castle]; hi ^= ZC_HI[this.castle];

      b[from] = 0;
      lo ^= ZP_LO[piece * 128 + from]; hi ^= ZP_HI[piece * 128 + from];
      if (cap) {
        const capSq = (flags & F_EP) ? (us === WHITE ? to - 16 : to + 16) : to;
        b[capSq] = 0;
        lo ^= ZP_LO[cap * 128 + capSq]; hi ^= ZP_HI[cap * 128 + capSq];
      }
      const placed = promo ? (promo | (us << 3)) : piece;
      b[to] = placed;
      lo ^= ZP_LO[placed * 128 + to]; hi ^= ZP_HI[placed * 128 + to];
      if (flags & F_CASTLE) {
        const rook = ROOK | (us << 3);
        const rFrom = to > from ? to + 1 : to - 2, rTo = to > from ? to - 1 : to + 1;
        b[rFrom] = 0; b[rTo] = rook;
        lo ^= ZP_LO[rook * 128 + rFrom] ^ ZP_LO[rook * 128 + rTo];
        hi ^= ZP_HI[rook * 128 + rFrom] ^ ZP_HI[rook * 128 + rTo];
      }
      if ((piece & 7) === KING) this.king[us] = to;
      this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
      this.ep = -1;
      if (flags & F_DOUBLE) {
        const ep = PAWN | (them << 3);
        if ((b[to - 1] === ep && !((to - 1) & 0x88)) || (b[to + 1] === ep && !((to + 1) & 0x88))) {
          this.ep = (from + to) >> 1;
          lo ^= ZE_LO[this.ep]; hi ^= ZE_HI[this.ep];
        }
      }
      lo ^= ZC_LO[this.castle]; hi ^= ZC_HI[this.castle];
      lo ^= ZS_LO; hi ^= ZS_HI;
      this.half = (cap || (piece & 7) === PAWN) ? 0 : this.half + 1;
      if (us === BLACK) this.full++;
      this.side = them; this.lo = lo; this.hi = hi;
    }

    unmake() {
      const i = --this.ply;
      const m = this.hMove[i], b = this.board;
      const them = this.side, us = them ^ 1;
      const from = m & 127, to = (m >> 7) & 127, piece = (m >> 14) & 15;
      const cap = (m >> 18) & 15, flags = m >> 26;
      b[to] = 0; b[from] = piece;
      if (cap) {
        const capSq = (flags & F_EP) ? (us === WHITE ? to - 16 : to + 16) : to;
        b[capSq] = cap;
      }
      if (flags & F_CASTLE) {
        const rook = ROOK | (us << 3);
        const rFrom = to > from ? to + 1 : to - 2, rTo = to > from ? to - 1 : to + 1;
        b[rTo] = 0; b[rFrom] = rook;
      }
      if ((piece & 7) === KING) this.king[us] = from;
      this.castle = this.hCastle[i]; this.ep = this.hEp[i]; this.half = this.hHalf[i];
      this.lo = this.hLo[i]; this.hi = this.hHi[i];
      if (us === BLACK) this.full--;
      this.side = us;
    }

    makeNull() {
      const i = this.ply++;
      this.hMove[i] = 0; this.hCastle[i] = this.castle; this.hEp[i] = this.ep;
      this.hHalf[i] = this.half; this.hLo[i] = this.lo; this.hHi[i] = this.hi;
      if (this.ep >= 0) { this.lo ^= ZE_LO[this.ep]; this.hi ^= ZE_HI[this.ep]; this.ep = -1; }
      this.lo ^= ZS_LO; this.hi ^= ZS_HI;
      this.half++;
      this.side ^= 1;
    }

    unmakeNull() {
      const i = --this.ply;
      this.ep = this.hEp[i]; this.half = this.hHalf[i]; this.lo = this.hLo[i]; this.hi = this.hHi[i];
      this.side ^= 1;
    }

    legal() {
      const out = [], pseudo = this.gen(false), us = this.side;
      for (let i = 0; i < pseudo.length; i++) {
        this.make(pseudo[i]);
        if (!this.attacked(this.king[us], us ^ 1)) out.push(pseudo[i]);
        this.unmake();
      }
      return out;
    }

    isLegal(m) {
      const us = this.side;
      this.make(m);
      const ok = !this.attacked(this.king[us], us ^ 1);
      this.unmake();
      return ok;
    }

    /** Wie oft kam die aktuelle Stellung in dieser Partie schon vor (ohne die aktuelle)? */
    repetitions() {
      let n = 0;
      const stop = Math.max(0, this.ply - this.half);
      for (let i = this.ply - 2; i >= stop; i -= 2) {
        if (this.hLo[i] === this.lo && this.hHi[i] === this.hi) n++;
      }
      return n;
    }

    insufficientMaterial() {
      const b = this.board;
      let minors = 0, bishopColors = 0, knights = 0;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const t = b[sq] & 7;
        if (!t || t === KING) continue;
        if (t === PAWN || t === ROOK || t === QUEEN) return false;
        minors++;
        if (t === KNIGHT) knights++;
        else bishopColors |= (((sq >> 4) + (sq & 7)) & 1) ? 1 : 2;
      }
      if (minors <= 1) return true;
      return knights === 0 && bishopColors !== 3;
    }

    /** null = Partie läuft; sonst { type, winner } mit winner 0/1 oder -1 bei Remis. */
    result() {
      const moves = this.legal();
      if (!moves.length) {
        return this.inCheck() ? { type: 'matt', winner: this.side ^ 1 } : { type: 'patt', winner: -1 };
      }
      if (this.insufficientMaterial()) return { type: 'material', winner: -1 };
      if (this.repetitions() >= 2) return { type: 'wiederholung', winner: -1 };
      if (this.half >= 100) return { type: '50zuege', winner: -1 };
      return null;
    }

    /** Materialgewinn der Seite `side`, wenn sie auf `sq` zu schlagen beginnt (vereinfachte Abtauschrechnung). */
    see(sq, side) {
      const target = this.board[sq];
      if (!target) return 0;
      const atk = this.attackers(sq, side);
      if (!atk.length) return 0;
      let best = -1, bestVal = 1e9;
      for (const a of atk) {
        const v = VALUE[this.board[a] & 7];
        if (v < bestVal) { bestVal = v; best = a; }
      }
      const piece = this.board[best];
      if ((piece & 7) === KING && this.attackers(sq, side ^ 1).length) return 0;
      const savedSide = this.side;
      this.side = side;
      const isPromo = (piece & 7) === PAWN && ((sq >> 4) === 7 || (sq >> 4) === 0);
      this.make(mk(best, sq, piece, target, isPromo ? QUEEN : 0, 0));
      const gain = VALUE[target & 7] + (isPromo ? 800 : 0) - this.see(sq, side ^ 1);
      this.unmake();
      this.side = savedSide;
      return Math.max(0, gain);
    }

    // ---------- Notation ----------

    sanBase(m, legal) {
      const from = mFrom(m), to = mTo(m), piece = mPiece(m), t = piece & 7;
      if (mFlags(m) & F_CASTLE) return to > from ? 'O-O' : 'O-O-O';
      let s = '';
      if (t === PAWN) {
        if (mCap(m)) s += 'abcdefgh'[from & 7] + 'x';
        s += sqName(to);
        if (mPromo(m)) s += '=' + PIECE_CHARS[mPromo(m)];
        return s;
      }
      s = PIECE_CHARS[t];
      let ambiguous = false, sameFile = false, sameRank = false;
      const list = legal || this.legal();
      for (const o of list) {
        if (o === m || mPiece(o) !== piece || mTo(o) !== to || mFrom(o) === from) continue;
        ambiguous = true;
        if ((mFrom(o) & 7) === (from & 7)) sameFile = true;
        if ((mFrom(o) >> 4) === (from >> 4)) sameRank = true;
      }
      if (ambiguous) {
        if (!sameFile) s += 'abcdefgh'[from & 7];
        else if (!sameRank) s += (from >> 4) + 1;
        else s += sqName(from);
      }
      if (mCap(m)) s += 'x';
      return s + sqName(to);
    }

    san(m, legal) {
      let s = this.sanBase(m, legal);
      this.make(m);
      if (this.inCheck()) s += this.legal().length ? '+' : '#';
      this.unmake();
      return s;
    }

    moveFromSan(str) {
      const clean = String(str).replace(/[+#!?]/g, '').replace(/0/g, 'O').replace(/=?([QRBN])$/, '=$1');
      const legal = this.legal();
      for (const m of legal) if (this.sanBase(m, legal) === clean) return m;
      return 0;
    }

    uci(m) {
      return sqName(mFrom(m)) + sqName(mTo(m)) + (mPromo(m) ? PIECE_CHARS[mPromo(m)].toLowerCase() : '');
    }

    moveFromUci(str) {
      const from = sqFromName(str.slice(0, 2)), to = sqFromName(str.slice(2, 4));
      const promo = str.length > 4 ? PIECE_CHARS.indexOf(str[4].toUpperCase()) : 0;
      for (const m of this.legal()) {
        if (mFrom(m) === from && mTo(m) === to && mPromo(m) === promo) return m;
      }
      return 0;
    }
  }

  /**
   * Notation für die Anzeige. Deutsch: Figurenbuchstaben K D T L S und 0-0. Englisch: die SAN bleibt, wie sie ist
   * (K Q R B N, O-O). Der Name stammt aus der Zeit, als es nur die deutsche Fassung gab.
   */
  function sanDe(san) {
    const i18n = (root.SC && root.SC.I18n) || null;
    if (i18n && i18n.lang === 'en') return san;
    return san.replace(/O-O-O/, '0-0-0').replace(/O-O/, '0-0')
      .replace(/[QRBN]/g, (c) => ({ Q: 'D', R: 'T', B: 'L', N: 'S' }[c]));
  }

  /** Position aus Startstellung und UCI-Zugliste aufbauen (mit vollständiger Historie). */
  function replay(startFen, uciMoves) {
    const pos = new Position(startFen || START_FEN);
    for (const u of uciMoves || []) {
      const m = pos.moveFromUci(u);
      if (!m) throw new Error('Unzulässiger Zug in der Zugliste: ' + u);
      pos.make(m);
    }
    return pos;
  }

  const SC = root.SC = root.SC || {};
  SC.Chess = {
    Position, START_FEN, WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
    F_EP, F_CASTLE, F_DOUBLE, VALUE, PIECE_CHARS, KNIGHT_D, KING_D, BISHOP_D, ROOK_D,
    mk, mFrom, mTo, mPiece, mCap, mPromo, mFlags, sqName, sqFromName, sanDe, replay,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Chess;
})(typeof self !== 'undefined' ? self : globalThis);
