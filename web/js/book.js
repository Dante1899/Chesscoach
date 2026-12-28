/* Schachcoach – Eröffnungsbuch: liest kommentierte Zugbäume (PGN mit Varianten)
 * und macht sie über die Stellung abrufbar, sodass auch Zugumstellungen erkannt werden. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;
  // ohne Sprachmodul (z. B. in älteren Tests) bleiben die Texte, wie sie im Buch stehen
  const tr = { name: (s) => (SC.I18n ? SC.I18n.name(s) : s), comment: (s) => (SC.I18n ? SC.I18n.comment(s) : s) };

  function tokenize(pgn) {
    const tokens = [];
    const re = /\{([^}]*)\}|(\()|(\))|(\$\d+)|(\d+\.(?:\.\.)?)|(1-0|0-1|1\/2-1\/2|\*)|([^\s(){}]+)/g;
    let m;
    while ((m = re.exec(pgn))) {
      if (m[1] !== undefined) tokens.push({ t: 'c', v: m[1].replace(/\s+/g, ' ').trim() });
      else if (m[2]) tokens.push({ t: '(' });
      else if (m[3]) tokens.push({ t: ')' });
      else if (m[7]) tokens.push({ t: 'm', v: m[7].replace(/^\d+\.+/, '') });
    }
    return tokens.filter((t) => t.t !== 'm' || t.v);
  }

  /** Baum aus Knoten { san, comment, name, children[], parent }. Das erste Kind ist jeweils die Hauptfortsetzung. */
  function parseTree(pgn) {
    const rootNode = { san: null, comment: '', name: '', children: [], parent: null };
    let cur = rootNode;
    const stack = [];
    for (const tok of tokenize(pgn)) {
      if (tok.t === 'm') {
        const node = { san: tok.v, comment: '', name: '', children: [], parent: cur };
        cur.children.push(node);
        cur = node;
      } else if (tok.t === 'c') {
        let text = tok.v;
        const tag = /^\[([^\]]+)\]\s*/.exec(text);
        if (tag) { cur.name = tag[1].trim(); text = text.slice(tag[0].length); }
        cur.comment = cur.comment ? cur.comment + ' ' + text : text;
      } else if (tok.t === '(') {
        if (!cur.parent) throw new Error('Variante ohne vorangehenden Zug');
        stack.push(cur);
        cur = cur.parent;
      } else if (tok.t === ')') {
        if (!stack.length) throw new Error('Schließende Klammer ohne öffnende');
        cur = stack.pop();
      }
    }
    if (stack.length) throw new Error('Variante nicht geschlossen');
    return rootNode;
  }

  class Book {
    constructor(opening) {
      this.opening = opening;
      this.map = new Map();
      this.errors = [];
      this.mainLine = [];
      this.nodes = 0;
      this.maxDepth = 0;
      let tree;
      try { tree = parseTree(opening.pgn || ''); }
      catch (e) { this.errors.push(e.message); return; }
      this.intro = tree.comment || '';
      const pos = new C.Position();
      this._walk(tree, pos, [], '', true);
    }

    _walk(node, pos, path, lineName, onMain) {
      if (path.length > this.maxDepth) this.maxDepth = path.length;
      const key = pos.key();
      node.children.forEach((child, idx) => {
        const m = pos.moveFromSan(child.san);
        if (!m) {
          this.errors.push(`Unzulässiger Zug „${child.san}“ nach: ${path.join(' ') || '(Startstellung)'}`);
          return;
        }
        const san = pos.san(m);
        const uci = pos.uci(m);
        const nameDe = child.name || '';
        const lineDe = nameDe || lineName;
        // Namen und Kommentare in der eingestellten Sprache; die deutschen Namen bleiben als Kennung erhalten
        const name = tr.name(nameDe), line = tr.name(lineDe), comment = tr.comment(child.comment);
        let list = this.map.get(key);
        if (!list) { list = []; this.map.set(key, list); }
        let entry = list.find((e) => e.uci === uci);
        if (!entry) {
          // Die Hauptfortsetzung kommt in gut zwei von drei Fällen, die Nebenvarianten teilen sich den Rest
          const weight = idx === 0 ? 2 * (node.children.length - 1) + 1 : 1;
          entry = { uci, san, sanDe: C.sanDe(san), comment, name, line, nameDe, lineDe, main: idx === 0, weight };
          list.push(entry);
          this.nodes++;
        } else if (!entry.comment && comment) {
          entry.comment = comment;
        }
        const isMain = onMain && idx === 0;
        if (isMain) this.mainLine.push({ uci, san, sanDe: entry.sanDe, comment, name, line, nameDe, lineDe });
        pos.make(m);
        path.push(san);
        this._walk(child, pos, path, lineDe, isMain);
        path.pop();
        pos.unmake();
      });
    }

    /** Buchzüge in dieser Stellung (Hauptzug zuerst) oder leeres Feld. */
    lookup(pos) {
      const list = this.map.get(pos.key());
      if (!list) return [];
      return list.slice().sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
    }

    find(pos, uci) {
      const list = this.map.get(pos.key());
      return list ? list.find((e) => e.uci === uci) || null : null;
    }

    /** Folgt ab der Stellung jeweils dem Hauptzug; liefert höchstens maxPlies Einträge. */
    continuation(pos, firstUci, maxPlies) {
      const p = C.replay(pos.fen(), []);
      const out = [];
      let next = firstUci;
      while (out.length < maxPlies) {
        let entry;
        if (next) { entry = this.find(p, next); next = null; }
        else entry = this.lookup(p)[0];
        if (!entry) break;
        const m = p.moveFromUci(entry.uci);
        if (!m) break;
        out.push(entry);
        p.make(m);
      }
      return out;
    }
  }

  const cache = new Map();
  /** Buch einer Eröffnung in der eingestellten Sprache (je Sprache einmal aufgebaut). */
  function forOpening(opening) {
    if (!opening || !opening.pgn) return null;
    const key = opening.id + '|' + ((SC.I18n && SC.I18n.lang) || 'de');
    if (!cache.has(key)) cache.set(key, new Book(opening));
    return cache.get(key);
  }

  /** Stimmt der bisherige Partieverlauf mit dem Anfang der Hauptvariante überein? */
  function onMainLine(book, moves) {
    if (!moves || moves.length > book.mainLine.length) return false;
    for (let i = 0; i < moves.length; i++) if (book.mainLine[i].uci !== moves[i]) return false;
    return true;
  }

  /**
   * Erkennt, welche andere Strategie auf dem Brett steht: Sucht unter den Eröffnungen (derselben Seite) eine,
   * deren Buch die Stellung kennt – mit opts.uci auch genau diesen Zug.
   * opts: { side: 'w'|'b', exceptId, uci, moves (bisherige Züge), mainOnly }
   * Liefert { opening, book, entry, onMain } oder null. Bevorzugt wird, wo der Zug Hauptzug der Hauptvariante ist.
   */
  function recognize(openings, pos, opts) {
    let best = null, bestRank = 0, ties = 0;
    for (const o of openings || []) {
      if (!o.pgn || o.side !== opts.side || o.id === opts.exceptId) continue;
      const book = forOpening(o);
      if (!book) continue;
      const entry = opts.uci ? book.find(pos, opts.uci) : book.lookup(pos)[0];
      if (!entry) continue;
      const onMain = onMainLine(book, opts.moves);
      // trägt der Zug in diesem Buch selbst einen Namen (z. B. 3. d4 „Schottische Partie“), ist die Zuordnung eindeutig
      const rank = (entry.main && onMain ? 4 : 0) + (onMain ? 2 : 0) + (entry.main ? 1 : 0) + 1 + (entry.name ? 0.5 : 0);
      if (opts.mainOnly && !(entry.main && onMain)) continue;
      // bei Gleichstand gewinnt die einfachere Eröffnung
      if (rank > bestRank || (rank === bestRank && (o.level || 9) < (best.opening.level || 9))) {
        ties = rank === bestRank ? ties + 1 : 1;
        best = { opening: o, book, entry, onMain }; bestRank = rank;
      } else if (rank === bestRank) ties++;
    }
    // mehrdeutig: Der Zug gehört noch zu mehreren Eröffnungen (z. B. 1. e4)
    if (best) best.ambiguous = ties > 1 && !best.entry.name;
    return best;
  }

  SC.Book = { Book, parseTree, forOpening, recognize, onMainLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Book;
})(typeof self !== 'undefined' ? self : globalThis);
