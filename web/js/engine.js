/* Schachcoach – Schachcomputer: Stellungsbewertung und Alpha-Beta-Suche.
 * Dient als Gegner (sechs Spielstärken) und als Analysewerkzeug des Coachs. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;
  const { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING } = C;

  const INF = 32000, MATE = 30000, MATE_BOUND = 29000;
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PHASE = [0, 0, 1, 1, 2, 4, 0];

  // Feldtabellen aus Sicht von Weiß, oberste Zeile = 8. Reihe
  const T = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
      0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
      -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
      0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
      -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
  };
  // PST[figur (1..14)][feld 0x88]; Index 7 bzw. 15 = König im Endspiel
  const PST = [];
  for (let p = 0; p < 16; p++) PST.push(new Int16Array(128));
  for (let t = 1; t <= 7; t++) {
    for (let i = 0; i < 64; i++) {
      const sq = ((7 - (i >> 3)) << 4) + (i & 7);
      PST[t][sq] = T[t][i];
      PST[t + 8][sq ^ 0x70] = T[t][i];
    }
  }
  const PASSED_MG = [0, 5, 10, 15, 25, 40, 60, 0];
  const PASSED_EG = [0, 10, 20, 35, 60, 100, 150, 0];

  const wCount = new Int8Array(10), bCount = new Int8Array(10);
  const wMin = new Int8Array(10), bMax = new Int8Array(10);
  const wMax = new Int8Array(10), bMin = new Int8Array(10);
  // Felder rund um die Könige (Königszone) für die Bewertung der Königssicherheit
  const zoneW = new Uint8Array(128), zoneB = new Uint8Array(128);
  const ATT_WEIGHT = [0, 0, 2, 2, 3, 5, 0];
  const PASSED_KING = [0, 0, 2, 5, 9, 14, 20, 0];

  function markZone(zone, ksq, dir, v) {
    zone[ksq] = v;
    for (let i = 0; i < 8; i++) { const s = ksq + C.KING_D[i]; if (!(s & 0x88)) zone[s] = v; }
    // dazu die drei Felder zwei Reihen vor dem König
    for (let df = -1; df <= 1; df++) { const s = ksq + 2 * dir + df; if (!(s & 0x88)) zone[s] = v; }
  }

  /** Bewertung in Hundertstel Bauern aus Sicht der Seite am Zug. */
  function evaluate(pos) {
    const b = pos.board;
    let mg = 0, eg = 0, phase = 0;
    let wB = 0, bB = 0, wNpm = 0, bNpm = 0, wPawns = 0, bPawns = 0, wQ = 0, bQ = 0;
    let wBishopSq = 0, bBishopSq = 0;
    for (let f = 0; f < 10; f++) { wCount[f] = 0; bCount[f] = 0; wMin[f] = 9; bMax[f] = -1; wMax[f] = -1; bMin[f] = 9; }
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const t = p & 7;
      if (t !== PAWN) {
        if (p < 8) { wNpm += VAL[t]; if (t === QUEEN) wQ++; } else { bNpm += VAL[t]; if (t === QUEEN) bQ++; }
        continue;
      }
      const f = (sq & 7) + 1, r = sq >> 4;
      if (p === PAWN) { wPawns++; wCount[f]++; if (r < wMin[f]) wMin[f] = r; if (r > wMax[f]) wMax[f] = r; }
      else { bPawns++; bCount[f]++; if (r > bMax[f]) bMax[f] = r; if (r < bMin[f]) bMin[f] = r; }
    }
    const wk = pos.king[WHITE], bk = pos.king[BLACK];
    markZone(zoneW, wk, 16, 1); markZone(zoneB, bk, -16, 1);
    // Angriff auf den gegnerischen König: Zahl der beteiligten Figuren und gewichtete Treffer in der Königszone
    let wAttackers = 0, wUnits = 0, bAttackers = 0, bUnits = 0;
    const WP = PAWN, BP = PAWN | 8;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const t = p & 7, white = p < 8, sign = white ? 1 : -1;
      const f = (sq & 7) + 1, r = sq >> 4;
      let m = VAL[t], e = VAL[t];
      phase += PHASE[t];
      if (t === KING) { m = PST[p][sq]; e = PST[p + 1][sq]; }
      else { const v = PST[p][sq]; m += v; e += v; }
      if (t === PAWN) {
        const own = white ? wCount : bCount;
        if (own[f] > 1) { m -= 10; e -= 18; }
        const lone = !own[f - 1] && !own[f + 1];
        if (lone) { m -= 12; e -= 14; }
        const dir = white ? 16 : -16, rr = white ? r : 7 - r;
        // gedeckt oder Seite an Seite: Bauernketten sind stabiler
        if (!lone) {
          const me = p;
          if (b[sq - dir - 1] === me || b[sq - dir + 1] === me) { m += 4 + rr; e += 4 + rr; }
          else if ((!((sq - 1) & 0x88) && b[sq - 1] === me) || (!((sq + 1) & 0x88) && b[sq + 1] === me)) { m += 3; e += 2; }
        }
        const passed = white
          ? (bMax[f - 1] <= r && bMax[f] <= r && bMax[f + 1] <= r)
          : (wMin[f - 1] >= r && wMin[f] >= r && wMin[f + 1] >= r);
        if (passed) {
          let pm = PASSED_MG[rr], pe = PASSED_EG[rr];
          const front = sq + dir;
          const blocker = b[front];
          // vom Gegner blockiert: deutlich weniger wert
          if (blocker && (blocker < 8) !== white) { pm -= pm >> 2; pe -= pe / 3 | 0; }
          // von einem eigenen Bauern gestützt
          if (b[sq - dir - 1] === p || b[sq - dir + 1] === p || (!((sq - 1) & 0x88) && b[sq - 1] === p) || (!((sq + 1) & 0x88) && b[sq + 1] === p)) { pm += pm >> 2; pe += pe >> 2; }
          // Endspiel: eigener König nah, gegnerischer fern
          const ok = white ? wk : bk, ek = white ? bk : wk;
          const dOwn = Math.max(Math.abs((ok & 7) - (front & 7)), Math.abs((ok >> 4) - (front >> 4)));
          const dOpp = Math.max(Math.abs((ek & 7) - (front & 7)), Math.abs((ek >> 4) - (front >> 4)));
          pe += (dOpp - dOwn) * PASSED_KING[rr];
          // reines Bauernendspiel: Der gegnerische König holt den Bauern nicht mehr ein (Quadratregel)
          if ((white ? bNpm : wNpm) === 0 && !blocker) {
            const promo = (white ? 0x70 : 0) + (sq & 7);
            const steps = Math.min(5, 7 - rr);
            const kd = Math.max(Math.abs((ek & 7) - (promo & 7)), Math.abs((ek >> 4) - (promo >> 4)));
            const oppToMove = (pos.side === WHITE) !== white;
            let clear = true;
            for (let s = front; s !== promo + dir && !(s & 0x88); s += dir) if (b[s]) { clear = false; break; }
            if (clear && kd - (oppToMove ? 1 : 0) > steps) pe += 400;
          }
          m += pm; e += pe;
        }
      } else if (t === KNIGHT) {
        let mob = 0, hits = 0;
        const zone = white ? zoneB : zoneW;
        for (let i = 0; i < 8; i++) {
          const s = sq + C.KNIGHT_D[i];
          if (s & 0x88) continue;
          if (!b[s] || (b[s] < 8) !== white) mob++;
          if (zone[s]) hits++;
        }
        m += (mob - 4) * 4; e += (mob - 4) * 4;
        if (hits) { if (white) { wAttackers++; wUnits += 2 + hits; } else { bAttackers++; bUnits += 2 + hits; } }
        // Vorposten: vom Bauern gedeckt und von keinem gegnerischen Bauern mehr zu vertreiben
        const rr = white ? r : 7 - r;
        if (rr >= 3 && rr <= 5) {
          const dir = white ? 16 : -16;
          if (b[sq - dir - 1] === (white ? WP : BP) || b[sq - dir + 1] === (white ? WP : BP)) {
            const safe = white ? (bMax[f - 1] <= r && bMax[f + 1] <= r) : (wMin[f - 1] >= r && wMin[f + 1] >= r);
            if (safe) { m += 22; e += 12; }
          }
        }
      } else if (t === KING) {
        // Bauernschutz vor dem König (nur im Mittelspiel relevant)
        const own = white ? PAWN : (PAWN | 8), dir = white ? 16 : -16;
        const home = white ? r <= 1 : r >= 6;
        if (home) {
          let shield = 0;
          for (let df = -1; df <= 1; df++) {
            const s1 = sq + dir + df, s2 = s1 + dir;
            if (!(s1 & 0x88) && b[s1] === own) shield += 12;
            else if (!(s2 & 0x88) && b[s2] === own) shield += 6;
            else if (!(s1 & 0x88)) shield -= 10;
          }
          m += shield;
        } else m -= 20;
        // König in der Mitte ohne Rochaderecht, solange die gegnerische Dame auf dem Brett ist
        if ((white ? bQ : wQ) && f >= 4 && f <= 6) {
          const rights = white ? pos.castle & 3 : (pos.castle >> 2) & 3;
          if (!rights) m -= 70; else if (rights === 2) m -= 25;
        }
        // offene und halboffene Linien am König laden Türme und Dame ein
        if (white ? bNpm >= 500 : wNpm >= 500) {
          const ownC = white ? wCount : bCount, oppC = white ? bCount : wCount;
          for (let ff = f - 1; ff <= f + 1; ff++) {
            if (ff < 1 || ff > 8) continue;
            if (!ownC[ff]) m -= oppC[ff] ? 9 : 16;
          }
        }
      } else {
        let mob = 0, hits = 0;
        const zone = white ? zoneB : zoneW;
        if (t !== ROOK) {
          for (let i = 0; i < 4; i++) {
            const d = C.BISHOP_D[i];
            let s = sq + d;
            while (!(s & 0x88)) {
              if (zone[s]) hits++;
              if (b[s]) { if ((b[s] < 8) !== white) mob++; break; }
              mob++; s += d;
            }
          }
        }
        if (t !== BISHOP) {
          for (let i = 0; i < 4; i++) {
            const d = C.ROOK_D[i];
            let s = sq + d;
            while (!(s & 0x88)) {
              if (zone[s]) hits++;
              if (b[s]) { if ((b[s] < 8) !== white) mob++; break; }
              mob++; s += d;
            }
          }
        }
        if (hits) {
          const u = ATT_WEIGHT[t] + (hits > 4 ? 4 : hits);
          if (white) { wAttackers++; wUnits += u; } else { bAttackers++; bUnits += u; }
        }
        if (t === BISHOP) {
          m += (mob - 6) * 4; e += (mob - 6) * 4;
          if (white) { wB++; wBishopSq = sq; } else { bB++; bBishopSq = sq; }
        } else if (t === ROOK) {
          m += (mob - 6) * 2; e += (mob - 6) * 4;
          const own = white ? wCount : bCount, opp = white ? bCount : wCount;
          if (!own[f]) { m += opp[f] ? 10 : 20; e += 10; }
          if (white ? r === 6 : r === 1) { m += 10; e += 20; }
        } else {
          m += (mob - 10); e += (mob - 10) * 2;
        }
      }
      mg += sign * m; eg += sign * e;
    }
    markZone(zoneW, wk, 16, 0); markZone(zoneB, bk, -16, 0);
    // Königsangriff zählt erst, wenn mehrere Figuren beteiligt sind; ohne Dame ist er viel harmloser
    if (wAttackers >= 2) { let d = (wUnits * wUnits) >> 1; if (d > 320) d = 320; mg += wQ ? d : d >> 2; }
    if (bAttackers >= 2) { let d = (bUnits * bUnits) >> 1; if (d > 320) d = 320; mg -= bQ ? d : d >> 2; }
    if (wB >= 2) { mg += 30; eg += 45; }
    if (bB >= 2) { mg -= 30; eg -= 45; }
    if (phase > 24) phase = 24;
    let score = ((mg * phase + eg * (24 - phase)) / 24) | 0;
    // Remisnähe: ohne Bauern und mit weniger als einem Turm Mehrbesitz ist ein Sieg kaum zu erzwingen
    if (score > 0 ? (!wPawns && wNpm - bNpm < 400) : (!bPawns && bNpm - wNpm < 400)) score = (score / 8) | 0;
    // ungleichfarbige Läufer ohne weitere Figuren: der Mehrbauer reicht oft nicht
    else if (wB === 1 && bB === 1 && wNpm === VAL[BISHOP] && bNpm === VAL[BISHOP] &&
      (((wBishopSq >> 4) + (wBishopSq & 7)) & 1) !== (((bBishopSq >> 4) + (bBishopSq & 7)) & 1)) score = (score / 2) | 0;
    return (pos.side === WHITE ? score : -score) + 10;
  }

  // ---------- Suche ----------

  const TT_BITS = 18, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  const ttLo = new Int32Array(TT_SIZE), ttHi = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE);
  const ttScore = new Int16Array(TT_SIZE), ttDepth = new Int8Array(TT_SIZE), ttFlag = new Int8Array(TT_SIZE);
  const EXACT = 1, LOWER = 2, UPPER = 3;
  const MAX_PLY = 64;
  const killers = new Int32Array(MAX_PLY * 2);
  const history = new Int32Array(16 * 128);
  const HIST_MAX = 16384;
  const pvTable = [];
  for (let i = 0; i < MAX_PLY + 1; i++) pvTable.push(new Int32Array(MAX_PLY + 1));
  const pvLen = new Int32Array(MAX_PLY + 1);
  const evalStack = new Int32Array(MAX_PLY + 2);
  const quietStack = [];
  for (let i = 0; i < MAX_PLY + 1; i++) quietStack.push(new Int32Array(64));
  // Spätzug-Reduktion: je tiefer und je später der Zug in der Sortierung, desto stärker gekürzt
  const LMR = [];
  for (let d = 0; d < 64; d++) {
    LMR.push(new Int8Array(64));
    for (let n = 0; n < 64; n++) LMR[d][n] = d && n ? Math.floor(0.5 + Math.log(d) * Math.log(n) / 2.4) : 0;
  }
  // Zwischenspeicher für Stellungsbewertungen (dieselbe Stellung wird in der Suche oft mehrfach bewertet)
  const EC_BITS = 16, EC_SIZE = 1 << EC_BITS, EC_MASK = EC_SIZE - 1;
  const ecLo = new Int32Array(EC_SIZE), ecHi = new Int32Array(EC_SIZE), ecVal = new Int16Array(EC_SIZE);

  let nodes = 0, deadline = 0, stopped = false, rootExclude = null, rootOnly = null;

  function clearTables() {
    ttLo.fill(0); ttHi.fill(0); ttMove.fill(0); ttDepth.fill(0); ttFlag.fill(0);
    ecLo.fill(0); ecHi.fill(0);
    killers.fill(0); history.fill(0);
  }

  function evalCached(pos) {
    const i = pos.lo & EC_MASK;
    if (ecLo[i] === pos.lo && ecHi[i] === pos.hi) return ecVal[i];
    const v = evaluate(pos);
    ecLo[i] = pos.lo; ecHi[i] = pos.hi; ecVal[i] = v;
    return v;
  }

  // ----- Abtauschrechnung (SEE): Was bleibt übrig, wenn auf einem Feld der Reihe nach geschlagen wird? -----

  const SVAL = [0, 100, 320, 330, 500, 900, 10000];
  const seeGain = new Int32Array(40), seeSq = new Int32Array(40), seePc = new Int32Array(40);

  /** Feld der am wenigsten wertvollen Figur der Farbe `side`, die `sq` angreift (−1: keine). */
  function leastAttacker(b, sq, side) {
    const c = side << 3;
    const pw = PAWN | c;
    let s = sq + (side === WHITE ? -15 : 15);
    if (!(s & 0x88) && b[s] === pw) return s;
    s = sq + (side === WHITE ? -17 : 17);
    if (!(s & 0x88) && b[s] === pw) return s;
    const kn = KNIGHT | c;
    for (let i = 0; i < 8; i++) { s = sq + C.KNIGHT_D[i]; if (!(s & 0x88) && b[s] === kn) return s; }
    const bi = BISHOP | c, ro = ROOK | c, qu = QUEEN | c;
    let queen = -1;
    for (let i = 0; i < 4; i++) {
      const d = C.BISHOP_D[i];
      s = sq + d;
      while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === bi) return s; if (p === qu) queen = s; break; } s += d; }
    }
    for (let i = 0; i < 4; i++) {
      const d = C.ROOK_D[i];
      s = sq + d;
      while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === ro) return s; if (p === qu) queen = s; break; } s += d; }
    }
    if (queen >= 0) return queen;
    const kg = KING | c;
    for (let i = 0; i < 8; i++) { s = sq + C.KING_D[i]; if (!(s & 0x88) && b[s] === kg) return s; }
    return -1;
  }

  /** Materialbilanz des Schlagzugs `m` nach vollständigem Abtausch auf dem Zielfeld (aus Sicht des Ziehenden). */
  function see(pos, m) {
    const b = pos.board;
    const from = m & 127, to = (m >> 7) & 127, piece = (m >> 14) & 15, cap = (m >> 18) & 15;
    let n = 0, d = 0, side = (piece >> 3) ^ 1, cur = SVAL[piece & 7];
    seeGain[0] = SVAL[cap & 7];
    seeSq[n] = from; seePc[n++] = piece; b[from] = 0;
    for (;;) {
      const s = leastAttacker(b, to, side);
      if (s < 0) break;
      d++;
      seeGain[d] = cur - seeGain[d - 1];
      cur = SVAL[b[s] & 7];
      seeSq[n] = s; seePc[n++] = b[s]; b[s] = 0;
      side ^= 1;
      if (d > 30) break;
    }
    while (n--) b[seeSq[n]] = seePc[n];
    while (d > 0) { if (-seeGain[d] < seeGain[d - 1]) seeGain[d - 1] = -seeGain[d]; d--; }
    return seeGain[0];
  }

  const GOOD_CAPTURE = 1000000, BAD_CAPTURE = -1000000;

  function captureScore(pos, m) {
    const cap = (m >> 18) & 15, promo = (m >> 22) & 15, piece = (m >> 14) & 7;
    const mvv = SVAL[cap & 7] * 16 - (piece === KING ? 0 : SVAL[piece]);
    // nur „verdächtige“ Schlagzüge (wertvollere Figur schlägt geringere) genau nachrechnen
    if (!promo && !((m >> 26) & 1) && piece !== KING && SVAL[cap & 7] + 50 < SVAL[piece] && see(pos, m) < 0) return BAD_CAPTURE + mvv;
    return GOOD_CAPTURE + mvv + (promo ? 5000 : 0);
  }

  function scoreMoves(pos, moves, ttm, ply) {
    const scores = new Int32Array(moves.length);
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      if (m === ttm) { scores[i] = 1 << 30; continue; }
      const cap = (m >> 18) & 15, promo = (m >> 22) & 15;
      if (cap) scores[i] = captureScore(pos, m);
      else if (promo) scores[i] = promo === QUEEN ? 900000 : BAD_CAPTURE - 1000 + promo;
      else if (ply < MAX_PLY && killers[ply * 2] === m) scores[i] = 800000;
      else if (ply < MAX_PLY && killers[ply * 2 + 1] === m) scores[i] = 700000;
      else scores[i] = history[((m >> 14) & 15) * 128 + ((m >> 7) & 127)];
    }
    return scores;
  }

  function pickNext(moves, scores, i) {
    let best = i;
    for (let j = i + 1; j < moves.length; j++) if (scores[j] > scores[best]) best = j;
    if (best !== i) {
      const m = moves[i]; moves[i] = moves[best]; moves[best] = m;
      const s = scores[i]; scores[i] = scores[best]; scores[best] = s;
    }
    return moves[i];
  }

  function quiesce(pos, alpha, beta, ply, qdepth) {
    nodes++;
    if ((nodes & 2047) === 0 && Date.now() > deadline) stopped = true;
    if (stopped) return 0;
    const inCheck = qdepth < 2 && pos.inCheck();
    let best = -INF;
    if (!inCheck) {
      const stand = evalCached(pos);
      if (stand >= beta || ply >= MAX_PLY) return stand;
      if (stand > alpha) alpha = stand;
      best = stand;
    }
    const moves = pos.gen(!inCheck);
    const scores = scoreMoves(pos, moves, 0, MAX_PLY);
    const us = pos.side;
    let legalCount = 0;
    for (let i = 0; i < moves.length; i++) {
      const m = pickNext(moves, scores, i);
      if (!inCheck) {
        // verlustreiche Schlagzüge bringen in der Ruhesuche nichts
        if (scores[i] < 0) break;
        // Delta-Pruning: aussichtslose Schlagzüge überspringen
        const cap = (m >> 18) & 15;
        if (cap && best + VAL[cap & 7] + 200 < alpha && !((m >> 22) & 15)) continue;
      }
      pos.make(m);
      if (pos.attacked(pos.king[us], us ^ 1)) { pos.unmake(); continue; }
      legalCount++;
      const score = -quiesce(pos, -beta, -alpha, ply + 1, qdepth + 1);
      pos.unmake();
      if (stopped) return 0;
      if (score > best) {
        best = score;
        if (score > alpha) { alpha = score; if (score >= beta) break; }
      }
    }
    if (inCheck && !legalCount) return -MATE + ply;
    return best;
  }

  function negamax(pos, depth, alpha, beta, ply, allowNull) {
    pvLen[ply] = 0;
    if (ply > 0) {
      if (pos.half >= 100 || repeated(pos, ply) || pos.insufficientMaterial()) return 0;
      // Mattdistanz: schnelleres Matt zählt mehr
      if (alpha < -MATE + ply) alpha = -MATE + ply;
      if (beta > MATE - ply - 1) beta = MATE - ply - 1;
      if (alpha >= beta) return alpha;
    }
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0 || ply >= MAX_PLY - 1) return quiesce(pos, alpha, beta, ply, 0);
    nodes++;
    if ((nodes & 2047) === 0 && Date.now() > deadline) stopped = true;
    if (stopped) return 0;

    const idx = pos.lo & TT_MASK;
    let ttm = 0;
    const isPv = beta - alpha > 1;
    if (ttLo[idx] === pos.lo && ttHi[idx] === pos.hi) {
      ttm = ttMove[idx];
      if (ply > 0 && ttDepth[idx] >= depth && !isPv) {
        let s = ttScore[idx];
        if (s > MATE_BOUND) s -= ply; else if (s < -MATE_BOUND) s += ply;
        const flag = ttFlag[idx];
        if (flag === EXACT) return s;
        if (flag === LOWER && s >= beta) return s;
        if (flag === UPPER && s <= alpha) return s;
      }
    }

    let staticEval = -INF, improving = true;
    if (!inCheck) {
      staticEval = evalCached(pos);
      improving = ply < 2 || staticEval > evalStack[ply - 2];
      if (!isPv && ply > 0 && beta < MATE_BOUND && beta > -MATE_BOUND) {
        // Rückwärts-Futility: klar bessere Stellung in geringer Tiefe nicht weiter prüfen
        if (depth <= 4 && staticEval - (improving ? 80 : 110) * depth >= beta) return staticEval;
        // Nullzug: bringt selbst ein Freizug den Gegner nicht über beta, lohnt die Linie nicht
        if (allowNull && depth >= 3 && staticEval >= beta && hasPieces(pos)) {
          const R = 2 + (depth >> 2);
          pos.makeNull();
          const s = -negamax(pos, depth - 1 - R, -beta, -beta + 1, ply + 1, false);
          pos.unmakeNull();
          if (stopped) return 0;
          if (s >= beta) return s > MATE_BOUND ? beta : s;
        }
        // Razoring: hoffnungslos zurück, nur noch die Schlagzüge prüfen
        if (depth <= 2 && staticEval + 260 * depth <= alpha) {
          const s = quiesce(pos, alpha, beta, ply, 0);
          if (stopped) return 0;
          if (s <= alpha) return s;
        }
      }
    }
    evalStack[ply] = staticEval;
    // ohne Zug aus dem Stellungsspeicher lohnt die volle Tiefe noch nicht
    if (depth >= 5 && !ttm && !inCheck) depth--;

    const moves = pos.gen(false);
    const scores = scoreMoves(pos, moves, ttm, ply);
    const us = pos.side;
    const alphaOrig = alpha;
    const prunable = !isPv && !inCheck && ply > 0;
    const quiets = quietStack[ply];
    let best = -INF, bestMove = 0, legalCount = 0, quietCount = 0;
    const lmpLimit = improving ? 4 + 2 * depth * depth : 2 + depth * depth;
    for (let i = 0; i < moves.length; i++) {
      const m = pickNext(moves, scores, i);
      if (ply === 0) {
        if (rootExclude && rootExclude.indexOf(m) >= 0) continue;
        if (rootOnly && rootOnly.indexOf(m) < 0) continue;
      }
      const quiet = !((m >> 18) & 15) && !((m >> 22) & 15);
      // späte ruhige Züge in geringer Tiefe gar nicht erst ansehen
      if (prunable && quiet && depth <= 3 && legalCount > 0 && quietCount >= lmpLimit && best > -MATE_BOUND) continue;
      pos.make(m);
      if (pos.attacked(pos.king[us], us ^ 1)) { pos.unmake(); continue; }
      const gives = pos.inCheck();
      if (prunable && legalCount > 0 && !gives && best > -MATE_BOUND) {
        // Futility: ruhiger Zug, der die Bewertung nicht mehr über alpha heben kann
        if (quiet ? (depth <= 4 && staticEval + 70 + 90 * depth <= alpha) : (depth <= 2 && scores[i] < 0)) { pos.unmake(); continue; }
      }
      legalCount++;
      let score;
      if (legalCount === 1) {
        score = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, true);
      } else {
        let red = 0;
        if (depth >= 3 && legalCount > (isPv ? 4 : 2) && quiet && !inCheck && !gives) {
          red = LMR[depth < 63 ? depth : 63][legalCount < 63 ? legalCount : 63];
          if (isPv) red--;
          if (!improving) red++;
          const s = scores[i];
          if (s >= 700000) red--;
          else if (s > 3000) red--;
          else if (s < -3000) red++;
          if (red > depth - 2) red = depth - 2;
          if (red < 0) red = 0;
        }
        score = -negamax(pos, depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
        if (!stopped && score > alpha && (red || score < beta)) {
          score = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, true);
        }
      }
      pos.unmake();
      if (stopped) return 0;
      if (score > best) {
        best = score; bestMove = m;
        if (score > alpha) {
          alpha = score;
          const child = pvTable[ply + 1], mine = pvTable[ply], n = pvLen[ply + 1];
          mine[0] = m;
          for (let k = 0; k < n; k++) mine[k + 1] = child[k];
          pvLen[ply] = n + 1;
          if (score >= beta) {
            if (quiet) {
              if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; }
              // Verlauf: der Zug, der abschneidet, steigt; die vorher erfolglos probierten ruhigen Züge sinken
              let bonus = depth * depth * 12;
              if (bonus > 1800) bonus = 1800;
              let h = ((m >> 14) & 15) * 128 + ((m >> 7) & 127);
              history[h] += bonus - ((history[h] * bonus / HIST_MAX) | 0);
              for (let k = 0; k < quietCount; k++) {
                const q = quiets[k];
                h = ((q >> 14) & 15) * 128 + ((q >> 7) & 127);
                history[h] -= bonus + ((history[h] * bonus / HIST_MAX) | 0);
              }
            }
            break;
          }
        }
      }
      if (quiet && quietCount < 64) quiets[quietCount++] = m;
    }
    if (!legalCount) {
      if (ply === 0 && (rootExclude || rootOnly)) return -INF;
      return inCheck ? -MATE + ply : 0;
    }
    if (ply === 0 && (rootExclude || rootOnly)) return best; // eingeschränkte Suche nicht merken
    let store = best;
    if (store > MATE_BOUND) store += ply; else if (store < -MATE_BOUND) store -= ply;
    ttLo[idx] = pos.lo; ttHi[idx] = pos.hi; ttMove[idx] = bestMove;
    ttScore[idx] = store; ttDepth[idx] = depth;
    ttFlag[idx] = best <= alphaOrig ? UPPER : best >= beta ? LOWER : EXACT;
    return best;
  }

  /**
   * Stellungswiederholung: Innerhalb der gerechneten Variante zählt schon die erste Wiederholung als Remis.
   * Gegenüber Stellungen aus dem bisherigen Partieverlauf erst die dritte – sonst gälte jeder Zug,
   * der eine frühere Stellung wiederherstellt (Figur zieht zurück), fälschlich als Remis.
   */
  function repeated(pos, ply) {
    const stop = Math.max(0, pos.ply - pos.half), root = pos.ply - ply;
    const lo = pos.lo, hi = pos.hi, hLo = pos.hLo, hHi = pos.hHi;
    let n = 0;
    for (let i = pos.ply - 2; i >= stop; i -= 2) {
      if (hLo[i] === lo && hHi[i] === hi) {
        if (i > root || ++n >= 2) return true;
      }
    }
    return false;
  }

  function hasPieces(pos) {
    const b = pos.board, c = pos.side << 3;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (p && (p & 8) === c && (p & 7) > PAWN && (p & 7) < KING) return true;
    }
    return false;
  }

  /**
   * Eine Vertiefungsstufe an der Wurzel. Ab Tiefe 4 mit engem Fenster um die vorige Bewertung
   * (Aspiration), das bei Bedarf geweitet wird. Liefert null bei Abbruch, sonst { move, score, depth, pv }.
   * score === -INF bedeutet: unter der Einschränkung (exclude/only) gibt es keinen Zug.
   */
  function iterate(pos, d, prev) {
    let score;
    if (d >= 4 && prev > -MATE_BOUND && prev < MATE_BOUND) {
      let delta = 30, a = prev - delta, b = prev + delta;
      for (;;) {
        score = negamax(pos, d, a, b, 0, false);
        if (stopped) return null;
        if (score === -INF) break;
        if (score <= a) { delta *= 3; a = delta > 800 ? -INF : score - delta; }
        else if (score >= b) { delta *= 3; b = delta > 800 ? INF : score + delta; }
        else break;
      }
    } else {
      score = negamax(pos, d, -INF, INF, 0, false);
      if (stopped) return null;
    }
    const pv = [];
    for (let k = 0; k < pvLen[0]; k++) pv.push(pvTable[0][k]);
    return { move: pv[0] || 0, score, depth: d, pv, nodes };
  }

  function begin(timeMs) {
    const start = Date.now();
    deadline = start + timeMs;
    nodes = 0; stopped = false;
    killers.fill(0);
    return start;
  }

  /**
   * Zeitrahmen einer Suche: `timeMs` ist das Richtmaß. Mit `minDepth` wird mindestens bis zu dieser Tiefe
   * gerechnet, auch wenn das Richtmaß überschritten ist (langsames oder ausgelastetes Gerät) –
   * begrenzt durch den harten Deckel `maxMs` (Vorgabe: das Vierfache des Richtmaßes).
   */
  function budget(opts, defTime, defMinDepth) {
    const soft = opts.timeMs || defTime;
    const minDepth = Math.max(0, opts.minDepth === undefined ? defMinDepth : opts.minDepth | 0);
    const hard = minDepth ? Math.max(soft, opts.maxMs || soft * 4) : soft;
    return { soft, hard, minDepth };
  }

  /** Iterative Vertiefung. Liefert { move, score, depth, pv[], nodes } oder move = 0 ohne zulässige Züge. */
  function search(pos, opts) {
    opts = opts || {};
    const maxDepth = Math.min(opts.depth || 30, MAX_PLY - 4);
    const T = budget(opts, 1000, 0);
    const start = begin(T.hard);
    rootExclude = opts.exclude && opts.exclude.length ? opts.exclude : null;
    rootOnly = opts.only && opts.only.length ? opts.only : null;
    let result = { move: 0, score: 0, depth: 0, pv: [], nodes: 0 };
    for (let d = 1; d <= maxDepth; d++) {
      deadline = start + (d <= T.minDepth ? T.hard : T.soft);
      const r = iterate(pos, d, result.score);
      if (!r || r.score === -INF) break;
      result = r;
      if (Math.abs(r.score) > MATE_BOUND && d >= 3) break;
      // reicht die Zeit voraussichtlich nicht für die nächste Tiefe, hier aufhören
      if (d >= T.minDepth && Date.now() - start > T.soft * 0.55) break;
    }
    // Zeit abgelaufen, bevor Tiefe 1 fertig war: irgendeinen zulässigen Zug liefern
    if (!result.move) {
      let legal = pos.legal();
      if (rootExclude) legal = legal.filter((m) => rootExclude.indexOf(m) < 0);
      if (rootOnly) legal = legal.filter((m) => rootOnly.indexOf(m) >= 0);
      if (legal.length) result = { move: legal[0], score: 0, depth: 0, pv: [legal[0]], nodes };
    }
    result.nodes = nodes;
    rootExclude = null; rootOnly = null; stopped = false;
    return result;
  }

  // ---------- Spielstärken ----------

  const LEVELS = [
    null,
    { depth: 1, timeMs: 300, margin: 180, wild: 0.22 },
    { depth: 2, timeMs: 400, margin: 110, wild: 0.08 },
    { depth: 3, timeMs: 600, margin: 60, wild: 0.02 },
    { depth: 4, timeMs: 900, margin: 25, wild: 0 },
    { depth: 7, timeMs: 1500, margin: 0, wild: 0 },
    { depth: 30, timeMs: 3500, margin: 0, wild: 0 },
  ];

  /** Zug des Computergegners. Schwächere Stufen rechnen flacher und wählen bewusst nicht immer den besten Zug. */
  function play(pos, level, rng, maxMs) {
    let L = LEVELS[Math.max(1, Math.min(6, level | 0))];
    if (maxMs && L.timeMs > maxMs) L = Object.assign({}, L, { timeMs: maxMs });
    rng = rng || Math.random;
    const legal = pos.legal();
    if (!legal.length) return { move: 0, score: 0, depth: 0 };
    if (!L.margin) {
      return search(pos, { depth: L.depth, timeMs: L.timeMs });
    }
    // Ein Matt in einem Zug lässt keine Stufe aus – das wäre für Lernende nur verwirrend
    for (const m of legal) {
      pos.make(m);
      const mate = pos.inCheck() && !pos.legal().length;
      pos.unmake();
      if (mate) return { move: m, score: MATE - 1, depth: 1 };
    }
    if (rng() < L.wild) {
      return { move: legal[(rng() * legal.length) | 0], score: 0, depth: 0, wild: true };
    }
    // alle Züge einzeln bewerten und unter den annähernd gleich guten zufällig wählen
    const scored = [];
    const budget = Math.max(20, (L.timeMs / legal.length) | 0);
    for (const m of legal) {
      // die Stufe ist über ihre Rechentiefe definiert: sie wird auch auf langsamen Geräten erreicht
      const r = search(pos, { depth: L.depth, minDepth: L.depth, timeMs: budget, maxMs: budget * 5, only: [m] });
      scored.push({ move: m, score: r.score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.filter((s) => s.score >= scored[0].score - L.margin);
    const pick = top[(rng() * top.length) | 0];
    return { move: pick.move, score: pick.score, depth: L.depth };
  }

  /**
   * Analyse für den Coach: die besten Züge samt Varianten und die Drohung des Gegners.
   * Alle Linien werden gemeinsam Stufe für Stufe vertieft und enden in derselben Tiefe –
   * nur so sind ihre Bewertungen miteinander vergleichbar.
   */
  const ANALYZE_MIN_DEPTH = 6, EVAL_MIN_DEPTH = 6;

  function analyze(pos, opts) {
    opts = opts || {};
    const multipv = opts.multipv || 3;
    const T = budget(opts, 1200, ANALYZE_MIN_DEPTH);
    const total = T.soft;
    const maxDepth = Math.min(opts.depth || 30, MAX_PLY - 4);
    const start = begin(T.hard);
    rootOnly = null;
    let lines = [];
    for (let d = 1; d <= maxDepth; d++) {
      deadline = start + (d <= T.minDepth ? T.hard : T.soft);
      const cur = [], exclude = [];
      for (let k = 0; k < multipv; k++) {
        rootExclude = exclude.length ? exclude : null;
        const r = iterate(pos, d, lines[k] ? lines[k].score : cur.length ? cur[cur.length - 1].score : 0);
        if (!r) break;
        if (r.score === -INF || !r.move) break; // weniger zulässige Züge als gewünschte Linien
        cur.push(r);
        exclude.push(r.move);
      }
      if (stopped) break;
      if (!cur.length) break;
      lines = cur;
      if (Math.abs(cur[0].score) > MATE_BOUND && d >= 3 && cur.every((l) => Math.abs(l.score) > MATE_BOUND)) break;
      if (d >= T.minDepth && Date.now() - start > total * 0.5) break;
    }
    rootExclude = null; stopped = false;
    if (!lines.length) {
      const legal = pos.legal();
      if (legal.length) lines = [{ move: legal[0], score: 0, depth: 0, pv: [legal[0]], nodes }];
    }
    // Suchschwankungen ausgleichen: ein Nebenzug darf den besten nicht überholen
    lines.sort((x, y) => y.score - x.score);
    let threat = null;
    if (opts.threat !== false && !pos.inCheck() && lines.length) {
      // Vergleich mit der ruhigen Bewertung: Was gewänne der Gegner, dürfte er sofort noch einmal ziehen?
      pos.makeNull();
      const base = evaluate(pos);
      const r = search(pos, { depth: 5, minDepth: 4, timeMs: Math.max(120, total * 0.15) });
      pos.unmakeNull();
      if (r.move) threat = { move: r.move, score: r.score, pv: r.pv, gain: r.score - base };
    }
    return { lines, threat, static: evaluate(pos), depth: lines.length ? lines[0].depth : 0 };
  }

  /**
   * Bewertet einen bestimmten Zug (aus Sicht der Seite am Zug) und liefert als Vergleich unter `best`
   * den besten Zug der Stellung in genau derselben Rechentiefe. Beide Suchen laufen im Gleichschritt:
   * erst der Zug, dann die ganze Stellung, jeweils eine Stufe tiefer. Verlust = best.score − score.
   */
  function evalMove(pos, move, opts) {
    opts = opts || {};
    const T = budget(opts, 500, EVAL_MIN_DEPTH);
    const total = T.soft;
    const maxDepth = Math.min(opts.depth || 30, MAX_PLY - 4);
    const start = begin(T.hard);
    const only = [move];
    let res = null, ref = null;
    for (let d = 1; d <= maxDepth; d++) {
      deadline = start + (d <= T.minDepth ? T.hard : T.soft);
      rootExclude = null; rootOnly = only;
      const a = iterate(pos, d, res ? res.score : 0);
      if (!a || a.score === -INF) break;
      rootOnly = null;
      const b = opts.reference === false ? a : iterate(pos, d, ref ? ref.score : a.score);
      if (!b) break;
      res = a; ref = b;
      if (d >= 3 && Math.abs(a.score) > MATE_BOUND && Math.abs(b.score) > MATE_BOUND) break;
      if (d >= T.minDepth && Date.now() - start > total * 0.55) break;
    }
    rootExclude = null; rootOnly = null; stopped = false;
    if (!res) return { move, score: 0, depth: 0, pv: [move], nodes, best: null };
    res.nodes = nodes;
    // der Vergleichszug kann nicht schlechter sein als der geprüfte Zug selbst
    if (ref.score < res.score) ref = res;
    res.best = opts.reference === false ? null : { move: ref.move, score: ref.score, depth: ref.depth, pv: ref.pv };
    return res;
  }

  // ---------- Nachrichtenschnittstelle (Worker und Hauptfenster) ----------

  function toUciLine(pos, moves) {
    // PV in UCI-Schreibweise; die Züge werden dafür nacheinander ausgeführt
    const out = [];
    let made = 0;
    for (const m of moves) {
      if (!m) break;
      const legal = pos.legal();
      if (legal.indexOf(m) < 0) break;
      out.push(pos.uci(m));
      pos.make(m); made++;
    }
    while (made--) pos.unmake();
    return out;
  }

  /**
   * Eichung der nach außen gemeldeten Bewertungen. Die Suche rechnet mit klassischen Werten (Figur ≈ 3 Bauern).
   * Die Gewinnprozent-Kurve des Coachs erwartet dagegen die Skala heutiger Analyseprogramme, auf der eine
   * Mehrfigur deutlich höher zählt und sehr große Vorteile abflachen. Die Stützpunkte stammen aus dem Abgleich
   * mit Stockfish (tests/bench-stockfish.js); die Reihenfolge der Züge bleibt unverändert, Mattwerte ebenso.
   */
  const CAL = [0, 0, 150, 150, 300, 380, 500, 520, 1000, 700, 2000, 900];
  function calibrate(cp) {
    if (cp > MATE_BOUND || cp < -MATE_BOUND) return cp;
    const a = cp < 0 ? -cp : cp;
    let k = 2;
    while (k < CAL.length - 2 && a > CAL[k]) k += 2;
    const y = CAL[k - 1] + (a - CAL[k - 2]) * (CAL[k + 1] - CAL[k - 1]) / (CAL[k] - CAL[k - 2]);
    return Math.round(cp < 0 ? -y : y);
  }

  function run(cmd, a) {
    if (cmd === 'reset') { clearTables(); return true; }
    const pos = C.replay(a.start, a.moves);
    if (cmd === 'play') {
      const r = play(pos, a.level, null, a.maxMs);
      return { move: r.move ? pos.uci(r.move) : null, score: calibrate(r.score), raw: r.score, depth: r.depth };
    }
    if (cmd === 'analyze') {
      const r = analyze(pos, a);
      const lines = r.lines.map((l) => ({ move: pos.uci(l.move), score: calibrate(l.score), raw: l.score, depth: l.depth, pv: toUciLine(pos, l.pv) }));
      let threat = null;
      if (r.threat) {
        pos.makeNull();
        threat = { move: pos.uci(r.threat.move), score: calibrate(r.threat.score), gain: r.threat.gain, pv: toUciLine(pos, r.threat.pv) };
        pos.unmakeNull();
      }
      return { lines, threat, static: calibrate(r.static), depth: r.depth };
    }
    if (cmd === 'evalMove') {
      const m = pos.moveFromUci(a.move);
      if (!m) return null;
      const r = evalMove(pos, m, a);
      const best = r.best ? { move: pos.uci(r.best.move), score: calibrate(r.best.score), raw: r.best.score, depth: r.best.depth, pv: toUciLine(pos, r.best.pv) } : null;
      return { move: a.move, score: calibrate(r.score), raw: r.score, depth: r.depth, pv: toUciLine(pos, r.pv), best };
    }
    return null;
  }

  SC.Engine = { evaluate, search, play, analyze, evalMove, see, calibrate, run, clearTables, MATE, MATE_BOUND, LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Engine;
})(typeof self !== 'undefined' ? self : globalThis);
