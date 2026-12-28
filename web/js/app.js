/* Schachcoach – Spielsteuerung und Oberfläche.
 * Alle Texte werden als Textknoten eingefügt (kein innerHTML), es gibt keine Netzwerkzugriffe. */
(function () {
  'use strict';
  const SC = window.SC, C = SC.Chess, Coach = SC.Coach, I18n = SC.I18n, Advisor = SC.Advisor, Path = SC.Path, Predict = SC.Predict;
  /** Text in der eingestellten Sprache: t('deutsch', 'english'). Gewählt wird beim Aufruf, nie beim Laden. */
  const t = SC.t;
  const $ = (id) => document.getElementById(id);
  const STORE_KEY = 'schachcoach.v1';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // ---------- kleine Helfer ----------

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'hidden' || k === 'disabled' || k === 'checked' || k === 'selected') el[k] = !!v;
        else if (k === 'value') el.value = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      el.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
    }
    if (tag === 'select' && props && props.value !== undefined) el.value = props.value;
    return el;
  }
  const ICONS = {
    gear: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-3.5c0-.5 0-1-.1-1.4l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.4-1.4L14 2.6h-4l-.5 2.6c-.9.3-1.7.8-2.4 1.4l-2.4-1-2 3.4 2 1.6a7.800 7.800 0 0 0 0 2.800l-2 1.600 2 3.400 2.400-1c.700.600 1.500 1.100 2.400 1.400l.500 2.600h4l.500-2.600c.900-.300 1.700-.800 2.400-1.400l2.400 1 2-3.400-2-1.600c.100-.400.100-.900.100-1.400Z',
    first: 'M6 5v14M19 5l-9 7 9 7V5Z',
    prev: 'M16 5l-9 7 9 7V5Z',
    next: 'M8 5l9 7-9 7V5Z',
    last: 'M18 5v14M5 5l9 7-9 7V5Z',
    close: 'M6 6l12 12M18 6L6 18',
    help: 'M9.2 9.2a2.9 2.9 0 1 1 4.6 2.4c-1 .7-1.8 1.300-1.800 2.600M12 17.600v.100M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  };
  function icon(name) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', ICONS[name]);
    svg.appendChild(p);
    return svg;
  }
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const sideWord = (s) => (s === C.WHITE ? t('Weiß', 'White') : t('Schwarz', 'Black'));
  /** Dezimalzahl, wie sie in der Sprache geschrieben wird: „1,5“ oder “1.5”. */
  const dec = (num) => t(String(num).replace('.', ','), String(num));
  const pct = (num) => t(num + ' %', num + '%');
  /** Figur des Lernenden für einen Tipp, z. B. „deinen Springer“ / “your knight”. */
  const PIECE_EN = [null, 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  const yourPiece = (type, kase) => t(Coach.pieceName(type, kase, 'dein'), 'your ' + PIECE_EN[type & 7]);

  // ---------- Stammdaten ----------
  // Texte stehen hinter Gettern oder in Funktionen: So gilt immer die gerade eingestellte Sprache.

  const LEVELS = [null,
    { get name() { return t('Einsteiger', 'Novice'); }, get desc() { return t('Zieht oft planlos und übersieht einfache Drohungen. Ideal für die ersten Partien.', 'Often moves without a plan and overlooks simple threats. Ideal for your first games.'); } },
    { get name() { return t('Anfänger', 'Beginner'); }, get desc() { return t('Schlägt hängende Figuren, rechnet aber kaum voraus.', 'Captures hanging pieces but hardly calculates ahead.'); } },
    { get name() { return t('Gelegenheitsspieler', 'Casual player'); }, get desc() { return t('Sieht einfache Taktik über zwei bis drei Halbzüge.', 'Sees simple tactics two to three plies deep.'); } },
    { get name() { return t('Hobbyspieler', 'Hobby player'); }, get desc() { return t('Spielt solide und bestraft grobe Fehler.', 'Plays solidly and punishes blunders.'); } },
    { get name() { return t('Vereinsspieler', 'Club player'); }, get desc() { return t('Rechnet mehrere Züge tief und nutzt Ungenauigkeiten aus.', 'Calculates several moves deep and exploits inaccuracies.'); } },
    { get name() { return t('Stark', 'Strong'); }, get desc() { return t('Volle Rechentiefe. Fordernd auch für erfahrene Spieler.', 'Full search depth. Challenging even for experienced players.'); } },
  ];
  const COACH_MODES = {
    full: { get name() { return t('Begleiten', 'Guide'); }, get desc() { return t('Der Coach erklärt jeden Computerzug und zeigt dir sofort den empfohlenen Zug samt Plan.', 'The coach explains every computer move and shows you the recommended move and the plan right away.'); } },
    ask: { get name() { return t('Fordern', 'Challenge'); }, get desc() { return t('Der Coach erklärt den Computerzug und die Idee. Den konkreten Zug zeigt er erst über „Tipp“.', 'The coach explains the computer move and the idea. The actual move is shown only when you ask for a “Hint”.'); } },
    propose: { get name() { return t('Vorschlagen', 'Propose'); }, get desc() { return t('Du schlägst zuerst selbst einen Zug vor. Der Coach prüft ihn, bestätigt ihn oder nennt eine bessere Alternative mit Begründung. Erst danach wird gezogen.', 'You propose a move yourself first. The coach checks it, confirms it or names a better alternative and gives the reason. Only then is the move played.'); } },
    errors: { get name() { return t('Nur Fehler', 'Mistakes only'); }, get desc() { return t('Du spielst selbstständig. Der Coach meldet sich bei Drohungen und wenn dir ein Fehler unterläuft.', 'You play on your own. The coach speaks up when there is a threat and when you make a mistake.'); } },
  };
  const LOYALTY = {
    get high() { return t('Bleibt in der Theorie', 'Stays in theory'); },
    get mid() { return t('Weicht gelegentlich ab', 'Deviates occasionally'); },
    get low() { return t('Weicht früh ab', 'Deviates early'); },
  };
  const LOYALTIES = ['high', 'mid', 'low'];
  /** „Vorausdenken“: Der Coach fragt zuerst dich, bevor er die Antwort des Gegners oder den Plan zeigt (predict.js). */
  const PREDICT = {
    off: { get name() { return t('Aus', 'Off'); }, get desc() { return t('Der Coach stellt keine Zwischenfragen: Er zeigt und erklärt sofort.', 'The coach does not ask any questions in between: It shows and explains right away.'); } },
    some: { get name() { return t('Gelegentlich', 'Now and then'); }, get desc() { return t('Etwa bei jedem dritten Zug fragt der Coach zuerst dich: Was antwortet der Gegner? Welcher Plan passt jetzt? Erst danach zeigt er es.', 'About every third move the coach asks you first: What will your opponent reply? Which plan fits now? Only then does it show you.'); } },
    often: { get name() { return t('Oft', 'Often'); }, get desc() { return t('Bei jeder passenden Gelegenheit fragt der Coach zuerst dich, bevor er die Antwort des Gegners oder den Plan zeigt.', 'At every suitable opportunity the coach asks you first before it shows the reply of your opponent or the plan.'); } },
  };
  const difficulty = (level) => [null, t('Für Einsteiger', 'For beginners'), t('Mittel', 'Intermediate'), t('Anspruchsvoll', 'Advanced')][level] || '';
  const FREE_DE = {
    id: 'frei', name: 'Freies Spiel', side: 'wb', eco: '', level: 1, tags: ['Ohne Vorgabe', 'Grundsätze'],
    summary: 'Keine feste Eröffnung. Der Coach arbeitet mit Eröffnungsgrundsätzen und eigener Berechnung.',
    idea: 'Du wählst deine Züge frei. Der Coach erklärt jeden Zug des Computers, warnt vor Drohungen und empfiehlt Züge nach Berechnung der Stellung. Gut, um Grundsätze zu üben oder eigene Ideen auszuprobieren.',
    plans: [
      'Zentrum besetzen: Ein oder zwei Bauern nach e4/d4 (mit Schwarz e5/d5) geben deinen Figuren Raum.',
      'Entwickeln: Erst Springer, dann Läufer, jede Figur möglichst nur einmal ziehen.',
      'König sichern: Früh rochieren und die Türme verbinden.',
      'Erst wenn alle Figuren stehen, einen Plan fassen: schwächsten Punkt des Gegners suchen und Figuren dorthin richten.',
    ],
    watch: [
      'Die Dame nicht zu früh ins Spiel bringen – sie wird gejagt und du verlierst Zeit.',
      'Vor jedem Zug prüfen: Was droht der Gegner, und welche meiner Figuren ist ungedeckt?',
    ],
    pgn: '',
  };
  const FREE_EN = {
    id: 'frei', name: 'Free play', nameDe: 'Freies Spiel', side: 'wb', eco: '', level: 1, tags: ['No set opening', 'Principles'],
    summary: 'No fixed opening. The coach works with opening principles and its own calculation.',
    idea: 'You choose your moves freely. The coach explains every move of the computer, warns you about threats and recommends moves after calculating the position. Good for practicing principles or trying out your own ideas.',
    plans: [
      'Occupy the center: One or two pawns on e4/d4 (with Black e5/d5) give your pieces space.',
      'Develop: Knights first, then bishops, and move each piece only once if possible.',
      'Secure the king: Castle early and connect the rooks.',
      'Only when all pieces are in place, make a plan: look for the weakest point of your opponent and aim your pieces at it.',
    ],
    watch: [
      'Do not bring the queen into play too early – it gets chased and you lose time.',
      'Check before every move: What is my opponent threatening, and which of my pieces is undefended?',
    ],
    pgn: '',
  };
  /** „Freies Spiel“ in der eingestellten Sprache. */
  const freeOpening = () => (I18n.lang === 'en' ? FREE_EN : FREE_DE);
  const OPENINGS_RAW = (window.SC_OPENINGS || []).slice();
  /** Alle Eröffnungen mit Texten in der eingestellten Sprache (Kennung, Züge und Seite bleiben gleich). */
  function openings() { return OPENINGS_RAW.map((o) => I18n.opening(o)); }
  const knownOpening = (id) => OPENINGS_RAW.some((o) => o.id === id);
  function openingsFor(side) { return openings().filter((o) => o.side === side).concat([freeOpening()]); }
  function openingById(id) { const o = OPENINGS_RAW.find((x) => x.id === id); return o ? I18n.opening(o) : freeOpening(); }
  /** Deutscher Name als sprachunabhängige Kennung (die Einträge der Bücher tragen ihn als nameDe). */
  const nameKey = (o) => o.nameDe || o.name;

  const DEFAULTS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', predict: 'off', theme: 'auto', arrows: true, evalbar: true, sound: true, split: 57 };
  /**
   * Grundeinstellungen; die Sprache richtet sich nach dem Gerät, solange keine gewählt wurde.
   * Einstieg: `onboarded` (Begrüßung wurde gezeigt), `about` (Antworten auf die vier Fragen oder null),
   * `snooze` (abgelehnte Vorschläge des Coachs), `coachSince` (seit wann der Coaching-Modus gilt).
   */
  const defaults = () => Object.assign({}, DEFAULTS, { lang: I18n.detect(), onboarded: false, about: null, snooze: {}, coachSince: 0 });
  let S = defaults();
  let G = null;
  /** Lernstand: Partiearchiv, Fehlersammlung, Übungsergebnisse (siehe profile.js). */
  let P = SC.Profile.empty();
  /** Laufendes Training ({ kind: 'puzzle' | 'drill', stash: unterbrochene Partie, … }) oder null. */
  let T = null;
  const newId = () => 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  let board = null;
  let activeTab = 'Coach';
  const hostTheme = document.documentElement.getAttribute('data-theme');

  // ---------- Rechenkern ----------

  class EngineClient {
    constructor() { this.seq = 0; this.pending = new Map(); this.inline = false; this.worker = null; this.spawn(); }
    spawn() {
      if (this.inline) return;
      try {
        const w = new Worker('js/worker.js');
        w.onmessage = (e) => {
          const job = this.pending.get(e.data.id);
          if (!job) return;
          this.pending.delete(e.data.id);
          if (e.data.error) job.reject(new Error(e.data.error)); else job.resolve(e.data.result);
        };
        w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); this.fallback(); };
        this.worker = w;
      } catch (err) { this.fallback(); }
    }
    /** Ohne Web Worker (z. B. bei direkt geöffneter Datei) wird im Hauptfenster gerechnet, dafür kürzer. */
    fallback() {
      if (this.inline) return;
      this.inline = true;
      if (this.worker) { try { this.worker.terminate(); } catch (err) { /* egal */ } this.worker = null; }
      const jobs = Array.from(this.pending.values());
      this.pending.clear();
      jobs.forEach((j) => this.runInline(j));
    }
    runInline(job) {
      setTimeout(() => {
        if (job.cancelled) return;
        try {
          const args = Object.assign({}, job.args, { maxMs: 600 });
          if (args.timeMs) args.timeMs = Math.min(args.timeMs, 500);
          job.resolve(SC.Engine.run(job.cmd, args));
        } catch (err) { job.reject(err); }
      }, 40);
    }
    request(cmd, args) {
      return new Promise((resolve, reject) => {
        const job = { cmd, args, resolve, reject, cancelled: false };
        if (this.inline) { this.inlineJobs = (this.inlineJobs || []).concat(job); this.runInline(job); return; }
        const id = ++this.seq;
        this.pending.set(id, job);
        this.worker.postMessage({ id, cmd, args });
      });
    }
    cancel() {
      const jobs = Array.from(this.pending.values()).concat(this.inlineJobs || []);
      this.pending.clear(); this.inlineJobs = [];
      for (const j of jobs) { j.cancelled = true; j.reject(new Error('abgebrochen')); }
      if (this.worker) { try { this.worker.terminate(); } catch (err) { /* egal */ } this.worker = null; this.spawn(); }
    }
  }
  let oppEngine = null, coachEngine = null;

  // ---------- Speichern ----------

  function snapshot() {
    // während eines Trainings wird die unterbrochene Partie gesichert, nicht die Übungsstellung
    const g = T ? T.stash : G;
    return {
      v: 1, settings: S,
      game: g ? {
        id: g.id, start: g.start, moves: g.moves, sans: g.sans, sanEn: g.sanEn, turns: g.turns, fb: g.fb, evals: g.evals,
        result: g.result, userSide: g.userSide, openingId: g.opening.id, level: g.level, loyalty: loyaltyOf(g), home: g.home, switches: g.switches,
        pq: g.pq || null,
        flipped: T ? T.stashFlipped : (board ? board.flipped : false),
      } : null,
      profile: P,
    };
  }
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(snapshot())); } catch (err) { /* Speicher nicht verfügbar: Spiel läuft trotzdem */ }
    }, 250);
  }
  function loadStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (err) { return null; }
  }
  function sanitizeSettings(raw) {
    const s = defaults();
    if (!raw || typeof raw !== 'object') return s;
    if (raw.lang === 'de' || raw.lang === 'en') s.lang = raw.lang;
    if (raw.side === 'w' || raw.side === 'b') s.side = raw.side;
    if (typeof raw.openingId === 'string' && (raw.openingId === 'frei' || knownOpening(raw.openingId))) s.openingId = raw.openingId;
    if (Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= 6) s.level = raw.level;
    if (Object.keys(COACH_MODES).includes(raw.coach)) s.coach = raw.coach;
    if (LOYALTIES.includes(raw.loyalty)) s.loyalty = raw.loyalty;
    if (Predict.MODES.includes(raw.predict)) s.predict = raw.predict;
    if (['auto', 'light', 'dark'].includes(raw.theme)) s.theme = raw.theme;
    if (typeof raw.arrows === 'boolean') s.arrows = raw.arrows;
    if (typeof raw.evalbar === 'boolean') s.evalbar = raw.evalbar;
    if (typeof raw.sound === 'boolean') s.sound = raw.sound;
    if (typeof raw.split === 'number' && raw.split >= 35 && raw.split <= 72) s.split = raw.split;
    // Spielstände aus der Zeit vor der Begrüßung kennen das Feld nicht: Wer schon Einstellungen hat, wird nicht gefragt
    s.onboarded = raw.onboarded !== false;
    s.about = Advisor.sanitize(raw.about);
    s.snooze = Advisor.sanitizeSnooze(raw.snooze);
    if (Number.isFinite(raw.coachSince) && raw.coachSince > 0 && raw.coachSince <= 1e14) s.coachSince = Math.round(raw.coachSince);
    return s;
  }

  // ---------- Partie ----------

  function freshGame() {
    const opening = openingById(S.openingId);
    const userSide = S.side === 'b' ? C.BLACK : C.WHITE;
    return {
      gen: (G ? G.gen : 0) + 1, id: newId(),
      start: C.START_FEN, moves: [], sans: [], sanEn: [], turns: {}, fb: {}, evals: {},
      pos: new C.Position(), opening, book: SC.Book.forOpening(opening), userSide, level: S.level, loyalty: S.loyalty,
      status: 'user', result: null, view: null, preview: null, an: {}, anP: {}, hint: 0, selCand: null, proposal: null,
      home: opening.id, switches: [], quiz: null, pq: Predict.emptyGame(),
    };
  }
  /** Eröffnungstreue, mit der diese Partie gespielt wird (ältere Spielstände kennen nur die Einstellung). */
  const loyaltyOf = (g) => (g && LOYALTIES.includes(g.loyalty) ? g.loyalty : S.loyalty);

  function newGame() {
    if (T) { G = T.stash; T = null; }
    if (oppEngine) oppEngine.cancel();
    if (coachEngine) coachEngine.cancel();
    G = freshGame();
    pathNote = null;
    if (knownOpening(G.opening.id)) trainOp = G.opening.id; // der Reiter „Training“ folgt der Eröffnung der neuen Partie
    board.setFlipped(G.userSide === C.BLACK);
    selectTab('Coach');
    if (G.userSide === C.WHITE) beginUserTurn();
    else { G.status = 'cpu'; render(); cpuMove(); }
    save();
  }

  function restoreGame(data) {
    try {
      const g = data.game;
      if (!g || !Array.isArray(g.moves) || g.moves.length > 600) return false;
      const pos = C.replay(C.START_FEN, g.moves.map(String));
      const opening = openingById(String(g.openingId || ''));
      G = {
        gen: (G ? G.gen : 0) + 1, id: typeof g.id === 'string' && g.id ? g.id.slice(0, 40) : newId(), start: C.START_FEN, moves: g.moves.map(String),
        sans: [], sanEn: [], turns: (g.turns && typeof g.turns === 'object') ? g.turns : {},
        fb: (g.fb && typeof g.fb === 'object') ? g.fb : {}, evals: (g.evals && typeof g.evals === 'object') ? g.evals : {},
        pos, opening, book: SC.Book.forOpening(opening), userSide: g.userSide === C.BLACK ? C.BLACK : C.WHITE,
        level: Number.isInteger(g.level) && g.level >= 1 && g.level <= 6 ? g.level : S.level,
        loyalty: LOYALTIES.includes(g.loyalty) ? g.loyalty : S.loyalty,
        status: 'user', result: g.result || null, view: null, preview: null, an: {}, anP: {}, hint: 0, selCand: null, proposal: null,
        home: typeof g.home === 'string' && openingById(g.home).id === g.home ? g.home : opening.id,
        switches: Array.isArray(g.switches) ? g.switches.filter((x) => x && Number.isInteger(x.ply) && typeof x.from === 'string' && openingById(x.from).id === x.from).slice(0, 20).map((x) => ({ ply: x.ply, from: x.from })) : [],
        quiz: null, pq: Predict.sanitizeGame(g.pq),
      };
      restoreQuizData(G);
      // Notation aus der Zugliste neu ableiten statt gespeicherten Text zu vertrauen
      const p = new C.Position();
      for (const u of G.moves) { const m = p.moveFromUci(u); const san = p.san(m); G.sanEn.push(san); G.sans.push(C.sanDe(san)); p.make(m); }
      // Spielstände ohne Sprachangabe stammen aus der rein deutschen Fassung: gespeicherte Coach-Texte bei Bedarf übertragen
      const textLang = data.settings && data.settings.lang === 'en' ? 'en' : 'de';
      if (textLang !== I18n.lang) { try { relocalizeGame(G, new Set()); } catch (err) { /* dann bleiben die alten Texte stehen */ } }
      board.setFlipped(!!g.flipped);
      const res = G.result || pos.result();
      if (res) { G.result = res; G.status = 'over'; render(); return true; }
      if (pos.side === G.userSide) beginUserTurn(); else { G.status = 'cpu'; render(); cpuMove(); }
      return true;
    } catch (err) { return false; }
  }

  function pushMove(m) {
    const san = G.pos.san(m);
    G.sanEn.push(san); G.sans.push(C.sanDe(san)); G.moves.push(G.pos.uci(m));
    G.pos.make(m);
    sound(G.pos.inCheck() ? 'check' : C.mCap(m) ? 'capture' : 'move');
  }

  /** Mindesttiefe für Urteile des Coachs: Auf langsamen Geräten rechnet er lieber etwas länger, als flach zu urteilen. */
  const ANALYSIS_DEPTH = 8;

  function requestAnalysis(ply) {
    // an das Spielobjekt gebunden: ein Training kann die Partie zwischendurch austauschen
    const game = G;
    if (!game.anP[ply]) {
      const line = game.moves.slice(0, ply), key = line.join(' ');
      const p = coachEngine.request('analyze', { start: game.start, moves: line, multipv: 3, timeMs: 1100, minDepth: ANALYSIS_DEPTH, maxMs: 6000 })
        .then((an) => { if (game.anP[ply] === p && game.moves.slice(0, ply).join(' ') === key) game.an[ply] = an; return an; })
        .catch(() => null);
      game.anP[ply] = p;
    }
    return game.anP[ply];
  }
  const toWhite = (score, side) => (side === C.WHITE ? score : -score);

  function beginUserTurn() {
    if (G.drill) {
      const d = G.drill;
      G.status = 'user'; G.hint = 0; G.proposal = null;
      d.tries = 0; d.reveal = false; d.hintLevel = 0; d.hinted = false; d.state = 'ask';
      if (!G.book.lookup(G.pos).length) { drillDone(); return; }
      render();
      return;
    }
    const ply = G.moves.length, gen = G.gen;
    const turn = G.turns[ply] || (G.turns[ply] = { ply });
    G.status = 'user'; G.hint = 0; G.selCand = null; G.proposal = null; G.focus = null;
    if (G.quiz) G.quiz = null;
    if (G.book && !G.book.lookup(G.pos).length) {
      // Der Gegner hat das gewählte Buch verlassen – kennt eine andere Strategie die Stellung?
      const found = recognizeOther(G.pos, null, G.moves, false);
      if (found) turn.switched = switchStrategy(found, ply);
    }
    const ctx = { pos: G.pos, book: G.book, analysis: G.an[ply] || null, userSide: G.userSide, ply, opening: G.opening };
    turn.plan = Coach.buildPlan(ctx);
    if (S.predict !== 'off') preparePlanQuiz(turn, ply);
    render();
    requestAnalysis(ply).then((an) => {
      // ohne Analyse gibt es auch keine Planfrage: Der Plan erscheint dann wie gewohnt
      if (!an && G && G.gen === gen && G.moves.length === ply && planQuiz()) { G.quiz = null; renderOverlay(); renderCoach(); }
      if (!an || !G || G.gen !== gen || G.moves.length !== ply) return;
      if (an.lines && an.lines.length) {
        turn.eval = an.lines[0].score;
        G.evals[ply] = toWhite(an.lines[0].score, G.userSide);
      }
      const tw = Coach.threatWarning(G.pos, an, G.userSide, turn.reply ? turn.reply.warnings : []);
      turn.threat = tw || null;
      if (turn.reply && Coach.chance) {
        const before = G.evals[ply - 1];
        turn.chance = Coach.chance(G.pos, an, G.userSide, typeof before === 'number' ? (G.userSide === C.WHITE ? before : -before) : undefined, ply) || null;
      }
      if (turn.plan.source !== 'book') {
        turn.plan = Coach.buildPlan({ pos: G.pos, book: G.book, analysis: an, userSide: G.userSide, ply, opening: G.opening });
      }
      if (G.quiz) openPlanQuiz(ply);
      // nur Coach-Bereich und Pfeile auffrischen: eine laufende Figurenauswahl bleibt erhalten
      renderOverlay(); renderEval(); renderCoach();
      save();
    });
  }

  // ---------- Erkennen, welche Eröffnung wirklich gespielt wird ----------

  /** Kennt eine andere Strategie derselben Seite diese Stellung (und diesen Zug)? */
  function recognizeOther(pos, uci, moves, mainOnly) {
    if (!G.book || G.drill || G.puzzle) return null;
    return SC.Book.recognize(openings(), pos, { side: G.userSide === C.WHITE ? 'w' : 'b', exceptId: G.opening.id, uci, moves, mainOnly });
  }

  /** Der Coach folgt ab jetzt der erkannten Eröffnung; die Einstellung für neue Partien bleibt unberührt. */
  function switchStrategy(found, ply) {
    const from = G.opening;
    if (!G.home) G.home = from.id;
    (G.switches || (G.switches = [])).push({ ply, from: from.id });
    G.opening = found.opening; G.book = found.book;
    // gemerkt werden die Kennungen; die Namen holt die Anzeige in der gerade eingestellten Sprache
    return { fromId: from.id, toId: found.opening.id, open: !!found.ambiguous };
  }

  /** Name einer Eröffnung aus einem Wechselhinweis. Ältere Spielstände kennen nur den (deutschen) Namen. */
  function switchName(sw, which) {
    const id = sw[which + 'Id'];
    return typeof id === 'string' && id ? openingById(id).name : I18n.name(String(sw[which] || ''));
  }

  /** Nimmt Strategiewechsel zurück, die nach der Stellung mit `keep` Zügen passiert sind. */
  function unwindStrategy(keep) {
    while (G.switches && G.switches.length && G.switches[G.switches.length - 1].ply >= keep) {
      const sw = G.switches.pop(), o = openingById(sw.from);
      G.opening = o; G.book = SC.Book.forOpening(o);
    }
  }

  /** Bekannte Theorie aus den Büchern der Gegenseite: Dort ist der Hauptzug die empfohlene Antwort. */
  function theoryReply(pos, userSide) {
    const side = (userSide === undefined ? G.userSide : userSide) === C.WHITE ? 'b' : 'w';
    for (const o of openings()) {
      if (!o.pgn || o.side !== side) continue;
      const e = SC.Book.forOpening(o).lookup(pos)[0];
      if (e) return { uci: e.uci, line: e.line || o.name };
    }
    return null;
  }

  /**
   * Steht die gewählte Eröffnung noch nicht auf dem Brett? Dann soll der Computer nicht in eine Nebenvariante
   * ausweichen, sonst käme z. B. das Schottische Gambit (4. Lc4) in vielen Partien gar nicht zustande.
   * Schlüsselstellung ist der Zug der Hauptvariante, der den Namen der Eröffnung trägt.
   */
  function beforeKeyPosition(ply) {
    const main = G.book ? G.book.mainLine : [];
    const own = nameKey(G.opening);
    const key = main.findIndex((e) => (e.nameDe !== undefined ? e.nameDe : e.name) === own);
    if (key < 0 || ply >= key) return false;
    for (let i = 0; i < ply; i++) if (G.moves[i] !== main[i].uci) return false;
    return true;
  }

  function deviates(ply) {
    const loyalty = loyaltyOf(G);
    if (loyalty === 'mid') return ply >= 6 && Math.random() < 0.15;
    if (loyalty === 'low') return ply >= 2 && Math.random() < 0.3;
    return false;
  }

  async function cpuMove() {
    const ply = G.moves.length, gen = G.gen, t0 = Date.now();
    G.status = 'cpu';
    let uci = null, theory = '';
    const entries = G.book ? G.book.lookup(G.pos) : [];
    if (G.drill && !entries.length) { drillDone(); return; }
    if (G.quiz) G.quiz = null;
    // Vorausdenken: Eine Frage, die schon offen war (Neuladen, Übung dazwischen), wird mit derselben Antwort wieder gestellt
    const held = S.predict !== 'off' ? heldReply(ply) : null;
    if (held) {
      uci = held.uci;
      const th = G.book && !G.book.find(G.pos, uci) ? theoryReply(G.pos) : null;
      if (th && th.uci === uci) theory = th.line;
    } else if ((G.drill && !G.drill.vary) || (entries.length && !G.drill && loyaltyOf(G) === 'high' && beforeKeyPosition(ply))) {
      // bis die gewählte Eröffnung auf dem Brett steht, bleibt der Computer bei der Hauptvariante
      uci = entries[0].uci;
    } else if (entries.length && (G.drill || !deviates(ply))) {
      let total = 0;
      for (const e of entries) total += e.weight;
      let r = Math.random() * total;
      for (const e of entries) { r -= e.weight; if (r <= 0) { uci = e.uci; break; } }
      uci = uci || entries[0].uci;
    } else {
      // außerhalb des gewählten Buchs: erst bekannte Theorie, sonst rechnet der Computer selbst
      const th = !entries.length && G.book && !G.drill && ply < 24 && !deviates(ply) ? theoryReply(G.pos) : null;
      if (th) { uci = th.uci; theory = th.line; }
      else {
        const res = await oppEngine.request('play', { start: G.start, moves: G.moves.slice(), level: G.level }).catch(() => null);
        if (!G || G.gen !== gen) return;
        uci = res && res.move;
      }
    }
    // Vorausdenken: Der Zug steht fest, bleibt aber zurück, bis die Frage „Was antwortet der Gegner?“ beantwortet ist
    let asked = null;
    if (S.predict !== 'off' && uci) {
      asked = await askReply(ply, gen, uci, entries, !!held);
      if (!G || G.gen !== gen || G.moves.length !== ply) return;
    }
    await delay(Math.max(0, 700 - (Date.now() - t0)));
    if (!G || G.gen !== gen || G.moves.length !== ply) return;
    const m = uci ? G.pos.moveFromUci(uci) : 0;
    if (!m) { finish(G.pos.result() || { type: 'patt', winner: -1 }); return; }
    const entry = G.book ? G.book.find(G.pos, uci) : null;
    const reply = Coach.describeReply({ pos: G.pos, move: m, entry, userSide: G.userSide, ply });
    reply.sideLine = !!entry && !entry.main;
    if (theory && !entry) reply.theory = theory;
    pushMove(m);
    G.turns[ply + 1] = { ply: ply + 1, reply };
    if (asked) G.turns[ply + 1].predict = asked;
    $('announce').textContent = (asked ? (asked.right ? t('Richtig. ', 'Correct. ') : t('Nicht ganz. ', 'Not quite. ')) : '')
      + t(`${sideWord(G.userSide ^ 1)} spielt ${reply.sanDe}.`, `${sideWord(G.userSide ^ 1)} plays ${reply.sanDe}.`);
    const res = G.pos.result();
    if (res) { finish(res); return; }
    beginUserTurn();
    save();
  }

  async function onBoardMove(from, to) {
    if (!G || G.status !== 'user' || G.view !== null || G.preview) { renderBoard(false); return; }
    const legal = G.pos.legal().filter((m) => C.mFrom(m) === from && C.mTo(m) === to);
    if (!legal.length) { renderBoard(false); return; }
    let m = legal[0];
    if (legal.length > 1) {
      board.setInteractive(false);
      const promo = await board.askPromotion(G.userSide, to);
      if (!promo) { renderBoard(false); return; }
      m = legal.find((x) => C.mPromo(x) === promo) || m;
    }
    if (G.puzzle) puzzleMove(m);
    else if (G.drill) drillMove(m);
    else if (S.coach === 'propose') propose(m);
    else userMove(m);
  }

  /**
   * Modus „Vorschlagen“: Der Zug wird noch nicht gespielt. Der Coach prüft ihn und bestätigt ihn
   * oder nennt eine Alternative; gezogen wird erst mit playProposal().
   */
  function propose(m) {
    closePlanQuiz(null); // wer zieht, hat sich entschieden: Eine offene Planfrage entfällt
    const ply = G.moves.length, gen = G.gen;
    const uci = G.pos.uci(m), sanDe = C.sanDe(G.pos.san(m));
    let bookEntries = G.book ? G.book.lookup(G.pos) : [];
    let entry = G.book ? G.book.find(G.pos, uci) : null;
    let other = null;
    if (!entry || !entry.main) {
      // gehört der Vorschlag zu einer anderen bekannten Eröffnung? Gewechselt wird erst, wenn du ihn spielst
      other = recognizeOther(G.pos, uci, G.moves, !!entry);
      if (other) { entry = other.entry; bookEntries = other.book.lookup(G.pos); }
    }
    const prop = { ply, uci, sanDe, label: Coach.moveLabel(ply, sanDe), fb: null, verdict: null, fresh: true };
    G.proposal = prop; G.hint = 0; G.selCand = null;
    const settle = (fb) => {
      prop.fb = fb; prop.verdict = Coach.verdict(fb); prop.fresh = true;
      $('announce').textContent = t(`Dein Vorschlag ${sanDe}: ${prop.verdict.head}`, `Your proposal ${sanDe}: ${prop.verdict.head}`);
    };
    if (entry) {
      const fb = Coach.judgeMove({ pos: G.pos, move: m, entry, bookEntries, userSide: G.userSide, ply, opening: other ? other.opening : G.opening, proposal: true });
      if (other) fb.switched = { fromId: G.opening.id, toId: other.opening.id, pending: true, open: !!other.ambiguous };
      settle(fb);
      selectTab('Coach'); render();
      return;
    }
    selectTab('Coach'); render();
    (async () => {
      const before = G.moves.slice();
      const an = await requestAnalysis(ply);
      const current = () => G && G.gen === gen && G.proposal === prop && G.moves.length === ply;
      if (!current()) return;
      let played = an && an.lines ? an.lines.find((l) => l.move === uci) : null;
      if (an && !played) {
        played = await coachEngine.request('evalMove', { start: G.start, moves: before, move: uci, timeMs: 450, minDepth: ANALYSIS_DEPTH, maxMs: 4000 }).catch(() => null);
      }
      if (!current()) return;
      const pos = C.replay(G.start, before);
      settle(Coach.judgeMove({ pos, move: pos.moveFromUci(uci), entry: null, bookEntries, analysis: an, played, userSide: G.userSide, ply, opening: G.opening, proposal: true }));
      renderOverlay(); renderCoach();
    })();
  }

  /** Spielt den geprüften Vorschlag (oder die Alternative des Coachs) tatsächlich aus. */
  function playProposal(uci) {
    if (!G || G.status !== 'user' || !G.proposal) return;
    const m = G.pos.moveFromUci(uci);
    G.proposal = null; G.view = null; G.preview = null;
    if (m) userMove(m); else render();
  }

  function dropProposal() {
    if (!G || !G.proposal) return;
    G.proposal = null;
    render();
  }

  function userMove(m) {
    closePlanQuiz(null);
    const ply = G.moves.length;
    const before = G.moves.slice();
    const uci = G.pos.uci(m);
    let bookEntries = G.book ? G.book.lookup(G.pos) : [];
    let entry = G.book ? G.book.find(G.pos, uci) : null;
    const sanDe = C.sanDe(G.pos.san(m));
    // Spielst du (bewusst oder nicht) eine andere bekannte Eröffnung? Dann folgt der Coach dieser.
    let switched = null;
    if (!entry || !entry.main) {
      const found = recognizeOther(G.pos, uci, before, !!entry);
      if (found) {
        switched = switchStrategy(found, ply);
        entry = found.entry; bookEntries = found.book.lookup(G.pos);
      }
    }
    let fb;
    if (entry) {
      fb = Coach.judgeMove({ pos: G.pos, move: m, entry, bookEntries, userSide: G.userSide, ply, opening: G.opening });
      if (switched) fb.switched = switched;
    } else {
      fb = { ply, pending: true, label: Coach.moveLabel(ply, sanDe), sanDe, uci, quality: null, title: t('Wird bewertet', 'Being evaluated'), text: [] };
    }
    G.fb[ply] = fb;
    pushMove(m);
    const res = G.pos.result();
    if (res) finish(res);
    else { G.status = 'cpu'; render(); cpuMove(); }
    save();

    if (!entry) {
      const game = G;
      (async () => {
        const an = await requestAnalysis(ply);
        const valid = () => game.moves[ply] === uci && game.fb[ply] === fb;
        if (!valid()) return;
        let played = an && an.lines ? an.lines.find((l) => l.move === uci) : null;
        if (an && !played) {
          played = await coachEngine.request('evalMove', { start: game.start, moves: before, move: uci, timeMs: 450, minDepth: ANALYSIS_DEPTH, maxMs: 4000 }).catch(() => null);
        }
        if (!valid()) return;
        const pos = C.replay(game.start, before);
        const mv = pos.moveFromUci(uci);
        const judged = Coach.judgeMove({ pos, move: mv, entry: null, bookEntries, analysis: an, played, userSide: game.userSide, ply, opening: game.opening });
        game.fb[ply] = judged;
        if (played) game.evals[ply + 1] = toWhite(played.score, game.userSide);
        // Fehler wandern in die Sammlung für das Fehlertraining
        if (['mistake', 'blunder'].includes(judged.quality) && judged.best && judged.best.uci !== uci) {
          SC.Profile.addMistake(P, { moves: before, side: game.userSide, bad: uci, best: judged.best.uci, op: game.opening.id, q: judged.quality }, Date.now());
        }
        if (game.status === 'over') {
          // das Urteil kam nach dem Partieende: Damit kann noch eine Stufe des Lernpfads geschafft sein
          const fresh = recordGame(game);
          if (fresh.length && G === game) $('announce').textContent = pathDoneText(game.opening.id, fresh);
        }
        if (G === game) { renderEval(); renderCoach(); renderGame(); }
        renderTrain();
        save();
      })();
    }
  }

  // ---------- Vorausdenken: Der Coach fragt, bevor er erklärt ----------
  // Welche Antworten zur Wahl stehen und wann gefragt wird, entscheidet predict.js; hier stehen Ablauf und Anzeige.
  // G.quiz ist die gerade offene Frage (nicht gespeichert), G.pq der Stand der Partie (gespeichert, siehe emptyGame).

  /** Stand der Fragen in dieser Partie (Übungsstellungen und ältere Spielstände bekommen ihn bei Bedarf). */
  function pqOf(g) { return g.pq || (g.pq = Predict.emptyGame()); }
  /** In Übungen, im Fehlertraining und beim Ansehen einer Eröffnung wird nicht gefragt. */
  const quizAllowed = () => S.predict !== 'off' && !!G && !T && !G.drill && !G.puzzle && !G.study;
  /** Die offene Frage „Was antwortet der Gegner?“ (der Zug des Computers wird so lange zurückgehalten) oder null. */
  const replyQuiz = () => (G && G.quiz && G.quiz.kind === 'reply' && G.quiz.state === 'ask' ? G.quiz : null);
  /** Die Frage „Welcher Plan passt jetzt?“: state 'wait' (die Analyse läuft noch) oder 'ask' – oder null. */
  const planQuiz = () => (G && G.quiz && G.quiz.kind === 'plan' ? G.quiz : null);

  /** Geladene Partie: Ergebnisse früherer Fragen prüfen, eine zurückgehaltene Antwort nur behalten, wenn sie noch passt. */
  function restoreQuizData(g) {
    for (const k of Object.keys(g.turns)) {
      const turn = g.turns[k];
      if (!turn || typeof turn !== 'object') continue;
      if ('predict' in turn) { const r = Predict.sanitizeReplyResult(turn.predict); if (r) turn.predict = r; else delete turn.predict; }
      if ('planQuiz' in turn) { const r = Predict.sanitizePlanResult(turn.planQuiz); if (r) turn.planQuiz = r; else delete turn.planQuiz; }
    }
    const h = g.pq.hold;
    if (h && (h.ply !== g.moves.length || g.pos.side === g.userSide || !g.pos.moveFromUci(h.uci))) g.pq.hold = null;
  }

  /** Die zurückgehaltene Antwort einer Frage, die schon offen war: Sie wird mit demselben Zug noch einmal gestellt. */
  function heldReply(ply) {
    const h = G.pq && G.pq.hold;
    return h && quizAllowed() && h.ply === ply && G.pos.moveFromUci(h.uci) ? h : null;
  }

  /**
   * Weitere Kandidaten des Rechenkerns für den Gegner: kurz gerechnet und höchstens anderthalb Sekunden abgewartet.
   * Gerechnet wird auf dem Rechenkern des Gegners – der hat seinen Zug schon gefunden, und der Coach bewertet
   * währenddessen ungestört deinen Zug.
   */
  function replyCandidates(game, ply) {
    const job = oppEngine.request('analyze', { start: game.start, moves: game.moves.slice(0, ply), multipv: 4, timeMs: 300, minDepth: 5, maxMs: 1200, threat: false })
      .then((an) => (an && an.lines) || null).catch(() => null);
    return Promise.race([job, delay(1500).then(() => null)]);
  }

  /**
   * Fragt vor dem Zug des Computers „Was antwortet der Gegner?“ – wenn die Einstellung es will und die Frage lohnt
   * (kein erzwungener Zug, drei vernünftige Antworten). `again`: Die Frage war schon offen und wird nur wiederholt.
   * Wartet auf die Antwort und liefert das Ergebnis { opts, real, chosen, right, via } – oder null, wenn nicht gefragt,
   * übersprungen oder die Stellung inzwischen eine andere ist.
   */
  async function askReply(ply, gen, uci, entries, again) {
    if (!quizAllowed() || G.status !== 'cpu') return null;
    const game = G, pq = pqOf(game), pos = game.pos;
    const m = pos.moveFromUci(uci);
    if (!m || Predict.replyBlocked(pos, uci)) { pq.hold = null; return null; }
    if (!again) {
      const entry = game.book ? game.book.find(pos, uci) : null;
      // lehrreich: Buchzug mit Kommentar oder eine Antwort, die etwas droht
      let instructive = !!(entry && entry.comment);
      if (!instructive && S.predict === 'some') instructive = Coach.describeReply({ pos, move: m, entry, userSide: game.userSide, ply }).warnings.length > 0;
      if (!Predict.wantsReply({ mode: S.predict, ply, last: pq.last, top: pq.top, instructive })) return null;
    }
    // Ablenker: andere Buchzüge; reichen sie nicht, die Kandidaten des Rechenkerns und naheliegende Züge
    const others = entries.filter((e) => e.uci !== uci);
    let built = others.length >= 2 ? Predict.replyOptions({ pos, uci, book: others, rng: Math.random }) : null;
    if (!built) {
      const lines = await replyCandidates(game, ply);
      if (G !== game || game.gen !== gen || game.moves.length !== ply || !quizAllowed()) return null;
      built = Predict.replyOptions({ pos, uci, book: others, engine: lines, rng: Math.random });
    }
    if (!built) { pq.hold = null; return null; }
    if (!again) { pq.prev = pq.last; pq.last = ply; }
    pq.hold = { ply, uci };
    const q = { kind: 'reply', state: 'ask', ply, uci, options: built.options, cut: -1, fresh: true, resolve: null };
    game.quiz = q;
    const chosen = await new Promise((resolve) => {
      q.resolve = resolve;
      selectTab('Coach');
      render();
      const opp = sideWord(game.userSide ^ 1);
      const list = q.options.map((o) => C.sanDe(pos.san(pos.moveFromUci(o.uci)))).join(', ');
      $('announce').textContent = t(`Frage: Was antwortet ${opp}? Zur Wahl stehen ${list}.`, `Question: What will ${opp} reply? The choices are ${list}.`);
      save();
    });
    if (G !== game || game.gen !== gen || game.moves.length !== ply) return null;
    game.quiz = null; pq.hold = null;
    const opt = chosen ? q.options.find((o) => o.uci === chosen) : null;
    if (!opt) return null;
    const right = chosen === uci;
    // mit Tipp (eine Antwort gestrichen) zählt die Frage nicht
    if (q.cut < 0) {
      pq.r[0]++; if (right) pq.r[1]++;
      SC.Profile.predictAnswer(P, 'reply', right);
    }
    pq.top = Math.max(pq.top, ply);
    return { opts: q.options.map((o) => o.uci), real: uci, chosen, right, via: right ? '' : opt.src };
  }

  /** Antwort auf „Was antwortet der Gegner?“ (`uci`) oder Überspringen (null): Danach zieht der Computer. */
  function answerReplyQuiz(uci) {
    const q = replyQuiz();
    if (!q || !q.resolve) return;
    const done = q.resolve;
    q.resolve = null; q.state = 'done';
    // die Schaltfläche, die den Fokus hatte, gibt es gleich nicht mehr
    if ($('panelCoach').contains(document.activeElement)) focusPanel('Coach');
    done(uci || null);
  }

  /** Tipp während der Frage: streicht einmal eine falsche Antwort – die am wenigsten naheliegende zuerst. */
  function hintReplyQuiz() {
    const q = replyQuiz();
    if (!q || q.cut >= 0) return;
    const rank = { natural: 0, engine: 1, book: 2 };
    let idx = -1;
    q.options.forEach((o, i) => { if (o.src !== 'real' && (idx < 0 || rank[o.src] < rank[q.options[idx].src])) idx = i; });
    if (idx < 0) return;
    q.cut = idx;
    G.view = null; G.preview = null;
    selectTab('Coach');
    render();
    const san = C.sanDe(G.pos.san(G.pos.moveFromUci(q.options[idx].uci)));
    $('announce').textContent = t(`Tipp: ${san} ist es nicht.`, `Hint: It is not ${san}.`);
  }

  /** Karte mit der Frage „Was antwortet der Gegner?“ – die Züge stehen in der Schreibweise der eingestellten Sprache. */
  function replyQuizCard(q) {
    const opp = sideWord(G.userSide ^ 1);
    const mine = G.sans[q.ply - 1] ? Coach.moveLabel(q.ply - 1, G.sans[q.ply - 1]) : '';
    const group = h('div', { class: 'quiz-opts', role: 'group', 'aria-labelledby': 'quizTitle' });
    q.options.forEach((o, i) => {
      const m = G.pos.moveFromUci(o.uci), san = m ? C.sanDe(G.pos.san(m)) : o.uci;
      group.appendChild(h('button', {
        type: 'button', class: 'quiz-opt quiz-move', 'data-opt': String(i), 'data-uci': o.uci, 'data-fk': 'quiz' + i, disabled: i === q.cut, text: san,
        'aria-label': i === q.cut ? t(`${san} – gestrichen`, `${san} – ruled out`) : null, onclick: () => answerReplyQuiz(o.uci),
      }));
    });
    return h('section', { class: 'card proposal quiz', id: 'quizCard', 'data-kind': 'reply', 'data-state': q.state },
      h('div', { class: 'kicker kicker-coach', text: t('Vorausdenken', 'Thinking ahead') }),
      h('h2', { class: 'h2', id: 'quizTitle', text: t(`Was antwortet ${opp}?`, `What will ${opp} reply?`) }),
      h('p', { class: 'ask', text: t(`Du hast ${mine} gespielt. Überlege zuerst selbst – dann tippe auf den Zug, den du erwartest.`, `You played ${mine}. Think for yourself first – then tap the move you expect.`) }),
      group,
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'quiz-skip', 'data-fk': 'quizSkip', text: t('Überspringen', 'Skip'), onclick: () => answerReplyQuiz(null) })),
      h('p', { class: 'help', text: q.cut >= 0
        ? t('Mit Tipp zählt die Frage nicht für deine Wertung.', 'With a hint the question does not count toward your score.')
        : t(`Der Zug von ${opp} steht schon fest. Du siehst ihn, sobald du geantwortet hast.`, `${opp}'s move is already decided. You will see it as soon as you have answered.`) }));
  }

  /** Dein Zug in Kurzform, solange die Frage offen ist: Das Urteil mit Begründung folgt nach der Antwort. */
  function feedbackHead(fb) {
    return h('section', { class: 'card' },
      h('div', { class: 'kicker', text: t('Dein Zug', 'Your move') }),
      h('div', { class: 'move-head' }, h('span', { class: 'move-mid', text: fb.label }), badge(fb)));
  }

  /**
   * Ergebnis der Frage „Was antwortet der Gegner?“ als Hinweis über der Erklärung des Zugs. Behauptet wird nur, was
   * die Daten hergeben: Ein gewählter Buchzug ist ebenfalls Theorie (mit Namen der Variante), ein Kandidat des
   * Rechenkerns war ebenfalls ein Kandidat – sonst bleibt der Satz neutral.
   */
  function predictNote(turn) {
    const pr = turn.predict;
    if (!pr || !Array.isArray(pr.opts)) return null;
    let pos;
    try { pos = C.replay(G.start, G.moves.slice(0, turn.ply - 1)); } catch (err) { return null; }
    const san = (u) => { const m = pos.moveFromUci(u); return m ? C.sanDe(pos.san(m)) : ''; };
    const real = san(pr.real), chosen = san(pr.chosen), opp = sideWord(G.userSide ^ 1);
    if (!real || !chosen || pos.side === G.userSide) return null;
    let text;
    if (pr.chosen === pr.real) text = t(`Richtig gesehen: ${opp} spielt ${real}.`, `Well spotted: ${opp} plays ${real}.`);
    else {
      const entry = pr.via === 'book' && G.book ? G.book.find(pos, pr.chosen) : null;
      const line = entry ? (entry.line || entry.name || '') : '';
      if (entry) {
        text = t(`Gespielt wurde ${real}. Dein Tipp ${chosen} ist ebenfalls Theorie${line ? ` (${line})` : ''} – diesmal hat sich der Computer für ${real} entschieden.`,
          `The move played was ${real}. Your guess ${chosen} is theory as well${line ? ` (${line})` : ''} – this time the computer went for ${real}.`);
      } else if (pr.via === 'engine') {
        text = t(`Gespielt wurde ${real}. ${chosen} wäre auch denkbar gewesen – in der Berechnung des Coachs war der Zug ebenfalls unter den Kandidaten.`,
          `The move played was ${real}. ${chosen} would also have been conceivable – in the calculation of the coach that move was among the candidates as well.`);
      } else text = t(`Gespielt wurde ${real}, nicht ${chosen}.`, `The move played was ${real}, not ${chosen}.`);
    }
    const marks = pr.opts.map((u) => san(u) + (u === pr.real ? ' ✓' : u === pr.chosen ? t(' ✗ (dein Tipp)', ' ✗ (your guess)') : '')).join(' · ');
    return h('div', { class: 'alert quiz-result ' + (pr.chosen === pr.real ? 'alert-good' : 'alert-info'), role: 'note', 'data-quiz-result': 'reply', 'data-right': pr.chosen === pr.real ? '1' : '0' },
      h('div', null, h('p', { text }), h('p', { class: 'quiz-marks', text: t('Zur Wahl standen: ', 'The choices were: ') + marks })));
  }

  /**
   * Entscheidet zu Beginn deines Zugs, ob nach dem Plan gefragt wird – beim Verlassen des Buchs und wenn der
   * wichtigste Planschritt seine Art wechselt. Die Frage selbst erscheint, sobald die Analyse da ist (openPlanQuiz);
   * bis dahin hält die Plan-Karte den Plan zurück.
   */
  function preparePlanQuiz(turn, ply) {
    if (!quizAllowed()) return;
    const plan = turn.plan, pq = pqOf(G);
    if (turn.planQuiz || !plan || plan.source === 'book' || !plan.steps || !plan.steps.length) return;
    const key = plan.steps[0].key;
    if (!Predict.wantsPlan({ mode: S.predict, ply, key, seen: pq.keys, lastPly: pq.planPly, justAsked: !!turn.predict })) return;
    const ch = Coach.planChoices(G.pos, G.userSide, ply);
    const built = ch.top && ch.top.key === key ? Predict.planOptions({ top: ch.top, pool: ch.pool, rng: Math.random }) : null;
    if (!built) return;
    const why = pq.keys.length ? 'change' : G.book && ply < 30 ? 'exit' : 'first';
    G.quiz = { kind: 'plan', state: 'wait', ply, key, opts: built.options, why, fresh: false };
  }

  /** Beschriftung einer Planart in der Stellung, in der gefragt wurde (allgemein gehalten, ohne Felder). */
  function planLabels(ply) {
    const ch = Coach.planChoices(G.pos, G.userSide, ply);
    return { ch, label: (key) => (ch.top && ch.top.key === key ? ch.top.label : (ch.pool.find((x) => x.key === key) || {}).label) || Coach.planLabel(key) || key };
  }

  /** Die Analyse ist da: Jetzt wird die vorbereitete Planfrage gestellt. */
  function openPlanQuiz(ply) {
    const q = planQuiz();
    if (!q || q.state !== 'wait' || q.ply !== ply) return;
    q.state = 'ask'; q.fresh = true;
    // wie bei jeder neuen Nachricht des Coachs: Die Frage soll nicht in einem verdeckten Reiter warten
    if (activeTab !== 'Coach' && G.view === null && !G.preview) selectTab('Coach');
    const { label } = planLabels(ply);
    $('announce').textContent = t(`Frage: Welcher Plan passt jetzt? Zur Wahl stehen: ${q.opts.map(label).join('; ')}.`, `Question: Which plan fits now? The choices are: ${q.opts.map(label).join('; ')}.`);
  }

  /**
   * Schließt die Planfrage: mit einer Antwort (Schlüssel der Planart), übersprungen ('') oder still (null), weil
   * weitergespielt oder ein Tipp verlangt wurde. Gezählt wird nur eine Antwort; nach derselben Planart wird in dieser
   * Partie nicht noch einmal gefragt.
   */
  function closePlanQuiz(chosen) {
    const q = planQuiz();
    if (!q) return;
    const pq = pqOf(G), turn = G.turns[q.ply];
    G.quiz = null;
    if (q.state !== 'ask') return; // noch gar nicht gestellt
    if (!pq.keys.includes(q.key) && pq.keys.length < 40) pq.keys.push(q.key);
    pq.planPly = q.ply;
    if (!chosen || !q.opts.includes(chosen) || !turn) return;
    const right = chosen === q.key;
    pq.p[0]++; if (right) pq.p[1]++;
    SC.Profile.predictAnswer(P, 'plan', right);
    turn.planQuiz = { opts: q.opts.slice(), right: q.key, chosen };
    $('announce').textContent = right ? t('Richtig.', 'Correct.') : t(`Nicht ganz. Hier passt: ${planLabels(q.ply).label(q.key)}.`, `Not quite. What fits here: ${planLabels(q.ply).label(q.key)}.`);
  }

  /** Antwort oder Überspringen über die Schaltflächen der Karte: danach erscheint die Plan-Karte wie gewohnt. */
  function answerPlanQuiz(key) {
    if (!planQuiz()) return;
    const inside = $('panelCoach').contains(document.activeElement);
    closePlanQuiz(key);
    render();
    if (inside) focusPanel('Coach');
    save();
  }

  /** Karte mit der Frage „Welcher Plan passt jetzt?“: der Plan des Coachs und zwei, die hier nicht passen. */
  function planQuizCard(q) {
    const { label } = planLabels(q.ply);
    const lead = q.why === 'exit' ? t('Ihr habt das Buch verlassen – ab hier gibt es keinen Buchzug mehr.', 'You have both left the book – from here on there is no book move anymore.')
      : q.why === 'change' ? t('Die Stellung hat ihren Charakter verändert.', 'The character of the position has changed.')
        : t('Schau dir die Stellung in Ruhe an.', 'Take a calm look at the position.');
    const group = h('div', { class: 'quiz-opts', role: 'group', 'aria-labelledby': 'quizTitle' });
    q.opts.forEach((key, i) => {
      group.appendChild(h('button', { type: 'button', class: 'quiz-opt quiz-plan', 'data-opt': String(i), 'data-key': key, 'data-fk': 'quiz' + i, text: label(key), onclick: () => answerPlanQuiz(key) }));
    });
    return h('section', { class: 'card proposal quiz', id: 'quizCard', 'data-kind': 'plan', 'data-state': q.state, 'data-why': q.why },
      h('div', { class: 'kicker kicker-coach', text: t('Vorausdenken', 'Thinking ahead') }),
      h('h2', { class: 'h2', id: 'quizTitle', text: t('Welcher Plan passt jetzt?', 'Which plan fits now?') }),
      h('p', { class: 'ask', text: lead + ' ' + t('Was ist jetzt dein wichtigstes Ziel?', 'What is your most important goal now?') }),
      group,
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'quiz-skip', 'data-fk': 'quizSkip', text: t('Überspringen', 'Skip'), onclick: () => answerPlanQuiz('') })),
      h('p', { class: 'help', text: t('Du kannst auch einfach weiterspielen – dann entfällt die Frage.', 'You can also simply play on – then the question is dropped.') }));
  }

  /**
   * Ergebnis der Planfrage über der Plan-Karte: der Plan des Coachs mit der Begründung aus dem Stellungsbild und –
   * nach einer falschen Antwort – die Voraussetzung, die dem gewählten Plan hier fehlt.
   */
  function planQuizNote(turn) {
    const r = turn.planQuiz;
    if (!r || turn.ply !== G.moves.length || G.pos.side !== G.userSide) return null;
    const { ch, label } = planLabels(turn.ply);
    if (!ch.top || ch.top.key !== r.right) return null;
    const right = r.chosen === r.right;
    const miss = right ? null : ch.pool.find((x) => x.key === r.chosen);
    return h('div', { class: 'alert quiz-result ' + (right ? 'alert-good' : 'alert-info'), role: 'note', 'data-quiz-result': 'plan', 'data-right': right ? '1' : '0' },
      h('div', null,
        h('p', { text: right ? t(`Richtig gesehen: „${label(r.right)}“.`, `Well spotted: “${label(r.right)}”.`) : t(`Hier passt ein anderer Plan: „${label(r.right)}“.`, `A different plan fits here: “${label(r.right)}”.`) }),
        h('p', { text: ch.top.reason || ch.top.text }),
        miss ? h('p', { text: t(`Dein Tipp „${miss.label}“ passt hier nicht: ${miss.why}`, `Your guess “${miss.label}” does not fit here: ${miss.why}`) }) : null));
  }

  /** Stellt „Vorausdenken“ um; wird es abgeschaltet, löst sich eine offene Frage auf (der Computer zieht einfach). */
  function setPredict(mode) {
    mode = Predict.mode(mode);
    if (mode === S.predict) return;
    S.predict = mode;
    if (mode !== 'off' || !G || !G.quiz) return;
    if (replyQuiz()) answerReplyQuiz(null);
    else { G.quiz = null; render(); }
  }

  /**
   * Rollt einen Reiter ohne Gleiten an eine Stelle. Eine Frage muss sofort an ihrem Platz stehen: Eine gleitende
   * Bewegung bliebe auf halbem Weg stecken, wenn mittendrin neu gezeichnet wird (etwa weil das Urteil über den Zug eintrifft).
   */
  function jumpScroll(panel, top) {
    const was = panel.style.scrollBehavior;
    panel.style.scrollBehavior = 'auto';
    panel.scrollTop = top;
    panel.style.scrollBehavior = was;
  }

  /** Merkt, welche Antwort einer offenen Frage den Fokus hat, damit er ein Neuzeichnen des Coach-Reiters übersteht. */
  function focusKey(panel) {
    const a = document.activeElement;
    return a && panel.contains(a) ? a.getAttribute('data-fk') : null;
  }
  function refocus(panel, key) {
    const el = key ? panel.querySelector(`[data-fk="${key}"]`) : null;
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }

  /**
   * Legt die beendete Partie im Lernstand ab (wiederholbar: gleiche Partie wird aktualisiert).
   * Liefert die Stufen des Lernpfads, die dadurch gerade geschafft wurden (Kennungen, meist keine).
   */
  function recordGame(game) {
    if (!game || game.status !== 'over' || !game.result || game.drill || game.puzzle || game.study) return [];
    const sum = Coach.summary(Object.keys(game.fb).map((k) => ({ feedback: game.fb[k] })), game.userSide);
    if (sum.moves < 4) return [];
    let book = 0;
    for (let ply = game.userSide === C.WHITE ? 0 : 1; game.fb[ply] && game.fb[ply].quality === 'book'; ply += 2) book++;
    const r = game.result, op = game.opening.id;
    const fresh = pathUpdate(op, () => SC.Profile.recordGame(P, {
      id: game.id, t: game.endedAt || (game.endedAt = Date.now()), op, side: game.userSide, level: game.level,
      res: r.winner < 0 ? 'd' : r.winner === game.userSide ? 'w' : 'l', acc: sum.accuracy, n: sum.moves, book,
      mis: sum.counts.mistake, bl: sum.counts.blunder, loy: loyaltyOf(game),
    }));
    if (fresh.length) {
      const old = pathNote && pathNote.game === game.id && pathNote.op === op ? pathNote.ids : [];
      pathNote = { game: game.id, op, ids: old.concat(fresh.filter((id) => !old.includes(id))) };
    }
    return fresh;
  }

  function finish(result) {
    G.result = result;
    G.status = 'over';
    if (G.quiz) G.quiz = null;
    if (G.pq) G.pq.hold = null;
    oppEngine.cancel();
    if (result.winner >= 0 && G.pos.inCheck() && !G.pos.legal().length) G.evals[G.moves.length] = result.winner === C.WHITE ? 30000 : -30000;
    const fresh = recordGame(G);
    sound('end');
    selectTab('Coach');
    const won = result.winner === G.userSide;
    $('announce').textContent = (result.winner < 0 ? t('Die Partie endet remis.', 'The game ends in a draw.') : won ? t('Du hast gewonnen.', 'You won.') : t('Der Computer hat gewonnen.', 'The computer won.'))
      + (fresh.length ? ' ' + pathDoneText(G.opening.id, fresh) : '');
    render();
    save();
  }

  function undo() {
    if (!G || T || !G.moves.length) return;
    const lastByUser = ((G.moves.length - 1) % 2 === 0) === (G.userSide === C.WHITE);
    const n = lastByUser ? 1 : 2;
    if (G.moves.length < n) return;
    G.gen++;
    oppEngine.cancel();
    const keep = G.moves.length - n;
    G.moves.length = keep; G.sans.length = keep; G.sanEn.length = keep;
    G.pos = C.replay(G.start, G.moves);
    unwindStrategy(keep);
    for (const k of Object.keys(G.turns)) if (+k > keep) delete G.turns[k];
    for (const k of Object.keys(G.fb)) if (+k >= keep) delete G.fb[k];
    for (const k of Object.keys(G.evals)) if (+k > keep) delete G.evals[k];
    for (const k of Object.keys(G.anP)) if (+k > keep) { delete G.anP[k]; delete G.an[k]; }
    // Vorausdenken: Eine offene Frage gehört zum zurückgenommenen Zug und verschwindet mit ihm
    if (G.quiz) G.quiz = null;
    if (G.pq) {
      if (G.pq.hold && G.pq.hold.ply >= keep) G.pq.hold = null;
      if (G.pq.last >= keep) G.pq.last = G.pq.prev;
    }
    G.result = null; G.view = null; G.preview = null;
    beginUserTurn();
    save();
  }

  async function resign() {
    if (!G || T || G.status === 'over') return;
    const ok = await confirmDialog(t('Partie aufgeben?', 'Resign the game?'),
      t('Die Partie wird als verloren gewertet. Du kannst sie danach im Reiter „Partie“ noch einmal durchgehen.', 'The game counts as lost. Afterwards you can go through it again in the “Game” tab.'),
      t('Aufgeben', 'Resign'));
    if (!ok) return;
    G.gen++;
    finish({ type: 'aufgabe', winner: G.userSide ^ 1 });
  }

  // ---------- Blättern und Vorschau ----------

  function setView(ply) {
    if (!G) return;
    G.preview = null;
    G.view = (ply === null || ply >= G.moves.length) ? null : Math.max(0, ply);
    render();
  }
  function step(dir) {
    if (!G) return;
    if (G.preview) {
      const p = G.preview;
      p.idx = dir === -2 ? 0 : dir === 2 ? p.ucis.length : Math.max(0, Math.min(p.ucis.length, p.idx + dir));
      trackPreview();
      render();
      return;
    }
    const cur = G.view === null ? G.moves.length : G.view;
    setView(dir === -2 ? 0 : dir === 2 ? null : cur + dir);
  }
  /** `kind` kennzeichnet die Vorschau unabhängig von der Sprache des Titels (z. B. 'main' für die Hauptvariante). */
  function startPreview(baseMoves, ucis, title, idx, kind) {
    G.view = null;
    G.preview = { base: baseMoves.slice(), ucis: ucis.slice(), title, idx: idx === undefined ? 1 : idx, kind: kind || '' };
    trackPreview();
    render();
  }
  function endPreview() { G.preview = null; G.view = null; render(); }

  /** Welche Stellung ist gerade auf dem Brett zu sehen? */
  function shown() {
    let moves;
    if (G.preview) moves = G.preview.base.concat(G.preview.ucis.slice(0, G.preview.idx));
    else if (G.view !== null) moves = G.moves.slice(0, G.view);
    else return { pos: G.pos, ply: G.moves.length, live: true, lastUci: G.moves[G.moves.length - 1] || null };
    let pos;
    try { pos = C.replay(G.start, moves); } catch (err) { G.preview = null; G.view = null; return shown(); }
    return { pos, ply: moves.length, live: false, lastUci: moves[moves.length - 1] || null };
  }

  // ---------- Darstellung ----------

  function currentTurn() { return G.turns[G.moves.length] || null; }
  function revealed() { return S.coach === 'full' || G.hint >= 2; }

  function render() {
    if (!G) return;
    renderTop(); renderBoard(true); renderPlayers(); renderEval(); renderControls();
    renderStrip(); renderCoach(); renderPlan(); renderGame(); renderTrain();
    layout();
  }

  function renderTop() {
    $('chipSide').textContent = G.puzzle ? t('Fehlertraining', 'Mistake training') : G.drill ? t('Eröffnung üben', 'Opening practice')
      : G.study ? t('Lernpfad', 'Learning path') : t('Du spielst ', 'You play ') + sideWord(G.userSide);
    $('chipName').textContent = G.opening.name;
  }

  function uciSquares(uci) { return { from: C.sqFromName(uci.slice(0, 2)), to: C.sqFromName(uci.slice(2, 4)) }; }

  function renderBoard(animate) {
    const v = shown();
    const last = v.lastUci ? uciSquares(v.lastUci) : null;
    board.setPosition(v.pos, { lastMove: last, check: v.pos.inCheck() ? v.pos.king[v.pos.side] : -1, animate: animate !== false });
    board.setInteractive(v.live && G.status === 'user');
    renderOverlay();
  }

  /** Pfeile und Markierungen des Coachs; verändert weder Stellung noch Auswahl. */
  function renderOverlay() {
    const v = shown();
    const arrows = [], marks = [];
    if (G.preview) {
      const next = G.preview.ucis[G.preview.idx];
      if (next) arrows.push(Object.assign(uciSquares(next), { kind: 'plan' }));
    } else if (v.live && G.puzzle) {
      const pz = G.puzzle, it = pz.item;
      if (pz.state === 'ask' && pz.showBad) arrows.push(Object.assign(uciSquares(it.bad), { kind: 'danger' }));
      if ((pz.state === 'wrong' || pz.state === 'checking') && pz.tryUci) arrows.push(Object.assign(uciSquares(pz.tryUci), { kind: 'own' }));
      if (pz.state === 'solved') arrows.push(Object.assign(uciSquares(pz.tryUci), { kind: 'plan' }));
      if (pz.state === 'shown') arrows.push(Object.assign(uciSquares(it.best), { kind: 'plan' }));
      if (pz.hinted && (pz.state === 'ask' || pz.state === 'wrong')) marks.push({ sq: uciSquares(it.best).from, kind: 'plan' });
    } else if (v.live && G.drill) {
      const d = G.drill, main = G.status === 'user' ? G.book.lookup(G.pos)[0] : null;
      if (main && d.reveal) arrows.push(Object.assign(uciSquares(main.uci), { kind: 'plan' }));
      else if (main && d.hintLevel === 1) marks.push({ sq: uciSquares(main.uci).from, kind: 'plan' });
    } else if (v.live && G.status === 'user') {
      const turn = currentTurn();
      if (turn) {
        const warns = (turn.reply ? turn.reply.warnings : []).concat(turn.threat ? [turn.threat] : []);
        for (const w of warns) {
          if (w.from !== undefined && w.to !== undefined) arrows.push({ from: w.from, to: w.to, kind: 'danger' });
          else if (w.sq !== undefined) marks.push({ sq: w.sq, kind: 'danger' });
        }
        const plan = turn.plan;
        const prop = G.proposal;
        if (G.focus) for (const sq of G.focus.squares) marks.push({ sq, kind: 'info' });
        if (prop) {
          // eigener Vorschlag dunkel, die Alternative des Coachs in Orange
          arrows.push(Object.assign(uciSquares(prop.uci), { kind: 'own' }));
          const vd = prop.verdict;
          if (vd && vd.alt) arrows.push(Object.assign(uciSquares(vd.alt.uci), { kind: vd.kind === 'ok' ? 'alt' : 'plan' }));
        } else if (plan && plan.candidates.length && !planQuiz()) {
          if (revealed() && (S.arrows || G.hint >= 2 || G.selCand)) {
            const sel = plan.candidates.find((c) => c.uci === G.selCand) || plan.candidates[0];
            arrows.push(Object.assign(uciSquares(sel.uci), { kind: 'plan' }));
          } else if (G.hint === 1) {
            marks.push({ sq: uciSquares(plan.candidates[0].uci).from, kind: 'plan' });
          }
        }
      }
    }
    board.setArrows(arrows, marks);
  }

  function capturedBy(pos, side) {
    // Figuren der Gegenseite, die auf dem Brett fehlen
    const start = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 }, have = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const opp = side ^ 1;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = pos.board[sq];
      if (p && (p >> 3) === opp && (p & 7) < 6) have[p & 7]++;
    }
    const out = [];
    for (const t of [5, 4, 3, 2, 1]) for (let i = have[t]; i < start[t]; i++) out.push(t | (opp << 3));
    return out;
  }

  function renderPlayers() {
    const v = shown();
    const bottom = board.flipped ? C.BLACK : C.WHITE;
    const mat = Coach.materialCount(v.pos).total;
    for (const [id, side] of [['playerTop', bottom ^ 1], ['playerBottom', bottom]]) {
      const el = $(id);
      el.textContent = '';
      const isUser = side === G.userSide;
      el.appendChild(h('span', { class: 'player-dot ' + (side === C.WHITE ? 'w' : 'b') }));
      el.appendChild(h('span', { class: 'player-name', text: isUser ? t('Du', 'You') : 'Computer' }));
      el.appendChild(h('span', { class: 'player-sub', text: isUser ? sideWord(side) : t(`Stufe ${G.level} · ${LEVELS[G.level].name}`, `Level ${G.level} · ${LEVELS[G.level].name}`) }));
      if (G.status !== 'over' && v.live) {
        if (!isUser && G.status === 'cpu') {
          el.appendChild(replyQuiz() ? h('span', { class: 'player-turn', text: t('wartet auf deinen Tipp', 'waiting for your guess') })
            : h('span', { class: 'player-turn thinking', text: t('überlegt', 'thinking') }));
        }
        if (isUser && G.status === 'user') el.appendChild(h('span', { class: 'player-turn', text: t('am Zug', 'to move') }));
      }
      const caps = h('span', { class: 'player-caps' });
      for (const code of capturedBy(v.pos, side)) {
        caps.appendChild(h('img', { src: 'img/pieces/' + SC.pieceImage(code) + '.svg', alt: '', draggable: 'false' }));
      }
      const diff = Math.round((mat[side] - mat[side ^ 1]) / 100);
      if (diff > 0) caps.appendChild(h('span', { class: 'player-diff', text: '+' + diff }));
      el.appendChild(caps);
    }
  }

  function evalAt(ply) {
    for (let p = ply; p >= 0; p--) if (typeof G.evals[p] === 'number') return G.evals[p];
    return 15;
  }

  function renderEval() {
    const bar = $('evalbar');
    bar.classList.toggle('off', !S.evalbar || !!T);
    bar.classList.toggle('flipped', board.flipped);
    const v = shown();
    let score = evalAt(v.ply);
    const decided = G.result && v.live && G.result.winner >= 0;
    if (decided) score = G.result.winner === C.WHITE ? 30000 : -30000;
    const pct = Math.max(3, Math.min(97, Coach.winPct(score)));
    $('evalFill').style.height = pct + '%';
    const num = $('evalNum');
    const mi = Coach.mateIn(score);
    num.textContent = decided ? '' : mi ? 'M' + Math.abs(mi) : dec((Math.abs(score) / 100).toFixed(1));
    const whiteAhead = score >= 0;
    // Zahl steht auf der Seite, die vorne liegt
    const atBottom = board.flipped ? !whiteAhead : whiteAhead;
    num.classList.toggle('top', !atBottom);
    num.style.color = whiteAhead ? '#232C33' : '#F1F2EA';
    bar.setAttribute('aria-label', t('Stellungsbewertung: ', 'Evaluation: ') + Coach.evalText(toWhite(score, G.userSide), G.userSide).text);
  }

  function renderControls() {
    const over = G.status === 'over';
    const canUndo = G.moves.length > (G.userSide === C.WHITE ? 0 : 1);
    $('btnUndo').disabled = !canUndo || !!T;
    const rq = replyQuiz();
    // während der Frage „Was antwortet der Gegner?“ streicht der Tipp einmal eine falsche Antwort
    $('btnHint').disabled = (rq ? rq.cut >= 0 : G.status !== 'user') || G.view !== null || !!G.preview;
    $('btnResign').disabled = over || !!T;
    const cur = G.preview ? G.preview.idx : (G.view === null ? G.moves.length : G.view);
    const max = G.preview ? G.preview.ucis.length : G.moves.length;
    $('navFirst').disabled = $('navPrev').disabled = cur <= 0;
    $('navNext').disabled = $('navLast').disabled = cur >= max;
  }

  // ----- Vorschau- und Rückblickleiste -----

  function moveButtons(startPly, sans, currentIdx, onPick, userSide) {
    const wrap = h('div', { class: 'mainline' });
    sans.forEach((san, i) => {
      const ply = startPly + i;
      if (ply % 2 === 0) wrap.appendChild(h('span', { class: 'mv-no', text: (ply / 2 + 1) + '.' }));
      else if (i === 0) wrap.appendChild(h('span', { class: 'mv-no', text: ((ply - 1) / 2 + 1) + '…' }));
      const mine = userSide !== undefined && (ply % 2 === 0) === (userSide === C.WHITE);
      wrap.appendChild(h('button', {
        type: 'button', class: 'mv' + (i + 1 === currentIdx ? ' current' : '') + (mine ? ' you' : ''),
        text: san, onclick: () => onPick(i + 1), 'aria-current': i + 1 === currentIdx ? 'step' : null,
      }));
    });
    return wrap;
  }

  function renderStrip() {
    const strip = $('strip');
    strip.textContent = '';
    if (G.preview) {
      const p = G.preview;
      const sans = Coach.sansOfLine(C.replay(G.start, p.base), p.ucis);
      strip.hidden = false;
      strip.appendChild(h('div', { class: 'strip-head' },
        h('span', { class: 'strip-title', text: p.title }),
        h('button', { type: 'button', class: 'btn btn-small', text: t('Zurück', 'Back'), disabled: p.idx <= 0, onclick: () => step(-1) }),
        h('button', { type: 'button', class: 'btn btn-small', text: t('Weiter', 'Next'), disabled: p.idx >= p.ucis.length, onclick: () => step(1) }),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', 'data-act': 'preview-end', text: G.study ? t('Vorschau schließen', 'Close preview') : t('Zur Partie', 'Back to game'), onclick: endPreview })));
      strip.appendChild(moveButtons(p.base.length, sans, p.idx, (i) => { p.idx = i; trackPreview(); render(); }, G.userSide));
      // Buchkommentar zum zuletzt gezeigten Zug
      if (p.idx > 0 && G.book) {
        const before = C.replay(G.start, p.base.concat(p.ucis.slice(0, p.idx - 1)));
        const e = G.book.find(before, p.ucis[p.idx - 1]);
        if (e && e.comment) strip.appendChild(h('p', { class: 'strip-text', text: e.comment }));
      } else if (p.idx === 0) {
        strip.appendChild(h('p', { class: 'strip-text', text: t('Mit „Weiter“ oder der Pfeiltaste rechts spielst du die Zugfolge Schritt für Schritt durch.', 'Use “Next” or the right arrow key to play through the line step by step.') }));
      }
      // Lernpfad: Ist „Idee verstehen“ gerade durch dieses Durchspielen geschafft, steht die Bestätigung gleich hier
      if (p.kind === 'main' && pathNote && pathNote.game === 'idea' && pathNote.op === G.opening.id) {
        const hint = pathHint(G.opening.id, 'strip', pathNote.ids);
        if (hint) strip.appendChild(hint);
      }
    } else if (G.view !== null) {
      strip.hidden = false;
      const label = G.view === 0 ? t('Ausgangsstellung', 'Starting position') : t('Rückblick: ', 'Review: ') + Coach.moveLabel(G.view - 1, G.sans[G.view - 1]);
      strip.appendChild(h('div', { class: 'strip-head' },
        h('span', { class: 'strip-title', text: label }),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', text: t('Zur aktuellen Stellung', 'Go to current position'), onclick: () => setView(null) })));
    } else strip.hidden = true;
  }

  // ----- Coach-Reiter -----

  function paragraphs(list) { return (list || []).map((text) => h('p', { text })); }

  function badge(fb) {
    if (fb.pending) return h('span', { class: 'badge pending thinking', text: t('Wird bewertet', 'Being evaluated') });
    const q = Coach.QUALITY[fb.quality] || Coach.QUALITY.good;
    return h('span', { class: 'badge ' + q.tone }, fb.title || q.label, q.glyph ? h('b', { text: ' ' + q.glyph }) : null);
  }

  /** Hinweis, dass der Coach der tatsächlich gespielten Eröffnung folgt. */
  function switchNote(text) {
    return h('div', { class: 'alert alert-info', role: 'note', 'data-note': 'switch' }, h('p', { text }));
  }

  function feedbackCard(fb, live) {
    const quiet = (S.coach === 'errors' && ['book', 'best', 'good'].includes(fb.quality)) || (live && S.coach === 'propose' && !fb.pending);
    const card = h('section', { class: 'card' },
      h('div', { class: 'kicker', text: t('Dein Zug', 'Your move') }),
      h('div', { class: 'move-head' }, h('span', { class: 'move-mid', text: fb.label }), badge(fb)));
    if (!quiet) paragraphs(fb.text).forEach((p) => card.appendChild(p));
    if (fb.switched) {
      const from = switchName(fb.switched, 'from'), to = switchName(fb.switched, 'to');
      card.appendChild(switchNote(fb.switched.open
        ? t(`Damit verlässt du „${from}“. Der Zug passt zu mehreren Eröffnungen: Der Coach folgt vorerst der Theorie von „${to}“ und passt sich an, sobald klar ist, was du spielst.`,
          `With this move you leave “${from}”. The move fits several openings: For now the coach follows the theory of “${to}” and adapts as soon as it is clear what you are playing.`)
        : t(`Eröffnung erkannt: ${to}. Der Coach folgt ab jetzt dieser Eröffnung statt „${from}“.`,
          `Opening recognized: ${to}. From now on the coach follows this opening instead of “${from}”.`)));
    }
    const acts = h('div', { class: 'actions' });
    const base = G.moves.slice(0, fb.ply);
    if (fb.best && fb.best.uci !== fb.uci && ['inacc', 'mistake', 'blunder'].includes(fb.quality)) {
      acts.appendChild(h('button', { type: 'button', class: 'btn btn-small', text: t(`${fb.best.sanDe} auf dem Brett zeigen`, `Show ${fb.best.sanDe} on the board`),
        onclick: () => startPreview(base, [fb.best.uci], t('Besser war ', 'Better was ') + fb.best.sanDe, 0) }));
    }
    if (fb.refutation) {
      acts.appendChild(h('button', { type: 'button', class: 'btn btn-small', text: t('Widerlegung zeigen', 'Show refutation'),
        onclick: () => startPreview(base.concat([fb.uci]), [fb.refutation.uci], t('Die Antwort auf ', 'The reply to ') + fb.sanDe, 0) }));
    }
    if (live && ['mistake', 'blunder'].includes(fb.quality) && G.status !== 'over') {
      acts.appendChild(h('button', { type: 'button', class: 'btn btn-small btn-coach', text: t('Zug zurücknehmen und neu versuchen', 'Take the move back and try again'), onclick: undo }));
    }
    if (acts.childNodes.length) card.appendChild(acts);
    return card;
  }

  function replyCard(turn) {
    const r = turn.reply;
    const card = h('section', { class: 'card' },
      h('div', { class: 'kicker', text: t('Antwort von ', 'Reply by ') + sideWord(G.userSide ^ 1) }),
      h('div', { class: 'move-head' },
        h('span', { class: 'move-big', text: r.label }),
        r.name ? h('span', { class: 'tag', text: r.name }) : null,
        r.sideLine ? h('span', { class: 'tag', text: t('Nebenvariante', 'Sideline') }) : null,
        r.theory ? h('span', { class: 'tag', text: t('Theorie: ', 'Theory: ') + r.theory }) : null,
        !r.inBook && !r.theory && G.book && turn.ply < 30 ? h('span', { class: 'tag', text: t('nicht im Buch', 'not in the book') }) : null,
        r.idea && r.idea.short ? h('span', { class: 'tag', text: t('Plan: ', 'Plan: ') + r.idea.short }) : null));
    const guessed = turn.predict ? predictNote(turn) : null;
    if (guessed) card.appendChild(guessed);
    paragraphs(r.paragraphs).forEach((p) => card.appendChild(p));
    if (turn.switched) {
      const from = switchName(turn.switched, 'from'), to = switchName(turn.switched, 'to');
      card.appendChild(switchNote(turn.switched.open
        ? t(`Diese Stellung gehört nicht mehr zu „${from}“. Der Coach folgt vorerst der Theorie von „${to}“.`,
          `This position no longer belongs to “${from}”. For now the coach follows the theory of “${to}”.`)
        : t(`Eröffnung erkannt: ${to}. Die Stellung gehört nicht mehr zu „${from}“; der Coach folgt ab hier der neuen Eröffnung.`,
          `Opening recognized: ${to}. The position no longer belongs to “${from}”; from here on the coach follows the new opening.`)));
    }
    if (turn.chance && turn.chance.text) {
      // den Zug selbst verrät der Coach nur im Modus „Begleiten“ oder auf Wunsch
      const open = !(turn.ply === G.moves.length && G.status === 'user') || S.coach === 'full' || G.hint >= 2;
      if (open || S.coach !== 'errors') {
        card.appendChild(h('div', { class: 'alert alert-good', role: 'note', id: 'chanceNote' }, h('p', {
          text: open ? turn.chance.text : t(`Chance: Der letzte Zug von ${sideWord(G.userSide ^ 1)} lässt etwas zu. Schau genau hin, bevor du ziehst.`,
            `Chance: ${sideWord(G.userSide ^ 1)}'s last move allows something. Look closely before you move.`),
        })));
      }
    }
    for (const w of (r.warnings || []).concat(turn.threat ? [turn.threat] : [])) {
      card.appendChild(h('div', { class: 'alert', role: 'note' }, h('p', { text: w.text })));
    }
    return card;
  }

  function introCard() {
    const o = G.opening;
    const card = h('section', { class: 'card' },
      h('div', { class: 'kicker', text: t('Deine Strategie', 'Your strategy') }),
      h('h2', { class: 'h2', text: o.name }),
      h('p', { text: o.summary }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small', text: t('Idee und Hauptvariante ansehen', 'View idea and main line'), onclick: () => selectTab('Plan') }),
        h('button', { type: 'button', class: 'btn btn-small btn-quiet', text: t('Andere Strategie wählen', 'Choose another strategy'), onclick: openSetup })));
    const hint = pathHint(o.id, 'intro');
    if (hint) card.appendChild(hint);
    return card;
  }

  /** Erste Stufe eines Tipps: nur die Figur nennen, die ziehen soll. */
  function lookAtHint(type, from) {
    return t(`Tipp: Schau dir ${yourPiece(type, 'acc')} auf ${C.sqName(from)} an. Das Feld ist auf dem Brett markiert.`,
      `Hint: Look at ${yourPiece(type, 'acc')} on ${C.sqName(from)}. The square is marked on the board.`);
  }

  function planCard(turn) {
    const plan = turn.plan;
    const card = h('section', { class: 'card' }, h('div', { class: 'kicker kicker-coach', text: t('Dein Plan', 'Your plan') }));
    if (!plan) return card;
    if (planQuiz()) {
      // gleich kommt die Frage „Welcher Plan passt jetzt?“ – bis dahin verrät die Karte den Plan nicht
      card.appendChild(h('p', { class: 'muted thinking', text: t('Der Coach rechnet die Stellung durch', 'The coach is calculating the position') }));
      return card;
    }
    const answered = turn.planQuiz ? planQuizNote(turn) : null;
    if (answered) card.appendChild(answered);
    if (plan.source !== 'pending' && (S.coach !== 'errors' || G.hint > 0)) card.appendChild(h('p', { text: plan.intro }));
    const show = revealed();
    if (plan.source === 'pending') {
      card.appendChild(h('p', { class: 'muted thinking', text: t('Der Coach rechnet die Stellung durch', 'The coach is calculating the position') }));
    } else if (show) {
      const list = h('ul', { class: 'cands' });
      const selUci = (plan.candidates.find((c) => c.uci === G.selCand) || plan.candidates[0] || {}).uci;
      for (const c of plan.candidates) {
        list.appendChild(h('li', null, h('button', {
          type: 'button', class: 'cand', 'data-uci': c.uci, 'aria-pressed': c.uci === selUci ? 'true' : 'false',
          title: t('Zug auf dem Brett anzeigen', 'Show move on the board'),
          onclick: () => { G.selCand = c.uci; G.hint = Math.max(G.hint, 2); renderOverlay(); renderCoach(); },
        },
        h('span', { class: 'cand-move', text: c.sanDe }),
        h('span', { class: 'cand-label', text: c.label + (c.name ? ' · ' + c.name : '') }),
        h('span', { class: 'cand-text', text: c.text }))));
      }
      card.appendChild(list);
      if (plan.lookahead) {
        const la = plan.lookahead;
        const box = h('div', { class: 'ahead' },
          h('div', { class: 'kicker', text: la.source === 'book' ? t('Vorausdenken: so geht die Theorie weiter', 'Looking ahead: how theory continues') : t('Vorausdenken: die berechnete Hauptvariante', 'Looking ahead: the calculated main line') }),
          h('div', { class: 'ahead-line', text: la.text }),
          h('button', { type: 'button', class: 'btn btn-small', text: t('Auf dem Brett durchspielen', 'Play through on the board'), onclick: () => startPreview(G.moves, la.ucis, t('Vorausdenken', 'Looking ahead'), 1) }));
        if (plan.branches.length > 1) {
          const ul = h('ul', { class: 'branches' });
          for (const b of plan.branches) {
            ul.appendChild(h('li', { class: 'branch' },
              t('Auf ', 'After '), h('b', { text: b.reply }), b.name ? ` (${b.name})` : '', b.answer ? t(' folgt ', ', play ') : '', b.answer ? h('b', { text: b.answer }) : null, '.',
              h('button', { type: 'button', class: 'linkbtn', text: t('ansehen', 'view'), onclick: () => startPreview(G.moves, b.ucis, t('Wenn ' + b.reply + ' kommt', 'If ' + b.reply + ' is played'), 2) })));
          }
          box.appendChild(h('div', { class: 'kicker kicker-gap', text: t('Mögliche Antworten des Gegners', 'Possible replies by your opponent') }));
          box.appendChild(ul);
        }
        card.appendChild(box);
      }
    } else {
      // Fordern / Vorschlagen / Nur Fehler: erst die Idee, den Zug nur auf Wunsch
      if (S.coach === 'propose' && G.hint === 0) {
        card.appendChild(h('p', { class: 'ask', text: t('Welchen Zug würdest du spielen? Zieh ihn auf dem Brett – er gilt erst, wenn du ihn bestätigst. Ich prüfe ihn und sage dir, ob ich einverstanden bin.',
          'Which move would you play? Make it on the board – it only counts once you confirm it. I will check it and tell you whether I agree.') }));
      }
      if (G.hint === 1 && plan.candidates.length) {
        const from = uciSquares(plan.candidates[0].uci).from;
        const code = G.pos.board[from];
        card.appendChild(h('p', { text: lookAtHint(code & 7, from) }));
      }
      card.appendChild(h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small btn-coach', text: G.hint === 0 ? t('Tipp geben', 'Give a hint') : t('Zug zeigen', 'Show move'), onclick: hint })));
    }
    if ((S.coach !== 'errors' || G.hint > 0) && ((plan.steps && plan.steps.length) || (plan.insights && plan.insights.length))) {
      // nach der Eröffnung: Plan aus der Stellung selbst, antippbar – die gemeinten Felder werden auf dem Brett markiert
      const focusBtn = (id, cls, squares, kids) => (!squares.length ? h('div', { class: cls + ' step-static' }, kids) : h('button', {
        type: 'button', class: cls, 'data-focus': id, 'aria-pressed': G.focus && G.focus.id === id ? 'true' : 'false',
        title: t('Felder auf dem Brett zeigen', 'Show squares on the board'),
        onclick: () => { G.focus = G.focus && G.focus.id === id ? null : { id, squares }; renderOverlay(); renderCoach(); },
      }, kids));
      if (plan.steps && plan.steps.length) {
        card.appendChild(h('div', { class: 'h3', text: t('Dein Plan in dieser Stellung', 'Your plan in this position') }));
        card.appendChild(h('ol', { class: 'steps', id: 'planSteps' }, plan.steps.map((st, i) => h('li', null,
          focusBtn('step' + i, 'step', st.squares || [], [h('b', { text: st.short.charAt(0).toUpperCase() + st.short.slice(1) }), h('span', { text: st.text })])))));
      }
      if (plan.insights && plan.insights.length) {
        card.appendChild(h('div', { class: 'h3', text: t('Stellungsbild', 'Position overview') }));
        card.appendChild(h('ul', { class: 'steps insights', id: 'planInsights' }, plan.insights.map((it, i) => h('li', null,
          focusBtn('ins' + i, 'step tone-' + it.tone, it.squares || [], [h('b', { text: it.title }), h('span', { text: it.text })])))));
      }
      if (plan.tips && plan.tips.tips.length) card.appendChild(h('p', { class: 'help', text: plan.tips.tips[0] }));
    } else if (S.coach !== 'errors' || G.hint > 0) {
      if (plan.plans && plan.plans.length) {
        card.appendChild(h('div', { class: 'h3', text: G.opening.id === 'frei' ? t('Leitsätze', 'Guiding principles') : t('Pläne deiner Eröffnung', 'Plans of your opening') }));
        card.appendChild(h('ul', { class: 'bullets' }, plan.plans.slice(0, 3).map((text) => h('li', { text }))));
      } else if (plan.tips && plan.tips.tips.length && plan.source !== 'book') {
        card.appendChild(h('ul', { class: 'tips' }, plan.tips.tips.map((text) => h('li', { text }))));
      }
    }
    return card;
  }

  /** Modus „Vorschlagen“: Urteil des Coachs über den vorgeschlagenen Zug, bevor er gespielt wird. */
  function proposalCard(turn) {
    const prop = G.proposal, fb = prop.fb, vd = prop.verdict;
    const card = h('section', { class: 'card proposal' + (vd ? ' proposal-' + vd.kind : ''), id: 'proposalCard', 'data-kind': vd ? vd.kind : 'pending' },
      h('div', { class: 'kicker kicker-coach', text: t('Dein Vorschlag', 'Your proposal') }),
      h('div', { class: 'move-head' }, h('span', { class: 'move-big', text: prop.label }), fb ? badge(fb) : null));
    const rethink = h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'rethink', text: t('Neu überlegen', 'Think again'), onclick: dropProposal });
    if (!fb) {
      card.appendChild(h('p', { class: 'muted thinking', text: t('Ich prüfe deinen Vorschlag', 'I am checking your proposal') }));
      card.appendChild(h('p', { class: 'help', text: t('Der Zug ist noch nicht gespielt. Du kannst auf dem Brett auch gleich einen anderen vorschlagen.', 'The move has not been played yet. You can also propose a different one on the board right away.') }));
      card.appendChild(h('div', { class: 'actions' }, rethink));
      return card;
    }
    card.appendChild(h('p', { class: 'verdict', text: vd.head }));
    paragraphs(fb.text).forEach((p) => card.appendChild(p));
    if (fb.switched) {
      const from = switchName(fb.switched, 'from'), to = switchName(fb.switched, 'to');
      card.appendChild(switchNote(fb.switched.open
        ? t(`Das ist ein Zug aus einer anderen Eröffnung als „${from}“. Spielst du ihn, folgt der Coach vorerst der Theorie von „${to}“.`,
          `This move comes from a different opening than “${from}”. If you play it, the coach follows the theory of “${to}” for now.`)
        : t(`Das ist ein Zug aus einer anderen Eröffnung: ${to}. Spielst du ihn, folgt der Coach dieser statt „${from}“.`,
          `This move comes from a different opening: ${to}. If you play it, the coach follows that opening instead of “${from}”.`)));
    }
    const plan = turn.plan, la = plan && plan.lookahead;
    if (vd.kind === 'confirm' && la && la.ucis[0] === prop.uci && la.ucis.length > 1) {
      card.appendChild(h('div', { class: 'ahead' },
        h('div', { class: 'kicker', text: la.source === 'book' ? t('Vorausdenken: so geht die Theorie weiter', 'Looking ahead: how theory continues') : t('Vorausdenken: die berechnete Hauptvariante', 'Looking ahead: the calculated main line') }),
        h('div', { class: 'ahead-line', text: la.text }),
        h('button', { type: 'button', class: 'btn btn-small', text: t('Auf dem Brett durchspielen', 'Play through on the board'), onclick: () => startPreview(G.moves, la.ucis, t('Vorausdenken', 'Looking ahead'), 1) })));
    }
    const good = vd.kind === 'confirm' || vd.kind === 'ok';
    const acts = h('div', { class: 'actions' });
    const own = h('button', { type: 'button', class: 'btn btn-small' + (good ? ' btn-primary' : ''), 'data-act': 'play-own',
      text: t((good ? '' : 'Trotzdem ') + prop.sanDe + ' spielen', 'Play ' + prop.sanDe + (good ? '' : ' anyway')), onclick: () => playProposal(prop.uci) });
    const alt = vd.alt ? h('button', { type: 'button', class: 'btn btn-small' + (good ? '' : ' btn-primary'), 'data-act': 'play-alt', 'data-uci': vd.alt.uci,
      text: t('Stattdessen ' + vd.alt.sanDe + ' spielen', 'Play ' + vd.alt.sanDe + ' instead'), onclick: () => playProposal(vd.alt.uci) }) : null;
    if (good) { acts.appendChild(own); if (alt) acts.appendChild(alt); } else { if (alt) acts.appendChild(alt); acts.appendChild(own); }
    if (fb.refutation) {
      acts.appendChild(h('button', { type: 'button', class: 'btn btn-small', text: t('Widerlegung zeigen', 'Show refutation'),
        onclick: () => startPreview(G.moves.concat([prop.uci]), [fb.refutation.uci], t('Die Antwort auf ', 'The reply to ') + prop.sanDe, 0) }));
    }
    acts.appendChild(rethink);
    card.appendChild(acts);
    card.appendChild(h('p', { class: 'help', text: vd.alt
      ? t('Auf dem Brett: dein Vorschlag als dunkler Pfeil, mein Zug in Orange. Noch ist nichts gespielt.', 'On the board: your proposal as a dark arrow, my move in orange. Nothing has been played yet.')
      : t('Noch ist nichts gespielt – der Zug gilt erst, wenn du ihn bestätigst.', 'Nothing has been played yet – the move only counts once you confirm it.') }));
    return card;
  }

  const phaseLabel = (phase) => ({
    eroeffnung: t('Eröffnung', 'Opening'), mittelspiel: t('Mittelspiel', 'Middlegame'), endspiel: t('Endspiel', 'Endgame'),
  }[phase] || Coach.PHASE_LABEL[phase] || '');

  function statusCard(turn) {
    const score = typeof turn.eval === 'number' ? turn.eval : toWhite(evalAt(turn.ply), G.userSide);
    const ev = Coach.evalText(score, G.userSide);
    const phase = Coach.phaseOf(G.pos, turn.ply);
    return h('section', { class: 'card' },
      h('div', { class: 'statusline' },
        h('span', { class: 'dot ' + ev.tone }), h('strong', { text: ev.text }),
        h('span', { text: t('Phase: ', 'Phase: ') + phaseLabel(phase) }),
        h('span', { text: t('Bewertung ', 'Evaluation ') + ev.short })));
  }

  const RESULT_TEXT = {
    matt: (won) => (won
      ? [t('Schachmatt – du hast gewonnen', 'Checkmate – you won'), t('Der gegnerische König steht im Schach und hat kein Fluchtfeld mehr. Stark gespielt.', 'The enemy king is in check and has no escape square left. Well played.')]
      : [t('Schachmatt', 'Checkmate'), t('Dein König steht im Schach und kann nicht mehr entkommen. Schau dir im Rückblick an, wo die Partie gekippt ist.', 'Your king is in check and cannot escape anymore. Look at the review to see where the game turned.')]),
    patt: () => [t('Patt – Remis', 'Stalemate – draw'), t('Die Seite am Zug hat keinen regelgerechten Zug, steht aber nicht im Schach. Das zählt als Unentschieden.', 'The side to move has no legal move but is not in check. That counts as a draw.')],
    material: () => [t('Remis', 'Draw'), t('Keine Seite hat genug Material, um noch mattzusetzen.', 'Neither side has enough material left to deliver checkmate.')],
    wiederholung: () => [t('Remis durch Stellungswiederholung', 'Draw by repetition'), t('Dieselbe Stellung stand dreimal auf dem Brett.', 'The same position was on the board three times.')],
    '50zuege': () => [t('Remis nach der 50-Züge-Regel', 'Draw by the 50-move rule'), t('50 Züge lang wurde kein Bauer gezogen und nichts geschlagen.', 'For 50 moves no pawn was moved and nothing was captured.')],
    aufgabe: () => [t('Partie aufgegeben', 'Game resigned'), t('Aufgeben gehört dazu. Wichtig ist, was du aus der Partie mitnimmst.', 'Resigning is part of the game. What matters is what you take away from it.')],
  };

  function statsBlock(sum) {
    const items = [
      [t('Buchzüge', 'Book moves'), sum.counts.book], [t('Beste und gute', 'Best and good'), sum.counts.best + sum.counts.good],
      [t('Ungenau', 'Inaccuracies'), sum.counts.inacc], [t('Fehler', 'Mistakes'), sum.counts.mistake], [t('Grobe Fehler', 'Blunders'), sum.counts.blunder],
    ];
    if (sum.accuracy !== null) items.unshift([t('Genauigkeit', 'Accuracy'), pct(sum.accuracy)]);
    return h('div', { class: 'stats' }, items.map(([label, num]) =>
      h('div', { class: 'stat' }, h('div', { class: 'stat-num', text: String(num) }), h('div', { class: 'stat-label', text: label }))));
  }

  function gameSummary() {
    const fbs = Object.keys(G.fb).map((k) => ({ feedback: G.fb[k] }));
    return Coach.summary(fbs, G.userSide);
  }

  function overCard() {
    const r = G.result, won = r.winner === G.userSide;
    const [title, text] = (RESULT_TEXT[r.type] || RESULT_TEXT.material)(won);
    const sum = gameSummary();
    const card = h('section', { class: 'card' },
      h('div', { class: 'kicker kicker-coach', text: t('Partie beendet', 'Game over') }),
      h('h2', { class: 'h2', text: title }), h('p', { text: text }));
    if (sum.moves) card.appendChild(statsBlock(sum));
    const pq = G.pq, asked = pq ? pq.r[0] + pq.p[0] : 0;
    if (asked) {
      const right = pq.r[1] + pq.p[1];
      card.appendChild(h('p', { id: 'predictScore', 'data-asked': String(asked), 'data-right': String(right),
        text: t(`Vorausgedacht: ${right} von ${asked} ${asked === 1 ? 'Frage' : 'Fragen'} richtig.`, `Thinking ahead: ${right} of ${asked} ${asked === 1 ? 'question' : 'questions'} correct.`) }));
    }
    if (sum.moments.length) {
      card.appendChild(h('div', { class: 'h3', text: t('Die Schlüsselmomente', 'The key moments') }));
      card.appendChild(h('ul', { class: 'branches' }, sum.moments.slice(0, 6).map((m) =>
        h('li', { class: 'branch' }, h('b', { text: m.label }), ' – ' + m.title + (m.best ? t(`, besser ${m.best.sanDe}`, `, better ${m.best.sanDe}`) : '') + '.',
          h('button', { type: 'button', class: 'linkbtn', text: t('ansehen', 'view'), onclick: () => setView(m.ply) })))));
    }
    if (sum.lessons.length) {
      card.appendChild(h('div', { class: 'h3', text: t('Für die nächste Partie', 'For the next game') }));
      card.appendChild(h('ul', { class: 'bullets' }, sum.lessons.map((text) => h('li', { text }))));
    }
    const advice = adviceBlock();
    if (advice) card.appendChild(advice);
    // Lernpfad: hat diese Partie eine Stufe geschafft, steht hier die Bestätigung, sonst der Stand
    const hint = T ? null : pathHint(G.opening.id, 'over', pathNote && pathNote.game === G.id && pathNote.op === G.opening.id ? pathNote.ids : null);
    if (hint) card.appendChild(hint);
    card.appendChild(h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn btn-primary', id: 'btnAgain', text: t('Gleiche Strategie noch einmal', 'Same strategy again'), onclick: newGame }),
      h('button', { type: 'button', class: 'btn', text: t('Andere Strategie wählen', 'Choose another strategy'), onclick: openSetup })));
    return card;
  }

  /** Zuletzt übernommener Vorschlag des Coachs ({ game, kind, to }): bleibt als Bestätigung an dieser Partie stehen. */
  let adviceNote = null;
  const adviceTitle = (a) => (a.kind === 'mode'
    ? t(`Coaching „${COACH_MODES[a.to].name}“ ausprobieren?`, `Try “${COACH_MODES[a.to].name}” coaching?`)
    : t(`Computer auf Stufe ${a.to} (${LEVELS[a.to].name}) stellen?`, `Set the computer to level ${a.to} (${LEVELS[a.to].name})?`));
  const adviceDone = (a) => (a.kind === 'mode'
    ? t(`Übernommen: Ab jetzt gilt das Coaching „${COACH_MODES[a.to].name}“. ${COACH_MODES[a.to].desc}`, `Done: From now on “${COACH_MODES[a.to].name}” coaching applies. ${COACH_MODES[a.to].desc}`)
    : t(`Übernommen: In der nächsten Partie spielt der Computer auf Stufe ${a.to} (${LEVELS[a.to].name}).`, `Done: In the next game the computer plays at level ${a.to} (${LEVELS[a.to].name}).`));

  /** Nach einer beendeten Partie: höchstens ein Vorschlag aus dem Partiearchiv (Stärke oder Coaching anpassen). */
  function adviceBlock() {
    if (T || !G || G.status !== 'over' || G.drill || G.puzzle) return null;
    if (adviceNote && adviceNote.game === G.id) {
      return h('div', { class: 'advice', id: 'adviceCard' },
        h('div', { class: 'kicker kicker-coach', text: t('Vorschlag des Coachs', 'Suggestion from the coach') }),
        h('p', { id: 'adviceDone', text: adviceDone(adviceNote) }));
    }
    const a = Advisor.adjust(P, S, Date.now());
    if (!a) return null;
    const refocus = () => { const b = $('btnAgain'); if (b) b.focus(); };
    return h('div', { class: 'advice', id: 'adviceCard', 'data-kind': a.kind, 'data-to': String(a.to) },
      h('div', { class: 'kicker kicker-coach', text: t('Vorschlag des Coachs', 'Suggestion from the coach') }),
      h('p', { class: 'ask', text: adviceTitle(a) }),
      h('p', { text: loc(a.reason) }),
      h('div', { class: 'actions' },
        h('button', {
          type: 'button', class: 'btn btn-small btn-primary', id: 'adviceAccept', text: t('Übernehmen', 'Apply'),
          onclick: () => {
            if (a.kind === 'mode') setCoachMode(a.to); else S.level = a.to;
            adviceNote = { game: G.id, kind: a.kind, to: a.to };
            render(); save(); refocus();
            $('announce').textContent = adviceDone(adviceNote);
          },
        }),
        h('button', {
          type: 'button', class: 'btn btn-small', id: 'adviceDismiss', text: t('Nicht jetzt', 'Not now'),
          onclick: () => { S.snooze = Advisor.snooze(S.snooze, a.kind, Date.now()); render(); save(); refocus(); },
        })));
  }

  function renderCoach() {
    const panel = $('panelCoach');
    const keepScroll = panel.scrollTop;
    const focused = focusKey(panel);
    // eine offene Frage bleibt an ihrem Platz, auch wenn darüber Text dazukommt (das Urteil über den eigenen Zug trifft oft später ein)
    const openQuiz = panel.hidden ? null : panel.querySelector('#quizCard');
    const anchor = openQuiz ? openQuiz.getBoundingClientRect().top - panel.getBoundingClientRect().top : null;
    panel.textContent = '';
    const len = G.moves.length;
    if (G.puzzle && !(G.view !== null && !G.preview)) { panel.appendChild(puzzleCard()); return; }
    if (G.study) { panel.appendChild(studyCard()); return; }
    if (G.drill && !(G.view !== null && !G.preview)) {
      const lastFb = G.fb[G.status === 'cpu' ? len - 1 : len - 2];
      if (lastFb && G.drill.state !== 'done') panel.appendChild(feedbackCard(lastFb, false));
      const tn = G.turns[len];
      if (tn && tn.reply && G.status === 'user') panel.appendChild(replyCard(tn));
      panel.appendChild(drillCard());
      panel.scrollTop = panel.scrollHeight;
      return;
    }

    // Rückblick: die Karten zum gezeigten Zug
    if (G.view !== null && !G.preview) {
      const ply = G.view;
      const userToMove = (ply % 2 === 0) === (G.userSide === C.WHITE);
      if (ply === 0) { panel.appendChild(introCard()); return; }
      if (userToMove) {
        const tn = G.turns[ply];
        if (G.fb[ply - 2]) panel.appendChild(feedbackCard(G.fb[ply - 2], false));
        if (tn && tn.reply) panel.appendChild(replyCard(tn));
        if (tn && tn.plan && tn.plan.candidates.length) {
          panel.appendChild(h('section', { class: 'card' },
            h('div', { class: 'kicker kicker-coach', text: t('Empfehlung in dieser Stellung', 'Recommendation in this position') }),
            h('p', { text: tn.plan.candidates.map((c) => `${c.sanDe} (${c.label})`).join(', ') + '.' })));
        }
      } else if (G.fb[ply - 1]) {
        panel.appendChild(feedbackCard(G.fb[ply - 1], false));
      }
      if (!panel.childNodes.length) panel.appendChild(h('p', { class: 'prose muted', text: t('Zu dieser Stellung gibt es keinen gespeicherten Kommentar.', 'There is no saved comment for this position.') }));
      return;
    }

    if (G.status === 'over') {
      panel.appendChild(overCard());
      const lastUser = Math.max(-1, ...Object.keys(G.fb).map(Number));
      if (lastUser >= 0 && lastUser >= len - 2) panel.appendChild(feedbackCard(G.fb[lastUser], false));
      const tn = G.turns[len];
      if (tn && tn.reply) panel.appendChild(replyCard(tn));
      return;
    }

    if (len <= 1) panel.appendChild(introCard());
    if (G.status === 'cpu') {
      const rq = replyQuiz();
      if (rq) {
        // die Frage steht oben; das Urteil über den eigenen Zug wartet, bis geantwortet ist (es verriete oft die Antwort)
        panel.appendChild(replyQuizCard(rq));
        if (G.fb[len - 1]) panel.appendChild(feedbackHead(G.fb[len - 1]));
        if (rq.fresh && !panel.hidden) { rq.fresh = false; jumpScroll(panel, 0); } else panel.scrollTop = Math.min(keepScroll, panel.scrollHeight);
        refocus(panel, focused);
        return;
      }
      if (G.fb[len - 1]) panel.appendChild(feedbackCard(G.fb[len - 1], true));
      panel.appendChild(h('section', { class: 'card' },
        h('div', { class: 'kicker', text: t('Antwort von ', 'Reply by ') + sideWord(G.userSide ^ 1) }),
        h('p', { class: 'muted thinking', text: t('Der Computer überlegt', 'The computer is thinking') })));
      return;
    }
    const turn = currentTurn();
    if (!turn) return;
    if (G.fb[len - 2]) panel.appendChild(feedbackCard(G.fb[len - 2], true));
    if (turn.reply) panel.appendChild(replyCard(turn));
    let propCard = null, quizCard = null;
    const pz = planQuiz();
    if (G.proposal) panel.appendChild(propCard = proposalCard(turn));
    else if (pz && pz.state === 'ask') panel.appendChild(quizCard = planQuizCard(pz));
    else panel.appendChild(planCard(turn));
    panel.appendChild(statusCard(turn));
    panel.scrollTop = Math.min(keepScroll, panel.scrollHeight);
    // das neue Urteil oder die neue Frage in den sichtbaren Bereich des Coach-Fensters holen (ohne die Seite zu verschieben)
    const reveal = (card, jump) => {
      const pr = panel.getBoundingClientRect(), cr = card.getBoundingClientRect();
      if (panel.scrollHeight > panel.clientHeight + 4) {
        let top = panel.scrollTop;
        if (cr.bottom > pr.bottom) top += Math.min(cr.bottom - pr.bottom + 8, cr.top - pr.top);
        else if (cr.top < pr.top) top -= pr.top - cr.top + 8;
        if (jump) jumpScroll(panel, top); else panel.scrollTop = top;
      }
    };
    if (propCard && G.proposal.fresh) {
      G.proposal.fresh = false;
      reveal(propCard);
    } else if (quizCard && pz.fresh && !panel.hidden) {
      pz.fresh = false;
      reveal(quizCard, true);
    } else if (quizCard && anchor !== null && !panel.hidden) {
      jumpScroll(panel, panel.scrollTop + quizCard.getBoundingClientRect().top - panel.getBoundingClientRect().top - anchor);
    }
    if (quizCard) refocus(panel, focused);
  }

  function hint() {
    if (G && replyQuiz()) { hintReplyQuiz(); return; }
    if (!G || G.status !== 'user') return;
    if (G.puzzle) { G.puzzle.hinted = true; G.view = null; G.preview = null; selectTab('Coach'); render(); return; }
    if (G.drill) {
      const d = G.drill;
      d.hinted = true; d.hintLevel = Math.min(2, (d.hintLevel || 0) + 1);
      if (d.hintLevel >= 2) d.reveal = true;
      G.view = null; G.preview = null; selectTab('Coach'); render();
      return;
    }
    const turn = currentTurn();
    if (turn && turn.plan && turn.plan.source === 'pending') { selectTab('Coach'); return; }
    closePlanQuiz(null); // der Tipp zeigt den Plan: Die Frage danach entfällt (und zählt nicht)
    G.proposal = null;
    G.hint = S.coach === 'full' ? 2 : Math.min(2, G.hint + 1);
    if (G.hint >= 2 && turn && turn.plan && turn.plan.candidates.length && !G.selCand) G.selCand = turn.plan.candidates[0].uci;
    selectTab('Coach');
    G.view = null; G.preview = null;
    render();
  }

  // ----- Strategie-Reiter -----

  function renderPlan() {
    const panel = $('panelPlan');
    panel.textContent = '';
    const o = G.opening;
    panel.appendChild(h('h2', { class: 'h2', text: o.name }));
    panel.appendChild(h('div', { class: 'taglist' },
      o.eco ? h('span', { class: 'tag', text: 'ECO ' + o.eco }) : null,
      h('span', { class: 'tag', text: difficulty(o.level) }),
      // „Für Einsteiger“ steht schon als Schwierigkeit da und soll nicht doppelt erscheinen
      (o.tags || []).filter((text) => text !== difficulty(o.level)).map((text) => h('span', { class: 'tag', text }))));
    panel.appendChild(h('p', { class: 'prose', text: o.idea }));
    const hint = pathHint(o.id, 'plan', pathNote && pathNote.game === 'idea' && pathNote.op === o.id ? pathNote.ids : null);
    if (hint) panel.appendChild(hint);
    const book = G.book;
    if (book && book.mainLine.length) {
      panel.appendChild(h('div', { class: 'h3', text: t('Hauptvariante zum Durchspielen', 'Main line to play through') }));
      const ucis = book.mainLine.map((e) => e.uci);
      const cur = G.preview && G.preview.kind === 'main' ? G.preview.idx : -1;
      panel.appendChild(moveButtons(0, book.mainLine.map((e) => e.sanDe), cur, (i) => startPreview([], ucis, t('Hauptvariante', 'Main line'), i, 'main'), G.userSide));
      panel.appendChild(h('p', { class: 'help', text: t('Deine Züge sind unterstrichen. Tippe einen Zug an: Das Brett zeigt die Stellung, oben steht die Erklärung.', 'Your moves are underlined. Tap a move: The board shows the position, and the explanation appears above.') }));
    }
    panel.appendChild(h('div', { class: 'h3', text: t('Typische Pläne', 'Typical plans') }));
    panel.appendChild(h('ul', { class: 'bullets' }, (o.plans || []).map((text) => h('li', { text }))));
    panel.appendChild(h('div', { class: 'h3', text: t('Darauf musst du achten', 'What to watch out for') }));
    panel.appendChild(h('ul', { class: 'bullets' }, (o.watch || []).map((text) => h('li', { text }))));
    panel.appendChild(h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn', text: t('Andere Strategie wählen', 'Choose another strategy'), onclick: openSetup })));
  }

  // ----- Partie-Reiter -----

  function pgnText() {
    const r = G.result;
    const res = !r ? '*' : r.winner < 0 ? '1/2-1/2' : r.winner === C.WHITE ? '1-0' : '0-1';
    const you = t('Du', 'You'), cpu = t(`Computer (Stufe ${G.level})`, `Computer (level ${G.level})`);
    let s = `[Event "Schachcoach"]\n[White "${G.userSide === C.WHITE ? you : cpu}"]\n[Black "${G.userSide === C.BLACK ? you : cpu}"]\n[Result "${res}"]\n\n`;
    G.sanEn.forEach((san, i) => { s += (i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + san + ' '; });
    return s + res;
  }

  function renderGame() {
    const panel = $('panelGame');
    panel.textContent = '';
    const sum = gameSummary();
    panel.appendChild(h('div', { class: 'kicker', text: t(`Partie gegen Stufe ${G.level} · ${G.opening.name}`, `Game against level ${G.level} · ${G.opening.name}`) }));
    if (sum.moves) panel.appendChild(statsBlock(sum));
    if (!G.moves.length) {
      panel.appendChild(h('p', { class: 'prose muted', text: t('Noch kein Zug gespielt. Hier entsteht die Mitschrift deiner Partie.', 'No move played yet. The record of your game will appear here.') }));
      return;
    }
    const graph = evalGraph();
    if (graph) panel.appendChild(graph);
    panel.appendChild(h('div', { class: 'h3', text: t('Mitschrift', 'Move list') }));
    const table = h('div', { class: 'movetable' });
    const cur = G.view === null ? G.moves.length : G.view;
    for (let i = 0; i < G.sans.length; i++) {
      if (i % 2 === 0) table.appendChild(h('span', { class: 'no', text: (i / 2 + 1) + '.' }));
      const fb = G.fb[i];
      table.appendChild(h('button', {
        type: 'button', class: 'mv' + (cur === i + 1 && !G.preview ? ' current' : ''), onclick: () => setView(i + 1),
        title: fb && fb.title ? fb.title : null,
      }, h('span', { class: 'q ' + (fb && fb.quality ? fb.quality : '') }), G.sans[i]));
    }
    panel.appendChild(table);
    panel.appendChild(h('p', { class: 'help', text: t('Tippe einen Zug an, um die Stellung und den Kommentar des Coachs dazu zu sehen. Die Punkte zeigen die Qualität deiner Züge.', "Tap a move to see the position and the coach's comment on it. The dots show the quality of your moves.") }));
    const area = h('textarea', { class: 'pgn', id: 'pgnText', readonly: true, hidden: true, 'aria-label': t('Partie im PGN-Format', 'Game in PGN format') });
    panel.appendChild(h('div', { class: 'actions' },
      h('button', {
        type: 'button', class: 'btn btn-small', id: 'btnCopyPgn', text: t('Notation kopieren (PGN)', 'Copy notation (PGN)'),
        onclick: (e) => {
          const text = pgnText(), btn = e.currentTarget;
          const show = () => { area.value = text; area.hidden = false; area.focus(); area.select(); };
          try {
            navigator.clipboard.writeText(text).then(() => { btn.textContent = t('Kopiert', 'Copied'); setTimeout(() => { btn.textContent = t('Notation kopieren (PGN)', 'Copy notation (PGN)'); }, 1600); }, show);
          } catch (err) { show(); }
        },
      })));
    panel.appendChild(area);
  }

  // ---------- Töne ----------

  let audioCtx = null, gestureSeen = false;
  /** Kurze, leise Signaltöne über Web Audio (keine Dateien). Erst nach der ersten Eingabe, wie es Browser verlangen. */
  function sound(kind) {
    if (!S.sound || !gestureSeen) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const tones = {
        move: [[208, 0.07]], capture: [[156, 0.1]], check: [[330, 0.08], [440, 0.11]],
        good: [[392, 0.09], [523, 0.15]], bad: [[175, 0.17]], end: [[262, 0.12], [330, 0.12], [392, 0.22]],
      }[kind] || [];
      let t = audioCtx.currentTime + 0.01;
      for (const [freq, dur] of tones) {
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = kind === 'move' || kind === 'capture' ? 'triangle' : 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.11, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t); osc.stop(t + dur + 0.03);
        t += dur * 0.85;
      }
    } catch (err) { /* ohne Ton geht es auch */ }
  }

  // ---------- Training: gemeinsame Grundlage ----------

  /** Baut eine Übungsstellung als eigenständiges Spielobjekt, damit Brett und Anzeige wie gewohnt arbeiten. */
  function sessionGame(moves, opening, userSide, extra) {
    const pos = C.replay(C.START_FEN, moves);
    const g = Object.assign({
      gen: (G ? G.gen : 0) + 1, id: '', start: C.START_FEN, moves: moves.slice(), sans: [], sanEn: [], turns: {}, fb: {}, evals: {},
      pos, opening, book: SC.Book.forOpening(opening), userSide, level: S.level,
      status: 'user', result: null, view: null, preview: null, an: {}, anP: {}, hint: 0, selCand: null, proposal: null,
    }, extra);
    const p = new C.Position();
    for (const u of g.moves) { const m = p.moveFromUci(u); const san = p.san(m); g.sanEn.push(san); g.sans.push(C.sanDe(san)); p.make(m); }
    return g;
  }

  /** Unterbricht die laufende Partie; sie bleibt gespeichert und geht nach dem Training weiter. */
  function enterTraining(kind, data) {
    if (!T) {
      oppEngine.cancel();
      G.gen++;
      // eine offene Frage des Vorausdenkens wartet nicht im Hintergrund: Nach der Übung wird sie neu gestellt
      if (G.quiz) G.quiz = null;
      T = { stash: G, stashFlipped: board.flipped };
    }
    for (const k of Object.keys(T)) if (k !== 'stash' && k !== 'stashFlipped') delete T[k];
    Object.assign(T, { kind }, data);
    pathNote = null;
  }

  function leaveTraining() {
    if (!T) return;
    const stash = T.stash, flipped = T.stashFlipped;
    stash.gen = G.gen + 1;
    T = null; G = stash; G.view = null; G.preview = null;
    pathNote = null;
    board.setFlipped(flipped);
    selectTab('Coach');
    if (G.status === 'over') render();
    else if (G.pos.side === G.userSide) beginUserTurn();
    else { G.status = 'cpu'; render(); cpuMove(); }
  }

  // ---------- Fehlertraining ----------

  function startPuzzles(all) {
    let items = SC.Profile.due(P, Date.now());
    if (!items.length && all) items = P.bank.slice().sort((a, b) => a.ok - b.ok);
    if (!items.length) return;
    enterTraining('puzzle', { queue: items.slice(0, 8).map((b) => b.id), idx: 0, clean: 0, done: false });
    loadPuzzle();
  }

  function loadPuzzle() {
    while (T.idx < T.queue.length) {
      const item = P.bank.find((b) => b.id === T.queue[T.idx]);
      if (item) {
        try {
          const g = sessionGame(item.moves, openingById(item.op), item.side, {
            puzzle: { item, state: 'ask', tries: 0, fb: null, tryUci: null, trySan: '', showBad: true, hinted: false, graded: false, outcome: '' },
          });
          const best = g.pos.moveFromUci(item.best), bad = g.pos.moveFromUci(item.bad);
          if (g.pos.side !== item.side || !best || !bad || g.pos.result()) throw new Error('Aufgabe passt nicht');
          g.puzzle.bestSan = C.sanDe(g.pos.san(best));
          g.puzzle.badLabel = Coach.moveLabel(item.moves.length, C.sanDe(g.pos.san(bad)));
          G = g;
          board.setFlipped(item.side === C.BLACK);
          selectTab('Coach'); render();
          return;
        } catch (err) { SC.Profile.removeMistake(P, item.id); save(); }
      }
      T.idx++;
    }
    T.done = true;
    if (G.puzzle) { G.puzzle.state = 'done'; G.status = 'idle'; render(); } else leaveTraining();
  }

  function gradePuzzle(success) {
    const pz = G.puzzle;
    if (pz.graded) return;
    pz.graded = true;
    pz.outcome = SC.Profile.grade(P, pz.item.id, success, Date.now());
    if (success) T.clean++;
    save();
  }

  function puzzleMove(m) {
    const pz = G.puzzle, game = G, ply = G.moves.length, uci = G.pos.uci(m);
    if (pz.state !== 'ask' && pz.state !== 'wrong') { renderBoard(false); return; }
    pz.state = 'checking'; pz.tryUci = uci; pz.trySan = C.sanDe(G.pos.san(m)); pz.showBad = false; pz.fb = null;
    G.status = 'idle';
    render();
    (async () => {
      const entry = game.book ? game.book.find(game.pos, uci) : null;
      const an = await requestAnalysis(ply);
      if (G !== game || pz.tryUci !== uci) return;
      let played = an && an.lines ? an.lines.find((l) => l.move === uci) : null;
      if (an && !played) played = await coachEngine.request('evalMove', { start: game.start, moves: game.moves.slice(), move: uci, timeMs: 450, minDepth: ANALYSIS_DEPTH, maxMs: 4000 }).catch(() => null);
      if (G !== game || pz.tryUci !== uci) return;
      const pos = C.replay(game.start, game.moves);
      const fb = Coach.judgeMove({ pos, move: pos.moveFromUci(uci), entry, bookEntries: [], analysis: an, played, userSide: game.userSide, ply, opening: game.opening, proposal: true });
      const rated = !!entry || !!played;
      const ok = uci === pz.item.best || (rated && ['book', 'best', 'good'].includes(fb.quality));
      pz.fb = fb; pz.tries++;
      if (ok) {
        pz.state = 'solved';
        gradePuzzle(pz.tries === 1 && !pz.hinted);
        sound('good');
        $('announce').textContent = t(`Richtig: ${pz.trySan}.`, `Correct: ${pz.trySan}.`);
      } else {
        pz.state = 'wrong'; game.status = 'user';
        gradePuzzle(false);
        sound('bad');
        $('announce').textContent = t(`${pz.trySan} ist es noch nicht.`, `${pz.trySan} is not it yet.`);
      }
      render();
    })();
  }

  function showPuzzleSolution() {
    const pz = G.puzzle;
    gradePuzzle(false);
    pz.state = 'shown'; G.status = 'idle';
    render();
  }

  function nextPuzzle() { T.idx++; loadPuzzle(); }

  /** Satz des Coachs, der den besseren Zug nennt (deutsch und englisch, siehe Coach.judgeMove). */
  const SOLUTION_GIVEAWAY = /^(Besser ist |Better is )/;

  function puzzleCard() {
    const pz = G.puzzle, it = pz.item, n = T.queue.length;
    const stop = h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'train-stop', text: t('Training beenden', 'End training'), onclick: leaveTraining });
    if (pz.state === 'done') {
      const open = SC.Profile.due(P, Date.now()).length;
      return h('section', { class: 'card', id: 'puzzleCard', 'data-state': 'done' },
        h('div', { class: 'kicker kicker-coach', text: t('Fehlertraining', 'Mistake training') }),
        h('h2', { class: 'h2', text: t('Runde geschafft', 'Round complete') }),
        h('p', { text: t(`${T.clean} von ${n} ${n === 1 ? 'Aufgabe' : 'Aufgaben'} hast du auf Anhieb gelöst.` + (open ? ` ${open} ${open === 1 ? 'Aufgabe ist' : 'Aufgaben sind'} noch offen.` : ' Für heute ist alles wiederholt.'),
          `You solved ${T.clean} of ${n} ${n === 1 ? 'exercise' : 'exercises'} on the first try.` + (open ? ` ${open} ${open === 1 ? 'exercise is' : 'exercises are'} still open.` : ' Everything has been reviewed for today.')) }),
        h('p', { class: 'help', text: t('Gelöste Aufgaben kommen nach einem, vier und zwölf Tagen wieder. Nach vier richtigen Lösungen in Folge gelten sie als gelernt.', 'Solved exercises come back after one, four and twelve days. After four correct solutions in a row they count as learned.') }),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'train-back', text: t('Zurück zur Partie', 'Back to the game'), onclick: leaveTraining }),
          open ? h('button', { type: 'button', class: 'btn', text: t('Weitere Aufgaben', 'More exercises'), onclick: () => startPuzzles(false) }) : null));
    }
    const card = h('section', { class: 'card proposal', id: 'puzzleCard', 'data-state': pz.state },
      h('div', { class: 'kicker kicker-coach', text: t(`Fehlertraining · Aufgabe ${T.idx + 1} von ${n}`, `Mistake training · Exercise ${T.idx + 1} of ${n}`) }),
      h('h2', { class: 'h2', text: t('Finde einen besseren Zug', 'Find a better move') }),
      h('p', { text: t(`In einer Partie (${G.opening.name}) hast du hier ${pz.badLabel} gespielt – ${it.q === 'blunder' ? 'ein grober Fehler' : 'ein Fehler'}. Du bist mit ${sideWord(G.userSide)} am Zug.`,
        `In a game (${G.opening.name}) you played ${pz.badLabel} here – ${it.q === 'blunder' ? 'a blunder' : 'a mistake'}. You are ${sideWord(G.userSide)}, and it is your move.`) }));
    const acts = h('div', { class: 'actions' });
    const tip = h('button', { type: 'button', class: 'btn btn-small btn-coach', text: t('Tipp geben', 'Give a hint'), disabled: pz.hinted, onclick: hint });
    const solve = h('button', { type: 'button', class: 'btn btn-small', 'data-act': 'puzzle-solution', text: t('Lösung zeigen', 'Show solution'), onclick: showPuzzleSolution });
    const next = h('button', { type: 'button', class: 'btn btn-small btn-primary', 'data-act': 'puzzle-next', text: T.idx + 1 < n ? t('Nächste Aufgabe', 'Next exercise') : t('Runde abschließen', 'Finish round'), onclick: nextPuzzle });
    const hintText = () => {
      const from = uciSquares(it.best).from;
      return h('p', { text: lookAtHint(G.pos.board[from] & 7, from) });
    };
    if (pz.state === 'ask') {
      card.appendChild(h('p', { class: 'ask', text: t('Was würdest du heute spielen? Zieh den Zug auf dem Brett.', 'What would you play today? Make the move on the board.') + (pz.showBad ? t(' Der rote Pfeil zeigt deinen damaligen Zug.', ' The red arrow shows the move you played back then.') : '') }));
      if (pz.hinted) card.appendChild(hintText());
      acts.appendChild(tip); acts.appendChild(solve);
    } else if (pz.state === 'checking') {
      card.appendChild(h('p', { class: 'muted thinking', text: t(`Ich prüfe ${pz.trySan}`, `I am checking ${pz.trySan}`) }));
    } else if (pz.state === 'wrong') {
      card.classList.add('proposal-warn');
      card.appendChild(h('p', { class: 'verdict', text: pz.tryUci === it.bad
        ? t(`${pz.trySan} war dein Zug aus der Partie – der ist es nicht.`, `${pz.trySan} was your move from the game – that is not it.`)
        : t(`${pz.trySan} ist es noch nicht.`, `${pz.trySan} is not it yet.`) }));
      // der Satz mit dem besseren Zug würde die Lösung verraten
      paragraphs(pz.fb.text.filter((text) => text !== pz.fb.betterText && !SOLUTION_GIVEAWAY.test(text))).forEach((p) => card.appendChild(p));
      card.appendChild(h('p', { class: 'ask', text: t('Versuch es noch einmal.', 'Try again.') }));
      if (pz.hinted) card.appendChild(hintText());
      if (pz.fb.refutation) {
        acts.appendChild(h('button', { type: 'button', class: 'btn btn-small', text: t('Widerlegung zeigen', 'Show refutation'),
          onclick: () => startPreview(G.moves.concat([pz.tryUci]), [pz.fb.refutation.uci], t('Die Antwort auf ', 'The reply to ') + pz.trySan, 0) }));
      }
      acts.appendChild(tip); acts.appendChild(solve);
    } else {
      const solved = pz.state === 'solved';
      card.classList.add(solved ? 'proposal-confirm' : 'proposal-alt');
      card.appendChild(h('p', { class: 'verdict', text: solved ? t(`Richtig – ${pz.trySan}.`, `Correct – ${pz.trySan}.`) : t(`Die Lösung ist ${pz.bestSan}.`, `The solution is ${pz.bestSan}.`) }));
      if (solved) paragraphs(pz.fb.text).forEach((p) => card.appendChild(p));
      else {
        const why = Coach.reasonFor ? Coach.reasonFor(G.pos, G.pos.moveFromUci(it.best), true) : '';
        if (why) card.appendChild(h('p', { text: why }));
      }
      const when = pz.outcome === 'learned' ? t('Viermal in Folge gelöst – diese Aufgabe gilt als gelernt.', 'Solved four times in a row – this exercise counts as learned.')
        : pz.outcome === 'later' ? t('Auf Anhieb gelöst. Die Aufgabe kommt in ein paar Tagen zur Wiederholung.', 'Solved on the first try. The exercise will come back for review in a few days.')
          : t('Weil es nicht auf Anhieb geklappt hat, bleibt die Aufgabe in der Sammlung und kommt bald wieder.', 'Because it did not work on the first try, the exercise stays in the collection and will come back soon.');
      card.appendChild(h('p', { class: 'help', text: when }));
      acts.appendChild(next);
    }
    acts.appendChild(stop);
    card.appendChild(acts);
    return card;
  }

  // ---------- Eröffnung üben ----------

  function startDrill(opId, vary) {
    const opening = openingById(opId);
    const book = SC.Book.forOpening(opening);
    if (!book || !book.mainLine.length) return;
    enterTraining('drill', {});
    G = sessionGame([], opening, opening.side === 'b' ? C.BLACK : C.WHITE, {
      drill: { vary: !!vary, known: 0, total: 0, tries: 0, state: 'ask', missed: [], reveal: false, hintLevel: 0, hinted: false, wrongSan: '' },
    });
    board.setFlipped(G.userSide === C.BLACK);
    selectTab('Coach');
    if (G.pos.side === G.userSide) beginUserTurn();
    else { G.status = 'cpu'; render(); cpuMove(); }
  }

  function drillMove(m) {
    const d = G.drill, ply = G.moves.length, uci = G.pos.uci(m);
    const entries = G.book.lookup(G.pos), entry = G.book.find(G.pos, uci);
    if (!entry) {
      d.tries++; d.state = 'wrong'; d.wrongUci = uci; d.wrongSan = C.sanDe(G.pos.san(m));
      if (d.tries >= 2) d.reveal = true;
      sound('bad');
      $('announce').textContent = t(`${d.wrongSan} steht nicht im Buch.`, `${d.wrongSan} is not in the book.`);
      render();
      return;
    }
    const clean = d.tries === 0 && !d.reveal && !d.hinted;
    const fb = Coach.judgeMove({ pos: G.pos, move: m, entry, bookEntries: entries, userSide: G.userSide, ply, opening: G.opening });
    d.total++;
    if (clean) d.known++; else d.missed.push({ ply, label: fb.label });
    G.fb[ply] = fb;
    pushMove(m);
    d.state = 'ask';
    G.status = 'cpu';
    render();
    cpuMove();
  }

  function drillDone() {
    const d = G.drill;
    d.state = 'done'; G.status = 'idle';
    if (d.total) {
      const op = G.opening.id;
      d.pathDone = pathUpdate(op, () => SC.Profile.drillResult(P, op, d.known, d.total, Date.now(), !!d.vary));
      if (d.pathDone.length) $('announce').textContent = pathDoneText(op, d.pathDone);
      save();
    }
    sound('end');
    selectTab('Coach');
    render();
  }

  /** Aus der Übung wird eine richtige Partie: ab der erreichten Stellung gegen den Computer weiterspielen. */
  async function playOnFromDrill() {
    const stash = T.stash;
    if (stash.status !== 'over' && stash.moves.length > 1) {
      const ok = await confirmDialog(t('Von hier weiterspielen?', 'Play on from here?'),
        t('Deine unterbrochene Partie wird dadurch beendet und nicht gewertet.', 'This ends your interrupted game, and it will not be counted.'), t('Weiterspielen', 'Play on'));
      if (!ok || !T || !G.drill) return;
    }
    T = null;
    G.drill = null; G.id = newId(); G.gen++; G.level = S.level; G.loyalty = S.loyalty;
    pathNote = null;
    S.openingId = G.opening.id; S.side = G.userSide === C.BLACK ? 'b' : 'w';
    if (G.pos.side === G.userSide) beginUserTurn();
    else { G.status = 'cpu'; render(); cpuMove(); }
    save();
  }

  function drillCard() {
    const d = G.drill;
    const stop = h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'train-stop', text: t('Übung beenden', 'End practice'), onclick: leaveTraining });
    const score = t(`${d.known} von ${d.total} ${d.total === 1 ? 'Zug' : 'Zügen'} ohne Hilfe gewusst`, `knew ${d.known} of ${d.total} ${d.total === 1 ? 'move' : 'moves'} without help`);
    if (d.state === 'done') {
      const card = h('section', { class: 'card', id: 'drillCard', 'data-state': 'done' },
        h('div', { class: 'kicker kicker-coach', text: t('Eröffnung üben · ', 'Opening practice · ') + G.opening.name }),
        h('h2', { class: 'h2', text: d.total && d.known === d.total ? t('Fehlerfrei durch die Variante', 'Through the line without a mistake') : t('Variante durchgespielt', 'Line played through') }),
        h('p', { text: t(`Du hast ${score}. Hier endet dein Eröffnungsbuch – ab jetzt zählen die Pläne der Eröffnung.`, `You ${score}. Your opening book ends here – from now on the plans of the opening count.`) }));
      if (d.missed.length) {
        card.appendChild(h('div', { class: 'h3', text: t('Noch einmal ansehen', 'Look at these again') }));
        card.appendChild(h('ul', { class: 'branches' }, d.missed.map((x) =>
          h('li', { class: 'branch' }, h('b', { text: x.label }),
            h('button', { type: 'button', class: 'linkbtn', text: t('Stellung zeigen', 'show position'), onclick: () => setView(x.ply + 1) })))));
      }
      const hint = pathHint(G.opening.id, 'drill', d.pathDone);
      if (hint) card.appendChild(hint);
      card.appendChild(h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn' + (hint && hint.querySelector('[data-act="path-next"]') ? '' : ' btn-primary'), 'data-act': 'drill-again', text: t('Noch einmal üben', 'Practice again'), onclick: () => startDrill(G.opening.id, d.vary) }),
        h('button', { type: 'button', class: 'btn', text: d.vary ? t('Nur die Hauptvariante üben', 'Practice the main line only') : t('Mit Abweichungen üben', 'Practice with deviations'), onclick: () => startDrill(G.opening.id, !d.vary) }),
        h('button', { type: 'button', class: 'btn', 'data-act': 'drill-playon', text: t('Von hier gegen den Computer weiterspielen', 'Play on against the computer from here'), onclick: playOnFromDrill }),
        stop));
      return card;
    }
    const card = h('section', { class: 'card proposal', id: 'drillCard', 'data-state': d.state },
      h('div', { class: 'kicker kicker-coach', text: t('Eröffnung üben · ', 'Opening practice · ') + (d.vary ? t('mit Abweichungen', 'with deviations') : t('Hauptvariante', 'main line')) }));
    if (G.status === 'cpu') {
      card.appendChild(h('p', { class: 'muted thinking', text: t('Der Computer antwortet nach Buch', 'The computer replies from the book') }));
      card.appendChild(h('div', { class: 'actions' }, stop));
      return card;
    }
    const main = G.book.lookup(G.pos)[0];
    if (d.state === 'wrong' && !d.reveal) {
      card.classList.add('proposal-alt');
      card.appendChild(h('p', { class: 'verdict', text: t(`${d.wrongSan} steht nicht in deinem Eröffnungsbuch.`, `${d.wrongSan} is not in your opening book.`) }));
      card.appendChild(h('p', { class: 'ask', text: t('Überlege noch einmal: Welcher Zug passt zum Plan der Eröffnung?', 'Think again: Which move fits the plan of the opening?') }));
    } else if (d.reveal && main) {
      card.classList.add('proposal-alt');
      card.appendChild(h('p', { class: 'verdict', text: t(`Der Buchzug ist ${main.sanDe}.`, `The book move is ${main.sanDe}.`) }));
      if (main.comment) card.appendChild(h('p', { text: main.comment }));
      card.appendChild(h('p', { class: 'ask', text: t('Spiele ihn auf dem Brett, damit er sich einprägt.', 'Play it on the board so that it sticks.') }));
    } else {
      card.appendChild(h('p', { class: 'ask', text: G.moves.length < 2
        ? t('Spiele die Züge deiner Eröffnung aus dem Gedächtnis. Wie beginnst du?', 'Play the moves of your opening from memory. How do you start?')
        : t('Wie geht die Theorie weiter? Spiele den Buchzug.', 'How does theory continue? Play the book move.') }));
    }
    if (d.hintLevel === 1 && !d.reveal && main) {
      const from = uciSquares(main.uci).from, type = G.pos.board[from] & 7;
      card.appendChild(h('p', { text: t(`Tipp: Es zieht ${yourPiece(type, 'nom')} von ${C.sqName(from)}. Das Feld ist markiert.`, `Hint: Move ${yourPiece(type, 'nom')} from ${C.sqName(from)}. The square is marked.`) }));
    }
    if (d.total) card.appendChild(h('p', { class: 'help', text: t('Bisher ' + score + '.', 'So far you ' + score + '.') }));
    card.appendChild(h('div', { class: 'actions' },
      d.reveal ? null : h('button', { type: 'button', class: 'btn btn-small btn-coach', text: d.hintLevel ? t('Zug zeigen', 'Show move') : t('Tipp geben', 'Give a hint'), onclick: hint }),
      stop));
    return card;
  }

  // ---------- Lernpfad ----------
  // Die Stufen und ihre Regeln stehen in path.js; hier werden sie angezeigt und gestartet.

  /** Zuletzt geschaffte Stufen: { game: Kennung der Partie (oder 'idea' für das Durchspielen), op, ids }. */
  let pathNote = null;

  /** Stufen des Lernpfads einer Eröffnung mit ihrem Stand; leer für „Freies Spiel“. */
  function pathStages(opId) { return knownOpening(opId) ? Path.stages(openingById(opId), P) : []; }

  /** Führt eine Änderung am Lernstand aus und liefert die Stufen (Kennungen), die dadurch gerade geschafft wurden. */
  function pathUpdate(opId, change) {
    if (!knownOpening(opId)) { change(); return []; }
    const o = openingById(opId), before = Path.doneIds(o, P);
    change();
    return Path.doneIds(o, P).filter((id) => !before.includes(id));
  }

  /** Satz zur Bestätigung: „Lernpfad: Schritt 2 geschafft – … Als Nächstes: …“. */
  function pathDoneText(opId, ids) {
    const list = pathStages(opId), done = list.filter((s) => ids.includes(s.id)), next = list.find((s) => s.state === 'next');
    if (!done.length) return '';
    const steps = done.map((s) => s.step), titles = done.map((s) => loc(s.title)).join(', ');
    const head = steps.length === 1
      ? t(`Lernpfad: Schritt ${steps[0]} geschafft – ${titles}.`, `Learning path: step ${steps[0]} complete – ${titles}.`)
      : t(`Lernpfad: Schritte ${steps.join(' und ')} geschafft – ${titles}.`, `Learning path: steps ${steps.join(' and ')} complete – ${titles}.`);
    return head + ' ' + (next ? t(`Als Nächstes: ${loc(next.title)}.`, `Up next: ${loc(next.title)}.`)
      : t(`Damit hast du alle ${list.length} Schritte dieser Eröffnung geschafft.`, `That completes all ${list.length} steps of this opening.`));
  }

  /** Die Titel aller Stufen als Aufzählung (für Hilfetexte). */
  const pathTitles = () => Path.STAGES.filter((st) => st.available === undefined || st.available === true).map((st) => loc(st.title)).join(' → ');

  /**
   * Läuft das, was diese (noch offene) Stufe verlangt, gerade schon? Dann führt die Schaltfläche dorthin, statt neu zu
   * beginnen. Liefert den Reiter, in dem es läuft, oder ''.
   */
  function stageRunning(opId, stage) {
    const a = stage.action;
    if (!a || !G || G.opening.id !== opId || stage.state === 'done') return '';
    if (a.kind === 'preview') return G.preview && G.preview.kind === 'main' ? 'Plan' : '';
    if (a.kind === 'drill') return G.drill && G.drill.state !== 'done' && !!G.drill.vary === !!a.vary ? 'Coach' : '';
    if (a.kind === 'game') return !T && G.status !== 'over' && (a.loyalty || []).includes(loyaltyOf(G)) ? 'Coach' : '';
    return '';
  }

  /** Was die Oberfläche für eine Stufe startet (action.kind aus path.js). Eine neue Art von Stufe braucht hier eine Zeile. */
  const PATH_ACTIONS = {
    preview: (opId) => studyOpening(opId),
    drill: (opId, a) => { startDrill(opId, !!a.vary); focusPanel('Coach'); },
    game: (opId, a) => startPathGame(opId, a.loyalty),
  };
  /** Setzt den Fokus in den gezeigten Reiter: Die Schaltfläche, die hierher geführt hat, gibt es danach nicht mehr. */
  function focusPanel(name) {
    const panel = $('panel' + name);
    if (!panel.hidden) panel.focus({ preventScroll: true });
  }
  const stageRunner = (stage) => (stage.action && Object.keys(PATH_ACTIONS).includes(stage.action.kind) ? PATH_ACTIONS[stage.action.kind] : null);

  /** Startet eine Stufe des Lernpfads – oder führt zu ihr, wenn sie gerade läuft. */
  function launchStage(opId, stageId) {
    const stage = pathStages(opId).find((s) => s.id === stageId);
    const run = stage && stageRunner(stage);
    if (!run || stage.state === 'locked') return;
    const tab = stageRunning(opId, stage);
    if (tab) { selectTab(tab); focusPanel(tab); return; }
    trainOp = opId;
    run(opId, stage.action);
  }

  /** Schaltfläche, die eine Stufe startet. `lead`: die empfohlene nächste Stufe („Weiter: …“). */
  function stageButton(opId, stage, lead) {
    if (!stageRunner(stage) || stage.state === 'locked') return null;
    const title = loc(stage.title), running = !!stageRunning(opId, stage);
    const word = running ? t('Fortsetzen', 'Continue') : lead ? t('Weiter', 'Next') : stage.state === 'done' ? t('Noch einmal', 'Again') : t('Starten', 'Start');
    return h('button', {
      type: 'button', class: 'btn btn-small' + (lead ? ' btn-primary' : stage.state === 'done' ? ' btn-quiet' : ''),
      'data-act': lead ? 'path-next' : 'path-start', 'data-stage': stage.id,
      text: lead || running ? `${word}: ${title}` : word, 'aria-label': `${word}: ${title}`,
      onclick: () => launchStage(opId, stage.id),
    });
  }

  /** Öffnet den Lernpfad einer Eröffnung im Reiter „Training“. */
  function showPath(opId) {
    if (knownOpening(opId)) trainOp = opId;
    renderTrain();
    selectTab('Train');
    $('panelTrain').scrollTop = 0;
    focusPanel('Train');
  }

  /**
   * Kompakter Hinweis auf den Lernpfad einer Eröffnung: Stand, nächste Stufe und eine Schaltfläche, die sie startet.
   * `where` kennzeichnet den Ort ('intro' | 'plan' | 'over' | 'drill' | 'study'); `fresh`: Kennungen gerade geschaffter
   * Stufen – dann beginnt der Hinweis mit der Bestätigung. Ohne Lernpfad (Freies Spiel): null.
   */
  function pathHint(opId, where, fresh) {
    const list = pathStages(opId);
    if (!list.length) return null;
    const next = list.find((s) => s.state === 'next'), done = list.filter((s) => s.state === 'done').length;
    const just = (fresh || []).filter((id) => list.some((s) => s.id === id && s.state === 'done'));
    let text;
    if (just.length) text = pathDoneText(opId, just);
    else if (!next) text = t(`Dein Lernpfad: alle ${list.length} Schritte geschafft.`, `Your learning path: all ${list.length} steps complete.`);
    else {
      text = t(`Dein Lernpfad: Schritt ${next.step} von ${list.length} – ${loc(next.title)}.`, `Your learning path: step ${next.step} of ${list.length} – ${loc(next.title)}.`);
      if (next.action && next.action.kind === 'game' && stageRunning(opId, next)) text += t(' Diese Partie zählt dafür.', ' This game counts toward it.');
    }
    // läuft die nächste Stufe gerade als Partie, braucht es keine Schaltfläche dorthin
    const lead = next && !(next.action && next.action.kind === 'game' && stageRunning(opId, next)) ? stageButton(opId, next, true) : null;
    return h('div', { class: 'path-hint' + (just.length ? ' path-hint-done' : ''), role: 'note', 'data-path-hint': where, 'data-op': opId, 'data-done': String(done), 'data-total': String(list.length) },
      h('p', { text }),
      h('div', { class: 'actions' }, lead,
        h('button', { type: 'button', class: 'linkbtn', 'data-act': 'path-show', text: t('Lernpfad ansehen', 'View learning path'), onclick: () => showPath(opId) })));
  }

  /** Lernpfad, Stufe „Idee verstehen“: merkt, wie weit die Hauptvariante auf dem Brett durchgespielt wurde. */
  function trackPreview() {
    const pv = G && G.preview;
    if (!pv || pv.kind !== 'main' || !knownOpening(G.opening.id)) return;
    const op = G.opening.id;
    let changed = false;
    const fresh = pathUpdate(op, () => { changed = Path.record(P, { type: 'idea', op, seen: pv.idx }); });
    if (!changed) return;
    if (fresh.length) {
      pathNote = { game: 'idea', op, ids: fresh };
      $('announce').textContent = pathDoneText(op, fresh);
    }
    save();
  }

  /**
   * Stufe „Idee verstehen“: Strategie-Reiter öffnen und die Hauptvariante zum Durchspielen aufs Brett legen.
   * Gehört die Eröffnung nicht zur laufenden Partie, wird diese wie bei einer Übung unterbrochen und bleibt gesichert.
   */
  function studyOpening(opId) {
    const opening = openingById(opId), book = SC.Book.forOpening(opening);
    if (opening.id !== opId || !book || !book.mainLine.length) return;
    if (G.opening.id !== opId) {
      enterTraining('study', {});
      G = sessionGame([], opening, opening.side === 'b' ? C.BLACK : C.WHITE, { study: true, status: 'idle' });
      board.setFlipped(G.userSide === C.BLACK);
    }
    selectTab('Plan');
    startPreview([], G.book.mainLine.map((e) => e.uci), t('Hauptvariante', 'Main line'), 0, 'main');
    $('panelPlan').scrollTop = 0;
    focusPanel('Plan');
  }

  /** Coach-Reiter, solange eine Eröffnung nur angesehen wird (ohne Partie). */
  function studyCard() {
    const o = G.opening;
    const card = h('section', { class: 'card', id: 'studyCard' },
      h('div', { class: 'kicker kicker-coach', text: t('Lernpfad · Idee verstehen', 'Learning path · Understand the idea') }),
      h('h2', { class: 'h2', text: o.name }),
      h('p', { text: o.summary }),
      h('p', { class: 'help', text: t('Im Reiter „Strategie“ stehen Idee, Pläne und die Hauptvariante. Mit „Weiter“ oder der Pfeiltaste rechts spielst du sie Zug für Zug auf dem Brett durch. Deine unterbrochene Partie wartet auf dich.',
        'The “Strategy” tab shows the idea, the plans and the main line. Use “Next” or the right arrow key to play through it on the board move by move. Your interrupted game is waiting for you.') }));
    const hint = pathHint(o.id, 'study', pathNote && pathNote.game === 'idea' && pathNote.op === o.id ? pathNote.ids : null);
    if (hint) card.appendChild(hint);
    card.appendChild(h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn btn-small', text: t('Zur Strategie', 'Go to strategy'), onclick: () => selectTab('Plan') }),
      h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'train-stop', text: t('Zurück zur Partie', 'Back to the game'), onclick: leaveTraining })));
    return card;
  }

  /**
   * Stufen „Partie mit …“: neue Partie in dieser Eröffnung und Farbe mit der verlangten Eröffnungstreue.
   * Läuft gerade eine Partie, wird wie bei „Neue Partie“ nachgefragt. Stärke und Coaching bleiben, wie sie sind.
   */
  async function startPathGame(opId, wanted) {
    const opening = openingById(opId);
    if (opening.id !== opId) return;
    const g = T ? T.stash : G;
    if (g && g.status !== 'over' && g.moves.length > 1) {
      const ok = await confirmDialog(t('Neue Partie beginnen?', 'Start a new game?'), t('Die laufende Partie wird beendet und nicht gewertet.', 'The current game will be ended and not counted.'), t('Neue Partie', 'New game'));
      if (!ok) return;
    }
    const list = (Array.isArray(wanted) ? wanted : [wanted]).filter((x) => LOYALTIES.includes(x));
    S.openingId = opId; S.side = opening.side === 'b' ? 'b' : 'w';
    // gilt schon eine passende Eröffnungstreue (z. B. „weicht früh ab“), bleibt sie
    if (list.length && !list.includes(S.loyalty)) S.loyalty = list[0];
    newGame();
    focusPanel('Coach');
    $('announce').textContent = t(`Neue Partie: ${G.opening.name}. Der Computer: ${LOYALTY[S.loyalty]}.`, `New game: ${G.opening.name}. The computer: ${LOYALTY[S.loyalty]}.`);
  }

  /** Die Stufen als Liste für den Reiter „Training“. */
  function pathList(opId, list) {
    const next = list.find((s) => s.state === 'next');
    const label = (s) => (s.state === 'done' ? t('Geschafft', 'Done') : s.state === 'next' ? t('Als Nächstes', 'Up next')
      : s.state === 'locked' ? (() => { const need = list.find((x) => s.needs.includes(x.id)); return need ? t(`Erst nach Schritt ${need.step}`, `After step ${need.step}`) : t('Gesperrt', 'Locked'); })()
        : t('Offen', 'Open'));
    return h('ol', { class: 'path', id: 'pathList', role: 'list' }, list.map((s) => {
      const running = stageRunning(opId, s);
      const btn = stageButton(opId, s, s === next);
      return h('li', { class: 'path-step path-' + s.state, 'data-stage': s.id, 'data-state': s.state, 'aria-current': s === next ? 'step' : null },
        h('span', { class: 'path-mark', 'aria-hidden': 'true', text: s.state === 'done' ? '✓' : String(s.step) }),
        h('div', { class: 'path-body' },
          h('div', { class: 'path-head' },
            h('span', { class: 'path-title' }, h('span', { class: 'sr-only', text: t(`Schritt ${s.step}: `, `Step ${s.step}: `) }), loc(s.title)),
            h('span', { class: 'tag path-state', text: label(s) })),
          // geschaffte Stufen treten zurück: nur noch das Ergebnis, keine Aufgabenbeschreibung
          s.state === 'done' ? null : h('p', { class: 'path-text', text: loc(s.text) }),
          h('p', { class: 'help path-detail' }, s.detail ? loc(s.detail) : null,
            running ? (s.detail ? ' ' : '') + (s.action.kind === 'game' ? t('Deine laufende Partie zählt dafür.', 'Your current game counts toward it.') : t('Läuft gerade.', 'In progress.')) : null),
          btn ? h('div', { class: 'actions' }, btn) : null));
    }));
  }

  // ---------- Training-Reiter ----------

  let trainOp = null;

  /** Kleine Verlaufslinie als SVG. Ohne lo/hi reicht die Skala von 0 bis 100 mit Mittellinie bei 50. */
  function sparkline(values, cls, lo, hi) {
    const W = 220, H = 46, n = values.length;
    const scaled = typeof lo === 'number' && typeof hi === 'number' && hi > lo;
    if (!scaled) { lo = 0; hi = 100; }
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'spark ' + (cls || '')); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('preserveAspectRatio', 'none');
    const x = (i) => (n <= 1 ? W / 2 : 4 + (i / (n - 1)) * (W - 8)), y = (v) => 4 + (1 - (v - lo) / (hi - lo)) * (H - 8);
    if (!scaled) {
      const mid = document.createElementNS(SVG_NS, 'line');
      mid.setAttribute('x1', '0'); mid.setAttribute('x2', String(W)); mid.setAttribute('y1', String(y(50))); mid.setAttribute('y2', String(y(50))); mid.setAttribute('class', 'spark-mid');
      svg.appendChild(mid);
    }
    const line = document.createElementNS(SVG_NS, 'polyline');
    line.setAttribute('points', values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')); line.setAttribute('class', 'spark-line');
    svg.appendChild(line);
    return { svg, x, y, W, H };
  }

  /** Punkt als Linie der Länge null mit runden Enden: bleibt rund, auch wenn die Grafik in die Breite gezogen wird. */
  function sparkDot(x, y, cls) {
    const dot = document.createElementNS(SVG_NS, 'line');
    dot.setAttribute('x1', x.toFixed(1)); dot.setAttribute('x2', x.toFixed(1)); dot.setAttribute('y1', y.toFixed(1)); dot.setAttribute('y2', y.toFixed(1));
    dot.setAttribute('class', cls);
    return dot;
  }

  function renderTrain() {
    const panel = $('panelTrain');
    if (!panel || !G) return;
    const keepScroll = panel.scrollTop;
    panel.textContent = '';
    const base = T ? T.stash : G;
    if (T) {
      const doing = T.kind === 'puzzle' ? t('Du bist im Fehlertraining.', 'You are in mistake training.')
        : T.kind === 'study' ? t(`Du siehst dir gerade an: ${G.opening.name}.`, `You are looking at: ${G.opening.name}.`)
          : t(`Du übst gerade: ${G.opening.name}.`, `You are practicing: ${G.opening.name}.`);
      panel.appendChild(h('section', { class: 'card' },
        h('div', { class: 'kicker kicker-coach', text: t('Training läuft', 'Training in progress') }),
        h('p', { text: doing + t(' Deine unterbrochene Partie wartet auf dich.', ' Your interrupted game is waiting for you.') }),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: t('Zum Training', 'Go to training'), onclick: () => selectTab(T && T.kind === 'study' ? 'Plan' : 'Coach') }),
          h('button', { type: 'button', class: 'btn btn-small', text: t('Training beenden', 'End training'), onclick: leaveTraining }))));
    }

    // 1. Lernpfad – mit der einen Eröffnungswahl für den ganzen Reiter
    const ops = openings();
    if (!trainOp || !knownOpening(trainOp)) trainOp = knownOpening(base.opening.id) ? base.opening.id : (ops[0] || {}).id;
    const group = (label, side) => h('optgroup', { label }, ops.filter((o) => o.side === side).map((o) => h('option', { value: o.id, selected: o.id === trainOp, text: o.name })));
    const list = pathStages(trainOp), doneCount = list.filter((s) => s.state === 'done').length;
    const opName = openingById(trainOp).name;
    panel.appendChild(h('section', { class: 'card', id: 'pathCard', 'data-op': trainOp, 'data-done': String(doneCount), 'data-total': String(list.length) },
      h('div', { class: 'kicker kicker-coach', text: t('Dein Lernpfad', 'Your learning path') }),
      h('label', { class: 'sr-only', for: 'trainOpening', text: t('Eröffnung', 'Opening') }),
      h('select', {
        class: 'select', id: 'trainOpening',
        onchange: (e) => { trainOp = e.target.value; renderTrain(); const el = $('trainOpening'); if (el) el.focus({ preventScroll: true }); },
      }, group(t('Mit Weiß', 'As White'), 'w'), group(t('Mit Schwarz', 'As Black'), 'b')),
      h('p', { class: 'ask', id: 'pathSummary', text: doneCount === list.length && list.length
        ? t(`Alle ${list.length} Schritte geschafft – diese Eröffnung sitzt.`, `All ${list.length} steps complete – you know this opening.`)
        : t(`${doneCount} von ${list.length} Schritten geschafft.`, `${doneCount} of ${list.length} steps complete.`) }),
      h('p', { class: 'help', text: t('Der Pfad führt dich von der Idee bis zu den Nebenvarianten. Die Reihenfolge ist eine Empfehlung: Du kannst jeden offenen Schritt auch vorziehen.',
        'The path takes you from the idea to the sidelines. The order is a recommendation: You can also take any open step first.') }),
      pathList(trainOp, list)));

    // 2. Frei üben (dieselbe Eröffnung, ohne Lernpfad)
    const d = P.drills[trainOp];
    panel.appendChild(h('section', { class: 'card', id: 'practiceCard' },
      h('div', { class: 'kicker', text: t('Frei üben', 'Free practice') }),
      h('p', { text: t(`Spiele die Züge von „${opName}“ aus dem Gedächtnis, so oft du magst. Der Computer antwortet nach Buch; weißt du nicht weiter, hilft der Coach.`,
        `Play the moves of “${opName}” from memory as often as you like. The computer replies from the book; if you get stuck, the coach helps.`) }),
      h('p', { class: 'help', id: 'drillInfo', text: d && d.total
        ? t(`Zuletzt ${d.known} von ${d.total} Zügen gewusst · Bestwert ${d.best} % · ${d.runs} ${d.runs === 1 ? 'Durchgang' : 'Durchgänge'}`,
          `Last time ${d.known} of ${d.total} moves known · best ${d.best}% · ${d.runs} ${d.runs === 1 ? 'run' : 'runs'}`)
        : t('Noch nicht geübt.', 'Not practiced yet.') }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small', id: 'btnDrillMain', text: t('Hauptvariante üben', 'Practice main line'), onclick: () => startDrill(trainOp, false) }),
        h('button', { type: 'button', class: 'btn btn-small', id: 'btnDrillVary', text: t('Mit Abweichungen üben', 'Practice with deviations'), onclick: () => startDrill(trainOp, true) }))));

    // 3. Aus Fehlern lernen
    const open = SC.Profile.due(P, Date.now()).length, all = P.bank.length;
    const bankCard = h('section', { class: 'card', id: 'bankCard' }, h('div', { class: 'kicker', text: t('Aus Fehlern lernen', 'Learn from mistakes') }));
    if (!all) {
      bankCard.appendChild(h('p', { text: t('Noch keine Aufgaben. Fehler und grobe Fehler aus deinen Partien landen automatisch hier – als Stellungen, in denen du den besseren Zug finden sollst.', 'No exercises yet. Mistakes and blunders from your games end up here automatically – as positions in which you are to find the better move.') }));
    } else {
      bankCard.appendChild(h('p', { text: open
        ? t(`${open} ${open === 1 ? 'Aufgabe ist' : 'Aufgaben sind'} fällig (${all} in der Sammlung). Du bekommst die Stellungen aus deinen eigenen Partien noch einmal vorgelegt.`,
          `${open} ${open === 1 ? 'exercise is' : 'exercises are'} due (${all} in the collection). You will be shown the positions from your own games once more.`)
        : t(`Für heute ist alles wiederholt. ${all} ${all === 1 ? 'Aufgabe liegt' : 'Aufgaben liegen'} in der Sammlung und kommen in den nächsten Tagen wieder.`,
          `Everything has been reviewed for today. ${all} ${all === 1 ? 'exercise is' : 'exercises are'} in the collection and will come back over the next few days.`) }));
      bankCard.appendChild(h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small' + (open ? ' btn-primary' : ''), id: 'btnPuzzles', text: open ? t('Fehlertraining starten', 'Start mistake training') : t('Trotzdem alle wiederholen', 'Review all anyway'), onclick: () => startPuzzles(true) })));
    }
    panel.appendChild(bankCard);

    // 4. Fortschritt
    const st = SC.Profile.stats(P);
    const prog = h('section', { class: 'card', id: 'progressCard' }, h('div', { class: 'kicker', text: t('Fortschritt', 'Progress') }));
    if (!st.n) {
      prog.appendChild(h('p', { text: t('Sobald du eine Partie beendet hast, siehst du hier deine Bilanz, deine Genauigkeit und wie tief du in deinen Eröffnungen im Buch bleibst.', 'As soon as you have finished a game, you will see your record here, your accuracy and how deep you stay in the book in your openings.') }));
    } else {
      const items = [[t('Partien', 'Games'), st.n], [t('Siege', 'Wins'), st.w], [t('Remis', 'Draws'), st.d], [t('Niederlagen', 'Losses'), st.l]];
      if (st.acc !== null) items.push([t('Ø Genauigkeit', 'Avg. accuracy'), pct(st.acc)]);
      if (st.mistakesPerGame !== null) items.push([t('Fehler je Partie', 'Mistakes per game'), dec(st.mistakesPerGame)]);
      prog.appendChild(h('div', { class: 'stats' }, items.map(([label, num]) =>
        h('div', { class: 'stat' }, h('div', { class: 'stat-num', text: String(num) }), h('div', { class: 'stat-label', text: label })))));
      if (st.accRecent !== null && st.accBefore !== null) {
        const diff = st.accRecent - st.accBefore;
        prog.appendChild(h('p', { text: t(`Genauigkeit der letzten fünf Partien: ${st.accRecent} % – ` +
          (diff >= 3 ? `${diff} Punkte besser als in den fünf davor.` : diff <= -3 ? `${-diff} Punkte unter den fünf davor.` : 'so wie in den fünf davor.'),
        `Accuracy in the last five games: ${st.accRecent}% – ` +
          (diff >= 3 ? `${diff} points better than in the five before.` : diff <= -3 ? `${-diff} points below the five before.` : 'the same as in the five before.')) }));
      }
      if (st.series.length >= 3) {
        const lo = Math.min(...st.series), hi = Math.max(...st.series);
        prog.appendChild(h('div', { class: 'h3', text: t(`Genauigkeit der letzten ${st.series.length} Partien`, `Accuracy in the last ${st.series.length} games`) }));
        const sp = sparkline(st.series, 'spark-acc', Math.max(0, lo - 6), Math.min(100, hi + 6));
        st.series.forEach((v, i) => {
          sp.svg.appendChild(sparkDot(sp.x(i), sp.y(v), 'spark-pt'));
        });
        prog.appendChild(h('div', { class: 'spark-row', role: 'img', 'aria-label': t(`Genauigkeit von ${st.series[0]} auf ${st.series[st.series.length - 1]} Prozent, niedrigster Wert ${lo}, höchster ${hi}.`, `Accuracy from ${st.series[0]} to ${st.series[st.series.length - 1]} percent, lowest value ${lo}, highest ${hi}.`) },
          h('span', { class: 'spark-val', text: pct(st.series[0]) }), sp.svg, h('span', { class: 'spark-val', text: pct(st.series[st.series.length - 1]) })));
      }
      prog.appendChild(h('div', { class: 'h3', text: t('Deine Eröffnungen', 'Your openings') }));
      prog.appendChild(h('table', { class: 'help-table' },
        h('thead', null, h('tr', null, [t('Eröffnung', 'Opening'), t('Partien', 'Games'), t('S / R / N', 'W / D / L'), t('Genauigkeit', 'Accuracy'), t('Buchzüge', 'Book moves')].map((text) => h('th', { scope: 'col', text })))),
        h('tbody', null, st.openings.slice(0, 8).map((o) => h('tr', null,
          h('th', { scope: 'row', text: openingById(o.op).name }),
          h('td', { text: String(o.n) }), h('td', { text: `${o.w} / ${o.d} / ${o.l}` }),
          h('td', { text: o.acc === null ? '–' : pct(o.acc) }), h('td', { text: o.book === null ? '–' : t('Ø ', 'avg. ') + o.book }))))));
      prog.appendChild(h('p', { class: 'help', text: t('Buchzüge: wie viele Züge du im Schnitt in der Theorie geblieben bist.', 'Book moves: how many moves you stayed in theory on average.') }));
    }
    const pst = SC.Profile.predictStats(P);
    if (pst.n) {
      // Vorausdenken: beantwortete Fragen und – sobald genug zusammengekommen ist – der Verlauf der Trefferquote
      const parts = [];
      if (pst.reply.n) parts.push(t(`Antwort des Gegners ${pst.reply.ok} von ${pst.reply.n}`, `reply of your opponent ${pst.reply.ok} of ${pst.reply.n}`));
      if (pst.plan.n) parts.push(t(`Plan ${pst.plan.ok} von ${pst.plan.n}`, `plan ${pst.plan.ok} of ${pst.plan.n}`));
      prog.appendChild(h('div', { class: 'h3', text: t('Vorausdenken', 'Thinking ahead') }));
      prog.appendChild(h('p', { id: 'predictStats', 'data-n': String(pst.n), 'data-ok': String(pst.ok),
        text: t(`Vorausgedacht: ${pst.ok} von ${pst.n} ${pst.n === 1 ? 'Frage' : 'Fragen'} richtig`, `Thinking ahead: ${pst.ok} of ${pst.n} ${pst.n === 1 ? 'question' : 'questions'} correct`)
          + (parts.length > 1 ? ` (${parts.join(', ')})` : '') + '.' }));
      if (pst.series.length >= 3) {
        const first = pst.series[0], last = pst.series[pst.series.length - 1];
        const sp = sparkline(pst.series, 'spark-acc');
        pst.series.forEach((v, i) => sp.svg.appendChild(sparkDot(sp.x(i), sp.y(v), 'spark-pt')));
        prog.appendChild(h('div', { class: 'spark-row', id: 'predictSpark', role: 'img', 'aria-label': t(`Trefferquote je sechs Fragen: von ${first} auf ${last} Prozent.`, `Hit rate per six questions: from ${first} to ${last} percent.`) },
          h('span', { class: 'spark-val', text: pct(first) }), sp.svg, h('span', { class: 'spark-val', text: pct(last) })));
        prog.appendChild(h('p', { class: 'help', text: t('Jeder Punkt fasst sechs Fragen zusammen; die gestrichelte Linie steht für die Hälfte richtig.', 'Each dot sums up six questions; the dashed line stands for half of them correct.') }));
      }
    }
    panel.appendChild(prog);
    panel.scrollTop = keepScroll;
  }

  /** Verlauf der Stellungsbewertung über die Partie (aus deiner Sicht), mit markierten Fehlern. Antippen springt zur Stellung. */
  function evalGraph() {
    const plies = Object.keys(G.evals).map(Number).filter((p) => p <= G.moves.length).sort((a, b) => a - b);
    if (plies.length < 4) return null;
    const mine = (p) => Coach.winPct(G.userSide === C.WHITE ? G.evals[p] : -G.evals[p]);
    const last = Math.max(G.moves.length, plies[plies.length - 1]);
    const W = 220, H = 46;
    const sp = sparkline(plies.map(mine), 'spark-eval');
    // x nach Halbzug statt nach Messpunkt
    const x = (p) => 4 + (last ? p / last : 0) * (W - 8);
    sp.svg.querySelector('.spark-line').setAttribute('points', plies.map((p) => `${x(p).toFixed(1)},${sp.y(mine(p)).toFixed(1)}`).join(' '));
    for (const k of Object.keys(G.fb)) {
      const fb = G.fb[k], ply = Number(k) + 1;
      if (!fb || !['mistake', 'blunder'].includes(fb.quality) || typeof G.evals[ply] !== 'number') continue;
      sp.svg.appendChild(sparkDot(x(ply), sp.y(mine(ply)), 'spark-dot ' + fb.quality));
    }
    if (G.view !== null) {
      const cur = document.createElementNS(SVG_NS, 'line');
      cur.setAttribute('x1', x(G.view).toFixed(1)); cur.setAttribute('x2', x(G.view).toFixed(1)); cur.setAttribute('y1', '0'); cur.setAttribute('y2', String(H)); cur.setAttribute('class', 'spark-cur');
      sp.svg.appendChild(cur);
    }
    sp.svg.removeAttribute('aria-hidden');
    sp.svg.setAttribute('role', 'img');
    sp.svg.setAttribute('aria-label', t('Verlauf der Stellungsbewertung aus deiner Sicht. Oben steht es gut für dich, unten gut für den Computer.', 'Course of the evaluation from your point of view. At the top things look good for you, at the bottom good for the computer.'));
    const wrap = h('button', { type: 'button', class: 'graph', id: 'evalGraph', title: t('Antippen, um zu dieser Stelle der Partie zu springen', 'Tap to jump to this point of the game'),
      onclick: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const ply = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left - 4) / Math.max(1, r.width - 8))) * last);
        setView(ply >= G.moves.length ? null : ply);
      } }, sp.svg);
    return h('div', null, h('div', { class: 'h3', text: t('Partieverlauf', 'Course of the game') }), wrap,
      h('p', { class: 'help', text: t('Oben steht es gut für dich, unten gut für den Computer. Punkte markieren Fehler. Antippen springt zur Stellung.', 'At the top things look good for you, at the bottom good for the computer. Dots mark mistakes. Tap to jump to the position.') }));
  }

  // ---------- Reiter, Layout, Trennlinie ----------

  const TABS = ['Coach', 'Plan', 'Game', 'Train'];
  function selectTab(name) {
    activeTab = name;
    for (const n of TABS) {
      const on = n === name;
      $('tab' + n).setAttribute('aria-selected', on ? 'true' : 'false');
      $('tab' + n).tabIndex = on ? 0 : -1;
      $('panel' + n).hidden = !on;
    }
    // eine Frage, die in einem anderen Reiter eingetroffen ist, jetzt in den sichtbaren Bereich holen
    if (name === 'Coach' && G && G.quiz && G.quiz.fresh) renderCoach();
  }

  function layout() {
    const pane = $('paneBoard');
    const stacked = window.matchMedia('(max-width: 819px), (max-width: 1023px) and (orientation: portrait)').matches;
    const bar = stacked ? 18 : 26;
    let w = pane.clientWidth - (stacked ? 24 : 22);
    if (!stacked) {
      const others = $('playerTop').offsetHeight + $('playerBottom').offsetHeight + $('controls').offsetHeight + 21 + 16;
      w = Math.min(w, pane.clientHeight - others + bar);
    } else {
      let limit = Math.round(window.innerHeight * 0.56);
      if (window.innerHeight >= 700) {
        // dem Coach darunter mindestens rund 250 px lassen
        const chrome = document.querySelector('.topbar').offsetHeight + $('playerTop').offsetHeight + $('playerBottom').offsetHeight + $('controls').offsetHeight + 45;
        limit = Math.min(limit, window.innerHeight - chrome - 250);
      }
      w = Math.min(w, limit + bar);
    }
    pane.style.setProperty('--col', Math.max(220, Math.floor(w)) + 'px');
  }

  function applySplit() { $('split').style.setProperty('--split', S.split + '%'); }

  function initSplitter() {
    const sp = $('splitter'), split = $('split');
    let dragging = false;
    const set = (pct) => { S.split = Math.max(35, Math.min(72, Math.round(pct * 10) / 10)); applySplit(); layout(); };
    sp.addEventListener('pointerdown', (e) => { dragging = true; sp.classList.add('dragging'); try { sp.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } e.preventDefault(); });
    sp.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const r = split.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    });
    const end = () => { if (!dragging) return; dragging = false; sp.classList.remove('dragging'); save(); };
    sp.addEventListener('pointerup', end);
    sp.addEventListener('pointercancel', end);
    sp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { set(S.split - 2); save(); e.preventDefault(); }
      if (e.key === 'ArrowRight') { set(S.split + 2); save(); e.preventDefault(); }
    });
    sp.addEventListener('dblclick', () => { set(DEFAULTS.split); save(); });
  }

  function applyTheme() {
    const root = document.documentElement;
    if (S.theme === 'auto') {
      if (hostTheme) root.setAttribute('data-theme', hostTheme); else root.removeAttribute('data-theme');
    } else root.setAttribute('data-theme', S.theme);
  }

  // ---------- Sprache ----------

  /** Feste Texte aus index.html. Dort steht die deutsche Fassung als Ausgangszustand. */
  function applyStaticTexts() {
    document.documentElement.lang = I18n.lang;
    document.title = t('Schachcoach', 'Schachcoach – Chess Coach');
    // der Mac-/iOS-App die Sprache melden, damit ihre Menüs folgen (im Browser gibt es diesen Kanal nicht)
    try {
      const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.schachcoach;
      if (native) native.postMessage({ lang: I18n.lang });
    } catch (e) { /* ohne Bedeutung für das Spiel */ }
    const text = (id, value) => { $(id).textContent = value; };
    const label = (id, value, withTitle) => { $(id).setAttribute('aria-label', value); if (withTitle) $(id).setAttribute('title', value); };
    /** Schaltfläche mit langer und kurzer Beschriftung (die kurze zeigt das CSS auf schmalen Bildschirmen). */
    const dual = (id, aria, long, short) => {
      label(id, aria);
      $(id).querySelector('.long').textContent = long;
      $(id).querySelector('.short').textContent = short;
    };
    $('btnStrategy').setAttribute('title', t('Strategie ansehen', 'View strategy'));
    dual('btnNew', t('Neue Partie', 'New game'), t('Neue Partie', 'New game'), t('Neu', 'New'));
    label('btnHelp', t('Notation und Grundlagen', 'Notation and basics'), true);
    label('btnSettings', t('Einstellungen', 'Settings'), true);
    label('paneBoard', t('Schachbrett', 'Chessboard'));
    label('evalbar', t('Stellungsbewertung', 'Evaluation'));
    label('board', t('Schachbrett. Mit den Pfeiltasten Felder wählen, mit Enter ziehen.', 'Chessboard. Use the arrow keys to choose squares and Enter to move.'));
    dual('btnUndo', t('Zug zurück', 'Take back move'), t('Zug zurück', 'Take back'), t('Zurück', 'Undo'));
    text('btnHint', t('Tipp', 'Hint'));
    dual('btnFlip', t('Brett drehen', 'Flip board'), t('Brett drehen', 'Flip board'), t('Drehen', 'Flip'));
    text('btnResign', t('Aufgeben', 'Resign'));
    label('navGroup', t('Durch die Partie blättern', 'Step through the game'));
    label('navFirst', t('Zum Anfang', 'Go to start'));
    label('navPrev', t('Einen Zug zurückblättern', 'Step back one move'));
    label('navNext', t('Einen Zug vorblättern', 'Step forward one move'));
    label('navLast', t('Zur aktuellen Stellung', 'Go to current position'));
    label('splitter', t('Fensterteilung anpassen. Pfeil links und rechts verschieben die Grenze.', 'Adjust the split. Left and right arrow move the divider.'));
    label('paneCoach', t('Coaching', 'Coaching'));
    label('tabs', t('Bereiche', 'Sections'));
    text('tabCoach', t('Coach', 'Coach'));
    text('tabPlan', t('Strategie', 'Strategy'));
    text('tabGame', t('Partie', 'Game'));
    text('tabTrain', t('Training', 'Training'));
  }

  /**
   * Überträgt eine Partie in die eingestellte Sprache: Eröffnung und Buch, Notation und alle Coach-Texte, die sich
   * ohne Rechenkern neu erzeugen lassen (Antworten des Computers, Urteile über Buchzüge, Pläne). Urteile, die auf
   * einer Berechnung beruhen, behalten ihren Text; nur Zugangaben und Titel werden dort erneuert.
   * `std`: Urteile, deren Titel vor dem Wechsel die übliche Bezeichnung ihrer Bewertung war.
   */
  function relocalizeGame(g, std) {
    g.opening = openingById(g.opening.id);
    g.book = SC.Book.forOpening(g.opening);
    g.sans = g.sanEn.map((san) => C.sanDe(san));
    g.preview = null;
    const sw = g.switches || [];
    // Strategiewechsel: Welche Eröffnung galt, nachdem `n` Wechsel passiert waren?
    const ids = sw.map((x) => x.from).concat([g.opening.id]);
    const stage = (n) => { const o = openingById(ids[Math.max(0, Math.min(n, ids.length - 1))]); return { opening: o, book: SC.Book.forOpening(o) }; };
    const sanOf = (pos, uci) => { const m = pos.moveFromUci(uci); return m ? C.sanDe(pos.san(m)) : ''; };
    const pos = C.replay(g.start, []);

    // Plan, Drohung und Chance einer Stellung, in der der Lernende am Zug ist (wie in beginUserTurn)
    const replan = (ply) => {
      const turn = g.turns[ply];
      if (!turn || !turn.plan || g.drill || g.puzzle) return;
      const st = stage(sw.filter((x) => x.ply < ply).length + (turn.switched ? 1 : 0));
      const an = g.an[ply] || null;
      const plan = Coach.buildPlan({ pos, book: st.book, analysis: an, userSide: g.userSide, ply, opening: st.opening });
      if (ply === g.moves.length || plan.source !== 'pending') turn.plan = plan;
      else for (const c of turn.plan.candidates || []) c.sanDe = sanOf(pos, c.uci) || c.sanDe; // Analyse nicht mehr da: wenigstens die Notation
      if (!an) return;
      turn.threat = Coach.threatWarning(pos, an, g.userSide, turn.reply ? turn.reply.warnings : []) || null;
      if (turn.reply && Coach.chance) {
        const before = g.evals[ply - 1];
        turn.chance = Coach.chance(pos, an, g.userSide, typeof before === 'number' ? (g.userSide === C.WHITE ? before : -before) : undefined, ply) || null;
      }
    };

    for (let i = 0; i < g.moves.length; i++) {
      const uci = g.moves[i], m = pos.moveFromUci(uci);
      if (!m) break;
      const st = stage(sw.filter((x) => x.ply <= i).length);
      const entry = st.book ? st.book.find(pos, uci) : null;
      if (pos.side !== g.userSide) {
        // Zug des Computers: Erklärung neu erzeugen wie in cpuMove
        const turn = g.turns[i + 1], old = turn && turn.reply;
        if (old) {
          const reply = Coach.describeReply({ pos, move: m, entry, userSide: g.userSide, ply: i });
          reply.sideLine = !!entry && !entry.main;
          if (old.theory && !entry) {
            const th = theoryReply(pos, g.userSide);
            reply.theory = th && th.uci === uci ? th.line : old.theory;
          }
          turn.reply = reply;
        }
      } else {
        replan(i);
        const fb = g.fb[i];
        if (fb && fb.quality === 'book' && entry) {
          // Buchzug: Urteil neu erzeugen wie in userMove
          const fresh = Coach.judgeMove({ pos, move: m, entry, bookEntries: st.book.lookup(pos), userSide: g.userSide, ply: i, opening: st.opening });
          if (fb.switched) fresh.switched = fb.switched;
          g.fb[i] = fresh;
        } else if (fb) {
          fb.sanDe = g.sans[i]; fb.label = Coach.moveLabel(i, g.sans[i]);
          if (fb.pending) fb.title = t('Wird bewertet', 'Being evaluated');
          else if (std.has(fb)) fb.title = Coach.QUALITY[fb.quality].label;
          if (fb.best && fb.best.uci) fb.best.sanDe = sanOf(pos, fb.best.uci) || fb.best.sanDe;
          if (fb.refutation && fb.refutation.uci) {
            pos.make(m);
            fb.refutation.sanDe = sanOf(pos, fb.refutation.uci) || fb.refutation.sanDe;
            pos.unmake();
          }
        }
      }
      pos.make(m);
    }
    if (pos.side === g.userSide) replan(g.moves.length);

    // Training: gemerkte Zugangaben
    if (g.drill) {
      const d = g.drill;
      for (const x of d.missed || []) if (g.sans[x.ply]) x.label = Coach.moveLabel(x.ply, g.sans[x.ply]);
      if (d.wrongUci) d.wrongSan = sanOf(g.pos, d.wrongUci) || d.wrongSan;
    }
    if (g.puzzle) {
      const pz = g.puzzle;
      pz.bestSan = sanOf(g.pos, pz.item.best) || pz.bestSan;
      const bad = sanOf(g.pos, pz.item.bad);
      if (bad) pz.badLabel = Coach.moveLabel(g.moves.length, bad);
      if (pz.tryUci) pz.trySan = sanOf(g.pos, pz.tryUci) || pz.trySan;
    }
  }

  /** Alle offenen Partien (auch eine vom Training unterbrochene) in die eingestellte Sprache übertragen. */
  function relocalize(std) {
    for (const g of [G, T && T.stash]) {
      if (!g) continue;
      try { relocalizeGame(g, std || new Set()); } catch (err) { /* im Zweifel bleiben einzelne Texte in der alten Sprache */ }
    }
  }

  /** Wechselt die Sprache im laufenden Betrieb, ohne die Seite neu zu laden. */
  function setLanguage(lang) {
    lang = lang === 'en' ? 'en' : 'de';
    if (lang === I18n.lang && lang === S.lang) return;
    // vor dem Wechsel merken, welche Urteile ihre übliche Bezeichnung als Titel tragen
    const std = new Set();
    for (const g of [G, T && T.stash]) {
      if (!g) continue;
      for (const k of Object.keys(g.fb)) {
        const fb = g.fb[k], q = fb && Coach.QUALITY[fb.quality];
        if (q && fb.title === q.label) std.add(fb);
      }
    }
    I18n.set(lang);
    S.lang = lang;
    applyStaticTexts();
    $('announce').textContent = '';
    if (W) drawWelcome(); // ein offener Einstieg erscheint sofort in der neuen Sprache
    if (!G) return;
    relocalize(std);
    const prop = G.proposal && G.status === 'user' ? G.proposal : null;
    G.proposal = null;
    render();
    if (prop) {
      // ein noch offener Vorschlag wird in der neuen Sprache noch einmal geprüft
      const m = G.pos.moveFromUci(prop.uci), tab = activeTab;
      if (m) { propose(m); selectTab(tab); }
    }
    save();
  }

  // ---------- Dialoge ----------

  function showDialog(d) {
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); }
    else d.setAttribute('open', '');
  }
  function closeDialog(d) { if (typeof d.close === 'function' && d.open) d.close(); else d.removeAttribute('open'); }

  function dialogShell(d, titleId, title, body, foot, onSubmit) {
    d.textContent = '';
    const form = h('form', { class: 'dialog-form', method: 'dialog', onsubmit: (e) => { e.preventDefault(); onSubmit(); } },
      h('div', { class: 'dialog-head' },
        h('h2', { class: 'h2', id: titleId, text: title }),
        h('button', { type: 'button', class: 'btn btn-icon btn-quiet', 'aria-label': t('Schließen', 'Close'), onclick: () => closeDialog(d) }, icon('close'))),
      h('div', { class: 'dialog-body' }, body),
      h('div', { class: 'dialog-foot' }, foot));
    d.appendChild(form);
    return form;
  }

  function confirmDialog(title, text, okLabel) {
    return new Promise((resolve) => {
      const d = $('dlgConfirm');
      let answer = false;
      dialogShell(d, 'confirmTitle', title, [h('p', { class: 'prose', text })], [
        h('button', { type: 'button', class: 'btn', text: t('Abbrechen', 'Cancel'), onclick: () => closeDialog(d) }),
        h('button', { type: 'submit', class: 'btn btn-primary', text: okLabel }),
      ], () => { answer = true; closeDialog(d); });
      d.addEventListener('close', () => resolve(answer), { once: true });
      showDialog(d);
    });
  }

  function segmented(name, options, value, onChange) {
    return h('div', { class: 'seg', role: 'radiogroup' }, options.map(([val, label, extra]) =>
      h('label', null,
        h('input', { type: 'radio', name, id: name + '-' + val, value: val, checked: val === value, onchange: () => onChange(val) }),
        h('span', null, extra || null, label))));
  }

  /** Auswahl der Sprache; die Namen der Sprachen stehen immer in der jeweiligen Sprache selbst. */
  function langSelect(id, onPick) {
    return h('select', { class: 'select', id, value: S.lang, onchange: (e) => onPick(e.target.value) },
      I18n.langs.map((l) => h('option', { value: l.id, selected: l.id === S.lang, lang: l.id, text: l.name })));
  }

  /** `keep`: eine schon begonnene Auswahl, wenn der Dialog nach einem Sprachwechsel neu aufgebaut wird. */
  function openSetup(_event, keep) {
    const d = $('dlgSetup');
    const draft = keep || { side: S.side, openingId: S.openingId, level: S.level, coach: S.coach, loyalty: S.loyalty, predict: S.predict };
    if (!Predict.MODES.includes(draft.predict)) draft.predict = S.predict;
    const opList = h('div', { class: 'oplist', role: 'radiogroup', 'aria-label': t('Strategie', 'Strategy') });
    const preview = h('div', { class: 'preview-box', 'aria-live': 'polite' });
    const levelVal = h('span', { class: 'range-val', text: String(draft.level) });
    const levelHelp = h('p', { class: 'help' });
    const coachHelp = h('p', { class: 'help' });
    const predictHelp = h('p', { class: 'help', id: 'setupPredictHelp' });

    function drawPreview() {
      const o = openingById(draft.openingId);
      preview.textContent = '';
      preview.appendChild(h('div', { class: 'h3', text: t('Darum geht es', 'What it is about') }));
      preview.appendChild(h('p', { class: 'prose', text: o.idea }));
      const book = SC.Book.forOpening(o);
      if (book && book.mainLine.length) {
        preview.appendChild(h('div', { class: 'h3', text: t('Die ersten Züge', 'The first moves') }));
        preview.appendChild(h('p', { class: 'ahead-line', text: Coach.lineText(0, book.mainLine.slice(0, 10).map((e) => e.sanDe)) }));
      }
    }
    function drawOpenings() {
      opList.textContent = '';
      const list = openingsFor(draft.side);
      if (!list.some((o) => o.id === draft.openingId)) draft.openingId = list[0].id;
      for (const o of list) {
        // Lernpfad: Stand neben der Schwierigkeit, sobald der erste Schritt geschafft ist
        const pr = knownOpening(o.id) ? Path.progress(o, P) : { done: 0, total: 0 };
        const path = pr.done ? h('span', {
          class: 'op-path', 'data-done': String(pr.done), 'data-total': String(pr.total),
          title: t(`Lernpfad: ${pr.done} von ${pr.total} Schritten geschafft`, `Learning path: ${pr.done} of ${pr.total} steps complete`),
        }, h('span', { 'aria-hidden': 'true', text: pr.done === pr.total ? '✓ ' : '' }), t('Lernpfad ', 'Path ') + `${pr.done} / ${pr.total}`) : null;
        opList.appendChild(h('label', { class: 'op' },
          h('input', { type: 'radio', name: 'setupOpening', id: 'setupOpening-' + o.id, value: o.id, checked: o.id === draft.openingId, onchange: () => { draft.openingId = o.id; drawPreview(); } }),
          h('span', { class: 'op-body' },
            h('span', { class: 'op-top' }, h('span', { class: 'op-name', text: o.name }), h('span', { class: 'op-level', text: difficulty(o.level) }), path),
            h('span', { class: 'op-sum', text: o.summary }))));
      }
      drawPreview();
    }
    function drawLevel() {
      levelVal.textContent = String(draft.level);
      levelHelp.textContent = `${LEVELS[draft.level].name}: ${LEVELS[draft.level].desc}`;
    }
    function drawCoach() { coachHelp.textContent = COACH_MODES[draft.coach].desc; }
    function drawPredict() { predictHelp.textContent = PREDICT[draft.predict].desc; }

    const left = h('div', null,
      h('fieldset', { class: 'field' }, h('legend', { text: t('Deine Farbe', 'Your color') }),
        segmented('setupSide', [
          ['w', sideWord(C.WHITE), h('span', { class: 'player-dot w' })],
          ['b', sideWord(C.BLACK), h('span', { class: 'player-dot b' })],
        ], draft.side, (v) => { draft.side = v; drawOpenings(); })),
      h('fieldset', { class: 'field' }, h('legend', { text: t('Strategie', 'Strategy') }), opList));
    const right = h('div', null,
      h('div', { class: 'field' }, preview),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setupLevel', text: t('Stärke des Computers', 'Strength of the computer') }),
        h('div', { class: 'range-row' },
          h('input', { type: 'range', id: 'setupLevel', min: '1', max: '6', step: '1', value: String(draft.level), oninput: (e) => { draft.level = +e.target.value; drawLevel(); } }),
          levelVal),
        levelHelp),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setupLoyalty', text: t('Eröffnungstreue des Computers', 'How closely the computer follows theory') }),
        h('select', { class: 'select', id: 'setupLoyalty', value: draft.loyalty, onchange: (e) => { draft.loyalty = e.target.value; } },
          Object.keys(LOYALTY).map((k) => h('option', { value: k, selected: k === draft.loyalty, text: LOYALTY[k] }))),
        h('p', { class: 'help', text: t('Bleibt der Computer in der Theorie, kommt deine gewählte Eröffnung immer aufs Brett; erst danach wählt er auch Nebenvarianten. Weicht er ab, übst du das eigenständige Reagieren.', 'If the computer stays in theory, your chosen opening always appears on the board; only after that does it also choose sidelines. If it deviates, you practice reacting on your own.') })),
      h('fieldset', { class: 'field' }, h('legend', { text: t('Coaching', 'Coaching') }),
        segmented('setupCoach', Object.keys(COACH_MODES).map((k) => [k, COACH_MODES[k].name]), draft.coach, (v) => { draft.coach = v; drawCoach(); }),
        coachHelp),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setupPredict', text: t('Vorausdenken', 'Thinking ahead') }),
        h('select', { class: 'select', id: 'setupPredict', value: draft.predict, 'aria-describedby': 'setupPredictHelp', onchange: (e) => { draft.predict = Predict.mode(e.target.value); drawPredict(); } },
          Predict.MODES.map((k) => h('option', { value: k, selected: k === draft.predict, text: PREDICT[k].name }))),
        predictHelp));

    const advice = h('div', { class: 'setup-advice' },
      h('button', {
        type: 'button', class: 'btn btn-small', id: 'setupAdvice', text: t('Empfehlung für mich', 'Suggest a setup for me'),
        onclick: () => { closeDialog(d); openWelcome({ origin: 'setup', draft }); },
      }),
      h('span', { class: 'help', text: t('Vier kurze Fragen, dann schlägt dir der Coach eine passende Einstellung vor.', 'Four short questions, then the coach suggests a setup that fits you.') }));

    dialogShell(d, 'setupTitle', t('Neue Partie', 'New game'), [advice, h('div', { class: 'setup-grid' }, left, right)], [
      // Sprache gleich hier wählbar: wechselt sofort und baut den Dialog mit der bisherigen Auswahl neu auf
      h('div', { class: 'foot-lang' },
        h('label', { class: 'sr-only', for: 'setupLang', text: 'Sprache / Language' }),
        langSelect('setupLang', (v) => { setLanguage(v); openSetup(null, draft); $('setupLang').focus(); })),
      h('button', { type: 'button', class: 'btn', text: t('Abbrechen', 'Cancel'), onclick: () => closeDialog(d) }),
      h('button', { type: 'submit', class: 'btn btn-primary', id: 'setupStart', text: t('Partie starten', 'Start game') }),
    ], () => {
      applySetup(draft);
      closeDialog(d);
      newGame();
    });
    drawOpenings(); drawLevel(); drawCoach(); drawPredict();
    showDialog(d);
  }

  function openSettings() {
    const d = $('dlgSettings');
    const body = [
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setLang', text: 'Sprache / Language' }),
        langSelect('setLang', (v) => { setLanguage(v); openSettings(); $('setLang').focus(); })),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setTheme', text: t('Darstellung', 'Appearance') }),
        h('select', { class: 'select', id: 'setTheme', value: S.theme, onchange: (e) => { S.theme = e.target.value; applyTheme(); save(); } },
          [['auto', t('Wie das System', 'Same as system')], ['light', t('Hell', 'Light')], ['dark', t('Dunkel', 'Dark')]].map(([v, text]) => h('option', { value: v, selected: v === S.theme, text })))),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setCoach', text: t('Coaching', 'Coaching') }),
        h('select', { class: 'select', id: 'setCoach', value: S.coach, onchange: (e) => { setCoachMode(e.target.value); if (G) { G.hint = 0; G.proposal = null; } render(); save(); } },
          Object.keys(COACH_MODES).map((k) => h('option', { value: k, selected: k === S.coach, text: COACH_MODES[k].name + ' – ' + COACH_MODES[k].desc })))),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setPredict', text: t('Vorausdenken', 'Thinking ahead') }),
        h('select', { class: 'select', id: 'setPredict', value: S.predict, 'aria-describedby': 'setPredictHelp', onchange: (e) => { setPredict(e.target.value); $('setPredictHelp').textContent = PREDICT[S.predict].desc; save(); } },
          Predict.MODES.map((k) => h('option', { value: k, selected: k === S.predict, text: PREDICT[k].name }))),
        h('p', { class: 'help', id: 'setPredictHelp', text: PREDICT[S.predict].desc })),
      h('div', { class: 'field' },
        h('label', { class: 'check', for: 'setArrows' },
          h('input', { type: 'checkbox', id: 'setArrows', checked: S.arrows, onchange: (e) => { S.arrows = e.target.checked; render(); save(); } }),
          t('Empfohlenen Zug als Pfeil auf dem Brett zeigen', 'Show the recommended move as an arrow on the board')),
        h('label', { class: 'check', for: 'setEval' },
          h('input', { type: 'checkbox', id: 'setEval', checked: S.evalbar, onchange: (e) => { S.evalbar = e.target.checked; render(); save(); } }),
          t('Bewertungsbalken neben dem Brett anzeigen', 'Show the evaluation bar next to the board')),
        h('label', { class: 'check', for: 'setSound' },
          h('input', { type: 'checkbox', id: 'setSound', checked: S.sound, onchange: (e) => { S.sound = e.target.checked; save(); if (S.sound) sound('move'); } }),
          t('Leise Töne bei Zügen und im Training', 'Quiet sounds for moves and in training'))),
      h('div', { class: 'h3', text: t('Empfehlung für dich', 'A recommendation for you') }),
      h('p', { class: 'help', id: 'aboutSummary', text: S.about
        ? t('Deine Angaben: ', 'Your answers: ') + Advisor.QUESTIONS.map((q) => loc(q.options.find((o) => o.id === S.about[q.id]).label)).join(' · ')
        : t('Beantworte vier kurze Fragen, und der Coach schlägt dir Farbe, Eröffnung, Stärke des Computers und Coaching vor.', 'Answer four short questions, and the coach suggests a color, an opening, the strength of the computer and the coaching for you.') }),
      h('div', { class: 'actions' },
        h('button', {
          type: 'button', class: 'btn btn-small', id: 'btnAdvice', text: S.about ? t('Fragen neu beantworten', 'Answer the questions again') : t('Empfehlung für mich', 'Suggest a setup for me'),
          onclick: () => { closeDialog(d); openWelcome({}); },
        })),
      h('div', { class: 'h3', text: t('Datenschutz', 'Privacy') }),
      h('p', { class: 'help', text: t('Schachcoach rechnet vollständig auf deinem Gerät. Es werden keine Daten übertragen, es gibt kein Konto und keine Werbung. Spielstand und Einstellungen liegen nur lokal in dieser App.', 'Schachcoach runs entirely on your device. No data is transmitted, there is no account and no advertising. Your game and settings are stored only locally in this app.') }),
      h('div', { class: 'actions' },
        h('button', {
          type: 'button', class: 'btn btn-small', id: 'btnReset', text: t('Gespeicherte Daten löschen', 'Delete saved data'),
          onclick: async () => {
            closeDialog(d);
            const ok = await confirmDialog(t('Gespeicherte Daten löschen?', 'Delete saved data?'),
              t('Die laufende Partie, dein Lernstand (Partiearchiv, Fehlersammlung, Übungsergebnisse) und alle Einstellungen werden entfernt. Das lässt sich nicht rückgängig machen.', 'The current game, your learning progress (game archive, mistake collection, practice results) and all settings will be removed. This cannot be undone.'),
              t('Löschen', 'Delete'));
            if (!ok) return;
            try { localStorage.removeItem(STORE_KEY); } catch (err) { /* nichts gespeichert */ }
            // die Sprache bleibt, wie sie gerade ist: sonst stünde die Oberfläche plötzlich in einer anderen
            S = Object.assign(defaults(), { lang: S.lang });
            P = SC.Profile.empty();
            applyTheme(); applySplit(); newGame();
            openWelcome({ first: true }); // alles ist wie beim ersten Start – auch die Begrüßung
          },
        })),
      h('div', { class: 'h3', text: t('Über Schachcoach', 'About Schachcoach') }),
      h('p', { class: 'help', text: t('Version 1.0. Figuren: „Chessnut“ von Alexis Luengas (Apache-Lizenz 2.0). Schriften: Bricolage Grotesque und Literata (SIL Open Font License 1.1).', 'Version 1.0. Pieces: “Chessnut” by Alexis Luengas (Apache License 2.0). Fonts: Bricolage Grotesque and Literata (SIL Open Font License 1.1).') }),
    ];
    dialogShell(d, 'settingsTitle', t('Einstellungen', 'Settings'), body, [
      h('button', { type: 'submit', class: 'btn btn-primary', text: t('Fertig', 'Done') }),
    ], () => closeDialog(d));
    showDialog(d);
  }

  function openHelp() {
    const d = $('dlgHelp');
    const side = G ? G.userSide : C.WHITE;
    const row = (type, letter, name, value, how) => h('tr', null,
      h('td', null, h('img', { class: 'help-piece', src: 'img/pieces/' + SC.pieceImage(type | (side << 3)) + '.svg', alt: '' })),
      h('th', { scope: 'row' }, h('span', { class: 'help-letter', text: letter }), ' ' + name),
      h('td', { class: 'help-val', text: value }),
      h('td', { text: how }));
    const name = (id) => openingById(id).name;
    const body = [
      h('div', { class: 'h3 first', text: t('Figuren, Buchstaben und Wert', 'Pieces, letters and value') }),
      h('table', { class: 'help-table' },
        h('thead', null, h('tr', null, h('th', null), h('th', { scope: 'col', text: t('Figur', 'Piece') }), h('th', { scope: 'col', text: t('Wert', 'Value') }), h('th', { scope: 'col', text: t('Zugweise', 'How it moves') }))),
        h('tbody', null,
          row(6, 'K', t('König', 'King'), '–', t('Ein Feld in jede Richtung. Er darf nie im Schach stehen bleiben.', 'One square in any direction. It may never stay in check.')),
          row(5, t('D', 'Q'), t('Dame', 'Queen'), '9', t('Beliebig weit gerade und diagonal.', 'Any distance straight and diagonally.')),
          row(4, t('T', 'R'), t('Turm', 'Rook'), '5', t('Beliebig weit gerade.', 'Any distance straight.')),
          row(3, t('L', 'B'), t('Läufer', 'Bishop'), '3', t('Beliebig weit diagonal, bleibt auf seiner Feldfarbe.', 'Any distance diagonally; it stays on squares of its color.')),
          row(2, t('S', 'N'), t('Springer', 'Knight'), '3', t('Zwei Felder gerade, eins zur Seite. Er springt über Figuren.', 'Two squares straight, one to the side. It jumps over pieces.')),
          row(1, '', t('Bauer', 'Pawn'), '1', t('Ein Feld vor, vom Startfeld auch zwei. Schlägt schräg, wandelt auf der letzten Reihe um.', 'One square forward, from its starting square also two. Captures diagonally and promotes on the last rank.')))),
      h('div', { class: 'h3', text: t('Notation lesen', 'Reading notation') }),
      h('ul', { class: 'bullets' },
        h('li', null, h('b', { text: t('Sf3', 'Nf3') }), t(' – der Springer zieht nach f3. Bauernzüge haben keinen Buchstaben: ', ' – the knight moves to f3. Pawn moves have no letter: '), h('b', { text: 'e4' }), '.'),
        h('li', null, h('b', { text: t('Lxc6', 'Bxc6') }), t(' – das x heißt „schlägt“. Bei Bauern steht die Linie davor: ', ' – the x means “captures”. For pawns the file comes first: '), h('b', { text: 'exd5' }), '.'),
        h('li', null, h('b', { text: t('0-0', 'O-O') }), t(' ist die kurze, ', ' is kingside castling, '), h('b', { text: t('0-0-0', 'O-O-O') }), t(' die lange Rochade.', ' queenside castling.')),
        h('li', null, h('b', { text: '+' }), t(' bedeutet Schach, ', ' means check, '), h('b', { text: '#' }), t(' Matt, ', ' checkmate, '), h('b', { text: t('=D', '=Q') }), t(' Umwandlung in eine Dame.', ' promotion to a queen.')),
        h('li', null, h('b', { text: t('3. Lc4', '3. Bc4') }), t(' ist ein Zug von Weiß, ', ' is a move by White, '), h('b', { text: t('3… Lc5', '3… Bc5') }), t(' ein Zug von Schwarz.', ' a move by Black.'))),
      h('div', { class: 'h3', text: t('Wenn du eine andere Eröffnung spielst', 'If you play a different opening') }),
      h('ul', { class: 'bullets' },
        h('li', { text: t('Der Coach schaut auf die Stellung, nicht nur auf deine Auswahl. Spielst du zum Beispiel 3. d4, obwohl „Italienische Partie“ eingestellt ist, erkennt er die Schottische Partie und folgt ab dann deren Theorie.',
          `The coach looks at the position, not just at your selection. If you play 3. d4, for example, although “${name('italienisch')}” is selected, the coach recognizes the ${name('schottisch')} and follows its theory from then on.`) }),
        h('li', { text: t('Ein Hinweis „Eröffnung erkannt“ zeigt dir den Wechsel an. Nimmst du den Zug zurück, gilt wieder deine gewählte Strategie. Für neue Partien bleibt deine Einstellung unverändert.',
          'A note “Opening recognized” tells you about the switch. If you take the move back, your chosen strategy applies again. For new games your setting stays unchanged.') }),
        h('li', { text: t('Kennt keine deiner Strategien die Stellung, antwortet der Computer trotzdem mit bekannter Theorie, solange es welche gibt (Schild „Theorie“). Erst danach rechnet er selbst.',
          'If none of your strategies knows the position, the computer still replies with known theory as long as there is any (label “Theory”). Only after that does it calculate on its own.') })),
      h('div', { class: 'h3', text: t('Was ist ein Gambit?', 'What is a gambit?') }),
      h('ul', { class: 'bullets' },
        h('li', { text: t('Ein Gambit ist ein Opfer in der Eröffnung, meist ein Bauer. Dafür bekommst du Zeit: Deine Figuren kommen schneller ins Spiel, Linien öffnen sich, und du kannst angreifen, bevor der Gegner fertig entwickelt ist.',
          'A gambit is a sacrifice in the opening, usually a pawn. In return you get time: Your pieces come into play faster, files open, and you can attack before your opponent has finished developing.') }),
        h('li', { text: t('Der Gegner kann das Gambit annehmen (den Bauern schlagen) oder ablehnen. Oft gibt er den Bauern später zurück, um sich zu befreien.',
          'Your opponent can accept the gambit (capture the pawn) or decline it. Often the pawn is given back later in order to free the position.') }),
        h('li', { text: t('Wichtig beim Spielen: Entwicklung geht vor Material. Wer nach einem Gambit trödelt oder planlos tauscht, hat am Ende einfach einen Bauern weniger.',
          'Important when playing one: Development comes before material. If you dawdle after a gambit or trade without a plan, you simply end up a pawn down.') }),
        h('li', { text: t('Wählbar sind Königsgambit, Evans-Gambit und Schottisches Gambit (scharf, echtes Opfer) sowie das Damengambit, bei dem Weiß den Bauern fast immer zurückbekommt.',
          `You can choose the ${name('koenigsgambit')}, the ${name('evans-gambit')} and the ${name('schottisches-gambit')} (sharp, a real sacrifice) as well as the ${name('damengambit')}, in which White almost always gets the pawn back.`) })),
      h('div', { class: 'h3', text: t('So liest du das Coaching', 'How to read the coaching') }),
      h('ul', { class: 'bullets' },
        h('li', { text: t('Oranger Pfeil: der empfohlene Zug. Roter Pfeil oder Ring: eine Drohung des Gegners.', 'Orange arrow: the recommended move. Red arrow or ring: a threat by your opponent.') }),
        h('li', { text: t('Modus „Vorschlagen“ (unter Neue Partie oder in den Einstellungen): Du ziehst zuerst deinen eigenen Zug als Vorschlag – dunkler Pfeil. Der Coach bestätigt ihn oder zeigt seine Alternative in Orange und begründet sie. Gespielt wird erst, wenn du dich entscheidest.',
          `“${COACH_MODES.propose.name}” mode (under New game or in the settings): You first make your own move as a proposal – dark arrow. The coach confirms it or shows an alternative in orange and gives the reason. The move is only played once you decide.`) }),
        h('li', { text: t('Nach der Eröffnung zeigt der Coach „Dein Plan in dieser Stellung“ und das „Stellungsbild“ (Stärken grün, Schwächen rot). Antippen markiert die gemeinten Felder auf dem Brett.',
          'After the opening the coach shows “Your plan in this position” and the “Position overview” (strengths green, weaknesses red). Tapping marks the squares in question on the board.') }),
        h('li', { text: t('„Vorausdenken“ (unter Neue Partie oder in den Einstellungen): Der Coach fragt zuerst dich – „Was antwortet der Gegner?“, bevor der Computer zieht, und „Welcher Plan passt jetzt?“, wenn das Buch endet oder sich die Stellung wandelt. Du wählst eine von drei Antworten; danach folgt die gewohnte Erklärung. „Überspringen“ geht immer, und wer einfach weiterspielt, lässt die Planfrage fallen.',
          '“Thinking ahead” (under New game or in the settings): The coach asks you first – “What will your opponent reply?” before the computer moves, and “Which plan fits now?” when the book ends or the position changes. You pick one of three answers; after that the usual explanation follows. You can always “Skip”, and if you simply play on, the plan question is dropped.') }),
        h('li', { text: t('Ein grüner Hinweis „Chance“ erscheint, wenn der letzte Zug des Computers etwas zulässt. Den Zug selbst nennt der Coach nur im Modus „Begleiten“ oder auf Wunsch.',
          `A green note “Chance” appears when the computer's last move allows something. The coach names the move itself only in “${COACH_MODES.full.name}” mode or on request.`) }),
        h('li', { text: t('Der Balken neben dem Brett zeigt, wer besser steht. Die Zahl nennt den Vorsprung in Bauerneinheiten.', 'The bar next to the board shows who is better. The number gives the advantage in pawn units.') }),
        h('li', null, t('Urteile über deine Züge: ', 'Verdicts on your moves: '),
          h('span', { class: 'badge book', text: t('Buchzug', 'Book move') }), ' ', h('span', { class: 'badge good', text: t('Bester Zug !', 'Best move !') }), ' ',
          h('span', { class: 'badge warn', text: t('Ungenau ?!', 'Inaccuracy ?!') }), ' ', h('span', { class: 'badge bad', text: t('Fehler ?', 'Mistake ?') }), ' ',
          h('span', { class: 'badge worse', text: t('Grober Fehler ??', 'Blunder ??') }))),
      h('div', { class: 'h3', text: t('Training', 'Training') }),
      h('ul', { class: 'bullets' },
        h('li', null, h('b', { text: t('Lernpfad: ', 'Learning path: ') }), t(`Im Reiter „Training“ führt dich jede Eröffnung Schritt für Schritt: ${pathTitles()}. „Weiter“ startet jeweils das Passende und merkt sich, was du geschafft hast. Die Reihenfolge ist eine Empfehlung – du kannst Schritte vorziehen.`,
          `In the “Training” tab every opening guides you step by step: ${pathTitles()}. “Next” starts the right activity each time and keeps track of what you have completed. The order is a recommendation – you can take steps out of order.`)),
        h('li', null, h('b', { text: t('Eröffnung üben: ', 'Opening practice: ') }), t('Du spielst die Züge einer Eröffnung aus dem Gedächtnis, der Computer antwortet nach Buch. Nach einem Fehlversuch gibt es einen Hinweis, nach dem zweiten zeigt der Coach den Zug. Gezählt werden nur Züge, die du ohne Hilfe gewusst hast.',
          'You play the moves of an opening from memory, and the computer replies from the book. After one failed attempt you get a hint, after the second the coach shows the move. Only moves you knew without help are counted.')),
        h('li', null, h('b', { text: t('Aus Fehlern lernen: ', 'Learn from mistakes: ') }), t('Fehler und grobe Fehler aus deinen Partien werden gesammelt. Im Fehlertraining bekommst du die Stellung noch einmal und suchst den besseren Zug. Gelöste Aufgaben kommen nach einem, vier und zwölf Tagen wieder; nach vier richtigen Lösungen in Folge gelten sie als gelernt.',
          'Mistakes and blunders from your games are collected. In mistake training you get the position once more and look for the better move. Solved exercises come back after one, four and twelve days; after four correct solutions in a row they count as learned.')),
        h('li', null, h('b', { text: t('Fortschritt: ', 'Progress: ') }), t('Bilanz, Genauigkeit und Buchtiefe je Eröffnung. Alles bleibt auf diesem Gerät gespeichert.', 'Record, accuracy and book depth for each opening. Everything stays stored on this device.')),
        h('li', { text: t('Ein Training unterbricht die laufende Partie nur – danach geht sie an derselben Stelle weiter.', 'Training only interrupts the current game – afterwards it continues at the same point.') })),
      h('div', { class: 'h3', text: t('Bedienung', 'Controls') }),
      h('ul', { class: 'bullets' },
        h('li', { text: t('Figur antippen, dann das Zielfeld – oder die Figur ziehen. Punkte zeigen die erlaubten Felder.', 'Tap a piece, then the target square – or drag the piece. Dots show the legal squares.') }),
        h('li', { text: t('Tastatur: Mit den Pfeiltasten über das Brett gehen, mit Enter wählen und ziehen. Außerhalb des Bretts blättern Pfeil links und rechts durch die Partie.', 'Keyboard: Use the arrow keys to move across the board, and Enter to select and move. Outside the board, left and right arrow step through the game.') }),
        h('li', { text: t('Die Linie zwischen Brett und Coach lässt sich verschieben.', 'The line between board and coach can be moved.') })),
    ];
    dialogShell(d, 'helpTitle', t('Notation und Grundlagen', 'Notation and basics'), body, [
      h('button', { type: 'submit', class: 'btn btn-primary', text: t('Verstanden', 'Got it') }),
    ], () => closeDialog(d));
    showDialog(d);
  }

  async function askNewGame() {
    if (T) leaveTraining();
    if (G && G.status !== 'over' && G.moves.length > 1) {
      const ok = await confirmDialog(t('Neue Partie beginnen?', 'Start a new game?'), t('Die laufende Partie wird beendet und nicht gewertet.', 'The current game will be ended and not counted.'), t('Neue Partie', 'New game'));
      if (!ok) return;
    }
    openSetup();
  }

  // ---------- Einstieg mit Empfehlung ----------

  /** Text aus einem Paar { de, en } (so stehen die Texte in advisor.js) in der eingestellten Sprache. */
  const loc = (pair) => t(pair.de, pair.en);
  /** Wechselt den Coaching-Modus und merkt, seit wann er gilt (Grundlage für spätere Vorschläge). */
  function setCoachMode(mode) {
    if (!COACH_MODES[mode] || mode === S.coach) return;
    S.coach = mode; S.coachSince = Date.now();
  }
  /** Übernimmt Farbe, Strategie, Stärke, Coaching, Eröffnungstreue und „Vorausdenken“ für neue Partien. */
  function applySetup(v) {
    setCoachMode(v.coach);
    S.side = v.side; S.openingId = v.openingId; S.level = v.level; S.loyalty = v.loyalty;
    if (Predict.MODES.includes(v.predict)) S.predict = v.predict;
  }
  /**
   * Zustand des Einstiegsdialogs, solange er offen ist: { first: erster Start?, origin: 'setup' | '', draft: Auswahl aus
   * „Neue Partie“, step: 'ask' | 'rec', answers, incomplete: Hinweis auf offene Fragen zeigen?, next: Folgeaktion nach dem
   * Schließen, drawn: zuletzt aufgebauter Schritt }.
   */
  let W = null;

  /** Öffnet den Einstieg: vier Fragen, danach die Empfehlung. Beim ersten Start ist nichts vorausgewählt. */
  function openWelcome(opts) {
    const d = $('dlgWelcome');
    if (W) return;
    opts = opts || {};
    W = { first: !!opts.first, origin: opts.origin || '', draft: opts.draft || null, step: 'ask', answers: Object.assign({}, opts.first ? null : S.about), incomplete: false, next: null, drawn: '' };
    drawWelcome();
    d.addEventListener('close', welcomeClosed, { once: true });
    showDialog(d);
  }

  /** Schließen auf jedem Weg (Escape, Kreuz, Überspringen, Übernehmen): Der Einstieg gilt als gezeigt. */
  function welcomeClosed() {
    const w = W;
    if (!w) return;
    W = null;
    S.onboarded = true;
    save();
    if (w.next) w.next();
    else if (w.origin === 'setup') openSetup(null, w.draft); // zurück dorthin, wo die Frage herkam
  }
  function closeWelcome(next) {
    if (W && next) W.next = next;
    closeDialog($('dlgWelcome'));
    welcomeClosed(); // ohne <dialog>-Unterstützung gibt es kein close-Ereignis; sonst ist dies der erste von zwei Aufrufen
  }

  /** Vor einer neuen Partie nachfragen, wenn gerade eine läuft (wie bei „Neue Partie“). */
  async function mayReplaceGame(w) {
    const g = T ? T.stash : G;
    if (w.origin === 'setup' || !g || g.status === 'over' || g.moves.length <= 1) return true;
    return confirmDialog(t('Neue Partie beginnen?', 'Start a new game?'), t('Die laufende Partie wird beendet und nicht gewertet.', 'The current game will be ended and not counted.'), t('Neue Partie', 'New game'));
  }

  /** Baut den Einstieg neu auf (anderer Schritt, andere Sprache); Fokus und Rollposition bleiben, wo es geht. */
  function drawWelcome() {
    const d = $('dlgWelcome'), w = W;
    if (!w) return;
    const active = document.activeElement, focusId = active && d.contains(active) ? active.id : '';
    const body = d.querySelector('.dialog-body'), scroll = body && w.drawn === w.step ? body.scrollTop : 0;
    buildWelcome(d, w);
    w.drawn = w.step;
    if (scroll) d.querySelector('.dialog-body').scrollTop = scroll;
    if (focusId && $(focusId)) $(focusId).focus({ preventScroll: true });
  }

  /** Einstieg: kündigt den Lernpfad der empfohlenen Eröffnung an (nichts bei „Freies Spiel“). */
  function pathIntro(opId) {
    const list = pathStages(opId), next = list.find((s) => s.state === 'next');
    if (!list.length) return null;
    return h('p', { class: 'help', id: 'welcomePath', 'data-total': String(list.length), text:
      t(`Zu dieser Eröffnung gibt es einen Lernpfad in ${list.length} Schritten: ${list.map((s) => loc(s.title)).join(' → ')}. `,
        `This opening comes with a learning path in ${list.length} steps: ${list.map((s) => loc(s.title)).join(' → ')}. `)
      + (next ? t(`Nach „So starten“ zeigt dir der Coach den nächsten Schritt (${loc(next.title)}); den ganzen Pfad findest du im Reiter „Training“.`,
        `After “Start like this” the coach shows you the next step (${loc(next.title)}); you will find the whole path in the “Training” tab.`)
        : t('Den ganzen Pfad findest du im Reiter „Training“.', 'You will find the whole path in the “Training” tab.')) });
  }

  function buildWelcome(d, w) {
    const lang = h('div', { class: 'foot-lang' },
      h('label', { class: 'sr-only', for: 'welcomeLang', text: 'Sprache / Language' }),
      langSelect('welcomeLang', (v) => { setLanguage(v); const el = $('welcomeLang'); if (el) el.focus(); }));
    const skip = h('button', { type: 'button', class: 'btn', id: 'welcomeSkip', text: w.first ? t('Überspringen', 'Skip') : t('Abbrechen', 'Cancel'), onclick: () => closeWelcome() });
    const rec = w.step === 'rec' ? Advisor.recommend(w.answers, OPENINGS_RAW) : null;

    if (!rec) {
      // ----- Schritt 1: die Fragen -----
      w.step = 'ask';
      const note = h('div', { class: 'alert alert-info', id: 'welcomeMissing', role: 'alert', hidden: !w.incomplete },
        h('p', { text: w.incomplete ? t('Bitte beantworte noch alle vier Fragen – oder überspringe den Einstieg.', 'Please answer all four questions – or skip the introduction.') : '' }));
      const fields = Advisor.QUESTIONS.map((q) => h('fieldset', { class: 'field', id: 'about-' + q.id },
        h('legend', { text: loc(q.q) }),
        h('div', { class: 'choices' }, q.options.map((o) => h('label', { class: 'op choice' },
          h('input', {
            type: 'radio', name: 'about-' + q.id, id: `about-${q.id}-${o.id}`, value: o.id, checked: w.answers[q.id] === o.id,
            onchange: () => { w.answers[q.id] = o.id; $('about-' + q.id).classList.remove('field-missing'); },
          }),
          h('span', { class: 'op-body' },
            q.id === 'side' && o.id !== 'any' ? h('span', { class: 'player-dot ' + o.id }) : null,
            loc(o.label)))))));
      if (w.incomplete) for (const id of Advisor.missing(w.answers)) fields[Advisor.QUESTIONS.findIndex((q) => q.id === id)].classList.add('field-missing');
      dialogShell(d, 'welcomeTitle', w.first ? t('Willkommen bei Schachcoach', 'Welcome to Schachcoach') : t('Empfehlung für dich', 'A recommendation for you'), [
        h('p', { class: 'prose', text: (w.first ? t('Schön, dass du da bist. ', 'Good to have you here. ') : '')
          + t('Vier kurze Fragen, dann schlägt dir der Coach eine passende Einstellung vor: Farbe, Eröffnung, Stärke des Computers und Art des Coachings. Du kannst alles jederzeit ändern.',
            'Four short questions, then the coach suggests a setup that fits you: color, opening, strength of the computer and type of coaching. You can change everything at any time.') }),
        note, ...fields,
      ], [
        lang, skip,
        h('button', { type: 'submit', class: 'btn btn-primary', id: 'welcomeNext', text: t('Empfehlung zeigen', 'Show recommendation') }),
      ], () => {
        const open = Advisor.missing(w.answers);
        if (open.length) {
          w.incomplete = true;
          drawWelcome();
          const first = $(`about-${open[0]}`).querySelector('input');
          if (first) first.focus();
          return;
        }
        w.incomplete = false; w.step = 'rec';
        S.about = Advisor.sanitize(w.answers);
        save();
        drawWelcome();
        $('welcomeStart').focus();
      });
      return;
    }

    // ----- Schritt 2: die Empfehlung mit Begründungen -----
    const o = openingById(rec.openingId);
    const why = (key) => { const r = rec.reasons.find((x) => x.key === key); return r ? loc(r) : ''; };
    const item = (key, label, value, desc) => h('li', { class: 'rec-item', 'data-rec': key },
      h('div', { class: 'kicker', text: label }),
      h('div', { class: 'rec-value', text: value }),
      desc ? h('p', { class: 'help', text: desc }) : null,
      h('p', { class: 'rec-why', text: why(key) }));
    const setup = { side: rec.side, openingId: rec.openingId, level: rec.level, coach: rec.coach, loyalty: rec.loyalty, predict: Predict.mode(rec.predict) };
    dialogShell(d, 'welcomeTitle', t('Mein Vorschlag für dich', 'My suggestion for you'), [
      h('p', { class: 'prose', text: t('So würde ich anfangen. Jede Zeile nennt den Grund – und du kannst alles später unter „Neue Partie“ ändern.', 'This is how I would start. Each line gives the reason – and you can change everything later under “New game”.') }),
      h('ul', { class: 'rec-list', id: 'welcomeRec', 'data-side': rec.side, 'data-opening': rec.openingId, 'data-level': String(rec.level), 'data-coach': rec.coach, 'data-loyalty': rec.loyalty, 'data-predict': setup.predict },
        item('side', t('Deine Farbe', 'Your color'), sideWord(rec.side === 'b' ? C.BLACK : C.WHITE), ''),
        item('opening', t('Strategie', 'Strategy'), o.name, o.summary),
        item('level', t('Stärke des Computers', 'Strength of the computer'), t(`Stufe ${rec.level} – ${LEVELS[rec.level].name}`, `Level ${rec.level} – ${LEVELS[rec.level].name}`), LEVELS[rec.level].desc),
        item('coach', t('Coaching', 'Coaching'), COACH_MODES[rec.coach].name, COACH_MODES[rec.coach].desc),
        item('loyalty', t('Eröffnungstreue des Computers', 'How closely the computer follows theory'), LOYALTY[rec.loyalty], ''),
        item('predict', t('Vorausdenken', 'Thinking ahead'), PREDICT[setup.predict].name, PREDICT[setup.predict].desc)),
      pathIntro(rec.openingId),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small', id: 'welcomeBack', text: t('Antworten ändern', 'Change answers'), onclick: () => { w.step = 'ask'; drawWelcome(); $('welcomeNext').focus(); } })),
    ], [
      lang, skip,
      h('button', {
        type: 'button', class: 'btn', id: 'welcomeCustom', text: t('Selbst einstellen', 'Adjust it myself'),
        onclick: async () => { if (await mayReplaceGame(w)) closeWelcome(() => openSetup(null, setup)); },
      }),
      h('button', { type: 'submit', class: 'btn btn-primary', id: 'welcomeStart', text: t('So starten', 'Start like this') }),
    ], async () => {
      if (!(await mayReplaceGame(w))) return;
      closeWelcome(() => { applySetup(setup); newGame(); });
    });
  }

  // ---------- Start ----------

  function command(name) {
    if (name === 'new') askNewGame();
    else if (name === 'undo') undo();
    else if (name === 'hint') hint();
    else if (name === 'flip') { board.setFlipped(!board.flipped); render(); save(); }
    else if (name === 'settings') openSettings();
    else if (name === 'help') openHelp();
    else if (name === 'strategy') selectTab('Plan');
    else if (name === 'training') selectTab('Train');
  }

  function start(data) {
    // Sprache zuerst: Bücher, Partie und alle Texte entstehen danach schon in der gewählten Sprache
    const stored = (data && data.game !== undefined) ? data : loadStore();
    if (stored && stored.settings) S = sanitizeSettings(stored.settings);
    I18n.set(S.lang);
    applyStaticTexts();

    board = new SC.BoardView($('board'), {
      canSelect: (sq) => !!G && G.status === 'user' && G.view === null && !G.preview && !!G.pos.board[sq] && (G.pos.board[sq] >> 3) === G.userSide,
      targets: (sq) => G.pos.legal().filter((m) => C.mFrom(m) === sq)
        .map((m) => ({ to: C.mTo(m), capture: !!C.mCap(m) }))
        .filter((t, i, a) => a.findIndex((x) => x.to === t.to) === i),
      onMove: onBoardMove,
    });
    oppEngine = new EngineClient();
    coachEngine = new EngineClient();

    $('btnSettings').appendChild(icon('gear'));
    $('btnHelp').appendChild(icon('help'));
    $('btnHelp').addEventListener('click', openHelp);
    $('navFirst').appendChild(icon('first')); $('navPrev').appendChild(icon('prev'));
    $('navNext').appendChild(icon('next')); $('navLast').appendChild(icon('last'));
    $('btnNew').addEventListener('click', askNewGame);
    $('btnSettings').addEventListener('click', openSettings);
    $('btnStrategy').addEventListener('click', () => selectTab('Plan'));
    $('btnUndo').addEventListener('click', undo);
    $('btnHint').addEventListener('click', hint);
    $('btnFlip').addEventListener('click', () => command('flip'));
    $('btnResign').addEventListener('click', resign);
    $('navFirst').addEventListener('click', () => step(-2));
    $('navPrev').addEventListener('click', () => step(-1));
    $('navNext').addEventListener('click', () => step(1));
    $('navLast').addEventListener('click', () => step(2));
    for (const n of TABS) $('tab' + n).addEventListener('click', () => selectTab(n));
    document.querySelector('.tabs').addEventListener('keydown', (e) => {
      const i = TABS.indexOf(activeTab), k = TABS.length;
      if (e.key === 'ArrowRight') { selectTab(TABS[(i + 1) % k]); $('tab' + activeTab).focus(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { selectTab(TABS[(i + k - 1) % k]); $('tab' + activeTab).focus(); e.preventDefault(); }
    });
    const seen = () => { gestureSeen = true; };
    document.addEventListener('pointerdown', seen, { capture: true, once: true });
    document.addEventListener('keydown', seen, { capture: true, once: true });
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      const t = e.target;
      const free = t === document.body || t === document.documentElement || (t.classList && t.classList.contains('tabpanel'));
      if (!free) return;
      if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    });
    initSplitter();
    window.addEventListener('resize', layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe($('paneBoard'));

    P = SC.Profile.sanitize(stored && stored.profile);
    applyTheme(); applySplit();
    if (!stored || !stored.game || !restoreGame(stored)) newGame();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    // Erster Start (noch keine Einstellungen gespeichert, Begrüßung noch nicht erledigt): Einstieg mit Empfehlung
    if (!S.onboarded) openWelcome({ first: true });
  }

  window.SchachCoach = {
    command,
    /** Liefert die eingestellte Sprache; mit Angabe ('de' | 'en') wird sie vorher gewechselt. */
    language: (lang) => { if (lang) setLanguage(lang); return I18n.lang; },
    state: () => Object.assign(snapshot(), {
      training: T ? { kind: T.kind, moves: G.moves.slice(), status: G.status, state: (G.puzzle || G.drill || {}).state || '' } : null,
      /** die offene Frage des „Vorausdenkens“ (Art und Zustand) oder null */
      quiz: G && G.quiz ? { kind: G.quiz.kind, state: G.quiz.state } : null,
    }),
  };
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => snapshot());
  if (hot && typeof hot.ready === 'function') hot.ready(start);
  else start((hot && hot.data) || {});
})();
