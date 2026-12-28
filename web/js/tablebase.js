/* Schachcoach – exaktes Endspielwissen: Dame gegen König (KQK), Turm gegen König (KRK), Bauer gegen König (KPK).
 * Die Tabellen entstehen beim ersten Gebrauch durch Rückwärtsanalyse (vom Matt bzw. von der Umwandlung aus) und
 * bleiben dann im Speicher – es gibt keine Datendateien. Läuft im Fenster, im Web Worker und unter Node.
 *
 * Aufbau einer Tabelle: ein Byte je Stellung, Index = Zugrecht | wK << 1 | sK << 7 | Figur << 13 (Felder 0…63 = a1…h8).
 * Die stärkere Seite ist in der Tabelle immer Weiß; hat Schwarz die Figur, wird die Stellung gespiegelt.
 *   0   = Remis
 *   n>0 = die stärkere Seite gewinnt, n − 1 Halbzüge bis zum Matt (KQK, KRK) bzw. bis zur gewinnenden Umwandlung (KPK)
 *   255 = unmögliche Stellung
 * KPK zählt bis zur Umwandlung in eine Dame oder einen Turm, die danach nicht sofort verloren geht und nicht patt setzt.
 * Läufer- und Springerumwandlung sind Remis; die Turmumwandlung zählt mit, weil sie in den seltenen Pattfällen
 * (z. B. Kf6, Bf7 gegen Kh7) der einzige sofortige Gewinnweg ist. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;

  const SIZE = 1 << 19, ILLEGAL = 255, NEVER = 255;
  const KINDS = ['KQK', 'KRK', 'KPK'];
  const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const QUEEN_DIRS = ROOK_DIRS.concat(BISHOP_DIRS);

  // Königszüge je Feld: KM[sq * 9] = Anzahl, danach die Zielfelder. ADJ[a * 64 + b] = 1, wenn a und b benachbart oder gleich sind.
  const KM = new Int8Array(64 * 9), ADJ = new Uint8Array(64 * 64);
  for (let s = 0; s < 64; s++) {
    let n = 0;
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        const f = (s & 7) + df, r = (s >> 3) + dr;
        if (f < 0 || f > 7 || r < 0 || r > 7) continue;
        ADJ[s * 64 + r * 8 + f] = 1;
        if (df || dr) KM[s * 9 + 1 + n++] = r * 8 + f;
      }
    }
    KM[s * 9] = n;
  }

  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const tables = {}, stats = {};

  /** Felder, die eine Linienfigur auf `pc` angreift; nur der eigene König `wk` versperrt (der gegnerische wird durchleuchtet). */
  function sliderAttacks(att, dirs, pc, wk) {
    att.fill(0);
    for (let d = 0; d < dirs.length; d++) {
      let f = (pc & 7) + dirs[d][0], r = (pc >> 3) + dirs[d][1];
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const t = r * 8 + f;
        if (t === wk) break;
        att[t] = 1;
        f += dirs[d][0]; r += dirs[d][1];
      }
    }
  }

  /** Greift eine Linienfigur auf `pc` das Feld `t` an (nur `wk` versperrt)? */
  function sliderHits(queen, pc, t, wk) {
    const df = (t & 7) - (pc & 7), dr = (t >> 3) - (pc >> 3);
    if (!df && !dr) return false;
    const straight = !df || !dr, diagonal = Math.abs(df) === Math.abs(dr);
    if (!(straight || (queen && diagonal))) return false;
    const step = Math.sign(dr) * 8 + Math.sign(df);
    for (let s = pc + step; s !== t; s += step) if (s === wk) return false;
    return true;
  }

  /** Gewinnt Weiß nach der Umwandlung auf `sq`? (Nein, wenn die Figur sofort geschlagen wird oder Schwarz patt ist.) */
  function promoWins(queen, wk, bk, sq) {
    if (ADJ[bk * 64 + sq] && !ADJ[wk * 64 + sq]) return false;
    for (let i = KM[bk * 9]; i > 0; i--) {
      const t = KM[bk * 9 + i];
      if (ADJ[t * 64 + wk] || t === sq || sliderHits(queen, sq, t, wk)) continue;
      return true;
    }
    return sliderHits(queen, sq, bk, wk); // kein Zug: Matt gewinnt, Patt nicht
  }

  /** Rückwärtsanalyse für König und Dame/Turm gegen König: Abstand zum Matt in Halbzügen. */
  function buildMate(queen) {
    const val = new Uint8Array(SIZE).fill(ILLEGAL), cnt = new Uint8Array(SIZE >> 1);
    const queue = new Int32Array(SIZE), att = new Uint8Array(64);
    const dirs = queen ? QUEEN_DIRS : ROOK_DIRS;
    let head = 0, tail = 0;
    for (let pc = 0; pc < 64; pc++) {
      for (let wk = 0; wk < 64; wk++) {
        if (wk === pc) continue;
        sliderAttacks(att, dirs, pc, wk);
        const guarded = ADJ[pc * 64 + wk];
        for (let bk = 0; bk < 64; bk++) {
          if (bk === pc || ADJ[wk * 64 + bk]) continue;
          const idx = (wk << 1) | (bk << 7) | (pc << 13);
          if (!att[bk]) val[idx] = 0; // Weiß am Zug: Schwarz darf nicht im Schach stehen
          let moves = 0, capture = false;
          for (let i = KM[bk * 9]; i > 0; i--) {
            const t = KM[bk * 9 + i];
            if (ADJ[t * 64 + wk]) continue;
            if (t === pc) { if (!guarded) capture = true; continue; }
            if (!att[t]) moves++;
          }
          val[idx | 1] = 0;
          if (capture) cnt[idx >> 1] = NEVER;
          else if (!moves) {
            if (att[bk]) { val[idx | 1] = 1; queue[tail++] = idx | 1; } else cnt[idx >> 1] = NEVER; // Matt bzw. Patt
          } else cnt[idx >> 1] = moves;
        }
      }
    }
    while (head < tail) {
      const idx = queue[head++], v = val[idx] + 1;
      const wk = (idx >> 1) & 63, bk = (idx >> 7) & 63, pc = idx >> 13;
      if (idx & 1) {
        // Schwarz am Zug und verloren: jede weiße Vorgängerstellung gewinnt
        for (let i = KM[wk * 9]; i > 0; i--) {
          const s = KM[wk * 9 + i];
          if (s === pc || s === bk) continue;
          const p = (s << 1) | (bk << 7) | (pc << 13);
          if (val[p] === 0) { val[p] = v; queue[tail++] = p; }
        }
        for (let d = 0; d < dirs.length; d++) {
          let f = (pc & 7) + dirs[d][0], r = (pc >> 3) + dirs[d][1];
          while (f >= 0 && f < 8 && r >= 0 && r < 8) {
            const t = r * 8 + f;
            if (t === wk || t === bk) break;
            const p = (wk << 1) | (bk << 7) | (t << 13);
            if (val[p] === 0) { val[p] = v; queue[tail++] = p; }
            f += dirs[d][0]; r += dirs[d][1];
          }
        }
      } else {
        // Weiß am Zug und gewinnt: schwarzen Vorgängern bleibt ein Ausweg weniger
        for (let i = KM[bk * 9]; i > 0; i--) {
          const s = KM[bk * 9 + i];
          if (s === wk || s === pc) continue;
          const p = 1 | (wk << 1) | (s << 7) | (pc << 13);
          if (val[p] !== 0 || cnt[p >> 1] === NEVER) continue;
          if (--cnt[p >> 1] === 0) { val[p] = v; queue[tail++] = p; }
        }
      }
    }
    return val;
  }

  /** Rückwärtsanalyse für König und Bauer gegen König: Abstand zur gewinnenden Umwandlung in Halbzügen. */
  function buildPawn() {
    const val = new Uint8Array(SIZE).fill(ILLEGAL), cnt = new Uint8Array(SIZE >> 1);
    const queue = new Int32Array(SIZE);
    let head = 0, tail = 0;
    const promos = [];
    for (let p = 8; p < 56; p++) {
      const pf = p & 7;
      const a1 = pf > 0 ? p + 7 : -1, a2 = pf < 7 ? p + 9 : -1;
      for (let wk = 0; wk < 64; wk++) {
        if (wk === p) continue;
        const guarded = ADJ[p * 64 + wk];
        for (let bk = 0; bk < 64; bk++) {
          if (bk === p || ADJ[wk * 64 + bk]) continue;
          const idx = (wk << 1) | (bk << 7) | (p << 13);
          const check = bk === a1 || bk === a2;
          if (!check) {
            val[idx] = 0;
            const to = p + 8;
            if (p >= 48 && to !== wk && to !== bk && (promoWins(true, wk, bk, to) || promoWins(false, wk, bk, to))) promos.push(idx);
          }
          let moves = 0, capture = false;
          for (let i = KM[bk * 9]; i > 0; i--) {
            const t = KM[bk * 9 + i];
            if (ADJ[t * 64 + wk]) continue;
            if (t === p) { if (!guarded) capture = true; continue; }
            if (t !== a1 && t !== a2) moves++;
          }
          val[idx | 1] = 0;
          if (capture) cnt[idx >> 1] = NEVER;
          else if (!moves) {
            if (check) { val[idx | 1] = 1; queue[tail++] = idx | 1; } else cnt[idx >> 1] = NEVER;
          } else cnt[idx >> 1] = moves;
        }
      }
    }
    for (const idx of promos) { val[idx] = 2; queue[tail++] = idx; }
    while (head < tail) {
      const idx = queue[head++], v = val[idx] + 1;
      const wk = (idx >> 1) & 63, bk = (idx >> 7) & 63, p = idx >> 13;
      if (idx & 1) {
        for (let i = KM[wk * 9]; i > 0; i--) {
          const s = KM[wk * 9 + i];
          if (s === p || s === bk) continue;
          const q = (s << 1) | (bk << 7) | (p << 13);
          if (val[q] === 0) { val[q] = v; queue[tail++] = q; }
        }
        // Bauernzüge zurücknehmen: ein Schritt, von der vierten Reihe auch der Doppelschritt
        const from = p - 8;
        if (from >= 8 && from !== wk && from !== bk) {
          let q = (wk << 1) | (bk << 7) | (from << 13);
          if (val[q] === 0) { val[q] = v; queue[tail++] = q; }
          const from2 = p - 16;
          if ((p >> 3) === 3 && from2 !== wk && from2 !== bk) {
            q = (wk << 1) | (bk << 7) | (from2 << 13);
            if (val[q] === 0) { val[q] = v; queue[tail++] = q; }
          }
        }
      } else {
        for (let i = KM[bk * 9]; i > 0; i--) {
          const s = KM[bk * 9 + i];
          if (s === wk || s === p) continue;
          const q = 1 | (wk << 1) | (s << 7) | (p << 13);
          if (val[q] !== 0 || cnt[q >> 1] === NEVER) continue;
          if (--cnt[q >> 1] === 0) { val[q] = v; queue[tail++] = q; }
        }
      }
    }
    return val;
  }

  /** Erzeugt die Tabelle (falls noch nicht vorhanden) und liefert { kind, ms, bytes, maxPlies }. */
  function generate(kind) {
    if (KINDS.indexOf(kind) < 0) throw new Error('Unbekannte Endspieltabelle: ' + kind);
    if (!tables[kind]) {
      const t0 = now();
      const val = kind === 'KPK' ? buildPawn() : buildMate(kind === 'KQK');
      let max = 0;
      for (let i = 0; i < SIZE; i++) if (val[i] !== ILLEGAL && val[i] > max) max = val[i];
      tables[kind] = val;
      stats[kind] = { kind, ms: Math.round((now() - t0) * 10) / 10, bytes: val.byteLength, maxPlies: max - 1 };
    }
    return stats[kind];
  }

  function ready(kind) {
    if (kind === undefined) return KINDS.every((k) => !!tables[k]);
    return !!tables[kind];
  }

  /** Gibt den Speicher einer Tabelle (oder aller) wieder frei; beim nächsten Gebrauch wird neu gerechnet. */
  function release(kind) {
    for (const k of KINDS) if (kind === undefined || kind === k) { delete tables[k]; delete stats[k]; }
  }

  function info() { return KINDS.map((k) => stats[k] || { kind: k, ms: null, bytes: 0, maxPlies: null }); }

  // ---------- Stellungen einordnen ----------

  /** Welches Endspiel ist das? Liefert { kind, strong, wk, bk, x } (Felder schon in Tabellensicht) oder null. */
  function classify(pos) {
    const b = pos.board;
    let extra = 0, type = 0, color = 0, sq = -1;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || (p & 7) === C.KING) continue;
      if (++extra > 1) return null;
      type = p & 7; color = p >> 3; sq = s;
    }
    if (!extra) return { kind: 'KK', strong: 0, wk: 0, bk: 0, x: 0 };
    const kind = type === C.QUEEN ? 'KQK' : type === C.ROOK ? 'KRK' : type === C.PAWN ? 'KPK' : 'KmK';
    const to64 = (s) => ((s >> 4) << 3) | (s & 7);
    const flip = color === C.BLACK ? 56 : 0;
    return {
      kind, strong: color,
      wk: to64(pos.king[color]) ^ flip, bk: to64(pos.king[color ^ 1]) ^ flip, x: to64(sq) ^ flip,
    };
  }

  /** Die Lage aus Sicht der Seite am Zug: { kind, result, plies } oder null, wenn die Stellung in keiner Tabelle steht. */
  function lookup(pos) {
    const c = classify(pos);
    if (!c) return null;
    if (c.kind === 'KK' || c.kind === 'KmK') return { kind: c.kind, result: 'draw', plies: null, strong: c.strong };
    const t = tables[c.kind] || (generate(c.kind), tables[c.kind]);
    const strongToMove = pos.side === c.strong;
    const v = t[(strongToMove ? 0 : 1) | (c.wk << 1) | (c.bk << 7) | (c.x << 13)];
    if (v === ILLEGAL) return null;
    if (v === 0) return { kind: c.kind, result: 'draw', plies: null, strong: c.strong };
    return { kind: c.kind, result: strongToMove ? 'win' : 'loss', plies: v - 1, strong: c.strong };
  }

  /** Lage nach einer Umwandlung, ohne die Matt-Tabellen zu brauchen: Figur sofort weg oder Patt = Remis, sonst verloren. */
  function afterPromotion(pos) {
    const c = classify(pos);
    if (!c || (c.kind !== 'KQK' && c.kind !== 'KRK')) return { result: 'draw', plies: null };
    const legal = pos.legal();
    if (!legal.length) return pos.inCheck() ? { result: 'loss', plies: 0 } : { result: 'draw', plies: null };
    for (const m of legal) if (C.mCap(m)) return { result: 'draw', plies: null };
    return { result: 'loss', plies: 0 };
  }

  const movesOf = (plies) => (plies === null || plies === undefined ? null : (plies + 1) >> 1);
  const RANK = { win: 2, draw: 1, loss: 0 };

  /**
   * Auskunft zu einer Stellung:
   *   { kind, result: 'win'|'draw'|'loss' (Seite am Zug), plies, dtm | dtc (in Zügen der gewinnenden Seite),
   *     best: [uci …] (alle gleichwertig besten Züge), moves: [{ uci, san, result, plies, dtm|dtc }] }
   * dtm = Züge bis zum Matt (KQK, KRK), dtc = Züge bis zur gewinnenden Umwandlung (KPK). null außerhalb der Tabellen.
   */
  function probe(pos) {
    if (typeof pos === 'string') pos = new C.Position(pos);
    const here = lookup(pos);
    if (!here) return null;
    const metric = here.kind === 'KPK' ? 'dtc' : 'dtm';
    const out = { kind: here.kind, result: here.result, plies: here.plies, strong: here.strong, best: [], moves: [] };
    out[metric] = movesOf(here.plies);
    const legal = pos.legal();
    let top = null;
    for (const m of legal) {
      const san = pos.san(m, legal), uci = pos.uci(m);
      pos.make(m);
      const child = here.kind === 'KPK' && C.mPromo(m) ? afterPromotion(pos) : lookup(pos);
      pos.unmake();
      if (!child) continue;
      const result = child.result === 'loss' ? 'win' : child.result === 'win' ? 'loss' : 'draw';
      const plies = child.plies === null ? null : child.plies + 1;
      const e = { uci, san, result, plies, promo: C.mPromo(m) };
      e[metric] = movesOf(plies);
      out.moves.push(e);
      if (!top || better(e, top)) top = e;
    }
    if (top) {
      const equal = out.moves.filter((e) => !better(top, e));
      // Dame und Turm gewinnen beide: als bester Zug gilt die Dame
      const queens = new Set(equal.filter((e) => e.promo === C.QUEEN).map((e) => e.uci.slice(0, 4)));
      out.best = equal.filter((e) => !(e.promo === C.ROOK && queens.has(e.uci.slice(0, 4)))).map((e) => e.uci);
    }
    for (const e of out.moves) delete e.promo;
    return out;
  }

  /** Ist Zug a echt besser als Zug b? Gewinn schlägt Remis schlägt Verlust; schneller gewinnen, länger standhalten. */
  function better(a, b) {
    if (a.result !== b.result) return RANK[a.result] > RANK[b.result];
    if (a.result === 'win') return a.plies < b.plies;
    if (a.result === 'loss') return a.plies > b.plies;
    return false;
  }

  /** Welche Tabelle gehört zur Stellung? 'KQK' | 'KRK' | 'KPK' oder null. */
  function kindOf(pos) {
    if (typeof pos === 'string') pos = new C.Position(pos);
    const c = classify(pos);
    return c && KINDS.indexOf(c.kind) >= 0 ? c.kind : null;
  }

  /**
   * Rohwert aus der Tabelle, Felder 0…63 in Tabellensicht (die stärkere Seite ist Weiß):
   * 0 = Remis, n > 0 = Gewinn der stärkeren Seite in n − 1 Halbzügen, 255 = unmögliche Stellung.
   */
  function value(kind, strongToMove, wk, bk, x) {
    const t = tables[kind] || (generate(kind), tables[kind]);
    return t[(strongToMove ? 0 : 1) | (wk << 1) | (bk << 7) | (x << 13)];
  }

  SC.Tablebase = { KINDS, ILLEGAL, generate, ready, release, info, probe, lookup, kindOf, classify, value };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Tablebase;
})(typeof self !== 'undefined' ? self : globalThis);
