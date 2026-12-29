/* Schachcoach – Lernstand: Partiearchiv, Fehlersammlung mit Wiederholungsplan, Ergebnisse der Eröffnungsübungen,
 * Tatsachen für den Lernpfad (path.js).
 * Reine Funktionen ohne Speicherzugriff; app.js legt das Ergebnis lokal ab. Alle Eingaben werden geprüft.
 *
 * Felder, die später hinzugekommen sind (ältere Lernstände laden ohne sie, die Werte sind dann leer bzw. 0):
 *   games[].loy    Eröffnungstreue des Computers in dieser Partie: 'high' | 'mid' | 'low' | '' (unbekannt)
 *   drills[id]     runsMain/bestMain und runsVary/bestVary: Durchgänge und Bestwert getrennt nach „Hauptvariante“ und
 *                  „mit Abweichungen“; runs/best zählen weiterhin alles zusammen
 *   path[id][key]  Zahlen je Eröffnung für den Lernpfad, z. B. idea = wie weit die Hauptvariante durchgespielt wurde
 *   predict        „Vorausdenken“: beantwortete Fragen (n) und richtige Antworten (ok), getrennt nach reply („Was
 *                  antwortet der Gegner?“) und plan („Welcher Plan passt jetzt?“); log: die letzten Antworten als
 *                  Folge aus '1' (richtig) und '0' (falsch), die jüngste zuletzt
 *   traps[id]      Fallen-Training (traps.js): seen = wie oft die Aufgabe bearbeitet wurde, ok = davon auf Anhieb gelöst,
 *                  streak = richtige Lösungen in Folge (bestimmt den Abstand bis zur Wiederholung), t = zuletzt
 *                  bearbeitet, due = nächste Wiederholung. Welche Kennungen es gibt, weiß nur traps.js: Unbekannte
 *                  Einträge bleiben beim Laden stehen (begrenzt) und werden mit pruneTraps() entfernt.
 *   imports        Eigene Partien, die eingelesen wurden (PGN, siehe pgn.js) – bewusst getrennt vom Partiearchiv `games`,
 *                  damit Lernpfad, Statistik und die Vorschläge des Coachs nur gespielte Partien sehen.
 *                  names: bis zu 5 Namen, unter denen der Lernende anderswo spielt (der zuletzt bestätigte zuerst);
 *                  list: die letzten 10 eingelesenen Partien, die jüngste zuletzt, je Eintrag { id, t, white, black, date,
 *                  event, result ('1-0' | '0-1' | '1/2-1/2' | '*'), term (Kopfzeile Termination), side, op (Eröffnung des
 *                  Rückblicks, 'frei' = ohne Buch), acc, n, mis, bl, part (nur ein lesbarer Anfang), moves (Züge als
 *                  „e2e4 e7e5 …“, höchstens 600) }. Namen und Kopfzeilen stammen aus fremden Dateien: Sie werden gekürzt
 *                  und von Steuerzeichen befreit; die Züge prüft app.js vor dem Öffnen noch einmal mit SC.Pgn.sanitizeGame.
 *   endgames[id]   Endspiel-Grundlagen (endgames.js): done = wie viele Aufgaben der Lektion der Reihe nach gelöst sind,
 *                  best = beste Wertung 0…100, t = zuletzt geübt. Welche Lektionen es gibt und wie viele Aufgaben sie
 *                  haben, weiß nur endgames.js: app.js prüft das Feld beim Laden noch einmal mit
 *                  SC.Endgames.sanitizeProgress (unbekannte Lektionen fallen dort weg). */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};

  const MAX_GAMES = 200, MAX_BANK = 60;
  const DAY = 86400000;
  /** Abstand bis zur nächsten Wiederholung nach der 1., 2., 3. richtigen Lösung; danach gilt die Aufgabe als gelernt. */
  const INTERVALS = [1 * DAY, 4 * DAY, 12 * DAY];
  const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
  const LOYALTIES = ['high', 'mid', 'low'];
  /** Lernpfad: Kennung einer Eröffnung, Name einer Tatsache, Obergrenzen. */
  const OP_ID = /^[a-z0-9][a-z0-9-]{0,39}$/, FACT_KEY = /^[a-z][A-Za-z0-9]{0,19}$/;
  const MAX_PATHS = 60, MAX_FACTS = 16, MAX_FACT = 1e14;
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  /** Vorausdenken: Arten von Fragen, Länge des Verlaufs und Größe eines Abschnitts der Verlaufslinie. */
  const PREDICT_KINDS = ['reply', 'plan'], MAX_LOG = 60, LOG_BLOCK = 6, MAX_COUNT = 1e6;
  /** Fallen-Training: Kennung einer Falle und Obergrenze für die Zahl der Einträge. */
  const TRAP_ID = /^[a-z0-9][a-z0-9-]{0,59}$/, MAX_TRAPS = 300, MAX_STREAK = 9;
  /** Eingelesene Partien: Obergrenzen für Liste, Namen, Textlängen und Züge. */
  const MAX_IMPORTS = 10, MAX_NAMES = 5, NAME_LEN = 40, HEAD_LEN = 60, MAX_IMPORT_PLIES = 600;
  const PGN_RESULTS = ['1-0', '0-1', '1/2-1/2', '*'];
  /** Endspiel-Grundlagen: Kennung einer Lektion, Obergrenzen für Einträge und gelöste Aufgaben. */
  const LESSON_ID = /^[a-z][a-z0-9-]{0,19}$/, MAX_LESSONS = 24, MAX_LESSON_STEPS = 20;

  function emptyPredict() { return { reply: { n: 0, ok: 0 }, plan: { n: 0, ok: 0 }, log: '' }; }
  function emptyImports() { return { names: [], list: [] }; }
  function empty() { return { v: 1, games: [], bank: [], drills: {}, path: {}, predict: emptyPredict(), traps: {}, imports: emptyImports(), endgames: {} }; }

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
          loy: LOYALTIES.includes(g.loy) ? g.loy : '',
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
          runsMain: int(d.runsMain, 0, 1e6, 0), bestMain: int(d.bestMain, 0, 100, 0),
          runsVary: int(d.runsVary, 0, 1e6, 0), bestVary: int(d.bestVary, 0, 100, 0),
        };
      }
    }
    if (raw.path && typeof raw.path === 'object' && !Array.isArray(raw.path)) {
      for (const id of Object.keys(raw.path)) {
        const src = raw.path[id];
        if (!OP_ID.test(id) || !src || typeof src !== 'object' || Array.isArray(src)) continue;
        if (Object.keys(p.path).length >= MAX_PATHS) break;
        const facts = {};
        for (const key of Object.keys(src)) {
          if (!FACT_KEY.test(key) || !Number.isFinite(src[key])) continue;
          if (Object.keys(facts).length >= MAX_FACTS) break;
          facts[key] = int(src[key], 0, MAX_FACT, 0);
        }
        if (Object.keys(facts).length) p.path[id] = facts;
      }
    }
    const pr = raw.predict;
    if (pr && typeof pr === 'object' && !Array.isArray(pr)) {
      for (const kind of PREDICT_KINDS) {
        const c = pr[kind];
        if (!c || typeof c !== 'object') continue;
        const n = int(c.n, 0, MAX_COUNT, 0);
        p.predict[kind] = { n, ok: Math.min(n, int(c.ok, 0, MAX_COUNT, 0)) };
      }
      if (typeof pr.log === 'string') p.predict.log = pr.log.replace(/[^01]/g, '').slice(-MAX_LOG);
    }
    if (raw.traps && typeof raw.traps === 'object' && !Array.isArray(raw.traps)) {
      let count = 0;
      for (const id of Object.keys(raw.traps)) {
        const e = raw.traps[id];
        if (!TRAP_ID.test(id) || !e || typeof e !== 'object' || Array.isArray(e)) continue;
        if (count >= MAX_TRAPS) break;
        const seen = int(e.seen, 0, MAX_COUNT, 0), ok = Math.min(seen, int(e.ok, 0, MAX_COUNT, 0));
        p.traps[id] = { seen, ok, streak: Math.min(ok, int(e.streak, 0, MAX_STREAK, 0)), t: int(e.t, 0, 1e14, 0), due: int(e.due, 0, 1e14, 0) };
        count++;
      }
    }
    if (raw.endgames && typeof raw.endgames === 'object' && !Array.isArray(raw.endgames)) {
      let count = 0;
      for (const id of Object.keys(raw.endgames)) {
        const e = raw.endgames[id];
        if (!LESSON_ID.test(id) || !e || typeof e !== 'object' || Array.isArray(e)) continue;
        if (count >= MAX_LESSONS) break;
        p.endgames[id] = { done: int(e.done, 0, MAX_LESSON_STEPS, 0), best: int(e.best, 0, 100, 0), t: int(e.t, 0, 1e14, 0) };
        count++;
      }
    }
    const im = raw.imports;
    if (im && typeof im === 'object' && !Array.isArray(im)) {
      if (Array.isArray(im.names)) {
        for (const x of im.names.slice(0, 4 * MAX_NAMES)) {
          const name = cleanText(x, NAME_LEN);
          if (name && p.imports.names.length < MAX_NAMES && !p.imports.names.some((y) => sameName(y, name))) p.imports.names.push(name);
        }
      }
      if (Array.isArray(im.list)) {
        for (const x of im.list.slice(-MAX_IMPORTS)) { const e = cleanImport(x); if (e) p.imports.list.push(e); }
      }
    }
    return p;
  }

  // ---------- Eingelesene Partien ----------

  /** Text aus fremder Quelle (Kopfzeilen einer PGN-Datei): ohne Steuer- und Richtungszeichen, Leerraum zusammengefasst, gekürzt. */
  function cleanText(x, max) {
    if (typeof x !== 'string') return '';
    return x.slice(0, 4 * max).replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
  }
  const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
  /** Zugfolge „e2e4 e7e5 …“ prüfen (nur die Form; ob die Züge regelgerecht sind, prüft SC.Pgn.sanitizeGame). */
  function cleanMoves(x) {
    const list = Array.isArray(x) ? x : typeof x === 'string' ? (x.length > 6 * MAX_IMPORT_PLIES ? null : x.split(' ').filter(Boolean)) : null;
    if (!list || !list.length || list.length > MAX_IMPORT_PLIES || !list.every((u) => typeof u === 'string' && UCI.test(u))) return '';
    return list.join(' ');
  }
  function cleanImport(x) {
    if (!x || typeof x !== 'object') return null;
    const moves = cleanMoves(x.moves);
    if (!moves) return null;
    return {
      id: typeof x.id === 'string' && /^[a-z0-9]{1,40}$/.test(x.id) ? x.id : 'i' + int(x.t, 0, 1e14, 0).toString(36),
      t: int(x.t, 0, 1e14, 0), white: cleanText(x.white, HEAD_LEN), black: cleanText(x.black, HEAD_LEN), date: cleanText(x.date, 20),
      event: cleanText(x.event, HEAD_LEN), result: PGN_RESULTS.includes(x.result) ? x.result : '*', term: cleanText(x.term, HEAD_LEN),
      side: x.side === 1 ? 1 : 0, op: typeof x.op === 'string' && OP_ID.test(x.op) ? x.op : 'frei', acc: Number.isFinite(x.acc) ? int(x.acc, 0, 100, null) : null,
      n: int(x.n, 0, 400, 0), mis: int(x.mis, 0, 400, 0), bl: int(x.bl, 0, 400, 0), part: x.part === true, moves,
    };
  }
  function importsOf(p) {
    if (!p.imports || typeof p.imports !== 'object' || Array.isArray(p.imports)) p.imports = emptyImports();
    if (!Array.isArray(p.imports.names)) p.imports.names = [];
    if (!Array.isArray(p.imports.list)) p.imports.list = [];
    return p.imports;
  }

  /** Namen, unter denen der Lernende anderswo spielt – der zuletzt bestätigte zuerst. */
  function importNames(p) { return p && typeof p === 'object' ? importsOf(p).names.slice() : []; }

  /**
   * Merkt einen bestätigten Namen (höchstens fünf; der neue rückt nach vorn, der älteste fällt weg). Platzhalter wie „?“
   * oder „Anonymous“ sagen nichts über den Lernenden und werden nicht gemerkt. Liefert true, wenn der Name jetzt vorn steht.
   */
  function importName(p, name) {
    if (!p || typeof p !== 'object') return false;
    const clean = cleanText(name, NAME_LEN);
    if (!clean || /^(\?+|-+|anonymous|anonym|nn|n\.n\.|unknown|unbekannt)$/i.test(clean)) return false;
    const im = importsOf(p);
    im.names = [clean].concat(im.names.filter((x) => typeof x === 'string' && !sameName(x, clean))).slice(0, MAX_NAMES);
    return true;
  }

  /**
   * Legt eine eingelesene Partie in der Liste ab (höchstens zehn, die älteste fällt weg). Dieselbe Partie (gleiche Züge
   * und gleiche Namen) gibt es nur einmal: Sie wird aktualisiert und rückt ans Ende. Liefert den Eintrag oder null.
   */
  function importAdd(p, entry, now) {
    if (!p || typeof p !== 'object') return null;
    const e = cleanImport(Object.assign({}, entry, { t: now }));
    if (!e) return null;
    const im = importsOf(p);
    const old = im.list.find((x) => x && x.moves === e.moves && x.white === e.white && x.black === e.black);
    if (old) e.id = old.id;
    else if (!entry || typeof entry.id !== 'string' || !/^[a-z0-9]{1,40}$/.test(entry.id) || im.list.some((x) => x && x.id === e.id)) e.id = 'i' + int(now, 0, 1e14, 0).toString(36) + Math.floor(Math.random() * 46656).toString(36);
    im.list = im.list.filter((x) => x && x !== old).concat([e]).slice(-MAX_IMPORTS);
    return e;
  }

  /** Die eingelesenen Partien, die jüngste zuerst. */
  function importList(p) { return p && typeof p === 'object' ? importsOf(p).list.slice().reverse() : []; }

  /** Vergisst gemerkte Namen und eingelesene Partien. Liefert true, wenn es etwas zu vergessen gab. */
  function importsClear(p) {
    if (!p || typeof p !== 'object') return false;
    const im = importsOf(p), had = im.names.length + im.list.length > 0;
    p.imports = emptyImports();
    return had;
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

  /**
   * Trägt einen Übungsdurchgang ein. `vary`: false = Hauptvariante, true = mit Abweichungen; ohne Angabe zählt der
   * Durchgang nur in der Gesamtwertung (so riefen ältere Fassungen diese Funktion auf).
   */
  function drillResult(p, opId, known, total, now, vary) {
    const d = p.drills[opId] || (p.drills[opId] = { runs: 0, known: 0, total: 0, best: 0, t: 0, runsMain: 0, bestMain: 0, runsVary: 0, bestVary: 0 });
    const score = total ? Math.round((known / total) * 100) : 0;
    d.runs += 1; d.known = known; d.total = total; d.t = now;
    d.best = Math.max(d.best, score);
    if (vary === true) { d.runsVary = (d.runsVary || 0) + 1; d.bestVary = Math.max(d.bestVary || 0, score); }
    else if (vary === false) { d.runsMain = (d.runsMain || 0) + 1; d.bestMain = Math.max(d.bestMain || 0, score); }
    return p;
  }

  /** Lernpfad: gespeicherte Zahl zu einer Eröffnung (0, wenn es sie nicht gibt). */
  function fact(p, opId, key) {
    const facts = p && p.path && typeof opId === 'string' && has(p.path, opId) ? p.path[opId] : null;
    return facts && typeof key === 'string' && has(facts, key) && Number.isFinite(facts[key]) ? facts[key] : 0;
  }

  /**
   * Lernpfad: hält eine Zahl zu einer Eröffnung fest. mode 'max' (Vorgabe): nur ein höherer Wert ersetzt den alten;
   * 'set': ersetzen; 'add': dazuzählen. Unzulässige Kennungen, Namen oder Werte werden abgelehnt.
   * Liefert true, wenn sich der gespeicherte Wert geändert hat.
   */
  function setFact(p, opId, key, value, mode) {
    if (!p || typeof p !== 'object' || typeof opId !== 'string' || !OP_ID.test(opId)) return false;
    if (typeof key !== 'string' || !FACT_KEY.test(key) || !Number.isFinite(value)) return false;
    if (!p.path || typeof p.path !== 'object' || Array.isArray(p.path)) p.path = {};
    const known = has(p.path, opId) && p.path[opId] && typeof p.path[opId] === 'object';
    if (!known && Object.keys(p.path).length >= MAX_PATHS) return false;
    const facts = known ? p.path[opId] : {};
    const exists = has(facts, key);
    if (!exists && Object.keys(facts).length >= MAX_FACTS) return false;
    const old = exists && Number.isFinite(facts[key]) ? facts[key] : 0;
    const v = int(mode === 'add' ? old + value : mode === 'set' ? value : Math.max(old, value), 0, MAX_FACT, 0);
    if (exists && v === old) return false;
    if (!exists && v === 0 && mode !== 'set') return false;
    facts[key] = v;
    p.path[opId] = facts;
    return true;
  }

  /** Vorausdenken: trägt eine beantwortete Frage ein. kind: 'reply' | 'plan'. Liefert true, wenn gezählt wurde. */
  function predictAnswer(p, kind, right) {
    if (!p || typeof p !== 'object' || !PREDICT_KINDS.includes(kind)) return false;
    if (!p.predict || typeof p.predict !== 'object') p.predict = emptyPredict();
    const c = p.predict[kind] && typeof p.predict[kind] === 'object' ? p.predict[kind] : (p.predict[kind] = { n: 0, ok: 0 });
    c.n = int(c.n, 0, MAX_COUNT, 0); c.ok = Math.min(c.n, int(c.ok, 0, MAX_COUNT, 0));
    if (c.n >= MAX_COUNT) return false;
    c.n += 1;
    if (right) c.ok += 1;
    p.predict.log = ((typeof p.predict.log === 'string' ? p.predict.log : '') + (right ? '1' : '0')).slice(-MAX_LOG);
    return true;
  }

  /**
   * Vorausdenken in Zahlen: { n, ok, reply: { n, ok }, plan: { n, ok }, series }. series: Trefferquote in Prozent je
   * Abschnitt von sechs aufeinanderfolgenden Antworten (älteste zuerst) – erst ab drei vollen Abschnitten lohnt eine Linie.
   */
  function predictStats(p) {
    const pr = p && p.predict && typeof p.predict === 'object' ? p.predict : emptyPredict();
    const of = (kind) => {
      const c = pr[kind] && typeof pr[kind] === 'object' ? pr[kind] : {};
      const n = int(c.n, 0, MAX_COUNT, 0);
      return { n, ok: Math.min(n, int(c.ok, 0, MAX_COUNT, 0)) };
    };
    const reply = of('reply'), plan = of('plan');
    const log = typeof pr.log === 'string' ? pr.log.replace(/[^01]/g, '').slice(-MAX_LOG) : '';
    const series = [];
    // volle Abschnitte, vom jüngsten Eintrag aus gezählt: Ein angefangener Abschnitt am Anfang bleibt weg
    for (let end = log.length; end - LOG_BLOCK >= 0; end -= LOG_BLOCK) {
      const part = log.slice(end - LOG_BLOCK, end);
      series.unshift(Math.round((part.split('1').length - 1) / LOG_BLOCK * 100));
    }
    return { n: reply.n + plan.n, ok: reply.ok + plan.ok, reply, plan, series };
  }

  // ---------- Fallen-Training ----------

  /** Stand einer Falle ({ seen, ok, streak, t, due }) oder null, wenn sie noch nie vorkam. */
  function trapEntry(p, id) {
    const all = p && p.traps && typeof p.traps === 'object' && !Array.isArray(p.traps) ? p.traps : null;
    const e = all && typeof id === 'string' && has(all, id) ? all[id] : null;
    return e && typeof e === 'object' ? e : null;
  }
  /** Eintrag zum Verändern; legt ihn bei Bedarf an. null bei unzulässiger Kennung oder voller Liste. */
  function trapSlot(p, id) {
    if (!p || typeof p !== 'object' || typeof id !== 'string' || !TRAP_ID.test(id)) return null;
    if (!p.traps || typeof p.traps !== 'object' || Array.isArray(p.traps)) p.traps = {};
    const old = trapEntry(p, id);
    if (old) {
      old.seen = int(old.seen, 0, MAX_COUNT, 0); old.ok = Math.min(old.seen, int(old.ok, 0, MAX_COUNT, 0));
      old.streak = Math.min(old.ok, int(old.streak, 0, MAX_STREAK, 0));
      return old;
    }
    if (Object.keys(p.traps).length >= MAX_TRAPS) return null;
    return (p.traps[id] = { seen: 0, ok: 0, streak: 0, t: 0, due: 0 });
  }

  /**
   * Trägt eine bearbeitete Fallen-Aufgabe ein. `firstTry`: auf Anhieb gelöst (kein Fehlversuch, kein Tipp, keine gezeigte
   * Lösung). Die Wiederholung folgt denselben Abständen wie das Fehlertraining (INTERVALS). Liefert 'later' (kommt in
   * ein paar Tagen wieder), 'learned' (viermal in Folge auf Anhieb: keine Wiederholung mehr), 'again' (nicht auf Anhieb:
   * sofort wieder fällig) oder '' (nicht eingetragen).
   */
  function trapResult(p, id, firstTry, now) {
    const e = trapSlot(p, id);
    if (!e) return '';
    now = int(now, 0, 1e14, 0);
    e.seen = Math.min(MAX_COUNT, e.seen + 1); e.t = now;
    if (!firstTry) { e.streak = 0; e.due = now; return 'again'; }
    e.ok = Math.min(e.seen, e.ok + 1);
    e.streak = Math.min(MAX_STREAK, e.streak + 1);
    if (e.streak > INTERVALS.length) { e.due = 0; return 'learned'; }
    e.due = now + INTERVALS[e.streak - 1];
    return 'later';
  }

  /** In einer Partie in die Falle getappt: Sie ist sofort (wieder) fällig, die Folge richtiger Lösungen beginnt neu. */
  function trapDue(p, id, now) {
    const e = trapSlot(p, id);
    if (!e) return false;
    e.streak = 0; e.due = e.t = int(now, 0, 1e14, 0);
    return true;
  }

  /** Steht die Falle zur Wiederholung an? Nur Fallen, die schon vorkamen und nicht als gelernt gelten. */
  function trapIsDue(p, id, now) {
    const e = trapEntry(p, id);
    return !!e && !(e.streak > INTERVALS.length) && !(e.due > now);
  }
  /** Wurde die Falle schon einmal auf Anhieb gelöst? */
  function trapSolved(p, id) { const e = trapEntry(p, id); return !!e && e.ok > 0; }

  /** Entfernt Einträge zu Fallen, die es nicht (mehr) gibt. `known`: Liste der gültigen Kennungen. Liefert die Anzahl. */
  function pruneTraps(p, known) {
    if (!p || !p.traps || typeof p.traps !== 'object' || !Array.isArray(known)) return 0;
    let n = 0;
    for (const id of Object.keys(p.traps)) if (!known.includes(id)) { delete p.traps[id]; n++; }
    return n;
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

  SC.Profile = {
    empty, sanitize, recordGame, addMistake, removeMistake, due, grade, drillResult, fact, setFact, stats, predictAnswer, predictStats,
    trapEntry, trapResult, trapDue, trapIsDue, trapSolved, pruneTraps,
    importNames, importName, importAdd, importList, importsClear,
    INTERVALS, DAY,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Profile;
})(typeof self !== 'undefined' ? self : globalThis);
