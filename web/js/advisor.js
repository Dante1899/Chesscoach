/* Schachcoach – Einstiegsberater: vier Fragen, daraus eine passende Einstellung, später behutsames Nachjustieren.
 * Reine Funktionen ohne Oberfläche und ohne Speicherzugriff. Texte stehen als Paar { de, en };
 * die Oberfläche wählt die Sprache erst beim Anzeigen. Alle Eingaben werden geprüft. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const L = (de, en) => ({ de, en });

  // ---------- Fragen ----------
  // Die Kennungen (id) werden gespeichert und dürfen sich nicht ändern; neue Fragen lassen sich anhängen.

  const QUESTIONS = [
    { id: 'experience', q: L('Wie gut kennst du Schach?', 'How well do you know chess?'), options: [
      { id: 'rules', label: L('Ich kenne nur die Regeln', 'I only know the rules') },
      { id: 'casual', label: L('Ich spiele gelegentlich', 'I play now and then') },
      { id: 'regular', label: L('Ich spiele regelmäßig', 'I play regularly') },
      { id: 'club', label: L('Ich spiele im Verein oder auf Turnieren', 'I play in a club or in tournaments') },
    ] },
    { id: 'goal', q: L('Was möchtest du vor allem üben?', 'What would you like to practice most?'), options: [
      { id: 'openings', label: L('Eröffnungen lernen', 'Learn openings') },
      { id: 'blunders', label: L('Weniger Figuren einstellen', 'Lose fewer pieces') },
      { id: 'planning', label: L('Vorausplanen lernen', 'Learn to plan ahead') },
      { id: 'play', label: L('Einfach spielen', 'Just play') },
    ] },
    { id: 'style', q: L('Wie spielst du am liebsten?', 'How do you like to play?'), options: [
      { id: 'calm', label: L('Ruhig und solide', 'Calm and solid') },
      { id: 'attack', label: L('Angriffslustig', 'On the attack') },
      { id: 'any', label: L('Weiß ich noch nicht', 'Not sure yet') },
    ] },
    { id: 'side', q: L('Mit welcher Farbe möchtest du spielen?', 'Which color would you like to play?'), options: [
      { id: 'w', label: L('Weiß', 'White') },
      { id: 'b', label: L('Schwarz', 'Black') },
      { id: 'any', label: L('Egal', 'No preference') },
    ] },
  ];
  const question = (id) => QUESTIONS.find((q) => q.id === id) || null;

  /** Geprüfte Antworten { experience, goal, style, side } – oder null, wenn eine fehlt oder unbekannt ist. */
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = {};
    for (const q of QUESTIONS) {
      const v = raw[q.id];
      if (typeof v !== 'string' || !q.options.some((o) => o.id === v)) return null;
      out[q.id] = v;
    }
    return out;
  }

  /** Welche Fragen sind in einer (noch unvollständigen) Auswahl offen? Liefert deren Kennungen. */
  function missing(raw) {
    const a = raw && typeof raw === 'object' ? raw : {};
    return QUESTIONS.filter((q) => !q.options.some((o) => o.id === a[q.id])).map((q) => q.id);
  }

  // ---------- Empfehlung: die Tabellen zum Nachstellen ----------

  const EXPERIENCE = ['rules', 'casual', 'regular', 'club'];
  /** Je Erfahrung: Stufe des Computers (1–6), höchste Schwierigkeit der Eröffnung (1–3), echtes Bauernopfer zumutbar? */
  const BY_EXPERIENCE = {
    rules: { level: 1, maxOpening: 1, gambit: false },
    casual: { level: 2, maxOpening: 1, gambit: false },
    regular: { level: 3, maxOpening: 2, gambit: true },
    club: { level: 5, maxOpening: 3, gambit: true },
  };
  /**
   * Wunschlisten je Farbe und Spielweise, vom anspruchsvollsten zum einfachsten Aufbau. Genommen wird der erste
   * Eintrag, der zur Erfahrung passt (Schwierigkeit, Gambit) und den es in den Eröffnungsdaten für diese Farbe gibt.
   */
  const OPENING_WISHES = {
    w: {
      calm: ['englisch', 'damengambit', 'london', 'italienisch'],
      attack: ['koenigsgambit', 'evans-gambit', 'schottisches-gambit', 'schottisch', 'italienisch'],
      any: ['spanisch', 'italienisch'],
    },
    b: {
      calm: ['nimzoindisch', 'caro-kann', 'offenes-spiel', 'damengambit-abgelehnt'],
      attack: ['sizilianisch', 'franzoesisch', 'skandinavisch', 'offenes-spiel'],
      any: ['caro-kann', 'offenes-spiel'],
    },
  };
  /** „Einfach spielen“ ohne Vorliebe: freies Spiel statt einer festen Eröffnung. */
  const FREE_ID = 'frei';
  const wantsFree = (a) => a.goal === 'play' && a.style === 'any';
  /** Art des Coachings je Ziel; Spalten: rules, casual, regular, club. */
  const COACH_BY_GOAL = {
    openings: ['full', 'full', 'ask', 'ask'],
    blunders: ['propose', 'propose', 'errors', 'errors'],
    planning: ['propose', 'propose', 'propose', 'propose'],
    play: ['errors', 'errors', 'errors', 'errors'],
  };
  /** Eröffnungstreue des Computers je Ziel; Spalten: rules, casual, regular, club. */
  const LOYALTY_BY_GOAL = {
    openings: ['high', 'high', 'high', 'high'],
    blunders: ['high', 'high', 'mid', 'mid'],
    planning: ['high', 'mid', 'mid', 'low'],
    play: ['high', 'mid', 'low', 'low'],
  };
  /**
   * „Vorausdenken“ (Fragen vor der Erklärung: 'off' | 'some' | 'often') je Ziel; Spalten: rules, casual, regular, club.
   * Wer vorausplanen lernen möchte, bekommt die Fragen; wer mit Erfahrung Eröffnungen lernt, gelegentlich.
   */
  const PREDICT_BY_GOAL = {
    openings: ['off', 'off', 'some', 'some'],
    blunders: ['off', 'off', 'off', 'off'],
    planning: ['some', 'some', 'often', 'often'],
    play: ['off', 'off', 'off', 'off'],
  };

  // ---------- Empfehlung: die Begründungen („Weil du …“) ----------

  const WHY = {
    side: {
      w: L('Weil du mit Weiß spielen möchtest: Du machst den ersten Zug.', 'Because you would like to play White: You make the first move.'),
      b: L('Weil du mit Schwarz spielen möchtest: Du antwortest auf den ersten Zug des Computers.', 'Because you would like to play Black: You reply to the first move of the computer.'),
      anyNew: L('Weil dir die Farbe egal ist und du noch am Anfang stehst: Mit Weiß bestimmst du selbst, welche Eröffnung aufs Brett kommt.', 'Because you have no preference and are still at the beginning: With White you decide yourself which opening appears on the board.'),
      any: L('Weil dir die Farbe egal ist: Mit Weiß bestimmst du selbst, welche Eröffnung aufs Brett kommt.', 'Because you have no preference: With White you decide yourself which opening appears on the board.'),
    },
    opening: {
      free: L('Weil du einfach spielen möchtest: keine feste Eröffnung, der Coach arbeitet mit Grundsätzen und eigener Berechnung.', 'Because you just want to play: no fixed opening, the coach works with principles and its own calculation.'),
      calm: L('Weil du ruhig und solide spielen möchtest: ein fester Aufbau mit klaren Plänen.', 'Because you like to play calmly and solidly: a firm setup with clear plans.'),
      gambit: L('Weil du gern angreifst und schon Erfahrung hast: ein Gambit, das für einen Bauern schnelle Entwicklung und Angriff bringt.', 'Because you like to attack and already have experience: a gambit that gives you fast development and an attack for a pawn.'),
      attack: L('Weil du gern angreifst: eine Eröffnung, in der früh um das Zentrum gekämpft wird.', 'Because you like to attack: an opening with an early fight for the center.'),
      attackNew: L('Weil du gern angreifst: eine Eröffnung mit frühem Kampf um das Zentrum – ein echtes Gambit lohnt sich erst mit mehr Erfahrung.', 'Because you like to attack: an opening with an early fight for the center – a real gambit only pays off with more experience.'),
      any: L('Weil du dich noch nicht festgelegt hast: eine klassische Eröffnung, an der du die Grundsätze gut lernst.', 'Because you have not settled on a style yet: a classical opening that teaches you the principles well.'),
      fallback: L('Weil sie für diese Farbe am leichtesten zu lernen ist.', 'Because it is the easiest one to learn for this color.'),
    },
    level: {
      rules: L('Weil du gerade erst anfängst: Dieser Gegner übersieht selbst noch viel, so kommst du in Ruhe ins Spiel.', 'Because you are just starting out: This opponent still overlooks a lot itself, so you can ease into the game.'),
      casual: L('Weil du gelegentlich spielst: ein Gegner, der hängende Figuren schlägt, aber kaum vorausrechnet.', 'Because you play now and then: an opponent that captures hanging pieces but hardly calculates ahead.'),
      regular: L('Weil du regelmäßig spielst: ein Gegner, der einfache Taktik sieht und dich fordert, ohne dich zu überrollen.', 'Because you play regularly: an opponent that sees simple tactics and challenges you without steamrolling you.'),
      club: L('Weil du Vereins- oder Turniererfahrung hast: ein Gegner, der mehrere Züge tief rechnet und Ungenauigkeiten ausnutzt.', 'Because you have club or tournament experience: an opponent that calculates several moves deep and exploits inaccuracies.'),
    },
    coach: {
      'openings:full': L('Weil du Eröffnungen lernen möchtest: Der Coach zeigt dir jeden empfohlenen Zug und erklärt die Idee dahinter.', 'Because you want to learn openings: The coach shows you every recommended move and explains the idea behind it.'),
      'openings:ask': L('Weil du Eröffnungen lernen möchtest und schon Erfahrung hast: Du suchst den Zug zuerst selbst, der Coach nennt nur die Idee.', 'Because you want to learn openings and already have experience: You look for the move yourself first, the coach only names the idea.'),
      'blunders:propose': L('Weil du weniger Figuren einstellen möchtest: Der Coach prüft jeden deiner Züge, bevor er gespielt wird.', 'Because you want to lose fewer pieces: The coach checks each of your moves before it is played.'),
      'blunders:errors': L('Weil du weniger Figuren einstellen möchtest: Du spielst selbstständig, der Coach meldet sich bei Drohungen und Fehlern.', 'Because you want to lose fewer pieces: You play on your own, and the coach speaks up when there are threats and mistakes.'),
      'planning:propose': L('Weil du vorausplanen lernen möchtest: Du schlägst zuerst selbst einen Zug vor und vergleichst ihn mit dem Plan des Coachs.', 'Because you want to learn to plan ahead: You propose a move yourself first and compare it with the plan of the coach.'),
      'play:errors': L('Weil du einfach spielen möchtest: Der Coach hält sich zurück und meldet sich nur bei Drohungen und Fehlern.', 'Because you just want to play: The coach stays in the background and only speaks up when there are threats and mistakes.'),
    },
    loyalty: {
      'openings:high': L('Weil du die Eröffnung lernen möchtest: Der Computer bleibt in der Theorie, damit sie auch wirklich aufs Brett kommt.', 'Because you want to learn the opening: The computer stays in theory so that it really appears on the board.'),
      high: L('Weil du noch am Anfang stehst: Der Computer bleibt in der Theorie, so beginnen deine Partien vertraut.', 'Because you are still at the beginning: The computer stays in theory, so your games start in a familiar way.'),
      mid: L('Weil du auch eigene Entscheidungen üben möchtest: Der Computer weicht gelegentlich von der Theorie ab.', 'Because you also want to practice your own decisions: The computer deviates from theory occasionally.'),
      low: L('Weil du Erfahrung hast: Der Computer weicht früh von der Theorie ab, und du reagierst selbstständig.', 'Because you have experience: The computer deviates from theory early, and you react on your own.'),
    },
    predict: {
      'planning:often': L('Weil du vorausplanen lernen möchtest und schon Erfahrung hast: Der Coach fragt dich oft, was der Gegner antwortet und welcher Plan passt – erst danach zeigt er es.',
        'Because you want to learn to plan ahead and already have experience: The coach often asks you what your opponent will reply and which plan fits – only then does it show you.'),
      'planning:some': L('Weil du vorausplanen lernen möchtest: Der Coach fragt dich gelegentlich, was der Gegner antwortet und welcher Plan passt – erst danach zeigt er es.',
        'Because you want to learn to plan ahead: The coach asks you now and then what your opponent will reply and which plan fits – only then does it show you.'),
      'openings:some': L('Weil du Eröffnungen lernen möchtest und schon Erfahrung hast: Gelegentlich überlegst du zuerst selbst, wie die Theorie antwortet.',
        'Because you want to learn openings and already have experience: Now and then you first work out yourself how theory replies.'),
      'openings:off': L('Weil du die Eröffnung erst kennenlernst: Der Coach zeigt und erklärt, ohne dich zwischendurch abzufragen.',
        'Because you are just getting to know the opening: The coach shows and explains without quizzing you in between.'),
      'blunders:off': L('Weil du weniger Figuren einstellen möchtest: Der Coach lenkt dich nicht mit Zwischenfragen von deinen eigenen Zügen ab.',
        'Because you want to lose fewer pieces: The coach does not distract you from your own moves with questions in between.'),
      'play:off': L('Weil du einfach spielen möchtest: Der Coach stellt keine Zwischenfragen.', 'Because you just want to play: The coach does not ask any questions in between.'),
    },
  };
  const pick = (table, key, fallbackKey) => table[key] || table[fallbackKey];
  /** Zusatzhinweis für alle, die nur die Regeln kennen: Die Endspiel-Grundlagen sind unabhängig von der Eröffnung. */
  const ENDGAME_TIP = L('Tipp: Im Reiter „Training“ findest du die Endspiel-Grundlagen – kurze Aufgaben zum Mattsetzen mit Dame und Turm. Ein guter Start neben deinen ersten Partien.',
    'Tip: In the “Training” tab you will find the endgame basics – short exercises on checkmating with queen and rook. A good start alongside your first games.');

  const isGambit = (o) => Array.isArray(o.tags) && o.tags.includes('Gambit');
  const opLevel = (o) => (Number.isInteger(o.level) ? o.level : 3);

  /** Sucht die Eröffnung für Farbe, Spielweise und Erfahrung. Liefert { id, why }. */
  function chooseOpening(a, side, openings) {
    if (wantsFree(a)) return { id: FREE_ID, why: 'free' };
    const exp = BY_EXPERIENCE[a.experience];
    const own = (Array.isArray(openings) ? openings : []).filter((o) => o && typeof o.id === 'string' && o.side === side);
    const fits = (o) => opLevel(o) <= exp.maxOpening && (exp.gambit || !isGambit(o));
    for (const id of OPENING_WISHES[side][a.style]) {
      const o = own.find((x) => x.id === id);
      if (!o || !fits(o)) continue;
      const why = isGambit(o) ? 'gambit' : a.style === 'attack' ? (exp.gambit || side === 'b' ? 'attack' : 'attackNew') : a.style;
      return { id: o.id, why };
    }
    // Die Wunschliste passt nicht zu den Daten: die leichteste Eröffnung dieser Farbe, sonst freies Spiel
    const easy = own.filter(fits).sort((x, y) => opLevel(x) - opLevel(y))[0];
    return easy ? { id: easy.id, why: 'fallback' } : { id: FREE_ID, why: 'free' };
  }

  /**
   * Empfehlung aus den Antworten. `openings`: die Eröffnungsdaten (SC_OPENINGS: id, side, level, tags).
   * Liefert { side, openingId, level, coach, loyalty, predict, reasons: [{ key, de, en }] } – je Entscheidung eine Begründung
   * (key nennt das Feld, zu dem sie gehört). Weitere Felder können später hinzukommen. Ungültige Antworten: null.
   * `tip`: ein zusätzlicher Hinweis { de, en } oder null (für Einsteiger: die Endspiel-Grundlagen im Training).
   */
  function recommend(answers, openings) {
    const a = sanitize(answers);
    if (!a) return null;
    const col = EXPERIENCE.indexOf(a.experience), exp = BY_EXPERIENCE[a.experience];
    const newcomer = col <= 1;
    const side = a.side === 'any' ? 'w' : a.side;
    const op = chooseOpening(a, side, openings);
    const coach = COACH_BY_GOAL[a.goal][col];
    const loyalty = LOYALTY_BY_GOAL[a.goal][col];
    const predict = PREDICT_BY_GOAL[a.goal][col];
    const reason = (key, text) => ({ key, de: text.de, en: text.en });
    return {
      side, openingId: op.id, level: exp.level, coach, loyalty, predict,
      tip: a.experience === 'rules' ? { de: ENDGAME_TIP.de, en: ENDGAME_TIP.en } : null,
      reasons: [
        reason('side', WHY.side[a.side === 'any' ? (newcomer ? 'anyNew' : 'any') : a.side]),
        reason('opening', WHY.opening[op.why]),
        reason('level', WHY.level[a.experience]),
        reason('coach', WHY.coach[a.goal + ':' + coach]),
        reason('loyalty', pick(WHY.loyalty, a.goal + ':' + loyalty, loyalty)),
        reason('predict', WHY.predict[a.goal + ':' + predict]),
      ],
    };
  }

  // ---------- Nachjustieren aus dem Partiearchiv ----------

  const DAY = 86400000;
  const ADJUST = {
    /** Nur Partien der letzten Wochen zählen. */
    recentMs: 30 * DAY,
    /** So viele Partien in Folge auf der eingestellten Stufe entscheiden über die Stärke. */
    streak: 3,
    /** Stufe höher: alle gewonnen, mittlere Genauigkeit mindestens so hoch, zusammen höchstens so viele grobe Fehler. */
    upAccuracy: 70, upBlunders: 1,
    /** Mehr Eigenständigkeit: so viele Partien im Modus, jede mindestens so genau. */
    modeGames: 4, modeAccuracy: 85,
    /** Nach „Nicht jetzt“ ruht ein Vorschlag dieser Art so viele beendete Partien lang. */
    snoozeGames: 3,
  };
  /** Nächster Schritt zu mehr Eigenständigkeit je Coaching-Modus. */
  const MODE_STEPS = { full: 'ask' };
  const KINDS = ['level-down', 'level-up', 'mode'];
  const MAX_T = 1e14;

  /** Geprüfte Merkliste abgelehnter Vorschläge: { art: Zeitpunkt }. */
  function sanitizeSnooze(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const k of KINDS) {
      const v = raw[k];
      if (Number.isFinite(v) && v > 0 && v <= MAX_T) out[k] = Math.round(v);
    }
    return out;
  }
  /** Merkt, dass ein Vorschlag dieser Art gerade abgelehnt wurde. Liefert eine neue Merkliste. */
  function snooze(map, kind, now) {
    const out = sanitizeSnooze(map);
    if (KINDS.includes(kind) && Number.isFinite(now) && now > 0 && now <= MAX_T) out[kind] = Math.round(now);
    return out;
  }

  /**
   * Höchstens EIN Vorschlag aus dem Partiearchiv (SC.Profile: games mit res, acc, level, t, bl …) – oder null.
   * `settings`: level, coach, coachSince (seit wann der Coaching-Modus gilt), snooze (abgelehnte Vorschläge).
   * Liefert { kind: 'level-up' | 'level-down' | 'mode', to, reason: { de, en } }; nie mehr als ein Schritt.
   */
  function adjust(profile, settings, now) {
    if (!profile || !Array.isArray(profile.games) || !settings || !Number.isFinite(now)) return null;
    const level = settings.level;
    if (!Number.isInteger(level) || level < 1 || level > 6) return null;
    const all = profile.games.filter((g) => g && typeof g === 'object' && Number.isFinite(g.t) && g.t <= now && ['w', 'd', 'l'].includes(g.res))
      .sort((x, y) => x.t - y.t);
    const recent = all.filter((g) => now - g.t <= ADJUST.recentMs);
    const snoozed = sanitizeSnooze(settings.snooze);
    const resting = (kind) => !!snoozed[kind] && all.filter((g) => g.t > snoozed[kind]).length < ADJUST.snoozeGames;

    // die jüngsten Partien, die ohne Unterbrechung auf der eingestellten Stufe gespielt wurden
    const run = [];
    for (let i = recent.length - 1; i >= 0 && recent[i].level === level; i--) run.unshift(recent[i]);
    const last = run.slice(-ADJUST.streak);
    const full = last.length === ADJUST.streak;
    const rated = (g) => typeof g.acc === 'number';
    const mean = (list) => list.reduce((s, g) => s + g.acc, 0) / list.length;

    const found = [];
    if (full && level > 1 && last.every((g) => g.res === 'l')) {
      found.push({ kind: 'level-down', to: level - 1, reason: L(
        'Du hast die letzten drei Partien auf dieser Stufe verloren. Ein etwas schwächerer Gegner lässt dir mehr Zeit zum Lernen.',
        'You lost your last three games at this level. A slightly weaker opponent gives you more time to learn.') });
    }
    if (full && level < 6 && last.every((g) => g.res === 'w' && rated(g)) && mean(last) >= ADJUST.upAccuracy
      && last.reduce((s, g) => s + (Number.isFinite(g.bl) ? g.bl : 0), 0) <= ADJUST.upBlunders) {
      found.push({ kind: 'level-up', to: level + 1, reason: L(
        'Du hast die letzten drei Partien auf dieser Stufe klar gewonnen. Der nächste Gegner fordert dich mehr.',
        'You clearly won your last three games at this level. The next opponent will challenge you more.') });
    }
    const next = MODE_STEPS[settings.coach];
    if (next) {
      const since = Number.isFinite(settings.coachSince) ? settings.coachSince : 0;
      const inMode = recent.filter((g) => g.t >= since).slice(-ADJUST.modeGames);
      if (inMode.length === ADJUST.modeGames && inMode.every((g) => rated(g) && g.acc >= ADJUST.modeAccuracy)) {
        found.push({ kind: 'mode', to: next, reason: L(
          'In den letzten vier Partien hast du sehr genau gespielt. Versuch, den Zug zuerst selbst zu finden – der Coach nennt dann nur noch die Idee.',
          'You played very accurately in your last four games. Try to find the move yourself first – the coach will then only name the idea.') });
      }
    }
    return found.find((s) => !resting(s.kind)) || null;
  }

  SC.Advisor = {
    QUESTIONS, EXPERIENCE, BY_EXPERIENCE, OPENING_WISHES, COACH_BY_GOAL, LOYALTY_BY_GOAL, PREDICT_BY_GOAL, ADJUST, KINDS, FREE_ID,
    question, sanitize, missing, recommend, adjust, sanitizeSnooze, snooze,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC.Advisor;
})(typeof self !== 'undefined' ? self : globalThis);
