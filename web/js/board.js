/* Schachcoach – Brettansicht: Felder, Figuren mit Animation, Ziehen per Tippen, Ziehen-und-Ablegen
 * und Tastatur, dazu Pfeile und Markierungen des Coachs. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const IMG = { 1: 'wP', 2: 'wN', 3: 'wB', 4: 'wR', 5: 'wQ', 6: 'wK', 9: 'bP', 10: 'bN', 11: 'bB', 12: 'bR', 13: 'bQ', 14: 'bK' };
  // Texte für Vorlesehilfen; die Sprache wird erst beim Aufruf gewählt (SC.t), nicht beim Laden
  const t = (de, en) => (SC.t ? SC.t(de, en) : de);
  const NAME = { 1: 'Bauer', 2: 'Springer', 3: 'Läufer', 4: 'Turm', 5: 'Dame', 6: 'König' };
  const NAME_EN = { 1: 'pawn', 2: 'knight', 3: 'bishop', 4: 'rook', 5: 'queen', 6: 'king' };
  const NAME_ADJ = ['weißer', 'schwarzer'], NAME_ADJ_F = ['weiße', 'schwarze'], NAME_ADJ_EN = ['white', 'black'];

  function pieceLabel(code) {
    const type = code & 7, side = code >> 3;
    return t((type === 5 ? NAME_ADJ_F[side] : NAME_ADJ[side]) + ' ' + NAME[type], NAME_ADJ_EN[side] + ' ' + NAME_EN[type]);
  }

  class BoardView {
    /** handlers: canSelect(sq) → bool, targets(sq) → [{to, capture}], onMove(from, to) */
    constructor(el, handlers) {
      this.el = el;
      this.h = handlers;
      this.flipped = false;
      this.interactive = false;
      this.pieces = new Map();
      this.codes = new Map();
      this.squares = new Map();
      this.selected = -1;
      this.targets = [];
      this.drag = null;
      this.focusSq = 0x14;
      this.assetBase = 'img/pieces/';

      for (let r = 7; r >= 0; r--) {
        for (let f = 0; f < 8; f++) {
          const sq = (r << 4) + f;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'sq ' + (((r + f) & 1) ? 'light' : 'dark');
          b.dataset.sq = C.sqName(sq);
          b.tabIndex = -1;
          this.squares.set(sq, b);
          el.appendChild(b);
        }
      }
      this.layer = document.createElement('div');
      this.layer.className = 'pieces';
      el.appendChild(this.layer);
      this.svg = document.createElementNS(SVG_NS, 'svg');
      this.svg.setAttribute('class', 'arrows');
      this.svg.setAttribute('viewBox', '0 0 8 8');
      this.svg.setAttribute('aria-hidden', 'true');
      el.appendChild(this.svg);
      this.promo = document.createElement('div');
      this.promo.className = 'promo';
      this.promo.hidden = true;
      el.appendChild(this.promo);

      el.addEventListener('pointerdown', (e) => this.onDown(e));
      el.addEventListener('pointermove', (e) => this.onMove(e));
      el.addEventListener('pointerup', (e) => this.onUp(e));
      el.addEventListener('pointercancel', (e) => this.onUp(e, true));
      el.addEventListener('keydown', (e) => this.onKey(e));
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      this.applyOrientation();
    }

    xy(sq) {
      const f = sq & 7, r = sq >> 4;
      return this.flipped ? [7 - f, r] : [f, 7 - r];
    }

    applyOrientation() {
      for (const [sq, b] of this.squares) {
        const [x, y] = this.xy(sq);
        b.style.gridColumn = x + 1;
        b.style.gridRow = y + 1;
        if (y === 7) b.dataset.file = 'abcdefgh'[sq & 7]; else delete b.dataset.file;
        if (x === 0) b.dataset.rank = (sq >> 4) + 1; else delete b.dataset.rank;
      }
      for (const [sq, p] of this.pieces) this.place(p, sq);
      this.squares.get(this.focusSq).tabIndex = 0;
    }

    setFlipped(flag) {
      if (this.flipped === !!flag) return;
      this.flipped = !!flag;
      this.layer.classList.add('no-anim');
      this.applyOrientation();
      void this.layer.offsetWidth;
      this.layer.classList.remove('no-anim');
      this.drawArrows();
    }

    place(pieceEl, sq) {
      const [x, y] = this.xy(sq);
      pieceEl.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
    }

    newPiece(code, sq) {
      const d = document.createElement('div');
      d.className = 'piece';
      d.style.backgroundImage = `url("${this.assetBase}${IMG[code]}.svg")`;
      this.place(d, sq);
      this.layer.appendChild(d);
      return d;
    }

    /** Zeigt eine Stellung. Figuren, die sich bewegt haben, gleiten an ihren neuen Platz. */
    setPosition(pos, opts) {
      opts = opts || {};
      const next = new Map();
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        if (pos.board[sq]) next.set(sq, pos.board[sq]);
      }
      if (opts.animate === false) this.layer.classList.add('no-anim');
      const free = [];
      for (const [sq, el] of this.pieces) {
        if (next.get(sq) !== this.codes.get(sq)) free.push({ sq, el, code: this.codes.get(sq) });
      }
      const pieces = new Map(), codes = new Map();
      const todo = [];
      for (const [sq, code] of next) {
        if (this.codes.get(sq) === code && this.pieces.has(sq)) {
          const el = this.pieces.get(sq);
          this.place(el, sq); // auch nach abgebrochenem Ziehen wieder exakt aufs Feld
          pieces.set(sq, el); codes.set(sq, code);
        }
        else todo.push([sq, code]);
      }
      for (const [sq, code] of todo) {
        let bestIdx = -1, bestDist = 1e9;
        free.forEach((o, i) => {
          if (o.code !== code) return;
          const d = Math.abs((o.sq & 7) - (sq & 7)) + Math.abs((o.sq >> 4) - (sq >> 4));
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        });
        let el;
        if (bestIdx >= 0) {
          el = free.splice(bestIdx, 1)[0].el;
        } else if (opts.lastMove && sq === opts.lastMove.to && free.some((o) => o.sq === opts.lastMove.from)) {
          // Umwandlung: der Bauer wird zur neuen Figur
          const i = free.findIndex((o) => o.sq === opts.lastMove.from);
          el = free.splice(i, 1)[0].el;
          el.style.backgroundImage = `url("${this.assetBase}${IMG[code]}.svg")`;
        } else {
          el = this.newPiece(code, sq);
        }
        this.place(el, sq);
        pieces.set(sq, el); codes.set(sq, code);
      }
      for (const o of free) {
        o.el.classList.add('gone');
        setTimeout(() => o.el.remove(), 200);
      }
      this.pieces = pieces; this.codes = codes;
      if (opts.animate === false) { void this.layer.offsetWidth; this.layer.classList.remove('no-anim'); }

      for (const [sq, b] of this.squares) {
        b.classList.toggle('last', !!opts.lastMove && (sq === opts.lastMove.from || sq === opts.lastMove.to));
        b.classList.toggle('check', opts.check === sq);
        const code = codes.get(sq);
        b.setAttribute('aria-label', C.sqName(sq) + ', ' + (code ? pieceLabel(code) : t('leer', 'empty')));
      }
      this.clearSelection();
    }

    setInteractive(flag) {
      this.interactive = !!flag;
      this.el.classList.toggle('interactive', this.interactive);
      if (!flag) this.clearSelection();
    }

    // ---------- Auswahl und Züge ----------

    clearSelection() {
      this.selected = -1; this.targets = [];
      for (const b of this.squares.values()) b.classList.remove('sel', 'target', 'capture');
    }

    select(sq) {
      this.clearSelection();
      this.selected = sq;
      this.targets = this.h.targets(sq) || [];
      this.squares.get(sq).classList.add('sel');
      for (const t of this.targets) {
        const b = this.squares.get(t.to);
        b.classList.add('target');
        if (t.capture) b.classList.add('capture');
      }
    }

    sqAt(x, y) {
      const r = this.el.getBoundingClientRect();
      const cx = Math.floor(((x - r.left) / r.width) * 8), cy = Math.floor(((y - r.top) / r.height) * 8);
      if (cx < 0 || cx > 7 || cy < 0 || cy > 7) return -1;
      const f = this.flipped ? 7 - cx : cx, rank = this.flipped ? cy : 7 - cy;
      return (rank << 4) + f;
    }

    /** Gemeinsame Logik für Tippen und Tastatur. Liefert true, wenn ein Zug ausgelöst wurde. */
    activate(sq) {
      if (!this.interactive) return false;
      if (this.selected >= 0 && this.targets.some((t) => t.to === sq)) {
        const from = this.selected;
        this.clearSelection();
        this.h.onMove(from, sq);
        return true;
      }
      if (this.h.canSelect(sq)) {
        if (this.selected === sq) this.clearSelection(); else this.select(sq);
      } else this.clearSelection();
      return false;
    }

    onDown(e) {
      if (!this.promo.hidden) return;
      if (e.button !== undefined && e.button !== 0) return;
      const sq = this.sqAt(e.clientX, e.clientY);
      if (sq < 0) return;
      this.setFocus(sq, false);
      if (!this.interactive) return;
      const wasSelected = this.selected === sq;
      if (this.selected >= 0 && this.targets.some((t) => t.to === sq)) {
        e.preventDefault();
        this.activate(sq);
        return;
      }
      if (this.h.canSelect(sq)) {
        e.preventDefault();
        this.select(sq);
        this.drag = { sq, el: this.pieces.get(sq), x: e.clientX, y: e.clientY, moved: false, wasSelected };
        try { this.el.setPointerCapture(e.pointerId); } catch (err) { /* nicht überall verfügbar */ }
      } else this.clearSelection();
    }

    onMove(e) {
      const d = this.drag;
      if (!d || !d.el) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.moved = true;
      const r = this.el.getBoundingClientRect(), size = r.width / 8;
      d.el.classList.add('dragging');
      d.el.style.transform = `translate(${e.clientX - r.left - size / 2}px, ${e.clientY - r.top - size / 2}px) scale(1.12)`;
    }

    onUp(e, cancelled) {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      if (d.el) d.el.classList.remove('dragging');
      if (!d.moved) {
        if (d.wasSelected) this.clearSelection();
        return;
      }
      const sq = cancelled ? -1 : this.sqAt(e.clientX, e.clientY);
      if (sq >= 0 && this.targets.some((t) => t.to === sq)) {
        // Figur liegt schon am Ziel: ohne Gleitbewegung absetzen
        this.layer.classList.add('no-anim');
        this.place(d.el, sq);
        void this.layer.offsetWidth;
        this.layer.classList.remove('no-anim');
        this.clearSelection();
        this.h.onMove(d.sq, sq);
      } else if (d.el) {
        this.place(d.el, d.sq);
      }
    }

    setFocus(sq, focus) {
      this.squares.get(this.focusSq).tabIndex = -1;
      this.focusSq = sq;
      const b = this.squares.get(sq);
      b.tabIndex = 0;
      if (focus) b.focus();
    }

    onKey(e) {
      if (!this.promo.hidden) return;
      const step = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (step) {
        const s = this.flipped ? -1 : 1;
        const f = Math.max(0, Math.min(7, (this.focusSq & 7) + step[0] * s));
        const r = Math.max(0, Math.min(7, (this.focusSq >> 4) + step[1] * s));
        this.setFocus((r << 4) + f, true);
        e.preventDefault();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.classList && e.target.classList.contains('sq')) {
          this.activate(this.focusSq);
          e.preventDefault();
        }
      } else if (e.key === 'Escape') this.clearSelection();
    }

    /** Fragt bei einer Bauernumwandlung nach der gewünschten Figur. Liefert 5, 4, 3, 2 oder null. */
    askPromotion(side, sq) {
      return new Promise((resolve) => {
        const [x, y] = this.xy(sq);
        const box = this.promo;
        box.textContent = '';
        box.hidden = false;
        box.style.left = (x * 12.5) + '%';
        box.style.top = y === 0 ? '0' : 'auto';
        box.style.bottom = y === 0 ? 'auto' : '0';
        const done = (v) => {
          box.hidden = true;
          document.removeEventListener('pointerdown', outside, true);
          document.removeEventListener('keydown', esc, true);
          resolve(v);
        };
        const outside = (ev) => { if (!box.contains(ev.target)) { ev.stopPropagation(); done(null); } };
        const esc = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); done(null); } };
        for (const type of [5, 2, 4, 3]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'promo-btn';
          b.setAttribute('aria-label', t('Umwandeln in ' + NAME[type], 'Promote to ' + NAME_EN[type]));
          b.style.backgroundImage = `url("${this.assetBase}${IMG[type | (side << 3)]}.svg")`;
          b.addEventListener('click', () => done(type));
          box.appendChild(b);
        }
        setTimeout(() => {
          document.addEventListener('pointerdown', outside, true);
          document.addEventListener('keydown', esc, true);
          box.firstChild.focus();
        }, 0);
      });
    }

    // ---------- Pfeile und Markierungen ----------

    /**
     * arrows: [{from, to, kind}] mit kind 'plan' | 'alt' | 'danger' | 'preview'; marks: [{sq, kind}] – ein Ring ums Feld,
     * mit kind 'zone' stattdessen das ganze Feld getönt (für Feldergruppen wie das Bauernquadrat oder Schlüsselfelder).
     */
    setArrows(arrows, marks) {
      this.arrows = arrows || [];
      this.marks = marks || [];
      this.drawArrows();
    }

    drawArrows() {
      const svg = this.svg;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      for (const m of this.marks || []) {
        const [x, y] = this.xy(m.sq);
        if (m.kind === 'zone') {
          const r = document.createElementNS(SVG_NS, 'rect');
          r.setAttribute('x', x + 0.04); r.setAttribute('y', y + 0.04); r.setAttribute('width', 0.92); r.setAttribute('height', 0.92); r.setAttribute('rx', 0.08);
          r.setAttribute('class', 'mark-zone');
          svg.appendChild(r);
          continue;
        }
        const c = document.createElementNS(SVG_NS, 'circle');
        c.setAttribute('cx', x + 0.5); c.setAttribute('cy', y + 0.5); c.setAttribute('r', 0.44);
        c.setAttribute('class', 'mark mark-' + m.kind);
        svg.appendChild(c);
      }
      for (const a of this.arrows || []) {
        const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to);
        const ax = x1 + 0.5, ay = y1 + 0.5, bx = x2 + 0.5, by = y2 + 0.5;
        const len = Math.hypot(bx - ax, by - ay);
        if (!len) continue;
        const ux = (bx - ax) / len, uy = (by - ay) / len;
        const head = 0.42, w = 0.085, hw = 0.24, startGap = 0.3;
        const sx = ax + ux * startGap, sy = ay + uy * startGap;
        const ex = bx - ux * head, ey = by - uy * head;
        const px = -uy, py = ux;
        const pts = [
          [sx + px * w, sy + py * w], [ex + px * w, ey + py * w], [ex + px * hw, ey + py * hw],
          [bx - ux * 0.06, by - uy * 0.06],
          [ex - px * hw, ey - py * hw], [ex - px * w, ey - py * w], [sx - px * w, sy - py * w],
        ];
        const poly = document.createElementNS(SVG_NS, 'polygon');
        poly.setAttribute('points', pts.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' '));
        poly.setAttribute('class', 'arrow arrow-' + a.kind);
        svg.appendChild(poly);
      }
    }
  }

  SC.BoardView = BoardView;
  SC.pieceImage = (code) => IMG[code];
})(typeof self !== 'undefined' ? self : globalThis);
