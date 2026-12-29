/* Schachcoach – der Coach: übersetzt Buchwissen und Computeranalyse in verständliche Hinweise.
 * Reine Funktionen ohne Zugriff auf die Oberfläche.
 * Alle Texte gibt es deutsch und englisch: tx(deutsch, englisch) wählt bei jedem Aufruf die eingestellte Sprache.
 * Die englische Fassung ist kein Wort-für-Wort-Abbild – wo das Deutsche Fälle und Artikel beugt, hat sie eigene Bausteine. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;
  const { WHITE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, VALUE } = C;
  const MATE = 30000, MATE_BOUND = 29000;

  // ---------- Sprache ----------

  // Deutsch ist die Ausgangssprache; Englisch kommt über SC.I18n dazu. Ohne Sprachmodul (ältere Tests) bleibt es deutsch.
  // Die Sprache wird bei jedem Aufruf neu gelesen – nichts wird beim Laden festgelegt.
  const isEn = () => !!(SC.I18n && SC.I18n.lang === 'en');
  /** Text in der eingestellten Sprache. Beide Fassungen sind eigene, vollständige Sätze oder Satzteile. */
  const tx = (de, en) => (isEn() ? en : de);

  const NOUN = {
    1: { n: 'Bauer', o: 'Bauern', g: 'Bauern', f: false },
    2: { n: 'Springer', o: 'Springer', g: 'Springers', f: false },
    3: { n: 'Läufer', o: 'Läufer', g: 'Läufers', f: false },
    4: { n: 'Turm', o: 'Turm', g: 'Turms', f: false },
    5: { n: 'Dame', o: 'Dame', g: 'Dame', f: true },
    6: { n: 'König', o: 'König', g: 'Königs', f: false },
  };
  const PLURAL = { 1: 'Bauern', 2: 'Springer', 3: 'Läufer', 4: 'Türme', 5: 'Damen' };
  const DET = {
    def: { m: ['der', 'den', 'dem', 'des'], f: ['die', 'die', 'der', 'der'] },
    dein: { m: ['dein', 'deinen', 'deinem', 'deines'], f: ['deine', 'deine', 'deiner', 'deiner'] },
    ein: { m: ['ein', 'einen', 'einem', 'eines'], f: ['eine', 'eine', 'einer', 'einer'] },
    sein: { m: ['sein', 'seinen', 'seinem', 'seines'], f: ['seine', 'seine', 'seiner', 'seiner'] },
  };
  const CASE = { nom: 0, acc: 1, dat: 2, gen: 3 };
  // Englisch kennt weder Fälle noch grammatisches Geschlecht: ein Wort je Figur, davor „the“, „your“, „a“ oder „their“.
  const NOUN_EN = { 1: 'pawn', 2: 'knight', 3: 'bishop', 4: 'rook', 5: 'queen', 6: 'king' };
  const PLURAL_EN = { 1: 'pawns', 2: 'knights', 3: 'bishops', 4: 'rooks', 5: 'queens' };
  const DET_EN = { def: 'the', dein: 'your', ein: 'a', sein: 'their' };
  /** Englischer Figurenname, z. B. pieceEn(2, 'dein') → „your knight“, pieceEn(5, 'ein') → „a queen“. */
  function pieceEn(type, det) {
    const noun = NOUN_EN[type & 7];
    return det ? DET_EN[det] + ' ' + noun : noun;
  }

  /** Figurenname mit Artikel im gewünschten Fall, z. B. pieceName(2, 'acc', 'dein') → „deinen Springer“ (englisch: „your knight“). */
  function pieceName(type, kase, det) {
    if (isEn()) return pieceEn(type, det);
    const w = NOUN[type & 7], k = CASE[kase || 'nom'];
    const noun = k === 0 ? w.n : k === 3 ? w.g : w.o;
    if (!det) return noun;
    return DET[det][w.f ? 'f' : 'm'][k] + ' ' + noun;
  }
  /** Wie pieceName im Akkusativ, mit dem Zusatz „ungedeckt“: „den ungedeckten Springer“, „deine ungedeckte Dame“. */
  function looseName(type, det) {
    if (isEn()) return (det === 'ein' ? 'an' : DET_EN[det]) + ' undefended ' + NOUN_EN[type & 7];
    const w = NOUN[type & 7];
    return DET[det][w.f ? 'f' : 'm'][1] + (w.f ? ' ungedeckte ' : ' ungedeckten ') + w.o;
  }
  const sideName = (side) => (side === WHITE ? tx('Weiß', 'White') : tx('Schwarz', 'Black'));
  const colorAdj = (side, ending) => (side === WHITE ? 'weiß' : 'schwarz') + ending;
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function joinAnd(list) {
    if (list.length <= 1) return list.join('');
    if (isEn()) return list.length === 2 ? list.join(' and ') : list.slice(0, -1).join(', ') + ', and ' + list[list.length - 1];
    return list.slice(0, -1).join(', ') + ' und ' + list[list.length - 1];
  }
  const FILES = 'abcdefgh';

  /** Zugnummer und Zug in Anzeigenotation, z. B. „3… Lc5“ (englisch „3… Bc5“) oder „4. c3“. */
  function moveLabel(ply, sanDe) {
    const no = Math.floor(ply / 2) + 1;
    return no + (ply % 2 === 0 ? '. ' : '… ') + sanDe;
  }

  /** Zugfolge ab Halbzug `ply` als lesbare Notation: „4. c3 Sf6 5. d4“. */
  function lineText(ply, sans) {
    let s = '';
    sans.forEach((san, i) => {
      const p = ply + i, no = Math.floor(p / 2) + 1;
      if (p % 2 === 0) s += (i ? ' ' : '') + no + '. ' + san;
      else s += i === 0 ? no + '… ' + san : ' ' + san;
    });
    return s;
  }

  // ---------- Bewertung in Worten ----------

  function mateIn(score) {
    if (score > MATE_BOUND) return Math.ceil((MATE - score) / 2);
    if (score < -MATE_BOUND) return -Math.ceil((MATE + score) / 2);
    return 0;
  }

  /** Gewinnaussicht in Prozent (0–100) aus einer Bewertung in Hundertstel Bauern. */
  function winPct(cp) {
    if (cp > MATE_BOUND) return 100;
    if (cp < -MATE_BOUND) return 0;
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  }

  /** Stellungsurteil aus Sicht des Lernenden. `score` gilt für die Seite des Lernenden. */
  function evalText(score, userSide) {
    const opp = sideName(userSide ^ 1);
    const mi = mateIn(score);
    if (mi > 0) return { short: tx('Matt in ', 'Mate in ') + mi, text: tx(`Du kannst in ${mi} ${mi === 1 ? 'Zug' : 'Zügen'} mattsetzen.`,
      `You can force mate in ${mi} ${mi === 1 ? 'move' : 'moves'}.`), tone: 'good' };
    if (mi < 0) return { short: tx('Matt in ', 'Mate in ') + -mi, text: tx(`${opp} droht ein Matt in ${-mi} ${mi === -1 ? 'Zug' : 'Zügen'}.`,
      `${opp} threatens mate in ${-mi} ${mi === -1 ? 'move' : 'moves'}.`), tone: 'bad' };
    const a = Math.abs(score), pawns = isEn() ? (a / 100).toFixed(1) : (a / 100).toFixed(1).replace('.', ',');
    const sign = score >= 0 ? '+' : '−';
    let text, tone = 'even';
    if (a < 35) text = tx('Die Stellung ist ausgeglichen.', 'The position is balanced.');
    else if (score > 0) {
      tone = 'good';
      text = a < 90 ? tx('Du stehst etwas besser.', 'You are slightly better.') : a < 220 ? tx('Du stehst besser.', 'You are better.') : a < 500 ? tx('Du stehst klar besser.', 'You are clearly better.') : tx('Du stehst auf Gewinn.', 'You are winning.');
    } else {
      tone = 'bad';
      text = a < 90 ? tx(`${opp} steht etwas besser.`, `${opp} is slightly better.`) : a < 220 ? tx(`${opp} steht besser.`, `${opp} is better.`) : a < 500 ? tx(`${opp} steht klar besser.`, `${opp} is clearly better.`) : tx(`${opp} steht auf Gewinn.`, `${opp} is winning.`);
    }
    return { short: a < 35 ? tx('0,0', '0.0') : sign + pawns, text, tone };
  }

  // ---------- Brettgeometrie ----------

  /** Reihe aus Sicht der Seite: 0 = eigene Grundreihe, 7 = Umwandlungsreihe. */
  const rel = (side, sq) => (side === WHITE ? sq >> 4 : 7 - (sq >> 4));
  const fwd = (side) => (side === WHITE ? 16 : -16);
  const sqAt = (side, file, relRank) => ((side === WHITE ? relRank : 7 - relRank) << 4) + file;
  const nameAt = (side, file, relRank) => C.sqName(sqAt(side, file, relRank));
  const squareColor = (sq) => ((sq >> 4) + (sq & 7)) & 1;
  const cheb = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
  function centerDist(sq) {
    const f = sq & 7, r = sq >> 4;
    return Math.max(f < 4 ? 3 - f : f - 4, r < 4 ? 3 - r : r - 4);
  }

  // ---------- Stellungsmerkmale ----------

  function materialCount(pos) {
    const m = [0, 0], pieces = [0, 0];
    const b = pos.board;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq], t = p & 7;
      if (!p || t === KING) continue;
      m[p >> 3] += VALUE[t];
      if (t !== PAWN) pieces[p >> 3] += VALUE[t];
    }
    return { total: m, pieces };
  }

  /** 'eroeffnung' | 'mittelspiel' | 'endspiel' */
  function phaseOf(pos, ply) {
    const mat = materialCount(pos);
    if (mat.pieces[0] + mat.pieces[1] <= 2700) return 'endspiel';
    if (ply < 20 && undeveloped(pos, 0).length + undeveloped(pos, 1).length >= 3) return 'eroeffnung';
    return ply < 12 ? 'eroeffnung' : 'mittelspiel';
  }
  // Die Schlüssel bleiben deutsch (sie stehen auch in gespeicherten Partien); die Anzeige folgt der Sprache.
  const PHASE_LABEL = {
    get eroeffnung() { return tx('Eröffnung', 'Opening'); },
    get mittelspiel() { return tx('Mittelspiel', 'Middlegame'); },
    get endspiel() { return tx('Endspiel', 'Endgame'); },
  };

  /** Leichtfiguren, die noch auf ihrem Ausgangsfeld stehen. */
  function undeveloped(pos, side) {
    const rank = side === WHITE ? 0 : 7, out = [];
    for (const [file, type] of [[1, KNIGHT], [6, KNIGHT], [2, BISHOP], [5, BISHOP]]) {
      const sq = (rank << 4) + file;
      if (pos.board[sq] === (type | (side << 3))) out.push(sq);
    }
    return out;
  }
  const pieceAt = (pos, sq) => tx(`${pieceName(pos.board[sq] & 7)} ${C.sqName(sq)}`, `the ${NOUN_EN[pos.board[sq] & 7]} on ${C.sqName(sq)}`);

  function hasCastled(pos, side) {
    const k = pos.king[side], rank = side === WHITE ? 0 : 7;
    return (k >> 4) === rank && ((k & 7) >= 6 || (k & 7) <= 2);
  }
  function canStillCastle(pos, side) { return !!(pos.castle & (side === WHITE ? 3 : 12)); }

  function openFiles(pos) {
    const pawns = new Array(8).fill(0);
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      if ((pos.board[sq] & 7) === PAWN) pawns[sq & 7]++;
    }
    return pawns.map((n, f) => (n === 0 ? f : -1)).filter((f) => f >= 0);
  }

  /** Figuren der Seite `side`, die der Gegner mit Materialgewinn schlagen kann. */
  function hangingPieces(pos, side) {
    const out = [], b = pos.board, opp = side ^ 1;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p >> 3) !== side || (p & 7) === KING) continue;
      const gain = pos.see(sq, opp);
      if (gain <= 0) continue;
      const atk = pos.attackers(sq, opp).sort((x, y) => VALUE[b[x] & 7] - VALUE[b[y] & 7]);
      out.push({ sq, type: p & 7, gain, by: atk[0] });
    }
    return out.sort((x, y) => y.gain - x.gain);
  }

  /** Zählt Figuren und Bauern beider Seiten in einem Durchgang. */
  function scan(pos) {
    const b = pos.board;
    const s = [0, 1].map(() => ({
      pawns: [], files: [[], [], [], [], [], [], [], []], n: [0, 0, 0, 0, 0, 0, 0],
      sq: { 2: [], 3: [], 4: [], 5: [] }, mat: 0, pieces: 0,
    }));
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const t = p & 7, o = s[p >> 3];
      o.n[t]++;
      if (t === PAWN) { o.pawns.push(sq); o.files[sq & 7].push(sq >> 4); }
      else if (t !== KING) { o.sq[t].push(sq); o.pieces += VALUE[t]; }
      if (t !== KING) o.mat += VALUE[t];
    }
    return s;
  }

  /** Kann ein Bauer der Gegenseite das Feld jemals angreifen? (side = Besitzer der Figur auf dem Feld) */
  function pawnCanChase(b, side, sq) {
    const ep = PAWN | ((side ^ 1) << 3), f = sq & 7, step = fwd(side);
    for (const df of [-1, 1]) {
      const ff = f + df;
      if (ff < 0 || ff > 7) continue;
      for (let s = (sq & 0x70) + ff + step; !(s & 0x88); s += step) if (b[s] === ep) return true;
    }
    return false;
  }
  function pawnGuards(b, side, sq) {
    const own = PAWN | (side << 3), back = -fwd(side);
    return [sq + back - 1, sq + back + 1].some((x) => !(x & 0x88) && b[x] === own);
  }
  /** Vorposten: 4.–6. Reihe (aus eigener Sicht), von einem eigenen Bauern gedeckt, durch keinen Bauern zu vertreiben. */
  function isOutpost(b, side, sq) {
    const r = rel(side, sq), f = sq & 7;
    return r >= 3 && r <= 5 && f >= 1 && f <= 6 && pawnGuards(b, side, sq) && !pawnCanChase(b, side, sq);
  }

  /** Bauernmerkmale einer Seite. */
  function pawnFeatures(pos, st, side) {
    const me = st[side], op = st[side ^ 1], b = pos.board, out = [];
    const enemyPawn = PAWN | ((side ^ 1) << 3), step = fwd(side);
    for (const sq of me.pawns) {
      const f = sq & 7, r = rel(side, sq);
      const ahead = (rank) => rel(side, rank << 4) > r;
      const left = f > 0 ? me.files[f - 1] : [], right = f < 7 ? me.files[f + 1] : [];
      const isolated = !left.length && !right.length;
      const doubled = me.files[f].length > 1;
      const ownAhead = me.files[f].some(ahead);
      let enemyAhead = false, enemyFront = false;
      for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1); ff++) {
        for (const rk of op.files[ff]) if (ahead(rk)) { enemyAhead = true; if (ff === f) enemyFront = true; }
      }
      const passed = !enemyAhead && !ownAhead;
      let backward = false;
      if (!isolated && !passed && !enemyFront && r >= 2 && r <= 3) {
        const support = left.concat(right).some((rk) => rel(side, rk << 4) <= r);
        const stop = sq + step;
        const stopHit = [stop + step - 1, stop + step + 1].some((x) => !(x & 0x88) && b[x] === enemyPawn);
        backward = !support && stopHit;
      }
      out.push({ sq, file: f, rel: r, isolated, doubled, passed, backward, prot: pawnGuards(b, side, sq), halfOpen: !enemyFront });
    }
    return out;
  }

  function pawnIslands(files) {
    let n = 0, inside = false;
    for (let f = 0; f < 8; f++) {
      if (files[f].length) { if (!inside) n++; inside = true; } else inside = false;
    }
    return n;
  }

  /** Sind die beiden Türme einer Seite auf der Grundreihe verbunden? */
  function rooksConnected(b, side) {
    const rook = ROOK | (side << 3), base = sqAt(side, 0, 0);
    let first = -1;
    for (let f = 0; f < 8; f++) {
      const p = b[base + f];
      if (p === rook) { if (first >= 0) return true; first = f; }
      else if (p && first >= 0) first = -1;
    }
    return false;
  }

  /** Materialverhältnis in Worten: a hat mehr als b. Liefert { main, extra } oder null, wenn es sich nicht knapp sagen lässt. */
  function materialWords(a, b) {
    const dP = a.n[1] - b.n[1], dM = (a.n[2] + a.n[3]) - (b.n[2] + b.n[3]), dR = a.n[4] - b.n[4], dQ = a.n[5] - b.n[5];
    const pawns = (n) => (n === 1 ? tx('einen Bauern', 'a pawn') : n === 2 ? tx('zwei Bauern', 'two pawns') : n === 3 ? tx('drei Bauern', 'three pawns') : n + tx(' Bauern', ' pawns'));
    let main = '';
    if (!dM && !dR && !dQ && dP > 0) return { main: pawns(dP), plus: '', minus: '' };
    if (dQ === 0 && dR === 1 && dM === -1) main = tx('die Qualität (Turm gegen Leichtfigur)', 'the exchange (rook for minor piece)');
    else if (dQ === 0 && dR === 0 && dM === 1) main = tx('eine Leichtfigur', 'a minor piece');
    else if (dQ === 0 && dR === 0 && dM === 2) main = tx('zwei Leichtfiguren', 'two minor pieces');
    else if (dQ === 0 && dR === 1 && dM === 0) main = tx('einen Turm', 'a rook');
    else if (dQ === 1 && dR === 0 && dM === 0) main = tx('die Dame', 'a queen');
    else return null;
    return { main, plus: dP > 0 ? pawns(dP) : '', minus: dP < 0 ? pawns(-dP) : '' };
  }

  // ---------- Stellungsbild und Plan ----------

  /** Königsstellung einer Seite: steht er in der Mitte, wie steht es um den Bauernschild? */
  function kingState(pos, st, side) {
    const k = pos.king[side], r = rel(side, k), f = k & 7;
    const res = { sq: k, middle: false, wing: false, canCastle: canStillCastle(pos, side), missing: [], open: [] };
    if (r <= 1 && (f <= 2 || f >= 6)) {
      res.wing = true;
      for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1); ff++) {
        const has = st[side].files[ff].some((rk) => { const rr = rel(side, rk << 4); return rr > r && rr <= r + 2; });
        if (!has) { res.missing.push(ff); if (!st[side].files[ff].length) res.open.push(ff); }
      }
    } else if (r <= 1 && (f === 3 || f === 4)) res.middle = true;
    else if (r === 0 && !res.canCastle && (f === 5 || f === 2)) {
      // König neben der Ecke, der Turm dahinter kommt nicht heraus
      const rook = ROOK | (side << 3), dir = f === 5 ? 1 : -1;
      for (let x = k + dir; !(x & 0x88); x += dir) if (pos.board[x] === rook) { res.middle = true; res.trapped = x; }
    }
    return res;
  }

  /**
   * Stellungsbild: die wichtigsten Merkmale beider Seiten und ein daraus abgeleiteter Plan für den Lernenden.
   * Liefert { items: [{ key, side, tone, title, text, squares, weight }], plan: { text, steps: [{ key, short, text, squares, match }] }, phase }.
   * Rein aus der Stellung berechnet – gleiche Stellung, gleicher Plan.
   * Mit opts.all nennt plan.keys zusätzlich die Schlüssel ALLER Planschritte, die in der Stellung zutreffen
   * (nicht nur der gezeigten) – Grundlage für planChoices.
   */
  function insight(pos, userSide, ply, opts) {
    if (ply === undefined || ply === null) ply = defaultPly(pos);
    const b = pos.board, opp = userSide ^ 1, O = sideName(opp);
    const st = scan(pos), me = st[userSide], op = st[opp];
    const phase = phaseOf(pos, ply), endgame = phase === 'endspiel';
    const queensOn = me.n[QUEEN] + op.n[QUEEN] > 0;
    const pawnEnding = me.pieces === 0 && op.pieces === 0;
    const items = [], steps = [];
    const add = (key, side, tone, weight, title, text, squares) =>
      items.push({ key, side, tone, title, text, squares: squares || [], weight: Math.round(weight) });
    const step = (prio, key, short, text, squares, match) => {
      if (!steps.some((s) => s.key === key)) steps.push({ prio, key, short, text, squares: squares || [], match: match || null });
    };
    const oAdj = (ending) => colorAdj(opp, ending);

    // --- Material ---
    const diff = me.mat - op.mat;
    // Mitten im Abtausch täuscht die Zählung: Was der Ziehende sofort schlagen kann, wird berücksichtigt.
    const pendingList = hangingPieces(pos, pos.side ^ 1);
    const pending = pendingList.length ? pendingList[0].gain : 0;
    const settled = diff + (pos.side === userSide ? pending : -pending);
    const materialClear = pending < 100 || (Math.abs(settled) >= 90 && Math.sign(settled) === Math.sign(diff));
    if (Math.abs(diff) >= 90 && materialClear) {
      const ahead = diff > 0;
      const w = ahead ? materialWords(me, op) : materialWords(op, me);
      const rough = `Material im Wert von rund ${(Math.abs(diff) / 100).toFixed(1).replace('.', ',')} Bauern`;
      // „eine Leichtfigur und einen Bauern mehr“ / „eine Leichtfigur weniger, dafür zwei Bauern mehr“
      const have = !w ? `${rough} ${ahead ? 'mehr' : 'weniger'}`
        : ahead ? `${w.main}${w.plus ? ' und ' + w.plus : ''} mehr${w.minus ? `, dafür ${w.minus} weniger` : ''}`
          : `${w.main}${w.plus ? ' und ' + w.plus : ''} weniger${w.minus ? `, dafür ${w.minus} mehr` : ''}`;
      // englisch: „up a minor piece and a pawn“ / „down a minor piece, but up two pawns“
      const haveEn = !w ? `${ahead ? 'up' : 'down'} material worth about ${(Math.abs(diff) / 100).toFixed(1)} pawns`
        : `${ahead ? 'up' : 'down'} ${w.main}${w.plus ? ' and ' + w.plus : ''}${w.minus ? `, but ${ahead ? 'down' : 'up'} ${w.minus}` : ''}`;
      if (ahead) {
        add('material', userSide, 'plus', Math.min(95, 45 + diff / 12), tx('Materialvorteil', 'Material advantage'), me.pieces + op.pieces === 0
          ? tx(`Du hast ${have}. Im Bauernendspiel entscheidet das meist – vorausgesetzt, dein König geht voran.`,
            `You are ${haveEn}. In a pawn endgame that usually decides the game – provided your king leads the way.`)
          : tx(`Du hast ${have}. Tausche Figuren, aber möglichst keine Bauern: Je weniger auf dem Brett steht, desto schwerer wiegt dein Vorteil.`,
            `You are ${haveEn}. Trade pieces, but keep your pawns if you can: the less there is on the board, the more your advantage counts.`));
        if (diff >= 150 && op.pieces > 0) step(30, 'trade', tx('vereinfachen', 'simplify'), tx('Vereinfache: Biete den Abtausch von Figuren an und behalte deine Bauern.',
          'Simplify: offer piece trades and keep your pawns.'), [], { type: 'trade' });
      } else {
        add('material', opp, 'minus', Math.min(95, 45 - diff / 12), tx('Materialnachteil', 'Material deficit'), me.pieces + op.pieces === 0
          ? tx(`Du hast ${have}. Im Bauernendspiel wiegt das schwer – deine Rettung liegt in der Stellung deines Königs.`,
            `You are ${haveEn}. In a pawn endgame that weighs heavily – your only hope lies in the position of your king.`)
          : tx(`Du hast ${have}. Vermeide Abtausch – jede getauschte Figur bringt ${O} dem Gewinn näher – und suche aktives Gegenspiel.`,
            `You are ${haveEn}. Avoid trades – every piece that comes off brings ${O} closer to winning – and look for active counterplay.`));
        if (diff <= -150 && me.pieces > 0) step(30, 'complicate', tx('Figuren behalten', 'keep pieces on'), tx('Halte die Figuren auf dem Brett und suche Gegenspiel, statt abzutauschen.',
          'Keep the pieces on the board and look for counterplay instead of trading.'));
      }
    }

    // --- Läuferpaar ---
    const pair = (o) => o.n[BISHOP] >= 2 && squareColor(o.sq[BISHOP][0]) !== squareColor(o.sq[BISHOP][1]);
    if (pair(me) && !pair(op) && op.n[BISHOP] + op.n[KNIGHT] > 0) {
      add('bishopPair', userSide, 'plus', 30, tx('Läuferpaar', 'Bishop pair'),
        tx('Du hast beide Läufer. In offenen Stellungen sind sie zusammen stärker als Läufer und Springer – öffne Linien und behalte beide.',
          'You have both bishops. In open positions they are stronger together than a bishop and a knight – open lines and keep both.'));
      step(75, 'openPair', tx('Stellung öffnen', 'open the position'), tx('Öffne die Stellung für dein Läuferpaar, zum Beispiel durch einen Bauerntausch im Zentrum.',
        'Open the position for your bishop pair, for example with a pawn trade in the center.'), [], { type: 'open' });
    } else if (pair(op) && !pair(me) && me.n[BISHOP] + me.n[KNIGHT] > 0) {
      add('bishopPair', opp, 'minus', 28, tx('Läuferpaar beim Gegner', "Opponent's bishop pair"),
        tx(`${O} hat beide Läufer. Halte die Stellung geschlossen oder tausche einen der beiden ab – in offenen Stellungen werden sie stark.`,
          `${O} has both bishops. Keep the position closed or trade one of them off – in open positions they become strong.`));
    }

    // --- Bauernstruktur ---
    const myPawns = pawnFeatures(pos, st, userSide), opPawns = pawnFeatures(pos, st, opp);
    const heavy = (o) => o.n[ROOK] + o.n[QUEEN];
    const describeWeak = (list, owner) => {
      const mine = owner === userSide, attacker = st[owner ^ 1];
      // höchstens ein isolierter und ein rückständiger Bauer je Seite – der angreifbarste zuerst
      const iso = list.filter((p) => p.isolated && !p.passed).sort((x, y) => (y.halfOpen - x.halfOpen) || (Math.abs(x.file - 3.5) - Math.abs(y.file - 3.5)))[0];
      if (iso) {
        const name = C.sqName(iso.sq), stop = C.sqName(iso.sq + fwd(owner));
        const isolani = (iso.file === 3 || iso.file === 4) && iso.rel === 3 && !endgame;
        const w = (iso.file === 0 || iso.file === 7 ? 16 : 30) + (iso.halfOpen && heavy(attacker) ? 8 : 0) + (endgame ? 6 : 0);
        if (mine) {
          add('isolated', owner, 'minus', w, tx(`Isolierter Bauer ${name}`, `Isolated pawn on ${name}`), isolani
            ? tx(`Dein Bauer auf ${name} hat keine Nachbarbauern und kann nur von Figuren gedeckt werden. Dafür gibt er dir Raum und offene Linien: Spiele aktiv und meide Abtausch, denn im Endspiel wird er zur Schwäche.`,
              `Your pawn on ${name} has no neighboring pawns and can only be defended by pieces. In return it gives you space and open lines: play actively and avoid trades, because in the endgame it becomes a weakness.`)
            : tx(`Dein Bauer auf ${name} hat keine Nachbarbauern und muss von Figuren gedeckt werden. Halte ihn gedeckt oder tausche ihn ab, bevor er zum Angriffsziel wird.`,
              `Your pawn on ${name} has no neighboring pawns and must be defended by pieces. Keep it defended or trade it off before it becomes a target.`), [iso.sq]);
        } else {
          add('isolated', owner, 'plus', w, tx(`Isolierter Bauer ${name}`, `Isolated pawn on ${name}`), isolani
            ? tx(`Der Bauer auf ${name} hat keine Nachbarbauern. Besetze das Feld davor (${stop}) mit einer Figur – dort kann sie kein Bauer vertreiben –, tausche Leichtfiguren und greife ihn dann mit den Türmen an.`,
              `The pawn on ${name} has no neighboring pawns. Occupy the square in front of it (${stop}) with a piece – no pawn can drive it away there – then trade minor pieces and attack the pawn with your rooks.`)
            : tx(`Der Bauer auf ${name} hat keine Nachbarbauern und bindet Figuren an seine Deckung. Das ist ein dauerhaftes Angriffsziel.`,
              `The pawn on ${name} has no neighboring pawns and ties pieces down to its defense. That makes it a lasting target.`), [iso.sq]);
          if (iso.halfOpen && me.n[ROOK] && (isolani || endgame || iso.file > 0 && iso.file < 7)) {
            step(55, 'target', tx(`Druck auf ${name}`, `pressure on ${name}`), tx(`Greife den isolierten Bauern ${name} an: Blockiere ihn auf ${stop} und richte die Türme auf die ${FILES[iso.file]}-Linie.`,
              `Attack the isolated pawn on ${name}: blockade it on ${stop} and line up your rooks on the ${FILES[iso.file]}-file.`), [iso.sq, iso.sq + fwd(owner)], { type: 'target', sq: iso.sq, file: iso.file, stop: iso.sq + fwd(owner) });
          }
        }
      }
      const back = list.filter((p) => p.backward).sort((x, y) => Math.abs(x.file - 3.5) - Math.abs(y.file - 3.5))[0];
      if (back) {
        const name = C.sqName(back.sq), stop = C.sqName(back.sq + fwd(owner)), fl = FILES[back.file];
        if (mine) {
          add('backward', owner, 'minus', 34, tx(`Rückständiger Bauer ${name}`, `Backward pawn on ${name}`),
            tx(`Dein Bauer auf ${name} ist hinter seinen Nachbarn zurückgeblieben: Kein eigener Bauer kann ihn decken, und das Feld davor überwacht ein gegnerischer Bauer. Decke ihn mit Figuren und bereite den Vorstoß nach ${stop} vor – gelingt er, ist die Schwäche aufgelöst.`,
              `Your pawn on ${name} has fallen behind its neighbors: none of your pawns can defend it, and an enemy pawn controls the square in front of it. Defend it with pieces and prepare the advance to ${stop} – if that works, the weakness is gone.`), [back.sq]);
        } else {
          add('backward', owner, 'plus', 36, tx(`Rückständiger Bauer ${name}`, `Backward pawn on ${name}`),
            tx(`Der Bauer auf ${name} ist hinter seinen Nachbarn zurückgeblieben; kein Bauer kann ihn mehr decken. Das Feld davor (${stop}) ist ein sicherer Platz für deine Figur, und auf der halboffenen ${fl}-Linie lässt er sich angreifen.`,
              `The pawn on ${name} has fallen behind its neighbors; no pawn can defend it anymore. The square in front of it (${stop}) is a safe spot for your piece, and the pawn can be attacked along the half-open ${fl}-file.`), [back.sq, back.sq + fwd(owner)]);
          if (me.n[ROOK]) step(50, 'target', tx(`Druck auf ${name}`, `pressure on ${name}`), tx(`Erhöhe den Druck auf den rückständigen Bauern ${name}: Türme auf die ${fl}-Linie, eine Figur nach ${stop}.`,
            `Increase the pressure on the backward pawn on ${name}: rooks to the ${fl}-file, a piece to ${stop}.`), [back.sq, back.sq + fwd(owner)], { type: 'target', sq: back.sq, file: back.file, stop: back.sq + fwd(owner) });
        }
      }
      const dbl = list.filter((p) => p.doubled).sort((x, y) => (y.isolated - x.isolated) || (x.rel - y.rel))[0];
      if (dbl) {
        const sqs = list.filter((p) => p.file === dbl.file).map((p) => p.sq);
        const names = joinAnd(sqs.map((s) => C.sqName(s)).sort());
        const w = 16 + (dbl.isolated ? 10 : 0) + (endgame ? 6 : 0);
        if (mine) add('doubled', owner, 'minus', w, tx(`Doppelbauer ${FILES[dbl.file]}-Linie`, `Doubled pawns on the ${FILES[dbl.file]}-file`),
          tx(`Deine Bauern auf ${names} stehen hintereinander und können sich nicht gegenseitig decken. Im Endspiel ist das eine Schwäche – halte bis dahin Figuren auf dem Brett.`,
            `Your pawns on ${names} stand one behind the other and cannot defend each other. In the endgame that is a weakness – keep pieces on the board until then.`), sqs);
        else add('doubled', owner, 'plus', w, tx(`Doppelbauer ${FILES[dbl.file]}-Linie`, `Doubled pawns on the ${FILES[dbl.file]}-file`),
          tx(`Die Bauern auf ${names} stehen hintereinander und können sich nicht gegenseitig decken. Je mehr Figuren getauscht sind, desto leichter werden sie zum Ziel.`,
            `The pawns on ${names} stand one behind the other and cannot defend each other. The more pieces are traded, the easier a target they become.`), sqs);
      }
    };
    describeWeak(myPawns, userSide);
    describeWeak(opPawns, opp);

    // Freibauern
    const bestPasser = (list) => list.filter((p) => p.passed).sort((x, y) => (y.rel - x.rel) || (y.prot - x.prot))[0];
    const myPasser = bestPasser(myPawns), opPasser = bestPasser(opPawns);
    const movesToQueen = (p) => (p.rel === 1 ? 5 : 7 - p.rel);
    const pathFree = (p, owner) => {
      for (let s = p.sq + fwd(owner); !(s & 0x88); s += fwd(owner)) if (b[s]) return false;
      return true;
    };
    let running = false;
    if (myPasser) {
      const name = C.sqName(myPasser.sq), stop = myPasser.sq + fwd(userSide);
      let w = 24 + myPasser.rel * 6 + (endgame ? 18 : 0) + (myPasser.prot ? 6 : 0);
      let text = tx(`Dein Bauer auf ${name} ist ein ${myPasser.prot ? 'gedeckter ' : ''}Freibauer: Kein gegnerischer Bauer kann ihn mehr aufhalten. `,
        `Your pawn on ${name} is a ${myPasser.prot ? 'protected ' : ''}passed pawn: no enemy pawn can stop it anymore. `);
      const rookBehind = me.sq[ROOK].some((r) => (r & 7) === myPasser.file && rel(userSide, r) < myPasser.rel);
      if (pawnEnding && pathFree(myPasser, userSide) && !opPawns.some((p) => p.passed && movesToQueen(p) <= movesToQueen(myPasser) + 1)) {
        const n = movesToQueen(myPasser), d = cheb(pos.king[opp], sqAt(userSide, myPasser.file, 7));
        running = d > n + (pos.side === opp ? 1 : 0);
      }
      if (running) { text += tx(`Der ${oAdj('e')} König steht außerhalb des Quadrats und holt ihn nicht mehr ein – lauf los.`,
        `${O}'s king is outside the square of the pawn and can no longer catch it – start running.`); w = 96; }
      else if (rookBehind) text += tx('Dein Turm steht schon dahinter – so wird er mit jedem Schritt des Bauern stärker. Rücke vor, sobald das Feld davor sicher ist.',
        'Your rook is already behind it – so the rook gets stronger with every step the pawn takes. Advance as soon as the square in front of the pawn is safe.');
      else if (me.n[ROOK]) text += tx('Rücke ihn vor, sobald das Feld davor sicher ist, und stelle einen Turm hinter ihn.',
        'Advance it as soon as the square in front of it is safe, and put a rook behind it.');
      else if (pawnEnding) text += tx('Führe den König vor den Bauern, nicht hinter ihn: Erst erobert der König die Felder, dann folgt der Bauer.',
        'Lead with the king in front of the pawn, not behind it: first the king conquers the squares, then the pawn follows.');
      else text += endgame ? tx('Unterstütze ihn mit dem König und rücke ihn vor.', 'Support it with the king and advance it.') : tx('Im Endspiel wird er zur stärksten Waffe – halte ihn gedeckt.',
        'In the endgame it becomes your strongest weapon – keep it defended.');
      add('passed', userSide, 'plus', Math.min(96, w), tx(`Freibauer ${name}`, `Passed pawn on ${name}`), text, [myPasser.sq]);
      if (endgame || myPasser.rel >= 4) {
        if (running) step(5, 'push', tx('Freibauer vorrücken', 'advance the passed pawn'), tx(`Lauf mit dem Freibauern ${name} zur Umwandlung.`, `Run the passed pawn on ${name} all the way to promotion.`), [myPasser.sq, stop], { type: 'push', sq: myPasser.sq, file: myPasser.file });
        else if (pawnEnding) step(26, 'kingLead', tx('König vor den Bauern', 'king in front of the pawn'), tx(`Führe den König vor den Freibauern ${name} – der Bauer folgt erst, wenn der König ihm die Felder freigemacht hat.`,
          `Bring the king in front of the passed pawn on ${name} – the pawn follows only once the king has cleared the squares for it.`), [myPasser.sq, pos.king[userSide]], { type: 'kingTo', sq: stop + fwd(userSide) });
        else step(35, 'push', tx('Freibauer vorrücken', 'advance the passed pawn'), tx(`Bring den Freibauern ${name} nach vorn`, `Advance the passed pawn on ${name}`) + (me.n[ROOK] && !rookBehind ? tx(' und stelle einen Turm dahinter.', ' and put a rook behind it.') : endgame && !me.n[ROOK] ? tx(' und begleite ihn mit dem König.', ' and escort it with the king.') : '.'),
          [myPasser.sq, stop], { type: 'push', sq: myPasser.sq, file: myPasser.file });
      }
    }
    if (opPasser) {
      const name = C.sqName(opPasser.sq), stop = opPasser.sq + fwd(opp), stopName = C.sqName(stop);
      let w = 24 + opPasser.rel * 6 + (endgame ? 18 : 0) + (opPasser.prot ? 6 : 0);
      let text = tx(`Der Bauer auf ${name} ist ein Freibauer: Keiner deiner Bauern kann ihn mehr aufhalten. `,
        `The pawn on ${name} is a passed pawn: none of your pawns can stop it anymore. `);
      const myKing = pos.king[userSide];
      const blocked = b[stop] && (b[stop] >> 3) === userSide;
      const rookBehind = me.sq[ROOK].some((r) => (r & 7) === opPasser.file && rel(opp, r) < opPasser.rel);
      let lost = false, inSquare = false;
      if (pawnEnding && pathFree(opPasser, opp)) {
        const n = movesToQueen(opPasser), d = cheb(myKing, sqAt(opp, opPasser.file, 7));
        if (d > n + (pos.side === userSide ? 1 : 0)) lost = true; else inSquare = true;
      }
      lost = lost && !(myPasser && movesToQueen(myPasser) <= movesToQueen(opPasser));
      const kingInFront = (myKing & 7) === opPasser.file && rel(opp, myKing) > opPasser.rel;
      let stepDef = null;
      if (lost) { text += tx('Dein König steht außerhalb des Quadrats und holt ihn nicht mehr ein. Deine einzige Chance ist eigenes Gegenspiel.',
        'Your king is outside the square of the pawn and can no longer catch it. Your only chance is counterplay of your own.'); w = 96; }
      else if (blocked) text += tx(`Er ist auf ${stopName} blockiert – lass den Blockadestein dort stehen.`, `It is blockaded on ${stopName} – leave the blockader where it is.`);
      else if (pawnEnding && kingInFront) {
        text += tx('Dein König steht vor ihm – dort gehört er hin. Musst du zurückweichen, dann geradeaus.',
          'Your king is in front of it – that is where it belongs. If you have to retreat, go straight back.');
        stepDef = [24, 'kingFront', tx('König vor dem Bauern halten', 'keep the king in front of the pawn'), tx(`Halte den König vor dem Freibauern ${name}; musst du zurückweichen, dann geradeaus.`,
          `Keep the king in front of the passed pawn on ${name}; if you have to retreat, go straight back.`), [opPasser.sq, myKing], null];
      } else if (pawnEnding || (inSquare && me.pieces === 0)) {
        text += inSquare ? tx('Dein König steht noch im Quadrat des Bauern und kann ihn einholen – lauf ihm sofort entgegen.',
          'Your king is still inside the square of the pawn and can catch it – head toward it right away.') : tx('Bring den König so schnell wie möglich vor ihn.', 'Bring the king in front of it as fast as possible.');
        stepDef = [8, 'catch', tx('Freibauer einholen', 'catch the passed pawn'), tx(`Lauf mit dem König vor den Freibauern ${name}.`, `Run with the king to get in front of the passed pawn on ${name}.`), [opPasser.sq, stop], { type: 'kingTo', sq: stop }];
      } else if (me.n[KNIGHT] + me.n[BISHOP] > 0) {
        text += tx(`Blockiere ihn früh: Eine Figur auf ${stopName} hält ihn an`,
          `Blockade it early: a piece on ${stopName} stops it`) + (me.n[KNIGHT] ? tx(', am besten ein Springer.', ', ideally a knight.') : '.');
        if (!b[stop]) stepDef = [25, 'blockade', tx(`${name} blockieren`, `blockade ${name}`), tx(`Blockiere den Freibauern ${name} auf ${stopName}.`, `Stop the passed pawn on ${name} with a blockade on ${stopName}.`), [stop], { type: 'blockade', sq: stop }];
      } else if (me.n[ROOK]) {
        text += rookBehind ? tx('Dein Turm steht schon hinter ihm und greift ihn an, egal wie weit er läuft. Hol jetzt den König heran.',
          'Your rook is already behind it and attacks it no matter how far it runs. Now bring the king over.')
          : tx('Stell einen Turm hinter ihn: Von dort greift der Turm ihn an, egal wie weit er läuft. Den König holst du als Blockadestein heran.',
            'Put a rook behind it: from there the rook attacks it no matter how far it runs. Bring the king over as a blockader.');
        stepDef = rookBehind ? [25, 'catch', tx('König zum Freibauern', 'king to the passed pawn'), tx(`Hol den König zum Freibauern ${name} heran.`, `Bring the king over to the passed pawn on ${name}.`), [opPasser.sq], { type: 'kingTo', sq: stop }]
          : [25, 'rookBehind', tx('Turm hinter den Freibauern', 'rook behind the passed pawn'), tx(`Stell einen Turm hinter den Freibauern ${name}.`, `Put a rook behind the passed pawn on ${name}.`), [opPasser.sq], { type: 'fileBehind', file: opPasser.file, sq: opPasser.sq }];
      } else text += tx('Halte ihn mit König oder Dame auf, bevor er zu weit kommt.', 'Stop it with the king or queen before it gets too far.');
      add('passed', opp, 'minus', Math.min(96, w), tx(`Gegnerischer Freibauer ${name}`, `Enemy passed pawn on ${name}`), text, [opPasser.sq, stop]);
      if (stepDef && (endgame || opPasser.rel >= 4)) step(...stepDef);
    }

    // Bauerninseln
    const myIsl = pawnIslands(me.files), opIsl = pawnIslands(op.files);
    if (myIsl - opIsl >= 2) add('islands', userSide, 'minus', 14, tx('Zersplitterte Bauern', 'Scattered pawns'), tx(`Deine Bauern bilden ${myIsl} Gruppen, die von ${O} nur ${opIsl}. Jede Gruppe braucht eigenen Schutz – im Endspiel sind deine Bauern anfälliger.`,
      `Your pawns form ${myIsl} groups, ${O}'s only ${opIsl}. Each group needs its own protection – in the endgame your pawns are more vulnerable.`));
    else if (opIsl - myIsl >= 2) add('islands', opp, 'plus', 14, tx('Zersplitterte Bauern beim Gegner', "Opponent's scattered pawns"), tx(`Die Bauern von ${O} bilden ${opIsl} Gruppen, deine nur ${myIsl}. Jede Gruppe braucht eigenen Schutz – im Endspiel findest du dort Ziele.`,
      `${O}'s pawns form ${opIsl} groups, yours only ${myIsl}. Each group needs its own protection – in the endgame you will find targets there.`));

    // Bauernmehrheit an einem Flügel (erst wichtig, wenn die Damen vom Brett sind)
    if (!queensOn || endgame) {
      for (const [wing, lo, hi] of [[tx('Damenflügel', 'queenside'), 0, 2], [tx('Königsflügel', 'kingside'), 5, 7]]) {
        let a = 0, c = 0;
        for (let f = lo; f <= hi; f++) { a += me.files[f].length; c += op.files[f].length; }
        const hasPasser = (list) => list.some((p) => p.passed && p.file >= lo && p.file <= hi);
        if (a >= 2 && a > c && c >= 1 && !hasPasser(myPawns)) {
          add('majority', userSide, 'plus', 24 + (endgame ? 8 : 0), tx(`Bauernmehrheit am ${wing}`, `Pawn majority on the ${wing}`),
            tx(`Am ${wing} hast du ${a} Bauern gegen ${c}. Rücke sie gemeinsam vor – am Ende bleibt ein Freibauer übrig.`,
              `On the ${wing} you have ${a} pawns against ${c}. Advance them together – in the end a passed pawn is left over.`));
          step(80, 'majority', tx(`Mehrheit am ${wing}`, `${wing} majority`), tx(`Rücke deine Bauernmehrheit am ${wing} vor, um einen Freibauern zu bilden.`,
            `Advance your pawn majority on the ${wing} to create a passed pawn.`), [], { type: 'wing', lo, hi });
        } else if (c >= 2 && c > a && a >= 1 && !hasPasser(opPawns)) {
          add('majority', opp, 'minus', 20 + (endgame ? 8 : 0), tx(`Gegnerische Mehrheit am ${wing}`, `Enemy majority on the ${wing}`),
            tx(`Am ${wing} hat ${O} ${c} Bauern gegen ${a}. Daraus kann ein Freibauer entstehen – halte dort einen Verteidiger bereit, am besten den König.`,
              `On the ${wing}, ${O} has ${c} pawns against ${a}. That can produce a passed pawn – keep a defender ready there, ideally the king.`));
        }
      }
    }

    // Karlsbader Struktur (Abtausch im Damengambit, mit vertauschten Farben aus dem Caro-Kann-Abtausch)
    const karlsbad = (x) => {
      const y = x ^ 1, X = st[x], Y = st[y];
      return !X.files[2].length && X.files[3].some((rk) => rel(x, rk << 4) === 3) && X.files[4].length > 0 &&
        Y.files[2].some((rk) => rel(y, rk << 4) === 2) && Y.files[3].some((rk) => rel(y, rk << 4) === 3) && !Y.files[4].length &&
        X.files[1].length > 0 && Y.files[1].length > 0 && !endgame;
    };
    if (karlsbad(userSide)) {
      const b4 = nameAt(userSide, 1, 3), b5 = nameAt(userSide, 1, 4), c6 = nameAt(userSide, 2, 5);
      add('karlsbad', userSide, 'neutral', 33, tx('Karlsbader Struktur', 'Carlsbad structure'),
        tx(`Eine bekannte Bauernstruktur: Du hast die halboffene c-Linie, ${O} die halboffene e-Linie. Dein Standardplan ist der Minoritätsangriff – mit dem b-Bauern nach ${b4} und ${b5}, um auf ${c6} eine Schwäche zu schaffen.`,
          `A well-known pawn structure: you have the half-open c-file, ${O} the half-open e-file. Your standard plan is the minority attack – push the b-pawn to ${b4} and ${b5} to create a weakness on ${c6}.`), [sqAt(userSide, 2, 5)]);
      step(48, 'minority', tx('Minoritätsangriff', 'minority attack'), tx(`Minoritätsangriff: b-Bauer nach ${b4} und ${b5} vorbereiten, um ${c6} zu schwächen; ein Turm gehört auf die c-Linie.`,
        `Minority attack: prepare to push the b-pawn to ${b4} and ${b5} to weaken ${c6}; a rook belongs on the c-file.`), [sqAt(userSide, 2, 5)], { type: 'wing', lo: 0, hi: 1 });
    } else if (karlsbad(opp)) {
      const e4 = nameAt(userSide, 4, 4);
      add('karlsbad', opp, 'neutral', 33, tx('Karlsbader Struktur', 'Carlsbad structure'),
        tx(`Eine bekannte Bauernstruktur: ${O} wird mit dem b-Bauern am Damenflügel vorgehen (Minoritätsangriff), um deinen c-Bauern zu schwächen. Dein Gegenspiel liegt auf der halboffenen e-Linie und am Königsflügel – ein Springer auf ${e4} ist dafür der Dreh- und Angelpunkt.`,
          `A well-known pawn structure: ${O} will advance the b-pawn on the queenside (minority attack) to weaken your c-pawn. Your counterplay lies on the half-open e-file and on the kingside – a knight on ${e4} is the linchpin for that.`), [sqAt(userSide, 4, 4)]);
      if (me.n[ROOK]) step(52, 'file', tx('e-Linie besetzen', 'occupy the e-file'), tx(`Besetze die halboffene e-Linie mit einem Turm und bring einen Springer nach ${e4}.`,
        `Occupy the half-open e-file with a rook and bring a knight to ${e4}.`), [sqAt(userSide, 4, 4)], { type: 'file', file: 4 });
    }

    // --- Offene Linien ---
    const openList = [];
    for (let f = 0; f < 8; f++) if (!me.files[f].length && !op.files[f].length) openList.push(f);
    if (openList.length && (me.n[ROOK] || op.n[ROOK])) {
      const onFile = (o, f) => o.sq[ROOK].some((r) => (r & 7) === f) || o.sq[QUEEN].some((r) => (r & 7) === f);
      const rookOn = (o, f) => o.sq[ROOK].some((r) => (r & 7) === f);
      openList.sort((x, y) => Math.abs(x - 3.5) - Math.abs(y - 3.5));
      const mineOnly = openList.find((f) => rookOn(me, f) && !onFile(op, f));
      // im Endspiel mit wenigen Türmen entscheidet nicht mehr der Streit um eine Linie
      const idleRook = !endgame && me.sq[ROOK].some((r) => !openList.includes(r & 7) && rel(userSide, r) !== 6);
      const theirs = endgame ? undefined : openList.find((f) => rookOn(op, f) && !onFile(me, f));
      const free = idleRook ? openList.find((f) => !rookOn(me, f) && !rookOn(op, f)) : undefined;
      if (theirs !== undefined && idleRook) {
        add('openFile', opp, 'minus', 30, tx(`Offene ${FILES[theirs]}-Linie`, `Open ${FILES[theirs]}-file`),
          tx(`${O} beherrscht die offene ${FILES[theirs]}-Linie. Stelle ihm dort einen Turm entgegen, sonst dringt er auf ihr in deine Stellung ein.`,
            `${O} controls the open ${FILES[theirs]}-file. Oppose it with a rook of your own, or ${O} will invade your position along it.`));
        step(45, 'file', tx(`${FILES[theirs]}-Linie bestreiten`, `contest the ${FILES[theirs]}-file`), tx(`Stelle einen Turm auf die offene ${FILES[theirs]}-Linie, um sie ${O} streitig zu machen.`,
          `Put a rook on the open ${FILES[theirs]}-file to challenge ${O} for it.`), [], { type: 'file', file: theirs });
      } else if (free !== undefined && me.n[ROOK] && openList.length <= 2) {
        add('openFile', userSide, 'neutral', 26, tx(`Offene ${FILES[free]}-Linie`, `Open ${FILES[free]}-file`),
          tx(`Auf der ${FILES[free]}-Linie steht kein Bauer mehr. Wer sie zuerst mit einem Turm besetzt, bestimmt dort das Spiel.`,
            `There are no pawns left on the ${FILES[free]}-file. Whoever gets a rook there first calls the shots on it.`));
        step(60, 'file', tx(`${FILES[free]}-Linie besetzen`, `occupy the ${FILES[free]}-file`), tx(`Besetze die offene ${FILES[free]}-Linie mit einem Turm.`, `Occupy the open ${FILES[free]}-file with a rook.`), [], { type: 'file', file: free });
      } else if (mineOnly !== undefined) {
        add('openFile', userSide, 'plus', 28, tx(`Offene ${FILES[mineOnly]}-Linie`, `Open ${FILES[mineOnly]}-file`),
          tx(`Dein Turm beherrscht die offene ${FILES[mineOnly]}-Linie. Nutze sie zum Eindringen: Ziel ist die ${userSide === WHITE ? '7.' : '2.'} Reihe, wo der Turm Bauern angreift und den König einsperrt.`,
            `Your rook controls the open ${FILES[mineOnly]}-file. Use it to invade: the goal is the ${userSide === WHITE ? '7th' : '2nd'} rank, where the rook attacks pawns and hems in the king.`));
        if (!me.sq[ROOK].some((r) => rel(userSide, r) >= 6)) step(46, 'seventh', tx(`Turm auf die ${userSide === WHITE ? '7.' : '2.'} Reihe`, `rook to the ${userSide === WHITE ? '7th' : '2nd'} rank`), tx(`Dringe mit dem Turm über die ${FILES[mineOnly]}-Linie auf die ${userSide === WHITE ? '7.' : '2.'} Reihe ein.`,
          `Invade along the ${FILES[mineOnly]}-file and bring the rook to the ${userSide === WHITE ? '7th' : '2nd'} rank.`), [], { type: 'seventh' });
      }
    }
    // Turm auf der 7. Reihe
    for (const r of me.sq[ROOK]) {
      if (rel(userSide, r) === 6 && (rel(userSide, pos.king[opp]) === 7 || op.pawns.some((p) => rel(userSide, p) === 6))) {
        add('seventh', userSide, 'plus', 30, tx(`Turm auf der ${userSide === WHITE ? '7.' : '2.'} Reihe`, `Rook on the ${userSide === WHITE ? '7th' : '2nd'} rank`),
          tx(`Dein Turm auf ${C.sqName(r)} greift die Bauern von der Seite an und hält den ${oAdj('en')} König auf der Grundreihe fest. Lass ihn dort.`,
            `Your rook on ${C.sqName(r)} attacks the pawns from the side and keeps ${O}'s king confined to the back rank. Leave it there.`), [r]);
        break;
      }
    }

    // --- Königssicherheit ---
    const myK = kingState(pos, st, userSide), opK = kingState(pos, st, opp);
    const myDev = 4 - undeveloped(pos, userSide).length, opDev = 4 - undeveloped(pos, opp).length;
    const queenLeaves = (side) => pos.side !== side && pendingList.some((h) => h.type === QUEEN);
    if (!endgame && op.n[QUEEN] && !queenLeaves(opp)) {
      if (myK.middle && ply >= 10) {
        const kf = pos.king[userSide] & 7, exposed = !me.files[kf].length;
        if (myK.canCastle) {
          add('kingMiddle', userSide, 'minus', 44 + (exposed ? 14 : 0) + (ply >= 16 ? 6 : 0), tx('König in der Mitte', 'King in the center'),
            tx('Dein König steht noch in der Mitte. Rochiere, bevor sich das Zentrum öffnet – danach steht er sicher, und der Turm kommt ins Spiel.',
              'Your king is still in the center. Castle before the center opens – then the king is safe and the rook comes into play.'), [pos.king[userSide]]);
          step(10, 'castle', tx('König sichern', 'secure the king'), tx('Rochiere und bring den König in Sicherheit.', 'Castle and bring the king to safety.'), [pos.king[userSide]], { type: 'castle' });
        } else if (ply >= 12) {
          add('kingMiddle', userSide, 'minus', 52 + (exposed ? 14 : 0), tx('König ohne Rochade', 'King can no longer castle'), myK.trapped !== undefined
            ? tx(`Dein König kann nicht mehr rochieren und sperrt den Turm auf ${C.sqName(myK.trapped)} ein. Halte das Zentrum geschlossen und bring den König von Hand in die Ecke, damit der Turm ins Spiel kommt.`,
              `Your king can no longer castle and shuts in the rook on ${C.sqName(myK.trapped)}. Keep the center closed and walk the king into the corner by hand so the rook can come into play.`)
            : tx('Dein König kann nicht mehr rochieren und steht in der Mitte. Halte das Zentrum geschlossen, solange die Damen auf dem Brett sind, und tausche Angreifer ab.',
              'Your king can no longer castle and is stuck in the center. Keep the center closed as long as the queens are on the board, and trade off attackers.'), [pos.king[userSide]]);
          step(12, 'shelter', tx('Zentrum geschlossen halten', 'keep the center closed'), tx('Halte das Zentrum geschlossen und tausche Angriffsfiguren, vor allem die Damen.',
            'Keep the center closed and trade attacking pieces, above all the queens.'));
        }
      } else if (myK.wing && (myK.missing.length >= 2 || myK.missing.includes(pos.king[userSide] & 7))) {
        const files = (myK.open.length ? myK.open : myK.missing).map((f) => FILES[f] + tx('-Linie', '-file'));
        add('kingShield', userSide, 'minus', 36 + myK.missing.length * 6 + myK.open.length * 6, tx('Offener Königsflügel', 'Open kingside'),
          tx(`Vor deinem König fehlt der Bauernschutz (${joinAnd(files)}). Halte Verteidiger in seiner Nähe, ziehe dort keine weiteren Bauern und biete Damentausch an.`,
            `The pawn cover in front of your king is missing (${joinAnd(files)}). Keep defenders close to the king, do not move any more pawns there, and offer a queen trade.`), [pos.king[userSide]]);
      }
    }
    if (!endgame && me.n[QUEEN] && !queenLeaves(userSide)) {
      if (opK.middle && ply >= 12) {
        const kf = pos.king[opp] & 7, exposed = !op.files[kf].length;
        add('kingMiddleOpp', opp, 'plus', 38 + (exposed ? 14 : 0) + (opK.canCastle ? 0 : 8), tx('Gegnerischer König in der Mitte', 'Enemy king in the center'),
          opK.canCastle
            ? tx(`Der ${oAdj('e')} König ist noch nicht rochiert. Entwickle mit Tempo und öffne das Zentrum, bevor er sich in Sicherheit bringt.`,
              `${O}'s king has not castled yet. Develop with tempo and open the center before the king gets to safety.`)
            : tx(`Der ${oAdj('e')} König kann nicht mehr rochieren. Öffne Linien im Zentrum – jede offene Linie führt jetzt zu ihm.`,
              `${O}'s king can no longer castle. Open lines in the center – every open line now leads to the king.`), [pos.king[opp]]);
        if (myDev >= opDev && !myK.middle) step(40, 'openCenter', tx('Zentrum öffnen', 'open the center'), tx(`Öffne das Zentrum, solange der ${oAdj('e')} König in der Mitte steht.`,
          `Open the center while ${O}'s king is still in the middle.`), [pos.king[opp]], { type: 'open' });
      } else if (opK.wing && (opK.missing.length >= 2 || opK.missing.includes(pos.king[opp] & 7))) {
        const files = (opK.open.length ? opK.open : opK.missing).map((f) => FILES[f] + tx('-Linie', '-file'));
        add('kingShieldOpp', opp, 'plus', 34 + opK.missing.length * 6 + opK.open.length * 6, tx('Geschwächter Königsflügel', 'Weakened kingside'),
          tx(`Dem ${oAdj('en')} König fehlt Bauernschutz (${joinAnd(files)}). Dort liegt dein Angriffsziel: Bring Dame und eine weitere Figur in seine Nähe.`,
            `${O}'s king lacks pawn cover (${joinAnd(files)}). That is your target: bring the queen and one more piece close to the king.`), [pos.king[opp]]);
        if (diff > -200) step(42, 'kingAttack', tx('Königsangriff', 'attack the king'), tx(`Richte Dame und Leichtfiguren auf den geschwächten Königsflügel von ${O}.`,
          `Aim your queen and minor pieces at ${O}'s weakened kingside.`), [pos.king[opp]], { type: 'near', sq: pos.king[opp] });
      }
    }

    // --- Zentrum und Raum ---
    const centerPawns = (side) => [3, 4].filter((f) => b[sqAt(side, f, 3)] === (PAWN | (side << 3)));
    if (!endgame) {
      const mc = centerPawns(userSide), oc = centerPawns(opp);
      if (mc.length === 2 && oc.length === 0) {
        add('center', userSide, 'plus', 26, tx('Starkes Bauernzentrum', 'Strong pawn center'),
          tx(`Deine Bauern auf ${nameAt(userSide, 3, 3)} und ${nameAt(userSide, 4, 3)} beherrschen das Zentrum und nehmen den gegnerischen Figuren die besten Felder. Stütze sie mit Figuren, statt sie voreilig vorzurücken.`,
            `Your pawns on ${nameAt(userSide, 3, 3)} and ${nameAt(userSide, 4, 3)} control the center and take the best squares away from the enemy pieces. Support them with pieces instead of advancing them too early.`), [sqAt(userSide, 3, 3), sqAt(userSide, 4, 3)]);
      } else if (oc.length === 2 && mc.length === 0) {
        add('center', opp, 'minus', 26, tx('Gegnerisches Bauernzentrum', 'Enemy pawn center'),
          tx(`${O} hat mit ${nameAt(opp, 3, 3)} und ${nameAt(opp, 4, 3)} das Zentrum besetzt. Greif es von der Seite an: mit einem Bauernhebel (c- oder f-Bauer) und mit Figurendruck.`,
            `${O} has occupied the center with ${nameAt(opp, 3, 3)} and ${nameAt(opp, 4, 3)}. Attack it from the side: with a pawn break (c- or f-pawn) and with piece pressure.`), [sqAt(opp, 3, 3), sqAt(opp, 4, 3)]);
        step(58, 'lever', tx('Zentrum angreifen', 'attack the center'), tx(`Greif das Bauernzentrum von ${O} mit einem Bauernhebel an.`,
          `Attack ${O}'s pawn center with a pawn break.`), [sqAt(opp, 3, 3), sqAt(opp, 4, 3)], { type: 'open' });
      }
      const wedge = (side) => {
        for (const f of [3, 4]) {
          const sq = sqAt(side, f, 4);
          if (b[sq] === (PAWN | (side << 3)) && pawnGuards(b, side, sq)) return sq;
        }
        return -1;
      };
      const mw = wedge(userSide), ow = wedge(opp);
      if (mw >= 0 && !(myPasser && myPasser.sq === mw)) {
        add('space', userSide, 'plus', 20, tx('Raumvorteil', 'Space advantage'),
          tx(`Dein Bauer auf ${C.sqName(mw)} steht tief in der gegnerischen Hälfte und nimmt ${O} Felder für die Figuren. Mit mehr Raum gruppierst du leichter um – vermeide Abtausch, der ${O} entlastet.`,
            `Your pawn on ${C.sqName(mw)} sits deep in the enemy half and takes squares away from ${O}'s pieces. With more space you can regroup more easily – avoid trades that would relieve ${O}.`), [mw]);
      } else if (ow >= 0 && !(opPasser && opPasser.sq === ow)) {
        add('space', opp, 'minus', 20, tx('Wenig Raum', 'Little space'),
          tx(`Der Bauer auf ${C.sqName(ow)} engt deine Figuren ein. Abtausch von Figuren lindert die Enge; greife außerdem die Bauernkette an ihrem Fuß mit einem Hebel an.`,
            `The pawn on ${C.sqName(ow)} cramps your pieces. Trading pieces eases the squeeze; also attack the pawn chain at its base with a pawn break.`), [ow]);
      }
    }

    // --- Vorposten und schwache Felder ---
    for (const sq of me.sq[KNIGHT]) {
      if (isOutpost(b, userSide, sq)) {
        add('outpost', userSide, 'plus', 26 + (rel(userSide, sq) - 3) * 5, tx(`Vorposten ${C.sqName(sq)}`, `Outpost on ${C.sqName(sq)}`),
          tx(`Dein Springer auf ${C.sqName(sq)} ist von einem Bauern gedeckt und kann von keinem Bauern vertrieben werden. Von dort wirkt er tief in die gegnerische Stellung – halte ihn dort.`,
            `Your knight on ${C.sqName(sq)} is defended by a pawn and cannot be driven away by any pawn. From there it reaches deep into the enemy position – keep it there.`), [sq]);
        break;
      }
    }
    for (const sq of op.sq[KNIGHT]) {
      if (isOutpost(b, opp, sq)) {
        add('outpostOpp', opp, 'minus', 26 + (rel(opp, sq) - 3) * 5, tx(`Gegnerischer Vorposten ${C.sqName(sq)}`, `Enemy outpost on ${C.sqName(sq)}`),
          tx(`Der Springer auf ${C.sqName(sq)} ist von einem Bauern gedeckt, und keiner deiner Bauern kann ihn vertreiben. Tausche ihn gegen eine Leichtfigur ab, bevor er Schaden anrichtet.`,
            `The knight on ${C.sqName(sq)} is defended by a pawn, and none of your pawns can drive it away. Trade it for a minor piece before it does damage.`), [sq]);
        break;
      }
    }
    if (me.n[KNIGHT] && !endgame && !items.some((i) => i.key === 'outpost')) {
      let hole = -1;
      for (const r of [5, 4]) {
        for (const f of [3, 4, 2, 5]) {
          const sq = sqAt(userSide, f, r), p = b[sq];
          if (hole < 0 && (!p || ((p >> 3) === opp && (p & 7) !== PAWN)) && isOutpost(b, userSide, sq)) hole = sq;
        }
      }
      if (hole >= 0) {
        add('hole', userSide, 'plus', 22, tx(`Schwaches Feld ${C.sqName(hole)}`, `Weak square ${C.sqName(hole)}`),
          tx(`Das Feld ${C.sqName(hole)} kann kein ${oAdj('er')} Bauer mehr decken, und dein Bauer überwacht es. Ein Springer wäre dort kaum zu vertreiben – suche einen Weg dorthin.`,
            `${O} has no pawn left that can defend the square ${C.sqName(hole)}, and your pawn controls it. A knight would be hard to drive away from there – look for a route to it.`), [hole]);
        step(65, 'outpost', tx(`Springer nach ${C.sqName(hole)}`, `knight to ${C.sqName(hole)}`), tx(`Bring einen Springer auf das Feld ${C.sqName(hole)}.`, `Bring a knight to the square ${C.sqName(hole)}.`), [hole], { type: 'square', piece: KNIGHT, sq: hole });
      }
    }

    // --- Figurenaktivität ---
    const myUnd = undeveloped(pos, userSide);
    if (phase !== 'endspiel' && ply < 30) {
      if (ply < 8 && phase === 'eroeffnung') {
        step(15, 'opening', tx('Eröffnungsaufbau', 'opening setup'), tx('Zentrum besetzen, die Leichtfiguren entwickeln und rochieren.',
          'Occupy the center, develop the minor pieces, and castle.'), [], { type: 'develop' });
      } else if (myUnd.length >= 1) {
        const names = joinAnd(myUnd.map((sq) => pieceAt(pos, sq)));
        if (myUnd.length >= 2 && ply >= 10) add('undeveloped', userSide, 'minus', 26 + myUnd.length * 5 + (ply >= 14 ? 8 : 0), tx('Entwicklung', 'Development'),
          tx(`${names} stehen noch auf ihren Ausgangsfeldern. Bring sie ins Spiel, bevor du etwas unternimmst – was nicht mitspielt, fehlt im Angriff wie in der Verteidigung.`,
            `${cap1(names)} are still on their starting squares. Bring them into play before you undertake anything – whatever is not taking part is missing in attack and defense alike.`), myUnd);
        step(20, 'develop', tx('Entwicklung abschließen', 'complete development'), tx(`Schließe die Entwicklung ab: ${names} ins Spiel bringen.`, `Complete your development: bring ${names} into play.`), myUnd, { type: 'develop' });
      }
      if (myDev - opDev >= 2 && ply >= 8) {
        add('devLead', userSide, 'plus', 30, tx('Entwicklungsvorsprung', 'Lead in development'),
          tx(`Du hast mehr Figuren im Spiel als ${O}. Dieser Vorsprung verfällt, sobald ${O} nachzieht: Öffne die Stellung und schaffe jetzt Drohungen.`,
            `You have more pieces in play than ${O}. This lead evaporates as soon as ${O} catches up: open the position and create threats now.`));
      }
    }
    // Springer am Rand
    for (const sq of me.sq[KNIGHT]) {
      const f = sq & 7, r = rel(userSide, sq);
      if ((f !== 0 && f !== 7) || r === 0 || ply < 12) continue;
      let safe = 0;
      for (const d of C.KNIGHT_D) {
        const t = sq + d;
        if (t & 0x88) continue;
        const p = b[t];
        if (p && (p >> 3) === userSide) continue;
        const ep = PAWN | (opp << 3);
        const hit = [t + fwd(userSide) - 1, t + fwd(userSide) + 1].some((x) => !(x & 0x88) && b[x] === ep);
        if (!hit) safe++;
      }
      if (safe <= 1) {
        add('rimKnight', userSide, 'minus', 18, tx(`Springer am Rand`, `Knight on the rim`),
          tx(`Dein Springer auf ${C.sqName(sq)} hat am Rand kaum Felder. Führe ihn zurück Richtung Zentrum, dort beherrscht er doppelt so viele Felder.`,
            `Your knight on ${C.sqName(sq)} has hardly any squares on the edge. Bring it back toward the center, where it controls twice as many squares.`), [sq]);
        break;
      }
    }
    // Schlechter Läufer: steht hinter eigenen Zentrumsbauern seiner Feldfarbe, die von Bauern blockiert sind
    const badBishop = (side) => {
      const o = st[side];
      for (const sq of o.sq[BISHOP]) {
        const col = squareColor(sq), blocked = [];
        for (const p of o.pawns) {
          const f = p & 7, ahead = b[p + fwd(side)];
          if (squareColor(p) !== col || f < 2 || f > 5 || rel(side, p) < 2) continue;
          if ((ahead & 7) === PAWN && rel(side, sq) < rel(side, p)) blocked.push(p);
        }
        if (blocked.length >= 2 && blocked.some((p) => (p & 7) === 3 || (p & 7) === 4)) return { sq, blocked };
      }
      return null;
    };
    const myBad = badBishop(userSide), opBad = badBishop(opp);
    if (myBad) {
      add('badBishop', userSide, 'minus', 22, tx('Eingesperrter Läufer', 'Hemmed-in bishop'),
        tx(`Dein Läufer auf ${C.sqName(myBad.sq)} steht hinter deinen blockierten Bauern auf ${joinAnd(myBad.blocked.map((s) => C.sqName(s)))}, die auf seiner Feldfarbe stehen und ihm die Diagonalen versperren. Bring ihn vor die Bauernkette oder tausche ihn ab.`,
          `Your bishop on ${C.sqName(myBad.sq)} is stuck behind your blocked pawns on ${joinAnd(myBad.blocked.map((s) => C.sqName(s)))}, which stand on squares of its color and block its diagonals. Get it out in front of the pawn chain or trade it off.`), [myBad.sq]);
      step(70, 'bishop', tx('Läufer befreien', 'free the bishop'), tx(`Bring den Läufer ${C.sqName(myBad.sq)} vor die eigenen Bauern oder tausche ihn ab.`,
        `Get the bishop on ${C.sqName(myBad.sq)} out in front of your own pawns, or trade it off.`), [myBad.sq], { type: 'from', sq: myBad.sq });
    }
    if (opBad) {
      add('badBishopOpp', opp, 'plus', 20, tx('Eingesperrter Läufer beim Gegner', "Opponent's hemmed-in bishop"),
        tx(`Der Läufer auf ${C.sqName(opBad.sq)} steht hinter den eigenen blockierten Bauern auf ${joinAnd(opBad.blocked.map((s) => C.sqName(s)))}. Tausche ihn möglichst nicht ab – er bleibt passiv, und die Felder der anderen Farbe kann er nie verteidigen.`,
          `The bishop on ${C.sqName(opBad.sq)} is stuck behind its own blocked pawns on ${joinAnd(opBad.blocked.map((s) => C.sqName(s)))}. Avoid trading it if you can – it stays passive and can never defend the squares of the other color.`), [opBad.sq]);
    }

    // --- Endspiel ---
    if (endgame) {
      const myKd = centerDist(pos.king[userSide]), opKd = centerDist(pos.king[opp]);
      if (!queensOn && !(pawnEnding && (myPasser || opPasser))) {
        if (myKd >= 2 && myKd > opKd) {
          add('kingActivity', userSide, 'minus', 34, tx('König abseits', 'King out of play'),
            tx(`Im Endspiel ist der König eine starke Figur – deiner steht weiter vom Zentrum entfernt als der ${oAdj('e')}. Führe ihn sofort dorthin.`,
              `In the endgame the king is a strong piece – yours is farther from the center than ${O}'s. Bring it there right away.`), [pos.king[userSide]]);
          step(22, 'kingCenter', tx('König aktivieren', 'activate the king'), tx('Führe den König ins Zentrum.', 'Bring the king to the center.'), [pos.king[userSide]], { type: 'kingCenter' });
        } else if (opKd >= 2 && opKd > myKd) {
          add('kingActivity', userSide, 'plus', 28, tx('Aktiver König', 'Active king'),
            tx(`Dein König steht näher am Zentrum als der ${oAdj('e')}. Im Endspiel entscheidet das oft: Geh mit ihm auf die gegnerischen Bauern los.`,
              `Your king is closer to the center than ${O}'s. In the endgame that is often decisive: go after the enemy pawns with it.`), [pos.king[userSide]]);
        } else if (myKd >= 2) {
          step(22, 'kingCenter', tx('König aktivieren', 'activate the king'), tx('Führe den König ins Zentrum – im Endspiel ist er eine Angriffsfigur.',
            'Bring the king to the center – in the endgame it is an attacking piece.'), [pos.king[userSide]], { type: 'kingCenter' });
        }
      }
      if (pawnEnding) {
        const mk = pos.king[userSide], ok = pos.king[opp];
        const sameLine = (mk & 7) === (ok & 7) || (mk >> 4) === (ok >> 4);
        if (sameLine && cheb(mk, ok) === 2) {
          const spare = me.pawns.some((p) => !b[p + fwd(userSide)]);
          if (pos.side === userSide) add('opposition', opp, 'minus', 40, tx('Opposition', 'Opposition'),
            tx(`Die Könige stehen sich gegenüber, und du bist am Zug: ${O} hat die Opposition, dein König muss weichen.`,
              `The kings face each other and it is your move: ${O} has the opposition, and your king must give way.`) + (spare ? tx(' Ein Bauernzug als Tempo kann sie dir zurückgeben.', ' A pawn move to pass the tempo can win it back for you.') : ''), [mk, ok]);
          else add('opposition', userSide, 'plus', 40, tx('Opposition', 'Opposition'),
            tx(`Die Könige stehen sich gegenüber, und ${O} ist am Zug: Du hast die Opposition, der ${oAdj('e')} König muss weichen.`,
              `The kings face each other and it is ${O}'s move: you have the opposition, and ${O}'s king must give way.`), [mk, ok]);
        } else if (!running && cheb(mk, ok) <= 4) {
          step(28, 'opposition', tx('Opposition nehmen', 'take the opposition'), tx(`Stell deinen König dem ${oAdj('en')} gegenüber, mit einem Feld Abstand (Opposition) – dann muss er weichen.`,
            `Place your king opposite ${O}'s, with one square between them (the opposition) – then ${O}'s king must give way.`), [mk, ok], { type: 'opposition' });
        }
      }
      // ungleichfarbige Läufer
      if (me.pieces === VALUE[BISHOP] && op.pieces === VALUE[BISHOP] && me.n[BISHOP] === 1 && op.n[BISHOP] === 1 &&
        squareColor(me.sq[BISHOP][0]) !== squareColor(op.sq[BISHOP][0])) {
        add('oppositeBishops', userSide, 'neutral', 38, tx('Ungleichfarbige Läufer', 'Opposite-colored bishops'),
          tx('Die beiden Läufer laufen auf verschiedenen Feldfarben und können einander nie angreifen. Solche Endspiele enden oft remis, selbst mit einem Bauern mehr – der Verteidiger blockiert auf der Farbe seines Läufers.',
            'The two bishops travel on squares of different colors and can never attack each other. Such endgames are often drawn, even with an extra pawn – the defender blockades on the color of their bishop.'));
      }
    }

    // --- Bauernhebel: der Vorstoß, der einen gegnerischen Bauern angreift und Linien öffnet ---
    if (!endgame && !(ply < 8 && phase === 'eroeffnung')) {
      const ownPawn = PAWN | (userSide << 3), enemyPawn = PAWN | (opp << 3), up = fwd(userSide);
      let lever = null;
      for (const sq of me.pawns) {
        const f = sq & 7;
        if (f === 0 || f === 7) continue;
        const targets = [sq + up];
        if (rel(userSide, sq) === 1 && !b[sq + up]) targets.push(sq + 2 * up);
        for (const t of targets) {
          if ((t & 0x88) || b[t]) continue;
          const hit = [t + up - 1, t + up + 1].filter((x) => !(x & 0x88) && b[x] === enemyPawn);
          if (!hit.length) continue;
          // schon jetzt ein Hebel? Dann ist nichts vorzubereiten.
          if ([sq + up - 1, sq + up + 1].some((x) => !(x & 0x88) && b[x] === enemyPawn)) continue;
          const guards = pos.attackers(t, userSide).filter((x) => x !== sq).length;
          const hits = pos.attackers(t, opp).length;
          const central = 4 - Math.abs(f - 3.5) + (hit.some((x) => (x & 7) === 3 || (x & 7) === 4) ? 2 : 0);
          const cand = { from: sq, to: t, hit: hit[0], ready: guards >= hits, central };
          if (!lever || cand.central > lever.central) lever = cand;
        }
      }
      if (lever) {
        const name = C.sqName(lever.to), tgt = C.sqName(lever.hit);
        step(85, 'pawnLever', tx(`Hebel ${name}`, `pawn break ${name}`), lever.ready
          ? tx(`Der Bauernhebel ${name} greift den Bauern ${tgt} an und öffnet Linien für deine Figuren – prüfe, ob er jetzt schon geht.`,
            `The pawn break ${name} attacks the pawn on ${tgt} and opens lines for your pieces – check whether it already works now.`)
          : tx(`Bereite den Bauernhebel ${name} vor: Er greift den Bauern ${tgt} an und öffnet Linien, aber das Feld ${name} braucht noch mehr Deckung.`,
            `Prepare the pawn break ${name}: it attacks the pawn on ${tgt} and opens lines, but the square ${name} still needs more support.`),
          [lever.to, lever.hit], { type: 'leverTo', from: lever.from, sq: lever.to });
      }
    }

    // --- Turm ohne Aufgabe (wenn sonst kein Plan trägt) ---
    if (phase === 'mittelspiel' && me.n[ROOK]) {
      const idle = me.sq[ROOK].find((r) => rel(userSide, r) === 0 && ((r & 7) === 0 || (r & 7) === 7) && me.files[r & 7].length > 0);
      if (idle !== undefined) step(90, 'rook', tx('Turm aktivieren', 'activate the rook'), tx(`Bring den Turm ${C.sqName(idle)} ins Spiel – auf eine offene, halboffene oder zentrale Linie.`,
        `Bring the rook on ${C.sqName(idle)} into play – on an open, half-open, or central file.`), [idle], { type: 'rookFile', sq: idle });
    }

    const everyKey = opts && opts.all ? steps.map((s) => s.key) : null;
    // Mitten in einem Schlagabtausch: Merkmale, die an einer hängenden Figur hängen, sind im nächsten Zug überholt.
    if (pending >= 100) {
      const gone = new Set(pendingList.map((h) => h.sq));
      const stable = (x) => !x.squares.some((sq) => gone.has(sq));
      for (let i = items.length - 1; i >= 0; i--) if (!stable(items[i])) items.splice(i, 1);
      for (let i = steps.length - 1; i >= 0; i--) if (!stable(steps[i])) steps.splice(i, 1);
    }
    items.sort((x, y) => y.weight - x.weight);
    steps.sort((x, y) => x.prio - y.prio);
    const chosen = running ? steps.slice(0, 1) : steps.slice(0, 3);
    let text = '';
    if (chosen.length === 1) text = tx('Dein Plan: ', 'Your plan: ') + chosen[0].text;
    else if (chosen.length > 1) text = tx('Dein Plan: ', 'Your plan: ') + chosen.map((s, i) => `${i + 1}. ${s.text}`).join(' ');
    else if (phase === 'eroeffnung') text = tx('Dein Plan: Zentrum besetzen, die Leichtfiguren entwickeln und rochieren.',
      'Your plan: occupy the center, develop the minor pieces, and castle.');
    else if (phase === 'endspiel') text = tx('Dein Plan: König aktivieren und die eigenen Bauern beisammenhalten.', 'Your plan: activate the king and keep your pawns together.');
    else text = tx('Die Stellung hat keine klaren Schwächen. Verbessere Zug um Zug die Figur, die am wenigsten leistet, und warte auf eine Lockerung beim Gegner.',
      'The position has no clear weaknesses. Move by move, improve the piece that is doing the least, and wait for your opponent to loosen up.');
    if (everyKey) return { items, plan: { text, steps: chosen, keys: everyKey }, phase };
    return { items, plan: { text, steps: chosen }, phase };
  }

  // ---------- Was ein Zug bewirkt ----------

  const SLIDE = { 3: C.BISHOP_D, 4: C.ROOK_D, 5: C.KING_D };
  const isDiag = (d) => d === 15 || d === 17 || d === -15 || d === -17;

  /** Alle Felder, die die Figur auf `sq` angreift oder deckt (bis einschließlich des ersten besetzten Feldes). */
  function attacksFrom(b, sq) {
    const p = b[sq], t = p & 7, side = p >> 3, out = [];
    if (t === PAWN) {
      for (const d of [fwd(side) - 1, fwd(side) + 1]) if (!((sq + d) & 0x88)) out.push(sq + d);
    } else if (t === KNIGHT || t === KING) {
      for (const d of (t === KNIGHT ? C.KNIGHT_D : C.KING_D)) if (!((sq + d) & 0x88)) out.push(sq + d);
    } else if (SLIDE[t]) {
      for (const d of SLIDE[t]) {
        let s = sq + d;
        while (!(s & 0x88)) { out.push(s); if (b[s]) break; s += d; }
      }
    }
    return out;
  }
  function isPassedPawn(b, side, sq) {
    const ep = PAWN | ((side ^ 1) << 3), own = PAWN | (side << 3), f = sq & 7, step = fwd(side);
    for (let s = sq + step; !(s & 0x88); s += step) {
      if (b[s] === own || b[s] === ep) return false;
      if (f > 0 && b[s - 1] === ep) return false;
      if (f < 7 && b[s + 1] === ep) return false;
    }
    return true;
  }
  const defaultPly = (pos) => (pos.full - 1) * 2 + (pos.side === WHITE ? 0 : 1);

  /**
   * Sammelt die erkennbaren Absichten eines Zuges. `pos` ist die Stellung vor dem Zug und bleibt unverändert.
   * Alle Angaben sind am Brett nachgeprüft (Schlagfolgen über pos.see); was sich nicht belegen lässt, fehlt.
   */
  function facts(pos, m) {
    const mover = pos.side, opp = mover ^ 1, b = pos.board;
    const from = C.mFrom(m), to = C.mTo(m), piece = C.mPiece(m), t = piece & 7;
    const cap = C.mCap(m) & 7, flags = C.mFlags(m);
    const ep = !!(flags & C.F_EP), isCastle = !!(flags & C.F_CASTLE);
    const capSq = ep ? to - fwd(mover) : to;
    const last = pos.ply > 0 ? pos.hMove[pos.ply - 1] : 0;
    const st = scan(pos);
    const endgame = st[0].pieces + st[1].pieces <= 2700;
    const f = {
      t, from, to, cap, promo: C.mPromo(m),
      castle: isCastle ? (to > from ? 'kingside' : 'queenside') : null,
      recapture: !!(cap && last && C.mCap(last) && C.mTo(last) === to),
      wasAttacked: t !== KING && t !== PAWN && pos.see(from, opp) > 0,
      develops: false, center: false, attacks: [], pins: [], check: false, mate: false,
      openFile: -1, flank: null, luft: false, takeable: 0,
      // ab hier: Ergänzungen
      ep, capSq, capKind: null, canRecapture: false, lead: st[mover].mat - st[opp].mat,
      discoveredCheck: false, doubleCheck: false, discovered: [], fork: false, skewers: [],
      halfOpenFile: -1, seventh: false, outpost: false, levers: [], passedPush: 0, luftloch: false, luftSq: -1,
      guards: [], supports: [], opens: [], connects: false, offersTrade: 0, fianchetto: false, space: false,
      outOfCheck: pos.inCheck(), kingCenter: false, opposition: false, centralizes: false, defendsKing: false,
      mateThreat: '', controls: [], mobBefore: 0, mobAfter: 0, back: rel(mover, to) < rel(mover, from),
      hits: [], hitsBefore: [], side: mover, stopsMate: '', eyes: [], lastCap: last ? C.mCap(last) & 7 : 0, props: [],
      kingToPasser: null, rookBehind: null, mateThreatNew: false, denies: 0, losesCastling: t === KING && !isCastle && canStillCastle(pos, mover),
    };
    const homeRank = mover === WHITE ? 0 : 7;
    const relTo = rel(mover, to), file = to & 7;
    if ((t === KNIGHT || t === BISHOP) && (from >> 4) === homeRank && (to >> 4) !== homeRank && pos.full <= 16) {
      f.develops = true;
      if (t === BISHOP && relTo === 1 && (file === 1 || file === 6)) f.fianchetto = true;
    }
    if (t === PAWN) {
      if ((file === 3 || file === 4) && relTo === 3) f.center = true;
      else if ((file === 3 || file === 4) && relTo === 4 && !cap) f.space = true;
      else if (file === 2 && relTo === 3 && pos.full <= 12) f.center = 'c';
      else if ((file === 0 || file === 7) && relTo === 2 && !cap) f.luft = true;
      else if (relTo >= 3 && !cap) f.flank = file < 3 ? 'queenside' : file > 4 ? 'kingside' : null;
    }
    if (t === ROOK && !cap && (from & 7) !== file) {
      if (!st[mover].files[file].length) {
        if (!st[opp].files[file].length) f.openFile = file;
        else f.halfOpenFile = file;
      }
    }
    // Luftloch: der König steht hinter einer geschlossenen Bauernreihe, und der Zug gibt ihm ein Fluchtfeld
    const ownKing = pos.king[mover];
    let luftCandidate = false;
    if (t === PAWN && !cap && rel(mover, from) === 1 && relTo === 2 && rel(mover, ownKing) === 0 && Math.abs((from & 7) - (ownKing & 7)) <= 1 &&
      ((from & 7) <= 1 || (from & 7) >= 6) &&
      ((ownKing & 7) >= 5 || (ownKing & 7) <= 2) && st[opp].n[ROOK] + st[opp].n[QUEEN] > 0) {
      luftCandidate = true;
      for (let ff = Math.max(0, (ownKing & 7) - 1); ff <= Math.min(7, (ownKing & 7) + 1); ff++) {
        const p = b[ownKing + fwd(mover) + ff - (ownKing & 7)];
        if (!p || (p >> 3) !== mover) luftCandidate = false;
      }
    }
    // Droht der Gegner in der Ausgangsstellung ein Matt in einem Zug?
    let mateBefore = '';
    if (!f.outOfCheck && st[opp].n[QUEEN] + st[opp].n[ROOK] > 0) {
      pos.makeNull();
      for (const mv of pos.gen(false)) {
        pos.make(mv);
        const mates = !pos.attacked(pos.king[opp], mover) && pos.inCheck() && !pos.legal().length;
        pos.unmake();
        if (mates) { mateBefore = C.sanDe(pos.san(mv)); break; }
      }
      pos.unmakeNull();
    }
    const hitBefore = isCastle ? [] : attacksFrom(b, from);
    f.hitsBefore = hitBefore;
    f.mobBefore = hitBefore.filter((s) => !b[s] || (b[s] >> 3) !== mover).length;
    const hangBefore = hangingPieces(pos, mover).filter((h) => h.sq !== from);
    const connectedBefore = rooksConnected(b, mover);
    const pressure = () => {
      let n = 0;
      for (const tt of [KNIGHT, BISHOP, ROOK, QUEEN]) for (const s of st[opp].sq[tt]) if (cheb(s, ownKing) <= 3) n += tt === QUEEN ? 2 : 1;
      return n;
    };
    if (!cap && !isCastle && t !== PAWN && t !== KING && f.back && cheb(to, ownKing) <= 2 && cheb(from, ownKing) > 2 && pressure() >= 3) f.defendsKing = true;

    pos.make(m);
    const after = pos.board, moved = after[to] & 7;
    const replies = pos.legal();
    f.check = pos.inCheck();
    f.mate = f.check && !replies.length;
    if (mateBefore) {
      let still = false;
      for (const mv of replies) {
        pos.make(mv);
        if (pos.inCheck() && !pos.legal().length) still = true;
        pos.unmake();
        if (still) break;
      }
      if (!still) f.stopsMate = mateBefore;
    }
    // Kann die gezogene Figur mit Gewinn geschlagen werden? Nur regelgerechte Schlagzüge zählen (gefesselte Figuren schlagen nicht).
    for (const r of replies) {
      if (C.mTo(r) !== to || !C.mCap(r)) continue;
      f.canRecapture = true;
      pos.make(r);
      f.takeable = Math.max(f.takeable, VALUE[moved] - pos.see(to, mover));
      pos.unmake();
    }
    if (f.check) {
      const checkers = pos.attackers(pos.king[opp], mover);
      f.doubleCheck = checkers.length >= 2;
      f.discoveredCheck = !isCastle && checkers.some((s) => s !== to);
    }
    if (cap) {
      const net = VALUE[cap] - f.takeable;
      if (f.recapture) f.capKind = 'recapture';
      else if (!f.canRecapture) f.capKind = 'free';
      else if (net <= -100) f.capKind = 'risky';
      else if (net < 100) f.capKind = 'trade';
      else f.capKind = 'plain';
      // Niemand darf zurückschlagen, obwohl eine gegnerische Figur auf das Feld zielt: Dann ist die geschlagene Figur nicht
      // „ungedeckt“, sondern ihr Verteidiger gefesselt – oder es ist der König, der nicht auf ein gedecktes Feld darf.
      if (f.capKind === 'free' && !ep) {
        const seen = pos.attackers(to, opp);
        if (seen.length) {
          const guard = seen.filter((s) => (pos.board[s] & 7) !== KING).sort((x, y) => VALUE[pos.board[x] & 7] - VALUE[pos.board[y] & 7])[0];
          // bei einem Schach von anderswo (Abzugs- oder Doppelschach) ist der Verteidiger nicht gefesselt, sondern das Schach geht vor
          const otherCheck = f.check && pos.attackers(pos.king[opp], mover).some((s) => s !== to);
          f.capGuard = otherCheck ? { kind: 'check' } : guard !== undefined ? { kind: 'pinned', sq: guard, type: pos.board[guard] & 7 } : { kind: 'king' };
        }
      }
    }
    // neu angegriffene Figuren, bei denen der Angriff ernst zu nehmen ist
    const hitAfter = isCastle ? [] : attacksFrom(after, to);
    f.hits = hitAfter;
    f.mobAfter = hitAfter.filter((s) => !after[s] || (after[s] >> 3) !== mover).length;
    const serious = (sq, attackerType) => VALUE[after[sq] & 7] > VALUE[attackerType] + 50 || pos.see(sq, mover) >= 100;
    for (const sq of hitAfter) {
      const p = after[sq];
      if (!p || (p >> 3) !== opp || (p & 7) === KING) continue;
      if (hitBefore.includes(sq) && !cap) continue; // stand schon vorher unter Beschuss dieser Figur
      if (!cap && moved === (p & 7) && !f.takeable && pos.see(sq, mover) === 0 && moved !== PAWN) { f.offersTrade = moved; continue; }
      if (serious(sq, moved)) f.attacks.push({ sq, type: p & 7, loose: !pos.attackers(sq, opp).length });
      else if ((p & 7) !== PAWN && moved !== PAWN && moved !== KING) f.eyes.push({ sq, type: p & 7 });
    }
    // Wird die gezogene Figur mit Gewinn geschlagen, sind ihre Angriffe nichts wert.
    if (f.takeable > 0) { f.attacks = []; f.eyes = []; f.center = false; f.space = false; f.flank = null; f.luft = false; }
    f.attacks.sort((x, y) => VALUE[y.type] - VALUE[x.type]);
    // Fesselungen und Spieße durch Läufer, Turm oder Dame
    if (SLIDE[moved] && !isCastle) {
      for (const d of SLIDE[moved]) {
        let s = to + d, first = -1;
        while (!(s & 0x88)) {
          const p = after[s];
          if (p) {
            if ((p >> 3) !== opp) break;
            if (first < 0) first = s;
            else {
              const behind = p & 7, front = after[first] & 7;
              // stand die Figur schon vorher auf dieser Linie, ist die Fesselung nicht neu
              let old = false;
              for (let x = to - d; !(x & 0x88); x -= d) { if (x === from) old = true; if (after[x]) break; }
              if (!old && !f.takeable && front !== KING && front !== PAWN && VALUE[behind] > VALUE[front] &&
                (behind === KING || (behind === QUEEN && VALUE[behind] > VALUE[moved]))) {
                f.pins.push({ sq: first, type: front, behind });
              } else if (!old && !f.takeable && behind !== PAWN && behind !== KING && VALUE[front] > VALUE[behind] &&
                (front === KING || VALUE[front] > VALUE[moved])) {
                f.skewers.push({ front: first, frontType: front, sq: s, type: behind });
              }
              break;
            }
          }
          s += d;
        }
      }
    }
    // Abzug: der Zug gibt die Linie einer eigenen Figur frei
    if (!isCastle) {
      for (const d of C.KING_D) {
        let s = from + d;
        while (!(s & 0x88) && !after[s]) s += d;
        if (s & 0x88) continue;
        const p = after[s], pt = p & 7;
        if ((p >> 3) !== mover || s === to) continue;
        if (!(pt === QUEEN || (pt === BISHOP && isDiag(d)) || (pt === ROOK && !isDiag(d)))) continue;
        let x = from - d, free = 1;
        while (!(x & 0x88) && !after[x]) { free++; x -= d; }
        if (x === to) continue; // die Figur ist auf derselben Linie geblieben
        const hit = (x & 0x88) ? 0 : after[x];
        if (hit && (hit >> 3) === opp && (hit & 7) !== KING && serious(x, pt)) {
          f.discovered.push({ by: s, byType: pt, sq: x, type: hit & 7 });
        } else if (t === PAWN && free >= 2 && pt !== ROOK && rel(mover, s) === 0) f.opens.push({ sq: s, type: pt });
      }
    }
    const targets = f.attacks.filter((a) => a.type !== PAWN).length + (f.check && !f.discoveredCheck ? 1 : 0);
    f.fork = targets >= 2 && !f.takeable;

    if (t === ROOK && relTo === 6 && rel(mover, from) !== 6 && !f.takeable &&
      (rel(mover, pos.king[opp]) === 7 || st[opp].pawns.some((p) => rel(mover, p) === 6 && p !== capSq))) f.seventh = true;
    if (t === KNIGHT && !f.takeable && isOutpost(after, mover, to) && !isOutpost(b, mover, from)) f.outpost = true;
    if (t === PAWN) {
      const ep2 = PAWN | (opp << 3), own = PAWN | (mover << 3);
      for (const s of hitAfter) {
        if (!cap && !f.takeable && after[s] === ep2) f.levers.push(s);
        if (after[s] && (after[s] >> 3) === mover && (after[s] & 7) !== PAWN && (after[s] & 7) !== KING && !cap && !pawnGuards(b, mover, s) && pos.attacked(s, opp)) f.props.push({ sq: s, type: after[s] & 7 });
        if (after[s] === own && !cap) {
          // stützt einen Bauern, der bisher keinen Bauernschutz hatte
          const others = [s - fwd(mover) - 1, s - fwd(mover) + 1].filter((x) => !(x & 0x88) && x !== to && after[x] === own);
          if (!others.length) f.supports.push(s);
        }
        if (!after[s]) f.controls.push(s);
      }
      if (!f.takeable && !f.promo && isPassedPawn(after, mover, to) && (relTo >= 4 || endgame)) f.passedPush = 7 - relTo;
      if (luftCandidate && !pos.attacked(from, opp)) { f.luftloch = true; f.luftSq = from; f.luft = false; }
      if (f.luft) {
        // Kann ein gegnerischer Springer oder Läufer das überwachte Feld gerade betreten?
        const sq = to + ((to & 7) === 0 ? 1 : -1) + fwd(mover);
        if (!(sq & 0x88) && !after[sq]) {
          for (const a of pos.attackers(sq, opp)) { const at = after[a] & 7; if (at === KNIGHT || at === BISHOP) f.denies = at; }
        }
      }
    }
    // gedeckt: was vorher hing und jetzt nicht mehr
    if (hangBefore.length) {
      const hangAfter = hangingPieces(pos, mover);
      for (const h of hangBefore) {
        if (hangAfter.some((a) => a.sq === h.sq) || !after[h.sq]) continue;
        f.guards.push({ sq: h.sq, type: h.type, direct: hitAfter.includes(h.sq), removed: !!cap && capSq === h.by });
      }
    }
    if (!connectedBefore && rooksConnected(after, mover) && !endgame) f.connects = true;
    if (endgame && (t === KING || t === ROOK) && !isCastle && !f.takeable) {
      // am weitesten vorgerückter Freibauer jeder Seite
      for (const side of [mover, opp]) {
        let bestP = -1;
        for (const p of st[side].pawns) if (after[p] === (PAWN | (side << 3)) && isPassedPawn(after, side, p) && (bestP < 0 || rel(side, p) > rel(side, bestP))) bestP = p;
        if (bestP < 0 || rel(side, bestP) < 3) continue;
        if (t === KING && !f.kingToPasser && cheb(to, bestP) < cheb(from, bestP) && cheb(to, bestP) <= 3) f.kingToPasser = { sq: bestP, own: side === mover };
        if (t === ROOK && !cap && !f.rookBehind && (to & 7) === (bestP & 7) && (from & 7) !== (bestP & 7) && rel(side, to) < rel(side, bestP)) f.rookBehind = { sq: bestP, own: side === mover };
      }
    }
    if (t === KING && endgame && !isCastle) {
      f.kingCenter = centerDist(to) < centerDist(from);
      const ok = pos.king[opp];
      if (st[0].pieces + st[1].pieces === 0 && cheb(to, ok) === 2 && ((to & 7) === (ok & 7) || (to >> 4) === (ok >> 4))) f.opposition = true;
    }
    if ((t === KNIGHT || t === BISHOP || t === QUEEN) && !f.takeable && centerDist(to) === 0 && centerDist(from) > 0 &&
      !pawnCanChase(after, mover, to)) f.centralizes = true;
    // Mattdrohung: Was könnte der Ziehende spielen, wenn der Gegner nichts unternimmt?
    if (!f.check) {
      pos.makeNull();
      const next = pos.gen(false);
      for (const mv of next) {
        pos.make(mv);
        const legalMove = !pos.attacked(pos.king[mover], opp);
        const mates = legalMove && pos.inCheck() && !pos.legal().length;
        pos.unmake();
        if (mates) { f.mateThreat = C.sanDe(pos.san(mv)); break; }
      }
      pos.unmakeNull();
    }
    pos.unmake();
    // Neu ist die Drohung nur, wenn das Matt nicht schon vor dem Zug möglich war.
    if (f.mateThreat) {
      f.mateThreatNew = true;
      for (const mv of pos.legal()) {
        pos.make(mv);
        const mates = pos.inCheck() && !pos.legal().length;
        pos.unmake();
        if (mates) { f.mateThreatNew = false; break; }
      }
    }
    return f;
  }

  const SAME_TYPE_TRADE = { 1: 'die Bauern', 2: 'die Springer', 3: 'die Läufer', 4: 'die Türme', 5: 'die Damen' };
  const TRADE_NOUN = { 2: 'Springertausch', 3: 'Läufertausch', 4: 'Turmtausch', 5: 'Damentausch' };

  /** Bringt das Zurückschlagen mehr ein, als vorher verloren ging (z. B. Turm für Springer)? */
  const recaptureWins = (f) => !f.ep && f.capKind === 'recapture' && !!f.lastCap && VALUE[f.cap] - VALUE[f.lastCap] - f.takeable >= 150;

  /** Satzteile in der 3. Person. `targetDet`: 'dein' wenn der Gegner zieht, 'def' für eigene Züge. */
  function phrases(f, targetDet, limit) {
    const out = [];
    const tgt = (type, sq) => tx(`${pieceName(type, 'acc', targetDet)} auf ${C.sqName(sq)}`, `${pieceEn(type, targetDet)} on ${C.sqName(sq)}`);
    const own = (type, sq) => tx(`${pieceName(type, 'acc', 'def')} auf ${C.sqName(sq)}`, `${pieceEn(type, 'def')} on ${C.sqName(sq)}`);
    const me = pieceName(f.t, 'acc', 'def');
    if (f.castle) out.push(tx(`rochiert ${f.castle === 'kingside' ? 'kurz' : 'lang'} und bringt den König in Sicherheit`, `castles ${f.castle} to bring the king to safety`));
    if (f.promo) out.push(tx(`wandelt den Bauern in ${pieceName(f.promo, 'acc', 'ein')} um`, `promotes the pawn to ${pieceEn(f.promo, 'ein')}`));
    if (f.cap) {
      const where = C.sqName(f.capSq);
      const simplify = '';
      if (f.ep) out.push(tx(`schlägt ${tgt(PAWN, f.capSq)} im Vorbeigehen (en passant)`, `captures ${tgt(PAWN, f.capSq)} en passant`));
      else if (f.capKind === 'recapture') {
        const won = recaptureWins(f);
        out.push(tx(`schlägt auf ${where} zurück`, `recaptures on ${where}`) + (won ? tx(` und bekommt so ${pieceName(f.cap, 'acc', 'def')} für ${pieceName(f.lastCap, 'acc', 'def')}`,
          ` and so gets ${pieceEn(f.cap, 'ein')} for ${pieceEn(f.lastCap, 'ein')}`) : ''));
      }
      else if (f.capKind === 'free' && f.cap !== PAWN && f.capGuard) {
        // die Figur sieht gedeckt aus, zurückschlagen darf aber niemand – der Grund gehört dazu, sonst wirkt der Hinweis falsch
        const g = f.capGuard;
        const why = g.kind === 'pinned'
          ? tx(`${pieceName(g.type, 'nom', targetDet)} auf ${C.sqName(g.sq)} ist gefesselt und darf nicht zurückschlagen`, `${pieceEn(g.type, targetDet)} on ${C.sqName(g.sq)} is pinned and cannot recapture`)
          : g.kind === 'king'
            ? tx(`${pieceName(KING, 'nom', targetDet)} darf nicht zurückschlagen, weil das Feld gedeckt ist`, `${pieceEn(KING, targetDet)} cannot recapture because the square is protected`)
            : tx('zurückschlagen ist wegen des Schachs nicht möglich', 'recapturing is not possible because of the check');
        out.push(tx(`schlägt ${tgt(f.cap, f.capSq)} (${why})`, `captures ${tgt(f.cap, f.capSq)} (${why})`));
      }
      else if (f.capKind === 'free' && f.cap !== PAWN) out.push(tx(`schlägt ${looseName(f.cap, targetDet)} auf ${where}`, `captures ${looseName(f.cap, targetDet)} on ${where}`));
      else if (f.capKind === 'trade' && f.cap === f.t) out.push(tx(`tauscht ${SAME_TYPE_TRADE[f.t]} auf ${where}${simplify}`, `trades ${PLURAL_EN[f.t]} on ${where}`));
      else if (f.capKind === 'trade' && f.t !== PAWN && f.t !== KING) out.push(tx(`tauscht ${me} gegen ${tgt(f.cap, f.capSq)}${simplify}`, `trades ${me} for ${tgt(f.cap, f.capSq)}`));
      else if (f.capKind === 'risky') out.push(tx(`schlägt ${tgt(f.cap, f.capSq)} (${pieceName(f.t, 'nom', 'def')} kann dort aber geschlagen werden)`,
        `captures ${tgt(f.cap, f.capSq)} (but ${pieceEn(f.t, 'def')} can be captured there)`));
      else out.push(tx(`schlägt ${tgt(f.cap, f.capSq)}`, `captures ${tgt(f.cap, f.capSq)}`));
    }
    const kingSkewer = f.skewers.find((s) => s.frontType === KING);
    if (f.check && !f.mate) {
      let s = f.doubleCheck ? tx('gibt Doppelschach', 'gives double check') : f.discoveredCheck ? tx('bietet Abzugsschach', 'gives a discovered check') : tx('bietet Schach', 'gives check');
      if (kingSkewer) s += tx(` – hinter dem König steht ${pieceName(kingSkewer.type, 'nom', targetDet)} auf ${C.sqName(kingSkewer.sq)} (Spieß)`,
        ` and skewers ${pieceEn(kingSkewer.type, targetDet)} on ${C.sqName(kingSkewer.sq)} behind the king`);
      out.push(s);
    }
    if (f.stopsMate) out.push(tx(`wehrt die Mattdrohung ${f.stopsMate.replace('#', '')} ab`, `parries the mate threat ${f.stopsMate.replace('#', '')}`));
    if (!f.cap && !f.castle && !f.promo && f.takeable >= 100 && f.t !== KING) {
      // Wer eine Figur einstellt, bekommt kein Lob für das Feld, auf dem sie steht – nur Abzüge zählen noch.
      out.push(tx(`${f.t === PAWN ? 'rückt den Bauern' : 'stellt ' + me} nach ${C.sqName(f.to)}${f.t === PAWN ? ' vor' : ''} (dort kann ${NOUN[f.t].f ? 'sie' : 'er'} geschlagen werden)`,
        `${f.t === PAWN ? 'pushes the pawn to' : 'puts ' + me + ' on'} ${C.sqName(f.to)} (where it can be captured)`));
      for (const d of f.discovered.slice(0, 1)) out.push(tx(`gibt ${pieceName(d.byType, 'dat', 'def')} auf ${C.sqName(d.by)} die Linie auf ${tgt(d.type, d.sq)} frei (Abzugsangriff)`,
        `clears the line for ${pieceEn(d.byType, 'def')} on ${C.sqName(d.by)} to attack ${tgt(d.type, d.sq)} (discovered attack)`));
      return out.slice(0, limit || 3);
    }
    if (f.mateThreat && f.mateThreatNew && !f.takeable) out.push(tx(`droht Matt mit ${f.mateThreat.replace('#', '')}`, `threatens mate with ${f.mateThreat.replace('#', '')}`));
    if (f.outOfCheck && !f.cap) out.push(f.t === KING ? tx('zieht den König aus dem Schach', 'moves the king out of check') : tx(`wehrt das Schach mit ${pieceName(f.t, 'dat', 'def')} ab`, `blocks the check with ${pieceEn(f.t, 'def')}`));
    const eye = f.eyes.length && !f.attacks.length && !f.pins.length ? tx(` mit Blick auf ${tgt(f.eyes[0].type, f.eyes[0].sq)}`, ` with an eye on ${tgt(f.eyes[0].type, f.eyes[0].sq)}`) : '';
    if (f.develops && !f.cap) out.push(f.fianchetto ? tx('entwickelt den Läufer auf die lange Diagonale', 'develops the bishop to the long diagonal') : tx(`entwickelt ${me}${eye}`, `develops ${me}${eye}`));
    if (!f.cap) {
      if (f.center === true) out.push(tx('besetzt das Zentrum', 'occupies the center'));
      else if (f.center === 'c' && !f.levers.length) out.push(tx(`überwacht mit dem c-Bauern das Zentrumsfeld ${C.sqName((f.to & 0x70) + 3 + (f.to > f.from ? 16 : -16))}`,
        `controls the central square ${C.sqName((f.to & 0x70) + 3 + (f.to > f.from ? 16 : -16))} with the c-pawn`));
      else if (f.space && !f.attacks.length && !f.levers.length) out.push(tx('gewinnt Raum im Zentrum', 'gains space in the center'));
    }
    const pinned = new Set(f.pins.map((p) => p.sq));
    const atk = f.attacks.filter((a) => !pinned.has(a.sq));
    // Bauernhebel: der Bauer greift einen Bauern an und bietet damit einen Tausch an, der Linien öffnet
    for (const sq of f.levers) if (!atk.some((a) => a.sq === sq) && atk.length < 2) atk.push({ sq, type: PAWN, loose: false, lever: true });
    const leverOnly = f.levers.length > 0 && atk.every((a) => a.type === PAWN);
    const name = (a) => (a.loose && a.type !== PAWN ? tx(`${looseName(a.type, targetDet)} auf ${C.sqName(a.sq)}`, `${looseName(a.type, targetDet)} on ${C.sqName(a.sq)}`) : tgt(a.type, a.sq));
    for (const p of f.pins.slice(0, 1)) {
      out.push(tx(`fesselt ${tgt(p.type, p.sq)} an ${p.behind === KING ? 'den König' : 'die Dame'}`,
        `pins ${tgt(p.type, p.sq)} to ${p.behind === KING ? 'the king' : 'the queen'}`));
    }
    if (f.fork && !f.pins.length) {
      const kind = f.t === KNIGHT || f.t === PAWN ? tx('Gabel', 'fork') : tx('Doppelangriff', 'double attack');
      const real = atk.filter((a) => !a.lever && a.type !== PAWN);
      if (f.check && real.length) out.push(tx(`greift zugleich ${name(real[0])} an (${kind})`, `attacks ${name(real[0])} at the same time (${kind})`));
      else if (real.length >= 2) out.push(tx(`greift ${name(real[0])} und ${name(real[1])} gleichzeitig an (${kind})`,
        `attacks ${name(real[0])} and ${name(real[1])} at once (${kind})`));
    } else if (atk.length) out.push(tx(`greift ${joinAnd(atk.slice(0, 2).map(name))} an`, `attacks ${joinAnd(atk.slice(0, 2).map(name))}`) + (leverOnly ? tx(' (Bauernhebel)', ' (pawn break)') : ''));
    for (const s of f.skewers.filter((x) => x.frontType !== KING).slice(0, 1)) {
      out.push(tx(`nimmt ${tgt(s.type, s.sq)} hinter ${pieceName(s.frontType, 'dat', 'def')} ins Visier (Spieß)`,
        `targets ${tgt(s.type, s.sq)} behind ${pieceEn(s.frontType, 'def')} (skewer)`));
    }
    for (const d of f.discovered.slice(0, 1)) {
      out.push(tx(`gibt ${pieceName(d.byType, 'dat', 'def')} auf ${C.sqName(d.by)} die Linie auf ${tgt(d.type, d.sq)} frei (Abzugsangriff)`,
        `clears the line for ${pieceEn(d.byType, 'def')} on ${C.sqName(d.by)} to attack ${tgt(d.type, d.sq)} (discovered attack)`));
    }
    if (f.wasAttacked && !f.cap && !f.takeable) out.push(tx(`zieht ${me} aus der Gefahr`, `moves ${me} out of danger`));
    for (const g of f.guards.slice(0, 1)) {
      if (g.removed) continue;
      out.push(g.direct ? tx(`deckt ${own(g.type, g.sq)}`, `defends ${own(g.type, g.sq)}`) : tx(`wehrt den Angriff auf ${own(g.type, g.sq)} ab`, `parries the attack on ${own(g.type, g.sq)}`));
    }
    if (f.passedPush) out.push(tx(`rückt den Freibauern vor – noch ${f.passedPush === 1 ? 'ein Schritt' : f.passedPush + ' Schritte'} bis zur Umwandlung`,
      `advances the passed pawn – ${f.passedPush === 1 ? 'one square' : f.passedPush + ' squares'} from promotion`));
    if (f.seventh) out.push(tx(`dringt mit dem Turm auf die ${f.to >> 4 === 6 ? '7.' : '2.'} Reihe ein`, `invades the ${f.to >> 4 === 6 ? '7th' : '2nd'} rank with the rook`));
    else if (f.openFile >= 0) out.push(tx(`stellt den Turm auf die offene ${FILES[f.openFile]}-Linie`, `puts the rook on the open ${FILES[f.openFile]}-file`));
    else if (f.halfOpenFile >= 0) out.push(tx(`stellt den Turm auf die halboffene ${FILES[f.halfOpenFile]}-Linie`, `puts the rook on the half-open ${FILES[f.halfOpenFile]}-file`));
    if (f.outpost) out.push(tx(`stellt den Springer auf den Vorposten ${C.sqName(f.to)} (von einem Bauern gedeckt, von keinem zu vertreiben)`,
      `puts the knight on the outpost ${C.sqName(f.to)} (defended by a pawn, and no pawn can drive it away)`));
    if (f.offersTrade && TRADE_NOUN[f.offersTrade]) out.push(tx(`bietet ${f.offersTrade === QUEEN ? 'den ' : 'einen '}${TRADE_NOUN[f.offersTrade]} an`,
      `offers to trade ${PLURAL_EN[f.offersTrade]}`));
    if (f.luftloch) out.push(tx(`gibt dem König das Fluchtfeld ${C.sqName(f.luftSq)} (Luftloch gegen ein Grundreihenmatt)`,
      `gives the king the escape square ${C.sqName(f.luftSq)} (luft against a back-rank mate)`));
    if (f.opposition) out.push(tx('nimmt die Opposition', 'takes the opposition'));
    else if (f.kingToPasser) out.push(f.kingToPasser.own ? tx(`führt den König zum eigenen Freibauern auf ${C.sqName(f.kingToPasser.sq)}`,
      `brings the king toward its own passed pawn on ${C.sqName(f.kingToPasser.sq)}`) : tx(`geht ${targetDet === 'dein' ? 'deinem' : 'dem'} Freibauern auf ${C.sqName(f.kingToPasser.sq)} entgegen`,
      `heads for ${targetDet === 'dein' ? 'your' : 'the'} passed pawn on ${C.sqName(f.kingToPasser.sq)} with the king`));
    else if (f.kingCenter && !f.outOfCheck) out.push(tx('führt den König näher ans Zentrum', 'brings the king closer to the center'));
    if (f.rookBehind) out.push(tx(`stellt den Turm hinter ${f.rookBehind.own ? 'den eigenen' : targetDet === 'dein' ? 'deinen' : 'den'} Freibauern auf ${C.sqName(f.rookBehind.sq)}`,
      `puts the rook behind ${f.rookBehind.own ? 'its own' : targetDet === 'dein' ? 'your' : 'the'} passed pawn on ${C.sqName(f.rookBehind.sq)}`));
    if (f.losesCastling && !f.outOfCheck) out.push(tx('gibt das Rochaderecht auf', 'gives up the right to castle'));
    if (f.defendsKing) out.push(tx(`holt ${me} zur Verteidigung des Königs zurück`, `brings ${me} back to defend the king`));
    if (f.connects && !f.castle) out.push(tx('verbindet die Türme', 'connects the rooks'));
    if (f.props.length && !f.guards.length) out.push(tx(`stützt ${own(f.props[0].type, f.props[0].sq)}`, `supports ${own(f.props[0].type, f.props[0].sq)}`));
    if (f.supports.length && !f.center && !f.guards.some((g) => g.sq === f.supports[0])) out.push(tx(`stützt ${own(PAWN, f.supports[0])}`, `supports ${own(PAWN, f.supports[0])}`));
    if (!f.develops && eye && out.length < 2) out.push(tx(`nimmt ${tgt(f.eyes[0].type, f.eyes[0].sq)} ins Visier`, `takes aim at ${tgt(f.eyes[0].type, f.eyes[0].sq)}`));
    if (f.opens.length) out.push(tx(`öffnet ${joinAnd(f.opens.slice(0, 2).map((o) => pieceName(o.type, 'dat', 'def')))} die Diagonale`,
      `opens the diagonal for ${joinAnd(f.opens.slice(0, 2).map((o) => pieceEn(o.type, 'def')))}`));
    if (f.centralizes && !f.outpost) out.push(tx(`stellt ${me} ins Zentrum`, `centralizes ${me}`));
    if (f.luft && !out.length) {
      const sq = C.sqName(f.to + ((f.to & 7) === 0 ? 1 : -1) + ((f.to >> 4) === 2 ? 16 : -16));
      out.push(f.denies ? tx(`nimmt ${pieceName(f.denies, 'dat', targetDet)} das Feld ${sq}`,
        `takes the square ${sq} away from ${pieceEn(f.denies, targetDet)}`) : tx(`überwacht mit dem Randbauern das Feld ${sq}`, `controls the square ${sq} with the rook pawn`));
    }
    if (f.flank && !out.length) out.push(tx(`gewinnt Raum am ${f.flank === 'queenside' ? 'Damenflügel' : 'Königsflügel'}`, `gains space on the ${f.flank}`));
    return out.slice(0, limit || 3);
  }

  /** Tauscht oder bietet der Zug Figuren zum Tausch, während der Ziehende materiell klar vorn liegt? */
  const simplifies = (f) => f.lead >= 200 &&
    ((f.capKind === 'trade' && f.t !== PAWN && f.cap !== PAWN) || (!!f.offersTrade && !f.takeable));

  /**
   * Der eigene Folgezug aus der Hauptvariante – nur wenn der Zug `m` ihn nachweislich erst möglich oder sicher macht:
   * ein Bauer stützt den Bauernvorstoß, der Weg wird frei, oder das Zielfeld war vorher nicht zu halten.
   */
  function prepared(pos, m, pv) {
    if (!pv || pv.length < 3 || pv[0] !== pos.uci(m)) return '';
    const from = C.mFrom(m), to = C.mTo(m), mover = pos.side;
    // War der Folgezug schon vorher spielbar – und wenn ja, ging dabei etwas verloren?
    const before = pos.moveFromUci(pv[2]);
    let unsafeBefore = false;
    if (before) { pos.make(before); unsafeBefore = pos.see(C.mTo(before), mover ^ 1) > 0; pos.unmake(); }
    let res = '';
    pos.make(m);
    const r = pos.moveFromUci(pv[1]);
    if (r) {
      pos.make(r);
      const n = pos.moveFromUci(pv[2]);
      if (n && pos.board[to] && C.mFrom(n) !== to && C.mTo(r) !== to) {
        const nFrom = C.mFrom(n), nTo = C.mTo(n), nt = C.mPiece(n) & 7;
        const supports = attacksFrom(pos.board, to).includes(nTo);
        let cleared = false;
        const dx = Math.sign((nTo & 7) - (nFrom & 7)), dy = Math.sign((nTo >> 4) - (nFrom >> 4));
        if (nt !== KNIGHT) {
          for (let s = nFrom + dy * 16 + dx, i = 0; s !== nTo && !(s & 0x88) && i < 8; s += dy * 16 + dx, i++) if (s === from) cleared = true;
        }
        pos.make(n);
        const safeNow = pos.see(nTo, mover ^ 1) === 0;
        pos.unmake();
        const pawnBacksPawn = (C.mPiece(m) & 7) === PAWN && nt === PAWN && supports && !C.mCap(n);
        const ok = safeNow && (pawnBacksPawn || (cleared && !before) || (supports && unsafeBefore));
        if (ok && !(C.mFlags(n) & C.F_CASTLE)) {
          const san = C.sanDe(pos.san(n)).replace(/[+#]/, '');
          res = cleared && !pawnBacksPawn && !(supports && unsafeBefore) ? tx(`Macht den Weg für ${san} frei.`, `Clears the way for ${san}.`) : tx(`Bereitet ${san} vor.`, `Prepares ${san}.`);
        }
        if ((C.mFlags(n) & C.F_CASTLE) && !before && (from >> 4) === (nFrom >> 4)) res = tx('Bereitet die Rochade vor.', 'Prepares castling.');
      }
      pos.unmake();
    }
    pos.unmake();
    return res;
  }

  /** Kurze Begründung für einen eigenen Kandidatenzug. `pv`: Hauptvariante ab diesem Zug (optional). */
  function reasonFor(pos, m, strict, pv) {
    const f = facts(pos, m);
    if (f.mate) return tx('Setzt matt.', 'Delivers checkmate.');
    const ph = phrases(f, 'def', 2);
    const prep = prepared(pos, m, pv);
    if (ph.length) {
      return cap1(joinAnd(ph)) + '.' + (simplifies(f) ? tx(' Mit Materialvorsprung ist jeder Figurentausch willkommen.',
        ' With a material advantage, every piece trade is welcome.') : prep && ph.length < 2 ? ' ' + prep : '');
    }
    if (prep) return prep;
    if (strict) return '';
    if (f.t === PAWN && f.controls.length) return tx(`Überwacht ${f.controls.length > 1 ? 'die Felder' : 'das Feld'} ${joinAnd(f.controls.map((s) => C.sqName(s)))}.`,
      `Controls ${f.controls.length > 1 ? 'the squares' : 'the square'} ${joinAnd(f.controls.map((s) => C.sqName(s)))}.`);
    if (f.t !== KING && f.t !== PAWN && !f.takeable && f.mobAfter >= f.mobBefore + 3) {
      return tx(`Aktiviert ${pieceName(f.t, 'acc', 'def')}: Von ${C.sqName(f.to)} aus erreicht ${NOUN[f.t].f ? 'sie' : 'er'} ${f.mobAfter} Felder statt ${f.mobBefore}.`,
        `Activates ${pieceEn(f.t, 'def')}: from ${C.sqName(f.to)} it reaches ${f.mobAfter} squares instead of ${f.mobBefore}.`);
    }
    return '';
  }

  // ---------- Zug und Plan verknüpfen ----------

  /** Passt der Zug zu einem der Planschritte? Liefert den Schritt oder null. Nur nachprüfbare Zusammenhänge. */
  function planFit(f, steps) {
    for (const s of steps || []) {
      const k = s.match;
      if (!k || f.takeable) continue;
      let ok = false;
      switch (k.type) {
        case 'trade': ok = (f.capKind === 'trade' && f.t !== PAWN && f.cap !== PAWN) || !!f.offersTrade; break;
        case 'open': ok = f.t === PAWN && (f.levers.length > 0 || (f.cap === PAWN && (f.capSq & 7) >= 2 && (f.capSq & 7) <= 5)); break;
        case 'target': ok = (f.hits.includes(k.sq) && !f.hitsBefore.includes(k.sq)) || ((f.t === ROOK || f.t === QUEEN) && (f.to & 7) === k.file && (f.from & 7) !== k.file) ||
          (f.t !== PAWN && f.t !== KING && f.to === k.stop) || (f.t === KNIGHT && C.KNIGHT_D.includes(k.stop - f.to) && !C.KNIGHT_D.includes(k.stop - f.from)); break;
        case 'push': ok = f.from === k.sq || (f.t === ROOK && (f.to & 7) === k.file && (f.from & 7) !== k.file && rel(f.side, f.to) < rel(f.side, k.sq)); break;
        case 'kingTo': ok = f.t === KING && cheb(f.to, k.sq) < cheb(f.from, k.sq); break;
        case 'fileBehind': ok = f.t === ROOK && (f.to & 7) === k.file && (f.from & 7) !== k.file && rel(f.side, f.to) > rel(f.side, k.sq); break;
        case 'seventh': ok = f.seventh; break;
        case 'blockade': ok = f.to === k.sq && f.t !== PAWN; break;
        case 'wing': ok = f.t === PAWN && !f.cap && (f.from & 7) >= k.lo && (f.from & 7) <= k.hi; break;
        case 'file': ok = f.t === ROOK && (f.to & 7) === k.file && (f.from & 7) !== k.file; break;
        case 'castle': ok = !!f.castle; break;
        case 'near': ok = f.t !== PAWN && f.t !== KING && f.hits.some((x) => cheb(x, k.sq) <= 1) && !f.hitsBefore.some((x) => cheb(x, k.sq) <= 1); break;
        case 'square': ok = f.t === k.piece && (f.to === k.sq || (f.t === KNIGHT && C.KNIGHT_D.includes(k.sq - f.to) && !C.KNIGHT_D.includes(k.sq - f.from))); break;
        case 'develop': ok = f.develops || !!f.castle; break;
        case 'from': ok = f.from === k.sq && !f.back; break;
        case 'rookFile': ok = f.from === k.sq && f.t === ROOK && (f.openFile >= 0 || f.halfOpenFile >= 0 || (f.to & 7) === 3 || (f.to & 7) === 4); break;
        case 'leverTo': ok = (f.from === k.from && f.to === k.sq) || (f.hits.includes(k.sq) && !f.hitsBefore.includes(k.sq) && f.t !== KING && f.t !== QUEEN); break;
        case 'kingCenter': ok = f.kingCenter; break;
        case 'opposition': ok = f.opposition; break;
        default: ok = false;
      }
      if (ok) return s;
    }
    return null;
  }

  // ---------- Reaktion auf den Zug des Computers ----------

  /** Eine Chance nach einem schwachen Zug des Gegners – nur mit vorhandener Analyse, ohne eigene Rechnung.
   * pos: Stellung, in der der Lernende am Zug ist; analysis: Analyse dieser Stellung;
   * prevScore (optional): Bewertung aus Sicht des Lernenden vor dem letzten Zug des Gegners. */
  function chance(pos, analysis, userSide, prevScore, ply) {
    const best = analysis && analysis.lines && analysis.lines[0];
    if (!best || pos.side !== userSide) return null;
    const m = pos.moveFromUci(best.move);
    if (!m) return null;
    const known = typeof prevScore === 'number';
    const S = sideName(userSide ^ 1), s = best.score, mi = mateIn(s);
    const sanDe = C.sanDe(pos.san(m));
    const base = { kind: 'chance', uci: best.move, sanDe, from: C.mFrom(m), to: C.mTo(m), gain: 0, text: '' };
    if (mi > 0) {
      if (known && mateIn(prevScore) > 0) return null;
      base.text = mi === 1 ? tx(`Chance: ${sanDe} setzt matt.`, `Chance: ${sanDe} is checkmate.`) : tx(`Chance: Du kannst in ${mi} Zügen mattsetzen, beginnend mit ${sanDe}.`,
        `Chance: you can force mate in ${mi} moves, starting with ${sanDe}.`);
      return base;
    }
    // Wer ohnehin auf Gewinn steht, braucht keinen Hinweis; und nur ein Zug, der selbst zupackt, gilt als Chance.
    if (known && prevScore >= 500) return null;
    if (!C.mCap(m) && !C.mPromo(m)) {
      const f = facts(pos, m);
      if (!(f.check || f.attacks.length || f.pins.length || f.discovered.length || f.skewers.length)) return null;
    }
    // Materialbilanz vor dem letzten gegnerischen Zug als Ausgangspunkt (sonst zählt ein Rückschlagen als „Gewinn“)
    const diff = () => { const st = scan(pos); return st[userSide].mat - st[userSide ^ 1].mat; };
    let start = diff();
    const last = pos.ply > 0 ? pos.hMove[pos.ply - 1] : 0;
    if (last) { pos.unmake(); start = diff(); pos.make(last); }
    else if (!known) return null;
    // Hauptvariante nachspielen und nach jedem vollen Zugpaar bilanzieren
    const pv = (best.pv || []).slice(0, 6);
    let made = 0, end = null;
    for (const u of pv) {
      const mv = pos.moveFromUci(u);
      if (!mv) break;
      pos.make(mv); made++;
      if (made % 2 === 0) end = diff();
    }
    for (let i = 0; i < made; i++) pos.unmake();
    if (end === null) return null;
    const gain = end - start;
    const second = analysis.lines[1];
    const clear = known ? s - prevScore >= 90 : s >= 80 && (!second || s - second.score >= 60);
    if (gain < 100 || !clear) return null;
    base.gain = gain;
    const what = gain < 150 ? tx('einen Bauern', 'a pawn') : tx(`Material im Wert von rund ${Math.round(gain / 100)} Bauern`,
      `material worth about ${Math.round(gain / 100)} pawns`);
    const sans = sansOfLine(pos, pv.slice(0, made - (made % 2)));
    base.text = tx(`Chance: Der letzte Zug von ${S} lässt etwas zu. Mit ${sanDe} gewinnst du ${what}`, `Chance: ${S}'s last move allows something. With ${sanDe} you win ${what}`) +
      (sans.length > 1 ? tx(` – die Folge: ${lineText(typeof ply === 'number' ? ply : defaultPly(pos), sans)}.`,
        ` – the line: ${lineText(typeof ply === 'number' ? ply : defaultPly(pos), sans)}.`) : '.');
    return base;
  }

  /**
   * ctx: { pos (Stellung VOR dem Computerzug, mit Historie), move, entry (Buchzug oder null), userSide, ply,
   *        analysis? (Analyse der Stellung NACH dem Zug), prevScore? (Bewertung davor aus Sicht des Lernenden) }
   * Liefert { label, sanDe, name, inBook, paragraphs[], warnings[], idea, chance }.
   */
  function describeReply(ctx) {
    const { pos, move, entry, userSide } = ctx;
    const opp = userSide ^ 1, S = sideName(opp);
    const san = pos.san(move), sanDe = C.sanDe(san);
    const f = facts(pos, move);
    const out = {
      label: moveLabel(ctx.ply, sanDe), sanDe, uci: pos.uci(move),
      name: entry ? (entry.name || '') : '', line: entry ? entry.line || '' : '',
      inBook: !!entry, paragraphs: [], warnings: [], idea: null, chance: null,
    };
    if (entry && entry.comment) {
      out.paragraphs.push(entry.comment);
    } else if (f.mate) {
      out.paragraphs.push(tx(`${S} setzt matt.`, `${S} delivers checkmate.`));
    } else {
      const ph = phrases(f, 'dein', 3);
      // Welchem Plan des Gegners dient der Zug? (Stellungsbild aus seiner Sicht)
      const fit = entry ? null : planFit(f, insight(pos, opp, ctx.ply).plan.steps);
      if (fit) out.idea = { key: fit.key, short: fit.short, squares: fit.squares };
      if (ph.length) out.paragraphs.push(`${S} ${joinAnd(ph)}.` + (simplifies(f) ? tx(` ${S} liegt materiell vorn – jeder Figurentausch bringt das Endspiel näher.`,
        ` ${S} is ahead in material – every piece trade brings the endgame closer.`) : ''));
      else {
        const where = C.sqName(f.to);
        let s;
        if (f.t === PAWN) {
          s = tx(`${S} rückt den ${FILES[f.to & 7]}-Bauern nach ${where} vor`,
            `${S} pushes the ${FILES[f.to & 7]}-pawn to ${where}`) + (f.controls.length ? tx(` und überwacht damit ${joinAnd(f.controls.map((x) => C.sqName(x)))}`,
            `, controlling ${joinAnd(f.controls.map((x) => C.sqName(x)))}`) : '');
        } else if (f.t === KING) s = tx(`${S} zieht den König nach ${where}`, `${S} moves the king to ${where}`);
        else s = tx(`${S} ${f.back ? 'zieht' : 'stellt'} ${pieceName(f.t, 'acc', 'def')} nach ${where}${f.back ? ' zurück' : ''}`,
          `${S} ${f.back ? 'retreats' : 'moves'} ${pieceEn(f.t, 'def')} to ${where}`);
        out.paragraphs.push(s + '.' + (fit ? tx(` Die Idee dahinter: ${fit.short}.`, ` The idea behind it: ${fit.short}.`) : ''));
      }
    }
    pos.make(move);
    // Folgen eines Schlagzugs einordnen
    if (f.cap && !f.recapture && !(entry && entry.comment)) {
      const back = pos.see(f.to, userSide);
      if (back > 0) {
        const net = VALUE[f.cap] - back;
        out.paragraphs.push(net > 50
          ? tx('Du kannst zurückschlagen, bekommst aber nicht alles zurück.', 'You can recapture, but you will not get everything back.')
          : f.capKind === 'trade' ? tx('Du kannst zurückschlagen.', 'You can recapture.') : tx('Du kannst zurückschlagen – das ist ein Abtausch.', 'You can recapture – that is a trade.'));
      } else if (VALUE[f.cap] >= 300) {
        out.paragraphs.push(tx('Zurückschlagen geht nicht. Prüfe, ob du anders Ausgleich bekommst.',
          'You cannot recapture. Check whether you can get compensation some other way.'));
      }
    }
    if (f.check && !f.mate) {
      out.warnings.push({
        kind: 'check', sq: pos.king[userSide],
        text: f.doubleCheck
          ? tx('Du stehst im Doppelschach. Dagegen hilft nur ein Königszug.', 'You are in double check. The only defense is a king move.')
          : tx('Du stehst im Schach. Es gibt drei Abwehren: den König ziehen, eine Figur dazwischenstellen oder die schachgebende Figur schlagen.',
            'You are in check. There are three defenses: move the king, block with a piece, or capture the checking piece.'),
      });
    }
    // Was hängt jetzt? (Im Schach genügt die Schachwarnung.)
    if (!f.check) {
      // Im Buch sind angegriffene Bauern meist Teil der Theorie; dort nur Figuren melden.
      const list = hangingPieces(pos, userSide).filter((h) => !entry || h.type !== PAWN);
      for (const h of list.slice(0, 2)) {
        // der schlagende Zug in Notation, falls er regelgerecht ist
        let atkSan = '', anySan = '';
        pos.makeNull();
        for (const mv of pos.legal()) {
          if (C.mTo(mv) !== h.sq || !C.mCap(mv)) continue;
          if (C.mFrom(mv) === h.by) { atkSan = C.sanDe(pos.san(mv)); break; }
          if (!anySan) anySan = C.sanDe(pos.san(mv));
        }
        pos.unmakeNull();
        atkSan = atkSan || anySan;
        if (!atkSan) continue; // der Angreifer ist gefesselt – keine echte Gefahr
        const who = tx(`${cap1(pieceName(h.type, 'nom', 'dein'))} auf ${C.sqName(h.sq)}`, `${cap1(pieceEn(h.type, 'dein'))} on ${C.sqName(h.sq)}`);
        const text = h.type === PAWN
          ? tx(`${who} ist angegriffen und nicht ausreichend gedeckt`, `${who} is attacked and not sufficiently defended`) + (atkSan ? tx(`: ${S} kann ${atkSan} spielen.`, `: ${S} can play ${atkSan}.`) : '.') +
            tx(' Decke ihn oder rechne nach, ob du ihn zurückgewinnst.', ' Defend it, or work out whether you win it back.')
          : tx(`${who} ist in Gefahr`, `${who} is in danger`) + (atkSan ? tx(`: ${S} droht ${atkSan}.`, `: ${S} threatens ${atkSan}.`) : '.') +
            tx(' Decke die Figur, zieh sie weg oder schaffe eine stärkere Gegendrohung.', ' Defend the piece, move it away, or create a stronger counter-threat.');
        out.warnings.push({ kind: 'hanging', sq: h.sq, from: h.by, to: h.sq, text });
      }
      if (f.mateThreat && !out.warnings.some((w) => w.kind === 'mate')) {
        out.warnings.unshift({ kind: 'mate', sq: pos.king[userSide], text: tx(`Achtung, Mattgefahr: ${S} droht ${f.mateThreat.replace('#', '')} mit Matt. Das musst du jetzt verhindern.`,
          `Watch out, mate threat: ${S} threatens ${f.mateThreat.replace('#', '')}, checkmate. You have to prevent that now.`) });
      }
    }
    if (ctx.analysis && !f.mate) out.chance = chance(pos, ctx.analysis, userSide, ctx.prevScore, ctx.ply + 1);
    pos.unmake();
    return out;
  }

  /** Ergänzt die Warnungen um Drohungen, die erst die Analyse findet (z. B. Mattdrohungen, Gabeln). */
  function threatWarning(pos, analysis, userSide, existing) {
    const th = analysis && analysis.threat;
    if (!th || pos.inCheck()) return null;
    const S = sideName(userSide ^ 1);
    const mi = mateIn(th.score);
    if (mi <= 0 && th.gain < 180) return null;
    if (mi === 1 && (existing || []).some((w) => w.kind === 'mate')) return null;
    pos.makeNull();
    const m = pos.moveFromUci(th.move);
    let res = null;
    if (m) {
      const sanDe = C.sanDe(pos.san(m));
      const to = C.mTo(m), from = C.mFrom(m);
      const dup = (existing || []).some((w) => w.kind === 'hanging' && w.to === to);
      if (mi > 0) {
        res = { kind: 'mate', from, to, text: tx(`Achtung, Mattgefahr: ${S} droht ${sanDe}${mi === 1 ? ' mit Matt' : ` und Matt in ${mi} Zügen`}. Das musst du jetzt verhindern.`,
          `Watch out, mate threat: ${S} threatens ${sanDe}${mi === 1 ? ', checkmate' : ` with mate in ${mi} moves`}. You have to prevent that now.`) };
      } else if (!dup) {
        const f = facts(pos, m);
        const ph = phrases(f, 'dein', 2);
        res = { kind: 'threat', from, to, text: tx(`${S} droht ${sanDe}`, `${S} threatens ${sanDe}`) + (ph.length ? tx(`: Der Zug ${joinAnd(ph)}.`, `, which ${joinAnd(ph)}.`) : tx(' mit Materialgewinn.', ', winning material.')) + tx(' Plane deine Antwort so, dass diese Drohung ins Leere läuft.',
          ' Plan your reply so that this threat comes to nothing.') };
      }
    }
    pos.unmakeNull();
    return res;
  }

  // ---------- Merksätze ----------

  const MAXIM = {
    material: (i) => (i.tone === 'plus' ? tx('Merksatz: Mit Mehrmaterial Figuren tauschen, Bauern behalten.',
      'Rule of thumb: when ahead in material, trade pieces and keep pawns.') : tx('Merksatz: Mit weniger Material Figuren behalten und Verwicklungen suchen.',
      'Rule of thumb: when behind in material, keep pieces on and look for complications.')),
    bishopPair: () => tx('Merksatz: Läufer brauchen offene Diagonalen, Springer feste Stützpunkte.',
      'Rule of thumb: bishops need open diagonals, knights need secure strong points.'),
    isolated: (i) => (i.tone === 'plus' ? tx('Merksatz: Einen isolierten Bauern erst blockieren, dann angreifen.',
      'Rule of thumb: first blockade an isolated pawn, then attack it.') : tx('Merksatz: Mit einem isolierten Bauern aktiv spielen und Abtausch meiden.',
      'Rule of thumb: with an isolated pawn, play actively and avoid trades.')),
    backward: () => tx('Merksatz: Das Feld vor einem rückständigen Bauern gehört einer Figur.', 'Rule of thumb: the square in front of a backward pawn belongs to a piece.'),
    doubled: () => tx('Merksatz: Doppelbauern sind im Mittelspiel oft harmlos, im Endspiel eine Schwäche.',
      'Rule of thumb: doubled pawns are often harmless in the middlegame but a weakness in the endgame.'),
    passed: () => tx('Merksatz: Freibauern müssen laufen – und Türme gehören hinter sie, eigene wie fremde.',
      "Rule of thumb: passed pawns must be pushed – and rooks belong behind them, your own and your opponent's alike."),
    islands: () => tx('Merksatz: Je weniger Bauerninseln, desto gesünder die Struktur.', 'Rule of thumb: the fewer pawn islands, the healthier the structure.'),
    majority: () => tx('Merksatz: Bei einer Bauernmehrheit rückt zuerst der Bauer vor, der keinen Gegner vor sich hat.',
      'Rule of thumb: with a pawn majority, first advance the pawn that has no enemy pawn in front of it.'),
    karlsbad: () => tx('Merksatz: Die Bauernstruktur gibt den Plan vor – nicht umgekehrt.', 'Rule of thumb: the pawn structure dictates the plan – not the other way around.'),
    openFile: () => tx('Merksatz: Türme gehören auf offene Linien; wer die Linie hat, dringt auf die 7. Reihe ein.',
      'Rule of thumb: rooks belong on open files; whoever owns the file invades the 7th rank.'),
    seventh: () => tx('Merksatz: Ein Turm auf der 7. Reihe ist oft einen Bauern wert.', 'Rule of thumb: a rook on the 7th rank is often worth a pawn.'),
    kingMiddle: () => tx('Merksatz: Erst den König sichern, dann angreifen.', 'Rule of thumb: first secure your king, then attack.'),
    kingShield: () => tx('Merksatz: Bauern vor dem eigenen König nur ziehen, wenn es sein muss.', 'Rule of thumb: move the pawns in front of your own king only when you have to.'),
    kingMiddleOpp: () => tx('Merksatz: Gegen einen König in der Mitte öffnet man das Zentrum.', 'Rule of thumb: against a king in the center, open the center.'),
    kingShieldOpp: () => tx('Merksatz: Ein Angriff braucht mehr Angreifer als Verteidiger am Ort des Geschehens.',
      'Rule of thumb: an attack needs more attackers than defenders where the action is.'),
    center: (i) => (i.tone === 'plus' ? tx('Merksatz: Ein Bauernzentrum ist stark, solange es gestützt wird.',
      'Rule of thumb: a pawn center is strong as long as it is supported.') : tx('Merksatz: Ein fremdes Bauernzentrum greift man von der Flanke an.',
      'Rule of thumb: attack an enemy pawn center from the flank.')),
    space: (i) => (i.tone === 'plus' ? tx('Merksatz: Wer mehr Raum hat, meidet Abtausch.', 'Rule of thumb: the side with more space avoids trades.') : tx('Merksatz: Wer wenig Raum hat, tauscht Figuren.', 'Rule of thumb: the side with less space trades pieces.')),
    outpost: () => tx('Merksatz: Ein Springer auf einem Vorposten ist oft so stark wie ein Turm.', 'Rule of thumb: a knight on an outpost is often as strong as a rook.'),
    outpostOpp: () => tx('Merksatz: Starke Figuren des Gegners tauscht man ab.', "Rule of thumb: trade off your opponent's strong pieces."),
    hole: () => tx('Merksatz: Schwache Felder besetzt man mit Figuren, nicht mit Bauern.', 'Rule of thumb: occupy weak squares with pieces, not pawns.'),
    undeveloped: () => tx('Merksatz: Erst alle Figuren ins Spiel bringen, dann etwas unternehmen.',
      'Rule of thumb: first bring all your pieces into play, then undertake something.'),
    devLead: () => tx('Merksatz: Entwicklungsvorsprung ist ein Vorteil auf Zeit – nutze ihn sofort.',
      'Rule of thumb: a lead in development is a temporary advantage – use it right away.'),
    rimKnight: () => tx('Merksatz: Springer am Rand bringt Kummer und Schand.', 'Rule of thumb: a knight on the rim is dim.'),
    badBishop: () => tx('Merksatz: Eigene Bauern gehören auf die Feldfarbe, die der eigene Läufer nicht hat.',
      'Rule of thumb: your pawns belong on squares of the color your bishop does not use.'),
    badBishopOpp: () => tx('Merksatz: Die schlechteste Figur des Gegners tauscht man nicht ab.', "Rule of thumb: do not trade off your opponent's worst piece."),
    kingActivity: () => tx('Merksatz: Im Endspiel ist der König eine Angriffsfigur.', 'Rule of thumb: in the endgame the king is an attacking piece.'),
    opposition: () => tx('Merksatz: Im Bauernendspiel gewinnt, wer die Opposition hat.', 'Rule of thumb: in a pawn endgame, whoever has the opposition wins.'),
    oppositeBishops: () => tx('Merksatz: Ungleichfarbige Läufer begünstigen im Endspiel den Verteidiger, im Mittelspiel den Angreifer.',
      'Rule of thumb: opposite-colored bishops favor the defender in the endgame and the attacker in the middlegame.'),
  };
  // Denkgewohnheiten, die Zug für Zug wechseln
  const HABITS = {
    eroeffnung: () => [
      tx('Eröffnungsregel: Zentrum besetzen, Leichtfiguren entwickeln, rochieren und keine Figur ohne Grund zweimal ziehen.',
        'Opening rule: occupy the center, develop the minor pieces, castle, and do not move a piece twice without a reason.'),
      tx('Springer vor Läufer: Bei den Springern ist meist klar, wohin sie gehören, bei den Läufern noch nicht.',
        'Knights before bishops: with the knights it is usually clear where they belong, with the bishops not yet.'),
      tx('Die Dame bleibt in der Eröffnung zurück – sie wird sonst zur Zielscheibe der gegnerischen Entwicklung.',
        "The queen stays back in the opening – otherwise it becomes a target for your opponent's development."),
      tx('Frag dich bei jedem Zug: Hilft er, eine Figur ins Spiel zu bringen oder das Zentrum zu halten?',
        'Ask yourself with every move: does it help bring a piece into play or hold the center?'),
    ],
    mittelspiel: () => [
      tx('Vor jedem Zug: erst Schachgebote, dann Schlagzüge, dann Drohungen prüfen – bei dir und beim Gegner.',
        "Before every move: check first for checks, then captures, then threats – yours and your opponent's."),
      tx('Frag dich nach jedem gegnerischen Zug: Was will er damit, und welches Feld hat er gerade aufgegeben?',
        "After every move by your opponent, ask yourself: what is the idea behind it, and which square has just been given up?"),
      tx('Welche deiner Figuren leistet am wenigsten? Oft ist ihr Verbesserungszug der beste Zug.',
        'Which of your pieces is doing the least? Often the move that improves it is the best move.'),
      tx('Ungedeckte Figuren sind der Stoff, aus dem Taktik entsteht – zähle sie auf beiden Seiten.',
        'Undefended pieces are the stuff tactics are made of – count them on both sides.'),
      tx('Bevor du einen Bauern ziehst: Er kann nicht zurück. Welche Felder gibst du damit für immer auf?',
        'Before you move a pawn: it cannot go back. Which squares are you giving up for good?'),
      tx('Ein Plan besteht aus einem Ziel und zwei, drei Zügen dorthin. Prüfe, ob dein Zug dem Ziel dient.',
        'A plan consists of a goal and two or three moves to get there. Check whether your move serves the goal.'),
    ],
    endspiel: () => [
      tx('Im Endspiel zählt jedes Tempo: Rechne Bauernwettläufe Zug für Zug durch, statt zu schätzen.',
        'In the endgame every tempo counts: calculate pawn races move by move instead of guessing.'),
      tx('Türme gehören hinter Freibauern – hinter die eigenen wie hinter die gegnerischen.', "Rooks belong behind passed pawns – behind your own as well as your opponent's."),
      tx('Der König geht voran: Er räumt den Weg, der Bauer folgt.', 'The king leads the way: it clears the path, and the pawn follows.'),
      tx('Bauern auf beiden Flügeln begünstigen den Läufer, Bauern auf einem Flügel den Springer.', 'Pawns on both wings favor the bishop, pawns on one wing favor the knight.'),
    ],
  };

  function tips(pos, userSide, ply, ins) {
    const out = [];
    const phase = phaseOf(pos, ply);
    if (phase === 'eroeffnung') {
      const und = undeveloped(pos, userSide);
      if (und.length >= 2) out.push(tx(`${und.length} deiner Leichtfiguren stehen noch auf der Grundreihe. Bring erst alle Figuren ins Spiel, bevor du angreifst.`,
        `${und.length} of your minor pieces are still on the back rank. Bring all your pieces into play before you attack.`));
      if (!hasCastled(pos, userSide) && canStillCastle(pos, userSide) && ply >= 8) out.push(tx('Dein König steht noch in der Mitte. Rochiere bald, dann ist er sicher und der Turm kommt ins Spiel.',
        'Your king is still in the center. Castle soon – then it is safe and the rook comes into play.'));
    } else {
      // der Merksatz wandert Zug für Zug durch die wichtigsten Merkmale, damit nicht immer derselbe Satz dasteht
      const list = ((ins || insight(pos, userSide, ply)).items || []).filter((i) => MAXIM[i.key]).slice(0, 3);
      const no = ply >> 1;
      if (list.length > 1 || (list.length === 1 && no % 2 === 0)) { const it = list[no % list.length]; out.push(MAXIM[it.key](it)); }
    }
    const pool = HABITS[phase]();
    for (let i = 0; out.length < 2 && i < 2; i++) out.push(pool[((ply >> 1) + i) % pool.length]);
    return { phase, label: PHASE_LABEL[phase], tips: out.slice(0, 2) };
  }

  // ---------- Empfehlung für den nächsten Zug ----------

  /**
   * ctx: { pos, book, analysis (oder null), userSide, ply, opening }
   * Liefert { source, intro, candidates[], lookahead, branches[], tips, plans, insights[], goal, steps[] }.
   */
  function buildPlan(ctx) {
    const { pos, book, analysis, userSide, ply, opening } = ctx;
    const entries = book ? book.lookup(pos) : [];
    const plan = { source: 'pending', intro: '', candidates: [], lookahead: null, branches: [], tips: null, plans: [], insights: [], goal: '', steps: [] };

    if (entries.length) {
      plan.tips = tips(pos, userSide, ply, { items: [] });
      plan.source = 'book';
      plan.intro = tx(`Du bist im Buch: ${opening.name}${entries[0].line && entries[0].line !== opening.name ? ' – ' + entries[0].line : ''}.`,
        `You are in book: ${opening.name}${entries[0].line && entries[0].line !== opening.name ? ' – ' + entries[0].line : ''}.`);
      entries.slice(0, 3).forEach((e, i) => {
        plan.candidates.push({
          uci: e.uci, sanDe: e.sanDe, label: i === 0 ? tx('Hauptzug', 'Main move') : tx('Alternative', 'Alternative'),
          text: e.comment || reasonFor(pos, pos.moveFromUci(e.uci)), name: e.name || '',
        });
      });
      // Vorausdenken: Hauptfortsetzung und die Verzweigungen nach dem eigenen Zug
      const cont = book.continuation(pos, entries[0].uci, 6);
      if (cont.length > 1) {
        plan.lookahead = { ply, ucis: cont.map((e) => e.uci), sans: cont.map((e) => e.sanDe), text: lineText(ply, cont.map((e) => e.sanDe)), source: 'book' };
      }
      const p = C.replay(pos.fen(), []);
      const first = p.moveFromUci(entries[0].uci);
      if (first) {
        p.make(first);
        for (const r of book.lookup(p).slice(0, 4)) {
          const rm = p.moveFromUci(r.uci);
          if (!rm) continue;
          p.make(rm);
          const answer = book.lookup(p)[0];
          p.unmake();
          plan.branches.push({
            reply: r.sanDe, replyUci: r.uci, name: r.name || '', answer: answer ? answer.sanDe : '', answerUci: answer ? answer.uci : '',
            ucis: [entries[0].uci, r.uci].concat(answer ? [answer.uci] : []),
          });
        }
      }
      return plan;
    }

    // Abseits des Buchs: Stellungsbild und Plan – sofort, auch bevor die Rechnung fertig ist
    const ins = insight(pos, userSide, ply);
    plan.insights = ins.items.slice(0, 3);
    plan.goal = ins.plan.text;
    plan.steps = ins.plan.steps;
    plan.tips = tips(pos, userSide, ply, ins);
    if (opening && opening.plans && ply < 40) plan.plans = opening.plans;
    if (!analysis || !analysis.lines || !analysis.lines.length) {
      plan.intro = book && ply < 30 ? tx('Das Buch ist zu Ende. Ich rechne die Stellung durch …', 'The book ends here. I am calculating the position …') : tx('Ich rechne die Stellung durch …', 'I am calculating the position …');
      return plan;
    }
    plan.source = 'engine';
    plan.intro = book && ply < 30
      ? tx('Ihr habt das Buch verlassen. Ab hier zählen die Pläne deiner Eröffnung und saubere Berechnung.',
        'You have both left the book. From here on, the plans of your opening and accurate calculation are what count.')
      : tx('Meine Empfehlung nach Berechnung der Stellung:', 'My recommendation after calculating the position:');
    const best = analysis.lines[0];
    const bestWin = winPct(best.score);
    analysis.lines.forEach((l, i) => {
      if (i > 0 && bestWin - winPct(l.score) > 6) return;
      const m = pos.moveFromUci(l.move);
      if (!m) return;
      const f = facts(pos, m);
      const fit = planFit(f, ins.plan.steps);
      let text = reasonFor(pos, m, false, l.pv);
      if (fit) text += (text ? ' ' : '') + tx(`Passt zum Plan: ${fit.short}.`, `Fits the plan: ${fit.short}.`);
      if (!text) {
        const sans = sansOfLine(pos, (l.pv || []).slice(0, 3));
        text = sans.length >= 3 ? tx(`Ruhiger Zug. Berechnete Folge: ${lineText(ply, sans)}.`, `Quiet move. Calculated line: ${lineText(ply, sans)}.`) : tx('Ruhiger Zug ohne Schlagen oder Schach.', 'Quiet move without a capture or check.');
      }
      plan.candidates.push({
        uci: l.move, sanDe: C.sanDe(pos.san(m)), label: i === 0 ? tx('Bester Zug', 'Best move') : tx('Auch gut', 'Also good'),
        text, score: l.score, fits: fit ? { key: fit.key, short: fit.short } : null,
      });
    });
    const pvSans = sansOfLine(pos, best.pv.slice(0, 6));
    if (pvSans.length > 1) {
      plan.lookahead = { ply, ucis: best.pv.slice(0, pvSans.length), sans: pvSans, text: lineText(ply, pvSans), source: 'engine' };
    }
    return plan;
  }

  function sansOfLine(pos, ucis) {
    const p = C.replay(pos.fen(), []);
    const out = [];
    for (const u of ucis) {
      const m = p.moveFromUci(u);
      if (!m) break;
      out.push(C.sanDe(p.san(m)));
      p.make(m);
    }
    return out;
  }

  // ---------- Urteil über den Zug des Lernenden ----------

  const QUALITY = {
    book: { get label() { return tx('Buchzug', 'Book move'); }, glyph: '', tone: 'book' },
    best: { get label() { return tx('Bester Zug', 'Best move'); }, glyph: '!', tone: 'good' },
    good: { get label() { return tx('Guter Zug', 'Good move'); }, glyph: '', tone: 'good' },
    inacc: { get label() { return tx('Ungenau', 'Inaccuracy'); }, glyph: '?!', tone: 'warn' },
    mistake: { get label() { return tx('Fehler', 'Mistake'); }, glyph: '?', tone: 'bad' },
    blunder: { get label() { return tx('Grober Fehler', 'Blunder'); }, glyph: '??', tone: 'worse' },
  };

  /**
   * Eröffnungsgrundsätze: Verstößt der Zug gegen eine der bekannten Regeln?
   * Gilt nur in den ersten Zügen und nie für Züge, die erzwungen sind oder nachweislich etwas gewinnen.
   * Liefert { key, text } oder null. `P`: Zug ist erst vorgeschlagen.
   */
  function principleFor(pos, m, ply, P) {
    if (ply >= 24 || pos.inCheck()) return null;
    const side = pos.side, f = facts(pos, m);
    if (f.mate || f.mateThreat || f.castle || f.wasAttacked || f.recapture) return null;
    if (f.cap && f.capKind === 'free' && f.cap !== PAWN) return null;
    const und = undeveloped(pos, side).filter((sq) => sq !== f.from);
    const names = joinAnd(und.map((sq) => pieceAt(pos, sq)));
    const wait = und.length === 1 ? tx(`${names} steht noch auf dem Ausgangsfeld`, `${names} is still on its starting square`)
      : und.length >= 3 ? tx(`${und.length === 4 ? 'alle vier' : 'drei'} Leichtfiguren stehen noch auf der Grundreihe`,
        `${und.length === 4 ? 'all four' : 'three'} minor pieces are still on the back rank`)
        : tx(`${names} stehen noch auf ihren Ausgangsfeldern`, `${names} are still on their starting squares`);
    const kingHome = pos.king[side] === sqAt(side, 4, 0);
    const relTo = rel(side, f.to);
    if (f.t === QUEEN && f.cap === PAWN && relTo >= 5 && und.length >= 1) {
      return { key: 'pawnGrab', text: tx('Grundsatz: Kein Bauernraub mit der Dame in der Eröffnung. Die Dame steht danach weit abseits und braucht mehrere Züge zurück – Züge, in denen der Gegner entwickelt und angreift.',
        'Principle: no pawn grabbing with the queen in the opening. Afterwards the queen is far out of play and needs several moves to get back – moves your opponent uses to develop and attack.') };
    }
    if (f.t === QUEEN && ply < 14 && relTo >= 3 && und.length >= 2 && !f.fork && !f.check) {
      return { key: 'queenEarly', text: tx(`Grundsatz: Die Dame nicht zu früh ins Spiel bringen. Weit vorn wird sie von Springern und Läufern angegriffen, und jede Flucht kostet ein Tempo – ${wait}.`,
        `Principle: do not bring the queen out too early. Far up the board it gets attacked by knights and bishops, and every escape costs a tempo – ${wait}.`) };
    }
    if (f.t === KING && canStillCastle(pos, side) && ply < 20) {
      return { key: 'kingMove', text: tx('Grundsatz: Den König in der Eröffnung nicht ohne Not ziehen. Damit gibst du das Rochaderecht auf, und der König bleibt in der Mitte stehen.',
        'Principle: do not move the king in the opening unless you have to. You give up the right to castle, and the king stays stuck in the center.') };
    }
    if (ply >= 16) {
      // Rochade aufgeschoben: sie war möglich, die Entwicklung ist (fast) fertig, und der Zug ist ein stiller Zug
      if (kingHome && und.length <= 1 && !f.cap && !f.check && !f.attacks.length && !f.develops &&
        pos.legal().some((x) => C.mFlags(x) & C.F_CASTLE)) {
        return { key: 'castleLate', text: tx(`Grundsatz: Früh rochieren. Die Rochade ${P ? 'ist' : 'war'} hier möglich – je länger der König in der Mitte bleibt, desto gefährlicher wird jede Linienöffnung.`,
          `Principle: castle early. Castling ${P ? 'is' : 'was'} possible here – the longer the king stays in the center, the more dangerous every opening of lines becomes.`) };
      }
      return null;
    }
    if (und.length < 2) return null;
    if (f.t === PAWN && !f.cap && !f.check && (f.from & 7) === 5 && relTo === 2 && kingHome && ply < 12) {
      return { key: 'fPawn', text: tx(`Grundsatz: Den f-Bauern in der Eröffnung stehen lassen. Er deckt die Diagonale zum König, und auf ${C.sqName(f.to)} nimmt er dem Springer sein bestes Feld.`,
        `Principle: leave the f-pawn where it is in the opening. It covers the diagonal to the king, and on ${C.sqName(f.to)} it takes away the knight's best square.`) };
    }
    const quiet = !f.cap && !f.check && !f.attacks.length && !f.pins.length && !f.guards.length;
    if ((f.t === KNIGHT || f.t === BISHOP) && !f.develops && rel(side, f.from) !== 0 && quiet) {
      return { key: 'samePiece', text: tx(`Grundsatz: In der Eröffnung keine Figur ohne Not zweimal ziehen. ${cap1(wait)} – jeder Zug mit einer schon entwickelten Figur schenkt dem Gegner ein Tempo.`,
        `Principle: do not move a piece twice in the opening unless you have to. ${cap1(wait)} – every move with a piece that is already developed gives your opponent a tempo.`) };
    }
    if (f.t === PAWN && quiet && !f.luftloch) {
      const file = f.from & 7;
      if (file === 0 || file === 7) {
        return { key: 'rimPawn', text: tx(`Grundsatz: Erst entwickeln, dann Randbauern ziehen. Der Zug bringt keine Figur ins Spiel und nimmt kein Zentrumsfeld – ${wait}.`,
          `Principle: develop first, then move the rook pawns. The move brings no piece into play and takes no central square – ${wait}.`) };
      }
    }
    return null;
  }

  /**
   * ctx: { pos (VOR dem Zug), move, entry, bookEntries, analysis, played: {score, pv}, userSide, ply, opening }
   * Bewertungen jeweils aus Sicht des Lernenden. Liefert das Urteil samt Begründung.
   */
  function judgeMove(ctx) {
    const { pos, move, entry, bookEntries, analysis, played, userSide, ply } = ctx;
    // proposal: der Zug ist erst vorgeschlagen, noch nicht gespielt → Gegenwart statt Vergangenheit
    const P = !!ctx.proposal;
    const S = sideName(userSide ^ 1);
    const sanDe = C.sanDe(pos.san(move)), uci = pos.uci(move);
    const out = { ply, label: moveLabel(ply, sanDe), sanDe, uci, quality: 'good', title: '', text: [], best: null, refutation: null, loss: 0, lossPct: 0, principle: null, betterText: '' };

    if (entry) {
      out.quality = 'book';
      out.title = entry.main ? tx('Buchzug', 'Book move') : tx('Buchzug (Alternative)', 'Book move (alternative)');
      if (entry.comment) out.text.push(entry.comment);
      const mainEntry = bookEntries && bookEntries[0];
      if (P && !entry.main && mainEntry && mainEntry.uci !== uci) {
        out.best = { uci: mainEntry.uci, sanDe: mainEntry.sanDe };
        out.text.push(tx(`Der Hauptzug der Theorie ist ${mainEntry.sanDe}${mainEntry.comment ? ': ' + mainEntry.comment : '.'}`,
          `The main move in theory is ${mainEntry.sanDe}${mainEntry.comment ? ': ' + mainEntry.comment : '.'}`));
      }
      return out;
    }
    const bestLine = analysis && analysis.lines && analysis.lines[0];
    const leftBook = bookEntries && bookEntries.length;
    // Ein Zug, der klar als einziger gut ist, verstößt gegen keinen Grundsatz.
    // Den Zug, den auch die Rechnung an erste Stelle setzt, rügt der Coach nicht.
    const principle = bestLine && bestLine.move === uci ? null : principleFor(pos, move, ply, P);
    const addPrinciple = () => {
      if (!principle) return;
      out.principle = principle;
      out.text.push(principle.text);
    };
    let bookNote = '';
    if (leftBook) {
      const main = bookEntries[0];
      bookNote = tx(`${P ? 'Damit würdest du die Theorie verlassen' : 'Damit verlässt du die Theorie'}. Der Buchzug ist ${main.sanDe}${main.comment ? ': ' + main.comment : '.'}`,
        `${P ? 'With this move you would leave theory' : 'With this move you leave theory'}. The book move is ${main.sanDe}${main.comment ? ': ' + main.comment : '.'}`);
      // Beim Vorschlag steht bei schwachen Zügen erst die Widerlegung, dann der Buchzug (siehe unten)
      out.text.push(bookNote);
      out.best = { uci: main.uci, sanDe: main.sanDe };
    }
    if (!bestLine || !played) {
      out.title = leftBook ? tx('Abseits des Buchs', 'Out of book') : P ? tx('Spielbar', 'Playable') : tx('Zug gespielt', 'Move played');
      out.quality = 'good';
      addPrinciple();
      return out;
    }
    const bestScore = Math.max(bestLine.score, played.score);
    const loss = Math.max(0, bestScore - played.score);
    const lossPct = Math.max(0, winPct(bestScore) - winPct(played.score));
    out.loss = loss; out.lossPct = lossPct;
    const isBest = bestLine.move === uci || loss <= 10;
    let q = isBest ? 'best' : lossPct >= 15 ? 'blunder' : lossPct >= 9 ? 'mistake' : lossPct >= 4.5 ? 'inacc' : 'good';
    // In entschiedenen Stellungen nicht kleinlich sein: Wer danach immer noch klar gewinnt (oder vorher schon
    // klar verloren stand), hat ungenau gespielt, aber die Partie nicht verdorben. Der Rechenkern überschätzt
    // dort den Unterschied zwischen „gewonnen“ und „etwas weniger klar gewonnen“.
    if ((q === 'mistake' || q === 'blunder') && (winPct(played.score) >= 80 || winPct(bestScore) <= 20)) q = 'inacc';
    // ein verpasstes oder zugelassenes Matt wiegt immer schwer
    const miBest = mateIn(bestScore), miPlayed = mateIn(played.score);
    if (miPlayed < 0 && miBest >= 0) q = 'blunder';
    if (miBest > 0 && miPlayed <= 0 && q !== 'blunder') q = winPct(played.score) > 90 ? 'inacc' : 'mistake';
    // Wer gegen einen Grundsatz spielt, bekommt kein Ausrufezeichen – auch wenn die Rechnung den Zug durchgehen lässt.
    if (principle && q === 'best') q = 'good';
    out.quality = q;
    out.title = principle && q === 'good' ? tx('Spielbar – aber gegen einen Grundsatz', 'Playable – but against a principle') : QUALITY[q].label;

    const bestMove = pos.moveFromUci(bestLine.move);
    const bestSanDe = bestMove ? C.sanDe(pos.san(bestMove)) : '';
    const join = (...parts) => parts.filter(Boolean).join(' ');
    if (q === 'best') {
      const why = reasonFor(pos, move, false, played.pv);
      if (!leftBook) out.text.push(join(why, P ? tx('Genau das empfehle ich auch.', 'That is exactly what I recommend too.') : tx('Genau das hätte ich auch empfohlen.', 'That is exactly what I would have recommended.')));
      else out.text.push(why ? tx('Dein Zug ist trotzdem stark: ', 'Your move is strong all the same: ') + why : tx('Dein Zug ist trotzdem stark.', 'Your move is strong all the same.'));
      return out;
    }
    if (q === 'good') {
      const why = reasonFor(pos, move, false, played.pv);
      const better = bestSanDe && !leftBook && bestLine.move !== uci ? tx(`Noch etwas genauer ${P ? 'ist' : 'war'} ${bestSanDe}.`, `Slightly more accurate ${P ? 'is' : 'was'} ${bestSanDe}.`) : '';
      const line = join(leftBook ? tx('Dein Zug ist aber gut spielbar.', 'But your move is perfectly playable.') : '', why, better);
      if (line) out.text.push(line);
      if (!out.best && bestSanDe && bestLine.move !== uci) out.best = { uci: bestLine.move, sanDe: bestSanDe };
      addPrinciple();
      return out;
    }
    // ab hier: ungenau, Fehler oder grober Fehler → die Widerlegung zeigen
    // Beim Vorschlag in der Eröffnung bleibt der Buchzug die Empfehlung – er gehört zur gewählten Strategie.
    const keepBook = P && leftBook;
    if (keepBook) out.text.length = 0;
    else if (!leftBook || q !== 'inacc') out.best = bestSanDe ? { uci: bestLine.move, sanDe: bestSanDe } : out.best;
    pos.make(move);
    const replyUci = played.pv && played.pv[1];
    const reply = replyUci ? pos.moveFromUci(replyUci) : 0;
    if (miPlayed < 0) {
      const n = -miPlayed;
      out.text.push(tx(`Das ${P ? 'würde' : 'erlaubt'} ein Matt in ${n} ${n === 1 ? 'Zug' : 'Zügen'}`,
        `That ${P ? 'would allow' : 'allows'} a mate in ${n} ${n === 1 ? 'move' : 'moves'}`) + (P ? tx(' erlauben', '') : '') + (reply ? tx(`, beginnend mit ${C.sanDe(pos.san(reply))}.`, `, starting with ${C.sanDe(pos.san(reply))}.`) : '.'));
    } else if (reply) {
      const f = facts(pos, reply);
      const ph = phrases(f, 'dein', 2);
      const rSan = C.sanDe(pos.san(reply));
      // „unangenehm“ nur, wenn die Antwort wirklich etwas anrichtet – sonst zählt, wie die Stellung danach steht
      const sharp = (f.cap && !f.recapture) || f.check || f.attacks.length || f.pins.length || f.skewers.length ||
        f.discovered.length || f.mateThreat || f.seventh || f.passedPush || (!f.promo && recaptureWins(f));
      if (ph.length && sharp) out.text.push(tx(`Die Antwort ${rSan} ist unangenehm: ${S} ${joinAnd(ph)}.`, `The reply ${rSan} is unpleasant: ${S} ${joinAnd(ph)}.`));
      else {
        const how = ph.length ? ` (${S} ${joinAnd(ph)})` : '';
        if (played.score < -60) out.text.push(tx(`Nach ${rSan}${how} steht ${S} besser.`, `After ${rSan}${how}, ${S} is better.`));
        else if (played.score > 60) out.text.push(tx(`Nach ${rSan}${how} ist dein Vorteil kleiner, als er sein müsste.`,
          `After ${rSan}${how}, your advantage is smaller than it should be.`));
        else if (bestScore > 60) out.text.push(tx(`Nach ${rSan}${how} ist dein Vorteil verspielt.`, `After ${rSan}${how}, your advantage is gone.`));
        else out.text.push(tx(`Nach ${rSan}${how} hat ${S} das leichtere Spiel.`, `After ${rSan}${how}, ${S} has the easier game.`));
      }
    }
    if (reply) out.refutation = { uci: replyUci, sanDe: C.sanDe(pos.san(reply)), from: C.mFrom(reply), to: C.mTo(reply) };
    pos.unmake();
    if (miBest > 0) {
      out.text.push(tx(`Du ${P ? 'hast' : 'hattest'} ein Matt in ${miBest} ${miBest === 1 ? 'Zug' : 'Zügen'}: ${bestSanDe}.`,
        `You ${P ? 'have' : 'had'} a mate in ${miBest} ${miBest === 1 ? 'move' : 'moves'}: ${bestSanDe}.`));
      if (bestSanDe) out.best = { uci: bestLine.move, sanDe: bestSanDe };
    } else if (keepBook) out.text.push(bookNote);
    else if (bestMove) {
      const why = reasonFor(pos, bestMove, true, bestLine.pv);
      const cont = bestLine.pv && bestLine.pv.length > 1 ? sansOfLine(pos, bestLine.pv.slice(0, 3)) : [];
      out.betterText = tx(`Besser ${P ? 'ist' : 'war'} ${bestSanDe}.`, `Better ${P ? 'is' : 'was'} ${bestSanDe}.`) + (why ? ' ' + why : cont.length > 1 ? tx(` Mögliche Folge: ${lineText(ply, cont)}.`, ` Possible line: ${lineText(ply, cont)}.`) : '');
      out.text.push(out.betterText);
    }
    const pawns = (loss / 100).toFixed(1).replace('.', ',');
    if (loss >= 80 && loss < 2000) out.text.push(tx(`Das ${P ? 'würde' : 'kostet'} rund ${pawns} Bauerneinheiten${P ? ' kosten' : ''}.`,
      `That ${P ? 'would cost' : 'costs'} about ${(loss / 100).toFixed(1)} pawns.`));
    if (q !== 'blunder') addPrinciple();
    return out;
  }

  /**
   * Urteil über einen vorgeschlagenen, noch nicht gespielten Zug (Modus „Vorschlagen“).
   * kind: 'confirm' (einverstanden) | 'ok' (spielbar) | 'alt' (besser etwas anderes) | 'warn' (grober Fehler).
   * alt: der Zug, den der Coach stattdessen spielen würde – oder null.
   */
  function verdict(fb) {
    const alt = fb.best && fb.best.uci !== fb.uci ? fb.best : null;
    switch (fb.quality) {
      case 'book':
        return alt
          ? { kind: 'ok', head: tx('Gut – das ist eine anerkannte Nebenvariante.', 'Good – that is a recognized sideline.'), alt }
          : { kind: 'confirm', head: tx('Einverstanden – das ist der Buchzug.', 'Agreed – that is the book move.'), alt: null };
      case 'best':
        return alt
          ? { kind: 'ok', head: tx('Starker Zug – aber abseits deiner Eröffnung.', 'Strong move – but outside your opening.'), alt }
          : { kind: 'confirm', head: tx('Einverstanden – das ist auch mein Zug.', 'Agreed – that is my move too.'), alt: null };
      case 'inacc': return { kind: 'alt', head: tx('Spielbar, aber es geht genauer.', 'Playable, but there is something more accurate.'), alt };
      case 'mistake': return { kind: 'alt', head: tx('Diesen Zug würde ich nicht spielen.', 'I would not play this move.'), alt };
      case 'blunder': return { kind: 'warn', head: tx('Vorsicht – das wäre ein grober Fehler.', 'Careful – that would be a blunder.'), alt };
      default:
        if (fb.principle) return { kind: alt ? 'alt' : 'ok', head: tx('Spielbar – aber gegen einen Eröffnungsgrundsatz.', 'Playable – but against an opening principle.'), alt };
        return { kind: 'ok', head: alt ? tx('Guter Zug – den kannst du spielen.', 'Good move – you can play it.') : tx('Den Zug kannst du spielen.', 'You can play this move.'), alt };
    }
  }

  // ---------- Planfrage: „Welcher Plan passt jetzt?“ ----------

  /** Allgemeine Beschreibung je Planart (Schlüssel der Planschritte aus insight) – ohne Felder, für Auswahlfragen. */
  const PLAN_LABEL = {
    opening: () => tx('Eröffnungsaufbau: Zentrum besetzen, Leichtfiguren entwickeln, rochieren', 'Opening setup: occupy the center, develop the minor pieces, castle'),
    develop: () => tx('Die Entwicklung abschließen: die restlichen Leichtfiguren ins Spiel bringen', 'Complete development: bring the remaining minor pieces into play'),
    castle: () => tx('Den König in Sicherheit bringen: rochieren', 'Get the king to safety: castle'),
    shelter: () => tx('Das Zentrum geschlossen halten und Angriffsfiguren abtauschen', 'Keep the center closed and trade off attacking pieces'),
    trade: () => tx('Vereinfachen: Figuren abtauschen, Bauern behalten', 'Simplify: trade pieces, keep the pawns'),
    complicate: () => tx('Figuren auf dem Brett halten und Gegenspiel suchen', 'Keep the pieces on the board and look for counterplay'),
    openPair: () => tx('Die Stellung für das Läuferpaar öffnen', 'Open the position for the bishop pair'),
    target: () => tx('Druck auf einen schwachen Bauern aufbauen', 'Build up pressure on a weak pawn'),
    push: () => tx('Den Freibauern vorrücken', 'Advance the passed pawn'),
    kingLead: () => tx('Den König vor den eigenen Freibauern führen', 'Lead the king in front of your own passed pawn'),
    kingFront: () => tx('Den König vor dem gegnerischen Freibauern halten', 'Keep the king in front of the enemy passed pawn'),
    catch: () => tx('Den gegnerischen Freibauern mit dem König aufhalten', 'Stop the enemy passed pawn with the king'),
    blockade: () => tx('Den gegnerischen Freibauern blockieren', 'Blockade the enemy passed pawn'),
    rookBehind: () => tx('Einen Turm hinter den gegnerischen Freibauern stellen', 'Put a rook behind the enemy passed pawn'),
    majority: () => tx('Die Bauernmehrheit vorrücken und einen Freibauern bilden', 'Advance the pawn majority and create a passed pawn'),
    minority: () => tx('Minoritätsangriff: mit dem b-Bauern die gegnerische Bauernkette schwächen', 'Minority attack: weaken the enemy pawn chain with the b-pawn'),
    file: () => tx('Einen Turm auf die offene Linie stellen', 'Put a rook on the open file'),
    seventh: () => tx('Mit dem Turm in die gegnerische Stellung eindringen', 'Invade the enemy position with the rook'),
    openCenter: () => tx('Das Zentrum öffnen, solange der gegnerische König in der Mitte steht', 'Open the center while the enemy king is still in the middle'),
    kingAttack: () => tx('Den geschwächten Königsflügel angreifen', 'Attack the weakened kingside'),
    lever: () => tx('Das gegnerische Bauernzentrum mit einem Hebel angreifen', 'Attack the enemy pawn center with a pawn break'),
    outpost: () => tx('Einen Springer auf ein starkes Feld bringen', 'Bring a knight to a strong square'),
    bishop: () => tx('Den eingesperrten Läufer befreien oder abtauschen', 'Free the hemmed-in bishop or trade it off'),
    kingCenter: () => tx('Den König aktivieren und ins Zentrum führen', 'Activate the king and bring it to the center'),
    opposition: () => tx('Mit dem König die Opposition nehmen', 'Take the opposition with the king'),
    pawnLever: () => tx('Einen Bauernhebel vorbereiten und spielen', 'Prepare and play a pawn break'),
    rook: () => tx('Den untätigen Turm ins Spiel bringen', 'Bring the idle rook into play'),
  };
  const PLAN_KEYS = Object.keys(PLAN_LABEL);
  /** Beschreibung einer Planart in der eingestellten Sprache ('' bei unbekanntem Schlüssel). */
  function planLabel(key) {
    return typeof key === 'string' && Object.prototype.hasOwnProperty.call(PLAN_LABEL, key) ? PLAN_LABEL[key]() : '';
  }
  /**
   * Welches Merkmal des Stellungsbilds begründet einen Planschritt? Reihenfolge = Vorrang;
   * „:me“ / „:opp“ verlangt, dass das Merkmal die eigene bzw. die gegnerische Seite betrifft.
   */
  const PLAN_REASON = {
    trade: ['material'], complicate: ['material'], openPair: ['bishopPair:me'], target: ['isolated:opp', 'backward:opp'],
    push: ['passed:me'], kingLead: ['passed:me'], kingFront: ['passed:opp'], catch: ['passed:opp'], blockade: ['passed:opp'], rookBehind: ['passed:opp'],
    majority: ['majority:me'], minority: ['karlsbad:me'], file: ['karlsbad:opp', 'openFile'], seventh: ['openFile:me'],
    castle: ['kingMiddle'], shelter: ['kingMiddle'], openCenter: ['kingMiddleOpp'], kingAttack: ['kingShieldOpp'], lever: ['center:opp'],
    outpost: ['hole'], develop: ['undeveloped'], bishop: ['badBishop'], kingCenter: ['kingActivity'], opposition: ['opposition'],
  };
  /** Planarten, die als falsche Antwort taugen – wahrscheinlichste Verwechslung zuerst. */
  const PLAN_DECOYS = {
    eroeffnung: ['castle', 'develop', 'openCenter', 'file', 'target', 'trade', 'openPair', 'complicate', 'push', 'kingCenter'],
    mittelspiel: ['castle', 'develop', 'openCenter', 'file', 'target', 'trade', 'openPair', 'complicate', 'push', 'kingCenter'],
    endspiel: ['push', 'target', 'file', 'trade', 'complicate', 'openPair', 'castle', 'develop', 'openCenter'],
  };

  /**
   * Auswahl für die Frage „Welcher Plan passt jetzt?“ – rein aus der Stellung, wie insight.
   * top:  der wichtigste Planschritt (derselbe wie buildPlan(...).steps[0]) als { key, label, short, text, squares, reason };
   *       reason ist der Text des Stellungsmerkmals, das den Schritt begründet ('' wenn es keines gibt). Ohne Plan: null.
   * pool: Planarten, die hier nachweislich NICHT passen, als { key, label, why } – why nennt die fehlende Voraussetzung.
   *       Aufgenommen wird nur, was weder zu den zutreffenden Schritten gehört (keys) noch sich sonst begründen ließe.
   */
  function planChoices(pos, userSide, ply) {
    if (ply === undefined || ply === null) ply = defaultPly(pos);
    const ins = insight(pos, userSide, ply, { all: true });
    const opp = userSide ^ 1, O = sideName(opp);
    const first = ins.plan.steps[0] || null;
    let top = null;
    if (first) {
      const sq = first.squares && first.squares.length ? first.squares[0] : -1;
      let item = null;
      for (const want of PLAN_REASON[first.key] || []) {
        const [key, who] = want.split(':');
        const fits = ins.items.filter((i) => i.key === key && (!who || i.side === (who === 'me' ? userSide : opp)));
        item = fits.find((i) => sq >= 0 && i.squares.includes(sq)) || fits[0] || null;
        if (item) break;
      }
      top = { key: first.key, label: planLabel(first.key) || cap1(first.short), short: first.short, text: first.text, squares: first.squares, reason: item ? item.text : '' };
    }
    const st = scan(pos), me = st[userSide], op = st[opp];
    const diff = me.mat - op.mat;
    // wie in insight: Was der Ziehende sofort schlagen kann, zählt für die Materialbilanz schon mit
    const pendingList = hangingPieces(pos, pos.side ^ 1);
    const pending = pendingList.length ? pendingList[0].gain : 0;
    const settled = diff + (pos.side === userSide ? pending : -pending);
    const pair = (o) => o.n[BISHOP] >= 2 && squareColor(o.sq[BISHOP][0]) !== squareColor(o.sq[BISHOP][1]);
    const myPawns = pawnFeatures(pos, st, userSide), opPawns = pawnFeatures(pos, st, opp);
    const absent = {
      castle: () => (hasCastled(pos, userSide) ? tx('Dein König steht schon am Flügel, nicht mehr in der Mitte.', 'Your king is already on the wing, no longer in the middle.') : ''),
      develop: () => (!undeveloped(pos, userSide).length ? tx('Deine Leichtfiguren sind schon alle entwickelt.', 'Your minor pieces are all developed already.') : ''),
      openCenter: () => (hasCastled(pos, opp) ? tx(`Der ${colorAdj(opp, 'e')} König steht nicht mehr in der Mitte.`, `${O}'s king is no longer in the middle.`) : ''),
      file: () => (!openFiles(pos).length ? tx('Es gibt noch keine offene Linie.', 'There is no open file yet.') : ''),
      target: () => (!opPawns.some((p) => (p.isolated && !p.passed) || p.backward)
        ? tx(`${O} hat keinen isolierten oder rückständigen Bauern.`, `${O} has no isolated or backward pawn.`) : ''),
      trade: () => (diff <= 0 && settled <= 0 ? tx('Das lohnt sich mit Materialvorteil – den hast du hier nicht.', 'That pays off when you are ahead in material – here you are not.') : ''),
      complicate: () => (diff >= 0 && settled >= 0 ? tx('Das ist der Plan bei Materialnachteil – den hast du hier nicht.', 'That is the plan when you are behind in material – here you are not.') : ''),
      openPair: () => (!pair(me) ? tx('Du hast das Läuferpaar nicht.', 'You do not have the bishop pair.') : ''),
      push: () => (!myPawns.some((p) => p.passed) ? tx('Du hast keinen Freibauern.', 'You do not have a passed pawn.') : ''),
      kingCenter: () => (ins.phase !== 'endspiel' ? tx('Das ist ein Plan für das Endspiel – noch stehen zu viele Figuren auf dem Brett.',
        'That is a plan for the endgame – there are still too many pieces on the board.') : ''),
    };
    const pool = [];
    for (const key of PLAN_DECOYS[ins.phase] || PLAN_DECOYS.mittelspiel) {
      if (ins.plan.keys.includes(key)) continue;
      const why = absent[key]();
      if (why) pool.push({ key, label: planLabel(key), why });
    }
    return { top, pool, keys: ins.plan.keys, phase: ins.phase };
  }

  // ---------- Rückblick am Partieende ----------

  function summary(turns, userSide) {
    const counts = { book: 0, best: 0, good: 0, inacc: 0, mistake: 0, blunder: 0 };
    let n = 0, lossSum = 0, principles = 0;
    const moments = [];
    for (const t of turns) {
      const fb = t && t.feedback;
      if (!fb || !fb.quality) continue;
      counts[fb.quality]++;
      n++;
      if (fb.principle) principles++;
      lossSum += Math.min(fb.lossPct || 0, 40);
      if (fb.quality === 'mistake' || fb.quality === 'blunder') moments.push({ ply: fb.ply, label: fb.label, title: fb.title, best: fb.best });
    }
    const accuracy = n ? Math.max(0, Math.round(100 - (lossSum / n) * 2.5)) : null;
    const lessons = [];
    if (counts.blunder) lessons.push(tx('Vor jedem Zug kurz prüfen: Welche meiner Figuren sind angegriffen, und was droht der Gegner nach meinem Zug?',
      'Before every move, check briefly: which of my pieces are attacked, and what is my opponent threatening after my move?'));
    if (counts.mistake + counts.inacc >= 3) lessons.push(tx('Nimm dir bei kritischen Stellungen einen Moment mehr und vergleiche zwei Kandidatenzüge, bevor du ziehst.',
      'In critical positions, take a moment longer and compare two candidate moves before you play.'));
    if (principles >= 2) lessons.push(tx(`Du hast ${principles}-mal gegen einen Eröffnungsgrundsatz gespielt. Halte dich an die Reihenfolge: Zentrum, Leichtfiguren, Rochade – erst dann Dame und Randbauern.`,
      `You played against an opening principle ${principles} times. Stick to the order: center, minor pieces, castling – only then the queen and the rook pawns.`));
    if (counts.book >= 6) lessons.push(tx('Die Eröffnung sitzt schon gut. Spiele dieselbe Strategie gegen eine höhere Stufe oder mit früheren Abweichungen.',
      'You already know the opening well. Play the same strategy against a higher level or with earlier deviations.'));
    else if (n >= 6) lessons.push(tx('Wiederhole die Hauptvariante im Reiter „Strategie“, bis die ersten acht Züge sicher sitzen.',
      'Review the main line in the “Strategy” tab until the first eight moves come easily.'));
    return { counts, moves: n, accuracy, moments, lessons, principles };
  }

  SC.Coach = {
    pieceName, sideName, moveLabel, lineText, mateIn, winPct, evalText, phaseOf, PHASE_LABEL,
    materialCount, hangingPieces, facts, phrases, reasonFor, describeReply, threatWarning,
    tips, buildPlan, judgeMove, verdict, summary, QUALITY, sansOfLine,
    insight, chance, principleFor, planFit, planChoices, planLabel, PLAN_KEYS,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Coach;
})(typeof self !== 'undefined' ? self : globalThis);
