/* Schachcoach – Spielsteuerung und Oberfläche.
 * Alle Texte werden als Textknoten eingefügt (kein innerHTML), es gibt keine Netzwerkzugriffe. */
(function () {
  'use strict';
  const SC = window.SC, C = SC.Chess, Coach = SC.Coach, I18n = SC.I18n, Advisor = SC.Advisor, Path = SC.Path, Predict = SC.Predict, Pgn = SC.Pgn;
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

  const DEFAULTS = { side: 'w', openingId: 'italienisch', level: 2, coach: 'full', loyalty: 'high', predict: 'off', theme: 'auto', arrows: true, evalbar: true, sound: true, split: 57, analysis: 'auto' };
  /**
   * Grundeinstellungen; die Sprache richtet sich nach dem Gerät, solange keine gewählt wurde.
   * Einstieg: `onboarded` (Begrüßung wurde gezeigt), `about` (Antworten auf die vier Fragen oder null),
   * `snooze` (abgelehnte Vorschläge des Coachs), `coachSince` (seit wann der Coaching-Modus gilt).
   */
  const defaults = () => Object.assign({}, DEFAULTS, { lang: I18n.detect(), onboarded: false, intro: 0, about: null, snooze: {}, coachSince: 0 });
  let S = defaults();
  let G = null;
  /** Lernstand: Partiearchiv, Fehlersammlung, Übungsergebnisse (siehe profile.js). */
  let P = SC.Profile.empty();
  /** Laufendes Training ({ kind: 'puzzle' | 'drill' | 'study' | 'trap' | 'import' | 'endgame', stash: unterbrochene Partie, … }) oder null. */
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
          // Befehle „eg.…“ gehören den Endspiel-Lektionen (wie in worker.js), alles andere dem Schachcomputer
          const eg = typeof job.cmd === 'string' && job.cmd.indexOf('eg.') === 0;
          job.resolve(eg ? SC.Endgames.run(job.cmd, args) : SC.Engine.run(job.cmd, args));
        } catch (err) { job.reject(err); }
      }, 40);
    }
    /** `owner`: optionaler Name des Auftraggebers – seine Aufträge lassen sich mit cancelOwner() gezielt abbrechen. */
    request(cmd, args, owner) {
      return new Promise((resolve, reject) => {
        const job = { cmd, args, resolve, reject, cancelled: false, owner: owner || '' };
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
    /** Wartet gerade höchstens Arbeit dieses Auftraggebers (oder gar keine)? */
    onlyOwner(owner) {
      return Array.from(this.pending.values()).concat(this.inlineJobs || []).every((j) => j.cancelled || j.owner === owner);
    }
    /**
     * Bricht nur die Aufträge eines Auftraggebers ab. Wartet sonst nichts, wird der Rechenkern angehalten und neu
     * gestartet (wie cancel()); andernfalls rechnet er zu Ende, damit fremde Aufträge – etwa das Urteil über einen Zug
     * der unterbrochenen Partie – nicht verloren gehen, und nur die eigenen Ergebnisse werden verworfen.
     */
    cancelOwner(owner) {
      const mine = (j) => j.owner === owner;
      if (this.inline) {
        for (const j of (this.inlineJobs || []).filter(mine)) { j.cancelled = true; j.reject(new Error('abgebrochen')); }
        this.inlineJobs = (this.inlineJobs || []).filter((j) => !mine(j));
        return;
      }
      const all = Array.from(this.pending.values());
      if (!all.some(mine)) return;
      if (all.every(mine)) { this.cancel(); return; }
      for (const [id, j] of Array.from(this.pending)) {
        if (mine(j)) { this.pending.delete(id); j.cancelled = true; j.reject(new Error('abgebrochen')); }
      }
    }
  }
  let oppEngine = null, coachEngine = null;

  // ---------- Analyse: Stockfish oder eigener Rechenkern ----------

  /** 'auto': Stockfish rechnet die Urteile des Coachs, wo es läuft; 'own': immer der eigene Rechenkern. */
  const ANALYSIS_MODES = ['auto', 'own'];

  /** Der Rechenkern des Coachs. Mit Stockfish-Anbindung eine Weiche, die bei jedem Ausfall auf den eigenen zurückfällt. */
  function makeCoachEngine() {
    const own = new EngineClient();
    if (!SC.SfClient) return own;
    try {
      return SC.SfClient.route(own, { enabled: S.analysis !== 'own', onReady: analysisChanged, onUnavailable: analysisChanged });
    } catch (err) { return own; }
  }

  /** 'off' | 'starting' | 'stockfish' | 'unavailable' – was gerade für den Coach rechnet. */
  function analysisStatus() {
    if (S.analysis === 'own') return 'off';
    return (coachEngine && coachEngine.status) || 'unavailable';
  }

  function analysisStatusText() {
    const st = analysisStatus();
    if (st === 'stockfish') return t('Stockfish läuft und rechnet die Urteile und Empfehlungen des Coachs.', 'Stockfish is running and calculates the coach’s verdicts and recommendations.');
    if (st === 'starting') return t('Stockfish wird gestartet …', 'Stockfish is starting…');
    if (st === 'off') return t('Der eigene Rechenkern rechnet die Urteile des Coachs. Er ist schwächer als Stockfish und übersieht eher ruhige Stellungsfehler.', 'The built-in engine calculates the coach’s verdicts. It is weaker than Stockfish and more likely to miss quiet positional mistakes.');
    return t('Stockfish läuft auf diesem Gerät nicht (dafür ist eine neuere Systemversion nötig). Der Coach rechnet mit dem eigenen Rechenkern weiter.', 'Stockfish does not run on this device (it needs a newer system version). The coach continues with the built-in engine.');
  }

  /** Stockfish ist bereit geworden oder ausgefallen: Anzeige in den Einstellungen nachführen, falls offen. */
  function analysisChanged() {
    const el = document.getElementById('analysisStatus');
    if (el) { el.textContent = analysisStatusText(); el.dataset.status = analysisStatus(); }
  }

  function setAnalysis(mode) {
    if (!ANALYSIS_MODES.includes(mode) || mode === S.analysis) return;
    S.analysis = mode;
    if (coachEngine && coachEngine.setEnabled) coachEngine.setEnabled(mode !== 'own');
    analysisChanged();
  }

  // ---------- Speichern ----------

  function snapshot() {
    // während eines Trainings wird die unterbrochene Partie gesichert, nicht die Übungsstellung
    const g = T ? T.stash : G;
    return {
      v: 1, settings: S,
      game: g ? {
        id: g.id, start: g.start, moves: g.moves, sans: g.sans, sanEn: g.sanEn, turns: g.turns, fb: g.fb, evals: g.evals,
        result: g.result, userSide: g.userSide, openingId: g.opening.id, level: g.level, loyalty: loyaltyOf(g), home: g.home, switches: g.switches,
        pq: g.pq || null, traps: g.trapsMet || [],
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
    if (ANALYSIS_MODES.includes(raw.analysis)) s.analysis = raw.analysis;
    if (typeof raw.split === 'number' && raw.split >= 35 && raw.split <= 72) s.split = raw.split;
    s.about = Advisor.sanitize(raw.about);
    // Der Einstieg gilt nur als erledigt, wenn die vier Fragen wirklich gezeigt wurden (`intro`, gesetzt beim Schließen des
    // Einstiegs) oder beantwortet sind. Dem älteren Feld `onboarded` aus dem Speicher wird nicht geglaubt: Eine frühere
    // Fassung hat es bei vorhandenen Einstellungen gesetzt, ohne die Fragen je zu zeigen. Wer die App schon länger benutzt,
    // bekommt die Fragen deshalb einmal angeboten (siehe start).
    s.intro = (raw.intro === 1 || s.about) ? 1 : 0;
    s.onboarded = s.intro === 1;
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
      home: opening.id, switches: [], quiz: null, pq: Predict.emptyGame(), trapsMet: [], judged: {},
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
        quiz: null, pq: Predict.sanitizeGame(g.pq), trapsMet: sanitizeMet(g.traps, g.moves.length), judged: {},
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
    turn.plan = planFor(ctx);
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
        turn.plan = planFor({ pos: G.pos, book: G.book, analysis: an, userSide: G.userSide, ply, opening: G.opening });
      }
      // Liegt etwas Konkretes in der Stellung – eine Chance oder eine Drohung –, geht das vor: Dann wird nicht nach dem
      // allgemeinen Plan gefragt (die Antwort „Entwicklung abschließen“ wäre richtig und trotzdem irreführend)
      if (planQuiz()) {
        const why = turn.chance ? 'chance' : turn.threat ? 'threat' : tacticalMoment(G.pos, an, G.userSide);
        if (why) { G.quiz = null; planSkip = { ply, why }; }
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
    // gehörte dein Zug zu einer bekannten Falle, sagt die Ansage das zuerst
    const met = (G.trapsMet || []).filter((x) => x.ply === ply - 1).map(trapMetText).filter(Boolean).join(' ');
    $('announce').textContent = (met ? met + ' ' : '') + (asked ? (asked.right ? t('Richtig. ', 'Correct. ') : t('Nicht ganz. ', 'Not quite. ')) : '')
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
    if (G.endgame) egMove(m);
    else if (G.puzzle) puzzleMove(m);
    else if (G.trap) trapMove(m);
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
    meetTraps(G.pos, uci, ply); // bekannte Falle? Der Vermerk hängt am Halbzug, nicht am Urteil (das kann später ersetzt werden)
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
        judged.lang = I18n.lang; // Sprache der Begründung (siehe relocalizeGame)
        game.fb[ply] = judged;
        // die Bewertung des gespielten Zugs bleibt (wie game.an) im Arbeitsspeicher: Damit lässt sich das Urteil nach
        // einem Sprachwechsel in der neuen Sprache neu fassen (siehe relocalizeGame)
        (game.judged || (game.judged = {}))[ply] = { uci, played: played || null };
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
  const quizAllowed = () => S.predict !== 'off' && !!G && !T && !G.drill && !G.puzzle && !G.study && !G.trap && !G.imported && !G.endgame;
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

  /**
   * Entscheidet in dieser Stellung die Taktik – ein Matt, ein Figurengewinn, eine eigene hängende Figur oder ein Zug, der
   * klar besser ist als alle anderen? Dann wäre die Frage nach dem allgemeinen Plan fehl am Platz.
   */
  function tacticalMoment(pos, an, userSide) {
    const lines = (an && an.lines) || [], best = lines[0];
    if (!best) return '';
    try {
      if (Coach.mateIn(best.score) !== 0) return 'mate';
      if (lines[1] && best.score - lines[1].score >= 150) return 'only-move';
      if (Coach.hangingPieces(pos, userSide).some((x) => x.type !== C.PAWN)) return 'hanging';
      const m = pos.moveFromUci(best.move);
      if (m && C.mCap(m)) {
        const f = Coach.facts(pos, m);
        if ((f.capKind === 'free' || f.capKind === 'plain') && f.cap !== C.PAWN) return 'wins-piece';
      }
    } catch (err) { /* im Zweifel wird gefragt */ }
    return '';
  }
  /** Zuletzt entfallene Planfrage ({ ply, why }) – für die Tests, damit „keine Frage“ von „Frage vergessen“ unterscheidbar ist. */
  let planSkip = null;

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
    // eingelesene Partien (game.imported) gehören nicht ins Archiv: Lernpfad, Statistik und Vorschläge zählen nur gespielte
    if (!game || game.status !== 'over' || !game.result || game.drill || game.puzzle || game.study || game.trap || game.imported || game.endgame) return [];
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
    // Endspiel-Aufgabe: eigener Zug samt Antwort zurück (siehe egUndo)
    if (G && G.endgame) { egUndo(); return; }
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
    for (const k of Object.keys(G.judged || {})) if (+k >= keep) delete G.judged[k];
    if (G.trapsMet) G.trapsMet = G.trapsMet.filter((x) => x.ply < keep);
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
      stopDemo(); // wer selbst blättert, hält eine laufende Vorführung an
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
    stopDemo();
    // Rückblick einer eingelesenen Partie: Nach der Vorschau geht es zurück zu dem Zug, der gerade besprochen wurde
    const back = G.imported ? (G.preview ? G.preview.back : G.view) : null;
    G.view = null;
    G.preview = { base: baseMoves.slice(), ucis: ucis.slice(), title, idx: idx === undefined ? 1 : idx, kind: kind || '', back: Number.isInteger(back) ? back : null };
    trackPreview();
    render();
  }
  function endPreview() {
    stopDemo();
    const back = G.imported && G.preview ? G.preview.back : null;
    G.preview = null; G.view = Number.isInteger(back) && back < G.moves.length ? back : null;
    render();
  }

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
      : G.trap ? t('Fallen-Training', 'Trap training') : G.study ? t('Lernpfad', 'Learning path') : G.imported ? t('Eingelesene Partie', 'Imported game')
        : G.endgame ? egName() : t('Du spielst ', 'You play ') + sideWord(G.userSide);
    $('chipName').textContent = G.endgame ? egTitle(G.endgame.lesson) : G.opening.name;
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
    if (G.endgame) egOverlay(v, arrows, marks);
    else if (G.preview) {
      const next = G.preview.ucis[G.preview.idx];
      if (next) arrows.push(Object.assign(uciSquares(next), { kind: 'plan' }));
    } else if (v.live && G.puzzle) {
      const pz = G.puzzle, it = pz.item;
      if (pz.state === 'ask' && pz.showBad) arrows.push(Object.assign(uciSquares(it.bad), { kind: 'danger' }));
      if ((pz.state === 'wrong' || pz.state === 'checking') && pz.tryUci) arrows.push(Object.assign(uciSquares(pz.tryUci), { kind: 'own' }));
      if (pz.state === 'solved') arrows.push(Object.assign(uciSquares(pz.tryUci), { kind: 'plan' }));
      if (pz.state === 'shown') arrows.push(Object.assign(uciSquares(it.best), { kind: 'plan' }));
      if (pz.hinted && (pz.state === 'ask' || pz.state === 'wrong')) marks.push({ sq: uciSquares(it.best).from, kind: 'plan' });
    } else if (v.live && G.trap) {
      const tr = G.trap, want = trapWanted(tr);
      if (['ask', 'wrong', 'fell'].includes(tr.state)) {
        if (tr.reveal && want) arrows.push(Object.assign(uciSquares(want), { kind: 'plan' }));
        else if (tr.state === 'fell') arrows.push(Object.assign(uciSquares(tr.item.tempting), { kind: 'danger' }));
        else if (tr.state === 'wrong' && tr.tryUci) arrows.push(Object.assign(uciSquares(tr.tryUci), { kind: 'own' }));
        // mit Tipp: Das Feld, auf dem der Köder liegt, bekommt einen roten Ring (der Tipp spricht ohnehin davon)
        if (tr.hinted && !tr.reveal && tr.item.type === 'avoid' && tr.state !== 'fell') marks.push({ sq: uciSquares(tr.item.tempting).to, kind: 'danger' });
      } else if (tr.state === 'checking' && tr.tryUci) arrows.push(Object.assign(uciSquares(tr.tryUci), { kind: 'own' }));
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
      if (G.endgame) {
        // Endspiel-Aufgabe: Der Gegner hat keine Spielstärke, er verteidigt sich nach exaktem Endspielwissen
        el.appendChild(h('span', { class: 'player-name', text: isUser ? t('Du', 'You') : 'Computer' }));
        el.appendChild(h('span', { class: 'player-sub', text: sideWord(side) }));
      } else if (G.imported) {
        // eingelesene Partie: Namen aus den Kopfzeilen (fremder Text – gekürzt und nur als Text)
        const name = importPlayer(G.headers, side, 22);
        el.appendChild(h('span', { class: 'player-name', text: isUser ? t('Du', 'You') : name || t('Gegner', 'Opponent') }));
        el.appendChild(h('span', { class: 'player-sub', text: sideWord(side) + (isUser && name ? ' · ' + name : '') }));
      } else {
        el.appendChild(h('span', { class: 'player-name', text: isUser ? t('Du', 'You') : 'Computer' }));
        el.appendChild(h('span', { class: 'player-sub', text: isUser ? sideWord(side) : t(`Stufe ${G.level} · ${LEVELS[G.level].name}`, `Level ${G.level} · ${LEVELS[G.level].name}`) }));
      }
      if (G.status !== 'over' && v.live) {
        if (!isUser && G.status === 'cpu') {
          el.appendChild(replyQuiz() ? h('span', { class: 'player-turn', text: t('wartet auf deinen Tipp', 'waiting for your guess') })
            : h('span', { class: 'player-turn thinking', text: t('überlegt', 'thinking') }));
        }
        if (isUser && G.status === 'user') el.appendChild(h('span', { class: 'player-turn', text: t('am Zug', 'to move') }));
      }
      // Endspiel-Aufgaben beginnen mit wenigen Figuren: Dort wäre „geschlagen“ irreführend
      if (G.endgame) continue;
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
    bar.classList.toggle('off', !S.evalbar || (!!T && !G.imported));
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
    $('btnUndo').disabled = G.endgame ? !egCanUndo() : (!canUndo || !!T);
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
        h('button', { type: 'button', class: 'btn btn-small btn-primary', 'data-act': 'preview-end', text: G.trap ? (G.trap.state === 'fell' ? t('Zurück zur Aufgabe', 'Back to the task') : t('Vorschau schließen', 'Close preview'))
            : G.study || G.imported ? t('Vorschau schließen', 'Close preview') : t('Zur Partie', 'Back to game'),
          onclick: () => { if (G.trap && G.trap.state === 'fell') { retryTrap(); focusPanel('Coach'); } else endPreview(); } })));
      strip.appendChild(moveButtons(p.base.length, sans, p.idx, (i) => { stopDemo(); p.idx = i; trackPreview(); render(); }, G.userSide));
      // Buchkommentar zum zuletzt gezeigten Zug (nicht in der Vorführung einer Falle: Dort erklärt die Karte des Coachs)
      if (isTrapDemo(p)) {
        if (p.idx >= p.ucis.length) strip.appendChild(h('p', { class: 'strip-text', text: t('Ende der Zugfolge. Die Erklärung steht in der Karte des Coachs.', 'End of the line. The explanation is in the coach card.') }));
      } else if (p.idx > 0 && G.book) {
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
      const label = G.view === 0 ? t('Ausgangsstellung', 'Starting position') : t('Rückblick: ', 'Review: ') + (G.endgame ? egMoveLabel(G, G.view - 1) : Coach.moveLabel(G.view - 1, G.sans[G.view - 1]));
      strip.appendChild(h('div', { class: 'strip-head' },
        h('span', { class: 'strip-title', text: label }),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', 'data-act': 'view-end', text: G.imported ? t('Zur Übersicht', 'Go to overview') : t('Zur aktuellen Stellung', 'Go to current position'), onclick: () => setView(null) })));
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
    // Begründung aus einer Berechnung, die nach einem Sprachwechsel nicht mehr vorliegt (etwa nach dem Neuladen): Sie bleibt
    // in ihrer Sprache, und die Karte sagt das dazu
    if (!quiet && !fb.pending && (fb.lang === 'de' || fb.lang === 'en') && fb.lang !== I18n.lang && Array.isArray(fb.text) && fb.text.length) {
      card.appendChild(h('p', { class: 'help', 'data-note': 'kept-lang', lang: I18n.lang, text: fb.lang === 'de'
        ? t('Diese Begründung wurde vor dem Sprachwechsel berechnet und bleibt auf Deutsch.', 'This explanation was calculated before the language switch and stays in German.')
        : t('Diese Begründung wurde vor dem Sprachwechsel berechnet und bleibt auf Englisch.', 'This explanation was calculated before the language switch and stays in English.') }));
    }
    if (fb.switched) {
      const from = switchName(fb.switched, 'from'), to = switchName(fb.switched, 'to');
      card.appendChild(switchNote(fb.switched.open
        ? t(`Damit verlässt du „${from}“. Der Zug passt zu mehreren Eröffnungen: Der Coach folgt vorerst der Theorie von „${to}“ und passt sich an, sobald klar ist, was du spielst.`,
          `With this move you leave “${from}”. The move fits several openings: For now the coach follows the theory of “${to}” and adapts as soon as it is clear what you are playing.`)
        : t(`Eröffnung erkannt: ${to}. Der Coach folgt ab jetzt dieser Eröffnung statt „${from}“.`,
          `Opening recognized: ${to}. From now on the coach follows this opening instead of “${from}”.`)));
    }
    // gehört der Zug zu einer bekannten Falle, nennt der Coach sie – erst jetzt, nach dem Zug
    for (const x of (G.trapsMet || []).filter((y) => y.ply === fb.ply)) { const note = trapMetNote(x, fb); if (note) card.appendChild(note); }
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
    // nur im Modus „Begleiten“: ein Wink, dass hier eine bekannte Falle lauert – ohne den Zug zu nennen
    if (S.coach === 'full' && !T && turn.ply === G.moves.length && trapsAt(G.pos).some((x) => x.type === 'avoid')) {
      card.appendChild(h('div', { class: 'alert', role: 'note', 'data-note': 'trap-warn' },
        h('p', { text: t('Achtung, hier gibt es eine bekannte Falle – prüfe deinen Zug genau.', 'Careful, there is a well-known trap here – check your move closely.') })));
    }
    const show = revealed();
    if (plan.source !== 'pending' && (S.coach !== 'errors' || G.hint > 0)) {
      // eine Chance geht dem allgemeinen Plan vor – sonst stünde hier „Entwicklung abschließen“ neben einem Figurengewinn
      if (turn.chance && turn.ply === G.moves.length && G.pos.side === G.userSide) {
        card.appendChild(h('p', { class: 'plan-first', 'data-note': 'chance-first', text: show && turn.chance.sanDe
          ? t(`Zuerst die Chance nutzen: ${turn.chance.sanDe}. Der allgemeine Plan kommt erst danach.`, `Take the chance first: ${turn.chance.sanDe}. The general plan comes after that.`)
          : t('Zuerst die Chance nutzen (siehe oben). Der allgemeine Plan kommt erst danach.', 'Take the chance first (see above). The general plan comes after that.') }));
      }
      card.appendChild(h('p', { text: plan.intro }));
    }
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
          h('div', { class: 'kicker', text: la.source === 'book' ? t('Blick voraus: so geht die Theorie weiter', 'Looking ahead: how theory continues') : t('Blick voraus: die berechnete Hauptvariante', 'Looking ahead: the calculated main line') }),
          h('div', { class: 'ahead-line', text: la.text }),
          h('button', { type: 'button', class: 'btn btn-small', text: t('Auf dem Brett durchspielen', 'Play through on the board'), onclick: () => startPreview(G.moves, la.ucis, t('Blick voraus', 'Looking ahead'), 1) }));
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
        h('div', { class: 'kicker', text: la.source === 'book' ? t('Blick voraus: so geht die Theorie weiter', 'Looking ahead: how theory continues') : t('Blick voraus: die berechnete Hauptvariante', 'Looking ahead: the calculated main line') }),
        h('div', { class: 'ahead-line', text: la.text }),
        h('button', { type: 'button', class: 'btn btn-small', text: t('Auf dem Brett durchspielen', 'Play through on the board'), onclick: () => startPreview(G.moves, la.ucis, t('Blick voraus', 'Looking ahead'), 1) })));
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
    const metTraps = trapsMetBlock();
    if (metTraps) card.appendChild(metTraps);
    const advice = adviceBlock();
    if (advice) card.appendChild(advice);
    // passt eine Lektion der Endspiel-Grundlagen zu dem, was am Ende auf dem Brett war?
    const egAdvice = egAdviceBlock();
    if (egAdvice) card.appendChild(egAdvice);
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
    const hadFocus = panel.contains(document.activeElement);
    // Fallen-Training: Wer mit der Tastatur durch die Zugfolge der Aufgabe blättert, bleibt auf dem angewählten Zug
    const lineAt = hadFocus ? Array.from(panel.querySelectorAll('#trapLine .mv')).indexOf(document.activeElement) : -1;
    panel.textContent = '';
    const len = G.moves.length;
    if (G.trap) {
      // die Karte bleibt auch beim Blättern durch die Zugfolge stehen
      const tr = G.trap, card = trapCard(), part = card.querySelector('#trapState');
      panel.appendChild(card);
      // nach einem Schritt (Zug, Tipp, Lösung) den veränderten Teil in den sichtbaren Bereich holen; sonst bleibt die Leseposition
      const key = [tr.item.id, tr.state, tr.step, tr.tryUci, tr.hinted, tr.reveal, tr.retry].join('|');
      if (key !== tr.drawn && !panel.hidden) {
        const first = !tr.drawn;
        tr.drawn = key;
        jumpScroll(panel, first || !part ? 0 : Math.max(0, part.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 10));
      } else jumpScroll(panel, Math.min(keepScroll, panel.scrollHeight));
      refocus(panel, focused);
      const lineBtn = lineAt >= 0 ? panel.querySelectorAll('#trapLine .mv')[lineAt] : null;
      if (lineBtn) lineBtn.focus({ preventScroll: true });
      if (hadFocus && !panel.contains(document.activeElement)) focusPanel('Coach');
      return;
    }
    if (G.endgame) {
      // die Karte bleibt auch beim Blättern durch die Zugfolge stehen; nach einem Schritt kommt der veränderte Teil in Sicht
      const E = G.endgame, card = egCard(), part = card.querySelector('#egState');
      panel.appendChild(card);
      const key = [E.stage, E.step, E.loading, E.error, len, E.busy, E.hint ? E.hint.level : 0, E.st ? E.st.state : ''].join('|');
      const scene = [E.stage === 'done' ? 'play' : E.stage, E.step].join('|');
      if (key !== E.drawn && !panel.hidden) {
        const first = scene !== E.scene || !part;
        E.drawn = key; E.scene = scene;
        jumpScroll(panel, first ? 0 : Math.max(0, part.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 10));
      } else jumpScroll(panel, Math.min(keepScroll, panel.scrollHeight));
      refocus(panel, focused);
      if (hadFocus && !panel.contains(document.activeElement)) focusPanel('Coach');
      return;
    }
    if (G.puzzle && !(G.view !== null && !G.preview)) { panel.appendChild(puzzleCard()); return; }
    if (G.study) { panel.appendChild(studyCard()); return; }
    // eingelesene Partie: Übersicht am Ende und am Anfang; während einer Vorschau bleiben die Karten des besprochenen Zugs stehen
    const back = G.imported && G.preview && Number.isInteger(G.preview.back) && G.preview.back > 0 ? G.preview.back : null;
    if (G.imported && back === null && (G.preview || G.view === null || G.view === 0)) {
      panel.appendChild(importCard());
      const lastUser = Math.max(-1, ...Object.keys(G.fb).map(Number));
      if (lastUser >= 0 && lastUser >= len - 2) panel.appendChild(feedbackCard(G.fb[lastUser], false));
      const tn = G.turns[len];
      if (tn && tn.reply) panel.appendChild(replyCard(tn));
      // beim ersten Zeigen und bei der Rückkehr aus einem Zug steht die Übersicht oben; sonst bleibt die Leseposition
      if (T && T.imp && T.imp.shown !== 'sum' && !panel.hidden) { T.imp.shown = 'sum'; jumpScroll(panel, 0); } else jumpScroll(panel, Math.min(keepScroll, panel.scrollHeight));
      refocus(panel, focused);
      if (hadFocus && !panel.contains(document.activeElement)) focusPanel('Coach');
      return;
    }
    if (G.imported && T && T.imp) T.imp.shown = 'ply';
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
    if ((G.view !== null && !G.preview) || back !== null) {
      const ply = back !== null ? back : G.view;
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
    if (G && G.endgame) { egHint(); return; }
    if (!G || G.status !== 'user') return;
    if (G.puzzle) { G.puzzle.hinted = true; G.view = null; G.preview = null; selectTab('Coach'); render(); return; }
    if (G.trap) { hintTrap(); return; }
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
    if (G.endgame) { egPlan(panel); return; }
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
    // Fallen dieser Eröffnung als Aufgaben (Freies Spiel: die ganze Sammlung)
    const traps = trapsOf(o.id);
    if (traps.length) {
      const n = traps.length, running = !!T && T.kind === 'trap' && !T.done;
      panel.appendChild(h('p', { class: 'plan-traps', id: 'planTraps', 'data-total': String(n) },
        o.id === 'frei' ? t(`${n} Fallen aus allen Eröffnungen – `, `${n} traps from all openings – `)
          : t(`${n} ${n === 1 ? 'Falle' : 'Fallen'} zu dieser Eröffnung – `, `${n} ${n === 1 ? 'trap' : 'traps'} for this opening – `),
        h('button', { type: 'button', class: 'linkbtn', 'data-act': 'plan-traps', text: running ? t('weiter üben', 'continue practicing') : t('üben', 'practice'),
          'aria-label': running ? t('Fallen-Training fortsetzen', 'Continue trap training') : t('Fallen dieser Eröffnung üben', 'Practice the traps of this opening'),
          onclick: () => { if (T && T.kind === 'trap' && !T.done) { selectTab('Coach'); focusPanel('Coach'); } else startTraps({ op: o.id }); } })));
    }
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
    if (G.endgame) { egMoves(panel); return; }
    const sum = gameSummary();
    panel.appendChild(h('div', { class: 'kicker', id: 'gameKicker', text: G.imported
      ? t('Eingelesene Partie · ', 'Imported game · ') + importPairing(G.headers, 22) + (G.book ? ' · ' + G.opening.name : '')
      : t(`Partie gegen Stufe ${G.level} · ${G.opening.name}`, `Game against level ${G.level} · ${G.opening.name}`) }));
    if (sum.moves) panel.appendChild(statsBlock(sum));
    // Eigene Partien (z. B. von Chess.com oder Lichess) einlesen: Der Einstieg steht hier bei der Mitschrift
    const importLine = () => h('div', { class: 'actions import-entry' },
      h('button', { type: 'button', class: 'btn btn-small', id: 'btnImportGame', text: t('Eigene Partie einlesen …', 'Import a game of your own…'), onclick: () => openImport() }));
    if (!G.moves.length) {
      panel.appendChild(h('p', { class: 'prose muted', text: t('Noch kein Zug gespielt. Hier entsteht die Mitschrift deiner Partie.', 'No move played yet. The record of your game will appear here.') }));
      panel.appendChild(importLine());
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
    // die Notation einer eingelesenen Partie hat der Lernende schon: dort gibt es nichts zu kopieren
    if (G.imported) { panel.appendChild(importLine()); return; }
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
      }),
      h('button', { type: 'button', class: 'btn btn-small', id: 'btnImportGame', text: t('Eigene Partie einlesen …', 'Import a game of your own…'), onclick: () => openImport() })));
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
    stopDemo();
    // Wechsel aus einer Endspiel-Lektion in ein anderes Training: Antworten, die noch unterwegs sind, gelten nicht mehr
    if (T && T.kind === 'endgame' && kind !== 'endgame') { egSeq++; oppEngine.cancelOwner(EG_OWNER); }
    if (!T) {
      // Endspiel-Lektion: Ein ruhender Rechenkern bleibt bestehen – in ihm liegen die schon erzeugten Endspieltabellen
      if (!(kind === 'endgame' && oppEngine.onlyOwner(EG_OWNER))) oppEngine.cancel();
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
    stopDemo();
    // Endspiel-Lektion: Antworten, die noch unterwegs sind, gelten nicht mehr; der Rechenkern wird für die Partie frei
    if (T.kind === 'endgame') { egSeq++; oppEngine.cancelOwner(EG_OWNER); }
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

  /** `ids`: genau diese Aufgaben (z. B. die gerade übernommenen Fehler einer eingelesenen Partie) statt der fälligen. */
  function startPuzzles(all, ids) {
    let items = SC.Profile.due(P, Date.now());
    if (ids) items = ids.map((id) => P.bank.find((b) => b.id === id)).filter(Boolean);
    else if (!items.length && all) items = P.bank.slice().sort((a, b) => a.ok - b.ok);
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

  // ---------- Fallen-Training ----------
  // Die Fallen stehen in traps.js (SC_TRAPS, geprüft mit tests/validate-traps.js), der Lernstand in P.traps (profile.js).
  // Eine Runde ist ein Training wie Fehlertraining und Übung: T.kind === 'trap', G.trap ist die laufende Aufgabe.
  // Texte der Fallen sind Paare { de, en } und werden erst beim Anzeigen gewählt; gemerkt werden nur Züge (UCI).

  const TRAPS = (Array.isArray(window.SC_TRAPS) ? window.SC_TRAPS : []).filter((x) => x && typeof x.id === 'string' && knownOpening(x.openingId) && Array.isArray(x.line)
    && (x.type === 'punish' ? Array.isArray(x.solution) && x.solution.length > 0 : x.type === 'avoid' && typeof x.tempting === 'string' && Array.isArray(x.refute) && Array.isArray(x.safe) && x.safe.length > 0));
  const trapById = (id) => TRAPS.find((x) => x.id === id) || null;
  /** Fallen einer Eröffnung; „Freies Spiel“ hat keine eigenen und bekommt alle. */
  const trapsOf = (opId) => (opId === 'frei' ? TRAPS.slice() : TRAPS.filter((x) => x.openingId === opId));
  /** Höchstzahl der Aufgaben in einer Runde. */
  const TRAP_ROUND = 8;
  /** Was in einer Partie mit einer Falle geschehen kann: hineingetappt, die Widerlegung gefunden, ausgewichen. */
  const TRAP_MET = ['fell', 'found', 'avoided'];
  const trapSolved = (x) => SC.Profile.trapSolved(P, x.id);

  /** Zug in der Schreibweise der eingestellten Sprache; `moves`: Zugfolge bis zur Stellung, in der er gespielt wird. */
  function sanAfter(moves, uci) {
    try { const pos = C.replay(C.START_FEN, moves), m = pos.moveFromUci(uci); return m ? C.sanDe(pos.san(m)) : ''; } catch (err) { return ''; }
  }
  /** Zugfolge als Text („4. Sxe5 Dg5 5. Sxf7“), beginnend nach `moves`. */
  function lineAfter(moves, ucis) {
    try { return Coach.lineText(moves.length, Coach.sansOfLine(C.replay(C.START_FEN, moves), ucis)); } catch (err) { return ''; }
  }

  /**
   * Reihenfolge einer Runde: zuerst die Fallen, die noch nie auf Anhieb gelöst wurden (leichte zuerst), danach die
   * fälligen Wiederholungen (die am längsten fällige zuerst).
   */
  function trapQueue(list, now) {
    const open = list.filter((x) => !trapSolved(x)).sort((a, b) => a.level - b.level);
    const again = list.filter((x) => trapSolved(x) && SC.Profile.trapIsDue(P, x.id, now))
      .sort((a, b) => SC.Profile.trapEntry(P, a.id).due - SC.Profile.trapEntry(P, b.id).due);
    return open.concat(again);
  }
  /** Alle Fallen, die jetzt zur Wiederholung anstehen – über alle Eröffnungen beider Farben. */
  function trapsDue(now) {
    return TRAPS.filter((x) => SC.Profile.trapIsDue(P, x.id, now))
      .sort((a, b) => (SC.Profile.trapEntry(P, a.id).ok - SC.Profile.trapEntry(P, b.id).ok) || (SC.Profile.trapEntry(P, a.id).due - SC.Profile.trapEntry(P, b.id).due));
  }

  /**
   * Startet eine Runde. `what`: { op } = Fallen einer Eröffnung ('frei': alle), { due: true } = alle fälligen,
   * { ids } = bestimmte Fallen. Ist für eine Eröffnung nichts offen und nichts fällig, werden alle wiederholt.
   */
  function startTraps(what) {
    const now = Date.now();
    let list;
    if (what.ids) list = what.ids.map(trapById).filter(Boolean);
    else if (what.due) list = trapsDue(now);
    else {
      const all = trapsOf(what.op);
      list = trapQueue(all, now);
      if (!list.length) list = all.slice().sort((a, b) => a.level - b.level);
    }
    if (!list.length) return;
    stopDemo();
    enterTraining('trap', { queue: list.slice(0, TRAP_ROUND).map((x) => x.id), idx: 0, clean: 0, done: false, scope: what.ids ? 'ids' : what.due ? 'due' : 'op', op: what.ids || what.due ? '' : what.op });
    loadTrap();
    focusPanel('Coach');
  }

  function loadTrap() {
    stopDemo();
    while (T.idx < T.queue.length) {
      const item = trapById(T.queue[T.idx]);
      if (item) {
        try {
          const side = item.side === 'b' ? C.BLACK : C.WHITE;
          const g = sessionGame(item.line, openingById(item.openingId), side, {
            trap: {
              item, base: item.line.length, state: 'ask', step: 0, tries: 0, wrong: 0, hinted: false, reveal: false, retry: false,
              graded: false, first: false, outcome: '', tryUci: '', judge: null, fb: null, fbLang: '', alt: false, pathDone: [], drawn: '',
            },
          });
          const wanted = item.type === 'punish' ? [item.solution[0]] : [item.tempting].concat(item.safe);
          if (g.pos.side !== side || g.pos.result() || !wanted.every((u) => g.pos.moveFromUci(u))) throw new Error('Falle passt nicht');
          G = g;
          board.setFlipped(side === C.BLACK);
          selectTab('Coach'); render();
          $('announce').textContent = t(`Falle ${T.idx + 1} von ${T.queue.length}: ${loc(item.name)}. ${loc(item.ask)}`, `Trap ${T.idx + 1} of ${T.queue.length}: ${loc(item.name)}. ${loc(item.ask)}`);
          return;
        } catch (err) { /* fehlerhafte Falle: überspringen */ }
      }
      T.idx++;
    }
    T.done = true;
    if (G.trap) { G.trap.state = 'done'; G.status = 'idle'; G.view = null; G.preview = null; render(); } else leaveTraining();
  }

  function nextTrap() {
    if (!T || T.kind !== 'trap') return;
    T.idx++;
    loadTrap();
    focusPanel('Coach');
  }

  /**
   * Trägt das Ergebnis der Aufgabe ein – genau einmal: beim ersten Fehlversuch, beim Zeigen der Lösung oder beim Lösen.
   * „Auf Anhieb“ heißt: kein Fehlversuch, kein Tipp, keine gezeigte Lösung. Damit kann eine Stufe des Lernpfads geschafft sein.
   */
  function gradeTrap(first) {
    const tr = G.trap;
    if (tr.graded) return;
    tr.graded = true; tr.first = !!first;
    tr.pathDone = pathUpdate(tr.item.openingId, () => { tr.outcome = SC.Profile.trapResult(P, tr.item.id, !!first, Date.now()); });
    if (first) T.clean++;
    save();
  }

  /** Dein Zug in einer Fallen-Aufgabe. */
  function trapMove(m) {
    const tr = G.trap, it = tr.item, uci = G.pos.uci(m);
    if (!['ask', 'wrong', 'fell'].includes(tr.state)) { renderBoard(false); return; }
    tr.tryUci = uci; tr.judge = null; tr.fb = null;
    if (it.type === 'punish') {
      if (uci === it.solution[tr.step]) trapAdvance(m); else trapWrong(true);
    } else if (uci === it.tempting) trapFell();
    else if (it.safe.includes(uci)) { pushMove(m); trapSolve(false); } else trapJudge(m);
  }

  /** Ein Fehlversuch. `counts`: Er ist belegt (durch die Daten der Falle oder die Berechnung des Coachs). */
  function trapWrong(counts) {
    const tr = G.trap;
    tr.state = 'wrong'; G.status = 'user';
    if (counts) { tr.tries++; tr.wrong++; gradeTrap(false); }
    sound('bad');
    $('announce').textContent = trapWrongText(G) + ' ' + t('Versuch es noch einmal.', 'Try again.');
    render();
  }

  /**
   * Der eine Satz zu einem Fehlversuch – für Karte und Ansage. Behauptet wird nur, was belegt ist: Bei einer Falle zum
   * Bestrafen ist der Zug schlicht nicht der gesuchte; bei „nicht hereinfallen“ zählt das Urteil der Berechnung, und ohne
   * ihr Ergebnis bleibt der Satz neutral.
   */
  function trapWrongText(g) {
    const tr = g.trap, tried = sanAfter(g.moves, tr.tryUci);
    if (tr.item.type === 'punish') return t(`${tried} ist nicht der gesuchte Zug.`, `${tried} is not the move we are looking for.`);
    const fb = trapFeedback(g);
    if (!fb || !tr.judge || !tr.judge.rated) return t(`${tried} kann ich gerade nicht beurteilen.`, `I cannot judge ${tried} right now.`);
    return fb.quality === 'inacc'
      ? t(`${tried} ist nicht der Zug, auf den die Falle wartet – aber ungenau.`, `${tried} is not the move the trap is waiting for – but it is inaccurate.`)
      : t(`${tried} ist nicht der Zug, auf den die Falle wartet – aber ein anderer Fehler.`, `${tried} is not the move the trap is waiting for – but it is a different mistake.`);
  }

  /** Richtiger Zug in einer Falle zum Bestrafen: Er wird gespielt, der Gegner antwortet, und es geht weiter bis zum Ende der Lösung. */
  function trapAdvance(m) {
    const tr = G.trap, it = tr.item, game = G;
    const san = C.sanDe(G.pos.san(m));
    pushMove(m);
    tr.step++; tr.tries = 0; tr.reveal = false; tr.tryUci = '';
    if (tr.step >= it.solution.length) { trapSolve(false); return; }
    tr.state = 'reply'; G.status = 'cpu';
    $('announce').textContent = t(`Richtig: ${san}.`, `Correct: ${san}.`);
    render();
    delay(700).then(() => {
      if (G !== game || game.trap !== tr || tr.state !== 'reply') return;
      const reply = game.pos.moveFromUci(it.solution[tr.step]);
      if (!reply) { trapSolve(false); return; }
      const rs = C.sanDe(game.pos.san(reply));
      pushMove(reply);
      tr.step++;
      if (tr.step >= it.solution.length) { trapSolve(false); return; }
      tr.state = 'ask'; game.status = 'user';
      $('announce').textContent = t(`${sideWord(game.userSide ^ 1)} antwortet ${rs}. Wie geht es weiter?`, `${sideWord(game.userSide ^ 1)} replies ${rs}. How do you continue?`);
      render();
    });
  }

  /** Die Aufgabe ist gelöst. `alt`: mit einem anderen guten Zug als denen, die die Falle nennt (vom Coach berechnet). */
  function trapSolve(alt) {
    const tr = G.trap;
    tr.state = 'solved'; tr.alt = !!alt; G.status = 'idle'; tr.reveal = false;
    gradeTrap(tr.wrong === 0 && !tr.hinted);
    sound('good');
    const op = tr.item.openingId;
    $('announce').textContent = (tr.first ? t('Richtig – auf Anhieb gelöst.', 'Correct – solved on the first try.') : t('Richtig.', 'Correct.'))
      + ' ' + loc(tr.item.explain) + (tr.pathDone.length ? ' ' + pathDoneText(op, tr.pathDone) : '');
    render();
  }

  /** Du hast den verlockenden Zug gespielt: Das Brett zeigt Zug für Zug, wie er widerlegt wird; danach geht es zurück zur Aufgabe. */
  function trapFell() {
    const tr = G.trap, it = tr.item;
    tr.state = 'fell'; G.status = 'user'; tr.tries++; tr.wrong++; tr.retry = true;
    gradeTrap(false);
    sound('bad');
    $('announce').textContent = t(`${sanAfter(G.moves, it.tempting)} ist genau der Zug, auf den die Falle wartet. Die Widerlegung: ${lineAfter(G.moves, [it.tempting].concat(it.refute))}. ${loc(it.explain)}`,
      `${sanAfter(G.moves, it.tempting)} is exactly the move the trap is waiting for. The refutation: ${lineAfter(G.moves, [it.tempting].concat(it.refute))}. ${loc(it.explain)}`);
    startDemo('refute');
  }

  /** Zurück zur Aufgabe nach der gezeigten Widerlegung. */
  function retryTrap() {
    const tr = G.trap;
    if (!tr || tr.state !== 'fell') return;
    stopDemo();
    tr.state = 'ask'; tr.tryUci = ''; G.status = 'user'; G.preview = null; G.view = null;
    render();
    $('announce').textContent = t('Zurück zur Aufgabe. ', 'Back to the task. ') + loc(tr.item.ask);
  }

  /**
   * Ein Zug, den die Falle weder als verlockend noch als richtig nennt: Der Coach rechnet ihn nach wie im Fehlertraining.
   * Ein Buchzug oder ein guter Zug gilt als gelöst („auch gut“), alles andere als Fehlversuch mit dem Urteil des Coachs.
   * Ohne Ergebnis der Berechnung wird nichts behauptet und nichts gewertet.
   */
  function trapJudge(m) {
    const tr = G.trap, game = G, ply = G.moves.length, uci = G.pos.uci(m);
    tr.state = 'checking'; G.status = 'idle';
    render();
    (async () => {
      const current = () => G === game && game.trap === tr && tr.state === 'checking' && tr.tryUci === uci;
      const inBook = !!(game.book && game.book.find(game.pos, uci));
      const an = await requestAnalysis(ply);
      if (!current()) return;
      let played = an && an.lines ? an.lines.find((l) => l.move === uci) : null;
      if (an && !played) played = await coachEngine.request('evalMove', { start: game.start, moves: game.moves.slice(), move: uci, timeMs: 450, minDepth: ANALYSIS_DEPTH, maxMs: 4000 }).catch(() => null);
      if (!current()) return;
      tr.judge = { uci, an: an || null, played: played || null, inBook, rated: inBook || !!played };
      const fb = trapFeedback(game);
      if (tr.judge.rated && fb && ['book', 'best', 'good'].includes(fb.quality)) {
        const mv = game.pos.moveFromUci(uci);
        if (mv) pushMove(mv);
        trapSolve(true);
      } else trapWrong(tr.judge.rated && !!fb);
    })();
  }

  /**
   * Urteil des Coachs über den nachgerechneten Zug, in der gerade eingestellten Sprache: Es wird aus der gemerkten
   * Berechnung neu gefasst, wenn die Sprache gewechselt hat.
   */
  function trapFeedback(g) {
    const tr = g.trap, j = tr && tr.judge;
    if (!j) return null;
    if (!tr.fb || tr.fbLang !== I18n.lang) {
      try {
        const pos = C.replay(g.start, g.moves.slice(0, tr.base)), mv = pos.moveFromUci(j.uci);
        const entry = j.inBook && g.book ? g.book.find(pos, j.uci) : null;
        tr.fb = mv ? Coach.judgeMove({ pos, move: mv, entry, bookEntries: [], analysis: j.an, played: j.played, userSide: g.userSide, ply: tr.base, opening: g.opening, proposal: true }) : null;
      } catch (err) { tr.fb = null; }
      tr.fbLang = I18n.lang;
    }
    return tr.fb;
  }

  function hintTrap() {
    const tr = G.trap;
    if (!tr || !['ask', 'wrong', 'fell'].includes(tr.state)) return;
    tr.hinted = true;
    G.view = null;
    selectTab('Coach');
    render();
    $('announce').textContent = t('Tipp: ', 'Hint: ') + loc(tr.item.hint);
  }

  /** Nach zwei Fehlversuchen bietet der Coach den Zug an: Er erscheint als Pfeil und wird von dir selbst gespielt. */
  function revealTrapMove() {
    const tr = G.trap;
    if (!tr || !['ask', 'wrong', 'fell'].includes(tr.state)) return;
    stopDemo();
    gradeTrap(false);
    tr.reveal = true; tr.state = 'ask'; tr.tryUci = ''; G.status = 'user'; G.view = null; G.preview = null;
    render();
    const want = trapWanted(tr);
    $('announce').textContent = t(`Der Zug ist ${sanAfter(G.moves, want)}. Spiele ihn auf dem Brett.`, `The move is ${sanAfter(G.moves, want)}. Play it on the board.`);
  }

  /** Der Zug, den die Aufgabe gerade verlangt (bei „nicht hereinfallen“: die Empfehlung des Coachs). */
  const trapWanted = (tr) => (tr.item.type === 'punish' ? tr.item.solution[tr.step] : tr.item.safe[0]);

  function showTrapSolution() {
    const tr = G.trap;
    if (!tr || !['ask', 'wrong', 'fell'].includes(tr.state)) return;
    gradeTrap(false);
    tr.state = 'shown'; tr.tryUci = ''; tr.reveal = false; G.status = 'idle'; G.view = null;
    $('announce').textContent = t('Die Lösung: ', 'The solution: ') + lineAfter(G.moves, trapDemo(G, 'solution').ucis) + '. ' + loc(tr.item.explain);
    startDemo('solution');
  }

  // ----- Vorführen auf dem Brett: Widerlegung und Lösung laufen als Vorschau, Zug für Zug -----

  /** Was eine Vorführung zeigt: { base: Zugfolge bis zum Start, ucis: die gezeigten Züge }. */
  function trapDemo(g, kind) {
    const tr = g.trap, it = tr.item;
    if (kind === 'refute') return { base: g.moves.slice(0, tr.base), ucis: [it.tempting].concat(it.refute) };
    return { base: g.moves.slice(), ucis: it.type === 'punish' ? it.solution.slice(tr.step) : [it.safe[0]] };
  }
  const trapDemoTitle = (kind) => (kind === 'refute' ? t('Die Widerlegung', 'The refutation') : t('Die Lösung', 'The solution'));
  const isTrapDemo = (pv) => !!pv && (pv.kind === 'trap-refute' || pv.kind === 'trap-solution');

  let demoTimer = 0;
  function stopDemo() { clearTimeout(demoTimer); demoTimer = 0; }

  /** Legt die Vorführung als Vorschau aufs Brett (erster Zug schon gespielt) und lässt sie von selbst weiterlaufen. */
  function startDemo(kind) {
    if (!G || !G.trap) return;
    const d = trapDemo(G, kind);
    if (!d.ucis.length) { render(); return; }
    startPreview(d.base, d.ucis, trapDemoTitle(kind), 1, 'trap-' + kind);
    runDemo();
  }

  /**
   * Spielt die Vorführung im Takt weiter. Wer selbst blättert, hält sie an. Neu gezeichnet werden nur Brett und Leiste:
   * Die Karte des Coachs bleibt stehen, damit Fokus und Leseposition erhalten bleiben.
   */
  function runDemo() {
    stopDemo();
    const pv = G && G.preview;
    if (!isTrapDemo(pv) || pv.idx >= pv.ucis.length) return;
    demoTimer = setTimeout(() => {
      demoTimer = 0;
      if (!G || G.preview !== pv || pv.idx >= pv.ucis.length) return;
      pv.idx++;
      const strip = $('strip'), at = Array.from(strip.querySelectorAll('button')).indexOf(document.activeElement);
      renderBoard(true); renderPlayers(); renderControls(); renderStrip();
      if (at >= 0) { const b = strip.querySelectorAll('button')[at]; if (b && !b.disabled) b.focus({ preventScroll: true }); else focusPanel('Coach'); }
      const pos = shown().pos;
      sound(pos.inCheck() ? 'check' : 'move');
      runDemo();
    }, 1100);
  }

  // ----- Anzeige -----

  /** Karte der Fallen-Aufgabe im Coach-Reiter. */
  /**
   * „Worum es geht“: der Rahmen über der Aufgabe. Er sagt, wer hier wem eine Falle stellt und was zu tun ist –
   * ohne den Zug zu verraten. (Rückmeldung eines Lernenden: Sonst bleibt unklar, was die Falle überhaupt ist.)
   */
  function trapBrief(it) {
    const opp = sideWord(G.userSide ^ 1);
    let what, task;
    if (it.type === 'punish') {
      const own = (it.solution.length + 1) / 2;
      what = [h('b', { text: t(`${opp} ist in eine Falle gegangen. `, `${opp} has walked into a trap. `) }),
        t(`Der letzte Zug ${lineAfter(it.line.slice(0, -1), it.line.slice(-1))} war ein Fehler.`, `The last move ${lineAfter(it.line.slice(0, -1), it.line.slice(-1))} was a mistake.`)];
      task = own === 1 ? t('Finde den Zug, der den Fehler bestraft.', 'Find the move that punishes the mistake.')
        : t(`Finde die Zugfolge, die den Fehler bestraft – ${own} Züge von dir, einer nach dem anderen.`, `Find the sequence that punishes the mistake – ${own} moves of yours, one at a time.`);
    } else {
      what = [h('b', { text: t(`${opp} stellt dir eine Falle. `, `${opp} is setting a trap for you. `) }),
        t('In dieser Stellung sieht ein Zug verlockend aus, verliert aber.', 'In this position one move looks tempting but loses.')];
      task = t('Finde einen guten Zug – und lass den Köder liegen.', 'Find a good move – and leave the bait alone.');
    }
    return h('div', { class: 'trap-brief', id: 'trapBrief', 'data-type': it.type },
      h('div', { class: 'kicker', text: t('Worum es geht', 'What this is about') }),
      h('p', { id: 'trapWhat' }, ...what),
      h('p', { id: 'trapTask' }, h('b', { text: t('Deine Aufgabe: ', 'Your task: ') }), task));
  }

  /**
   * „Die Falle auf einen Blick“: nach der Aufgabe das Muster in festen Zeilen – Köder bzw. Fehler, Strafe,
   * Erkennungszeichen und Merksatz. `rows` wählt die Zeilen, die an dieser Stelle nicht schon darüber stehen.
   */
  function trapGist(it, rows) {
    const dl = h('dl', { class: 'trap-gist', id: 'trapGist' });
    const row = (key, label, text) => { if (rows.includes(key) && text) dl.appendChild(h('div', { class: 'gist-row', 'data-row': key }, h('dt', { text: label }), h('dd', { text }))); };
    if (it.type === 'avoid') {
      row('bait', t('Der Köder', 'The bait'), lineAfter(it.line, [it.tempting]) + t(' – sieht gut aus, verliert aber.', ' – looks good but loses.'));
      row('punish', t('Die Strafe', 'The punishment'), lineAfter(it.line.concat([it.tempting]), it.refute) + '.');
    } else {
      row('mistake', t('Der Fehler', 'The mistake'), lineAfter(it.line.slice(0, -1), it.line.slice(-1)) + '.');
    }
    row('sign', t('Woran du die Falle erkennst', 'How to recognise the trap'), it.sign ? loc(it.sign) : '');
    row('rule', t('Merke', 'Remember'), it.rule ? loc(it.rule) : '');
    if (!dl.children.length) return null;
    return h('div', { class: 'trap-gist-box' }, h('div', { class: 'kicker', text: t('Die Falle auf einen Blick', 'The trap at a glance') }), dl);
  }

  function trapCard() {
    const tr = G.trap, it = tr.item, n = T.queue.length, last = T.idx + 1 >= n;
    const op = it.openingId, opp = sideWord(G.userSide ^ 1);
    const stop = h('button', { type: 'button', class: 'btn btn-small btn-quiet', 'data-act': 'train-stop', 'data-fk': 'trapStop', text: t('Zurück zur Partie', 'Back to the game'), onclick: leaveTraining });
    if (tr.state === 'done') {
      const now = Date.now(), all = T.scope === 'op' ? trapsOf(T.op) : [];
      const open = T.scope === 'op' ? trapQueue(all, now).length : trapsDue(now).length;
      const hint = T.scope === 'op' && knownOpening(T.op) ? pathHint(T.op, 'trap') : null;
      const card = h('section', { class: 'card', id: 'trapCard', 'data-state': 'done' },
        h('div', { class: 'kicker kicker-coach', text: t('Fallen-Training', 'Trap training') }),
        h('h2', { class: 'h2', text: t('Runde geschafft', 'Round complete') }),
        h('p', { id: 'trapScore', 'data-clean': String(T.clean), 'data-total': String(n),
          text: t(`${T.clean} von ${n} ${n === 1 ? 'Falle' : 'Fallen'} hast du auf Anhieb gelöst.`, `You solved ${T.clean} of ${n} ${n === 1 ? 'trap' : 'traps'} on the first try.`)
            + (T.scope === 'op' && all.length ? ' ' + t(`Von den ${all.length} Fallen ${T.op === 'frei' ? 'der Sammlung' : 'dieser Eröffnung'} sind damit ${all.filter(trapSolved).length} auf Anhieb gelöst.`,
              `That makes ${all.filter(trapSolved).length} of the ${all.length} traps ${T.op === 'frei' ? 'in the collection' : 'of this opening'} solved on the first try.`) : '') }),
        h('p', { class: 'help', text: t('Auf Anhieb gelöste Fallen kommen nach einem, vier und zwölf Tagen wieder; nach vier Lösungen in Folge gelten sie als gelernt. Alles andere steht gleich wieder an.',
          'Traps solved on the first try come back after one, four and twelve days; after four solutions in a row they count as learned. Everything else is due again right away.') }));
      if (hint) card.appendChild(hint);
      card.appendChild(h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn' + (hint && hint.querySelector('[data-act="path-next"]') ? '' : ' btn-primary'), 'data-act': 'train-back', 'data-fk': 'trapStop', text: t('Zurück zur Partie', 'Back to the game'), onclick: leaveTraining }),
        open ? h('button', { type: 'button', class: 'btn', 'data-act': 'trap-more', 'data-fk': 'trapMore', text: t('Weitere Fallen', 'More traps'), onclick: () => startTraps(T.scope === 'op' ? { op: T.op } : { due: true }) }) : null));
      return card;
    }

    const kindText = it.type === 'punish' ? t('Fehler bestrafen', 'Punish the mistake') : t('Nicht hereinfallen', 'Do not fall for it');
    const card = h('section', { class: 'card proposal trap', id: 'trapCard', 'data-state': tr.state, 'data-trap': it.id, 'data-type': it.type, 'data-step': String(tr.step) },
      h('div', { class: 'kicker kicker-coach', text: t(`Fallen-Training · Aufgabe ${T.idx + 1} von ${n}`, `Trap training · Exercise ${T.idx + 1} of ${n}`) }),
      h('h2', { class: 'h2', id: 'trapName', text: loc(it.name) }),
      h('div', { class: 'taglist' },
        h('span', { class: 'tag', text: openingById(op).name }), h('span', { class: 'tag', text: kindText }), h('span', { class: 'tag', text: difficulty(it.level) })));
    // die Zugfolge bis zur Aufgabe (und was danach gespielt wurde) zum Nachspielen: Antippen zeigt die Stellung
    const line = h('div', { class: 'trap-line', id: 'trapLine' },
      h('div', { class: 'kicker', text: t('So entsteht die Stellung', 'How the position arises') }),
      moveButtons(0, G.sans, G.preview ? -1 : (G.view === null ? G.moves.length : G.view), (i) => { stopDemo(); setView(i); }, G.userSide));

    // der Teil, der sich mit jedem Schritt ändert: Er wird nach einem Zug in den sichtbaren Bereich geholt
    const part = h('div', { class: 'trap-state', id: 'trapState' });
    card.appendChild(part);
    const add = (el) => { part.appendChild(el); return el; };
    const acts = h('div', { class: 'actions' });
    const btn = (act, cls, text, onclick, extra) => h('button', Object.assign({ type: 'button', class: 'btn btn-small' + (cls ? ' ' + cls : ''), 'data-act': act, 'data-fk': act, text, onclick }, extra));
    const tip = btn('trap-hint', 'btn-coach', t('Tipp', 'Hint'), hintTrap, { disabled: tr.hinted });
    const solve = btn('trap-solution', '', t('Lösung zeigen', 'Show solution'), showTrapSolution);
    const skip = btn('trap-next', '', last ? t('Überspringen und Runde abschließen', 'Skip and finish the round') : t('Überspringen', 'Skip'), nextTrap);
    const next = btn('trap-next', 'btn-primary', last ? t('Runde abschließen', 'Finish round') : t('Nächste Falle', 'Next trap'), nextTrap);
    const hintText = () => h('p', { class: 'trap-hint', id: 'trapHint' }, h('b', { text: t('Tipp: ', 'Hint: ') }), loc(it.hint));
    const refuteBtn = () => btn('trap-refute', '', t(`Widerlegung von ${sanAfter(it.line, it.tempting)} zeigen`, `Show the refutation of ${sanAfter(it.line, it.tempting)}`), () => startDemo('refute'));
    const tried = tr.tryUci ? sanAfter(G.moves, tr.tryUci) : '';
    const open = ['ask', 'wrong', 'fell'].includes(tr.state);
    // ab dem zweiten Fehlversuch an derselben Stelle bietet der Coach den Zug an
    const offer = open && !tr.reveal && tr.tries >= 2 ? btn('trap-reveal', 'btn-coach', t('Zug zeigen', 'Show the move'), revealTrapMove) : null;

    if (tr.state === 'ask') {
      if (tr.reveal) {
        card.classList.add('proposal-alt');
        add(h('p', { class: 'verdict', text: t(`Der Zug ist ${sanAfter(G.moves, trapWanted(tr))}.`, `The move is ${sanAfter(G.moves, trapWanted(tr))}.`) }));
        add(h('p', { class: 'ask', text: t('Spiele ihn auf dem Brett, damit er sich einprägt.', 'Play it on the board so that it sticks.') }));
      } else if (it.type === 'punish' && tr.step > 0) {
        card.classList.add('proposal-confirm');
        add(h('p', { class: 'verdict', text: t(`Richtig: ${G.sans[G.sans.length - 2]}.`, `Correct: ${G.sans[G.sans.length - 2]}.`) }));
        add(h('p', { class: 'ask', text: t(`${opp} hat ${G.sans[G.sans.length - 1]} geantwortet. Wie geht es weiter?`, `${opp} has replied ${G.sans[G.sans.length - 1]}. How do you continue?`) }));
      } else {
        add(trapBrief(it));
        add(h('p', { class: 'ask', id: 'trapAsk', text: loc(it.ask) }));
        add(h('p', { text: tr.retry ? t(`Zweiter Anlauf: Du spielst ${sideWord(G.userSide)}. Zieh auf dem Brett.`, `Second attempt: You are ${sideWord(G.userSide)}. Make your move on the board.`)
          : t(`Du spielst ${sideWord(G.userSide)} und bist am Zug. Zieh auf dem Brett.`, `You are ${sideWord(G.userSide)}, and it is your move. Make it on the board.`) }));
      }
      if (tr.hinted) add(hintText());
      acts.appendChild(tip); if (offer) acts.appendChild(offer); acts.appendChild(solve); acts.appendChild(skip);
    } else if (tr.state === 'checking') {
      add(h('p', { class: 'muted thinking', text: t(`Ich prüfe ${tried}`, `I am checking ${tried}`) }));
      acts.appendChild(skip);
    } else if (tr.state === 'reply') {
      card.classList.add('proposal-confirm');
      add(h('p', { class: 'verdict', text: t(`Richtig: ${G.sans[G.sans.length - 1]}.`, `Correct: ${G.sans[G.sans.length - 1]}.`) }));
      add(h('p', { class: 'muted thinking', text: t(`${opp} antwortet`, `${opp} is replying`) }));
    } else if (tr.state === 'wrong') {
      card.classList.add('proposal-warn');
      const fb = it.type === 'avoid' ? trapFeedback(G) : null;
      add(h('p', { class: 'verdict', text: trapWrongText(G) }));
      if (it.type === 'punish') {
        // nichts weiter: Der Zug ist nicht der gesuchte, mehr ist nicht belegt
      } else if (!fb || !tr.judge || !tr.judge.rated) {
        // ohne Ergebnis der Berechnung wird nichts über den Zug behauptet
        card.classList.remove('proposal-warn');
        add(h('p', { text: t('Die Falle nennt diesen Zug nicht, und die Berechnung hat kein Ergebnis geliefert. Der Versuch zählt nicht.', 'The trap does not mention this move, and the calculation did not return a result. The attempt does not count.') }));
      } else {
        const temptSan = sanAfter(it.line, it.tempting);
        // Sätze, die den besseren Zug oder einen der richtigen Züge der Falle nennen, würden die Lösung verraten
        const give = it.safe.map((u) => sanAfter(it.line, u)).filter(Boolean);
        paragraphs(fb.text.filter((text) => text !== fb.betterText && !SOLUTION_GIVEAWAY.test(text) && !give.some((san) => text.includes(san)))).forEach((p) => add(p));
        add(h('p', { class: 'help', text: t(`Der Kernpunkt der Aufgabe: ${temptSan} nicht zu spielen. Gesucht ist ein Zug, der auch sonst gut ist.`, `The key point of the exercise: not to play ${temptSan}. We are looking for a move that is good in every other respect as well.`) }));
        if (fb.refutation) {
          acts.appendChild(btn('trap-why', '', t('Widerlegung zeigen', 'Show refutation'),
            () => startPreview(G.moves.concat([tr.tryUci]), [fb.refutation.uci], t('Die Antwort auf ', 'The reply to ') + sanAfter(G.moves, tr.tryUci), 0)));
        }
      }
      add(h('p', { class: 'ask', text: t('Versuch es noch einmal.', 'Try again.') }));
      if (tr.hinted) add(hintText());
      acts.appendChild(tip); if (offer) acts.appendChild(offer); acts.appendChild(solve); acts.appendChild(skip);
    } else if (tr.state === 'fell') {
      card.classList.add('proposal-warn');
      const temptSan = sanAfter(it.line, it.tempting);
      add(h('p', { class: 'verdict', text: t(`${temptSan} ist genau der Zug, auf den die Falle wartet.`, `${temptSan} is exactly the move the trap is waiting for.`) }));
      add(h('p', { id: 'trapRefute' }, t('Das Brett zeigt die Widerlegung: ', 'The board shows the refutation: '), h('b', { text: lineAfter(it.line, [it.tempting].concat(it.refute)) }), '.'));
      add(h('p', { id: 'trapExplain', text: loc(it.explain) }));
      { const gist = trapGist(it, ['sign', 'rule']); if (gist) add(gist); }
      add(h('p', { class: 'ask', text: t('Danach geht es zurück zur Aufgabe: Welchen Zug spielst du stattdessen?', 'After that it goes back to the task: Which move do you play instead?') }));
      if (tr.hinted) add(hintText());
      acts.appendChild(btn('trap-retry', 'btn-primary', t('Noch einmal versuchen', 'Try again'), () => { retryTrap(); focusPanel('Coach'); }));
      acts.appendChild(btn('trap-refute', '', t('Widerlegung noch einmal zeigen', 'Show the refutation again'), () => startDemo('refute')));
      if (offer) acts.appendChild(offer);
      acts.appendChild(solve); acts.appendChild(skip);
    } else {
      const solved = tr.state === 'solved';
      card.classList.add(solved ? 'proposal-confirm' : 'proposal-alt');
      const others = it.type === 'avoid' ? it.safe.filter((u) => u !== (solved ? G.moves[tr.base] : it.safe[0])).map((u) => sanAfter(it.line, u)).filter(Boolean) : [];
      if (!solved) {
        const d = trapDemo(G, 'solution');
        add(h('p', { class: 'verdict', text: t('Die Lösung: ', 'The solution: ') + lineAfter(d.base, d.ucis) + '.' }));
      } else if (it.type === 'punish') {
        add(h('p', { class: 'verdict', text: t('Richtig – ', 'Correct – ') + lineAfter(it.line, it.solution) + '.' }));
      } else if (tr.alt) {
        add(h('p', { class: 'verdict', text: t(`Auch gut: ${G.sans[tr.base]}.`, `Good as well: ${G.sans[tr.base]}.`) }));
        add(h('p', { text: t(`Der Kernpunkt war, ${sanAfter(it.line, it.tempting)} nicht zu spielen. Die Falle selbst empfiehlt ${sanAfter(it.line, it.safe[0])}.`,
          `The key point was not to play ${sanAfter(it.line, it.tempting)}. The trap itself recommends ${sanAfter(it.line, it.safe[0])}.`) }));
      } else {
        add(h('p', { class: 'verdict', text: t(`Richtig – ${G.sans[tr.base]}.`, `Correct – ${G.sans[tr.base]}.`) }));
      }
      add(h('p', { id: 'trapExplain', text: loc(it.explain) }));
      { const gist = trapGist(it, ['bait', 'punish', 'mistake', 'sign', 'rule']); if (gist) add(gist); }
      if (others.length && !(solved && tr.alt)) add(h('p', { class: 'help', text: t(`Ebenfalls gut: ${others.join(', ')}.`, `Also good: ${others.join(', ')}.`) }));
      const when = tr.outcome === 'learned' ? t('Viermal in Folge auf Anhieb gelöst – diese Falle gilt als gelernt.', 'Solved on the first try four times in a row – this trap counts as learned.')
        : tr.first ? t('Auf Anhieb gelöst. Die Falle kommt in ein paar Tagen zur Wiederholung.', 'Solved on the first try. The trap will come back for review in a few days.')
          : tr.hinted && tr.wrong === 0 && solved ? t('Mit Tipp gelöst – das zählt nicht als auf Anhieb. Die Falle kommt bald wieder.', 'Solved with a hint – that does not count as a first try. The trap will come back soon.')
            : t('Weil es nicht auf Anhieb geklappt hat, kommt die Falle bald wieder.', 'Because it did not work on the first try, the trap will come back soon.');
      add(h('p', { class: 'help', id: 'trapWhen', 'data-first': tr.first ? '1' : '0', text: when }));
      // Lernpfad: Ist „Fallen kennen“ gerade durch diese Aufgabe geschafft, steht die Bestätigung gleich hier
      const hint = tr.pathDone.length ? pathHint(op, 'trap', tr.pathDone) : null;
      if (hint) add(hint);
      if (hint && hint.querySelector('[data-act="path-next"]')) next.classList.remove('btn-primary');
      acts.appendChild(next);
      if (it.type === 'avoid') acts.appendChild(refuteBtn());
      if (!solved) acts.appendChild(btn('trap-replay', '', t('Lösung noch einmal zeigen', 'Show the solution again'), () => startDemo('solution')));
    }
    if (open && tr.hinted && !tr.graded) add(h('p', { class: 'help', text: t('Mit Tipp zählt die Aufgabe nicht als auf Anhieb gelöst.', 'With a hint the exercise does not count as solved on the first try.') }));
    if (G.view !== null && !G.preview && open) add(h('p', { class: 'help', text: t('Zum Ziehen zurück zur aktuellen Stellung: Schaltfläche oben oder Pfeiltaste rechts.', 'To make a move, go back to the current position: use the button above or the right arrow key.') }));
    acts.appendChild(stop);
    card.appendChild(acts);
    card.appendChild(line);
    return card;
  }

  // ----- Fallen in laufenden Partien erkennen -----

  let trapIndex = null;
  /**
   * Fallen, deren Aufgabenstellung genau diese Stellung ist. Verglichen wird die Stellung (Figuren, Zugrecht,
   * Rochaderechte, En-passant-Feld), nicht die Zugfolge: Zugumstellungen führen in dieselbe Falle.
   */
  function trapsAt(pos) {
    if (!trapIndex) {
      trapIndex = new Map();
      for (const x of TRAPS) {
        try { const key = C.replay(C.START_FEN, x.line).key(); trapIndex.set(key, (trapIndex.get(key) || []).concat([x])); } catch (err) { /* fehlerhafte Zugfolge: wird nicht erkannt */ }
      }
    }
    return trapIndex.get(pos.key()) || [];
  }

  /**
   * Dein Zug in einer normalen Partie: Stehst du in der Aufgabenstellung einer Falle und spielst den verlockenden Zug,
   * einen der richtigen Züge oder die Widerlegung, wird das an der Partie vermerkt (G.trapsMet). Wer hineintappt,
   * bekommt die Falle im Training sofort wieder vorgelegt. Vor dem Zug wird nichts verraten.
   */
  function meetTraps(pos, uci, ply) {
    if (T || G.drill || G.puzzle || G.study || G.trap || G.imported) return;
    for (const x of trapsAt(pos)) {
      const kind = x.type === 'avoid' ? (uci === x.tempting ? 'fell' : x.safe.includes(uci) ? 'avoided' : '') : (uci === x.solution[0] ? 'found' : '');
      if (!kind) continue;
      const list = G.trapsMet || (G.trapsMet = []);
      if (list.length < 40) list.push({ ply, id: x.id, kind });
      if (kind === 'fell') SC.Profile.trapDue(P, x.id, Date.now());
    }
  }

  /**
   * Plan des Coachs für eine Stellung. In der Aufgabenstellung einer Falle empfiehlt er den verlockenden Zug nicht:
   * Die kurze eigene Berechnung hält ihn manchmal für spielbar, die geprüfte Sammlung weiß es besser. Bleibt sonst kein
   * Kandidat übrig, steht der Plan unverändert da.
   */
  function planFor(ctx) {
    const plan = Coach.buildPlan(ctx);
    const bad = trapsAt(ctx.pos).filter((x) => x.type === 'avoid').map((x) => x.tempting);
    if (!bad.length || !plan.candidates.some((c) => bad.includes(c.uci))) return plan;
    const rest = plan.candidates.filter((c) => !bad.includes(c.uci));
    if (!rest.length) return plan;
    if (plan.candidates[0] !== rest[0]) rest[0].label = plan.candidates[0].label;
    plan.candidates = rest;
    if (plan.lookahead && bad.includes(plan.lookahead.ucis[0])) plan.lookahead = null;
    return plan;
  }

  /** Vermerke aus einem gespeicherten Spielstand: nur bekannte Fallen, gültige Halbzüge und bekannte Arten. */
  function sanitizeMet(raw, count) {
    if (!Array.isArray(raw)) return [];
    return raw.filter((x) => x && typeof x === 'object' && Number.isInteger(x.ply) && x.ply >= 0 && x.ply < count && typeof x.id === 'string' && !!trapById(x.id) && TRAP_MET.includes(x.kind))
      .slice(0, 40).map((x) => ({ ply: x.ply, id: x.id, kind: x.kind }));
  }

  /** Der eine Satz, um den das Urteil des Coachs ergänzt wird, wenn dein Zug zu einer bekannten Falle gehört. */
  function trapMetText(x) {
    const item = trapById(x.id);
    if (!item) return '';
    const name = loc(item.name);
    return x.kind === 'fell' ? t(`Das ist die bekannte Falle „${name}“ – im Training unter „Fallen“ kannst du sie üben.`, `That is the well-known trap “${name}” – you can practice it in the Training tab under “Traps”.`)
      : x.kind === 'found' ? t(`Stark: Das ist die Widerlegung aus der Falle „${name}“.`, `Strong: That is the refutation from the trap “${name}”.`)
        : t(`Gut aufgepasst: Hier lauert die Falle „${name}“ – du bist nicht hineingetappt.`, `Well spotted: The trap “${name}” lurks here – you did not fall for it.`);
  }

  /**
   * Hinweis in der Karte „Dein Zug“. `fb`: das Urteil über den Zug. Hält die kurze Berechnung den verlockenden Zug für
   * gut, sagt der Hinweis offen, dass die geprüfte Sammlung es besser weiß, und nennt die Widerlegung.
   */
  function trapMetNote(x, fb) {
    const text = trapMetText(x), item = trapById(x.id);
    if (!text) return null;
    const clash = x.kind === 'fell' && fb && !fb.pending && ['book', 'best', 'good'].includes(fb.quality);
    return h('div', { class: 'alert ' + (x.kind === 'fell' ? 'alert-info' : 'alert-good'), role: 'note', 'data-note': 'trap', 'data-trap': x.id, 'data-kind': x.kind },
      h('div', null, h('p', { text }),
        clash ? h('p', { 'data-note': 'trap-clash', text: t(`Meine kurze Berechnung übersieht das hier. Die bekannte Widerlegung: ${lineAfter(item.line, [item.tempting].concat(item.refute))}.`,
          `My short calculation misses this here. The known refutation: ${lineAfter(item.line, [item.tempting].concat(item.refute))}.`) }) : null,
        // wer in der Partie hineingetappt ist, bekommt den Merksatz der Falle gleich mit
        x.kind === 'fell' && item.rule ? h('p', { 'data-note': 'trap-rule' }, h('b', { text: t('Merke: ', 'Remember: ') }), loc(item.rule)) : null,
        x.kind === 'fell' ? h('button', { type: 'button', class: 'linkbtn', 'data-act': 'trap-practice', text: t('Diese Falle jetzt üben', 'Practice this trap now'), onclick: () => startTraps({ ids: [x.id] }) }) : null));
  }

  /** Liste der Fallen, die in dieser Partie vorkamen (für die Karte nach der Partie); null, wenn es keine gab. */
  function trapsMetBlock() {
    const list = (G.trapsMet || []).filter((x) => trapById(x.id) && G.sans[x.ply]);
    if (!list.length) return null;
    const what = (x) => (x.kind === 'fell' ? t('hineingetappt', 'you fell for it') : x.kind === 'found' ? t('Widerlegung gefunden', 'refutation found') : t('nicht hineingetappt', 'you did not fall for it'));
    return h('div', { id: 'overTraps' },
      h('div', { class: 'h3', text: t('Fallen in dieser Partie', 'Traps in this game') }),
      h('ul', { class: 'branches' }, list.map((x) => h('li', { class: 'branch', 'data-trap': x.id, 'data-kind': x.kind },
        h('b', { text: Coach.moveLabel(x.ply, G.sans[x.ply]) }), ` – ${loc(trapById(x.id).name)}: ${what(x)}.`,
        h('button', { type: 'button', class: 'linkbtn', 'data-act': 'trap-practice', 'aria-label': t(`Falle „${loc(trapById(x.id).name)}“ üben`, `Practice the trap “${loc(trapById(x.id).name)}”`), text: t('üben', 'practice'), onclick: () => startTraps({ ids: [x.id] }) })))));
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
  const pathTitles = () => Path.STAGES.filter((st) => st.available !== false).map((st) => loc(st.title)).join(' → ');

  /**
   * Läuft das, was diese (noch offene) Stufe verlangt, gerade schon? Dann führt die Schaltfläche dorthin, statt neu zu
   * beginnen. Liefert den Reiter, in dem es läuft, oder ''.
   */
  function stageRunning(opId, stage) {
    const a = stage.action;
    if (!a || !G || stage.state === 'done') return '';
    // eine Runde Fallen-Training gehört zu der Eröffnung, für die sie gestartet wurde (die Aufgabe selbst wechselt)
    if (a.kind === 'traps') return T && T.kind === 'trap' && !T.done && T.scope === 'op' && T.op === opId ? 'Coach' : '';
    if (G.opening.id !== opId) return '';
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
    traps: (opId) => startTraps({ op: opId }),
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

  // ---------- Eigene Partien einlesen (PGN) ----------
  // Lesen, Prüfen und der Rückblick selbst stehen in pgn.js (SC.Pgn); hier stehen Dialog, Ablauf und Anzeige.
  // Der Text stammt aus fremder Quelle: Er wird nur über SC.Pgn gelesen (feste Obergrenzen, jeder Zug nachgespielt),
  // Kopfzeilen erscheinen gekürzt und immer als Textknoten, nichts verlässt das Gerät.
  // Der fertige Rückblick ist ein Training wie die anderen (T.kind === 'import', G.imported): Die laufende Partie wird
  // unterbrochen und bleibt gesichert. Gespeichert wird der Rückblick nicht – nach dem Neuladen steht wieder die Partie
  // da. Im Lernstand landet nur ein Eintrag in P.imports (Namen, Züge, Ergebnis der Analyse), nie im Partiearchiv P.games:
  // Lernpfad, Statistik und die Vorschläge des Coachs sehen eingelesene Partien nicht.

  /** Obergrenze für Datei und eingefügten Text (Zeichen bzw. Bytes); SC.Pgn hat zusätzlich eigene Grenzen. */
  const IMPORT_MAX = 200000;
  const IMPORT_OWNER = 'import';
  /**
   * Rechenbudget der Analyse (Optionen von SC.Pgn.review). „Gründlich“ rechnet wie eine laufende Partie; „Schnell“
   * rechnet kürzer und lässt Stellungen aus, in denen der gespielte Zug im Buch steht.
   */
  const IMPORT_BUDGET = { full: {}, fast: { skipBook: true, timeMs: 350, minDepth: 6, maxMs: 2000, evalMs: 200, evalMaxMs: 1200 } };
  /** Erfahrungswert: Millisekunden je Stellung. Nach jeder Analyse durch die gemessene Zeit ersetzt (nur für die Schätzung). */
  const importSpeed = { full: 1000, fast: 380 };
  /** Ab dieser geschätzten Dauer ist „Schnell“ vorgewählt: Auch eine Partie mit 40 Zügen soll deutlich unter einer Minute bleiben. */
  const IMPORT_AUTO_FAST = 30000;
  /** Nur für Tests gesetzt (window.SchachCoach.importBudget): überschreibt das Rechenbudget beider Stufen. */
  let importTestBudget = null;
  /**
   * Zustand des Dialogs, solange er offen ist: { step: 'input' | 'pick' | 'side' | 'options' | 'run', text, error ({ de, en }),
   * partial (lesbarer Anfang einer fehlerhaften Partie), games, skipped, more, game, side, detected, opening (Kennung oder ''
   * für „ohne Buch“), depth ('full' | 'fast'), depthSet (vom Lernenden gewählt), job (laufende Analyse), run (ihr Kennzeichen), done, total, t0,
   * said (zuletzt angesagtes Viertel), note ({ de, en }), entry (wieder geöffneter Eintrag aus P.imports), lang0 }.
   */
  let IMP = null;

  const IMPORT_ERR = {
    tooLong: { de: 'Der Text ist zu lang (mehr als 200 000 Zeichen). Füge bitte nur einzelne Partien ein.', en: 'The text is too long (more than 200,000 characters). Please paste single games only.' },
    fileSize: { de: 'Die Datei ist zu groß (mehr als 200 KB). Eine einzelne Partie ist viel kleiner: Speichere sie bitte allein in eine Datei oder füge ihre Notation hier ein.',
      en: 'The file is too large (more than 200 KB). A single game is much smaller: Please save it to a file of its own or paste its notation here.' },
    fileRead: { de: 'Die Datei konnte nicht gelesen werden.', en: 'The file could not be read.' },
    fileKind: { de: 'Das ist keine Textdatei. Wähle eine PGN-Datei (Endung .pgn oder .txt).', en: 'This is not a text file. Choose a PGN file (ending in .pgn or .txt).' },
    fromPosition: { de: 'Diese Partie beginnt nicht in der Grundstellung (zum Beispiel ein Endspiel oder eine Übungsstellung). Solche Partien kann der Coach noch nicht besprechen.',
      en: 'This game does not start from the initial position (for example an endgame or a practice position). The coach cannot review such games yet.' },
    stored: { de: 'Diese gespeicherte Partie lässt sich nicht mehr lesen.', en: 'This saved game can no longer be read.' },
    failed: { de: 'Die Partie konnte nicht ausgewertet werden. Versuch es bitte noch einmal.', en: 'The game could not be analyzed. Please try again.' },
    canceled: { de: 'Die Analyse wurde abgebrochen.', en: 'The analysis was canceled.' },
  };

  // ----- Anzeige fremder Texte -----

  /** Text aus einer Kopfzeile für die Anzeige: ohne Steuer- und Richtungszeichen, gekürzt. Eingefügt wird er stets als Textknoten. */
  function clip(s, max) {
    const x = String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g, ' ').replace(/\s+/g, ' ').trim();
    return x.length > max ? x.slice(0, max - 1).trim() + '…' : x;
  }
  /** Name eines Spielers aus den Kopfzeilen ('' bei Platzhaltern wie „?“). */
  function importPlayer(headers, side, max) {
    const name = clip(headers ? (side === C.WHITE ? headers.White : headers.Black) : '', max || 28);
    return /^[?\-]*$/.test(name) ? '' : name;
  }
  /** „Weiß – Schwarz“ mit den Namen aus den Kopfzeilen; fehlt ein Name, steht die Farbe da. */
  function importPairing(headers, max) {
    return `${importPlayer(headers, C.WHITE, max) || sideWord(C.WHITE)} – ${importPlayer(headers, C.BLACK, max) || sideWord(C.BLACK)}`;
  }
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** Datum einer PGN-Kopfzeile („2024.11.02“, auch mit „??“) in der Schreibweise der Sprache; '' wenn es keines ist. */
  function importDate(raw) {
    const m = /^(\d{4})[.\/-](\d{1,2}|\?{1,2})[.\/-](\d{1,2}|\?{1,2})$/.exec(String(raw || '').trim());
    if (!m) return '';
    const y = m[1], mo = +m[2], d = +m[3], two = (n) => String(n).padStart(2, '0');
    if (!(mo >= 1 && mo <= 12)) return y;
    if (!(d >= 1 && d <= 31)) return t(`${two(mo)}/${y}`, `${MONTHS_EN[mo - 1]} ${y}`);
    return t(`${two(d)}.${two(mo)}.${y}`, `${MONTHS_EN[mo - 1]} ${d}, ${y}`);
  }
  const importResult = (result) => (result === '1/2-1/2' ? '½-½' : result === '1-0' || result === '0-1' ? result : t('ohne Ergebnis', 'no result'));
  const movesWord = (n) => t(`${n} ${n === 1 ? 'Zug' : 'Züge'}`, `${n} ${n === 1 ? 'move' : 'moves'}`);
  /** Eine Zeile zur Partie: Namen, Datum, Turnier, Ergebnis, Länge. */
  function importGameMeta(game) {
    return [importDate(game.headers.Date), clip(game.headers.Event, 32).replace(/^\?+$/, ''), importResult(game.result), movesWord(Math.ceil(game.plies / 2))].filter(Boolean).join(' · ');
  }
  /** Dauer in Worten – bewusst grob, mehr gibt die Schätzung nicht her. `left`: als Restzeit formuliert. */
  function durationText(ms, left) {
    const s = ms / 1000;
    if (s < 8) return left ? t('Noch wenige Sekunden.', 'A few seconds left.') : t('wenige Sekunden', 'a few seconds');
    if (s < 50) {
      const n = Math.max(10, Math.round(s / 5) * 5);
      return left ? t(`Noch etwa ${n} Sekunden.`, `About ${n} seconds left.`) : t(`etwa ${n} Sekunden`, `about ${n} seconds`);
    }
    const m = Math.max(1, Math.round(s / 30) / 2);
    return left ? t(`Noch etwa ${dec(m)} ${m === 1 ? 'Minute' : 'Minuten'}.`, `About ${m} ${m === 1 ? 'minute' : 'minutes'} left.`)
      : t(`etwa ${dec(m)} ${m === 1 ? 'Minute' : 'Minuten'}`, `about ${m} ${m === 1 ? 'minute' : 'minutes'}`);
  }

  // ----- Ablauf des Dialogs -----

  /**
   * Öffnet den Dialog „Eigene Partie einlesen“. `opts.entry`: ein Eintrag aus P.imports – dann geht es gleich zu den
   * Einstellungen der Analyse (die Züge werden vorher noch einmal mit SC.Pgn.sanitizeGame geprüft).
   */
  function openImport(opts) {
    const d = $('dlgImport');
    if (W || IMP || !G || !Pgn) return; // der Dialog ist schon offen (z. B. zweiter Aufruf über das Menü)
    const imp = IMP = { step: 'input', text: '', error: null, partial: null, games: [], skipped: [], more: false, game: null, side: null, detected: null, opening: '',
      depth: 'full', depthSet: false, job: null, run: null, done: 0, total: 0, t0: 0, said: 0, note: null, entry: null, lang0: '' };
    const e = opts && opts.entry;
    if (e) {
      let game = null;
      try {
        game = Pgn.sanitizeGame({ headers: { White: e.white, Black: e.black, Date: e.date, Event: e.event, Result: e.result, Termination: e.term }, moves: String(e.moves || '').split(' '), result: e.result, partial: !!e.part });
      } catch (err) { game = null; }
      if (game && !game.fromPosition) {
        imp.entry = e; imp.game = game;
        importPrepare(e.side === 1 ? C.BLACK : C.WHITE);
        if (e.op !== 'frei' && knownOpening(e.op) && openingById(e.op).side === (imp.side === C.BLACK ? 'b' : 'w')) imp.opening = e.op;
      } else imp.error = IMPORT_ERR.stored;
    }
    drawImport();
    showDialog(d);
    const first = $(imp.step === 'options' ? 'importStart' : 'importText');
    if (first) first.focus();
  }

  /** Schließen auf jedem Weg (Escape, Kreuz, Abbrechen, fertige Analyse): Eine laufende Analyse wird abgebrochen. */
  function importClosed() {
    const imp = IMP;
    if (!imp) return;
    IMP = null;
    if (imp.job) { const job = imp.job; imp.job = null; imp.run = null; job.cancel(); coachEngine.cancelOwner(IMPORT_OWNER); }
    $('dlgImport').textContent = ''; // der eingefügte Text und die Ansagen bleiben nicht im geschlossenen Dialog stehen
  }
  function closeImport() {
    closeDialog($('dlgImport'));
    importClosed(); // ohne <dialog>-Unterstützung gibt es kein close-Ereignis; sonst ist dies der erste von zwei Aufrufen
  }

  /** Der eingegebene Text übersteht ein Neuzeichnen des Dialogs (z. B. beim Sprachwechsel). */
  function importKeepText() {
    const area = $('importText');
    if (IMP && area) IMP.text = area.value;
  }
  function redrawImport() { importKeepText(); drawImport(); }

  /** Wechselt den Schritt (Zurück, Farbe ändern); Fehlermeldung und Hinweis des alten Schritts verschwinden. */
  function importGo(step) {
    const imp = IMP;
    if (!imp || imp.step === 'run') return;
    imp.step = step; imp.note = null;
    if (step === 'input') { imp.error = null; imp.partial = null; }
    drawImport(step === 'input' ? 'importText' : step === 'side' ? 'importSideW' : step === 'pick' ? 'importGames' : 'importStart');
    if (step === 'pick') { const b = $('importGames').querySelector('button:not(:disabled)'); if (b) b.focus(); }
  }
  /** Wohin „Zurück“ von der Frage nach der Farbe und von den Einstellungen führt ('' = nirgendwohin: wieder geöffneter Eintrag). */
  const importBackStep = (imp) => (imp.entry ? '' : imp.games.length + imp.skipped.length > 1 || imp.more ? 'pick' : 'input');

  function importFail(error, partial) {
    const imp = IMP;
    imp.step = 'input'; imp.error = error; imp.partial = partial || null; imp.game = null;
    drawImport('importText');
  }

  /** Liest den Text: Fehler stehen danach neben dem Feld, mehrere Partien führen zur Auswahl, eine einzelne gleich weiter. */
  function importParse(text) {
    const imp = IMP;
    if (!imp || imp.step !== 'input') return;
    imp.text = typeof text === 'string' ? text : '';
    imp.games = []; imp.skipped = []; imp.more = false;
    if (imp.text.length > IMPORT_MAX) { importFail(IMPORT_ERR.tooLong); return; }
    let res;
    try { res = Pgn.parse(imp.text); } catch (err) { res = null; }
    if (!res) { importFail(IMPORT_ERR.fileRead); return; }
    if (!res.ok) { importFail(res.error, res.partial && !res.partial.fromPosition ? res.partial : null); return; }
    imp.games = res.games; imp.skipped = res.skipped || []; imp.more = !!res.more;
    imp.error = null; imp.partial = null;
    if (res.games.length === 1 && !imp.skipped.length && !imp.more) {
      if (res.games[0].fromPosition) { imp.games = []; importFail(IMPORT_ERR.fromPosition); } else importPick(res.games[0]);
      return;
    }
    importGo('pick');
  }

  /** Liest eine Datei (Auswahl oder hineingezogen). Zu große Dateien werden gar nicht erst geöffnet. */
  function importFile(file) {
    const imp = IMP;
    if (!imp || imp.step !== 'input' || !file) return;
    importKeepText();
    if (!(file.size <= IMPORT_MAX)) { importFail(IMPORT_ERR.fileSize); return; }
    const read = (encoding) => {
      const reader = new FileReader();
      reader.onerror = () => { if (IMP === imp && imp.step === 'input') importFail(IMPORT_ERR.fileRead); };
      reader.onload = () => {
        if (IMP !== imp || imp.step !== 'input') return;
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (text.indexOf('\u0000') >= 0) { importFail(IMPORT_ERR.fileKind); return; }
        // ältere Schachprogramme speichern Umlaute nicht als UTF-8: dann noch einmal in der westeuropäischen Kodierung lesen
        if (!encoding && text.indexOf('\uFFFD') >= 0) { read('windows-1252'); return; }
        importParse(text);
      };
      try { if (encoding) reader.readAsText(file, encoding); else reader.readAsText(file); } catch (err) { importFail(IMPORT_ERR.fileRead); }
    };
    read('');
  }

  /** Eine Partie ist gewählt: Die Seite ergibt sich aus den gemerkten Namen – sonst wird gefragt. */
  function importPick(game) {
    const imp = IMP;
    if (!imp || !game || game.fromPosition) return;
    imp.game = game; imp.error = null; imp.note = null; imp.depthSet = false;
    const side = Pgn.guessSide(game, SC.Profile.importNames(P));
    if (side === null) { imp.side = null; imp.step = 'side'; drawImport('importSideW'); } else importSetSide(side);
  }

  /** Seite steht fest: Eröffnung erkennen und die Gründlichkeit nach der Länge der Partie vorwählen. */
  function importPrepare(side) {
    const imp = IMP;
    imp.side = side === C.BLACK ? C.BLACK : C.WHITE;
    let det = null;
    try { det = Pgn.detectOpening(imp.game, imp.side); } catch (err) { det = null; }
    imp.detected = det && knownOpening(det.id) ? det : null;
    // mehrdeutig (nur der gemeinsame Anfang mehrerer Eröffnungen): kein Buch vorwählen, sonst hieße es „Damit verlässt du
    // die Theorie“ zu einer Eröffnung, die gar nicht auf dem Brett stand
    imp.opening = imp.detected && !imp.detected.ambiguous ? imp.detected.id : '';
    if (!imp.depthSet) imp.depth = importSteps('full') * importSpeed.full > IMPORT_AUTO_FAST ? 'fast' : 'full';
    imp.step = 'options'; imp.note = null;
  }
  function importSetSide(side) {
    if (!IMP || !IMP.game) return;
    importPrepare(side);
    drawImport('importStart');
  }

  const importBudget = (depth) => Object.assign({}, IMPORT_BUDGET[depth] || IMPORT_BUDGET.full, importTestBudget || null);
  const importOptions = (imp, depth) => Object.assign({ opening: imp.opening || null, fallbackOpening: freeOpening() }, importBudget(depth));
  /** So viele Stellungen rechnet die Analyse in dieser Stufe durch. */
  function importSteps(depth) {
    const imp = IMP;
    try { const plan = Pgn.reviewPlan(imp.game, imp.side, importOptions(imp, depth)); return plan ? plan.total : 0; } catch (err) { return 0; }
  }

  /** Startet die Analyse. Gerechnet wird auf dem Rechenkern des Coachs; der Dialog bleibt offen und zeigt den Fortschritt. */
  function importStart() {
    const imp = IMP;
    if (!imp || imp.step !== 'options' || !imp.game || imp.side === null || imp.job) return;
    // der Name der gewählten Seite gilt damit als bestätigt: Beim nächsten Mal erkennt die App die Seite von selbst
    if (SC.Profile.importName(P, imp.game.headers[imp.side === C.WHITE ? 'White' : 'Black'])) save();
    imp.step = 'run'; imp.note = null; imp.done = 0; imp.said = 0; imp.total = importSteps(imp.depth); imp.t0 = Date.now(); imp.lang0 = I18n.lang;
    // `run` kennzeichnet diesen Durchlauf: Nach Abbrechen, Schließen oder einem neuen Start gelten seine Ergebnisse nicht mehr
    const run = imp.run = {};
    const live = () => IMP === imp && imp.run === run;
    // wird der Rechenkern von anderer Stelle angehalten (z. B. neue Partie über das Menü), wird der Auftrag einmal wiederholt
    const request = (cmd, args, again) => coachEngine.request(cmd, args, IMPORT_OWNER).catch((err) => {
      if (again || !live()) throw err;
      return request(cmd, args, true);
    });
    const job = Pgn.review(imp.game, imp.side, (cmd, args) => request(cmd, args, false), Object.assign(importOptions(imp, imp.depth), {
      onProgress: (done, total) => { if (live()) importTick(done, total); },
    }));
    imp.job = job;
    drawImport('importCancel');
    const say = $('importSay');
    if (say) say.textContent = t(`Die Analyse läuft: ${imp.total} ${imp.total === 1 ? 'Stellung' : 'Stellungen'}.`, `The analysis is running: ${imp.total} ${imp.total === 1 ? 'position' : 'positions'}.`);
    job.then((r) => importDone(imp, run, r), () => importDone(imp, run, null));
  }

  const importProgressText = (imp) => (imp.total ? t(`Zug ${Math.min(imp.total, imp.done + 1)} von ${imp.total}`, `Move ${Math.min(imp.total, imp.done + 1)} of ${imp.total}`) : t('Die Analyse läuft', 'The analysis is running'));
  function importEtaText(imp) {
    const left = Math.max(0, imp.total - imp.done);
    const per = imp.done >= 2 ? (Date.now() - imp.t0) / imp.done : importSpeed[imp.depth] || importSpeed.full;
    return durationText(left * per, true);
  }

  /** Fortschritt der Analyse: Anzeige bei jedem Zug, Ansage für Vorleseprogramme nur bei jedem Viertel. */
  function importTick(done, total) {
    const imp = IMP;
    imp.done = done; imp.total = total;
    const line = $('importProgress'), bar = $('importBar'), eta = $('importEta'), say = $('importSay');
    if (line) line.textContent = importProgressText(imp);
    if (bar) { bar.max = Math.max(1, total); bar.value = done; }
    if (eta) eta.textContent = importEtaText(imp);
    const quarter = total ? Math.floor((done / total) * 4) : 0;
    if (quarter > imp.said && quarter < 4) {
      imp.said = quarter;
      if (say) say.textContent = t(`Analyse: ${quarter * 25} Prozent, ${done} von ${total} Stellungen.`, `Analysis: ${quarter * 25} percent, ${done} of ${total} positions.`);
    }
  }

  /** Abbrechen während der Analyse: Der Rechenkern wird angehalten, der Dialog kehrt zu den Einstellungen zurück. */
  function importCancel() {
    const imp = IMP;
    if (!imp || imp.step !== 'run') return;
    const job = imp.job;
    imp.job = null; imp.run = null;
    if (job) { job.cancel(); coachEngine.cancelOwner(IMPORT_OWNER); }
    imp.step = 'options'; imp.note = IMPORT_ERR.canceled;
    drawImport('importStart');
  }

  /** Die Analyse ist fertig (oder gescheitert): Dialog schließen und den Rückblick zeigen. */
  function importDone(imp, run, r) {
    if (IMP !== imp || imp.run !== run) return; // inzwischen abgebrochen oder geschlossen
    imp.job = null; imp.run = null;
    // während der Analyse wurde die Sprache gewechselt: Eröffnung und Buch stammen noch aus der alten – neu aufbauen
    if (r && imp.lang0 !== I18n.lang) { try { r = Pgn.buildReview(imp.game, imp.side, r.analyses, r.book ? r.openingId : null, null, freeOpening()) || r; } catch (err) { /* dann bleibt die erste Fassung */ } }
    if (!r) { imp.step = 'options'; imp.note = IMPORT_ERR.failed; drawImport('importStart'); return; }
    if (!importTestBudget && imp.total >= 4) importSpeed[imp.depth] = Math.max(100, Math.min(8000, Math.round((Date.now() - imp.t0) / imp.total)));
    const game = imp.game, side = imp.side;
    closeImport();
    showImportReview(game, side, r);
  }

  /** Legt den fertigen Rückblick als Training über die laufende Partie und vermerkt die Partie in der Liste. */
  function showImportReview(game, side, r) {
    enterTraining('import', { imp: { game, side, taken: false, ids: [], shown: '' } });
    G = Object.assign(r, { gen: T.stash.gen + 1, id: newId(), level: S.level, view: null, preview: null });
    board.setFlipped(side === C.BLACK);
    SC.Profile.importAdd(P, {
      white: game.headers.White, black: game.headers.Black, date: game.headers.Date, event: game.headers.Event, result: game.result, term: game.headers.Termination,
      side, op: r.book ? r.openingId : 'frei', acc: r.summary.accuracy, n: r.summary.moves, mis: r.summary.counts.mistake, bl: r.summary.counts.blunder,
      part: !!game.partial, moves: game.moves.join(' '),
    }, Date.now());
    selectTab('Coach');
    render();
    focusPanel('Coach');
    $('announce').textContent = t(`Der Rückblick ist fertig: ${r.title}.`, `The review is ready: ${r.title}.`)
      + (r.summary.accuracy !== null ? ' ' + t(`Genauigkeit ${pct(r.summary.accuracy)}.`, `Accuracy ${pct(r.summary.accuracy)}.`) : '');
    save();
  }

  /** Sprachwechsel im Rückblick: alle Texte aus den aufbewahrten Berechnungen neu erzeugen (Stellung im Rückblick bleibt). */
  function relocalizeImport() {
    const old = G, imp = T && T.imp;
    if (!old || !old.imported || !imp) return;
    const r = Pgn.buildReview(imp.game, imp.side, old.analyses, old.book ? old.openingId : null, null, freeOpening());
    if (r) G = Object.assign(r, { gen: old.gen, id: old.id, level: old.level, view: old.view, preview: null });
  }

  /** Übernimmt die Fehler der eingelesenen Partie als Aufgaben in die Sammlung des Fehlertrainings. */
  function takeImportMistakes() {
    const imp = T && T.imp, list = (G && G.imported && G.mistakes) || [];
    if (!imp || imp.taken || !list.length) return;
    const now = Date.now();
    for (const m of list) SC.Profile.addMistake(P, { moves: m.moves.slice(), side: m.side, bad: m.bad, best: m.best, op: m.op, q: m.q === 'blunder' ? 'blunder' : 'mistake' }, now);
    imp.taken = true;
    imp.ids = list.map((m) => m.moves.join('')).filter((id) => P.bank.some((b) => b.id === id));
    save();
    render();
    const next = $('panelCoach').querySelector('[data-act="import-train"]');
    if (next) next.focus({ preventScroll: true });
    const n = list.length;
    $('announce').textContent = t(`${n === 1 ? '1 Fehler steht' : n + ' Fehler stehen'} jetzt im Fehlertraining.`, `${n === 1 ? '1 mistake is' : n + ' mistakes are'} now in mistake training.`);
  }

  // ----- Anzeige: Dialog -----

  /** Baut den Dialog für den aktuellen Schritt neu auf. `focusId`: Element, das danach den Fokus bekommt (sonst bleibt er, wo er war). */
  function drawImport(focusId) {
    const d = $('dlgImport'), imp = IMP;
    if (!imp) return;
    const active = document.activeElement, keep = focusId || (active && d.contains(active) ? active.id : '');
    const cancel = h('button', { type: 'button', class: 'btn', id: 'importClose', text: t('Abbrechen', 'Cancel'), onclick: closeImport });
    const back = (to) => (to ? h('button', { type: 'button', class: 'btn', id: 'importBack', text: t('Zurück', 'Back'), onclick: () => importGo(to) }) : null);
    const gameLine = () => h('p', { class: 'imp-line', id: 'importGameLine' }, h('b', { text: importPairing(imp.game.headers, 28) }), ' · ' + importGameMeta(imp.game));
    let body, foot, submit = () => {};

    if (imp.step === 'pick') {
      const n = imp.games.length, k = imp.skipped.length;
      const notes = [];
      if (k) notes.push(k === 1 ? t(`Nicht gelesen wurde: ${imp.skipped[0].error.de}`, `Not read: ${imp.skipped[0].error.en}`)
        : t(`${k} Partien wurden nicht gelesen, zum Beispiel: ${imp.skipped[0].error.de}`, `${k} games were not read, for example: ${imp.skipped[0].error.en}`));
      if (imp.more) notes.push(t('Der Text enthält mehr als 20 Partien; zur Wahl stehen die ersten 20.', 'The text contains more than 20 games; the first 20 are offered.'));
      body = [
        h('p', { class: 'imp-ask', id: 'importPickAsk', text: n === 1 ? t('Im Text steht eine lesbare Partie.', 'The text contains one readable game.')
          : t(`Der Text enthält ${n} Partien. Welche möchtest du besprechen?`, `The text contains ${n} games. Which one would you like to review?`) }),
        h('ul', { class: 'imp-games', id: 'importGames', 'aria-labelledby': 'importPickAsk' }, imp.games.map((g, i) => h('li', null,
          h('button', { type: 'button', class: 'imp-game', id: 'importGame' + i, 'data-game': String(i), disabled: g.fromPosition, onclick: () => importPick(g) },
            h('span', { class: 'imp-names', text: importPairing(g.headers, 26) }),
            h('span', { class: 'imp-meta', text: importGameMeta(g) + (g.fromPosition ? ' – ' + t('beginnt nicht in der Grundstellung und kann noch nicht besprochen werden', 'does not start from the initial position and cannot be reviewed yet') : '') }))))),
        notes.length ? h('p', { class: 'help', id: 'importMore', text: notes.join(' ') }) : null,
      ];
      foot = [back('input'), cancel];
    } else if (imp.step === 'side') {
      const btn = (sd) => {
        const name = importPlayer(imp.game.headers, sd, 28);
        return h('button', { type: 'button', class: 'btn imp-side', id: sd === C.WHITE ? 'importSideW' : 'importSideB', onclick: () => importSetSide(sd) },
          h('span', { class: 'player-dot ' + (sd === C.WHITE ? 'w' : 'b') }), sideWord(sd) + (name ? ' – ' + name : ''));
      };
      body = [
        gameLine(),
        h('p', { class: 'imp-ask', id: 'importSideAsk', text: t('Welche Farbe hattest du?', 'Which color did you play?') }),
        h('div', { class: 'actions', role: 'group', 'aria-labelledby': 'importSideAsk' }, btn(C.WHITE), btn(C.BLACK)),
        h('p', { class: 'help', text: t('Deinen Namen aus dieser Partie merkt sich die App auf diesem Gerät: Beim nächsten Mal erkennt sie deine Seite von selbst. In den Einstellungen kannst du ihn wieder löschen.',
          'The app remembers your name from this game on this device: Next time it recognizes your side by itself. You can delete it again in the settings.') }),
      ];
      foot = [back(importBackStep(imp)), cancel];
    } else if (imp.step === 'options') {
      const det = imp.detected, sideName = importPlayer(imp.game.headers, imp.side, 28), letter = imp.side === C.BLACK ? 'b' : 'w';
      const cands = det ? det.candidates.map((c) => c.id).filter((id) => knownOpening(id) && openingById(id).side === letter) : [];
      const rest = openings().filter((o) => o.side === letter && !cands.includes(o.id));
      const option = (o) => h('option', { value: o.id, selected: o.id === imp.opening, text: o.name });
      const full = (n) => Math.ceil(n / 2);
      let found;
      if (!det) found = t('Der Coach hat keine Eröffnung aus seinem Buch erkannt.', 'The coach did not recognize an opening from its book.');
      else if (det.ambiguous) {
        found = t(`Der Anfang passt zu mehreren Eröffnungen (${cands.slice(0, 3).map((id) => openingById(id).name).join(', ')}${cands.length > 3 ? ' …' : ''}). Wähle eine aus – sonst bespricht der Coach die Partie ohne Eröffnungsbuch.`,
          `The start fits several openings (${cands.slice(0, 3).map((id) => openingById(id).name).join(', ')}${cands.length > 3 ? ' …' : ''}). Choose one – otherwise the coach reviews the game without an opening book.`);
      } else {
        found = t(`Erkannt: ${openingById(det.id).name}, ${movesWord(full(det.plies))} nach Buch.`, `Recognized: ${openingById(det.id).name}, ${movesWord(full(det.plies))} by the book.`);
      }
      const estimate = () => {
        const steps = importSteps(imp.depth), dur = durationText(steps * (importSpeed[imp.depth] || importSpeed.full), false);
        const count = t(`${steps} ${steps === 1 ? 'Stellung' : 'Stellungen'}, ${dur}.`, `${steps} ${steps === 1 ? 'position' : 'positions'}, ${dur}.`);
        return (imp.depth === 'fast'
          ? t('Schnell: kürzere Berechnung; Züge aus dem Eröffnungsbuch werden nicht nachgerechnet. ', 'Quick: shorter calculation; moves from the opening book are not recalculated. ')
          : t('Gründlich: so genau wie in einer laufenden Partie. ', 'Thorough: as precise as in a live game. ')) + count
          + (imp.depth === 'fast' && !imp.depthSet ? t(' Für längere Partien ist „Schnell“ vorgewählt.', ' For longer games “Quick” is preselected.') : '');
      };
      const estimateLine = h('p', { class: 'help', id: 'importEstimate', 'aria-live': 'polite', text: estimate() });
      body = [
        gameLine(),
        h('p', { class: 'imp-line', id: 'importSideLine', 'data-side': letter }, t(`Du hattest ${sideWord(imp.side)}`, `You played ${sideWord(imp.side)}`) + (sideName ? ` (${sideName})` : '') + '. ',
          h('button', { type: 'button', class: 'linkbtn', id: 'importSideChange', text: t('ändern', 'change'), 'aria-label': t('Farbe ändern', 'Change color'), onclick: () => importGo('side') })),
        imp.game.partial ? h('p', { class: 'help', id: 'importPartialNote', text: t(`Besprochen wird der lesbare Anfang der Notation (${movesWord(full(imp.game.plies))}).`, `The readable start of the notation will be reviewed (${movesWord(full(imp.game.plies))}).`) }) : null,
        imp.game.truncated ? h('p', { class: 'help', text: t('Die Partie ist sehr lang; besprochen werden die ersten 300 Züge.', 'The game is very long; the first 300 moves will be reviewed.') }) : null,
        h('div', { class: 'field' },
          h('label', { class: 'legend', for: 'importOpening', text: t('Eröffnung', 'Opening') }),
          h('p', { class: 'imp-line', id: 'importDetected', 'data-id': det ? det.id : '', 'data-ambiguous': det && det.ambiguous ? '1' : '0', text: found }),
          h('select', { class: 'select', id: 'importOpening', value: imp.opening, 'aria-describedby': 'importDetected importOpeningHelp', onchange: (e) => { imp.opening = e.target.value; estimateLine.textContent = estimate(); } },
            cands.length ? h('optgroup', { label: t('Passt zum Anfang der Partie', 'Fits the start of the game') }, cands.map((id) => option(openingById(id)))) : null,
            h('optgroup', { label: cands.length ? t('Andere Eröffnungen', 'Other openings') : t('Eröffnungen', 'Openings') }, rest.map(option)),
            h('option', { value: '', selected: imp.opening === '', text: t('Ohne Eröffnungsbuch', 'Without an opening book') })),
          h('p', { class: 'help', id: 'importOpeningHelp', text: t('Mit Eröffnungsbuch vergleicht der Coach deine Züge mit der Theorie dieser Eröffnung; ohne Buch urteilt er allein nach seiner Berechnung.',
            'With an opening book the coach compares your moves with the theory of this opening; without a book it judges by its own calculation alone.') })),
        h('fieldset', { class: 'field' }, h('legend', { text: t('Analyse', 'Analysis') }),
          segmented('importDepth', [['full', t('Gründlich', 'Thorough')], ['fast', t('Schnell', 'Quick')]], imp.depth, (v) => { imp.depth = v; imp.depthSet = true; estimateLine.textContent = estimate(); }),
          estimateLine),
        imp.note ? h('div', { class: 'alert alert-info', id: 'importNote', role: 'status' }, h('p', { text: loc(imp.note) })) : null,
      ];
      foot = [back(importBackStep(imp)), cancel, h('button', { type: 'submit', class: 'btn btn-primary', id: 'importStart', text: t('Analyse starten', 'Start analysis') })];
      submit = importStart;
    } else if (imp.step === 'run') {
      body = [
        gameLine(),
        h('p', { class: 'imp-ask', id: 'importProgress', text: importProgressText(imp) }),
        h('progress', { class: 'imp-bar', id: 'importBar', max: String(Math.max(1, imp.total)), value: imp.done, 'aria-label': t('Fortschritt der Analyse', 'Progress of the analysis') }),
        h('p', { class: 'help', id: 'importEta', text: importEtaText(imp) }),
        h('p', { class: 'help', text: t('Der Coach rechnet jede Stellung durch, in der du am Zug warst. Dieses Fenster bleibt so lange offen.', 'The coach calculates every position in which it was your move. This window stays open in the meantime.') }),
        h('div', { class: 'sr-only', id: 'importSay', 'aria-live': 'polite' }),
      ];
      foot = [h('button', { type: 'button', class: 'btn', id: 'importCancel', text: t('Analyse abbrechen', 'Cancel analysis'), onclick: importCancel })];
    } else {
      const err = imp.error, part = imp.partial;
      body = [
        h('p', { class: 'prose', text: t('Hast du anderswo gespielt – auf Chess.com, auf Lichess oder am Brett? Füge die Notation der Partie ein oder öffne die Datei: Der Coach geht sie mit dir durch wie eine Partie aus dieser App.',
          'Did you play somewhere else – on Chess.com, on Lichess or over the board? Paste the notation of the game or open the file: The coach goes through it with you like a game from this app.') }),
        h('div', { class: 'field' },
          h('label', { class: 'legend', for: 'importText', text: t('Notation der Partie (PGN)', 'Notation of the game (PGN)') }),
          h('textarea', { class: 'pgn', id: 'importText', rows: '8', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': 'importError importWhere', 'aria-invalid': err ? 'true' : null,
            placeholder: t('1. e4 e5 2. Sf3 Sc6 3. Lc4 …', '1. e4 e5 2. Nf3 Nc6 3. Bc4 …'), value: imp.text }),
          h('div', { class: 'alert import-error', id: 'importError', role: 'alert', hidden: !err },
            h('div', null, h('p', { text: err ? loc(err) : '' }),
              part ? h('button', { type: 'button', class: 'btn btn-small', id: 'importPartial', text: t(`Bis hierher ansehen (${movesWord(Math.ceil(part.plies / 2))})`, `Review up to here (${movesWord(Math.ceil(part.plies / 2))})`), onclick: () => importPick(part) }) : null)),
          h('div', { class: 'actions' },
            h('button', { type: 'button', class: 'btn btn-small', id: 'btnImportFile', text: t('Datei wählen …', 'Choose file…'), onclick: () => $('importFile').click() }),
            h('input', { type: 'file', id: 'importFile', accept: '.pgn,.txt,text/plain', hidden: true, tabindex: '-1', 'aria-hidden': 'true',
              onchange: (e) => { const f = e.target.files && e.target.files[0]; if (f) importFile(f); } })),
          h('p', { class: 'help', text: t('Du kannst die Datei auch in dieses Fenster ziehen.', 'You can also drag the file into this window.') })),
        h('p', { class: 'help', id: 'importWhere', text: t('Wo finde ich die Notation? Chess.com und Lichess bieten bei jeder beendeten Partie eine Funktion zum Teilen oder Exportieren an – dort steht sie als „PGN“ zum Kopieren oder als Datei zum Herunterladen.',
          'Where do I find the notation? Chess.com and Lichess offer a share or export function for every finished game – there you will find it as “PGN” to copy or as a file to download.') }),
        h('p', { class: 'help', id: 'importPrivacy', text: t('Die Partie wird nur auf diesem Gerät gelesen und ausgewertet – nichts davon wird übertragen.', 'The game is read and analyzed on this device only – none of it is transmitted.') }),
      ];
      foot = [cancel, h('button', { type: 'submit', class: 'btn btn-primary', id: 'importNext', text: t('Weiter', 'Next') })];
      submit = () => importParse($('importText').value);
    }
    d.setAttribute('data-step', imp.step);
    dialogShell(d, 'importTitle', t('Eigene Partie einlesen', 'Import a game of your own'), body, foot, submit);
    const target = keep ? $(keep) : null;
    if (target && d.contains(target) && !target.disabled) target.focus({ preventScroll: true });
  }

  /** Datei in den Dialog ziehen; Escape schließt ihn sofort (und bricht eine laufende Analyse ab). Einmal beim Start angemeldet. */
  function initImportDialog() {
    const d = $('dlgImport');
    const hasFile = (e) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    d.addEventListener('cancel', (e) => { e.preventDefault(); closeImport(); });
    // Schließen über das Kreuz; das Ereignis kommt verzögert – ist der Dialog inzwischen wieder offen, gilt es nicht mehr
    d.addEventListener('close', () => { if (IMP && !d.open) importClosed(); });
    d.addEventListener('dragover', (e) => {
      if (!hasFile(e)) return;
      e.preventDefault(); // sonst öffnete der Browser die Datei anstelle der App
      const ok = !!IMP && IMP.step === 'input';
      e.dataTransfer.dropEffect = ok ? 'copy' : 'none';
      d.classList.toggle('dropping', ok);
    });
    d.addEventListener('dragleave', () => d.classList.remove('dropping'));
    d.addEventListener('drop', (e) => {
      d.classList.remove('dropping');
      if (!hasFile(e)) return;
      e.preventDefault();
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) importFile(f);
    });
  }

  // ----- Anzeige: Rückblick und Liste -----

  /** Übersicht des Rückblicks im Coach-Reiter (am Ende und am Anfang der eingelesenen Partie). */
  function importCard() {
    const imp = (T && T.imp) || { taken: false, ids: [], game: {} }, hd = G.headers || {}, sum = G.summary || gameSummary();
    const date = importDate(hd.Date), n = (G.mistakes || []).length;
    const card = h('section', { class: 'card', id: 'importCard', 'data-side': G.userSide === C.BLACK ? 'b' : 'w', 'data-opening': G.book ? G.openingId : '', 'data-lang': G.lang || '' },
      h('div', { class: 'kicker kicker-coach', text: t('Eingelesene Partie', 'Imported game') }),
      h('h2', { class: 'h2', id: 'importHeadline', text: G.title }),
      h('p', { id: 'importWho', text: importPairing(hd, 28) + (date ? ', ' + date : '') + ' · ' + t(`Du hattest ${sideWord(G.userSide)}.`, `You played ${sideWord(G.userSide)}.`) }),
      h('p', { class: 'help', id: 'importBook', text: G.book
        ? t(`Besprochen mit dem Eröffnungsbuch „${G.opening.name}“.`, `Reviewed with the opening book “${G.opening.name}”.`)
        : t('Besprochen ohne Eröffnungsbuch: Der Coach urteilt allein nach seiner Berechnung.', 'Reviewed without an opening book: The coach judges by its own calculation alone.') }));
    if (imp.game && imp.game.partial) card.appendChild(h('p', { class: 'help', text: t('Besprochen wird nur der lesbare Anfang der Notation.', 'Only the readable start of the notation is reviewed.') }));
    if (G.truncated) card.appendChild(h('p', { class: 'help', text: t('Die Partie ist sehr lang; besprochen werden die ersten 300 Züge.', 'The game is very long; the first 300 moves are reviewed.') }));
    if (sum.moves) card.appendChild(statsBlock(sum));
    if (sum.moments.length) {
      card.appendChild(h('div', { class: 'h3', text: t('Die Schlüsselmomente', 'The key moments') }));
      card.appendChild(h('ul', { class: 'branches', id: 'importMoments' }, sum.moments.slice(0, 6).map((m) =>
        h('li', { class: 'branch' }, h('b', { text: m.label }), ' – ' + m.title + (m.best ? t(`, besser ${m.best.sanDe}`, `, better ${m.best.sanDe}`) : '') + '.',
          h('button', { type: 'button', class: 'linkbtn', text: t('ansehen', 'view'), 'aria-label': t(`${m.label} ansehen`, `View ${m.label}`), onclick: () => { setView(m.ply); focusPanel('Coach'); } })))));
    }
    // Ohne Eröffnungsbuch passt der letzte Rat aus Coach.summary nicht („Wiederhole die Hauptvariante im Reiter Strategie“):
    // Er steht dort immer am Ende und genau dann, wenn kein Buchzug gezählt wurde und mindestens sechs Züge bewertet sind.
    const lessons = !G.book && !sum.counts.book && sum.moves >= 6 ? sum.lessons.slice(0, -1) : sum.lessons;
    if (lessons.length) {
      card.appendChild(h('div', { class: 'h3', text: t('Für die nächste Partie', 'For the next game') }));
      card.appendChild(h('ul', { class: 'bullets' }, lessons.map((text) => h('li', { text }))));
    }
    // Fehler als Aufgaben ins Fehlertraining übernehmen – erst auf Wunsch
    const box = h('div', { class: 'advice', id: 'importMistakes', 'data-count': String(n), 'data-taken': imp.taken ? '1' : '0' },
      h('div', { class: 'kicker kicker-coach', text: t('Fehlertraining', 'Mistake training') }));
    if (!n) {
      box.appendChild(h('p', { text: t('In dieser Partie gab es keinen Fehler, aus dem sich eine Aufgabe machen lässt.', 'There was no mistake in this game that could be turned into an exercise.') }));
    } else if (!imp.taken) {
      box.appendChild(h('p', { text: t(`${n === 1 ? 'Ein Fehler aus dieser Partie eignet' : n + ' Fehler aus dieser Partie eignen'} sich als Aufgabe: Du bekommst die Stellung noch einmal vorgelegt und suchst den besseren Zug.`,
        `${n === 1 ? 'One mistake from this game works' : n + ' mistakes from this game work'} as an exercise: You are shown the position once more and look for the better move.`) }));
      box.appendChild(h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small btn-primary', id: 'btnImportMistakes', 'data-fk': 'impTake', text: t(`${n} Fehler ins Fehlertraining übernehmen`, `Add ${n} ${n === 1 ? 'mistake' : 'mistakes'} to mistake training`), onclick: takeImportMistakes })));
    } else {
      const all = P.bank.length;
      box.appendChild(h('p', { id: 'importTaken', text: t(`${n === 1 ? '1 Fehler steht' : n + ' Fehler stehen'} jetzt im Fehlertraining (${all} ${all === 1 ? 'Aufgabe' : 'Aufgaben'} in der Sammlung).`,
        `${n === 1 ? '1 mistake is' : n + ' mistakes are'} now in mistake training (${all} ${all === 1 ? 'exercise' : 'exercises'} in the collection).`) }));
      if (imp.ids.length) {
        box.appendChild(h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn btn-small', 'data-act': 'import-train', 'data-fk': 'impTrain', text: t('Diese Aufgaben jetzt üben', 'Practice these exercises now'), onclick: () => startPuzzles(true, imp.ids) })));
        box.appendChild(h('p', { class: 'help', text: t('Das beendet diesen Rückblick. Die Partie findest du im Reiter „Training“ unter „Eingelesene Partien“ wieder.', 'This ends the review. You will find the game again in the “Training” tab under “Imported games”.') }));
      }
    }
    card.appendChild(box);
    card.appendChild(h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'import-walk', 'data-fk': 'impWalk', disabled: G.moves.length < 2, text: t('Partie Zug für Zug durchgehen', 'Go through the game move by move'), onclick: () => { setView(1); focusPanel('Coach'); } }),
      h('button', { type: 'button', class: 'btn', 'data-act': 'train-back', 'data-fk': 'impBack', text: t('Zurück zur Partie', 'Back to the game'), onclick: leaveTraining })));
    card.appendChild(h('p', { class: 'help', text: t('Blättere mit den Pfeilen unter dem Brett oder mit den Pfeiltasten, oder tippe im Reiter „Partie“ einen Zug an: Der Coach zeigt dazu sein Urteil, die Antwort deines Gegners und seine Empfehlung.',
      'Step through with the arrows below the board or with the arrow keys, or tap a move in the “Game” tab: The coach shows its verdict, the reply of your opponent and its recommendation.') }));
    return card;
  }

  /** Reiter „Training“, Abschnitt Fortschritt: die zuletzt eingelesenen Partien und der Einstieg zum Einlesen. */
  function importsBlock() {
    const list = SC.Profile.importList(P);
    const out = [
      h('div', { class: 'h3', id: 'importsTitle', text: t('Eingelesene Partien', 'Imported games') }),
      h('p', { class: 'help', id: 'importsInfo', text: list.length
        ? t('Partien, die du anderswo gespielt und hier eingelesen hast. Sie zählen nicht zur Bilanz oben. Antippen bespricht eine Partie noch einmal.', 'Games you played elsewhere and imported here. They do not count toward the record above. Tap a game to review it again.')
        : t('Hast du anderswo gespielt, etwa auf Chess.com oder Lichess? Lies die Partie ein, und der Coach bespricht sie mit dir.', 'Did you play somewhere else, for example on Chess.com or Lichess? Import the game, and the coach reviews it with you.') }),
    ];
    if (list.length) {
      out.push(h('ul', { class: 'branches', id: 'importList' }, list.map((e) => {
        const hd = { White: e.white, Black: e.black }, names = importPairing(hd, 22);
        const meta = [importDate(e.date), e.acc !== null ? t(`Genauigkeit ${pct(e.acc)}`, `accuracy ${pct(e.acc)}`) : '',
          e.op !== 'frei' && knownOpening(e.op) ? openingById(e.op).name : t('ohne Eröffnungsbuch', 'no opening book')].filter(Boolean).join(' · ');
        return h('li', { class: 'branch', 'data-import': e.id },
          h('button', { type: 'button', class: 'linkbtn', text: names, 'aria-label': t(`${names} noch einmal besprechen`, `Review ${names} again`), onclick: () => openImport({ entry: e }) }),
          h('span', { class: 'muted imp-meta', text: meta }));
      })));
    }
    out.push(h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn btn-small', id: 'btnImportTrain', text: t('Eigene Partie einlesen …', 'Import a game of your own…'), onclick: () => openImport() })));
    return out;
  }

  /** Einstellungen, „Datenschutz“: was das Einlesen auf dem Gerät gemerkt hat, mit einer Schaltfläche zum Löschen. */
  function importStoredBlock() {
    const names = SC.Profile.importNames(P), n = SC.Profile.importList(P).length;
    if (!names.length && !n) return null;
    const parts = [];
    if (names.length) {
      const shown = names.map((x) => clip(x, 24)).join(', ');
      parts.push(t(`${names.length === 1 ? 'dein Name' : 'deine Namen'} aus eingelesenen Partien (${shown})`, `${names.length === 1 ? 'your name' : 'your names'} from imported games (${shown})`));
    }
    if (n) parts.push(t(`${n} eingelesene ${n === 1 ? 'Partie' : 'Partien'}`, `${n} imported ${n === 1 ? 'game' : 'games'}`));
    return h('div', { id: 'importStored', 'data-names': String(names.length), 'data-games': String(n) },
      h('p', { class: 'help', text: t('Ebenfalls nur auf diesem Gerät gespeichert: ', 'Also stored on this device only: ') + parts.join(t(' und ', ' and ')) + '.' }),
      h('div', { class: 'actions' },
        h('button', {
          type: 'button', class: 'btn btn-small', id: 'btnClearImports', text: t('Namen und eingelesene Partien löschen', 'Delete names and imported games'),
          onclick: () => {
            SC.Profile.importsClear(P);
            save(); renderTrain(); openSettings();
            $('btnReset').focus();
            $('announce').textContent = t('Namen und eingelesene Partien sind gelöscht.', 'Names and imported games have been deleted.');
          },
        })));
  }

  // ---------- Endspiel-Grundlagen ----------
  // Lektionen, Aufgaben und Urteile stehen in endgames.js (SC.Endgames, exaktes Wissen aus tablebase.js); hier stehen
  // Ablauf und Anzeige. Eine Lektion ist ein Training wie die anderen (T.kind === 'endgame'): Die laufende Partie wird
  // unterbrochen und bleibt gesichert. Eine Aufgabe beginnt aber nicht in der Grundstellung, und in manchen zieht
  // Schwarz zuerst. Deshalb hat sie ein eigenes kleines Spielobjekt (egGame: `start` ist die Stellung der Aufgabe) mit
  // eigenem Zustand in G.endgame. Brett, Blättern und Zugliste arbeiten damit; Buch, Analyse und Urteile des Coachs
  // bleiben außen vor. Gerechnet wird im Rechenkern des Gegners (oppEngine, Befehle „eg.…“) – nie im Rechenkern des
  // Coachs. Gemerkt werden nur Kennungen, Züge (UCI) und Textpaare { de, en }; Text entsteht erst beim Anzeigen.
  // Nach dem Neuladen steht wieder die unterbrochene Partie da; der Fortschritt (P.endgames) bleibt.
  //
  // G.endgame = { lesson, stage: 'intro' | 'play' | 'done', step, ex: Aufgabe aus eg.start, st: Stand (state 'running' |
  //   'solved' | 'failed', reason, text, movesUsed, movesLeft, budget), verdicts: { Halbzug: Urteil }, busy: Antwort des
  //   Rechenkerns steht aus, hint: { at, level, texts, from, move, squares } | null, hints, undos, score, loading: Stufe,
  //   die gerade vorbereitet wird | null, error }

  const EG = SC.Endgames || null;
  const EG_OWNER = 'endgame';
  const EG_LESSONS = EG ? EG.lessons() : [];
  const egLesson = (id) => EG_LESSONS.find((l) => l.id === id) || null;
  const egSay = (pair) => (EG ? EG.say(pair) : '');
  const egName = () => t('Endspiel-Grundlagen', 'Endgame basics');
  const egTitle = (id) => { const l = egLesson(id); return l ? egSay(l.title) : ''; };
  const egOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  /** Lernstand einer Lektion: { done: gelöste Aufgaben der Reihe nach, best: beste Wertung, t }. */
  const egProgress = (id) => (P.endgames && egOwn(P.endgames, id) && P.endgames[id]) || { done: 0, best: 0, t: 0 };
  /** Zählt mit jedem Auftrag und jedem Wechsel hoch: Antworten des Rechenkerns, die zu einem älteren Stand gehören, verfallen. */
  let egSeq = 0;
  /** Zuletzt gestellte Ausgangsstellung je Lektion und Stufe (manche Stufen haben nur wenige): nicht zweimal hintereinander. */
  const egLastFen = {};
  /** Auftrag an die Endspiel-Logik – im Rechenkern des Gegners, mit eigenem Auftraggeber. */
  const egRequest = (cmd, args) => oppEngine.request(cmd, args, EG_OWNER);
  const egWords = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const egMovesWord = (n) => t(egWords(n, 'Zug', 'Züge'), egWords(n, 'move', 'moves'));
  const egListText = (list) => (list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + t(' und ', ' and ') + list[list.length - 1]);
  const SQ_NAME = /^[a-h][1-8]$/;

  /**
   * Beispielstellung je Lektion für die Einführung: Sie zeigt die Methode, bevor die erste Aufgabe kommt.
   * `arrow`: ein Zug als Pfeil, `ring`: Felder mit Ring, `zone`: getönte Felder ('square' = Bauernquadrat, 'keys' =
   * Schlüsselfelder, aus endgames.js berechnet), `flip`: Brett aus Sicht von Schwarz. `text` beschreibt das Gezeigte.
   */
  const EG_DEMO = {
    ladder: {
      fen: '8/8/8/3k4/R7/1R6/8/4K3 w - - 0 1', arrow: 'b3b5',
      text: () => t('Auf dem Brett: Der Turm auf a4 sperrt die vierte Reihe. Der Turm auf b3 gibt als Nächstes auf b5 Schach (Pfeil) – der König muss eine Reihe zurück.',
        'On the board: The rook on a4 cuts off the fourth rank. The rook on b3 gives check on b5 next (arrow) – the king has to go back one rank.'),
    },
    queen: {
      fen: '8/8/3k4/8/4Q3/8/8/4K3 w - - 0 1', ring: ['e4'],
      text: () => t('Auf dem Brett: Die Dame auf e4 (Ring) steht einen Springersprung vom König auf d6 entfernt. Der König kann die Dame nicht angreifen und kommt nicht an ihr vorbei.',
        'On the board: The queen on e4 (ring) is a knight’s move away from the king on d6. The king cannot attack the queen and cannot get past it.'),
    },
    rook: {
      fen: '8/8/3k4/8/3K4/8/7R/8 w - - 0 1', arrow: 'h2h6',
      text: () => t('Auf dem Brett: Die Könige stehen sich auf d4 und d6 gegenüber. Jetzt treibt das Turmschach auf h6 (Pfeil) den schwarzen König eine Reihe zurück.',
        'On the board: The kings face each other on d4 and d6. Now the rook check on h6 (arrow) drives the black king back one rank.'),
    },
    square: {
      fen: '8/8/8/8/P4k2/8/8/7K b - - 0 1', zone: 'square',
      text: (sq) => t(`Auf dem Brett: das Quadrat des Bauern auf a4 – die getönten Felder von ${egCorners(sq).join(' bis ')}. Der schwarze König auf f4 steht draußen, ist aber am Zug: Er tritt hinein und holt den Bauern ein.`,
        `On the board: the square of the pawn on a4 – the shaded squares from ${egCorners(sq).join(' to ')}. The black king on f4 is outside, but it is Black’s move: the king steps inside and catches the pawn.`),
    },
    pawn: {
      fen: '8/8/4k3/8/4K3/4P3/8/8 b - - 0 1', zone: 'keys',
      text: (sq) => t(`Auf dem Brett: Die Schlüsselfelder des Bauern auf e3 sind ${egListText(sq)} (getönt). Erreicht dein König eines davon, gewinnst du. Hier stehen sich die Könige gegenüber, und Schwarz ist am Zug: Sein König muss zur Seite.`,
        `On the board: The key squares of the pawn on e3 are ${egListText(sq)} (shaded). If your king reaches one of them, you win. Here the kings face each other and it is Black’s move: the black king has to step aside.`),
    },
    draw: {
      fen: '8/8/4k3/8/4K3/4P3/8/8 w - - 0 1', zone: 'keys', flip: true,
      text: (sq) => t(`Auf dem Brett (du bist Schwarz): Dein König steht dem weißen König direkt gegenüber, und Weiß ist am Zug – das ist die Opposition. Die getönten Felder ${egListText(sq)} darf der weiße König nicht erreichen.`,
        `On the board (you are Black): Your king faces the white king directly and it is White’s move – that is the opposition. The white king must not reach the shaded squares ${egListText(sq)}.`),
    },
  };
  /** Getönte Felder der Beispielstellung (Namen wie „e5“), sortiert nach Reihe und Linie. */
  function egDemoZone(lessonId) {
    const demo = EG_DEMO[lessonId];
    if (!EG || !demo || !demo.zone) return [];
    return egSquares(demo.zone === 'square' ? EG.squareOf(demo.fen) : EG.keySquares(demo.fen));
  }
  /** Geprüfte Feldnamen, sortiert von a1 nach h8. */
  function egSquares(list) {
    const out = (Array.isArray(list) ? list : []).filter((x, i, a) => typeof x === 'string' && SQ_NAME.test(x) && a.indexOf(x) === i).slice(0, 64);
    return out.sort((a, b) => (a[1] === b[1] ? (a < b ? -1 : 1) : a[1] < b[1] ? -1 : 1));
  }
  /** Gegenüberliegende Ecken einer Feldergruppe: ['a4', 'e8']. */
  function egCorners(squares) {
    if (!squares.length) return ['', ''];
    const files = squares.map((x) => x[0]).sort(), ranks = squares.map((x) => x[1]).sort();
    return [files[0] + ranks[0], files[files.length - 1] + ranks[ranks.length - 1]];
  }

  // ----- Spielobjekt und Notation -----

  function egGame(fen, userSide, state) {
    return {
      gen: (G ? G.gen : 0) + 1, id: '', start: fen, moves: [], sans: [], sanEn: [], turns: {}, fb: {}, evals: {},
      pos: new C.Position(fen), opening: freeOpening(), book: null, userSide, level: S.level,
      status: 'idle', result: null, view: null, preview: null, an: {}, anP: {}, hint: 0, selCand: null, proposal: null,
      endgame: Object.assign({
        lesson: '', stage: 'intro', step: -1, ex: null, st: null, verdicts: {}, busy: false, hint: null, hints: 0, undos: 0, score: 0,
        loading: null, error: false, unlocked: false, drawn: '', scene: '',
      }, state),
    };
  }
  /** Zieht in der Ausgangsstellung Schwarz zuerst, beginnt die Zählung mit „1… “. */
  const egOffset = (g) => (String(g.start).split(' ')[1] === 'b' ? 1 : 0);
  /** Zugnummer und Zug, z. B. „1… Kd7“ oder „2. Kc5“. */
  function egMoveLabel(g, i) {
    const a = i + egOffset(g);
    return (Math.floor(a / 2) + 1) + (a % 2 === 0 ? '. ' : '… ') + g.sans[i];
  }
  /** Die Zugfolge der Aufgabe zum Antippen; eigene Züge sind unterstrichen. */
  function egLine(g, current, onPick) {
    const wrap = h('div', { class: 'mainline' }), off = egOffset(g);
    g.sans.forEach((san, i) => {
      const a = i + off;
      if (a % 2 === 0) wrap.appendChild(h('span', { class: 'mv-no', text: (a / 2 + 1) + '.' }));
      else if (i === 0) wrap.appendChild(h('span', { class: 'mv-no', text: ((a - 1) / 2 + 1) + '…' }));
      wrap.appendChild(h('button', {
        type: 'button', class: 'mv' + (i + 1 === current ? ' current' : '') + (i % 2 === 0 ? ' you' : ''),
        text: san, onclick: () => onPick(i + 1), 'aria-current': i + 1 === current ? 'step' : null,
      }));
    });
    return wrap;
  }
  function relocalizeEndgame(g) {
    g.opening = freeOpening();
    g.sans = g.sanEn.map((san) => C.sanDe(san));
  }

  // ----- Antworten des Rechenkerns prüfen -----

  const egPair = (x) => ({ de: x && typeof x.de === 'string' ? x.de.slice(0, 600) : '', en: x && typeof x.en === 'string' ? x.en.slice(0, 600) : '' });
  const egInt = (x, lo, hi, dflt) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : dflt);
  /** Die Aufgabe bleibt, wie sie ist (sie geht so an den Rechenkern zurück); geprüft wird, ob sie zur Bestellung passt. */
  function egExercise(ex, lessonId, step) {
    if (!ex || typeof ex !== 'object' || ex.lesson !== lessonId || ex.step !== step || typeof ex.fen !== 'string' || ex.fen.length > 90) return null;
    if (!Number.isInteger(ex.seed) || !Number.isInteger(ex.budget) || ex.budget < 1 || ex.budget > 200) return null;
    if (ex.userSide !== C.WHITE && ex.userSide !== C.BLACK) return null;
    try {
      const pos = new C.Position(ex.fen);
      if (pos.side !== ex.userSide || !pos.legal().length) return null;
    } catch (err) { return null; }
    return ex;
  }
  function egVerdict(v) {
    return {
      quality: EG.QUALITY.includes(v.quality) ? v.quality : 'good', text: egPair(v.text),
      pattern: typeof v.pattern === 'string' ? v.pattern.slice(0, 40) : '', lost: typeof v.lost === 'string' ? v.lost.slice(0, 20) : null,
    };
  }
  function egStatus(st, ex) {
    st = st && typeof st === 'object' ? st : {};
    const used = egInt(st.movesUsed, 0, 999, 0);
    return {
      state: ['solved', 'failed'].includes(st.state) ? st.state : 'running', reason: typeof st.reason === 'string' ? st.reason.slice(0, 40) : null,
      text: egPair(st.text), movesUsed: used, movesLeft: egInt(st.movesLeft, 0, 999, Math.max(0, ex.budget - used)), budget: ex.budget,
    };
  }
  /** Stand einer laufenden Aufgabe, in der der Lernende am Zug ist – ohne Rechenkern: Er hat jeden zweiten Zug gemacht. */
  function egRunning(g) {
    const ex = g.endgame.ex, used = Math.ceil(g.moves.length / 2);
    return { state: 'running', reason: null, text: egPair(null), movesUsed: used, movesLeft: Math.max(0, ex.budget - used), budget: ex.budget };
  }

  // ----- Ablauf -----

  /** Erzeugt die Endspieltabellen im Hintergrund, sobald der Lernende beim Training ist (einmal je Rechenkern). */
  let egWarmed = null;
  function egWarm() {
    if (!EG || !oppEngine || oppEngine.inline || !oppEngine.worker || egWarmed === oppEngine.worker) return;
    const w = egWarmed = oppEngine.worker;
    egRequest('eg.warm', {}).catch(() => { if (egWarmed === w) egWarmed = null; });
  }

  /** Öffnet eine Lektion: zuerst die Einführung; mit `step` gleich diese Aufgabe (höchstens die nächste offene). */
  function startEndgame(lessonId, step) {
    const lesson = egLesson(lessonId);
    if (!lesson || !oppEngine) return;
    enterTraining('endgame', { lesson: lesson.id, step: -1 });
    egWarm();
    egIntro(true);
    if (Number.isInteger(step)) egLoad(step);
    focusPanel('Coach');
  }

  /** Einführung der Lektion mit Beispielstellung, Merksätzen und den Aufgaben zur Auswahl. */
  function egIntro(quiet) {
    if (!T || T.kind !== 'endgame') return;
    const demo = EG_DEMO[T.lesson] || EG_DEMO.queen;
    egSeq++;
    G = egGame(demo.fen, demo.flip ? C.BLACK : C.WHITE, { lesson: T.lesson, stage: 'intro' });
    T.step = -1;
    board.setFlipped(!!demo.flip);
    selectTab('Coach');
    render();
    if (!quiet) focusPanel('Coach');
    $('announce').textContent = `${egName()}: ${egTitle(T.lesson)}.`;
  }

  const egSeed = () => 1 + Math.floor(Math.random() * 2147480000);
  const EG_RETRIES = 3;

  /** Bereitet eine Aufgabe vor. `seed` nur für „Noch einmal“: derselbe Startwert gibt dieselbe Stellung. */
  function egLoad(step, seed) {
    if (!T || T.kind !== 'endgame' || !G.endgame) return;
    const lesson = egLesson(T.lesson), E = G.endgame, g = G;
    step = Math.max(0, Math.min(lesson.steps - 1, egProgress(lesson.id).done, Number.isInteger(step) ? step : 0));
    const seq = ++egSeq, key = lesson.id + ':' + step, repeat = Number.isInteger(seed);
    E.loading = step; E.error = false; E.busy = false; E.hint = null;
    g.status = 'idle'; g.view = null;
    selectTab('Coach');
    render();
    const fresh = () => G === g && seq === egSeq;
    // Treppenmatt: Jede Aufgabe rechnet der Schachcomputer aus – dort höchstens ein zweiter Anlauf
    const retries = lesson.kind === 'KRRK' ? 1 : EG_RETRIES;
    const order = (n, s) => egRequest('eg.start', { lesson: lesson.id, seed: s, step }).then((raw) => {
      if (!fresh()) return;
      const ex = egExercise(raw, lesson.id, step);
      if (!ex) throw new Error('Aufgabe passt nicht');
      if (!repeat && n < retries && egLastFen[key] === ex.fen) { order(n + 1, 1 + (s + 7919) % 2147480000); return; }
      egBegin(ex);
    }).catch(() => {
      if (!fresh()) return;
      E.loading = null; E.error = true;
      // die Aufgabe, die bis eben lief, geht weiter – der Lernende ist am Zug
      if (E.stage === 'play' && E.st && E.st.state === 'running') {
        if (g.moves.length % 2) egTakeBack(g, 1);
        E.st = egRunning(g); g.status = 'user';
      }
      render();
      $('announce').textContent = t('Die Aufgabe ließ sich nicht vorbereiten.', 'The exercise could not be prepared.');
    });
    order(0, repeat ? seed : egSeed());
  }

  function egBegin(ex) {
    const lesson = egLesson(ex.lesson), had = panelHasFocus('Coach');
    egLastFen[ex.lesson + ':' + ex.step] = ex.fen;
    egSeq++;
    G = egGame(ex.fen, ex.userSide, { lesson: ex.lesson, stage: 'play', step: ex.step, ex });
    G.endgame.st = egRunning(G);
    G.status = 'user';
    T.step = ex.step;
    board.setFlipped(ex.userSide === C.BLACK);
    selectTab('Coach');
    render();
    if (had) focusPanel('Coach');
    $('announce').textContent = t(`Aufgabe ${ex.step + 1} von ${lesson.steps}: ${egSay(ex.label)}. Du spielst ${sideWord(ex.userSide)}. ${egSay(ex.task)}`,
      `Exercise ${ex.step + 1} of ${lesson.steps}: ${egSay(ex.label)}. You play ${sideWord(ex.userSide)}. ${egSay(ex.task)}`);
  }
  const panelHasFocus = (name) => { const p = $('panel' + name), a = document.activeElement; return !!a && (a === document.body || p.contains(a) || a === p); };

  /** Nimmt die letzten `n` Halbzüge vom Brett (samt ihrer Urteile). */
  function egTakeBack(g, n) {
    const keep = Math.max(0, g.moves.length - n);
    g.moves.length = keep; g.sans.length = keep; g.sanEn.length = keep;
    g.pos = C.replay(g.start, g.moves);
    for (const k of Object.keys(g.endgame.verdicts)) if (+k >= keep) delete g.endgame.verdicts[k];
  }

  /** Zug des Lernenden: sofort aufs Brett, dann Urteil und Antwort aus dem Rechenkern. */
  function egMove(m) {
    const g = G, E = g.endgame;
    if (E.stage !== 'play' || E.busy || E.loading !== null || !E.st || E.st.state !== 'running') { renderBoard(false); return; }
    const before = g.moves.slice(), ply = before.length, uci = g.pos.uci(m), seq = ++egSeq, t0 = Date.now();
    E.busy = true; E.hint = null; g.status = 'cpu';
    pushMove(m);
    render();
    const fresh = () => G === g && seq === egSeq;
    /** Der Zug gilt nicht (oder der Rechenkern antwortet nicht): zurück auf das Feld, der Lernende ist wieder am Zug. */
    const refuse = (text) => {
      egTakeBack(g, g.moves.length - ply);
      E.busy = false; g.status = 'user';
      render();
      $('announce').textContent = text;
    };
    egRequest('eg.turn', { exercise: E.ex, moves: before, move: uci }).then(async (r) => {
      if (!fresh()) return;
      if (!r || !r.verdict) { refuse(t('Dieser Zug ist nicht möglich.', 'This move is not possible.')); return; }
      const verdict = E.verdicts[ply] = egVerdict(r.verdict);
      const reply = r.reply && typeof r.reply.move === 'string' ? g.pos.moveFromUci(r.reply.move) : 0;
      let heard = egSay(verdict.text);
      if (reply) {
        // das Urteil steht schon da, während der Gegner „überlegt“
        renderCoach(); renderGame();
        await delay(Math.max(0, 600 - (Date.now() - t0)));
        if (!fresh()) return;
        pushMove(reply);
        heard += ' ' + t(`${sideWord(g.userSide ^ 1)} antwortet ${g.sans[g.sans.length - 1]}.`, `${sideWord(g.userSide ^ 1)} replies ${g.sans[g.sans.length - 1]}.`);
      }
      E.busy = false;
      E.st = egStatus(reply ? r.after : r.status, E.ex);
      if (E.st.state === 'running') {
        g.status = 'user';
        render();
        $('announce').textContent = heard;
      } else egFinish(heard);
    }).catch(() => { if (fresh()) refuse(t('Der Zug ließ sich nicht prüfen. Versuch es noch einmal.', 'The move could not be checked. Try again.')); });
  }

  /** Aufgabe gelöst oder gescheitert: Ergebnis im Lernstand eintragen und die Ergebniskarte zeigen. */
  function egFinish(heard) {
    const g = G, E = g.endgame, ex = E.ex, st = E.st, solved = st.state === 'solved';
    const before = egProgress(ex.lesson).done;
    // zurückgenommene Züge zählen in der Wertung mit
    const counted = Object.assign({}, st, { movesUsed: st.movesUsed + E.undos });
    E.stage = 'done'; E.hint = null; g.status = 'idle';
    E.score = solved ? EG.score(ex, counted.movesUsed) : 0;
    P.endgames = EG.record(P.endgames, ex, counted, Date.now());
    E.unlocked = egProgress(ex.lesson).done > before;
    sound(solved ? 'good' : 'bad');
    selectTab('Coach');
    render();
    $('announce').textContent = (heard ? heard + ' ' : '') + egSay(st.text);
    save();
  }

  /** Zurücknehmen geht, solange die Aufgabe läuft – und nach einem Fehlschlag, um den letzten Zug besser zu machen. */
  function egCanUndo() {
    const E = G && G.endgame;
    return !!E && !!E.ex && !E.busy && E.loading === null && G.moves.length > 0 && (E.stage === 'play' || (E.stage === 'done' && E.st.state === 'failed'));
  }
  /** „Zug zurück“: der letzte eigene Zug samt Antwort. Jeder zurückgenommene Zug zählt in der Wertung als gespielter Zug. */
  function egUndo() {
    if (!egCanUndo()) return;
    const g = G, E = g.endgame;
    egSeq++;
    egTakeBack(g, g.moves.length % 2 === 0 ? 2 : 1);
    E.undos++; E.stage = 'play'; E.hint = null; E.score = 0; E.unlocked = false;
    E.st = egRunning(g);
    g.status = 'user'; g.view = null;
    render();
    $('announce').textContent = t('Zug zurückgenommen. Du bist am Zug.', 'Move taken back. It is your move.');
  }

  /** Tipp in drei Stufen: Idee, Figur, Zug. Die Stufen gelten für die Stellung, in der gefragt wurde. */
  function egHint() {
    const g = G, E = g.endgame;
    if (!E || E.stage !== 'play' || E.busy || E.loading !== null || g.status !== 'user') return;
    const at = g.moves.length, have = E.hint && E.hint.at === at ? E.hint : null;
    g.view = null;
    selectTab('Coach');
    if (have && have.level >= 3) { render(); return; }
    const level = (have ? have.level : 0) + 1, seq = ++egSeq;
    egRequest('eg.hint', { exercise: E.ex, moves: g.moves.slice(), level }).then((r) => {
      if (G !== g || seq !== egSeq || !r || typeof r !== 'object') return;
      const move = typeof r.move === 'string' && g.pos.moveFromUci(r.move) ? r.move : null;
      const texts = Object.assign({}, have ? have.texts : null);
      texts[level] = egPair(r.text);
      E.hint = {
        at, level, texts, from: typeof r.from === 'string' && SQ_NAME.test(r.from) ? r.from : null, move,
        squares: egSquares(r.squares),
      };
      if (!have) E.hints++;
      render();
      $('announce').textContent = t('Tipp: ', 'Hint: ') + egSay(texts[level]) + ' ' + egHintMarks(E);
    }).catch(() => { /* ohne Tipp geht es weiter */ });
  }
  /** Was der Tipp auf dem Brett markiert – als Text, damit es auch ohne Blick aufs Brett ankommt. */
  function egHintMarks(E) {
    const hd = E.hint, parts = [];
    if (!hd) return '';
    if (hd.squares.length) {
      parts.push(E.lesson === 'square'
        ? t(`Getönt ist das Quadrat des Bauern: von ${egCorners(hd.squares).join(' bis ')}.`, `Shaded is the square of the pawn: from ${egCorners(hd.squares).join(' to ')}.`)
        : t(`Getönt ${hd.squares.length === 1 ? 'ist das Schlüsselfeld' : 'sind die Schlüsselfelder'} ${egListText(hd.squares)}.`, `Shaded: the key ${hd.squares.length === 1 ? 'square' : 'squares'} ${egListText(hd.squares)}.`));
    }
    if (hd.level >= 3 && hd.move) parts.push(t('Der Pfeil zeigt den Zug.', 'The arrow shows the move.'));
    else if (hd.level >= 2 && hd.from) parts.push(t(`Das Feld ${hd.from} ist markiert.`, `The square ${hd.from} is marked.`));
    return parts.join(' ');
  }

  /** Markierungen der Lektion auf dem Brett: Beispiel der Einführung oder der Tipp zur aktuellen Stellung. */
  function egOverlay(v, arrows, marks) {
    const E = G.endgame;
    if (!v.live) return;
    if (E.stage === 'intro') {
      const demo = EG_DEMO[E.lesson];
      if (!demo) return;
      for (const name of egDemoZone(E.lesson)) marks.push({ sq: C.sqFromName(name), kind: 'zone' });
      for (const name of demo.ring || []) marks.push({ sq: C.sqFromName(name), kind: 'plan' });
      if (demo.arrow) arrows.push(Object.assign(uciSquares(demo.arrow), { kind: 'plan' }));
      return;
    }
    const hd = E.hint;
    if (E.stage !== 'play' || !hd || hd.at !== G.moves.length) return;
    for (const name of hd.squares) marks.push({ sq: C.sqFromName(name), kind: 'zone' });
    if (hd.level >= 3 && hd.move) arrows.push(Object.assign(uciSquares(hd.move), { kind: 'plan' }));
    else if (hd.level >= 2 && hd.from) marks.push({ sq: C.sqFromName(hd.from), kind: 'plan' });
  }

  // ----- Anzeige -----

  /** Urteil als Schild wie bei den Zügen einer Partie; „dauert länger“ gibt es nur hier. */
  function egBadge(verdict) {
    const q = verdict.quality === 'slow' ? { label: t('Dauert länger', 'Takes longer'), glyph: '?!', tone: 'warn' }
      : Coach.QUALITY[verdict.quality] || Coach.QUALITY.good;
    return h('span', { class: 'badge ' + q.tone, 'data-quality': verdict.quality }, q.label, q.glyph ? h('b', { text: ' ' + q.glyph }) : null);
  }
  const egDot = (verdict) => (!verdict ? '' : verdict.quality === 'slow' ? 'inacc' : verdict.quality);
  const egSolvedText = (lesson, done) => (done >= lesson.steps
    ? t(`Alle ${lesson.steps} Aufgaben gelöst`, `All ${lesson.steps} exercises solved`)
    : t(`${done} von ${lesson.steps} Aufgaben gelöst`, `${done} of ${lesson.steps} exercises solved`));

  /** Die Aufgaben einer Lektion mit Stand: gelöste bleiben wiederholbar, die nächste ist offen, spätere sind noch gesperrt. */
  function egSteps(lesson, where) {
    const done = egProgress(lesson.id).done, E = G.endgame;
    return h('ol', { class: 'eg-steps', id: where + 'Steps', role: 'list' }, lesson.exercises.map((x, i) => {
      const state = i < done ? 'done' : i === done ? 'next' : 'locked';
      const running = !!E && E.lesson === lesson.id && E.stage !== 'intro' && E.step === i;
      const label = egSay(x.label), word = state === 'done' ? t('Wiederholen', 'Repeat') : t('Starten', 'Start');
      return h('li', { class: 'eg-step eg-' + state, 'data-step': String(i), 'data-state': state, 'aria-current': running ? 'step' : null },
        h('span', { class: 'path-mark', 'aria-hidden': 'true', text: state === 'done' ? '✓' : String(i + 1) }),
        h('span', { class: 'eg-step-title' }, h('span', { class: 'sr-only', text: t(`Aufgabe ${i + 1}: `, `Exercise ${i + 1}: `) }), label),
        h('span', { class: 'tag eg-step-state', text: running ? t('Läuft gerade', 'In progress') : state === 'done' ? t('Gelöst', 'Solved') : state === 'next' ? t('Als Nächstes', 'Up next') : t('Noch gesperrt', 'Still locked') }),
        state === 'locked' ? null : h('button', {
          type: 'button', class: 'btn btn-small' + (state === 'next' ? '' : ' btn-quiet'), 'data-act': 'eg-step', 'data-fk': where + 'Step' + i, 'data-step': String(i),
          text: word, 'aria-label': t(`Aufgabe ${i + 1} ${state === 'done' ? 'wiederholen' : 'starten'}: ${label}`, `${word} exercise ${i + 1}: ${label}`),
          onclick: () => { egLoad(i); focusPanel('Coach'); },
        }));
    }));
  }

  /** Karte der Lektion im Reiter „Coach“: Einführung, laufende Aufgabe oder Ergebnis. */
  function egCard() {
    const g = G, E = g.endgame, lesson = egLesson(E.lesson), prog = egProgress(lesson.id);
    const btn = (act, cls, text, onclick, extra) => h('button', Object.assign({ type: 'button', class: 'btn btn-small' + (cls ? ' ' + cls : ''), 'data-act': act, 'data-fk': act, text, onclick }, extra));
    const back = (cls) => btn('train-stop', cls, t('Zurück zur Partie', 'Back to the game'), leaveTraining);
    const waiting = E.loading !== null ? h('p', { class: 'muted thinking', id: 'egLoading', role: 'status', text: t(`Aufgabe ${E.loading + 1} wird vorbereitet`, `Preparing exercise ${E.loading + 1}`) }) : null;
    const failed = E.error ? h('div', { class: 'alert', role: 'alert', id: 'egError' }, h('p', { text: t('Die Aufgabe ließ sich nicht vorbereiten. Versuch es noch einmal.', 'The exercise could not be prepared. Try again.') })) : null;

    if (E.stage === 'intro') {
      const demo = EG_DEMO[lesson.id], next = Math.min(prog.done, lesson.steps - 1), all = prog.done >= lesson.steps;
      const acts = h('div', { class: 'actions' },
        btn('eg-start', 'btn-primary', all ? t('Aufgabe 1 wiederholen', 'Repeat exercise 1') : t(`Aufgabe ${next + 1} starten`, `Start exercise ${next + 1}`), () => { egLoad(all ? 0 : next); focusPanel('Coach'); }, { disabled: E.loading !== null }),
        back('btn-quiet'));
      const card = h('section', { class: 'card eg', id: 'egCard', 'data-state': 'intro', 'data-lesson': lesson.id, 'data-done': String(prog.done) },
        h('div', { class: 'kicker kicker-coach', text: t(`${egName()} · Lektion ${EG_LESSONS.indexOf(lesson) + 1} von ${EG_LESSONS.length}`, `${egName()} · Lesson ${EG_LESSONS.indexOf(lesson) + 1} of ${EG_LESSONS.length}`) }),
        h('h2', { class: 'h2', id: 'egTitle', text: egSay(lesson.title) }),
        h('div', { class: 'taglist' },
          h('span', { class: 'tag', text: difficulty(lesson.difficulty) }),
          h('span', { class: 'tag', id: 'egSolved', text: egSolvedText(lesson, prog.done) })),
        // wer die Lektion schon kennt, soll nicht erst am Text vorbeirollen müssen: Dann stehen die Knöpfe oben
        prog.done ? acts : null,
        h('p', { id: 'egIntro', text: egSay(lesson.intro) }),
        demo ? h('p', { class: 'help', id: 'egDemo', text: demo.text(egDemoZone(lesson.id)) }) : null);
      if (waiting) card.appendChild(waiting);
      if (failed) card.appendChild(failed);
      if (!prog.done) card.appendChild(acts);
      card.appendChild(h('div', { class: 'h3', text: t('Merksätze', 'Rules of thumb') }));
      card.appendChild(h('ul', { class: 'bullets', id: 'egRules' }, lesson.rules.map((r) => h('li', { text: egSay(r) }))));
      card.appendChild(h('div', { class: 'h3', text: t('Die Aufgaben', 'The exercises') }));
      card.appendChild(egSteps(lesson, 'eg'));
      return card;
    }

    const ex = E.ex, st = E.st, done = E.stage === 'done', solved = done && st.state === 'solved';
    const len = g.moves.length, opp = sideWord(g.userSide ^ 1);
    const card = h('section', {
      class: 'card proposal eg' + (done ? (solved ? ' proposal-confirm' : ' proposal-warn') : ''), id: 'egCard', 'data-state': E.stage, 'data-lesson': lesson.id,
      'data-step': String(ex.step), 'data-result': st.state, 'data-reason': st.reason || '', 'data-side': ex.userSide === C.BLACK ? 'b' : 'w',
    },
      h('div', { class: 'kicker kicker-coach', text: t(`${egName()} · Aufgabe ${ex.step + 1} von ${lesson.steps}`, `${egName()} · Exercise ${ex.step + 1} of ${lesson.steps}`) }),
      h('h2', { class: 'h2', id: 'egTitle', text: egSay(ex.label) }),
      h('div', { class: 'taglist' },
        h('span', { class: 'tag', text: egSay(lesson.title) }),
        h('span', { class: 'tag', id: 'egSide', text: t('Du spielst ', 'You play ') + sideWord(ex.userSide) }),
        h('span', { class: 'tag', id: 'egBudget', 'data-left': String(st.movesLeft), text: done
          ? t(`${egMovesWord(st.movesUsed)} gespielt`, `${egMovesWord(st.movesUsed)} played`)
          : t(`noch ${egMovesWord(st.movesLeft)}`, `${egMovesWord(st.movesLeft)} left`) })),
      h('p', { class: 'ask', id: 'egTask', text: egSay(ex.task) }));

    // der Teil, der sich mit jedem Zug ändert
    const part = h('div', { class: 'eg-state', id: 'egState' });
    card.appendChild(part);
    const add = (el) => { part.appendChild(el); return el; };
    const lastOwn = len ? (len % 2 === 0 ? len - 2 : len - 1) : -1, verdict = lastOwn >= 0 ? E.verdicts[lastOwn] : null;
    if (done) {
      add(h('p', { class: 'verdict', id: 'egResult', text: solved ? t('Aufgabe gelöst', 'Exercise solved') : t('Noch nicht geschafft', 'Not solved yet') }));
      add(h('p', { id: 'egResultText', text: egSay(st.text) }));
    }
    if (verdict) {
      add(h('div', { class: 'move-head', id: 'egVerdictHead' }, h('span', { class: 'move-mid', text: egMoveLabel(g, lastOwn) }), egBadge(verdict)));
      add(h('p', { id: 'egVerdict', text: egSay(verdict.text) }));
    }
    if (E.busy) {
      add(h('p', { class: 'muted thinking', id: 'egWait', text: verdict ? t(`${opp} antwortet`, `${opp} is replying`) : t(`Ich prüfe ${g.sans[len - 1]}`, `I am checking ${g.sans[len - 1]}`) }));
    } else if (!done) {
      if (len && len % 2 === 0) add(h('p', { class: 'help', id: 'egReply', text: t(`${opp} hat ${egMoveLabel(g, len - 1)} geantwortet. Du bist am Zug.`, `${opp} has replied ${egMoveLabel(g, len - 1)}. It is your move.`) }));
      else if (!len) add(h('p', { class: 'help', id: 'egGo', text: t('Zieh auf dem Brett. Der Coach sagt dir zu jedem Zug, ob er zur Methode passt.', 'Make your move on the board. After every move the coach tells you whether it fits the method.') }));
      if (g.view !== null) add(h('p', { class: 'help', text: t('Du blätterst gerade in der Zugfolge. Zum Ziehen zurück zur aktuellen Stellung.', 'You are stepping through the moves. To make a move, go back to the current position.') }));
    }
    const hd = !done && E.hint && E.hint.at === len ? E.hint : null;
    if (hd) {
      const box = add(h('div', { class: 'eg-hint', id: 'egHint', 'data-level': String(hd.level) }));
      [1, 2, 3].filter((l) => hd.texts[l]).forEach((l, i) => box.appendChild(h('p', null, i === 0 ? h('b', { text: t('Tipp: ', 'Hint: ') }) : null, egSay(hd.texts[l]))));
      const marks = egHintMarks(E);
      if (marks) box.appendChild(h('p', { class: 'eg-marks', id: 'egMarks', text: marks }));
    }
    if (solved) {
      const used = st.movesUsed, undos = E.undos;
      add(h('p', { id: 'egScore', 'data-score': String(E.score), text: t(`Wertung: ${E.score} von 100.`, `Score: ${E.score} out of 100.`)
        + (ex.optimal ? ' ' + t(`Du hast ${egMovesWord(used)} gebraucht, möglich ${ex.optimal === 1 ? 'war' : 'waren'} ${ex.optimal}.`, `You needed ${egMovesWord(used)}; ${ex.optimal} ${ex.optimal === 1 ? 'was' : 'were'} possible.`) : '')
        + (undos ? ' ' + t(`${egWords(undos, 'zurückgenommener Zug zählt', 'zurückgenommene Züge zählen')} mit.`, `${egWords(undos, 'move taken back counts', 'moves taken back count')} as well.`) : '')
        + (E.hints ? ' ' + t('Gelöst mit Tipp.', 'Solved with a hint.') : '') }));
      add(h('p', { class: 'help', id: 'egProgress', 'data-done': String(prog.done), text: (prog.done >= lesson.steps
        ? t(`Alle ${lesson.steps} Aufgaben dieser Lektion sind gelöst.`, `All ${lesson.steps} exercises of this lesson are solved.`)
        : t(`${prog.done} von ${lesson.steps} Aufgaben dieser Lektion gelöst.`, `${prog.done} of ${lesson.steps} exercises of this lesson solved.`))
        + (E.unlocked && prog.done < lesson.steps ? ' ' + t(`Aufgabe ${prog.done + 1} ist jetzt offen.`, `Exercise ${prog.done + 1} is now open.`) : '') }));
    }
    if (waiting) add(waiting);
    if (failed) add(failed);

    const acts = h('div', { class: 'actions' });
    const loading = E.loading !== null;
    if (!done) {
      const level = hd ? hd.level : 0;
      acts.appendChild(btn('eg-hint', 'btn-coach', level === 0 ? t('Tipp', 'Hint') : level === 1 ? t('Welche Figur?', 'Which piece?') : t('Zug zeigen', 'Show the move'), egHint,
        { disabled: E.busy || loading || g.view !== null || level >= 3 }));
      acts.appendChild(btn('eg-undo', '', t('Zug zurück', 'Take back move'), egUndo, { disabled: !egCanUndo() }));
      acts.appendChild(btn('eg-rules', '', t('Merksätze', 'Rules of thumb'), () => { selectTab('Plan'); focusPanel('Plan'); }));
      acts.appendChild(back('btn-quiet'));
    } else {
      const last = ex.step + 1 >= lesson.steps;
      const next = !last && ex.step + 1 <= prog.done ? btn('eg-next', solved ? 'btn-primary' : '', t('Nächste Aufgabe', 'Next exercise'), () => egLoad(ex.step + 1), { disabled: loading }) : null;
      const again = btn('eg-again', solved ? '' : 'btn-primary', t('Noch einmal', 'Again'), () => egLoad(ex.step, ex.seed), { disabled: loading });
      // nach der letzten Aufgabe: die nächste Lektion, in der noch etwas offen ist
      const order = EG_LESSONS.slice(EG_LESSONS.indexOf(lesson) + 1).concat(EG_LESSONS.slice(0, EG_LESSONS.indexOf(lesson)));
      const other = solved && last ? order.find((l) => egProgress(l.id).done < l.steps) : null;
      if (solved) {
        if (next) acts.appendChild(next);
        if (other) acts.appendChild(btn('eg-lesson', 'btn-primary', t(`Nächste Lektion: ${egSay(other.title)}`, `Next lesson: ${egSay(other.title)}`), () => startEndgame(other.id)));
        acts.appendChild(again);
      } else {
        acts.appendChild(again);
        acts.appendChild(btn('eg-undo', '', t('Zug zurück', 'Take back move'), egUndo, { disabled: !egCanUndo() }));
        if (next) acts.appendChild(next);
      }
      acts.appendChild(btn('eg-overview', '', t('Alle Aufgaben', 'All exercises'), () => egIntro()));
      acts.appendChild(back(solved && !next && !other ? 'btn-primary' : 'btn-quiet'));
    }
    card.appendChild(acts);
    if (len) {
      card.appendChild(h('div', { class: 'trap-line', id: 'egLine' },
        h('div', { class: 'kicker', text: t('Zugfolge', 'Moves') }),
        egLine(g, g.view === null ? len : g.view, (i) => setView(i))));
    }
    return card;
  }

  /** Reiter „Strategie“ während einer Lektion: Methode, Merksätze und die Aufgaben. */
  function egPlan(panel) {
    const E = G.endgame, lesson = egLesson(E.lesson), prog = egProgress(lesson.id);
    panel.appendChild(h('h2', { class: 'h2', text: egSay(lesson.title) }));
    panel.appendChild(h('div', { class: 'taglist' },
      h('span', { class: 'tag', text: egName() }), h('span', { class: 'tag', text: difficulty(lesson.difficulty) }),
      h('span', { class: 'tag', text: egSolvedText(lesson, prog.done) })));
    panel.appendChild(h('p', { class: 'prose', text: egSay(lesson.goal) }));
    panel.appendChild(h('p', { class: 'prose', id: 'egPlanIntro', text: egSay(lesson.intro) }));
    panel.appendChild(h('div', { class: 'h3', text: t('Merksätze', 'Rules of thumb') }));
    panel.appendChild(h('ul', { class: 'bullets', id: 'egPlanRules' }, lesson.rules.map((r) => h('li', { text: egSay(r) }))));
    panel.appendChild(h('div', { class: 'h3', text: t('Die Aufgaben', 'The exercises') }));
    panel.appendChild(egSteps(lesson, 'egPlan'));
    panel.appendChild(h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn', text: E.stage === 'intro' ? t('Zur Einführung', 'Go to the introduction') : t('Zur Aufgabe', 'Go to the exercise'), onclick: () => { selectTab('Coach'); focusPanel('Coach'); } }),
      h('button', { type: 'button', class: 'btn', text: t('Zurück zur Partie', 'Back to the game'), onclick: leaveTraining })));
  }

  /** Reiter „Partie“ während einer Lektion: die Züge der Aufgabe mit den Urteilen als Punkten. */
  function egMoves(panel) {
    const g = G, E = g.endgame, lesson = egLesson(E.lesson);
    panel.appendChild(h('div', { class: 'kicker', id: 'gameKicker', text: `${egName()} · ${egSay(lesson.title)}`
      + (E.ex ? t(` · Aufgabe ${E.ex.step + 1}`, ` · Exercise ${E.ex.step + 1}`) : '') }));
    if (!E.ex || !g.moves.length) {
      panel.appendChild(h('p', { class: 'prose muted', text: E.ex ? t('Noch kein Zug gespielt. Hier stehen die Züge der Aufgabe.', 'No move played yet. The moves of the exercise will appear here.')
        : t('Sobald du eine Aufgabe startest, stehen hier ihre Züge.', 'As soon as you start an exercise, its moves will appear here.') }));
      return;
    }
    panel.appendChild(h('div', { class: 'h3', text: t('Mitschrift', 'Move list') }));
    const table = h('div', { class: 'movetable', id: 'egTable' }), off = egOffset(g);
    const cur = g.view === null ? g.moves.length : g.view;
    g.sans.forEach((san, i) => {
      const a = i + off;
      if (a % 2 === 0 || i === 0) table.appendChild(h('span', { class: 'no', text: (Math.floor(a / 2) + 1) + '.' }));
      // Schwarz beginnt: Der Platz des weißen Zugs bleibt leer
      if (i === 0 && off) table.appendChild(h('span', { class: 'mv-gap', 'aria-hidden': 'true', text: '…' }));
      const v = E.verdicts[i];
      table.appendChild(h('button', { type: 'button', class: 'mv' + (cur === i + 1 ? ' current' : ''), onclick: () => setView(i + 1), 'aria-label': egMoveLabel(g, i) },
        h('span', { class: 'q ' + egDot(v) }), san));
    });
    panel.appendChild(table);
    panel.appendChild(h('p', { class: 'help', text: t('Tippe einen Zug an, um die Stellung zu sehen. Die Punkte zeigen, wie gut deine Züge zur Methode passen.', 'Tap a move to see the position. The dots show how well your moves fit the method.') }));
  }

  /** Abschnitt „Endspiel-Grundlagen“ im Reiter „Training“: die Lektionen mit Stand; unabhängig von der Eröffnung. */
  function egSection() {
    if (!EG_LESSONS.length) return null;
    const total = EG_LESSONS.reduce((n, l) => n + l.steps, 0), solved = EG_LESSONS.reduce((n, l) => n + Math.min(l.steps, egProgress(l.id).done), 0);
    return h('section', { class: 'card', id: 'endgameCard', 'data-solved': String(solved), 'data-total': String(total) },
      h('div', { class: 'kicker', text: egName() }),
      h('p', { text: t(`${EG_LESSONS.length} kurze Lektionen für das Ende der Partie: mattsetzen, einen Bauern zur Dame führen, Remis halten. Sie passen zu jeder Eröffnung.`,
        `${EG_LESSONS.length} short lessons for the end of the game: delivering checkmate, queening a pawn, holding a draw. They go with every opening.`) }),
      h('p', { class: 'help', id: 'endgameInfo', text: t(`${solved} von ${total} Aufgaben gelöst.`, `${solved} of ${total} exercises solved.`) }),
      h('ol', { class: 'path', id: 'endgameList', role: 'list' }, EG_LESSONS.map((l, i) => {
        const prog = egProgress(l.id), all = prog.done >= l.steps, title = egSay(l.title);
        const running = !!T && T.kind === 'endgame' && T.lesson === l.id;
        const word = running ? t('Weiter üben', 'Continue practicing') : all ? t('Wiederholen', 'Repeat') : prog.done ? t('Weiter', 'Continue') : t('Starten', 'Start');
        return h('li', { class: 'path-step eg-lesson' + (all ? ' path-done' : ''), 'data-lesson': l.id, 'data-done': String(prog.done), 'data-best': String(prog.best) },
          h('span', { class: 'path-mark', 'aria-hidden': 'true', text: all ? '✓' : String(i + 1) }),
          h('div', { class: 'path-body' },
            h('div', { class: 'path-head' },
              h('span', { class: 'path-title' }, h('span', { class: 'sr-only', text: t(`Lektion ${i + 1}: `, `Lesson ${i + 1}: `) }), title),
              h('span', { class: 'tag path-state', text: difficulty(l.difficulty) })),
            h('p', { class: 'path-text', text: egSay(l.goal) }),
            h('p', { class: 'help path-detail', text: egSolvedText(l, prog.done)
              + (prog.best ? t(` · beste Wertung ${prog.best} von 100`, ` · best score ${prog.best} out of 100`) : '') + (running ? ' · ' + t('Läuft gerade.', 'In progress.') : '') }),
            h('div', { class: 'actions' }, h('button', {
              type: 'button', class: 'btn btn-small' + (all && !running ? ' btn-quiet' : ''), 'data-act': 'eg-open', 'data-lesson': l.id, text: word, 'aria-label': `${word}: ${title}`,
              onclick: () => { if (T && T.kind === 'endgame' && T.lesson === l.id) { selectTab('Coach'); focusPanel('Coach'); } else startEndgame(l.id); },
            }))));
      })));
  }

  /** Führt zum Abschnitt „Endspiel-Grundlagen“ im Reiter „Training“ (auch für das Menü der Mac-App). */
  function showEndgames() {
    selectTab('Train');
    const panel = $('panelTrain'), card = $('endgameCard');
    if (!card) return;
    jumpScroll(panel, Math.max(0, card.offsetTop - panel.offsetTop - 8));
    const first = card.querySelector('button');
    if (first) first.focus({ preventScroll: true }); else panel.focus({ preventScroll: true });
  }

  /** Für Tests und state(): Aufgabe, Stand, Tipp und Urteile der laufenden Lektion. */
  function egState() {
    const E = G.endgame, ex = E.ex, st = E.st;
    const verdicts = {};
    for (const k of Object.keys(E.verdicts)) verdicts[k] = { quality: E.verdicts[k].quality, pattern: E.verdicts[k].pattern, lost: E.verdicts[k].lost };
    return {
      lesson: E.lesson, step: E.step, loading: E.loading, busy: E.busy, hints: E.hints, undos: E.undos, score: E.score, verdicts,
      exercise: ex ? { seed: ex.seed, fen: ex.fen, userSide: ex.userSide, role: ex.role, target: ex.target, budget: ex.budget, optimal: ex.optimal } : null,
      result: st ? st.state : '', reason: st ? st.reason : null, movesLeft: st ? st.movesLeft : null, movesUsed: st ? st.movesUsed : null,
      hint: E.hint ? { at: E.hint.at, level: E.hint.level, from: E.hint.from, move: E.hint.move, squares: E.hint.squares.slice() } : null,
      progress: Object.assign({}, egProgress(E.lesson)),
    };
  }

  // ----- Nach einer Partie: passt eine Lektion zu dem, was auf dem Brett war? -----

  /** Ab so vielen eigenen Zügen mit König und Dame, Turm oder zwei Türmen gegen den blanken König rät der Coach zur Lektion. */
  const EG_SLOW_MATE = 20;
  /**
   * Schaut nur auf Material und Ergebnis der beendeten Partie (kein Rechnen): { lesson, why } oder null.
   * why: 'stalemate' (patt gesetzt statt matt), 'missed' (Matt mit Dame/Turm/zwei Türmen nicht geschafft), 'slow' (erst nach
   * mehr als 20 Zügen), 'pawn-draw' (König und Bauer gegen König nur remis), 'pawn-lost' (König gegen König und Bauer verloren).
   */
  function egAdviceFor(game) {
    if (!EG_LESSONS.length || !game || game.status !== 'over' || !game.result) return null;
    const res = game.result, me = game.userSide, won = res.winner === me, drawn = res.winner < 0;
    const count = (pos) => {
      const out = [{ q: 0, r: 0, p: 0, o: 0 }, { q: 0, r: 0, p: 0, o: 0 }];
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const pc = pos.board[sq], type = pc & 7;
        if (!pc || type === 6) continue;
        out[pc >> 3][type === 5 ? 'q' : type === 4 ? 'r' : type === 1 ? 'p' : 'o']++;
      }
      return out;
    };
    const bare = (c) => !c.q && !c.r && !c.p && !c.o;
    /** Genau das Material einer Lektion? Liefert ihre Kennung ('pawnDown': der Lernende hat nur den König). */
    const kind = (c) => {
      const mine = c[me], theirs = c[me ^ 1];
      if (bare(theirs) && !mine.o && !mine.p) {
        if (mine.q === 1 && !mine.r) return 'queen';
        if (mine.r === 1 && !mine.q) return 'rook';
        if (mine.r === 2 && !mine.q) return 'ladder';
      }
      if (bare(theirs) && mine.p === 1 && !mine.q && !mine.r && !mine.o) return 'pawn';
      if (bare(mine) && theirs.p === 1 && !theirs.q && !theirs.r && !theirs.o) return 'pawnDown';
      return '';
    };
    const seen = {}, mineMoves = {};
    let pos;
    try {
      pos = new C.Position(game.start);
      for (let i = 0; i <= game.moves.length; i++) {
        const k = kind(count(pos));
        if (k) { seen[k] = true; if (pos.side === me && i < game.moves.length) mineMoves[k] = (mineMoves[k] || 0) + 1; }
        if (i === game.moves.length) break;
        const m = pos.moveFromUci(game.moves[i]);
        if (!m) return null;
        pos.make(m);
      }
    } catch (err) { return null; }
    const end = count(pos);
    // patt gesetzt, obwohl der Gegner nur noch den König hatte
    if (res.type === 'patt' && pos.side !== me && bare(end[me ^ 1]) && (end[me].q || end[me].r)) {
      return { lesson: end[me].q ? 'queen' : end[me].r >= 2 ? 'ladder' : 'rook', why: 'stalemate' };
    }
    for (const k of ['queen', 'rook', 'ladder']) {
      if (seen[k] && !won) return { lesson: k, why: 'missed' };
      if (seen[k] && (mineMoves[k] || 0) > EG_SLOW_MATE) return { lesson: k, why: 'slow' };
    }
    if (seen.pawn && drawn) return { lesson: 'pawn', why: 'pawn-draw' };
    if (seen.pawnDown && !won && !drawn) return { lesson: 'draw', why: 'pawn-lost' };
    return null;
  }

  /** Hinweis in der Karte „Partie beendet“: die passende Lektion zum Endspiel dieser Partie – oder nichts. */
  function egAdviceBlock() {
    if (T || !G || G.status !== 'over') return null;
    // einmal je Partiestand ausrechnen: Die Karte wird oft neu gezeichnet
    if (!G.egAdvice || G.egAdvice.n !== G.moves.length) G.egAdvice = { n: G.moves.length, v: egAdviceFor(G) };
    const a = G.egAdvice.v, lesson = a && egLesson(a.lesson);
    if (!lesson) return null;
    const what = {
      queen: t('Das Matt mit der Dame', 'Checkmating with the queen'), rook: t('Das Matt mit dem Turm', 'Checkmating with the rook'),
      ladder: t('Das Treppenmatt mit zwei Türmen', 'The ladder mate with two rooks'),
      pawn: t('Wie du den Bauern sicher zur Dame führst,', 'How to queen the pawn safely'), draw: t('Wie das geht,', 'How that works'),
    }[lesson.id];
    const lead = {
      stalemate: t('Patt statt Matt – das passiert vielen.', 'Stalemate instead of checkmate – that happens to many players.'),
      missed: t('Gegen den blanken König lässt sich das Matt erzwingen.', 'Against a lone king, checkmate can be forced.'),
      slow: t('Gewonnen – aber das Matt hat lange gedauert.', 'You won – but the checkmate took a long time.'),
      'pawn-draw': t('König und Bauer gegen König: Das lässt sich oft gewinnen.', 'King and pawn against king: that can often be won.'),
      'pawn-lost': t('König gegen König und Bauer: Das lässt sich oft noch remis halten.', 'King against king and pawn: that can often still be drawn.'),
    }[a.why];
    return h('div', { class: 'advice', id: 'endgameAdvice', 'data-lesson': lesson.id, 'data-why': a.why },
      h('div', { class: 'kicker kicker-coach', text: t('Tipp für das Endspiel', 'A tip for the endgame') }),
      h('p', { text: lead + ' ' + t(`${what} kannst du unter Training → ${egName()} üben.`, `${what} is something you can practice under Training → ${egName()}.`) }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-small', id: 'endgameAdviceOpen', text: t(`Lektion öffnen: ${egSay(lesson.title)}`, `Open the lesson: ${egSay(lesson.title)}`), onclick: () => startEndgame(lesson.id) })));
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
          : T.kind === 'trap' ? t('Du bist im Fallen-Training.', 'You are in trap training.')
          : T.kind === 'import' ? t('Du siehst dir eine eingelesene Partie an.', 'You are looking at an imported game.')
          : T.kind === 'endgame' ? t(`Du übst gerade: ${egName()} – ${egTitle(T.lesson)}.`, `You are practicing: ${egName()} – ${egTitle(T.lesson)}.`)
          : t(`Du übst gerade: ${G.opening.name}.`, `You are practicing: ${G.opening.name}.`);
      panel.appendChild(h('section', { class: 'card' },
        h('div', { class: 'kicker kicker-coach', text: t('Training läuft', 'Training in progress') }),
        h('p', { text: doing + t(' Deine unterbrochene Partie wartet auf dich.', ' Your interrupted game is waiting for you.') }),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn btn-small btn-primary', text: T.kind === 'import' ? t('Zum Rückblick', 'Go to the review') : t('Zum Training', 'Go to training'), onclick: () => selectTab(T && T.kind === 'study' ? 'Plan' : 'Coach') }),
          h('button', { type: 'button', class: 'btn btn-small', text: T.kind === 'import' ? t('Rückblick beenden', 'End the review') : t('Training beenden', 'End training'), onclick: leaveTraining }))));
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

    // 3. Fallen der gewählten Eröffnung
    if (TRAPS.length) {
      const now = Date.now(), mine = trapsOf(trainOp), n = mine.length;
      const solved = mine.filter(trapSolved).length, dueHere = mine.filter((x) => trapSolved(x) && SC.Profile.trapIsDue(P, x.id, now)).length, dueAll = trapsDue(now).length;
      const running = !!T && T.kind === 'trap' && !T.done;
      panel.appendChild(h('section', { class: 'card', id: 'trapsCard', 'data-op': trainOp, 'data-total': String(n), 'data-solved': String(solved), 'data-due': String(dueAll) },
        h('div', { class: 'kicker', text: t('Fallen', 'Traps') }),
        h('p', { id: 'trapsInfo', text: (n
          ? t(`${n} ${n === 1 ? 'Falle' : 'Fallen'} in dieser Eröffnung, ${solved} auf Anhieb gelöst`, `${n} ${n === 1 ? 'trap' : 'traps'} in this opening, ${solved} solved on the first try`)
            + (dueHere ? t(`, ${dueHere} zur Wiederholung fällig`, `, ${dueHere} due for review`) : '') + '.'
          : t('Zu dieser Eröffnung gibt es noch keine Fallen.', 'There are no traps for this opening yet.'))
          + ' ' + t('Typische Fallen als Aufgaben: Erkenne den verlockenden Fehler – oder bestrafe den des Gegners.', 'Typical traps as exercises: Spot the tempting mistake – or punish the one your opponent makes.') }),
        h('p', { class: 'help', id: 'trapsDueInfo', text: dueAll
          ? t(`Über alle Eröffnungen ${dueAll === 1 ? 'steht 1 Falle' : `stehen ${dueAll} Fallen`} zur Wiederholung an.`, `Across all openings ${dueAll === 1 ? '1 trap is' : `${dueAll} traps are`} due for review.`)
          : t('Über alle Eröffnungen steht gerade keine Falle zur Wiederholung an.', 'Across all openings no trap is due for review right now.') }),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn btn-small', id: 'btnTraps', disabled: !n, text: running && T.scope === 'op' && T.op === trainOp ? t('Fallen weiter üben', 'Continue practicing traps') : t('Fallen üben', 'Practice traps'),
            onclick: () => { if (T && T.kind === 'trap' && !T.done && T.scope === 'op' && T.op === trainOp) { selectTab('Coach'); focusPanel('Coach'); } else startTraps({ op: trainOp }); } }),
          h('button', { type: 'button', class: 'btn btn-small btn-quiet', id: 'btnTrapsDue', disabled: !dueAll, text: t('Alle fälligen Fallen', 'All traps due'), onclick: () => startTraps({ due: true }) }))));
    }

    // 4. Aus Fehlern lernen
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

    // 5. Endspiel-Grundlagen (unabhängig von der gewählten Eröffnung)
    const egCardEl = egSection();
    if (egCardEl) panel.appendChild(egCardEl);

    // 6. Fortschritt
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
    importsBlock().forEach((el) => prog.appendChild(el));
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
    sp.svg.setAttribute('aria-label', G.imported
      ? t('Verlauf der Stellungsbewertung aus deiner Sicht. Oben steht es gut für dich, unten gut für deinen Gegner.', 'Course of the evaluation from your point of view. At the top things look good for you, at the bottom good for your opponent.')
      : t('Verlauf der Stellungsbewertung aus deiner Sicht. Oben steht es gut für dich, unten gut für den Computer.', 'Course of the evaluation from your point of view. At the top things look good for you, at the bottom good for the computer.'));
    const wrap = h('button', { type: 'button', class: 'graph', id: 'evalGraph', title: t('Antippen, um zu dieser Stelle der Partie zu springen', 'Tap to jump to this point of the game'),
      onclick: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const ply = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left - 4) / Math.max(1, r.width - 8))) * last);
        setView(ply >= G.moves.length ? null : ply);
      } }, sp.svg);
    return h('div', null, h('div', { class: 'h3', text: t('Partieverlauf', 'Course of the game') }), wrap,
      h('p', { class: 'help', text: G.imported
        ? t('Oben steht es gut für dich, unten gut für deinen Gegner. Punkte markieren Fehler. Antippen springt zur Stellung.', 'At the top things look good for you, at the bottom good for your opponent. Dots mark mistakes. Tap to jump to the position.')
        : t('Oben steht es gut für dich, unten gut für den Computer. Punkte markieren Fehler. Antippen springt zur Stellung.', 'At the top things look good for you, at the bottom good for the computer. Dots mark mistakes. Tap to jump to the position.') }));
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
    // im Reiter „Training“ stehen die Endspiel-Lektionen: Ihre Tabellen entstehen jetzt im Hintergrund, nicht schon beim Start
    if (name === 'Train') egWarm();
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
   * einer Berechnung beruhen, werden neu gefasst, solange Analyse und Bewertung noch im Arbeitsspeicher liegen
   * (g.an, g.judged). Sonst – etwa nach dem Neuladen – behalten sie ihre Begründung in der Sprache, in der sie
   * berechnet wurde (fb.lang; die Karte „Dein Zug“ weist darauf hin); nur Zugangaben und Titel werden dort erneuert.
   * `std`: Urteile, deren Titel vor dem Wechsel die übliche Bezeichnung ihrer Bewertung war.
   */
  function relocalizeGame(g, std) {
    g.opening = openingById(g.opening.id);
    g.book = SC.Book.forOpening(g.opening);
    g.sans = g.sanEn.map((san) => C.sanDe(san));
    // eine laufende Vorführung im Fallen-Training bleibt stehen und bekommt ihren Titel in der neuen Sprache
    const demo = g.trap && isTrapDemo(g.preview) ? g.preview : null;
    g.preview = demo;
    if (demo) demo.title = trapDemoTitle(demo.kind === 'trap-refute' ? 'refute' : 'solution');
    const sw = g.switches || [];
    // Strategiewechsel: Welche Eröffnung galt, nachdem `n` Wechsel passiert waren?
    const ids = sw.map((x) => x.from).concat([g.opening.id]);
    const stage = (n) => { const o = openingById(ids[Math.max(0, Math.min(n, ids.length - 1))]); return { opening: o, book: SC.Book.forOpening(o) }; };
    const sanOf = (pos, uci) => { const m = pos.moveFromUci(uci); return m ? C.sanDe(pos.san(m)) : ''; };
    const pos = C.replay(g.start, []);

    // Plan, Drohung und Chance einer Stellung, in der der Lernende am Zug ist (wie in beginUserTurn)
    const replan = (ply) => {
      const turn = g.turns[ply];
      if (!turn || !turn.plan || g.drill || g.puzzle || g.trap) return;
      const st = stage(sw.filter((x) => x.ply < ply).length + (turn.switched ? 1 : 0));
      const an = g.an[ply] || null;
      const plan = planFor({ pos, book: st.book, analysis: an, userSide: g.userSide, ply, opening: st.opening });
      if (ply === g.moves.length || plan.source !== 'pending') turn.plan = plan;
      else for (const c of turn.plan.candidates || []) c.sanDe = sanOf(pos, c.uci) || c.sanDe; // Analyse nicht mehr da: wenigstens die Notation
      // ohne Analyse (nach einem Neuladen) lassen sich Chance und Drohung nicht neu fassen: lieber kein Hinweis als einer in
      // der alten Sprache – für die laufende Stellung entsteht er neu, sobald die Analyse da ist
      if (!an) { turn.chance = null; turn.threat = null; return; }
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
        } else if (fb && !fb.pending && g.an[i] && g.judged && g.judged[i] && g.judged[i].uci === uci) {
          // berechnetes Urteil, dessen Analyse noch im Arbeitsspeicher liegt: in der neuen Sprache neu fassen wie in userMove
          g.fb[i] = Coach.judgeMove({ pos, move: m, entry: null, bookEntries: st.book ? st.book.lookup(pos) : [], analysis: g.an[i], played: g.judged[i].played, userSide: g.userSide, ply: i, opening: st.opening });
          g.fb[i].lang = I18n.lang;
        } else if (fb) {
          // ohne Analyse (z. B. nach dem Neuladen) bleibt die Begründung, wie sie ist (fb.lang nennt ihre Sprache, die Karte
          // „Dein Zug“ sagt es dazu); Zugangaben und Titel folgen der Sprache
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
      // der Rückblick einer eingelesenen Partie wird aus den aufbewahrten Berechnungen ganz neu gebaut
      // eine Endspiel-Aufgabe merkt nur Züge und Textpaare: Dort folgt allein die Notation der Sprache
      try { if (g.imported) relocalizeImport(); else if (g.endgame) relocalizeEndgame(g); else relocalizeGame(g, std || new Set()); } catch (err) { /* im Zweifel bleiben einzelne Texte in der alten Sprache */ }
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
    if (IMP) redrawImport(); // ebenso der Dialog „Eigene Partie einlesen“ – auch während die Analyse läuft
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
      h('div', { class: 'h3', text: t('Analyse', 'Analysis') }),
      h('div', { class: 'field' },
        h('label', { class: 'legend', for: 'setAnalysis', text: t('Wer rechnet für den Coach?', 'Who calculates for the coach?') }),
        h('select', { class: 'select', id: 'setAnalysis', value: S.analysis, 'aria-describedby': 'analysisStatus', onchange: (e) => { setAnalysis(e.target.value); save(); } },
          h('option', { value: 'auto', selected: S.analysis === 'auto', text: t('Stockfish (empfohlen)', 'Stockfish (recommended)') }),
          h('option', { value: 'own', selected: S.analysis === 'own', text: t('Eigener Rechenkern', 'Built-in engine') })),
        h('p', { class: 'help', id: 'analysisStatus', role: 'status', 'data-status': analysisStatus(), text: analysisStatusText() }),
        h('p', { class: 'help', text: t('Der Computergegner spielt immer mit dem eigenen Rechenkern; seine Stärke stellst du unter „Neue Partie“ ein.', 'The computer opponent always plays with the built-in engine; you set its strength under “New game”.') })),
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
      importStoredBlock(),
      h('div', { class: 'actions' },
        h('button', {
          type: 'button', class: 'btn btn-small', id: 'btnReset', text: t('Gespeicherte Daten löschen', 'Delete saved data'),
          onclick: async () => {
            closeDialog(d);
            const ok = await confirmDialog(t('Gespeicherte Daten löschen?', 'Delete saved data?'),
              t('Die laufende Partie, dein Lernstand (Partiearchiv, Fehlersammlung, Übungsergebnisse, eingelesene Partien) und alle Einstellungen werden entfernt. Das lässt sich nicht rückgängig machen.', 'The current game, your learning progress (game archive, mistake collection, practice results, imported games) and all settings will be removed. This cannot be undone.'),
              t('Löschen', 'Delete'));
            if (!ok) return;
            try { localStorage.removeItem(STORE_KEY); } catch (err) { /* nichts gespeichert */ }
            // die Sprache bleibt, wie sie gerade ist: sonst stünde die Oberfläche plötzlich in einer anderen
            S = Object.assign(defaults(), { lang: S.lang });
            if (coachEngine && coachEngine.setEnabled) coachEngine.setEnabled(S.analysis !== 'own');
            P = SC.Profile.empty();
            applyTheme(); applySplit(); newGame();
            openWelcome({ first: true }); // alles ist wie beim ersten Start – auch die Begrüßung
          },
        })),
      h('div', { class: 'h3', text: t('Über Schachcoach', 'About Schachcoach') }),
      h('p', { class: 'help', text: t('Version 1.3.4. Figuren: „Chessnut“ von Alexis Luengas (Apache-Lizenz 2.0). Schriften: Bricolage Grotesque und Literata (SIL Open Font License 1.1).', 'Version 1.3.4. Pieces: “Chessnut” by Alexis Luengas (Apache License 2.0). Fonts: Bricolage Grotesque and Literata (SIL Open Font License 1.1).') }),
      h('p', { class: 'help', id: 'aboutStockfish', text: t('Analyse: Stockfish 19 Lite, ein eigenständiges, freies Schachprogramm (GNU General Public License 3). Es liegt unverändert bei; Lizenztext und Fundstelle des Quelltexts stehen im Ordner „stockfish“ der App und in der Datei README.', 'Analysis: Stockfish 19 Lite, an independent, free chess program (GNU General Public License 3). It is included unmodified; the license text and the location of its source code are in the app’s “stockfish” folder and in the README file.') }),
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
        h('li', null, h('b', { text: t('Fallen: ', 'Traps: ') }), t('Zu jeder Eröffnung gibt es typische Fallen als Aufgaben. Mal sollst du einen verlockenden Zug nicht spielen – tust du es doch, zeigt das Brett die Widerlegung –, mal den Fehler des Gegners bestrafen. Als gelöst „auf Anhieb“ zählt nur, was ohne Fehlversuch und ohne Tipp gelingt. Tappst du in einer Partie in eine dieser Fallen, sagt es der Coach nach dem Zug und legt sie dir im Training wieder vor.',
          'For every opening there are typical traps as exercises. Sometimes you are to avoid a tempting move – if you play it anyway, the board shows the refutation – and sometimes you are to punish a mistake of your opponent. Only what works without a wrong attempt and without a hint counts as solved “on the first try”. If you fall for one of these traps in a game, the coach says so after the move and brings it back in training.')),
        h('li', null, h('b', { text: t('Aus Fehlern lernen: ', 'Learn from mistakes: ') }), t('Fehler und grobe Fehler aus deinen Partien werden gesammelt. Im Fehlertraining bekommst du die Stellung noch einmal und suchst den besseren Zug. Gelöste Aufgaben kommen nach einem, vier und zwölf Tagen wieder; nach vier richtigen Lösungen in Folge gelten sie als gelernt.',
          'Mistakes and blunders from your games are collected. In mistake training you get the position once more and look for the better move. Solved exercises come back after one, four and twelve days; after four correct solutions in a row they count as learned.')),
        h('li', { id: 'helpEndgames' }, h('b', { text: t('Endspiel-Grundlagen: ', 'Endgame basics: ') }), t(`${EG_LESSONS.length} Lektionen mit je fünf Aufgaben, unabhängig von der Eröffnung: ${EG_LESSONS.map((l) => egSay(l.title)).join(', ')}. Du ziehst auf dem Brett, und der Coach beurteilt jeden Zug mit exaktem Endspielwissen. „Tipp“ hilft in drei Stufen: Idee, Figur, Zug. „Zug zurück“ nimmt deinen letzten Zug zurück; zurückgenommene Züge zählen in der Wertung mit.`,
          `${EG_LESSONS.length} lessons with five exercises each, independent of the opening: ${EG_LESSONS.map((l) => egSay(l.title)).join(', ')}. You move on the board, and the coach judges every move with exact endgame knowledge. “Hint” helps in three steps: idea, piece, move. “Take back” takes back your last move; moves taken back count toward the score.`)),
        h('li', null, h('b', { text: t('Eigene Partien einlesen: ', 'Importing your own games: ') }), t('Hast du anderswo gespielt, etwa auf Chess.com, auf Lichess oder am Brett? Unter „Eigene Partie einlesen“ (Reiter „Partie“ und „Training“) fügst du die Notation (PGN) ein oder öffnest die Datei. Der Coach rechnet die Partie durch und bespricht sie wie eine Partie aus dieser App; die Fehler kannst du ins Fehlertraining übernehmen. Eingelesene Partien zählen nicht für Lernpfad und Bilanz.',
          'Did you play somewhere else, for example on Chess.com, on Lichess or over the board? Under “Import a game of your own” (“Game” and “Training” tabs) you paste the notation (PGN) or open the file. The coach calculates the game and reviews it like a game from this app; you can add the mistakes to mistake training. Imported games do not count toward the learning path or your record.')),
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
    W = { first: !!opts.first, returning: !!opts.returning, origin: opts.origin || '', draft: opts.draft || null, step: 'ask', answers: Object.assign({}, opts.first ? null : S.about), incomplete: false, next: null, drawn: '' };
    drawWelcome();
    d.addEventListener('close', welcomeClosed, { once: true });
    d.addEventListener('cancel', welcomeCancelled); // dieselbe Funktion: wird nur einmal angemeldet
    showDialog(d);
  }

  /**
   * Escape: Der Einstieg wird sofort geschlossen und als gezeigt gemerkt. Das close-Ereignis des Dialogs käme erst
   * einen Augenblick später – bis dahin gälte der Einstieg noch als offen.
   */
  function welcomeCancelled(e) {
    e.preventDefault();
    closeWelcome();
  }

  /** Schließen auf jedem Weg (Escape, Kreuz, Überspringen, Übernehmen): Der Einstieg gilt als gezeigt. */
  function welcomeClosed() {
    const w = W;
    if (!w) return;
    W = null;
    S.onboarded = true; S.intro = 1;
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
      dialogShell(d, 'welcomeTitle', w.first && !w.returning ? t('Willkommen bei Schachcoach', 'Welcome to Schachcoach') : w.returning ? t('Neu: Empfehlung für dich', 'New: a recommendation for you') : t('Empfehlung für dich', 'A recommendation for you'), [
        h('p', { class: 'prose', text: (w.returning ? t('Deine Einstellungen und dein Lernstand bleiben, wie sie sind, solange du nichts übernimmst. ', 'Your settings and your progress stay as they are unless you accept the suggestion. ') : w.first ? t('Schön, dass du da bist. ', 'Good to have you here. ') : '')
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
      rec.tip ? h('p', { class: 'help', id: 'welcomeTip', text: loc(rec.tip) }) : null,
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
    else if (name === 'import') openImport();
    else if (name === 'endgames') showEndgames();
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
    coachEngine = makeCoachEngine();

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
    initImportDialog();
    window.addEventListener('resize', layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe($('paneBoard'));

    P = SC.Profile.sanitize(stored && stored.profile);
    // Einträge zu Fallen, die es in dieser Fassung nicht (mehr) gibt, fallen weg
    if (TRAPS.length) SC.Profile.pruneTraps(P, TRAPS.map((x) => x.id));
    // Endspiel-Grundlagen: nur bekannte Lektionen, Zahlen in den Grenzen der Lektion
    if (EG) P.endgames = EG.sanitizeProgress(P.endgames);
    applyTheme(); applySplit();
    if (!stored || !stored.game || !restoreGame(stored)) newGame();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    // Einstieg mit Empfehlung: beim ersten Start – und einmal für alle, die die App schon vor dem Einstieg benutzt haben
    if (!S.onboarded) openWelcome({ first: true, returning: !!(stored && stored.settings) });
  }

  window.SchachCoach = {
    command,
    /**
     * Nur für Tests: kleineres Rechenbudget für die Analyse eingelesener Partien, z. B. { timeMs: 60, minDepth: 2, maxMs: 300 }
     * (Felder wie die Optionen von SC.Pgn.reviewPlan; die Grenzen dort gelten weiter). null stellt den Normalzustand her.
     */
    set importBudget(v) { importTestBudget = v && typeof v === 'object' ? v : null; },
    get importBudget() { return importTestBudget; },
    /** Liefert die eingestellte Sprache; mit Angabe ('de' | 'en') wird sie vorher gewechselt. */
    language: (lang) => { if (lang) setLanguage(lang); return I18n.lang; },
    state: () => Object.assign(snapshot(), {
      training: T ? Object.assign({ kind: T.kind, moves: G.moves.slice(), status: G.status, state: G.endgame ? G.endgame.stage : (G.puzzle || G.drill || G.trap || {}).state || '' },
        // Endspiel-Lektion: Aufgabe, Stand, Tipp und Urteile
        G.endgame ? egState() : null,
        // Fallen-Training: Kennung der Aufgabe, Stand in der Lösung, Runde
        G.trap ? { trap: G.trap.item.id, step: G.trap.step, queue: T.queue.slice(), idx: T.idx, preview: G.preview ? G.preview.idx : -1 } : null,
        // Rückblick einer eingelesenen Partie: Seite, Eröffnung, Ausgang, Urteile und Fehler für das Fehlertraining
        G.imported ? { side: G.userSide, opening: G.openingId, book: !!G.book, title: G.title, result: G.result, view: G.view, fb: G.fb, turns: Object.keys(G.turns).length,
          evals: Object.keys(G.evals).length, mistakes: (G.mistakes || []).length, taken: !!(T.imp && T.imp.taken), lang: G.lang } : null) : null,
      /** der Dialog „Eigene Partie einlesen“ (Schritt, Fortschritt der Analyse) oder null */
      import: IMP ? { step: IMP.step, done: IMP.done, total: IMP.total, depth: IMP.depth, side: IMP.side, opening: IMP.opening, games: IMP.games.length } : null,
      /** Analyse des Coachs: Einstellung und was gerade rechnet */
      analysis: { setting: S.analysis, status: analysisStatus(), engine: (coachEngine && coachEngine.engine) || 'own',
        /** je analysierter Stellung der laufenden Partie, wer gerechnet hat */
        by: G ? Object.keys(G.an).reduce((o, k) => { if (G.an[k]) o[k] = G.an[k].engine || 'own'; return o; }, {}) : {} },
      /** zuletzt entfallene Planfrage: { ply, why } (Chance, Drohung, Taktik) oder null */
      planSkip,
      /** die offene Frage des „Vorausdenkens“ (Art und Zustand) oder null */
      quiz: G && G.quiz ? { kind: G.quiz.kind, state: G.quiz.state } : null,
    }),
  };
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => snapshot());
  if (hot && typeof hot.ready === 'function') hot.ready(start);
  else start((hot && hot.data) || {});
})();
