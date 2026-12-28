/* Schachcoach – „Vorausdenken“: kurze Auswahlfragen mitten in der Partie („Was antwortet der Gegner?“,
 * „Welcher Plan passt jetzt?“). Hier steht nur die Logik: welche Antworten zur Wahl stehen, wann gefragt wird und
 * wie der Stand einer Partie geprüft wird. Reine Funktionen ohne Oberfläche, ohne Speicherzugriff und ohne Texte –
 * die Anzeige (app.js) und die Planbeschreibungen (coach.js) kommen von außen. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const C = SC.Chess;

  /** Einstellung „Vorausdenken“: aus, gelegentlich, oft. */
  const MODES = ['off', 'some', 'often'];
  const mode = (x) => (MODES.includes(x) ? x : 'off');
  const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
  const KEY = /^[a-z][A-Za-z]{0,19}$/;
  const SOURCES = ['book', 'engine', 'natural'];

  // ---------- Zufall ----------

  /** Wiederholbarer Zufallsgenerator (mulberry32) – für Tests und überall, wo dieselbe Frage wieder entstehen soll. */
  function seeded(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Gemischte Kopie (Fisher-Yates); `rng` liefert Zahlen in [0, 1). */
  function shuffle(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(rng() * (i + 1)));
      const x = out[i]; out[i] = out[j]; out[j] = x;
    }
    return out;
  }

  // ---------- Frage 1: „Was antwortet der Gegner?“ ----------

  /** Größter Schlaggewinn des Gegners, nachdem die Seite am Zug `m` gespielt hat (0 = es hängt nichts). */
  function risk(pos, m) {
    const side = pos.side, b = pos.board;
    pos.make(m);
    let worst = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p >> 3) !== side || (p & 7) === C.KING) continue;
      const gain = pos.see(sq, side ^ 1);
      if (gain > worst) worst = gain;
    }
    pos.unmake();
    return worst;
  }

  /** Lässt der Zug ein Matt in einem Zug zu? */
  function allowsMate(pos, m) {
    let mate = false;
    pos.make(m);
    for (const r of pos.legal()) {
      pos.make(r);
      mate = pos.inCheck() && !pos.legal().length;
      pos.unmake();
      if (mate) break;
    }
    pos.unmake();
    return mate;
  }

  /**
   * Warum sich die Frage nach dieser Antwort nicht lohnt: 'few' (höchstens zwei regelgerechte Züge), 'end' (Matt oder
   * Partieende), 'recapture' (das einzige Zurückschlagen auf dem Feld, auf dem gerade geschlagen wurde) – sonst ''.
   * `pos`: Stellung vor der Antwort (mit Zughistorie), `uci`: die Antwort.
   */
  function replyBlocked(pos, uci) {
    const m = pos.moveFromUci(uci);
    if (!m) return 'illegal';
    const legal = pos.legal();
    if (legal.length < 3) return 'few';
    pos.make(m);
    const over = !!pos.result() || !pos.legal().length;
    pos.unmake();
    if (over) return 'end';
    const last = pos.ply > 0 ? pos.hMove[pos.ply - 1] : 0;
    if (last && C.mCap(last) && C.mCap(m) && C.mTo(m) === C.mTo(last)
      && legal.filter((x) => C.mCap(x) && C.mTo(x) === C.mTo(last)).length === 1) return 'recapture';
    return '';
  }

  /** Wie naheliegend ist ein Zug als Antwort? Entwickeln, Schlagen, Rochieren und Zentrumszüge zuerst. */
  function naturalScore(pos, m) {
    const from = C.mFrom(m), to = C.mTo(m), side = pos.side, t = pos.board[from] & 7;
    const relRank = (sq) => (side === C.WHITE ? sq >> 4 : 7 - (sq >> 4));
    const file = to & 7, central = file >= 2 && file <= 5;
    if (C.mFlags(m) & C.F_CASTLE) return 60;
    if (C.mCap(m)) return 45 + Math.round(C.VALUE[C.mCap(m) & 7] / 100);
    if ((t === C.KNIGHT || t === C.BISHOP) && relRank(from) === 0) return 50 + (central ? 4 : 0);
    if (t === C.PAWN) return central && relRank(to) >= 2 && relRank(to) <= 4 ? 36 : 12;
    if (t === C.KING) return pos.inCheck() ? 30 : 2;
    if (t === C.QUEEN) return 14;
    if (t === C.ROOK) return 18;
    return 24;
  }

  /** Um so viel darf ein Kandidat des Rechenkerns hinter dessen bestem Zug liegen (in geeichten Hundertstelbauern). */
  const ENGINE_MARGIN = 150;
  /** So viel darf ein Ablenker höchstens einstellen (ein Bauer) – es sei denn, die tatsächliche Antwort stellt mehr ein. */
  const RISK_LIMIT = 100;

  /**
   * Die drei Antworten zur Wahl: der tatsächliche Zug und zwei Ablenker.
   * a: { pos (Stellung vor der Antwort, mit Historie), uci (tatsächliche Antwort), book (andere Buchzüge dieser
   *      Stellung: [{ uci }]), engine (Kandidaten des Rechenkerns für den Gegner: [{ move, score }], bester zuerst),
   *      rng }
   * Ablenker kommen der Reihe nach aus dem Buch, aus den Kandidaten des Rechenkerns und aus naheliegenden Zügen
   * (entwickeln, schlagen, rochieren, Zentrum). Nie regelwidrig, nie doppelt, und nichts Abwegiges: Ein Ablenker
   * stellt höchstens einen Bauern ein und lässt kein Matt in einem Zug zu – es sei denn, die tatsächliche Antwort tut
   * das selbst (dann dürfen die Ablenker so viel einstellen wie sie).
   * Liefert { options: [{ uci, src: 'real' | 'book' | 'engine' | 'natural' }], right: Index } – oder null, wenn die
   * Frage nicht lohnt (replyBlocked) oder keine drei vernünftigen Antworten zusammenkommen.
   */
  function replyOptions(a) {
    const pos = a && a.pos, rng = (a && a.rng) || Math.random;
    if (!pos || typeof a.uci !== 'string' || replyBlocked(pos, a.uci)) return null;
    const real = pos.moveFromUci(a.uci);
    const byUci = new Map(pos.legal().map((m) => [pos.uci(m), m]));
    const taken = new Set([a.uci]), out = [];
    const limit = Math.max(RISK_LIMIT, risk(pos, real)), realMate = allowsMate(pos, real);
    const sound = (m) => risk(pos, m) <= limit && (realMate || !allowsMate(pos, m));
    const add = (uci, src) => { taken.add(uci); out.push({ uci, src }); };
    const usable = (uci) => typeof uci === 'string' && byUci.has(uci) && !taken.has(uci);

    // 1. andere Buchzüge dieser Stellung (Theorie braucht keine weitere Prüfung)
    for (const e of shuffle((a.book || []).filter((x) => x && usable(x.uci)), rng)) {
      if (out.length < 2 && usable(e.uci)) add(e.uci, 'book');
    }
    // 2. weitere Kandidaten des Rechenkerns, solange sie nicht weit hinter seinem besten Zug liegen
    const lines = (a.engine || []).filter((l) => l && typeof l.move === 'string' && Number.isFinite(l.score));
    if (out.length < 2 && lines.length) {
      const best = Math.max(...lines.map((l) => l.score));
      const own = lines.find((l) => l.move === a.uci);
      for (const l of lines) {
        if (out.length >= 2) break;
        if (!usable(l.move)) continue;
        const close = best - l.score <= ENGINE_MARGIN || (own && l.score >= own.score - 30);
        if (close && sound(byUci.get(l.move))) add(l.move, 'engine');
      }
    }
    // 3. naheliegende Züge: unter den fünf natürlichsten entscheidet der Zufall; Züge, die nichts einstellen, gehen vor
    if (out.length < 2) {
      const ranked = [];
      for (const [uci, m] of byUci) {
        if (taken.has(uci)) continue;
        const promo = C.mPromo(m) & 7;
        if (promo && promo !== C.QUEEN) continue;
        const score = naturalScore(pos, m);
        if (score < 10) continue;
        const r = risk(pos, m);
        if (r > limit) continue;
        ranked.push({ uci, m, score: score - (r > 50 ? 25 : 0) });
      }
      ranked.sort((x, y) => (y.score - x.score) || (x.uci < y.uci ? -1 : 1));
      const top = [];
      for (const r of ranked) {
        if (top.length >= 5) break;
        if (realMate || !allowsMate(pos, r.m)) top.push(r);
      }
      for (const r of shuffle(top, rng)) if (out.length < 2) add(r.uci, 'natural');
    }
    if (out.length < 2) return null;
    const options = shuffle([{ uci: a.uci, src: 'real' }].concat(out), rng);
    return { options, right: options.findIndex((o) => o.src === 'real') };
  }

  /**
   * Soll nach dieser Antwort gefragt werden? a: { mode, ply (Halbzug der Antwort), last (Halbzug der letzten Frage,
   * anfangs -1), top (höchster Halbzug, zu dem in dieser Partie schon geantwortet wurde), instructive (Buchzug mit
   * Kommentar oder Antwort mit Drohung) }.
   * Nie zum ersten Zug. „oft“: immer. „gelegentlich“: frühestens jeden dritten eigenen Zug und dann zu einem
   * lehrreichen Moment; nach fünf Zügen ohne Frage auch ohne.
   */
  function wantsReply(a) {
    const m = mode(a && a.mode);
    if (m === 'off' || !Number.isInteger(a.ply) || a.ply < 3) return false;
    if (Number.isInteger(a.top) && a.ply <= a.top) return false;
    if (m === 'often') return true;
    const gap = (a.ply - (Number.isInteger(a.last) ? a.last : -1)) / 2;
    return gap >= 5 || (gap >= 3 && !!a.instructive);
  }

  // ---------- Frage 2: „Welcher Plan passt jetzt?“ ----------

  /**
   * Soll nach dem Plan gefragt werden? a: { mode, ply, key (Art des wichtigsten Planschritts), seen (Arten, nach
   * denen in dieser Partie schon gefragt wurde), lastPly (Halbzug der letzten Planfrage), justAsked (in diesem Zug
   * wurde schon nach der Antwort des Gegners gefragt) }.
   * Gefragt wird, wenn sich die Art des wichtigsten Planschritts ändert – also beim Verlassen des Buchs und bei jedem
   * neuen Charakter der Stellung –, jede Art höchstens einmal je Partie und nicht in den ersten drei Zügen.
   */
  function wantsPlan(a) {
    const m = mode(a && a.mode);
    if (m === 'off' || typeof a.key !== 'string' || !a.key || !Number.isInteger(a.ply) || a.ply < 6) return false;
    if (Array.isArray(a.seen) && a.seen.includes(a.key)) return false;
    if (m === 'some' && a.justAsked) return false;
    const last = Number.isInteger(a.lastPly) ? a.lastPly : -99;
    return a.ply - last >= (m === 'often' ? 4 : 10);
  }

  /**
   * Die drei Pläne zur Wahl. a: { top: { key, label }, pool: [{ key, label }] (Planarten, die hier nicht passen,
   * wahrscheinlichste Verwechslung zuerst – beides aus Coach.planChoices), rng }.
   * Liefert { options: [key, key, key], right: key } oder null, wenn es keinen Plan oder zu wenig Ablenker gibt.
   */
  function planOptions(a) {
    const top = a && a.top, rng = (a && a.rng) || Math.random;
    if (!top || typeof top.key !== 'string' || !top.key || !Array.isArray(a.pool)) return null;
    const others = [];
    for (const p of a.pool) {
      if (!p || typeof p.key !== 'string' || !p.key || p.key === top.key || !p.label || p.label === top.label) continue;
      if (!others.some((o) => o.key === p.key || o.label === p.label)) others.push(p);
    }
    if (others.length < 2) return null;
    const picked = shuffle(others.slice(0, 4), rng).slice(0, 2).map((p) => p.key);
    return { options: shuffle([top.key].concat(picked), rng), right: top.key };
  }

  // ---------- Stand einer Partie (wird mit der Partie gespeichert) ----------

  /**
   * r / p: [gefragt, richtig] für Antwort- und Planfragen dieser Partie; last / prev: Halbzug der letzten und der
   * vorletzten Antwortfrage; top: höchster Halbzug mit beantworteter Antwortfrage; keys: Planarten, nach denen schon
   * gefragt wurde; planPly: Halbzug der letzten Planfrage; hold: die zurückgehaltene Antwort einer offenen Frage.
   */
  function emptyGame() {
    return { r: [0, 0], p: [0, 0], last: -1, prev: -1, top: -1, keys: [], planPly: -99, hold: null };
  }
  const int = (x, lo, hi, dflt) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : dflt);
  const pairOf = (x) => {
    const n = Array.isArray(x) ? int(x[0], 0, 9999, 0) : 0;
    return [n, Array.isArray(x) ? Math.min(n, int(x[1], 0, 9999, 0)) : 0];
  };
  /** Geprüfter Stand aus dem Speicher; alles Unbekannte fällt auf den leeren Stand zurück. */
  function sanitizeGame(raw) {
    const g = emptyGame();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return g;
    g.r = pairOf(raw.r); g.p = pairOf(raw.p);
    g.last = int(raw.last, -1, 2000, -1); g.prev = int(raw.prev, -1, 2000, -1); g.top = int(raw.top, -1, 2000, -1);
    g.planPly = int(raw.planPly, -99, 2000, -99);
    if (Array.isArray(raw.keys)) {
      for (const k of raw.keys.slice(0, 40)) if (typeof k === 'string' && KEY.test(k) && !g.keys.includes(k)) g.keys.push(k);
    }
    const h = raw.hold;
    if (h && typeof h === 'object' && Number.isInteger(h.ply) && h.ply >= 0 && h.ply <= 2000 && typeof h.uci === 'string' && UCI.test(h.uci)) {
      g.hold = { ply: h.ply, uci: h.uci };
    }
    return g;
  }

  /** Geprüftes Ergebnis einer Antwortfrage (hängt am Zug des Computers) oder null. */
  function sanitizeReplyResult(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.opts) || raw.opts.length !== 3) return null;
    if (!raw.opts.every((u) => typeof u === 'string' && UCI.test(u)) || new Set(raw.opts).size !== 3) return null;
    if (typeof raw.real !== 'string' || !raw.opts.includes(raw.real)) return null;
    if (typeof raw.chosen !== 'string' || !raw.opts.includes(raw.chosen)) return null;
    return { opts: raw.opts.slice(), real: raw.real, chosen: raw.chosen, right: raw.chosen === raw.real, via: SOURCES.includes(raw.via) ? raw.via : '' };
  }

  /** Geprüftes Ergebnis einer Planfrage (hängt an der Stellung, in der gefragt wurde) oder null. */
  function sanitizePlanResult(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.opts) || raw.opts.length !== 3) return null;
    if (!raw.opts.every((k) => typeof k === 'string' && KEY.test(k)) || new Set(raw.opts).size !== 3) return null;
    if (typeof raw.right !== 'string' || !raw.opts.includes(raw.right)) return null;
    if (typeof raw.chosen !== 'string' || !raw.opts.includes(raw.chosen)) return null;
    return { opts: raw.opts.slice(), right: raw.right, chosen: raw.chosen };
  }

  SC.Predict = {
    MODES, mode, seeded, shuffle, risk, allowsMate, replyBlocked, naturalScore, replyOptions, wantsReply, wantsPlan, planOptions,
    emptyGame, sanitizeGame, sanitizeReplyResult, sanitizePlanResult, ENGINE_MARGIN, RISK_LIMIT,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Predict;
})(typeof self !== 'undefined' ? self : globalThis);
