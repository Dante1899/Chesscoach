/* Schachcoach – Lernpfad je Eröffnung: verbindet Strategie, Übungen und Partien zu einem geführten Kurs.
 * Reine Funktionen ohne Oberfläche und ohne Speicherzugriff. Texte stehen als Paar { de, en };
 * die Oberfläche wählt die Sprache erst beim Anzeigen.
 *
 * Die Stufen stehen in der Tabelle STAGES. Eine neue Stufe ist ein weiterer Eintrag (oder SC.Path.addStage):
 *   id        feste Kennung (wird nicht gespeichert, aber von Oberfläche und Tests benutzt)
 *   title     { de, en } – kurz, als Aufforderung („Hauptvariante üben“)
 *   text      { de, en } oder (facts) => { de, en } – eine Zeile: was zu tun ist
 *   done      (facts) => boolean – ist die Stufe geschafft?
 *   detail    optional, (facts) => { de, en } | null – Stand, z. B. „Bestes Ergebnis: 70 %“
 *   action    Beschreibung für die Oberfläche, was sie starten soll: { kind: 'preview' | 'drill' | 'game' | 'traps' | …, … }
 *   requires  optional, Kennungen von Stufen, ohne die diese Stufe gesperrt bleibt
 *   available optional, false oder (opening, facts) => boolean – „gibt es (hier) noch nicht“:
 *             solche Stufen erscheinen nicht und zählen nicht mit.
 * `facts` liefert SC.Path.facts(opening, profile): alles, was der Lernstand über diese Eröffnung weiß. Tatsachen, die
 * Partiearchiv und Übungsergebnisse nicht enthalten, legt SC.Path.record() im Lernstand ab (profile.path, siehe profile.js);
 * sie stehen in facts.extra. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  if (!SC.Profile && typeof module !== 'undefined' && module.exports) require('./profile.js');
  const L = (de, en) => ({ de, en });
  /** Text in beiden Sprachen aus einer Funktion, die die Sprache bekommt. */
  const both = (fn) => ({ de: fn('de'), en: fn('en') });
  const pct = (n, lang) => (lang === 'en' ? n + '%' : n + ' %');
  const num = (x) => (Number.isFinite(x) ? x : 0);
  const own = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);

  /** „Freies Spiel“ hat keine Theorie und deshalb keinen Lernpfad. */
  const FREE_ID = 'frei';

  // ---------- Schwellen zum Nachstellen ----------

  const RULES = {
    /** Idee verstehen: So weit muss die Hauptvariante durchgespielt sein (Anteil der Halbzüge, mindestens so viele). */
    ideaShare: 0.6, ideaMinPlies: 8,
    /** Hauptvariante üben / Nebenvarianten üben: Anteil der ohne Hilfe gewussten Züge in Prozent. */
    mainPct: 80, sidePct: 70,
    /** Partie mit treuem Gegner: eigene Buchzüge als Anteil der eigenen Züge der Hauptvariante, in diesen Grenzen. */
    loyalShare: 1 / 3, loyalMin: 3, loyalMax: 5,
    /** Partie mit Abweichungen: Genauigkeit in Prozent und Mindestlänge in eigenen Zügen. */
    varyAccuracy: 60, varyMinMoves: 10,
    /** Fallen kennen: so viele Fallen der Eröffnung auf Anhieb gelöst (hat sie weniger, dann alle). */
    trapsNeed: 3,
  };
  /** Eröffnungstreue des Computers, wie sie im Partiearchiv steht (Feld loy). */
  const LOYAL = ['high'], VARYING = ['mid', 'low'];

  // ---------- Was der Lernstand über eine Eröffnung weiß ----------

  /** Länge der Hauptvariante in Halbzügen: aus dem Eröffnungsbuch oder aus `opening.plies` (für Tests ohne Buch). */
  function mainPlies(opening) {
    if (!opening) return 0;
    if (Number.isInteger(opening.plies) && opening.plies >= 0) return opening.plies;
    if (!opening.pgn || !SC.Book) return 0;
    const book = SC.Book.forOpening(opening);
    return book ? book.mainLine.length : 0;
  }

  /** Gibt es für diese Eröffnung einen Lernpfad? */
  function has(opening) {
    return !!opening && typeof opening.id === 'string' && opening.id !== FREE_ID && mainPlies(opening) > 0;
  }

  /**
   * Alles, was die Stufen über eine Eröffnung wissen müssen. Fehlende Felder (ältere Lernstände) zählen als „noch nichts“.
   * Übungsergebnisse aus der Zeit, als Hauptvariante und Abweichungen noch nicht getrennt gezählt wurden, gelten für die
   * Hauptvariante; Partien ohne Angabe der Eröffnungstreue gelten als „bleibt in der Theorie“ (das war die Voreinstellung).
   */
  function facts(opening, profile) {
    const p = profile && typeof profile === 'object' ? profile : {};
    const id = opening && typeof opening.id === 'string' ? opening.id : '';
    const plies = mainPlies(opening);
    const side = opening && opening.side === 'b' ? 'b' : 'w';
    const ownMoves = side === 'w' ? Math.ceil(plies / 2) : Math.floor(plies / 2);
    const extra = (own(p.path, id) && p.path[id] && typeof p.path[id] === 'object') ? p.path[id] : {};
    const fact = (key) => (own(extra, key) ? num(extra[key]) : 0);

    const d = (own(p.drills, id) && p.drills[id] && typeof p.drills[id] === 'object') ? p.drills[id] : {};
    const legacyRuns = Math.max(0, num(d.runs) - num(d.runsMain) - num(d.runsVary));
    const drillMain = { runs: num(d.runsMain) + legacyRuns, best: legacyRuns ? Math.max(num(d.bestMain), num(d.best)) : num(d.bestMain) };
    const drillVary = { runs: num(d.runsVary), best: num(d.bestVary) };

    const games = (Array.isArray(p.games) ? p.games : []).filter((g) => g && typeof g === 'object' && g.op === id);
    const loyalGames = games.filter((g) => LOYAL.includes(g.loy) || !g.loy);
    const varyGames = games.filter((g) => VARYING.includes(g.loy));
    const rated = varyGames.filter((g) => typeof g.acc === 'number' && num(g.n) >= RULES.varyMinMoves);

    // Fallen dieser Eröffnung (traps.js, wenn geladen) und wie viele davon schon einmal auf Anhieb gelöst wurden
    const traps = (Array.isArray(root.SC_TRAPS) ? root.SC_TRAPS : []).filter((t) => t && typeof t.id === 'string' && t.openingId === id);
    const solvedTraps = (p.traps && typeof p.traps === 'object' && !Array.isArray(p.traps)) ? p.traps : {};
    const trapsSolved = traps.filter((t) => own(solvedTraps, t.id) && solvedTraps[t.id] && num(solvedTraps[t.id].ok) > 0).length;

    return {
      opening: { id, side, plies, ownMoves },
      ideaSeen: Math.min(plies, fact('idea')),
      ideaNeed: Math.min(plies, Math.max(RULES.ideaMinPlies, Math.ceil(plies * RULES.ideaShare))),
      drillMain, drillVary,
      games,
      loyalGames: loyalGames.length,
      loyalBest: loyalGames.reduce((m, g) => Math.max(m, num(g.book)), 0),
      loyalNeed: Math.min(ownMoves, Math.max(RULES.loyalMin, Math.min(RULES.loyalMax, Math.round(ownMoves * RULES.loyalShare)))),
      varyGames: varyGames.length,
      varyRated: rated.length,
      varyBest: rated.reduce((m, g) => Math.max(m, g.acc), 0),
      trapsTotal: traps.length, trapsSolved, trapsNeed: Math.min(RULES.trapsNeed, traps.length),
      extra, fact,
    };
  }

  // ---------- Die Stufen ----------

  const moveNo = (plies) => Math.max(1, Math.ceil(plies / 2));
  const drillDetail = (d) => (d.runs
    ? both((l) => (l === 'en' ? `Best result: ${pct(d.best, l)}.` : `Bestes Ergebnis: ${pct(d.best, l)}.`))
    : L('Noch nicht geübt.', 'Not practiced yet.'));

  const STAGES = [
    {
      id: 'idea',
      title: L('Idee verstehen', 'Understand the idea'),
      text: (f) => L(
        `Lies im Reiter „Strategie“, worum es geht, und spiele die Hauptvariante auf dem Brett durch – mindestens bis Zug ${moveNo(f.ideaNeed)}.`,
        `Read what it is about in the “Strategy” tab and play through the main line on the board – at least up to move ${moveNo(f.ideaNeed)}.`),
      done: (f) => f.ideaNeed > 0 && f.ideaSeen >= f.ideaNeed,
      detail: (f) => (f.ideaSeen
        ? L(`Bis Zug ${moveNo(f.ideaSeen)} von ${moveNo(f.opening.plies)} durchgespielt.`, `Played through to move ${moveNo(f.ideaSeen)} of ${moveNo(f.opening.plies)}.`)
        : L('Noch nicht durchgespielt.', 'Not played through yet.')),
      action: { kind: 'preview' },
    },
    {
      id: 'main',
      title: L('Hauptvariante üben', 'Practice the main line'),
      text: () => both((l) => (l === 'en'
        ? `Play the main line from memory, and the computer replies from the book. Goal: ${pct(RULES.mainPct, l)} of the moves without help.`
        : `Spiele die Hauptvariante aus dem Gedächtnis, der Computer antwortet nach Buch. Ziel: ${pct(RULES.mainPct, l)} der Züge ohne Hilfe.`)),
      done: (f) => f.drillMain.runs > 0 && f.drillMain.best >= RULES.mainPct,
      detail: (f) => drillDetail(f.drillMain),
      action: { kind: 'drill', vary: false },
    },
    {
      id: 'loyal',
      title: L('Partie mit treuem Gegner', 'Game against a loyal opponent'),
      text: (f) => L(
        `Spiele eine Partie zu Ende, in der der Computer in der Theorie bleibt, und bleib selbst mindestens ${f.loyalNeed} Züge im Buch. Das Ergebnis ist egal.`,
        `Finish a game in which the computer stays in theory, and stay in the book yourself for at least ${f.loyalNeed} moves. The result does not matter.`),
      done: (f) => f.loyalGames > 0 && f.loyalBest >= f.loyalNeed,
      detail: (f) => (f.loyalGames
        ? L(`Beste Partie: ${f.loyalBest} ${f.loyalBest === 1 ? 'Buchzug' : 'Buchzüge'}.`, `Best game: ${f.loyalBest} book ${f.loyalBest === 1 ? 'move' : 'moves'}.`)
        : L('Noch keine Partie beendet.', 'No game finished yet.')),
      action: { kind: 'game', loyalty: LOYAL.slice() },
    },
    {
      id: 'traps',
      title: L('Fallen kennen', 'Know the traps'),
      text: (f) => (f.trapsNeed >= f.trapsTotal
        ? L(`Löse im Fallen-Training alle ${f.trapsTotal} Fallen dieser Eröffnung auf Anhieb – ohne Fehlversuch und ohne Tipp.`,
          `Solve all ${f.trapsTotal} traps of this opening on the first try in trap training – without a wrong attempt and without a hint.`)
        : L(`Löse im Fallen-Training ${f.trapsNeed} der ${f.trapsTotal} Fallen dieser Eröffnung auf Anhieb – ohne Fehlversuch und ohne Tipp.`,
          `Solve ${f.trapsNeed} of the ${f.trapsTotal} traps of this opening on the first try in trap training – without a wrong attempt and without a hint.`)),
      done: (f) => f.trapsNeed > 0 && f.trapsSolved >= f.trapsNeed,
      detail: (f) => (f.trapsSolved
        ? L(`${f.trapsSolved} von ${f.trapsTotal} Fallen auf Anhieb gelöst.`, `${f.trapsSolved} of ${f.trapsTotal} traps solved on the first try.`)
        : L('Noch keine Falle auf Anhieb gelöst.', 'No trap solved on the first try yet.')),
      action: { kind: 'traps' },
      // ohne Fallensammlung (oder für eine Eröffnung ohne Fallen) gibt es die Stufe nicht
      available: (opening, f) => f.trapsTotal > 0,
    },
    {
      id: 'vary',
      title: L('Partie mit Abweichungen', 'Game with deviations'),
      text: () => both((l) => (l === 'en'
        ? `Finish a game of at least ${RULES.varyMinMoves} moves in which the computer deviates from theory – with an accuracy of ${pct(RULES.varyAccuracy, l)} or more.`
        : `Spiele eine Partie mit mindestens ${RULES.varyMinMoves} Zügen zu Ende, in der der Computer von der Theorie abweicht – mit ${pct(RULES.varyAccuracy, l)} Genauigkeit oder mehr.`)),
      done: (f) => f.varyRated > 0 && f.varyBest >= RULES.varyAccuracy,
      detail: (f) => (f.varyRated
        ? both((l) => (l === 'en' ? `Best accuracy: ${pct(f.varyBest, l)}.` : `Beste Genauigkeit: ${pct(f.varyBest, l)}.`))
        : f.varyGames
          ? L(`Bisher keine Partie mit mindestens ${RULES.varyMinMoves} Zügen.`, `No game of at least ${RULES.varyMinMoves} moves so far.`)
          : L('Noch keine Partie beendet.', 'No game finished yet.')),
      action: { kind: 'game', loyalty: VARYING.slice() },
    },
    {
      id: 'side',
      title: L('Nebenvarianten üben', 'Practice the sidelines'),
      text: () => both((l) => (l === 'en'
        ? `Practice with deviations: The computer also chooses sidelines. Goal: ${pct(RULES.sidePct, l)} of the moves without help.`
        : `Übe mit Abweichungen: Der Computer wählt auch Nebenvarianten. Ziel: ${pct(RULES.sidePct, l)} der Züge ohne Hilfe.`)),
      done: (f) => f.drillVary.runs > 0 && f.drillVary.best >= RULES.sidePct,
      detail: (f) => drillDetail(f.drillVary),
      action: { kind: 'drill', vary: true },
      requires: ['main'],
    },
  ];

  /**
   * Nimmt eine weitere Stufe auf. `afterId`: hinter welcher Stufe sie stehen soll (ohne Angabe oder unbekannt: am Ende).
   * Eine Stufe mit derselben Kennung wird ersetzt und behält ihren Platz, wenn `afterId` fehlt. Liefert die Stufe oder null.
   */
  function addStage(def, afterId) {
    if (!def || typeof def.id !== 'string' || !def.id || typeof def.done !== 'function' || !def.title) return null;
    const old = STAGES.findIndex((s) => s.id === def.id);
    if (old >= 0 && afterId === undefined) { STAGES[old] = def; return def; }
    if (old >= 0) STAGES.splice(old, 1);
    const at = STAGES.findIndex((s) => s.id === afterId);
    STAGES.splice(at >= 0 ? at + 1 : STAGES.length, 0, def);
    return def;
  }
  function removeStage(id) {
    const i = STAGES.findIndex((s) => s.id === id);
    if (i >= 0) STAGES.splice(i, 1);
    return i >= 0;
  }

  // ---------- Auswertung ----------

  const pair = (x) => (x && typeof x.de === 'string' ? { de: x.de, en: typeof x.en === 'string' ? x.en : x.de } : null);
  const resolve = (x, f) => { try { return pair(typeof x === 'function' ? x(f) : x); } catch (err) { return null; } };
  /** Startangabe als eigene Kopie: Wer das Ergebnis verändert, verändert nicht die Tabelle. */
  const copy = (action) => { try { return action && typeof action === 'object' ? JSON.parse(JSON.stringify(action)) : null; } catch (err) { return null; } };
  const isDone = (def, f) => { try { return !!def.done(f); } catch (err) { return false; } };
  function isAvailable(def, opening, f) {
    if (def.available === undefined || def.available === true) return true;
    if (typeof def.available !== 'function') return false;
    try { return !!def.available(opening, f); } catch (err) { return false; }
  }

  /**
   * Die Stufen einer Eröffnung mit ihrem Stand:
   * [{ id, step (1, 2, …), title, text, detail (oder null), state: 'done' | 'next' | 'open' | 'locked', action, needs }]
   * – title, text und detail als Paar { de, en }. Genau eine Stufe ist 'next' (die erste offene), solange nicht alles
   * geschafft ist. 'locked' heißt: eine vorausgesetzte Stufe (needs: deren Kennungen) fehlt noch. Stufen, die es (hier)
   * noch nicht gibt, fehlen in der Liste; mit opts.all stehen sie mit state 'unavailable' und step 0 dabei.
   * Freies Spiel und Eröffnungen ohne Buch haben keinen Pfad: leere Liste.
   */
  function stages(opening, profile, opts) {
    if (!has(opening)) return [];
    const f = facts(opening, profile);
    const rows = STAGES.map((def) => ({ def, on: isAvailable(def, opening, f) }));
    const active = rows.filter((r) => r.on);
    const activeIds = active.map((r) => r.def.id);
    const doneIds = active.filter((r) => isDone(r.def, f)).map((r) => r.def.id);
    const out = [];
    let step = 0, nextGiven = false;
    for (const r of rows) {
      const def = r.def;
      if (!r.on && !(opts && opts.all)) continue;
      const needs = (Array.isArray(def.requires) ? def.requires : []).filter((id) => activeIds.includes(id) && !doneIds.includes(id));
      let state = 'unavailable';
      if (r.on) {
        step++;
        if (doneIds.includes(def.id)) state = 'done';
        else if (needs.length) state = 'locked';
        else if (!nextGiven) { state = 'next'; nextGiven = true; }
        else state = 'open';
      }
      out.push({
        id: def.id, step: r.on ? step : 0, state,
        title: pair(def.title) || L(def.id, def.id),
        text: resolve(def.text, f) || L('', ''),
        detail: def.detail ? resolve(def.detail, f) : null,
        action: copy(def.action),
        needs: state === 'locked' ? needs : [],
      });
    }
    return out;
  }

  /** Die Stufe, die als Nächstes dran ist – oder null (alles geschafft, kein Pfad). */
  function next(opening, profile) {
    return stages(opening, profile).find((s) => s.state === 'next') || null;
  }

  /** Fortschritt als { done, total }; Stufen, die es noch nicht gibt, zählen nicht mit. */
  function progress(opening, profile) {
    const list = stages(opening, profile);
    return { done: list.filter((s) => s.state === 'done').length, total: list.length };
  }

  /** Kennungen der geschafften Stufen – zum Vergleich vorher/nachher („gerade geschafft“). */
  function doneIds(opening, profile) {
    return stages(opening, profile).filter((s) => s.state === 'done').map((s) => s.id);
  }

  /**
   * Hält eine Tatsache fest, die Partiearchiv und Übungsergebnisse nicht enthalten. Liefert true, wenn sich etwas ändert.
   *   { type: 'idea', op, seen }             Hauptvariante bis zu diesem Halbzug durchgespielt (es zählt der höchste Wert)
   *   { type: 'fact', op, key, value, mode } beliebige Zahl für weitere Stufen; mode 'max' (Vorgabe) | 'set' | 'add'
   * Gespeichert wird in profile.path[op][key]; lesen: facts(...).fact(key).
   */
  function record(profile, event) {
    if (!profile || typeof profile !== 'object' || !event || typeof event !== 'object' || !SC.Profile) return false;
    if (event.type === 'idea') return SC.Profile.setFact(profile, event.op, 'idea', event.seen, 'max');
    if (event.type === 'fact') return SC.Profile.setFact(profile, event.op, event.key, event.value, event.mode);
    return false;
  }

  SC.Path = { STAGES, RULES, FREE_ID, has, facts, stages, next, progress, doneIds, record, addStage, removeStage };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Path;
})(typeof self !== 'undefined' ? self : globalThis);
