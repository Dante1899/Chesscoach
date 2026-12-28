/* Schachcoach – Endspiel-Grundlagen: Lektionen, Aufgaben und Urteile mit exaktem Endspielwissen.
 * Reine Logik ohne Oberfläche; läuft im Fenster, im Web Worker und unter Node.
 *
 * Wissen: SC.Tablebase (Dame/Turm/Bauer gegen König, exakt). Für das Treppenmatt mit zwei Türmen gibt es keine
 * Tabelle – dort rechnet der eigene Schachcomputer (SC.Engine) das Matt aus.
 * Texte: immer als Paar { de, en }; SC.Endgames.say(paar) wählt die eingestellte Sprache zum Zeitpunkt der Anzeige.
 * Züge in Texten laufen über SC.Chess.sanDe (deutsch K D T L S, englisch K Q R B N).
 * Aufgaben sind einfache Datenobjekte (gehen unverändert durch postMessage): es gibt keinen versteckten Zustand. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess, TB = SC.Tablebase;
  const { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING } = C;
  const FILES = 'abcdefgh';

  // ---------- Sprache ----------

  /** Führt fn mit fest eingestellter Sprache aus (für die Notation über sanDe) und stellt die alte Sprache wieder her. */
  function withLang(lang, fn) {
    const I = SC.I18n;
    if (!I) return fn();
    const old = I.lang;
    I.lang = lang;
    try { return fn(); } finally { I.lang = old; }
  }
  const sanIn = (lang, san) => (lang === 'en' ? san : withLang('de', () => C.sanDe(san)));

  function fill(tpl, vars, lang) {
    return tpl.replace(/\{(\w+)\}/g, (all, key) => {
      const v = vars ? vars[key] : undefined;
      if (v === undefined || v === null) return all;
      if (typeof v === 'object') return v.san !== undefined ? sanIn(lang, v.san) : v[lang];
      return String(v);
    });
  }
  /** Textpaar aus zwei Vorlagen; {name} wird je Sprache ersetzt ({ san } = Zug, { de, en } = Wort, sonst Zahl oder Feld). */
  const T = (de, en, vars) => ({ de: fill(de, vars, 'de'), en: fill(en, vars, 'en') });
  const join = (a, b) => (b ? { de: a.de + ' ' + b.de, en: a.en + ' ' + b.en } : a);
  /** Text in der eingestellten Sprache; nimmt Paare und fertige Zeichenketten. */
  function say(x) {
    if (x === null || x === undefined) return '';
    if (typeof x === 'string') return x;
    return SC.I18n && SC.I18n.lang === 'en' ? x.en : x.de;
  }

  /** Wörter für die Texte einer Aufgabe: der gegnerische König in allen Fällen, die eigene Figur. */
  function vocab(userSide, pieceType) {
    const black = userSide === WHITE; // Farbe des Gegners
    const v = {
      kn: { de: black ? 'der schwarze König' : 'der weiße König', en: black ? 'the black king' : 'the white king' },
      Kn: { de: black ? 'Der schwarze König' : 'Der weiße König', en: black ? 'The black king' : 'The white king' },
      ka: { de: black ? 'den schwarzen König' : 'den weißen König', en: black ? 'the black king' : 'the white king' },
      kd: { de: black ? 'dem schwarzen König' : 'dem weißen König', en: black ? 'the black king' : 'the white king' },
      kg: { de: black ? 'des schwarzen Königs' : 'des weißen Königs', en: black ? 'the black king' : 'the white king' },
      opp: { de: black ? 'Schwarz' : 'Weiß', en: black ? 'Black' : 'White' },
    };
    const P = {
      [QUEEN]: ['die Dame', 'die Dame', 'der Dame', 'Die Dame', 'the queen', 'The queen'],
      [ROOK]: ['der Turm', 'den Turm', 'dem Turm', 'Der Turm', 'the rook', 'The rook'],
      [PAWN]: ['der Bauer', 'den Bauern', 'dem Bauern', 'Der Bauer', 'the pawn', 'The pawn'],
      [KING]: ['der König', 'den König', 'dem König', 'Der König', 'the king', 'The king'],
    }[pieceType || QUEEN];
    v.pn = { de: P[0], en: P[4] }; v.pa = { de: P[1], en: P[4] }; v.pd = { de: P[2], en: P[4] }; v.Pn = { de: P[3], en: P[5] };
    return v;
  }

  // ---------- kleine Helfer ----------

  /** Zufallszahlen mit festem Startwert: dieselbe Aufgabe für denselben Startwert. */
  function rngOf(seed) {
    let s = (seed | 0) ^ 0x5bd1e995;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (rng, list) => list[(rng() * list.length) | 0];
  const int = (x, lo, hi, dflt) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : dflt);

  // Felder 0…63 (Tabellensicht) und 0x88 (Brett des Regelwerks)
  const f64 = (s) => s & 7, r64 = (s) => s >> 3;
  const cheb64 = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 3) - (b >> 3)));
  const name64 = (s) => FILES[s & 7] + ((s >> 3) + 1);
  const sq64 = (name) => (name.charCodeAt(0) - 97) + ((name.charCodeAt(1) - 49) << 3);
  const fileOf = (s) => s & 7, rankOf = (s) => s >> 4;
  const cheb = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));

  /** FEN aus Figuren in Tabellensicht ([Zeichen, Feld], Großbuchstaben = stärkere Seite); mirror spiegelt die Linien, flip tauscht die Farben. */
  function fenOf(list, strongToMove, mirror, flip) {
    const b = new Array(64).fill('');
    for (const [ch, s0] of list) {
      let s = mirror ? s0 ^ 7 : s0, c = ch;
      if (flip) { s ^= 56; c = c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(); }
      b[s] = c;
    }
    let rows = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const c = b[r * 8 + f];
        if (!c) { empty++; continue; }
        if (empty) { rows += empty; empty = 0; }
        rows += c;
      }
      if (empty) rows += empty;
      if (r) rows += '/';
    }
    return `${rows} ${(flip ? !strongToMove : strongToMove) ? 'w' : 'b'} - - 0 1`;
  }

  /** Stellung aus dem, was die Oberfläche gerade hat: Position, FEN oder Zugliste ab der Ausgangsstellung der Aufgabe. */
  function toPos(ex, x, history) {
    if (Array.isArray(history)) return C.replay(ex.fen, history);
    if (Array.isArray(x)) return C.replay(ex.fen, x);
    if (typeof x === 'string') return new C.Position(x);
    if (x && x.board) return x;
    return new C.Position(ex.fen);
  }

  /** Figuren ohne Könige: { [farbe]: [{ t, sq }] }. */
  function material(pos) {
    const out = [[], []], b = pos.board;
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (p && (p & 7) !== KING) out[p >> 3].push({ t: p & 7, sq: s });
    }
    return out;
  }

  /** Der „Kasten“: wie viele Felder kann der König der Seite `weak` noch erreichen, ohne ein angegriffenes Feld zu betreten? */
  function box(pos, weak) {
    const b = pos.board, k = pos.king[weak], strong = weak ^ 1;
    const saved = b[k];
    b[k] = 0; // der König selbst deckt keine Linie ab
    const seen = new Set(), stack = [k];
    while (stack.length) {
      const s = stack.pop();
      for (let i = 0; i < 8; i++) {
        const t = s + C.KING_D[i];
        if ((t & 0x88) || seen.has(t) || b[t] || pos.attacked(t, strong)) continue;
        seen.add(t); stack.push(t);
      }
    }
    b[k] = saved;
    return seen.size;
  }

  const knightApart = (a, b) => {
    const df = Math.abs(fileOf(a) - fileOf(b)), dr = Math.abs(rankOf(a) - rankOf(b));
    return (df === 1 && dr === 2) || (df === 2 && dr === 1);
  };
  /** Stehen sich die Könige direkt gegenüber (ein Feld dazwischen, gleiche Linie oder Reihe)? */
  const facing = (a, b) => {
    const df = Math.abs(fileOf(a) - fileOf(b)), dr = Math.abs(rankOf(a) - rankOf(b));
    return (df === 0 && dr === 2) || (dr === 0 && df === 2);
  };
  /** Opposition im Bauernendspiel: dieselbe Linie, genau ein Feld dazwischen. */
  const facing64 = (a, b) => f64(a) === f64(b) && Math.abs(r64(a) - r64(b)) === 2;
  /** Opposition, um die es beim Bauern geht: der verteidigende König steht vor dem angreifenden, beide nah am Bauern. */
  const opposed = (wk, bk, p) => facing64(wk, bk) && r64(bk) > r64(wk) && Math.abs(f64(wk) - f64(p)) <= 1 && r64(wk) >= r64(p) && r64(wk) - r64(p) <= 3;

  // ---------- Bauernendspiel in Tabellensicht (Weiß hat den Bauern und zieht nach oben) ----------

  /** Züge bis zur Umwandlung; vom Startfeld zählt der Doppelschritt. */
  const pawnMoves = (p) => (r64(p) === 1 ? 5 : 7 - r64(p));
  /** Quadratregel: Holt der König auf `bk` den Bauern auf `p` ein? */
  function inSquare(bk, p, strongToMove) {
    return cheb64(bk, 56 + f64(p)) <= pawnMoves(p) + (strongToMove ? 0 : 1);
  }
  /** Schlüsselfelder des Bauern: Steht der eigene König dort, gewinnt der Bauer (Ausnahmen prüft die Tabelle). */
  function keySquares64(p) {
    const f = f64(p), r = r64(p), out = [];
    if (f === 0 || f === 7) { const g = f === 0 ? 1 : 6; return [6 * 8 + g, 7 * 8 + g]; }
    const rows = r <= 3 ? [r + 2] : r === 6 ? [6, 7] : [r + 1, r + 2];
    for (const rr of rows) {
      if (rr > 7) continue;
      for (let ff = f - 1; ff <= f + 1; ff++) if (ff >= 0 && ff <= 7 && rr * 8 + ff !== p) out.push(rr * 8 + ff);
    }
    return out;
  }
  /** Die Stellung in Tabellensicht: { kind, strong, wk, bk, x, strongToMove } samt Rückweg zu echten Feldnamen. */
  function view(pos) {
    const c = TB.classify(pos);
    if (!c) return null;
    c.strongToMove = pos.side === c.strong;
    c.real = (s) => name64(c.strong === BLACK ? s ^ 56 : s);
    c.norm = (sq88) => { const s = ((sq88 >> 4) << 3) | (sq88 & 7); return c.strong === BLACK ? s ^ 56 : s; };
    return c;
  }
  /** Felder des Bauernquadrats (zur Anzeige), auf der Seite des verteidigenden Königs. */
  function squareOf(pos) {
    if (typeof pos === 'string') pos = new C.Position(pos);
    const v = view(pos);
    if (!v || v.kind !== 'KPK') return [];
    const n = pawnMoves(v.x), f = f64(v.x), dir = f64(v.bk) >= f ? 1 : -1, out = [];
    for (let r = 7 - n; r <= 7; r++) {
      for (let k = 0; k <= n; k++) { const ff = f + dir * k; if (ff >= 0 && ff <= 7) out.push(v.real(r * 8 + ff)); }
    }
    return out;
  }
  function keySquares(pos) {
    if (typeof pos === 'string') pos = new C.Position(pos);
    const v = view(pos);
    return v && v.kind === 'KPK' ? keySquares64(v.x).map(v.real) : [];
  }

  // ---------- Lektionen ----------

  const LESSONS = [
    {
      id: 'ladder', kind: 'KRRK', target: 'mate', role: 'attack', difficulty: 1,
      title: T('Treppenmatt', 'Ladder mate'),
      goal: T('Setze mit zwei Türmen matt.', 'Checkmate with two rooks.'),
      intro: T(
        'Zwei Türme setzen ganz ohne Hilfe des Königs matt. Ein Turm sperrt eine Reihe ab, sodass der König nicht mehr zurück in die Mitte kann. Der andere Turm gibt auf der nächsten Reihe Schach und treibt den König eine Stufe weiter zum Rand. So wechseln sich die Türme ab wie auf einer Treppe, bis der König am Rand matt ist. Kommt der König einem Turm zu nahe, weicht der Turm auf derselben Reihe weit zur anderen Seite aus.',
        'Two rooks can checkmate without any help from the king. One rook cuts off a rank so the king cannot return to the center. The other rook gives check on the next rank and drives the king one step closer to the edge. The rooks take turns like steps on a ladder until the king is mated on the edge. If the king gets too close to a rook, the rook moves far away to the other side along the same rank.'),
      rules: [
        T('Ein Turm sperrt, der andere gibt Schach.', 'One rook cuts off, the other gives check.'),
        T('Türme wirken aus der Ferne: Halte Abstand zum König.', 'Rooks work from a distance: keep away from the king.'),
        T('Greift der König einen Turm an, zieh ihn auf derselben Reihe auf die andere Seite.', 'If the king attacks a rook, move it to the other side along the same rank.'),
      ],
      steps: [
        T('Die Treppe steht schon', 'The ladder is already built'),
        T('Eine Stufe mehr', 'One more step'),
        T('Der König greift einen Turm an', 'The king attacks a rook'),
        T('Aus der Brettmitte', 'From the middle of the board'),
        T('Die Treppe selbst aufbauen', 'Build the ladder yourself'),
      ],
    },
    {
      id: 'queen', kind: 'KQK', target: 'mate', role: 'attack', difficulty: 1,
      title: T('Matt mit der Dame', 'Checkmate with the queen'),
      goal: T('Setze mit König und Dame den blanken König matt.', 'Checkmate the lone king with king and queen.'),
      intro: T(
        'Die Dame allein kann nicht mattsetzen – sie braucht ihren König. Zuerst sperrt die Dame den gegnerischen König in einen Kasten ein und macht ihn Zug um Zug kleiner. Am einfachsten geht das im Springerabstand: Die Dame steht einen Springersprung vom König entfernt und folgt ihm wie ein Schatten. Sitzt der König am Rand fest, holst du deinen eigenen König heran und setzt matt. Achtung, Pattgefahr: Solange der König nicht im Schach steht, muss er immer noch ein Feld haben.',
        'The queen cannot checkmate on her own – she needs her king. First the queen locks the enemy king in a box and makes it smaller move by move. The easiest way is the knight’s distance: the queen stays a knight’s move away from the king and follows it like a shadow. Once the king is stuck on the edge, bring up your own king and deliver mate. Watch out for stalemate: as long as the king is not in check, it must always have a square left.'),
      rules: [
        T('Mach den Kasten kleiner, statt planlos Schach zu geben.', 'Shrink the box instead of giving aimless checks.'),
        T('Die Dame steht im Springerabstand zum König.', 'Keep the queen a knight’s move away from the king.'),
        T('Am Rand: Lass dem König ein Feld, bis dein König da ist – sonst ist es patt.', 'On the edge: leave the king a square until your king arrives – otherwise it is stalemate.'),
      ],
      steps: [
        T('Der König steht schon am Rand', 'The king is already on the edge'),
        T('Kleiner Kasten', 'A small box'),
        T('Den König zum Rand treiben', 'Driving the king to the edge'),
        T('Der König steht frei', 'The king is in the open'),
        T('Aus jeder Stellung', 'From any position'),
      ],
    },
    {
      id: 'rook', kind: 'KRK', target: 'mate', role: 'attack', difficulty: 2,
      title: T('Matt mit dem Turm', 'Checkmate with the rook'),
      goal: T('Setze mit König und Turm den blanken König matt.', 'Checkmate the lone king with king and rook.'),
      intro: T(
        'Mit dem Turm dauert es länger, aber die Methode ist dieselbe: Der Turm sperrt den König in einen Kasten, und dein König hilft, den Kasten zu verkleinern. Stehen sich die Könige direkt gegenüber (Opposition), treibt ein Turmschach den gegnerischen König eine Reihe zurück. Fehlt dir dafür ein Tempo, hilft ein Wartezug: Der Turm zieht auf seiner Linie ein Stück weiter, und der Gegner muss sich selbst in die Opposition stellen. Am Rand ist es dann matt. Pass auf deinen Turm auf – der König darf ihn nicht ungedeckt angreifen.',
        'With the rook it takes longer, but the method is the same: the rook locks the king in a box, and your king helps to shrink the box. When the kings face each other directly (opposition), a rook check drives the enemy king back one rank. If you are a tempo short for that, a waiting move helps: the rook moves a little along its line, and the opponent has to step into the opposition himself. On the edge it is checkmate. Take care of your rook – the king must not attack it while it is undefended.'),
      rules: [
        T('Der Turm baut den Kasten, der König schiebt.', 'The rook builds the box, the king pushes.'),
        T('Könige gegenüber und Turmschach: eine Reihe gewonnen.', 'Kings facing each other plus a rook check: one rank gained.'),
        T('Fehlt ein Tempo, mach einen Wartezug mit dem Turm.', 'If you are a tempo short, make a waiting move with the rook.'),
        T('Halte den Turm weit weg vom gegnerischen König.', 'Keep the rook far away from the enemy king.'),
      ],
      steps: [
        T('Der König steht schon am Rand', 'The king is already on the edge'),
        T('Kleiner Kasten', 'A small box'),
        T('Opposition und Turmschach', 'Opposition and rook check'),
        T('Der König steht frei', 'The king is in the open'),
        T('Aus jeder Stellung', 'From any position'),
      ],
    },
    {
      id: 'square', kind: 'KPK', target: 'catch', role: 'both', difficulty: 1,
      title: T('Quadratregel', 'The square of the pawn'),
      goal: T('Entscheide richtig: Holt der König den Freibauern ein?', 'Decide correctly: can the king catch the passed pawn?'),
      intro: T(
        'Läuft ein Bauer allein zur Umwandlung, musst du nicht Zug für Zug rechnen. Zeichne in Gedanken ein Quadrat: vom Bauern bis zum Umwandlungsfeld und genauso weit zur Seite. Steht der verteidigende König in diesem Quadrat oder kann er mit seinem Zug hineintreten, holt er den Bauern ein. Steht er draußen, läuft der Bauer durch. Steht der Bauer noch auf seinem Startfeld, zählst du das Quadrat von einem Feld weiter vorn – wegen des Doppelschritts.',
        'When a pawn runs for promotion on its own, you do not have to calculate move by move. Picture a square: from the pawn to the promotion square and just as far to the side. If the defending king is inside this square or can step into it with his move, he catches the pawn. If he is outside, the pawn runs through. If the pawn is still on its starting square, count the square from one square further ahead – because of the double step.'),
      rules: [
        T('König im Quadrat: Der Bauer wird eingeholt.', 'King inside the square: the pawn is caught.'),
        T('König draußen: Der Bauer läuft durch.', 'King outside: the pawn runs through.'),
        T('Wer am Zug ist, zählt mit: Der König darf noch ins Quadrat hineinziehen.', 'It matters whose move it is: the king may still step into the square.'),
        T('Bauer auf dem Startfeld: Zähl das Quadrat von einem Feld weiter vorn.', 'Pawn on its starting square: count the square from one square ahead.'),
      ],
      steps: [
        T('Den Bauern einholen', 'Catching the pawn'),
        T('Durchlaufen', 'Running through'),
        T('Einholen: Bauer auf dem Startfeld', 'Catching a pawn on its starting square'),
        T('Durchlaufen: Der Doppelschritt entscheidet', 'Running through: the double step decides'),
        T('Großes Quadrat', 'A big square'),
      ],
    },
    {
      id: 'pawn', kind: 'KPK', target: 'promote', role: 'attack', difficulty: 2,
      title: T('Bauer zur Dame führen', 'Queening a pawn'),
      goal: T('Gewinne mit König und Bauer gegen den König.', 'Win with king and pawn against the king.'),
      intro: T(
        'Ist der gegnerische König nah, schafft es der Bauer nicht allein: Dein König muss vorangehen. Merk dir: erst der König, dann der Bauer. Steht dein König vor dem Bauern auf einem Schlüsselfeld, gewinnst du. Stehen sich die Könige gegenüber, entscheidet die Opposition: Wer nicht am Zug ist, hat sie – der andere muss zur Seite und gibt den Weg frei. Steht dein König von dir aus gezählt auf der sechsten Reihe vor dem Bauern, gewinnst du sogar immer (außer mit einem Randbauern).',
        'When the enemy king is close, the pawn cannot make it alone: your king has to lead the way. Remember: king first, then the pawn. If your king stands on a key square in front of the pawn, you win. When the kings face each other, the opposition decides: the side that is not to move has it – the other side must step aside and clear the way. With your king on the sixth rank (counted from your side) in front of the pawn, you always win (except with a rook pawn).'),
      rules: [
        T('Erst der König, dann der Bauer.', 'King first, then the pawn.'),
        T('Der König gehört vor den Bauern – nicht daneben, nicht dahinter.', 'The king belongs in front of the pawn – not beside it, not behind it.'),
        T('Opposition: Die Könige stehen sich gegenüber, und der Gegner ist am Zug.', 'Opposition: the kings face each other and the opponent is to move.'),
        T('Der Bauer soll die vorletzte Reihe ohne Schach erreichen.', 'The pawn should reach the next-to-last rank without giving check.'),
      ],
      steps: [
        T('Die letzten Schritte', 'The last steps'),
        T('König auf der sechsten Reihe', 'King on the sixth rank'),
        T('Die Opposition nehmen', 'Taking the opposition'),
        T('Erst der König, dann der Bauer', 'King first, then the pawn'),
        T('Nur ein Zug gewinnt', 'Only one move wins'),
      ],
    },
    {
      id: 'draw', kind: 'KPK', target: 'draw', role: 'defend', difficulty: 3,
      title: T('Remis halten', 'Holding the draw'),
      goal: T('Halte mit dem blanken König gegen König und Bauer remis.', 'Hold the draw with a lone king against king and pawn.'),
      intro: T(
        'Auch mit einem Bauern weniger ist oft noch nichts verloren. Stell deinen König vor den Bauern und weiche gerade zurück, nicht zur Seite. Sobald der gegnerische König vorrückt, stellst du dich ihm direkt gegenüber: Das ist die Opposition, und er kommt nicht an dir vorbei. Am Ende wirst du patt gesetzt oder der Bauer geht verloren – beides ist remis. Beim Randbauern ist es noch leichter: Erreicht dein König die Ecke vor dem Bauern, kann dich niemand mehr vertreiben.',
        'Even a pawn down, the game is often not lost. Put your king in front of the pawn and retreat straight back, not to the side. As soon as the enemy king advances, step directly in front of it: that is the opposition, and it cannot get past you. In the end you are stalemated or the pawn is lost – both mean a draw. Against a rook pawn it is even easier: once your king reaches the corner in front of the pawn, nobody can drive you out.'),
      rules: [
        T('Der König gehört vor den Bauern.', 'The king belongs in front of the pawn.'),
        T('Gerade zurück, nicht zur Seite.', 'Straight back, not to the side.'),
        T('Rückt der gegnerische König vor, nimm die Opposition.', 'When the enemy king advances, take the opposition.'),
        T('Randbauer: Die Ecke reicht zum Remis.', 'Rook pawn: reaching the corner is enough to draw.'),
      ],
      steps: [
        T('Gerade zurück', 'Straight back'),
        T('Die Opposition nehmen', 'Taking the opposition'),
        T('Der Randbauer', 'The rook pawn'),
        T('Rechtzeitig vor den Bauern', 'Getting in front of the pawn in time'),
        T('Nur ein Zug hält', 'Only one move holds'),
      ],
    },
  ];
  const BY_ID = {};
  for (const l of LESSONS) BY_ID[l.id] = l;

  /** Rolle des Lernenden je Stufe: 'attack' = er hat die Figur bzw. den Bauern, 'defend' = er hat nur den König. */
  const SQUARE_ROLES = ['defend', 'attack', 'defend', 'attack', 'either'];
  const roleOf = (lesson, step) => (lesson.role === 'both' ? SQUARE_ROLES[step] : lesson.role);

  /**
   * Die Lektionen als reine Daten (Texte als { de, en }):
   * { id, kind, title, goal, intro, rules: [..], difficulty 1…3, steps (Anzahl der Stufen),
   *   exercises: [{ step, label, role: 'attack'|'defend'|'either', target, difficulty 1…5 }] }
   * Welche Farbe der Lernende hat, steht in der einzelnen Aufgabe (userSide); sie wechselt mit dem Startwert.
   */
  function lessons() {
    return LESSONS.map((l) => ({
      id: l.id, kind: l.kind, title: l.title, goal: l.goal, intro: l.intro, rules: l.rules.slice(), difficulty: l.difficulty,
      steps: l.steps.length,
      exercises: l.steps.map((label, i) => {
        const role = roleOf(l, i);
        const target = l.id !== 'square' ? l.target : role === 'attack' ? 'promote' : role === 'defend' ? 'catch' : 'either';
        return { step: i, label, role, target, difficulty: i + 1 };
      }),
    }));
  }

  // ---------- Aufgaben erzeugen ----------

  const MATE_STEPS = {
    queen: [[2, 2], [3, 4], [5, 6], [7, 8], [9, 10]],
    rook: [[2, 3], [4, 6], [7, 9], [10, 12], [13, 16]],
  };

  /** Dame oder Turm gegen König: zufällige Stellung mit passendem Abstand zum Matt, die Figur steht nicht ein. */
  function genMate(kind, lo, hi, rng) {
    for (let i = 0; i < 60000; i++) {
      const wk = (rng() * 64) | 0, bk = (rng() * 64) | 0, x = (rng() * 64) | 0;
      if (wk === bk || wk === x || bk === x || cheb64(bk, x) <= 1) continue;
      const v = TB.value(kind, true, wk, bk, x);
      if (v === 0 || v === TB.ILLEGAL) continue;
      const dtm = v >> 1;
      if (dtm < lo || dtm > hi) continue;
      return { list: [['K', wk], ['k', bk], [kind === 'KQK' ? 'Q' : 'R', x]], optimal: dtm };
    }
    return null;
  }

  // Treppenmatt: Grundform „der König wird nach oben getrieben“, danach gedreht und gespiegelt.
  const LADDER_STEPS = [
    { rk: [6], lo: 2, hi: 2, gap: 3 },
    { rk: [5], lo: 3, hi: 3, gap: 3 },
    { rk: [5, 6], lo: 3, hi: 4, near: true },
    { rk: [4], lo: 4, hi: 5, gap: 2 },
    { rk: [4, 5], lo: 4, hi: 5, loose: true },
  ];
  const sym = (s, k) => {
    let f = s & 7, r = s >> 3;
    if (k & 4) { const t = f; f = r; r = t; }
    if (k & 1) f = 7 - f;
    if (k & 2) r = 7 - r;
    return r * 8 + f;
  };
  function ladderCandidate(spec, rng) {
    const rk = pick(rng, spec.rk), fk = (rng() * 8) | 0;
    const others = [0, 1, 2, 3, 4, 5, 6, 7].filter((f) => f !== fk);
    let fa, fb, ra = rk - 1, rb;
    if (spec.near) {
      fa = pick(rng, others.filter((f) => Math.abs(f - fk) <= 2));
      fb = pick(rng, others.filter((f) => f !== fa));
      rb = (rng() * ra) | 0;
    } else if (spec.loose) {
      // noch keine Sperre direkt unter dem König: beide Türme stehen weiter hinten
      ra = (rng() * (rk - 2)) | 0; rb = (rng() * (rk - 1)) | 0;
      fa = pick(rng, others); fb = pick(rng, others.filter((f) => f !== fa));
      if (ra === rb && Math.abs(fa - fb) < 2) return null;
    } else {
      const far = others.filter((f) => Math.abs(f - fk) >= spec.gap);
      fa = pick(rng, far);
      fb = pick(rng, others.filter((f) => f !== fa && Math.abs(f - fk) >= 2));
      rb = (rng() * ra) | 0;
    }
    if (fa === undefined || fb === undefined) return null;
    const a = ra * 8 + fa, b = rb * 8 + fb, bk = rk * 8 + fk;
    let wk = -1;
    for (let i = 0; i < 20 && wk < 0; i++) {
      const s = ((rng() * 2) | 0) * 8 + ((rng() * 8) | 0);
      if (s !== a && s !== b && cheb64(s, bk) > 1) wk = s;
    }
    if (wk < 0 || a === b) return null;
    return [['K', wk], ['k', bk], ['R', a], ['R', b]];
  }
  function genLadder(step, rng, ms) {
    const spec = LADDER_STEPS[step];
    let fallback = null;
    for (let i = 0; i < 24; i++) {
      const base = ladderCandidate(spec, rng);
      if (!base) continue;
      const k = (rng() * 8) | 0;
      const list = base.map(([ch, s]) => [ch, sym(s, k)]);
      const fen = fenOf(list, true, false, false);
      const pos = new C.Position(fen);
      pos.side ^= 1; const bad = pos.inCheck(); pos.side ^= 1;
      if (bad) continue;
      // frisch gerechnet, ohne Gedächtnis des Schachcomputers: derselbe Startwert soll dieselbe Aufgabe geben
      const info = mateInfo(pos, ms, true);
      if (info.mate === null || info.mate < 2) continue;
      if (info.mate >= spec.lo && info.mate <= spec.hi) return { list, optimal: info.mate };
      if (!fallback || Math.abs(info.mate - spec.lo) < Math.abs(fallback.optimal - spec.lo)) fallback = { list, optimal: info.mate };
    }
    return fallback || { list: [['K', 4], ['k', 52], ['R', 40], ['R', 25]], optimal: 2 };
  }

  // Bauernendspiele: Familien von Stellungen. Jede Familie hat eine billige Vorprüfung (Geometrie und Tabellenwert)
  // und eine genaue Prüfung über alle Züge; gewählt wird mit festem Startwert, gespiegelt und mit vertauschten Farben.
  const inFront = (k, p) => r64(k) > r64(p);
  const rookPawn = (p) => f64(p) === 0 || f64(p) === 7;
  const farKing = (wk, p) => cheb64(wk, p) >= 4 && r64(wk) <= r64(p);
  const toSq = (m) => sq64(m.uci.slice(2, 4)), fromSq = (m) => sq64(m.uci.slice(0, 2));

  const FAMILIES = {
    // Quadratregel, Verteidiger am Zug: genau die Züge ins Quadrat halten remis
    sqDef: (lo, hi, minDist) => ({
      strongToMove: false, target: 'catch',
      pre: (wk, bk, p) => r64(p) >= lo && r64(p) <= hi && farKing(wk, p) && cheb64(bk, p) >= 2 && f64(bk) !== f64(p)
        && cheb64(bk, 56 + f64(p)) >= (minDist || 0),
      post: (pr, c) => {
        const draws = pr.moves.filter((m) => m.result === 'draw');
        return pr.result === 'draw' && draws.length >= 1 && draws.length <= 2 && pr.moves.length - draws.length >= 2
          && pr.moves.every((m) => (m.result === 'draw') === inSquare(toSq(m), c.p, true));
      },
    }),
    // Quadratregel, Angreifer am Zug: nur der sofortige Bauernzug gewinnt (vom Startfeld nur der Doppelschritt)
    sqAtt: (lo, hi, minDist) => ({
      strongToMove: true, target: 'promote',
      pre: (wk, bk, p) => r64(p) >= lo && r64(p) <= hi && farKing(wk, p) && cheb64(bk, p) >= 2
        && cheb64(bk, 56 + f64(p)) >= (minDist || 0),
      post: (pr, c) => {
        const wins = pr.moves.filter((m) => m.result === 'win');
        if (pr.result !== 'win' || wins.length !== 1 || fromSq(wins[0]) !== c.p || pr.dtc !== pawnMoves(c.p)) return false;
        if (r64(c.p) === 1 && toSq(wins[0]) - c.p !== 16) return false;
        return !inSquare(c.bk, toSq(wins[0]), false) && inSquare(c.bk, c.p, false);
      },
    }),
    // Der Bauer läuft mit Begleitung durch
    escort: () => ({
      strongToMove: true, target: 'promote',
      pre: (wk, bk, p) => (r64(p) === 4 || r64(p) === 5) && !rookPawn(p) && cheb64(wk, p) <= 2 && cheb64(bk, p) <= 3,
      post: (pr, c) => pr.result === 'win' && pr.dtc >= 2 && pr.dtc <= 4 && pr.best.some((u) => sq64(u.slice(0, 2)) === c.p)
        && pr.moves.some((m) => m.result !== 'win'),
    }),
    // König auf der sechsten Reihe vor dem Bauern
    sixth: () => ({
      strongToMove: true, target: 'promote',
      pre: (wk, bk, p) => r64(wk) === 5 && r64(p) === 4 && !rookPawn(p) && Math.abs(f64(wk) - f64(p)) <= 1
        && r64(bk) === 7 && Math.abs(f64(bk) - f64(p)) <= 1,
      post: (pr, c) => {
        const wins = pr.moves.filter((m) => m.result === 'win');
        return pr.result === 'win' && wins.length <= 2 && wins.every((m) => fromSq(m) === c.wk);
      },
    }),
    // Nur die Opposition gewinnt
    takeOpp: () => ({
      strongToMove: true, target: 'promote',
      pre: (wk, bk, p) => r64(p) >= 2 && r64(p) <= 4 && !rookPawn(p) && cheb64(wk, p) <= 2 && cheb64(bk, p) <= 4 && inFront(bk, p),
      post: (pr, c) => {
        const wins = pr.moves.filter((m) => m.result === 'win');
        return pr.result === 'win' && pr.dtc >= 5 && wins.length === 1 && fromSq(wins[0]) === c.wk
          && facing64(toSq(wins[0]), c.bk) && inFront(toSq(wins[0]), c.p);
      },
    }),
    // Bauer noch weit hinten: nur Königszüge gewinnen, der Bauernzug verdirbt es
    kingFirst: () => ({
      strongToMove: true, target: 'promote',
      pre: (wk, bk, p) => r64(p) >= 1 && r64(p) <= 2 && !rookPawn(p) && cheb64(wk, p) <= 2 && cheb64(bk, p) <= 5 && inFront(bk, p),
      post: (pr, c) => {
        const wins = pr.moves.filter((m) => m.result === 'win');
        return pr.result === 'win' && pr.dtc >= 9 && wins.length >= 1 && wins.length <= 2 && wins.every((m) => fromSq(m) === c.wk)
          && pr.moves.some((m) => fromSq(m) === c.p && m.result === 'draw');
      },
    }),
    onlyWin: () => ({
      strongToMove: true, target: 'promote',
      pre: (wk, bk, p) => cheb64(wk, p) <= 4 && cheb64(bk, p) <= 4 && r64(p) <= 4,
      post: (pr) => pr.result === 'win' && pr.dtc >= 8 && pr.moves.length >= 4 && pr.moves.filter((m) => m.result === 'win').length === 1,
    }),
    // Verteidigung: König vor dem Bauern, nur gerade zurück hält
    straightBack: () => ({
      strongToMove: false, target: 'draw',
      pre: (wk, bk, p) => (r64(p) === 4 || r64(p) === 5) && !rookPawn(p) && bk === p + 8 && cheb64(wk, p) <= 1,
      post: (pr, c) => {
        const draws = pr.moves.filter((m) => m.result === 'draw');
        return pr.result === 'draw' && draws.length === 1 && pr.moves.length >= 3 && toSq(draws[0]) === c.bk + 8;
      },
    }),
    holdOpp: () => ({
      strongToMove: false, target: 'draw',
      pre: (wk, bk, p) => r64(p) >= 2 && r64(p) <= 4 && !rookPawn(p) && cheb64(wk, p) <= 2 && cheb64(bk, p) <= 3 && inFront(bk, p),
      post: (pr, c) => {
        const draws = pr.moves.filter((m) => m.result === 'draw');
        return pr.result === 'draw' && draws.length === 1 && pr.moves.length >= 4 && toSq(draws[0]) !== c.p
          && facing64(toSq(draws[0]), c.wk) && f64(toSq(draws[0])) === f64(c.wk);
      },
    }),
    rookPawnHold: () => ({
      strongToMove: false, target: 'draw',
      pre: (wk, bk, p) => f64(p) === 0 && r64(p) >= 3 && cheb64(wk, p) <= 2 && cheb64(bk, 56) <= 4 && cheb64(bk, p) >= 2,
      post: (pr, c) => {
        const draws = pr.moves.filter((m) => m.result === 'draw');
        return pr.result === 'draw' && draws.length === 1 && pr.moves.length >= 3 && toSq(draws[0]) !== c.p;
      },
    }),
    runBack: () => ({
      strongToMove: false, target: 'draw',
      pre: (wk, bk, p) => r64(p) >= 1 && r64(p) <= 3 && !rookPawn(p) && cheb64(wk, p) <= 2 && cheb64(bk, p) >= 3 && cheb64(bk, p) <= 5,
      post: (pr, c) => {
        const draws = pr.moves.filter((m) => m.result === 'draw');
        return pr.result === 'draw' && draws.length === 1 && pr.moves.length >= 5 && toSq(draws[0]) !== c.p;
      },
    }),
    onlyDraw: () => ({
      strongToMove: false, target: 'draw',
      pre: (wk, bk, p) => cheb64(wk, p) <= 3 && cheb64(bk, p) <= 5 && cheb64(bk, p) >= 2,
      post: (pr, c) => {
        const draws = pr.moves.filter((m) => m.result === 'draw');
        return pr.result === 'draw' && draws.length === 1 && pr.moves.length >= 5 && toSq(draws[0]) !== c.p;
      },
    }),
  };

  /** Bekannte Lehrstellungen (Weiß hat den Bauern); sie werden über die Linien verschoben, gespiegelt und umgefärbt. */
  const CLASSICS = {
    pawn: [
      ['Kd6 Pe6 ke8 w', 'Kf6 Pe6 ke8 w', 'Kd7 Pe5 kf7 w'],
      ['Ke6 Pe5 ke8 w', 'Kd6 Pe5 ke8 w', 'Kf6 Pe5 ke8 w', 'Ke6 Pd5 kd8 w', 'Kd6 Pd5 kd8 w'],
      ['Kd4 Pe4 ke7 w', 'Kc5 Pd4 kd7 w', 'Ke4 Pd3 kd6 w'],
      ['Kd3 Pd2 kd6 w', 'Ke1 Pe2 ke8 w', 'Kd1 Pe2 kd8 w', 'Kd2 Pe2 ke7 w', 'Kd4 Pd2 kd6 w'],
      [],
    ],
    draw: [
      ['Ke5 Pe6 ke7 b', 'Kd5 Pe6 ke7 b', 'Kf5 Pe6 ke7 b'],
      ['Kd5 Pe5 ke7 b', 'Kd5 Pe4 ke7 b', 'Kd4 Pe4 ke6 b', 'Kf5 Pe4 ke7 b', 'Kd6 Pe6 ke8 b'],
      ['Kb6 Pa6 kb8 b', 'Kb6 Pa5 kc8 b', 'Ka7 Pa6 kc7 b', 'Kc5 Pa5 ke6 b'],
      [],
      [],
    ],
  };
  const PAWN_FAMILIES = {
    square: [
      () => FAMILIES.sqDef(3, 4), () => FAMILIES.sqAtt(2, 4), () => FAMILIES.sqDef(1, 1), () => FAMILIES.sqAtt(1, 1),
      (odd) => (odd ? FAMILIES.sqAtt(1, 2, 5) : FAMILIES.sqDef(1, 2, 5)),
    ],
    pawn: [FAMILIES.escort, FAMILIES.sixth, FAMILIES.takeOpp, FAMILIES.kingFirst, FAMILIES.onlyWin],
    draw: [FAMILIES.straightBack, FAMILIES.holdOpp, FAMILIES.rookPawnHold, FAMILIES.runBack, FAMILIES.onlyDraw],
  };

  function parseClassic(text) {
    const parts = text.split(' ');
    const c = { strongToMove: parts[parts.length - 1] === 'w' };
    for (const p of parts.slice(0, -1)) c[p[0] === 'K' ? 'wk' : p[0] === 'k' ? 'bk' : 'p'] = sq64(p.slice(1));
    return c;
  }
  const kpkList = (c) => [['K', c.wk], ['k', c.bk], ['P', c.p]];
  const kpkProbe = (c) => TB.probe(new C.Position(fenOf(kpkList(c), c.strongToMove, false, false)));
  /** Kennzeichen einer Lehrstellung: Ergebnis und welche Züge es halten (als Verschiebung, damit Varianten vergleichbar sind). */
  function signature(c) {
    if (TB.value('KPK', c.strongToMove, c.wk, c.bk, c.p) === TB.ILLEGAL) return null;
    const pr = kpkProbe(c);
    if (!pr || !pr.moves.length) return null;
    const keep = pr.moves.filter((m) => m.result === pr.result).map((m) => (fromSq(m) === c.p ? 'P' : 'K') + (toSq(m) - fromSq(m))).sort().join(',');
    return pr.result + '|' + keep + '|' + pr.moves.length;
  }
  /** Alle seitlichen Verschiebungen einer Lehrstellung, die genau dasselbe Bild ergeben. */
  function shifts(c) {
    const want = signature(c), out = [];
    for (let d = -7; d <= 7; d++) {
      const fs = [f64(c.wk) + d, f64(c.bk) + d, f64(c.p) + d];
      if (fs.some((f) => f < 0 || f > 7)) continue;
      const v = { wk: c.wk + d, bk: c.bk + d, p: c.p + d, strongToMove: c.strongToMove };
      if (rookPawn(v.p) !== rookPawn(c.p)) continue;
      if (signature(v) === want) out.push(v);
    }
    return out;
  }

  /** Stellung einer Familie ziehen: zufällige Kandidaten, bis Vorprüfung und genaue Prüfung passen. */
  function sample(fam, rng) {
    for (let i = 0; i < 400000; i++) {
      const p = 8 + ((rng() * 48) | 0), wk = (rng() * 64) | 0, bk = (rng() * 64) | 0;
      if (wk === bk || wk === p || bk === p || !fam.pre(wk, bk, p)) continue;
      const v = TB.value('KPK', fam.strongToMove, wk, bk, p);
      if (v === TB.ILLEGAL) continue;
      const c = { wk, bk, p, strongToMove: fam.strongToMove };
      const pr = kpkProbe(c);
      if (pr && pr.moves.length && fam.post(pr, c)) return { c, pr };
    }
    return null;
  }

  function genPawn(lesson, step, rng) {
    const fam = PAWN_FAMILIES[lesson.id][step](rng() < 0.5);
    const classics = (CLASSICS[lesson.id] || [])[step] || [];
    let got = null;
    if (classics.length && rng() < 0.5) {
      const variants = shifts(parseClassic(pick(rng, classics)));
      if (variants.length) { const c = pick(rng, variants); got = { c, pr: kpkProbe(c) }; }
    }
    if (!got) got = sample(fam, rng);
    if (!got && classics.length) { const c = parseClassic(classics[0]); got = { c, pr: kpkProbe(c) }; }
    if (!got) return null;
    return { list: kpkList(got.c), strongToMove: got.c.strongToMove, target: fam.target, optimal: got.pr.result === 'win' ? got.pr.dtc : null, p: got.c.p };
  }

  const TASKS = {
    mate: T('Setze matt. Du hast {budget} Züge Zeit – es geht in {optimal}.', 'Deliver checkmate. You have {budget} moves – it can be done in {optimal}.'),
    promote: T('Bring den Bauern sicher zur Umwandlung. Du hast {budget} Züge Zeit – es geht in {optimal}.', 'Promote the pawn safely. You have {budget} moves – it can be done in {optimal}.'),
    run: T('Du bist am Zug. Läuft der Bauer durch? Bring ihn zur Umwandlung.', 'It is your move. Does the pawn run through? Promote it.'),
    catch: T('Du bist am Zug. Hol den Bauern ein, bevor er sich umwandelt.', 'It is your move. Catch the pawn before it promotes.'),
    draw: T('Halte remis: Überstehe {budget} Züge, ohne dass der Bauer durchkommt.', 'Hold the draw: survive {budget} moves without letting the pawn through.'),
  };

  /**
   * Neue Aufgabe: start('queen', 7) oder start('queen', 7, { step: 2 }). Ohne step bestimmt der Startwert die Stufe.
   * Ergebnis: { v, lesson, step, seed, kind, fen, userSide (0 Weiß, 1 Schwarz), role, target, optimal, budget, task }.
   */
  function start(lessonId, seed, opts) {
    const lesson = BY_ID[lessonId];
    if (!lesson) return null;
    seed = int(Number(seed), 0, 0x7fffffff, 0);
    const n = lesson.steps.length;
    const step = opts && Number.isFinite(opts.step) ? int(opts.step, 0, n - 1, 0) : seed % n;
    const rng = rngOf(seed * 31 + step * 7 + LESSONS.indexOf(lesson) * 1009);
    let fen, target = lesson.target, optimal = null, role = 'attack', budget;
    if (lesson.kind === 'KPK') {
      const g = genPawn(lesson, step, rng);
      const mirror = rng() < 0.5, flip = step > 0 && rng() < 0.4;
      fen = fenOf(g.list, g.strongToMove, mirror, flip);
      target = g.target; optimal = g.optimal; role = g.strongToMove ? 'attack' : 'defend';
      budget = target === 'promote' ? Math.min(45, 2 * optimal + 6) : target === 'catch' ? pawnMoves(g.p) + 5 : step >= 3 ? 12 : 10;
    } else {
      let g;
      if (lesson.kind === 'KRRK') g = genLadder(step, rng, opts && opts.maxMs);
      else {
        const [lo, hi] = MATE_STEPS[lesson.id][step];
        g = genMate(lesson.kind, lo, hi, rng) || { list: [['K', 20], ['k', 60], [lesson.kind === 'KQK' ? 'Q' : 'R', 9]], optimal: lesson.kind === 'KQK' ? 4 : 7 };
        const k = (rng() * 8) | 0;
        g.list = g.list.map(([ch, s]) => [ch, sym(s, k)]);
      }
      const flip = step > 1 && rng() < 0.3;
      fen = flip ? fenOf(g.list.map(([ch, s]) => [ch, s ^ 56]), true, false, true) : fenOf(g.list, true, false, false);
      optimal = g.optimal;
      budget = Math.min(45, 2 * optimal + 8);
    }
    const userSide = fen.split(' ')[1] === 'w' ? WHITE : BLACK;
    const taskKey = lesson.id === 'square' && target === 'promote' ? 'run' : target;
    return {
      v: 1, lesson: lesson.id, step, seed, kind: lesson.kind, fen, userSide, role, target, optimal, budget,
      label: lesson.steps[step], task: T(TASKS[taskKey].de, TASKS[taskKey].en, { budget, optimal }),
    };
  }

  // ---------- Treppenmatt: der Schachcomputer rechnet ----------

  const LADDER_MS = 1200, LADDER_DEPTH = 14, LADDER_FRESH_DEPTH = 9;
  const mateCache = new Map();
  /**
   * Mattsuche des Schachcomputers: { mate, move, pv }. mate = Züge bis zum Matt aus Sicht der Seite mit den Türmen
   * (null, wenn in der Rechenzeit kein Matt gefunden wurde). Ergebnisse werden je Stellung gemerkt.
   * Der Abstand ist eine obere Schranke: Die Suche hört beim ersten gefundenen Matt auf, das ist meist, aber nicht
   * immer das kürzeste. Mit fresh wird ohne Merkliste und mit leeren Tabellen des Schachcomputers gerechnet.
   */
  function mateInfo(pos, ms, fresh) {
    const key = pos.key();
    const hit = fresh ? null : mateCache.get(key);
    if (hit) return hit;
    const E = SC.Engine;
    if (!E) return { mate: null, move: null, pv: [] };
    if (fresh && E.clearTables) E.clearTables();
    // frisch: bis zu einer festen Tiefe statt nach der Uhr – so hängt das Ergebnis nicht vom Tempo des Geräts ab
    const r = fresh
      ? E.search(pos, { depth: LADDER_FRESH_DEPTH, minDepth: LADDER_FRESH_DEPTH, timeMs: LADDER_MS, maxMs: 8000 })
      : E.search(pos, { depth: LADDER_DEPTH, timeMs: Math.min(LADDER_MS, ms || LADDER_MS) });
    const out = { mate: null, move: r.move ? pos.uci(r.move) : null, pv: [] };
    if (Math.abs(r.score) > E.MATE_BOUND) out.mate = (E.MATE - Math.abs(r.score) + 1) >> 1;
    let made = 0;
    for (const m of r.pv || []) {
      if (!m || pos.legal().indexOf(m) < 0) break;
      out.pv.push(pos.uci(m)); pos.make(m); made++;
      // die Fortsetzung gleich mit merken: spart die nächste Suche
      if (out.mate !== null && made < r.pv.length && !mateCache.has(pos.key())) {
        const left = out.mate - (made >> 1) - (made & 1 ? (r.score > 0 ? 1 : 0) : 0);
        const next = r.pv[made];
        if (left > 0 && next && pos.legal().indexOf(next) >= 0) remember(pos.key(), { mate: left, move: pos.uci(next), pv: [] });
      }
    }
    while (made--) pos.unmake();
    remember(key, out);
    return out;
  }
  function remember(key, value) {
    if (mateCache.size > 4000) mateCache.clear();
    mateCache.set(key, value);
  }

  // ---------- Urteil über einen Zug ----------

  const QUALITY = ['best', 'good', 'slow', 'mistake', 'blunder'];
  const verdict = (quality, pattern, text, extra) => Object.assign({
    quality, pattern, text, lost: null, dtmBefore: null, dtmAfter: null, result: null, best: [], better: null,
  }, extra);

  const TX = {
    mate: T('Matt! {Kn} steht im Schach und hat kein Feld mehr.', 'Checkmate! {Kn} is in check and has no square left.'),
    stalemate: T(
      'Patt! {Kn} hat kein Feld mehr und steht nicht im Schach – das ist nur remis. Lass ihm immer ein Feld, solange du kein Schach gibst.',
      'Stalemate! {Kn} has no square left and is not in check – that is only a draw. Always leave it a square as long as you are not giving check.'),
    hungPiece: T(
      '{Pn} steht ungedeckt neben {kd}: Er schlägt, und mit dem König allein kannst du nicht mehr gewinnen. Halte Abstand oder decke {pa} mit deinem König.',
      '{Pn} stands undefended next to {kd}: it captures, and with the king alone you can no longer win. Keep your distance or defend {pa} with your king.'),
    hungRook: T(
      'Der Turm auf {sq} steht ungedeckt neben {kd} und geht verloren. Türme wirken aus der Ferne – halte Abstand.',
      'The rook on {sq} stands undefended next to {kd} and is lost. Rooks work from a distance – keep away.'),
    knight: T(
      'Die Dame im Springerabstand hält den Kasten klein: {Kn} hat nur noch {n} Felder und kann die Dame nicht angreifen.',
      'The queen a knight’s move away keeps the box small: {kn} has only {n} squares left and cannot attack the queen.'),
    knight1: T(
      'Die Dame im Springerabstand hält den Kasten klein: {Kn} hat nur noch ein Feld und kann die Dame nicht angreifen.',
      'The queen a knight’s move away keeps the box small: {kn} has only one square left and cannot attack the queen.'),
    boxShrunk: T('Der Kasten wird kleiner: {Kn} hat nur noch {n} Felder (vorher {b}).', 'The box is getting smaller: {kn} has only {n} squares left (before: {b}).'),
    boxShrunk1: T('Der Kasten wird kleiner: {Kn} hat nur noch ein Feld (vorher {b}).', 'The box is getting smaller: {kn} has only one square left (before: {b}).'),
    kingApproach: T(
      'Richtig: {Pn} hält den Kasten zu, und dein König rückt näher. Ohne ihn gibt es kein Matt.',
      'Right: {pn} keeps the box closed while your king comes closer. Without it there is no checkmate.'),
    rookDodge: T(
      'Der Turm weicht {kd} aus und hält aus der Ferne den Kasten zu.',
      'The rook steps away from {kd} and keeps the box closed from a distance.'),
    oppCheck: T(
      'Die Könige stehen sich gegenüber, der Turm gibt Schach: {Kn} muss zurückweichen.',
      'The kings face each other and the rook gives check: {kn} has to step back.'),
    waiting: T(
      'Wartezug! Der Turm bleibt auf seiner Linie und hält den Kasten zu – jetzt muss {kn} ziehen und seine Lage selbst verschlechtern.',
      'A waiting move! The rook stays on its line and keeps the box closed – now {kn} has to move and make its own position worse.'),
    boxReleased: T(
      'Du hast den Kasten geöffnet: {Kn} hat wieder {n} Felder (vorher {b}). Das Matt ist noch da, dauert aber länger. Enger blieb es mit {m}.',
      'You have opened the box: {kn} has {n} squares again (before: {b}). The mate is still there but takes longer. {m} kept it tighter.'),
    checkUseless: T(
      'Schach allein bringt nichts: {Kn} läuft einfach weg. Nimm ihm lieber Felder weg – zum Beispiel mit {m}.',
      'A check on its own achieves nothing: {kn} simply walks away. Take squares away from it instead – for example with {m}.'),
    best: T('Bester Zug: Matt in {n}.', 'Best move: mate in {n}.'),
    best1: T('Bester Zug: Jetzt ist es Matt im nächsten Zug.', 'Best move: now it is mate next move.'),
    good: T('Gut, das Matt bleibt. Einen Zug schneller ging es mit {m}.', 'Good, the mate is still there. {m} was one move faster.'),
    faster: T('Einen Zug schneller ging es mit {m}.', '{m} was one move faster.'),
    missedMate: T('Du hast ein Matt in einem Zug ausgelassen: {m}.', 'You missed a mate in one: {m}.'),
    slow: T('Das dauert länger: Matt erst in {n} Zügen statt in {b}. Schneller war {m}.', 'That takes longer: mate in {n} moves instead of {b}. {m} was faster.'),
    kingWalk: T('Die Türme schaffen das allein – dein König muss nicht helfen. Schneller war {m}.', 'The rooks can do this on their own – your king does not have to help. {m} was faster.'),
    ladderCheck: T(
      'Eine Stufe der Treppe: Ein Turm sperrt die {line}, der andere gibt daneben Schach – {kn} muss weiter zum Rand.',
      'One step of the ladder: one rook cuts off the {line}, the other gives check next to it – {kn} has to move closer to the edge.'),
    swing: T(
      'Gut ausgewichen: Der Turm bleibt auf seiner {line}, aber {kn} kann ihn jetzt nicht mehr angreifen.',
      'Well dodged: the rook stays on its {line}, but {kn} can no longer attack it.'),
    barrier: T('Der Turm sperrt ab: {Kn} hat nur noch {n} Felder.', 'The rook cuts the king off: {kn} has only {n} squares left.'),
    ladderGood: T('Gut, das Matt bleibt in Reichweite.', 'Good, the mate stays within reach.'),
    ladderBest: T('Stark: Matt in {n}.', 'Strong: mate in {n}.'),
    ladderSlow: T('Das dauert länger als nötig. Schneller war {m}.', 'That takes longer than necessary. {m} was faster.'),
    ladderBroken: T(
      'Die Treppe ist auseinandergefallen: {Kn} kommt zurück in die Brettmitte. Stell die Türme wieder auf zwei benachbarte Reihen oder Linien – zum Beispiel mit {m}.',
      'The ladder has fallen apart: {kn} gets back to the middle of the board. Put the rooks on two neighboring ranks or files again – for example with {m}.'),
    // König und Bauer – Angreifer
    promoted: T('Umwandlung! Mit der Dame setzt du jetzt matt – das kannst du schon.', 'Promotion! With the queen you now deliver mate – you already know how.'),
    promotedRook: T('Der Turm gewinnt auch. Mit der Dame geht das Matt aber schneller.', 'The rook wins too. With the queen, however, the mate is faster.'),
    promotedRookOnly: T('Sehr gut gesehen: Die Dame hätte patt gesetzt, der Turm gewinnt.', 'Very well spotted: the queen would have been stalemate, the rook wins.'),
    minorPromo: T(
      'Mit Läufer oder Springer allein kann man nicht mattsetzen – das ist remis. Wandle in eine Dame um.',
      'A bishop or a knight alone cannot checkmate – that is a draw. Promote to a queen.'),
    promoStalemate: T(
      'Patt! Nach der Umwandlung hat {kn} kein Feld mehr und steht nicht im Schach. Richtig war {m}.',
      'Stalemate! After the promotion {kn} has no square left and is not in check. {m} was correct.'),
    promoHung: T(
      'Die neue Figur steht ungedeckt neben {kd} und wird sofort geschlagen. Erst muss dein König das Umwandlungsfeld decken – richtig war {m}.',
      'The new piece stands undefended next to {kd} and is captured at once. Your king has to cover the promotion square first – {m} was correct.'),
    pawnHung: T(
      'Der Bauer steht ungedeckt neben {kd} und geht verloren. Dein König muss bei seinem Bauern bleiben – richtig war {m}.',
      'The pawn stands undefended next to {kd} and is lost. Your king has to stay with its pawn – {m} was correct.'),
    run: T('Lauf! {Kn} steht außerhalb des Quadrats und holt den Bauern nicht mehr ein.', 'Run! {Kn} is outside the square and can no longer catch the pawn.'),
    runDouble: T(
      'Der Doppelschritt entscheidet: Jetzt steht {kn} außerhalb des Quadrats und kommt zu spät.',
      'The double step decides: now {kn} is outside the square and arrives too late.'),
    squareEntered: T(
      'Zu langsam: Jetzt tritt {kn} ins Quadrat des Bauern und holt ihn ein. Der Bauer musste sofort laufen – {m}.',
      'Too slow: now {kn} steps into the square of the pawn and catches it. The pawn had to run at once – {m}.'),
    singleStep: T(
      'Ein Feld zu wenig: Nach dem einfachen Schritt steht {kn} im Quadrat. Vom Startfeld gewinnt nur der Doppelschritt {m}.',
      'One square too few: after the single step {kn} is inside the square. From the starting square only the double step {m} wins.'),
    opposition: T(
      'Opposition! Die Könige stehen sich gegenüber, und {kn} ist am Zug – er muss zur Seite und gibt deinem König den Weg frei.',
      'Opposition! The kings face each other and {kn} is to move – it has to step aside and clear the way for your king.'),
    keySquare: T(
      'Dein König steht auf einem Schlüsselfeld vor dem Bauern: Von hier aus bringst du den Bauern sicher durch.',
      'Your king stands on a key square in front of the pawn: from here you bring the pawn home safely.'),
    kingFirst: T('Richtig: erst der König, dann der Bauer. Dein König geht voran und macht den Weg frei.', 'Right: king first, then the pawn. Your king leads the way and clears the path.'),
    tempo: T(
      'Der Bauernzug ist hier ein Wartezug: Jetzt stehen sich die Könige gegenüber, und {kn} muss ziehen.',
      'The pawn move is a waiting move here: now the kings face each other and {kn} has to move.'),
    noCheck: T(
      'Der Bauer erreicht die vorletzte Reihe ohne Schach – so kommt er durch.',
      'The pawn reaches the next-to-last rank without giving check – that is how it gets through.'),
    pawnGood: T('Richtig: Der Bauer kommt durch, Umwandlung in {n} Zügen.', 'Right: the pawn gets through, promotion in {n} moves.'),
    pawnGood1: T('Richtig: Im nächsten Zug wandelt sich der Bauer um.', 'Right: the pawn promotes next move.'),
    pawnSlow: T('Das gewinnt noch, dauert aber länger. Schneller war {m}.', 'That still wins but takes longer. {m} was faster.'),
    pawnAlso: T('Das gewinnt auch. Schneller ging es mit {m}.', 'That wins too. {m} was faster.'),
    pawnFaster: T('Schneller ging es mit {m}.', '{m} was faster.'),
    pawnEarly: T(
      'Zu früh! Jetzt kommt dein König nicht mehr vor den Bauern, und {kn} hält remis. Erst der König, dann der Bauer – richtig war {m}.',
      'Too early! Now your king can no longer get in front of the pawn, and {kn} holds the draw. King first, then the pawn – {m} was correct.'),
    oppLostAtt: T(
      'Du hast die Opposition aufgegeben: Jetzt stellt sich {kn} deinem König in den Weg, und der kommt nicht mehr vor den Bauern. Richtig war {m}.',
      'You have given up the opposition: now {kn} blocks your king, and it can no longer get in front of the pawn. {m} was correct.'),
    kingBehind: T(
      'Dein König gehört vor den Bauern, nicht daneben oder dahinter – so hält {kn} remis. Richtig war {m}.',
      'Your king belongs in front of the pawn, not beside or behind it – this way {kn} holds the draw. {m} was correct.'),
    winThrown: T('Damit ist der Gewinn weg: {Kn} hält jetzt remis. Richtig war {m}.', 'That throws away the win: {kn} now holds the draw. {m} was correct.'),
    // König gegen König und Bauer – Verteidiger
    pawnCaptured: T('Der Bauer ist weg – remis!', 'The pawn is gone – a draw!'),
    stalemateDraw: T('Patt: {Kn} hat keinen Zug mehr. Remis!', 'Stalemate: {kn} has no move left. A draw!'),
    squareKept: T('Richtig: Dein König steht im Quadrat des Bauern – du holst ihn ein.', 'Right: your king is inside the square of the pawn – you will catch it.'),
    squareLeft: T(
      'Du hast das Quadrat verlassen: Der Bauer läuft durch, dein König kommt einen Zug zu spät. Richtig war {m}.',
      'You have left the square: the pawn runs through and your king arrives one move too late. {m} was correct.'),
    squareMissed: T(
      'Dein König steht nicht im Quadrat: Der Bauer läuft durch, du kommst einen Zug zu spät. Richtig war {m}.',
      'Your king is not inside the square: the pawn runs through and you arrive one move too late. {m} was correct.'),
    corner: T(
      'In die Ecke! Beim Randbauern kann dich dort niemand vertreiben: Am Ende bist du patt, oder der Bauer geht verloren.',
      'Into the corner! Against a rook pawn nobody can drive you out of there: in the end you are stalemated or the pawn is lost.'),
    edgeTrap: T(
      'Du sperrst {ka} am Rand ein: Vor seinem eigenen Bauern kommt er nicht mehr heraus – remis.',
      'You lock {ka} in on the edge: in front of its own pawn it cannot get out any more – a draw.'),
    oppositionDef: T(
      'Opposition! Du stehst {kd} direkt gegenüber, und er ist am Zug: An dir kommt er nicht vorbei.',
      'Opposition! You face {ka} directly and it is to move: it cannot get past you.'),
    straightBack: T(
      'Gerade zurück – genau richtig. So kannst du im nächsten Zug die Opposition nehmen, egal wohin {kn} geht.',
      'Straight back – exactly right. This way you can take the opposition next move, wherever {kn} goes.'),
    blockade: T('Dein König steht vor dem Bauern: Da kommt der Bauer nicht vorbei.', 'Your king stands in front of the pawn: the pawn cannot get past.'),
    holds: T('Richtig, das hält remis.', 'Right, that holds the draw.'),
    holdsOnly: T('Richtig – das war der einzige Zug, der remis hält.', 'Right – that was the only move that holds the draw.'),
    oppLostDef: T(
      'Du hast die Opposition aufgegeben: Jetzt muss dein König weichen, und der Bauer kommt durch. Richtig war {m}.',
      'You have given up the opposition: now your king has to give way and the pawn gets through. {m} was correct.'),
    sideways: T(
      'Zur Seite zurück verliert: Jetzt bekommt {kn} die Opposition und führt den Bauern durch. Geh gerade zurück – {m}.',
      'Retreating to the side loses: now {kn} gets the opposition and escorts the pawn through. Go straight back – {m}.'),
    drawLost: T(
      'Das verliert: Jetzt bringt {kn} den Bauern durch. Richtig war {m}.',
      'That loses: now {kn} gets the pawn through. {m} was correct.'),
    alreadyDrawn: T('Die Stellung ist nur noch remis – der Gewinn ist schon vergeben.', 'The position is only a draw now – the win has already been given away.'),
    alreadyLost: T('Die Stellung ist nicht mehr zu halten.', 'The position can no longer be held.'),
    unknown: T('Zug gespielt.', 'Move played.'),
  };
  const tx = (key, V, more) => T(TX[key].de, TX[key].en, Object.assign({}, V, more));

  const PRIORITY = {
    mate: 100, promoted: 100, 'pawn-captured': 100, 'stalemate-draw': 95, run: 90, 'square-kept': 90, 'ladder-check': 70,
    'knight-distance': 62, opposition: 60, 'opposition-check': 58, corner: 57, 'edge-trap': 56, 'key-square': 55, swing: 54,
    'straight-back': 52, 'box-shrunk': 50, barrier: 50, 'king-first': 48, tempo: 47, waiting: 45, 'no-check': 44, blockade: 42,
    'king-approach': 40,
  };

  /** Unter gleich guten Zügen den, der die Methode am deutlichsten zeigt (für Tipps und „besser war …“). */
  function preferBest(ex, pos, pr) {
    if (!pr || !pr.best.length) return null;
    if (pr.best.length === 1) return pr.best[0];
    let top = pr.best[0], score = -1;
    for (const u of pr.best) {
      const v = judgeTable(ex, pos, pos.moveFromUci(u), pr, true);
      const s = (v && PRIORITY[v.pattern]) || 10;
      if (s > score) { score = s; top = u; }
    }
    return top;
  }
  const sanOf = (pr, uci) => { const e = pr.moves.find((m) => m.uci === uci); return e ? { san: e.san } : { san: uci }; };

  /** Dame oder Turm gegen König, der Lernende setzt matt. */
  function judgeMate(ex, pos, m, pr, noRef) {
    const us = pos.side, them = us ^ 1, uci = pos.uci(m);
    const entry = pr.moves.find((e) => e.uci === uci);
    const queen = pr.kind === 'KQK';
    const V = vocab(us, queen ? QUEEN : ROOK);
    const mover = C.mPiece(m) & 7, from = C.mFrom(m), to = C.mTo(m);
    const boxB = box(pos, them);
    pos.make(m);
    const legal2 = pos.legal(), check = pos.inCheck();
    const isMate = !legal2.length && check, stale = !legal2.length && !check;
    const hung = legal2.some((x) => C.mCap(x));
    const boxA = box(pos, them);
    const ek = pos.king[them], ok = pos.king[us];
    const pc = material(pos)[us][0];
    const oppo = facing(ok, ek);
    pos.unmake();
    const base = { dtmBefore: pr.dtm, dtmAfter: entry.result === 'win' ? entry.dtm - 1 : null, result: entry.result, best: pr.best.slice() };
    if (isMate) return verdict('best', 'mate', tx('mate', V), base);
    const ref = noRef ? null : preferBest(ex, pos, pr);
    const more = { n: boxA, b: boxB, m: ref ? sanOf(pr, ref) : null };
    if (ref && ref !== uci) base.better = ref;
    if (stale) return verdict('blunder', 'stalemate', tx('stalemate', V), Object.assign(base, { lost: 'stalemate' }));
    if (hung || entry.result !== 'win') return verdict('blunder', 'hung', tx('hungPiece', V), Object.assign(base, { lost: 'piece' }));
    const extra = entry.dtm - pr.dtm;
    const left = entry.dtm - 1;
    let quality = extra <= 0 ? 'best' : extra <= 1 ? 'good' : extra <= 4 ? 'slow' : 'mistake';
    if (pr.dtm === 1) return verdict(extra > 2 ? 'mistake' : 'slow', 'missed-mate', tx('missedMate', V, more), base);
    const fine = quality === 'best' || quality === 'good';
    const tail = quality === 'good' && ref ? tx('faster', V, more) : null;
    const closer = cheb(ok, ek) < cheb(from, ek);
    if (mover !== KING) {
      if (boxA > boxB && extra >= 2) {
        if (quality === 'good') quality = 'slow';
        return verdict(quality, 'box-released', tx('boxReleased', V, more), base);
      }
      if (!queen && check && oppo && fine && boxA < boxB) return verdict(quality, 'opposition-check', join(tx('oppCheck', V, more), tail), base);
      if (queen && fine && knightApart(pc.sq, ek) && boxA <= boxB && boxA >= 1) {
        return verdict(quality, 'knight-distance', join(tx(boxA === 1 ? 'knight1' : 'knight', V, more), tail), base);
      }
      if (fine && boxA < boxB && boxA >= 1) return verdict(quality, 'box-shrunk', join(tx(boxA === 1 ? 'boxShrunk1' : 'boxShrunk', V, more), tail), base);
      if (!queen && fine && !check && boxA <= boxB && cheb(ek, from) <= 1 && cheb(ek, to) > 1) {
        return verdict(quality, 'swing', join(tx('rookDodge', V, more), tail), base);
      }
      // Wartezug: Kein Königszug und kein engerer Kasten ist genauso gut – es geht nur darum, das Zugrecht abzugeben
      if (!queen && quality === 'best' && !check && boxA === boxB && (fileOf(from) === fileOf(to) || rankOf(from) === rankOf(to))
        && pr.best.every((u) => pos.board[C.sqFromName(u.slice(0, 2))] === (ROOK | (us << 3)))) {
        return verdict(quality, 'waiting', tx('waiting', V, more), base);
      }
      if (check && !fine && ref) return verdict(quality, 'check-useless', tx('checkUseless', V, more), base);
    } else if (fine && closer) {
      return verdict(quality, 'king-approach', join(tx('kingApproach', V, more), tail), base);
    }
    if (quality === 'best') return verdict('best', 'best', left <= 1 ? tx('best1', V) : tx('best', V, { n: left }), base);
    if (quality === 'good') return verdict('good', 'good', ref ? tx('good', V, more) : tx('ladderGood', V), base);
    return verdict(quality, 'slow', tx('slow', V, { n: left, b: Math.max(1, pr.dtm - 1), m: more.m }), base);
  }

  /** König und Bauer gegen König, der Lernende hat den Bauern. */
  function judgePawnAttack(ex, pos, m, pr, noRef) {
    const us = pos.side, them = us ^ 1, uci = pos.uci(m);
    const entry = pr.moves.find((e) => e.uci === uci);
    const V = vocab(us, PAWN);
    const v0 = view(pos);
    const mover = C.mPiece(m) & 7, promo = C.mPromo(m);
    const to = v0.norm(C.mTo(m)), from = v0.norm(C.mFrom(m));
    pos.make(m);
    const legal2 = pos.legal(), check = pos.inCheck();
    const stale = !legal2.length && !check;
    const hung = legal2.some((x) => C.mCap(x));
    pos.unmake();
    const wk = mover === KING ? to : v0.wk, p = mover === PAWN && !promo ? to : v0.x, bk = v0.bk;
    const base = { dtmBefore: pr.dtc, dtmAfter: entry.result === 'win' ? entry.dtc - 1 : null, result: entry.result, best: pr.best.slice() };
    if (pr.result !== 'win') return verdict('good', 'drawn', tx('alreadyDrawn', V), base);
    const ref = noRef ? null : preferBest(ex, pos, pr);
    const more = { m: ref ? sanOf(pr, ref) : null };
    if (ref && ref !== uci) base.better = ref;
    const wins = pr.moves.filter((e) => e.result === 'win');
    const square = ex && ex.lesson === 'square';

    if (entry.result === 'win') {
      const extra = entry.dtc - pr.dtc, left = entry.dtc - 1;
      const quality = extra <= 0 ? 'best' : extra <= 1 ? 'good' : 'slow';
      if (promo) {
        if (promo === QUEEN) return verdict('best', 'promoted', tx('promoted', V), base);
        const queenWins = wins.some((e) => e.uci === uci.slice(0, 4) + 'q');
        return verdict(queenWins ? 'good' : 'best', 'promoted', tx(queenWins ? 'promotedRook' : 'promotedRookOnly', V), base);
      }
      if (quality === 'slow') return verdict('slow', 'slow', tx('pawnSlow', V, more), base);
      const tail = quality === 'good' && ref && ref !== uci ? tx('pawnFaster', V, more) : null;
      if (mover === PAWN) {
        if (square && !inSquare(bk, p, false) && wins.length === 1) {
          return verdict(quality, 'run', tx(to - from === 16 ? 'runDouble' : 'run', V), base);
        }
        if (opposed(wk, bk, p) && inFront(wk, p) && wins.length === 1) return verdict(quality, 'tempo', tx('tempo', V), base);
        if (r64(p) === 6 && !check && cheb64(bk, p + 8) <= 1) return verdict(quality, 'no-check', join(tx('noCheck', V), tail), base);
        if (square && !inSquare(bk, p, false)) return verdict(quality, 'run', join(tx('run', V), tail), base);
      } else {
        if (opposed(wk, bk, p) && inFront(wk, p)) return verdict(quality, 'opposition', join(tx('opposition', V), tail), base);
        const keys = keySquares64(p);
        if (keys.indexOf(wk) >= 0 && keys.indexOf(v0.wk) < 0 && cheb64(wk, p) <= 2) return verdict(quality, 'key-square', join(tx('keySquare', V), tail), base);
        if (r64(wk) > r64(v0.wk) && inFront(wk, p) && Math.abs(f64(wk) - f64(p)) <= 2) return verdict(quality, 'king-first', join(tx('kingFirst', V), tail), base);
      }
      if (tail) return verdict(quality, quality, tx('pawnAlso', V, more), base);
      return verdict(quality, quality, left <= 1 ? tx('pawnGood1', V) : tx('pawnGood', V, { n: left }), base);
    }

    // der Gewinn ist weg
    const lostAs = (pattern, key, lost) => verdict('blunder', pattern, tx(key, V, more), Object.assign(base, { lost }));
    if (promo && promo !== QUEEN && promo !== ROOK) return lostAs('underpromotion', 'minorPromo', 'win-thrown');
    if (stale) return promo ? lostAs('stalemate', 'promoStalemate', 'stalemate') : verdict('blunder', 'stalemate', tx('stalemate', V), Object.assign(base, { lost: 'stalemate' }));
    if (promo && hung) return lostAs('hung', 'promoHung', 'piece');
    if (hung) return lostAs('hung', 'pawnHung', 'piece');
    if (square && wins.every((e) => v0.norm(C.sqFromName(e.uci.slice(0, 2))) === v0.x)) {
      if (mover === PAWN) return lostAs('square-entered', 'singleStep', 'win-thrown');
      return lostAs('square-entered', 'squareEntered', 'win-thrown');
    }
    const kingWins = wins.filter((e) => v0.norm(C.sqFromName(e.uci.slice(0, 2))) === v0.wk).map((e) => v0.norm(C.sqFromName(e.uci.slice(2, 4))));
    if (mover === PAWN && kingWins.length === wins.length) return lostAs('pawn-too-early', 'pawnEarly', 'win-thrown');
    if (mover === KING) {
      if (kingWins.some((s) => opposed(s, bk, p)) && !opposed(wk, bk, p)) return lostAs('opposition-lost', 'oppLostAtt', 'win-thrown');
      if (!inFront(wk, p) && kingWins.some((s) => inFront(s, p))) return lostAs('king-behind', 'kingBehind', 'win-thrown');
    }
    return lostAs('win-thrown', 'winThrown', 'win-thrown');
  }

  /** König gegen König und Bauer, der Lernende verteidigt. */
  function judgePawnDefend(ex, pos, m, pr, noRef) {
    const us = pos.side, uci = pos.uci(m);
    const entry = pr.moves.find((e) => e.uci === uci);
    const V = vocab(us, PAWN);
    const v0 = view(pos);
    const to = v0.norm(C.mTo(m)), wk = v0.wk, p = v0.x, bk0 = v0.bk;
    pos.make(m);
    const legal2 = pos.legal(), stale = !legal2.length && !pos.inCheck();
    pos.unmake();
    const base = { dtmBefore: pr.result === 'loss' ? pr.dtc : null, dtmAfter: entry.result === 'loss' ? entry.dtc : null, result: entry.result, best: pr.best.slice() };
    if (pr.result === 'loss') return verdict(pr.best.indexOf(uci) >= 0 ? 'good' : 'slow', 'lost', tx('alreadyLost', V), base);
    const ref = noRef ? null : preferBest(ex, pos, pr);
    const more = { m: ref ? sanOf(pr, ref) : null };
    if (ref && ref !== uci) base.better = ref;
    const draws = pr.moves.filter((e) => e.result === 'draw');
    const drawTo = draws.map((e) => v0.norm(C.sqFromName(e.uci.slice(2, 4))));
    const square = ex && ex.lesson === 'square';
    const edge = rookPawn(p), corner = 56 + f64(p);

    if (entry.result === 'draw') {
      const as = (pattern, key) => verdict('best', pattern, tx(key, V, more), base);
      if (C.mCap(m)) return as('pawn-captured', 'pawnCaptured');
      if (stale) return as('stalemate-draw', 'stalemateDraw');
      if (square && inSquare(to, p, true) && draws.length < pr.moves.length) return as('square-kept', 'squareKept');
      if (edge && cheb64(to, corner) <= 1 && cheb64(bk0, corner) > cheb64(to, corner)) return as('corner', 'corner');
      if (edge && f64(wk) === f64(p) && inFront(wk, p) && Math.abs(f64(to) - f64(p)) === 2 && r64(to) >= r64(wk)) return as('edge-trap', 'edgeTrap');
      if (opposed(wk, to, p) && draws.length <= 2) return as('opposition', 'oppositionDef');
      if (!edge && f64(to) === f64(p) && f64(bk0) === f64(p) && to === bk0 + 8 && draws.length === 1) return as('straight-back', 'straightBack');
      if (to === p + 8) return as('blockade', 'blockade');
      return as(draws.length === 1 ? 'only-move' : 'holds', draws.length === 1 ? 'holdsOnly' : 'holds');
    }
    const lostAs = (pattern, key) => verdict('blunder', pattern, tx(key, V, more), Object.assign(base, { lost: 'draw' }));
    if (square && !inSquare(to, p, true) && drawTo.every((s) => inSquare(s, p, true))) {
      return lostAs('square-left', inSquare(bk0, p, true) ? 'squareLeft' : 'squareMissed');
    }
    if (drawTo.some((s) => opposed(wk, s, p)) && !opposed(wk, to, p)) return lostAs('opposition-lost', 'oppLostDef');
    if (drawTo.some((s) => s === bk0 + 8) && f64(bk0) === f64(p) && r64(to) > r64(bk0)) return lostAs('not-straight-back', 'sideways');
    return lostAs('draw-lost', 'drawLost');
  }

  function judgeTable(ex, pos, m, pr, noRef) {
    if (!m || !pr) return null;
    const uci = pos.uci(m);
    if (!pr.moves.some((e) => e.uci === uci)) return null;
    const strong = pr.strong === pos.side;
    if (pr.kind === 'KPK') return strong ? judgePawnAttack(ex, pos, m, pr, noRef) : judgePawnDefend(ex, pos, m, pr, noRef);
    if (pr.kind === 'KQK' || pr.kind === 'KRK') {
      if (strong) return judgeMate(ex, pos, m, pr, noRef);
      const V = vocab(pos.side, pr.kind === 'KQK' ? QUEEN : ROOK);
      const e = pr.moves.find((x) => x.uci === uci);
      if (e.result === 'draw') return verdict('best', 'pawn-captured', T('Die Figur ist weg – remis!', 'The piece is gone – a draw!'), { result: 'draw', best: pr.best.slice() });
      return verdict(pr.best.indexOf(uci) >= 0 ? 'good' : 'slow', 'lost', tx('alreadyLost', V), { result: e.result, best: pr.best.slice() });
    }
    return verdict('good', 'drawn', tx('alreadyDrawn', vocab(pos.side, PAWN)), { result: 'draw', best: pr.best.slice() });
  }

  /** Zwei Türme gegen König: Urteil mit der Mattsuche des Schachcomputers und der Geometrie der Treppe. */
  function judgeLadder(ex, pos, m, ms) {
    const us = pos.side, them = us ^ 1, uci = pos.uci(m);
    const V = vocab(us, ROOK);
    const before = mateInfo(pos, ms);
    const mover = C.mPiece(m) & 7, from = C.mFrom(m), to = C.mTo(m);
    const boxB = box(pos, them), ek0 = pos.king[them];
    const refSan = before.move && before.move !== uci ? { san: pos.san(pos.moveFromUci(before.move)) } : null;
    pos.make(m);
    const legal2 = pos.legal(), check = pos.inCheck();
    const isMate = !legal2.length && check, stale = !legal2.length && !check;
    const capture = legal2.find((x) => C.mCap(x));
    const boxA = box(pos, them);
    const ek = pos.king[them];
    const other = material(pos)[us].find((x) => x.sq !== to);
    const after = isMate || stale || capture ? { mate: isMate ? 0 : null } : mateInfo(pos, ms);
    pos.unmake();
    const base = { dtmBefore: before.mate, dtmAfter: after.mate, result: stale ? 'draw' : 'win', best: before.move ? [before.move] : [], better: refSan ? before.move : null };
    if (isMate) return verdict('best', 'mate', tx('mate', V), base);
    if (stale) return verdict('blunder', 'stalemate', tx('stalemate', V), Object.assign(base, { lost: 'stalemate' }));
    if (capture) return verdict('blunder', 'hung', tx('hungRook', V, { sq: C.sqName(C.mTo(capture)) }), Object.assign(base, { lost: 'piece' }));
    const more = { n: boxA, b: boxB, m: refSan };
    // die Mattsuche liefert obere Schranken, keine exakten Abstände: deshalb großzügig einstufen
    let quality;
    if (after.mate === null) quality = before.mate !== null ? 'mistake' : 'slow';
    else if (before.mate === null) quality = 'good';
    else { const extra = after.mate - (before.mate - 1); quality = extra <= 0 ? 'best' : extra <= 1 ? 'good' : extra <= 3 ? 'slow' : 'mistake'; }
    if (quality !== 'best' && quality !== 'good' && !refSan) quality = 'good';
    const fine = quality === 'best' || quality === 'good';
    if (mover === ROOK && other) {
      const alongRank = rankOf(to) === rankOf(ek), alongFile = fileOf(to) === fileOf(ek);
      const line = alongRank ? T('Reihe', 'rank') : T('Linie', 'file');
      if (fine && check && ((alongRank && Math.abs(rankOf(other.sq) - rankOf(to)) === 1) || (alongFile && Math.abs(fileOf(other.sq) - fileOf(to)) === 1))) {
        return verdict(quality, 'ladder-check', tx('ladderCheck', V, { line }), base);
      }
      const kept = rankOf(from) === rankOf(to) ? T('Reihe', 'rank') : fileOf(from) === fileOf(to) ? T('Linie', 'file') : null;
      if (fine && kept && !check && cheb(ek0, from) <= 2 && cheb(ek, to) >= 3 && boxA <= boxB) {
        return verdict(quality, 'swing', tx('swing', V, { line: kept }), base);
      }
      if (fine && !check && boxA < boxB && boxA >= 1) return verdict(quality, 'barrier', tx('barrier', V, more), base);
    }
    if (fine) {
      if (quality === 'best' && after.mate !== null && after.mate >= 1) return verdict('best', 'best', after.mate === 1 ? tx('best1', V) : tx('ladderBest', V, { n: after.mate }), base);
      return verdict(quality, 'good', tx('ladderGood', V), base);
    }
    if (mover === KING) return verdict(quality, 'king-walk', tx('kingWalk', V, more), base);
    if (boxA > boxB + 4) return verdict(quality, 'box-released', tx('ladderBroken', V, more), base);
    return verdict(quality, 'slow', tx('ladderSlow', V, more), base);
  }

  /**
   * Urteil über den Zug `uci` des Lernenden in der Stellung `pos` (Position, FEN oder Zugliste ab ex.fen):
   * { quality: 'best'|'good'|'slow'|'mistake'|'blunder', pattern, text: { de, en },
   *   lost: 'stalemate'|'piece'|'draw'|'win-thrown'|null, dtmBefore, dtmAfter, result, best: [uci], better: uci|null }
   * dtmBefore/dtmAfter: Züge bis zum Matt bzw. bis zur Umwandlung vor und nach dem Zug (null, wo es keinen Abstand gibt).
   * null bei unzulässigem Zug.
   */
  function judge(ex, posIn, uci, opts) {
    const pos = toPos(ex, posIn);
    const m = pos.moveFromUci(String(uci || ''));
    if (!m) return null;
    const mat = material(pos);
    const mine = mat[pos.side];
    if (mine.length === 2 && mine.every((x) => x.t === ROOK) && !mat[pos.side ^ 1].length) return judgeLadder(ex, pos, m, opts && opts.maxMs);
    const pr = TB.probe(pos);
    return judgeTable(ex, pos, m, pr) || verdict('good', 'unknown', T(TX.unknown.de, TX.unknown.en), {});
  }

  // ---------- Gegenzug ----------

  /**
   * Zug des Gegners: { move: uci|null, san }. Mit der Figur oder dem Bauern gegen sich wehrt er sich am längsten;
   * hat er selbst den Bauern und die Stellung ist remis, wählt er den Zug, bei dem der Lernende am leichtesten fehlgreift.
   */
  function reply(ex, posIn, opts) {
    const pos = toPos(ex, posIn);
    const legal = pos.legal();
    if (!legal.length) return { move: null, san: null };
    const plies = (pos.full - 1) * 2 + pos.side;
    const rng = rngOf(((ex && ex.seed) | 0) * 7919 + plies * 104729);
    const done = (uci) => ({ move: uci, san: pos.san(pos.moveFromUci(uci), legal) });
    const pr = TB.probe(pos);
    if (!pr) {
      // zwei Türme: einen ungedeckten Turm schlagen, sonst so lange wie möglich standhalten
      const cap = legal.find((x) => C.mCap(x));
      if (cap) return done(pos.uci(cap));
      const info = mateInfo(pos, opts && opts.maxMs);
      return done(info.move || pos.uci(legal[0]));
    }
    if (pr.kind === 'KPK' && pr.strong === pos.side && pr.result === 'draw') return done(testing(pos, pr, rng));
    return done(pick(rng, pr.best.length ? pr.best : [pos.uci(legal[0])]));
  }

  /** Kann der Verteidiger (am Zug) den Bauern schlagen? */
  const pawnHangs = (pr) => pr.moves.some((x) => x.san.indexOf('x') >= 0);
  /** Geht der Bauer nach dem Zug des Angreifers zwangsläufig verloren (der Verteidiger greift ihn an, und nichts deckt ihn mehr)? */
  function pawnDoomed(pos, next) {
    for (const r of next.moves) {
      const m = pos.moveFromUci(r.uci);
      pos.make(m);
      const mine = TB.probe(pos);
      let safe = !mine || !mine.moves.length; // Patt oder Bauer schon weg: hier nicht gemeint
      if (mine) {
        for (const a of mine.moves) {
          pos.make(pos.moveFromUci(a.uci));
          const then = TB.probe(pos);
          pos.unmake();
          if (then && then.kind === 'KPK' && !pawnHangs(then)) { safe = true; break; }
        }
      }
      pos.unmake();
      if (!safe) return true;
    }
    return false;
  }

  /**
   * Remisstellung mit dem Bauern: der Zug, der dem Verteidiger die meisten Fehler erlaubt. Im Zweifel geht es vorwärts,
   * und der Bauer wird nicht verschenkt – so endet die Verteidigung wie im Lehrbuch mit Patt oder Bauernverlust.
   */
  function testing(pos, pr, rng) {
    let top = [], topScore = -1e9;
    const forward = pos.repetitions() ? 60 : 12; // dieselbe Stellung noch einmal: jetzt etwas anderes versuchen
    for (const e of pr.moves) {
      const m = pos.moveFromUci(e.uci);
      const advance = Math.sign((pos.side === BLACK ? -1 : 1) * (rankOf(C.mTo(m)) - rankOf(C.mFrom(m))));
      pos.make(m);
      const next = TB.probe(pos);
      const again = pos.repetitions();
      let score = 0;
      if (!next || next.kind !== 'KPK') score = -500; // Bauer verschenkt
      else if (!next.moves.length) score = -200; // Patt: nur, wenn nichts Besseres bleibt
      else if (pawnHangs(next) || pawnDoomed(pos, next)) {
        // der Bauer ist nicht zu halten: wenigstens läuft der König noch zu ihm hin
        const c = TB.classify(pos);
        score = (pawnHangs(next) ? -400 : -300) - cheb64(c.wk, c.x);
      } else {
        const holds = next.moves.filter((x) => x.result === 'draw').length;
        score = 100 * (next.moves.length - holds) / next.moves.length - 4 * holds;
        score += (C.mPiece(m) & 7) === PAWN ? forward * 0.7 : forward * advance;
      }
      score -= 60 * again;
      pos.unmake();
      if (score > topScore + 1e-9) { topScore = score; top = [e.uci]; } else if (Math.abs(score - topScore) <= 1e-9) top.push(e.uci);
    }
    return pick(rng, top);
  }

  // ---------- Tipps ----------

  const IDEAS = {
    mate: T('Es gibt ein Matt in einem Zug: Such das Schach, nach dem {kn} kein Feld mehr hat.', 'There is a mate in one: look for the check that leaves {ka} no square.'),
    'knight-distance': T(
      'Stell die Dame einen Springersprung von {kd} entfernt auf: So wird der Kasten kleiner, und er kann sie nicht angreifen.',
      'Put the queen a knight’s move away from {kd}: that shrinks the box, and it cannot attack her.'),
    'box-shrunk': T('Mach den Kasten kleiner: Nimm {kd} mit {pd} eine Reihe oder Linie weg.', 'Shrink the box: use {pd} to take a rank or a file away from {kd}.'),
    'king-approach': T('Dein König muss näher heran. {Pn} hält den Kasten zu, der König hilft beim Matt.', 'Your king has to come closer. {Pn} keeps the box closed, the king helps to mate.'),
    'opposition-check': T('Die Könige stehen sich gegenüber: Jetzt treibt ein Turmschach {ka} zurück.', 'The kings face each other: now a rook check drives {ka} back.'),
    waiting: T('Hier hilft ein Wartezug mit dem Turm: Bleib auf der Linie und lass {ka} ziehen.', 'A waiting move with the rook helps here: stay on the line and let {ka} move.'),
    'ladder-check': T('Die Treppe: Ein Turm sperrt, der andere gibt direkt daneben Schach.', 'The ladder: one rook cuts off, the other gives check right next to it.'),
    swing: T('{Kn} kommt einem Turm zu nahe. Zieh den Turm auf derselben Reihe oder Linie weit weg.', '{Kn} is getting too close to a rook. Move the rook far away along the same rank or file.'),
    barrier: T('Sperr {kd} mit einem Turm den Weg in die Brettmitte ab.', 'Use a rook to cut {ka} off from the middle of the board.'),
    ladder: T('Bau die Treppe: Die Türme gehören auf zwei benachbarte Reihen oder Linien, weit weg von {kd}.', 'Build the ladder: the rooks belong on two neighboring ranks or files, far away from {kd}.'),
    promoted: T('Der Bauer kann sich jetzt umwandeln.', 'The pawn can promote now.'),
    run: T('Zähl das Quadrat des Bauern: {Kn} steht draußen – also lauf!', 'Count the square of the pawn: {kn} is outside – so run!'),
    opposition: T('Nimm die Opposition: Stell deinen König {kd} direkt gegenüber, sodass er ziehen muss.', 'Take the opposition: put your king directly opposite {kd} so that it has to move.'),
    'key-square': T('Erst der König, dann der Bauer: Dein König gehört auf ein Schlüsselfeld vor dem Bauern.', 'King first, then the pawn: your king belongs on a key square in front of the pawn.'),
    'king-first': T('Erst der König, dann der Bauer: Dein König geht voran.', 'King first, then the pawn: your king leads the way.'),
    tempo: T('Ein Bauernzug als Wartezug bringt dir die Opposition.', 'A pawn move used as a waiting move gives you the opposition.'),
    'no-check': T('Der Bauer darf jetzt ziehen: Er erreicht die vorletzte Reihe ohne Schach.', 'The pawn may move now: it reaches the next-to-last rank without giving check.'),
    'pawn-captured': T('Der Bauer ist ungedeckt.', 'The pawn is undefended.'),
    'stalemate-draw': T('Sperr den König ein: Hat er keinen Zug mehr, ist es patt.', 'Lock the king in: if it has no move left, it is stalemate.'),
    'square-kept': T('Zähl das Quadrat des Bauern und tritt hinein.', 'Count the square of the pawn and step into it.'),
    corner: T('Lauf in die Ecke vor dem Randbauern.', 'Run to the corner in front of the rook pawn.'),
    'edge-trap': T('Sperr den König am Rand vor seinem eigenen Bauern ein.', 'Lock the king in on the edge in front of its own pawn.'),
    'straight-back': T('Geh gerade zurück – nicht zur Seite.', 'Go straight back – not to the side.'),
    blockade: T('Stell dich vor den Bauern.', 'Step in front of the pawn.'),
    defend: T('Nur wenige Züge halten remis. Denk an die Opposition: dem König direkt gegenüber.', 'Only a few moves hold the draw. Think of the opposition: directly opposite the king.'),
    attackPawn: T('Der Bauer kommt durch – aber achte auf die Reihenfolge von König und Bauer.', 'The pawn gets through – but mind the order of king and pawn.'),
    matePlan: T('Nimm {kd} Felder weg, ohne ihn patt zu setzen.', 'Take squares away from {kd} without stalemating it.'),
  };
  IDEAS.oppositionDef = T('Stell dich {kd} direkt gegenüber (Opposition) – dann kommt er nicht vorbei.', 'Step directly opposite {kd} (opposition) – then it cannot get past.');
  const PIECE_HINT = T('Zieh {pa} von {sq}.', 'Move {pa} from {sq}.');
  const MOVE_HINT = T('Spiel {m}.', 'Play {m}.');

  /**
   * Tipp in drei Stufen: 1 = die Idee, 2 = welche Figur, 3 = der Zug.
   * { level, text: { de, en }, from: Feld|null, move: uci|null, squares: [Felder zum Hervorheben] }
   */
  function hint(ex, posIn, level, opts) {
    const pos = toPos(ex, posIn);
    level = int(Number(level), 1, 3, 1);
    const legal = pos.legal();
    if (!legal.length) return null;
    let best = null, pattern = null, squares = [];
    const pr = TB.probe(pos);
    if (pr) {
      best = preferBest(ex, pos, pr);
      const v = best ? judgeTable(ex, pos, pos.moveFromUci(best), pr, true) : null;
      pattern = v ? v.pattern : null;
      if (pr.kind === 'KPK') {
        if (ex && ex.lesson === 'square') squares = squareOf(pos);
        else if (pr.strong === pos.side) squares = keySquares(pos);
      }
    } else {
      const info = mateInfo(pos, opts && opts.maxMs);
      best = info.move || pos.uci(legal[0]);
      const v = judgeLadder(ex, pos, pos.moveFromUci(best), opts && opts.maxMs);
      pattern = v && IDEAS[v.pattern] ? v.pattern : 'ladder';
    }
    if (!best) return null;
    const m = pos.moveFromUci(best);
    const type = C.mPiece(m) & 7, from = best.slice(0, 2);
    // Wörter für die Idee: die eigene Dame bzw. der eigene Turm; für Stufe 2: die Figur, die ziehen soll
    const piece = material(pos)[pos.side][0];
    const V = vocab(pos.side, piece ? piece.t : type);
    let idea = IDEAS[pattern];
    if (pattern === 'opposition' && pr && pr.strong !== pos.side) idea = IDEAS.oppositionDef;
    if (!idea) idea = !pr ? IDEAS.ladder : pr.kind !== 'KPK' ? IDEAS.matePlan : pr.strong === pos.side ? IDEAS.attackPawn : IDEAS.defend;
    const text = level === 1 ? T(idea.de, idea.en, V)
      : level === 2 ? T(PIECE_HINT.de, PIECE_HINT.en, Object.assign(vocab(pos.side, type), { sq: from }))
        : T(MOVE_HINT.de, MOVE_HINT.en, { m: { san: pos.san(m, legal) } });
    return { level, text, from: level >= 2 ? from : null, move: level >= 3 ? best : null, squares, pattern };
  }

  // ---------- Stand der Aufgabe ----------

  const STATUS = {
    mate: T('Matt – Aufgabe gelöst!', 'Checkmate – exercise solved!'),
    promoted: T('Der Bauer ist umgewandelt und die Stellung gewonnen – Aufgabe gelöst!', 'The pawn has promoted and the position is won – exercise solved!'),
    'pawn-captured': T('Der Bauer ist geschlagen: remis – Aufgabe gelöst!', 'The pawn has been captured: a draw – exercise solved!'),
    'stalemate-draw': T('Patt: remis – Aufgabe gelöst!', 'Stalemate: a draw – exercise solved!'),
    held: T('Du hast alles richtig gemacht: Der Bauer kommt nicht durch – Aufgabe gelöst!', 'You did everything right: the pawn does not get through – exercise solved!'),
    'repetition-draw': T('Dreimal dieselbe Stellung: remis – Aufgabe gelöst!', 'The same position three times: a draw – exercise solved!'),
    stalemate: T('Patt – nur remis. Versuch es noch einmal.', 'Stalemate – only a draw. Try again.'),
    piece: T('Die Figur ist verloren – damit ist der Gewinn weg. Versuch es noch einmal.', 'The piece is lost – and with it the win. Try again.'),
    rook: T('Ein Turm ist verloren – für die Treppe brauchst du beide. Versuch es noch einmal.', 'A rook is lost – for the ladder you need both. Try again.'),
    pawn: T('Der Bauer ist verloren – nur remis. Versuch es noch einmal.', 'The pawn is lost – only a draw. Try again.'),
    'win-thrown': T('Die Stellung ist nur noch remis. Versuch es noch einmal.', 'The position is only a draw now. Try again.'),
    'draw-lost': T('Jetzt kommt der Bauer durch – die Stellung ist verloren. Versuch es noch einmal.', 'Now the pawn gets through – the position is lost. Try again.'),
    repetition: T('Dreimal dieselbe Stellung – das ist remis. Versuch es noch einmal.', 'The same position three times – that is a draw. Try again.'),
    budget: T('Die Züge sind aufgebraucht. Versuch es noch einmal – denk an die Methode.', 'You have used up your moves. Try again – remember the method.'),
    fifty: T('50 Züge ohne Fortschritt – remis. Versuch es noch einmal.', '50 moves without progress – a draw. Try again.'),
    mated: T('Matt – die Stellung ist verloren. Versuch es noch einmal.', 'Checkmate – the position is lost. Try again.'),
    running: T('Du bist am Zug.', 'It is your move.'),
    waitingReply: T('Der Gegner ist am Zug.', 'It is the opponent’s move.'),
  };

  /** Wie viele Züge hat der Lernende seit der Ausgangsstellung gemacht? */
  function movesUsed(ex, pos) {
    const parts = ex.fen.split(' ');
    const plies = (pos.full - (parseInt(parts[5], 10) || 1)) * 2 + (pos.side - (parts[1] === 'b' ? 1 : 0));
    return (plies + 1) >> 1;
  }

  /**
   * Stand der Aufgabe: { state: 'running'|'solved'|'failed', reason, text: { de, en }, movesUsed, movesLeft, budget }.
   * `history` (Zugliste ab ex.fen) ist freiwillig; nur damit wird die dreimalige Stellungswiederholung erkannt.
   */
  function status(ex, posIn, history) {
    const pos = toPos(ex, posIn, history);
    const used = movesUsed(ex, pos), me = ex.userSide;
    const out = (state, reason, key) => ({
      state, reason, text: T(STATUS[key || reason].de, STATUS[key || reason].en), movesUsed: used,
      movesLeft: Math.max(0, ex.budget - used), budget: ex.budget,
    });
    const legal = pos.legal(), check = pos.inCheck();
    const mate = !legal.length && check, stale = !legal.length && !check;
    const mat = material(pos), mine = mat[me], theirs = mat[me ^ 1];
    const repeated = pos.repetitions() >= 2;
    const heavy = (list) => list.some((x) => x.t === QUEEN || x.t === ROOK);
    const lk = TB.lookup(pos);
    const winFor = (side) => !!lk && lk.result !== 'draw' && ((lk.result === 'win') === (pos.side === side));

    if (ex.target === 'mate') {
      if (mate) return pos.side !== me ? out('solved', 'mate') : out('failed', 'mated');
      if (stale) return out('failed', 'stalemate');
      if (ex.kind === 'KRRK' ? mine.length < 2 : !heavy(mine)) return out('failed', 'piece', ex.kind === 'KRRK' ? 'rook' : 'piece');
      if (repeated) return out('failed', 'repetition');
      if (pos.half >= 100) return out('failed', 'fifty');
      if (used >= ex.budget) return out('failed', 'budget');
    } else if (ex.target === 'promote') {
      if (mate) return pos.side !== me ? out('solved', 'mate') : out('failed', 'mated');
      if (stale) return out('failed', 'stalemate');
      if (heavy(mine)) return winFor(me) ? out('solved', 'promoted') : out('failed', 'piece');
      if (!mine.length) return out('failed', 'piece', 'pawn');
      if (!winFor(me)) return out('failed', 'win-thrown');
      if (repeated) return out('failed', 'repetition');
      if (used >= ex.budget) return out('failed', 'budget');
    } else {
      if (mate) return out('failed', 'mated');
      if (stale) return out('solved', 'stalemate-draw');
      if (!theirs.length || pos.insufficientMaterial()) return out('solved', 'pawn-captured');
      if (winFor(me ^ 1)) return out('failed', 'draw-lost');
      if (repeated) return out('solved', 'repetition', 'repetition-draw');
      if (used >= ex.budget) return out('solved', 'held');
    }
    return out('running', null, pos.side === me ? 'running' : 'waitingReply');
  }

  // ---------- Fortschritt ----------

  /**
   * Vorschlag für den Lernstand (speichert die Oberfläche im Profil): je Lektion { done, best, t }.
   * done = wie viele Stufen gelöst sind (0…Anzahl), best = beste Wertung 0…100, t = Zeitpunkt der letzten Übung.
   */
  function sanitizeProgress(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const l of LESSONS) {
      const e = Object.prototype.hasOwnProperty.call(raw, l.id) ? raw[l.id] : null;
      if (!e || typeof e !== 'object') continue;
      out[l.id] = { done: int(e.done, 0, l.steps.length, 0), best: int(e.best, 0, 100, 0), t: int(e.t, 0, 1e14, 0) };
    }
    return out;
  }
  /** Wertung einer gelösten Aufgabe: 100 bei bestem Spiel, weniger mit jedem Zug mehr. */
  function score(ex, used) {
    if (!ex || !Number.isFinite(used)) return 0;
    if (!ex.optimal) return 100;
    return int(100 * ex.optimal / Math.max(ex.optimal, used), 0, 100, 0);
  }
  /** Trägt ein Ergebnis ein (verändert `progress` und gibt es zurück). */
  function record(progress, ex, st, now) {
    const p = sanitizeProgress(progress), l = BY_ID[ex && ex.lesson];
    if (!l) return p;
    const e = p[l.id] || { done: 0, best: 0, t: 0 };
    e.t = int(now, 0, 1e14, e.t);
    if (st && st.state === 'solved') {
      if (ex.step === e.done) e.done = Math.min(l.steps.length, e.done + 1);
      e.best = Math.max(e.best, score(ex, st.movesUsed));
    }
    p[l.id] = e;
    return p;
  }

  // ---------- Nachrichtenschnittstelle (Worker und Hauptfenster) ----------

  /**
   * Dieselbe Form wie SC.Engine.run(cmd, args). Die Stellung kommt als Zugliste `moves` ab der Ausgangsstellung der Aufgabe.
   *   eg.warm    { kinds? }                      → [{ kind, ms, bytes, maxPlies }]  (Tabellen vorab erzeugen)
   *   eg.lessons                                → lessons()
   *   eg.start   { lesson, seed, step? }         → Aufgabe
   *   eg.judge   { exercise, moves, move }       → Urteil
   *   eg.reply   { exercise, moves }             → { move, san }
   *   eg.hint    { exercise, moves, level }      → Tipp
   *   eg.status  { exercise, moves }             → Stand
   *   eg.turn    { exercise, moves, move }       → { verdict, status, reply, after } (Zug des Lernenden samt Antwort)
   *   eg.probe   { fen }                         → SC.Tablebase.probe
   */
  function run(cmd, a) {
    a = a || {};
    const ex = a.exercise, moves = Array.isArray(a.moves) ? a.moves : [];
    const opts = { maxMs: a.maxMs };
    switch (String(cmd).replace(/^eg\./, '')) {
      case 'warm': return (Array.isArray(a.kinds) ? a.kinds : TB.KINDS).filter((k) => TB.KINDS.indexOf(k) >= 0).map((k) => TB.generate(k));
      case 'lessons': return lessons();
      case 'start': return start(a.lesson, a.seed, { step: a.step, maxMs: a.maxMs });
      case 'judge': return judge(ex, moves, a.move, opts);
      case 'reply': return reply(ex, moves, opts);
      case 'hint': return hint(ex, moves, a.level, opts);
      case 'status': return status(ex, null, moves);
      case 'probe': { const r = TB.probe(String(a.fen)); return r; }
      case 'turn': {
        const v = judge(ex, moves, a.move, opts);
        if (!v) return null;
        const line = moves.concat([a.move]);
        const st = status(ex, null, line);
        if (st.state !== 'running') return { verdict: v, status: st, reply: null, after: st };
        const r = reply(ex, line, opts);
        return { verdict: v, status: st, reply: r, after: r.move ? status(ex, null, line.concat([r.move])) : st };
      }
      default: return null;
    }
  }

  SC.Endgames = {
    QUALITY, lessons, start, judge, reply, hint, status, run, say,
    sanitizeProgress, score, record, squareOf, keySquares, box,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Endgames;
})(typeof self !== 'undefined' ? self : globalThis);
