/* Schachcoach – Lernstand: Partiearchiv, Fehlersammlung mit Wiederholungsplan, Ergebnisse der Eröffnungsübungen.
 * Reine Funktionen ohne Speicherzugriff; app.js legt das Ergebnis lokal ab. Alle Eingaben werden geprüft. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};

  const MAX_GAMES = 200, MAX_BANK = 60;
  const DAY = 86400000;
  /** Abstand bis zur nächsten Wiederholung nach der 1., 2., 3. richtigen Lösung; danach gilt die Aufgabe als gelernt. */
  const INTERVALS = [1 * DAY, 4 * DAY, 12 * DAY];
  const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

  function empty() { return { v: 1, games: [], bank: [], drills: {} }; }

  const int = (x, lo, hi, dflt) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : dflt);
  const str = (x, max) => (typeof x === 'string' ? x.slice(0, max) : '');

  function sanitize(raw) {
    const p = empty();
    if (!raw || typeof raw !== 'object') return p;
    if (Array.isArray(raw.games)) {
      for (const g of raw.games.slice(-MAX_GAMES)) {
        if (!g || typeof g !== 'object') continue;
        if (!['w', 'd', 'l'].includes(g.res)) continue;
        p.games.push({
          id: str(g.id, 40), t: int(g.t, 0, 1e14, 0), op: str(g.op, 40), side: g.side === 1 ? 1 : 0,
          level: int(g.level, 1, 6, 1), res: g.res, acc: g.acc === null ? null : int(g.acc, 0, 100, null),
          n: int(g.n, 0, 400, 0), book: int(g.book, 0, 400, 0), mis: int(g.mis, 0, 400, 0), bl: int(g.bl, 0, 400, 0),
        });
      }
    }
    if (Array.isArray(raw.bank)) {
      for (const b of raw.bank.slice(-MAX_BANK)) {
        if (!b || typeof b !== 'object' || !Array.isArray(b.moves) || b.moves.length > 400) continue;
        if (!b.moves.every((u) => typeof u === 'string' && UCI.test(u))) continue;
        if (typeof b.bad !== 'string' || !UCI.test(b.bad) || typeof b.best !== 'string' || !UCI.test(b.best)) continue;
        p.bank.push({
          id: b.moves.join(''), moves: b.moves.slice(), side: b.side === 1 ? 1 : 0, bad: b.bad, best: b.best,
          op: str(b.op, 40), q: b.q === 'blunder' ? 'blunder' : 'mistake', t: int(b.t, 0, 1e14, 0),
          ok: int(b.ok, 0, 9, 0), due: int(b.due, 0, 1e14, 0),
        });
      }
    }
    if (raw.drills && typeof raw.drills === 'object') {
      for (const k of Object.keys(raw.drills).slice(0, 60)) {
        const d = raw.drills[k];
        if (!d || typeof d !== 'object') continue;
        p.drills[str(k, 40)] = {
          runs: int(d.runs, 0, 1e6, 0), known: int(d.known, 0, 400, 0), total: int(d.total, 0, 400, 0),
          best: int(d.best, 0, 100, 0), t: int(d.t, 0, 1e14, 0),
        };
      }
    }
    return p;
  }

  /** Legt eine beendete Partie ab oder aktualisiert sie (gleiche id), z. B. wenn ein Urteil nachträglich eintrifft. */
  function recordGame(p, entry) {
    const i = p.games.findIndex((g) => g.id === entry.id);
    if (i >= 0) p.games[i] = entry; else p.games.push(entry);
    if (p.games.length > MAX_GAMES) p.games.splice(0, p.games.length - MAX_GAMES);
    return p;
  }

  /** Nimmt einen Fehler aus einer Partie in die Sammlung auf. Dieselbe Stellung gibt es nur einmal. */
  function addMistake(p, item, now) {
    const id = item.moves.join('');
    const old = p.bank.find((b) => b.id === id);
    if (old) {
      // derselbe Fehler noch einmal: Wiederholung beginnt von vorn
      old.ok = 0; old.due = now; old.bad = item.bad; old.best = item.best; old.q = item.q; old.t = now;
      return p;
    }
    p.bank.push({ id, moves: item.moves.slice(), side: item.side, bad: item.bad, best: item.best, op: item.op, q: item.q, t: now, ok: 0, due: now });
    if (p.bank.length > MAX_BANK) {
      // zuerst die am weitesten gelernten, dann die ältesten Aufgaben entfernen
      p.bank.sort((a, b) => (a.ok - b.ok) || (b.t - a.t));
      p.bank.length = MAX_BANK;
    }
    return p;
  }

  function removeMistake(p, id) { p.bank = p.bank.filter((b) => b.id !== id); return p; }

  /** Fällige Aufgaben, die dringendsten zuerst. */
  function due(p, now) {
    return p.bank.filter((b) => b.due <= now).sort((a, b) => (a.ok - b.ok) || (a.due - b.due));
  }

  /** Trägt das Ergebnis einer Aufgabe ein. Liefert 'learned', wenn sie die Sammlung verlässt. */
  function grade(p, id, success, now) {
    const b = p.bank.find((x) => x.id === id);
    if (!b) return 'gone';
    if (!success) { b.ok = 0; b.due = now; return 'again'; }
    b.ok += 1;
    if (b.ok > INTERVALS.length) { removeMistake(p, id); return 'learned'; }
    b.due = now + INTERVALS[b.ok - 1];
    return 'later';
  }

  function drillResult(p, opId, known, total, now) {
    const d = p.drills[opId] || (p.drills[opId] = { runs: 0, known: 0, total: 0, best: 0, t: 0 });
    d.runs += 1; d.known = known; d.total = total; d.t = now;
    d.best = Math.max(d.best, total ? Math.round((known / total) * 100) : 0);
    return p;
  }

  const mean = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);

  function stats(p) {
    const games = p.games;
    const count = (list) => ({ n: list.length, w: list.filter((g) => g.res === 'w').length, d: list.filter((g) => g.res === 'd').length, l: list.filter((g) => g.res === 'l').length });
    const accOf = (list) => mean(list.filter((g) => typeof g.acc === 'number').map((g) => g.acc));
    const rated = games.filter((g) => typeof g.acc === 'number');
    const recent = rated.slice(-5), before = rated.slice(-10, -5);
    const byOp = {};
    for (const g of games) (byOp[g.op] || (byOp[g.op] = [])).push(g);
    const openings = Object.keys(byOp).map((op) => Object.assign({ op, acc: accOf(byOp[op]), book: mean(byOp[op].map((g) => g.book)) }, count(byOp[op])))
      .sort((a, b) => b.n - a.n);
    return Object.assign(count(games), {
      acc: accOf(games), accRecent: accOf(recent), accBefore: before.length >= 3 ? accOf(before) : null,
      series: rated.slice(-20).map((g) => g.acc), openings,
      mistakesPerGame: games.length ? Math.round((games.reduce((a, g) => a + g.mis + g.bl, 0) / games.length) * 10) / 10 : null,
    });
  }

  SC.Profile = { empty, sanitize, recordGame, addMistake, removeMistake, due, grade, drillResult, stats, INTERVALS, DAY };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Profile;
})(typeof self !== 'undefined' ? self : globalThis);
