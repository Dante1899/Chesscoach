/* Schachcoach – Anbindung von Stockfish (WebAssembly) für die Analyse des Coachs.
 *
 * Stockfish ist ein eigenständiges Programm unter der GPL-3.0 und liegt unverändert im Ordner web/stockfish/.
 * Es läuft in einem eigenen Web Worker. Diese Datei enthält keinen Stockfish-Code: Sie spricht mit dem
 * Programm ausschließlich über das UCI-Textprotokoll (Textzeilen per postMessage) und übersetzt die Antworten
 * in genau die Ergebnisform, die SC.Engine.run für `analyze` und `evalMove` liefert. Der Coach (coach.js)
 * arbeitet damit unverändert weiter; der Computergegner bleibt beim eigenen Rechenkern.
 *
 *   const sf = SC.SfClient.create({ onReady, onUnavailable });   // meldet genau eines von beiden zuerst
 *   sf.request('analyze', { start, moves, multipv: 3, timeMs: 1100, maxMs: 6000 }).then(...)
 *   sf.request('evalMove', { start, moves, move, timeMs: 450, maxMs: 4000 }).then(...)
 *   sf.cancel();
 *
 *   // Für die App: Weiche mit sicherem Rückfall auf den eigenen Rechenkern
 *   coachEngine = SC.SfClient.route(new EngineClient());
 *
 * Verfügbarkeit: Fehlt WebAssembly, verbietet die Inhaltsrichtlinie (CSP) das Übersetzen oder Laden, fehlt die
 * Datei oder meldet sich das Programm nicht rechtzeitig, ruft `create` `onUnavailable(grund)` auf. Stürzt es
 * später ab oder antwortet nicht mehr, werden alle offenen Aufträge mit einem Fehler abgelehnt, der
 * `sfUnavailable === true` trägt, und `onUnavailable` wird ebenfalls gerufen. Kein Auftrag bleibt hängen.
 *
 * Rechenzeit: Stockfish rechnet bis zur festen Tiefe `depth` (Vorgabe 14). Ist das Richtmaß `timeMs` des
 * Auftrags vorher verstrichen (langsames Gerät), hört es auf, sobald `minDepth` (Vorgabe 10) vollständig
 * erreicht ist, spätestens aber nach `maxMs` (zusätzlich als `movetime` an Stockfish selbst übergeben). Die
 * Tiefenangaben des eigenen Rechenkerns (`depth`, `minDepth` im Auftrag) sind mit denen von Stockfish nicht
 * vergleichbar und werden deshalb nicht übernommen. Gemessen (tests/bench-stockfish-wasm.js, Schreibtischrechner):
 * analyze im Mittel rund 0,6 s statt 0,8 s beim eigenen Rechenkern, evalMove rund 0,1 s statt 0,4 s.
 *
 * Ergebnisse tragen zusätzlich `engine: 'stockfish'`. Die Drohung (`threat`) sucht Stockfish; wie schwer sie
 * wiegt (`gain`), wird mit der ruhigen Bewertung des eigenen Rechenkerns gemessen (siehe threatGain).
 */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  // dieselbe Mattschreibweise wie engine.js und coach.js: MATE − Halbzüge bis zum Matt
  const MATE = 30000, MATE_BOUND = 29000;
  const CP_LIMIT = 20000;
  const CANCELLED = 'abgebrochen';

  const DEFAULTS = {
    /** Pfad des Stockfish-Workers, bezogen auf die Seite (index.html). Die .wasm-Datei liegt daneben. */
    path: 'stockfish/stockfish-19-lite-single.js',
    /** So lange darf das Programm zum Starten brauchen (Laden und Übersetzen von rund 1,8 MB WebAssembly). */
    readyTimeoutMs: 6000,
    /** Rechentiefen von Stockfish; softMs/hardMs gelten nur, wenn der Auftrag keine Zeiten nennt. */
    analyze: { depth: 14, minDepth: 10, softMs: 1100, hardMs: 6000 },
    evalMove: { depth: 14, minDepth: 10, softMs: 450, hardMs: 4000 },
    threat: { depth: 10, minDepth: 6 },
    /**
     * Gegenprobe: Jede Linie wird noch einmal von der Stellung NACH ihrem ersten Zug aus gerechnet (aus Sicht des
     * Gegners). Von der Ausgangsstellung aus hält Stockfish in dieser Tiefe gelegentlich ein Opfer für stark, das
     * einfach widerlegt wird – in einer gemeldeten Partie (Evans-Gambit, 12. De1+?? Lxe1) bis Tiefe 16. Von der
     * Folgestellung aus sieht es die Widerlegung sofort. Fällt die Gegenprobe um `drop` oder mehr schlechter aus,
     * gilt ihr Ergebnis.
     */
    verify: { depth: 12, minDepth: 8, softMs: 160, hardMs: 500, drop: 120, max: 3 },
    /** Obergrenze für einen einzelnen Rechenauftrag an Stockfish, gleichgültig was der Aufrufer verlangt. */
    capMs: 8000,
    /** Bleibt `bestmove` so lange nach Ablauf der Rechenzeit aus, wird `stop` geschickt … */
    graceMs: 1500,
    /** … und kommt auch danach nichts, gilt das Programm als hängengeblieben. */
    stopGraceMs: 3000,
  };

  function unavailable(reason) {
    const err = new Error('Stockfish nicht verfügbar: ' + reason);
    err.sfUnavailable = true;
    err.reason = reason;
    return err;
  }

  /** UCI-Bewertung in die Schreibweise des Coachs: Hundertstel Bauern bzw. MATE − Halbzüge. */
  function toScore(kind, v) {
    if (kind === 'mate') return v > 0 ? MATE - 2 * v + 1 : v < 0 ? -MATE - 2 * v : -MATE;
    return Math.max(-CP_LIMIT, Math.min(CP_LIMIT, v));
  }

  const INFO = /^info .*?\bdepth (\d+) .*?\bmultipv (\d+) .*?\bscore (cp|mate) (-?\d+)( upperbound| lowerbound)?.*? pv (.+)$/;

  /** Zerlegt eine `info`-Zeile; liefert null für alles, was keine vollwertige Variante ist (auch Schrankenwerte). */
  function parseInfo(line) {
    const m = INFO.exec(line);
    if (!m || m[5]) return null;
    return { depth: +m[1], k: +m[2], score: toScore(m[3], +m[4]), pv: m[6].trim().split(/\s+/) };
  }

  /**
   * Der eigene Rechenkern meldet den Gewinn einer Drohung in seinen Rohwerten (Figur ≈ 3 Bauern); die Schwelle
   * des Coachs ist darauf abgestimmt. Stockfish rechnet auf einer gedehnten Skala. Umgerechnet wird über die
   * Eichkurve des eigenen Rechenkerns (rückwärts gelesen); ohne sie bleibt der Wert, wie er ist.
   */
  function toOwnScale(cp) {
    const cal = SC.Engine && SC.Engine.calibrate;
    if (!cal || cp > MATE_BOUND || cp < -MATE_BOUND) return cp;
    const a = Math.abs(cp);
    let lo = 0, hi = 8000;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (cal(mid) < a) lo = mid; else hi = mid;
    }
    const v = Math.round((lo + hi) / 2);
    return cp < 0 ? -v : v;
  }

  /**
   * Gewinn einer Drohung in den Rohwerten des eigenen Rechenkerns (wie dessen `threat.gain`; der Coach meldet
   * eine Drohung ab 180). Der eigene Rechenkern vergleicht dafür Suche und ruhige Bewertung. Mit Stockfish geht
   * das nicht eins zu eins: Sein Netz rechnet eine hängende Figur in der ruhigen Bewertung schon als verloren,
   * und in entschiedenen Stellungen staucht es die Skala. Deshalb werden drei Maße verbunden:
   *   a     – Suche des Gegners (dürfte er sofort noch einmal ziehen) gegen die ruhige Bewertung des eigenen Kerns,
   *   cost  – was das Aussetzen kostet: dieselbe Suche gegen unseren besten Zug,
   *   swing – was die Hauptvariante der Drohung tatsächlich einbringt (ruhige Bewertung des eigenen Kerns
   *           am Ende der Variante gegen die am Anfang).
   * Eine Drohung zählt (Ergebnis ab 180), wenn die Variante deutlich etwas einbringt (swing ≥ 230) und
   * mindestens eines der anderen Maße das bestätigt (≥ 180) – oder wenn beide anderen Maße klar anschlagen
   * (≥ 250) und die Variante nur etwas darunter bleibt (swing ≥ 150).
   * Abgeglichen an 331 Stellungen (tests/bench-positions.json) mit den Meldungen des eigenen Rechenkerns:
   * 73 Stellungen melden beide, 6 nur der eigene Kern, 13 nur diese Regel (meist dieselbe Drohung, die der
   * eigene Kern knapp unter seiner Schwelle sieht).
   * `score`: Suchergebnis des Gegners; `best`: Bewertung unseres besten Zugs; `quiet`/`swing`: null ohne eigenen Kern.
   */
  function threatGain(score, best, quiet, swing) {
    if (score > MATE_BOUND) return score - (quiet === null ? 0 : quiet);
    if (score < -MATE_BOUND) return score;
    const cost = best < -MATE_BOUND ? 0 : toOwnScale(score + Math.min(best, CP_LIMIT));
    if (quiet === null || swing === null) return cost;
    const a = toOwnScale(score) - quiet;
    return Math.round(Math.max(Math.min(swing - 50, Math.max(a, cost)), Math.min(Math.min(a, cost) - 70, swing + 30)));
  }

  /**
   * Ruhige Bewertung des eigenen Rechenkerns für die Stellung `pos` (Gegner am Zug) und ihre Veränderung entlang
   * der Variante `pv` – beides aus Sicht des Gegners. Am Ende der Variante werden Schlagfolgen ausgerechnet
   * (Suche der Tiefe 1 mit Ruhesuche, rund eine Millisekunde).
   */
  function quietSwing(pos, pv) {
    const E = SC.Engine;
    if (!E || !E.evaluate || !E.search) return { quiet: null, swing: null };
    const quiet = E.evaluate(pos);
    let made = 0, end;
    for (const u of pv.slice(0, 8)) {
      const m = pos.moveFromUci(u);
      if (!m) break;
      pos.make(m); made++;
    }
    try {
      if (!pos.legal().length) end = pos.inCheck() ? -MATE : 0;
      else end = E.search(pos, { depth: 1, timeMs: 50 }).score;
    } finally { for (let i = 0; i < made; i++) pos.unmake(); }
    if (made % 2) end = -end;
    return { quiet, swing: end - quiet };
  }

  /** Nur zulässige Züge weiterreichen: Die Variante endet am ersten Zug, den die Stellung nicht erlaubt. */
  function legalPv(pos, ucis) {
    const out = [];
    let made = 0;
    for (const u of ucis.slice(0, 24)) {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)) break;
      const m = pos.moveFromUci(u);
      if (!m) break;
      out.push(u);
      pos.make(m); made++;
    }
    while (made--) pos.unmake();
    return out;
  }

  /** Standardverbindung: Stockfish als Web Worker. Der Ort der .wasm-Datei wird ausdrücklich mitgegeben. */
  function workerTransport(path) {
    return function (h) {
      const base = (root.document && root.document.baseURI) || (root.location && root.location.href) || undefined;
      const wasm = new URL(path.replace(/\.js$/i, '.wasm'), base).href;
      const w = new root.Worker(path + '#' + encodeURIComponent(wasm));
      w.onmessage = (e) => { if (typeof e.data === 'string') e.data.split('\n').forEach(h.line); };
      w.onerror = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        h.error('worker-error' + (e && e.message ? ': ' + String(e.message).slice(0, 120) : ''));
      };
      w.onmessageerror = () => h.error('worker-message-error');
      return {
        post: (line) => w.postMessage(line),
        close: () => { try { w.terminate(); } catch (err) { /* egal */ } },
      };
    };
  }

  class SfClient {
    /**
     * Startet Stockfish. Rückmeldungen: `onReady(client)` sobald Aufträge angenommen werden,
     * `onUnavailable(grund, client)` wenn das nicht gelingt – oder später, falls das Programm ausfällt.
     * Weitere Optionen: `path`, `readyTimeoutMs`, `limits` (Teilmengen von DEFAULTS), `transport` (für Tests).
     */
    static create(opts) { return new SfClient(opts); }

    constructor(opts) {
      opts = opts || {};
      const lim = opts.limits || {};
      this.cfg = Object.assign({}, DEFAULTS, lim, {
        analyze: Object.assign({}, DEFAULTS.analyze, lim.analyze),
        evalMove: Object.assign({}, DEFAULTS.evalMove, lim.evalMove),
        threat: Object.assign({}, DEFAULTS.threat, lim.threat),
        verify: Object.assign({}, DEFAULTS.verify, lim.verify),
      });
      this.path = typeof opts.path === 'string' && opts.path ? opts.path : DEFAULTS.path;
      this.readyTimeoutMs = opts.readyTimeoutMs > 0 ? opts.readyTimeoutMs : DEFAULTS.readyTimeoutMs;
      this.onReady = typeof opts.onReady === 'function' ? opts.onReady : null;
      this.onUnavailable = typeof opts.onUnavailable === 'function' ? opts.onUnavailable : null;
      this.state = 'starting';   // 'starting' | 'ready' | 'dead'
      this.reason = '';
      this.name = '';
      this.queue = [];
      this.job = null;           // laufender Auftrag
      this.search = null;        // laufende Suche (zwischen `go` und `bestmove`)
      this.multipv = 0;
      this.cache = new Map();    // Stellung → letzte Analyse (für den Vergleichszug von evalMove)
      this.link = null;
      this.startTimer = 0;
      this.silent = false;
      // erst nach dem Aufruf starten: Rückmeldungen kommen nie, bevor `create` zurückgekehrt ist
      Promise.resolve().then(() => this._start(opts.transport));
    }

    get ready() { return this.state === 'ready'; }

    // ---------- Start und Ausfall ----------

    _start(transport) {
      if (this.state !== 'starting') return;
      if (!SC.Chess) return this._die('no-chess');
      if (!transport) {
        if (typeof root.WebAssembly !== 'object' || typeof root.WebAssembly.instantiateStreaming !== 'function') return this._die('no-webassembly');
        if (typeof root.Worker !== 'function') return this._die('no-worker');
        transport = workerTransport(this.path);
      }
      try {
        this.link = transport({ line: (l) => this._line(l), error: (why) => this._die(why) });
      } catch (err) {
        return this._die('worker-blocked: ' + String((err && err.message) || err).slice(0, 120));
      }
      // Lädt die .wasm-Datei nicht (falscher Dateityp, CSP, Datei fehlt), bleibt das Programm stumm:
      // dann entscheidet diese Frist.
      this.startTimer = setTimeout(() => this._die('timeout'), this.readyTimeoutMs);
      this._send('uci');
    }

    _send(line) {
      if (!this.link) return;
      try { this.link.post(line); } catch (err) { this._die('post-failed'); }
    }

    _die(reason) {
      if (this.state === 'dead') return;
      this.state = 'dead';
      this.reason = String(reason || 'unknown');
      clearTimeout(this.startTimer);
      if (this.search) { clearTimeout(this.search.softTimer); clearTimeout(this.search.watchdog); }
      if (this.link) { try { this.link.close(); } catch (err) { /* egal */ } this.link = null; }
      const err = unavailable(this.reason);
      const jobs = (this.job ? [this.job] : []).concat(this.queue);
      const search = this.search;
      this.queue = []; this.search = null;
      for (const j of jobs) { j.cancelled = true; j.reject(err); }
      if (search) search.fail(err);
      if (!this.silent && this.onUnavailable) {
        try { this.onUnavailable(this.reason, this); } catch (e) { /* Sache des Aufrufers */ }
      }
    }

    /** Beendet das Programm endgültig und ohne Rückmeldung (z. B. wenn die Analyse abgeschaltet wird). */
    dispose() {
      this.silent = true;
      this._die('disposed');
    }

    // ---------- Zeilen vom Programm ----------

    _line(raw) {
      if (this.state === 'dead') return;
      const line = String(raw).trim();
      if (!line) return;
      if (this.state === 'starting') {
        if (line.startsWith('id name ')) this.name = line.slice(8, 88);
        else if (line === 'uciok') this._send('isready');
        else if (line === 'readyok') {
          clearTimeout(this.startTimer);
          this.state = 'ready';
          if (this.onReady) { try { this.onReady(this); } catch (e) { /* Sache des Aufrufers */ } }
          this._next();
        }
        return;
      }
      const s = this.search;
      if (s) {
        if (line.startsWith('bestmove')) {
          this.search = null;
          clearTimeout(s.softTimer); clearTimeout(s.watchdog);
          s.done(line.split(/\s+/)[1] || '');
          return;
        }
        if (!line.startsWith('info ')) return;
        const info = parseInfo(line);
        if (!info || info.k > s.want) return;
        // Solange eine Tiefe noch läuft, meldet Stockfish die übrigen Linien erneut mit der vorigen Tiefe –
        // in neuer Reihenfolge. Diese Wiederholungen dürfen die fertige Tiefe nicht überschreiben (sonst stünde
        // ein Zug doppelt in den Linien).
        if (info.depth < s.top) return;
        s.top = info.depth;
        let set = s.byDepth.get(info.depth);
        if (!set) { set = []; s.byDepth.set(info.depth, set); }
        set[info.k] = info;
        let full = true;
        for (let k = 1; k <= s.want; k++) if (!set[k]) { full = false; break; }
        if (full) {
          const moves = new Set();
          for (let k = 1; k <= s.want; k++) moves.add(set[k].pv[0]);
          if (moves.size !== s.want) return;                       // nie zwei Linien mit demselben Zug weiterreichen
          s.complete = info.depth;
          s.lines = set.slice(1, s.want + 1);
          if (s.softHit && s.complete >= s.minDepth) this._stop();
        }
        return;
      }
    }

    // ---------- UCI-Bausteine ----------

    _stop() {
      const s = this.search;
      if (!s) return;
      if (!s.stopSent) { s.stopSent = true; this._send('stop'); }
      clearTimeout(s.watchdog);
      s.watchdog = setTimeout(() => this._die('hang'), this.cfg.stopGraceMs);
    }

    /**
     * Eine Suche: `position` + `go`. Liefert { depth, lines[{ k, depth, score, pv }], best } – nur Varianten
     * derselben, vollständig gerechneten Tiefe, denn nur die sind miteinander vergleichbar.
     */
    _go(spec) {
      return new Promise((resolve, reject) => {
        if (this.state !== 'ready') { reject(unavailable(this.reason || 'not-ready')); return; }
        const want = Math.max(1, spec.multipv || 1);
        const hard = Math.max(50, Math.min(this.cfg.capMs, Math.round(spec.hardMs)));
        const soft = Math.max(20, Math.min(hard, Math.round(spec.softMs)));
        const s = {
          want, minDepth: Math.min(spec.minDepth, spec.depth), byDepth: new Map(), top: 0, complete: 0, lines: [], softHit: false, stopSent: false,
          softTimer: 0, watchdog: 0, fail: reject,
          done: (best) => {
            let depth = s.complete, lines = [];
            if (depth) lines = s.lines;
            else {
              // keine Tiefe vollständig (sofort abgebrochen): die tiefste vorhandene Hauptvariante nehmen
              for (const [d, set] of s.byDepth) if (set[1] && d > depth) { depth = d; lines = [set[1]]; }
            }
            resolve({ depth, lines, best: /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(best) ? best : null });
          },
        };
        if (this.multipv !== want) { this.multipv = want; this._send('setoption name MultiPV value ' + want); }
        this._send('position ' + spec.position);
        this.search = s;
        this._send('go depth ' + spec.depth + ' movetime ' + hard + (spec.searchmoves ? ' searchmoves ' + spec.searchmoves.join(' ') : ''));
        s.softTimer = setTimeout(() => { s.softHit = true; if (s.complete >= s.minDepth) this._stop(); }, soft);
        s.watchdog = setTimeout(() => this._stop(), hard + this.cfg.graceMs);
      });
    }

    // ---------- Aufträge ----------

    /** `owner`: optionaler Name des Auftraggebers – seine Aufträge lassen sich mit cancelOwner() gezielt abbrechen. */
    request(cmd, args, owner) {
      return new Promise((resolve, reject) => {
        if (this.state === 'dead') { reject(unavailable(this.reason)); return; }
        this.queue.push({ cmd, args: args || {}, resolve, reject, cancelled: false, owner: owner || '' });
        this._next();
      });
    }

    /** Verwirft alle offenen Aufträge (sie werden mit „abgebrochen“ abgelehnt) und hält die laufende Suche an. */
    cancel() {
      const jobs = (this.job ? [this.job] : []).concat(this.queue);
      this.queue = [];
      for (const j of jobs) { if (!j.cancelled) { j.cancelled = true; j.reject(new Error(CANCELLED)); } }
      this._stop();
    }

    /**
     * Bricht nur die Aufträge eines Auftraggebers ab. Aufträge anderer bleiben in der Warteschlange; gehört die
     * laufende Suche dem Auftraggeber, wird sie angehalten und ihr Ergebnis verworfen.
     */
    cancelOwner(owner) {
      const mine = (j) => j.owner === owner;
      const drop = this.queue.filter(mine);
      this.queue = this.queue.filter((j) => !mine(j));
      const running = this.job && mine(this.job) && !this.job.cancelled ? this.job : null;
      for (const j of drop.concat(running ? [running] : [])) { j.cancelled = true; j.reject(new Error(CANCELLED)); }
      if (running) this._stop();
    }

    _next() {
      if (this.state !== 'ready' || this.job || !this.queue.length) return;
      const job = this.job = this.queue.shift();
      this._run(job)
        .then((res) => { if (!job.cancelled) job.resolve(res); },
          (err) => { if (!job.cancelled) job.reject(err); })
        .then(() => { if (this.job === job) this.job = null; this._next(); });
    }

    async _run(job) {
      const a = job.args;
      if (job.cmd === 'reset') { this.cache.clear(); this._send('ucinewgame'); return true; }
      if (job.cmd !== 'analyze' && job.cmd !== 'evalMove') throw new Error('Stockfish-Anbindung: unbekannter Auftrag ' + job.cmd);
      const C = SC.Chess;
      // An Stockfish geht nur, was die eigene Zugprüfung erzeugt hat – nie Text aus dem Auftrag selbst
      const pos = new C.Position(a.start || C.START_FEN);
      const fen = pos.fen(), moves = [];
      for (const u of a.moves || []) {
        const m = pos.moveFromUci(String(u));
        if (!m) throw new Error('Unzulässiger Zug in der Zugliste: ' + String(u).slice(0, 8));
        moves.push(pos.uci(m));
        pos.make(m);
      }
      const ctx = {
        job, pos, key: fen + '|' + moves.join(' '),
        position: (fen === C.START_FEN ? 'startpos' : 'fen ' + fen) + (moves.length ? ' moves ' + moves.join(' ') : ''),
      };
      return job.cmd === 'analyze' ? this._analyze(ctx, a) : this._evalMove(ctx, a);
    }

    _budget(a, L) {
      const soft = a.timeMs > 0 ? a.timeMs : L.softMs;
      const hard = Math.max(soft, a.maxMs > 0 ? a.maxMs : Math.max(L.hardMs, soft * 4));
      return { soft, hard };
    }

    _line2(pos, l) {
      const pv = legalPv(pos, l.pv);
      return pv.length ? { move: pv[0], score: l.score, raw: l.score, depth: l.depth, pv } : null;
    }

    async _analyze(ctx, a) {
      const pos = ctx.pos, L = this.cfg.analyze, T = this._budget(a, L);
      const legal = pos.legal().length;
      if (!legal) return { lines: [], threat: null, static: 0, depth: 0, engine: 'stockfish' };
      const r = await this._go({
        position: ctx.position, multipv: Math.min(Math.max(1, a.multipv | 0 || 3), legal),
        // vier Fünftel des Richtmaßes für die Linien, der Rest bleibt der Drohung (siehe unten)
        depth: L.depth, minDepth: L.minDepth, softMs: T.soft * 0.8, hardMs: T.hard,
      });
      let lines = r.lines.map((l) => this._line2(pos, l)).filter(Boolean);
      if (!lines.length) {
        // nichts Verwertbares (z. B. sofort abgebrochen): wie der eigene Rechenkern irgendeinen zulässigen Zug liefern
        const u = r.best && pos.moveFromUci(r.best) ? r.best : pos.uci(pos.legal()[0]);
        lines = [{ move: u, score: 0, raw: 0, depth: 0, pv: [u] }];
      }
      // Suchschwankungen ausgleichen: ein Nebenzug darf den besten nicht überholen
      lines.sort((x, y) => y.score - x.score);
      if (lines[0].depth && a.verify !== false) {
        const V = this.cfg.verify;
        for (const l of lines.slice(0, V.max)) {
          if (ctx.job.cancelled) break;
          await this._counter(ctx, l);
        }
        lines.sort((x, y) => y.score - x.score);
      }
      const E = SC.Engine;
      // ruhige Bewertung wie beim eigenen Rechenkern (dessen Eichung bringt sie auf die Skala von Stockfish)
      const out = { lines, threat: null, static: E ? E.calibrate(E.evaluate(pos)) : lines[0].score, depth: lines[0].depth, engine: 'stockfish' };
      if (lines[0].depth) this._remember(ctx.key, lines);
      if (a.threat !== false && !pos.inCheck() && !ctx.job.cancelled) {
        // Was gewänne der Gegner, dürfte er sofort noch einmal ziehen?
        pos.makeNull();
        try {
          if (pos.legal().length) {
            const Lt = this.cfg.threat;
            const t = await this._go({
              position: 'fen ' + pos.fen(), multipv: 1, depth: Lt.depth, minDepth: Lt.minDepth,
              softMs: Math.max(120, T.soft * 0.15), hardMs: Math.max(300, T.hard * 0.2),
            });
            const tl = t.lines[0] && this._line2(pos, t.lines[0]);
            if (tl && tl.depth) {
              const q = quietSwing(pos, tl.pv);
              out.threat = { move: tl.move, score: tl.score, gain: threatGain(tl.score, lines[0].score, q.quiet, q.swing), pv: tl.pv };
            }
          }
        } finally { pos.unmakeNull(); }
      }
      return out;
    }

    async _evalMove(ctx, a) {
      const pos = ctx.pos, L = this.cfg.evalMove, T = this._budget(a, L);
      const uci = String(a.move || '');
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci) || !pos.moveFromUci(uci)) return null;
      const known = this.cache.get(ctx.key);
      const wantRef = a.reference !== false;
      // Der Zug wird in derselben Tiefe gerechnet wie die Analyse der Stellung: nur dann ist der Vergleich fair.
      const depth = known ? known.depth : L.depth;
      const two = wantRef && !known;
      const r = await this._go({
        position: ctx.position, multipv: 1, searchmoves: [uci], depth, minDepth: Math.min(L.minDepth, depth),
        softMs: two ? T.soft / 2 : T.soft, hardMs: two ? T.hard / 2 : T.hard,
      });
      const mine = r.lines[0] && this._line2(pos, r.lines[0]);
      const res = mine && mine.move === uci ? mine : { move: uci, score: 0, raw: 0, depth: 0, pv: [uci] };
      if (res.depth && a.verify !== false && !ctx.job.cancelled) await this._counter(ctx, res);
      res.best = null;
      res.engine = 'stockfish';
      if (!wantRef) return res;
      let ref = known ? known.best : null;
      if (!ref && res.depth && !ctx.job.cancelled) {
        const b = await this._go({ position: ctx.position, multipv: 1, depth: res.depth, minDepth: Math.min(L.minDepth, res.depth), softMs: T.soft / 2, hardMs: T.hard / 2 });
        ref = b.lines[0] && this._line2(pos, b.lines[0]);
      }
      // der Vergleichszug kann nicht schlechter sein als der geprüfte Zug selbst
      if (!ref || ref.score < res.score) ref = res;
      res.best = { move: ref.move, score: ref.score, raw: ref.raw, depth: ref.depth, pv: ref.pv.slice() };
      return res;
    }

    /**
     * Gegenprobe für eine Linie (siehe DEFAULTS.verify): rechnet die Stellung nach ihrem ersten Zug aus Sicht des
     * Gegners. Fällt das deutlich schlechter aus als die Linie behauptet, bekommt sie Bewertung und Fortsetzung der
     * Gegenprobe (`checked: true`). Bessert nie nach oben – es geht nur darum, keinen Reinfall zu empfehlen.
     */
    async _counter(ctx, line) {
      const V = this.cfg.verify, pos = ctx.pos, m = pos.moveFromUci(line.move);
      if (!m) return;
      pos.make(m);
      let reply = null;
      try {
        if (!pos.legal().length) return;                              // Matt oder Patt: nichts nachzurechnen
        const r = await this._go({
          position: ctx.position + (ctx.position.indexOf(' moves ') >= 0 ? ' ' : ' moves ') + line.move,
          multipv: 1, depth: V.depth, minDepth: V.minDepth, softMs: V.softMs, hardMs: V.hardMs,
        });
        reply = r.lines[0] && this._line2(pos, r.lines[0]);
      } finally { pos.unmake(); }
      if (!reply || !reply.depth) return;
      // Sicht wechseln; ein Matt liegt von hier aus einen Halbzug weiter
      const s = reply.score, seen = s > MATE_BOUND ? -(s - 1) : s < -MATE_BOUND ? -(s + 1) : -s;
      if (line.score - seen < V.drop) return;
      line.score = line.raw = seen;
      line.pv = [line.move].concat(reply.pv);
      line.checked = true;
    }

    _remember(key, lines) {
      this.cache.delete(key);
      this.cache.set(key, { depth: lines[0].depth, best: lines[0] });
      if (this.cache.size > 16) this.cache.delete(this.cache.keys().next().value);
    }

    /**
     * Weiche für die App: gleiche Schnittstelle wie EngineClient (`request`, `cancel`). Analysen des Coachs
     * gehen an Stockfish, solange es läuft; sonst – und bei jedem Ausfall, auch mitten im Auftrag – an den
     * übergebenen eigenen Rechenkern `own`. Ein Zug wird von dem Programm bewertet, das auch die Stellung
     * analysiert hat, damit ein Urteil nie zwei Rechenkerne mischt. Alles andere (`play`, `reset`) bleibt bei `own`.
     * `router.engine` nennt das gerade zuständige Programm ('stockfish' | 'own'), `router.sf` die Anbindung.
     */
    static route(own, opts) {
      opts = opts || {};
      const by = new Map();
      const keyOf = (a) => ((a && a.start) || '') + '|' + ((a && a.moves) || []).join(' ');
      const note = (key, who) => { by.delete(key); by.set(key, who); if (by.size > 64) by.delete(by.keys().next().value); };
      let sf = null, enabled = opts.enabled !== false;
      const start = () => {
        const client = SfClient.create(Object.assign({}, opts, {
          onReady: (c) => { if (router.sf !== c) return; sf = c; if (opts.onReady) opts.onReady(c); },
          onUnavailable: (reason, c) => { if (router.sf !== c) return; sf = null; if (opts.onUnavailable) opts.onUnavailable(reason, c); },
        }));
        router.sf = client;
      };
      const router = {
        sf: null,
        get engine() { return sf ? 'stockfish' : 'own'; },
        get enabled() { return enabled; },
        /** Zustand für die Anzeige: 'off' | 'starting' | 'stockfish' | 'unavailable'. */
        get status() {
          if (!enabled) return 'off';
          if (sf) return 'stockfish';
          return router.sf && router.sf.state === 'starting' ? 'starting' : 'unavailable';
        },
        request(cmd, args, owner) {
          const key = keyOf(args);
          const useOwn = () => { if (cmd === 'analyze') note(key, 'own'); return own.request(cmd, args, owner); };
          if (!sf || (cmd !== 'analyze' && cmd !== 'evalMove')) return useOwn();
          if (cmd === 'evalMove' && by.get(key) === 'own') return useOwn();
          if (cmd === 'analyze') note(key, 'stockfish');
          return sf.request(cmd, args, owner).catch((err) => {
            if (err && err.sfUnavailable) return useOwn();
            throw err;
          });
        },
        cancel() {
          own.cancel();
          if (sf) sf.cancel();
        },
        cancelOwner(owner) {
          if (own.cancelOwner) own.cancelOwner(owner);
          if (sf) sf.cancelOwner(owner);
        },
        /**
         * Schaltet Stockfish ab oder wieder ein (Einstellung des Nutzers). Beim Abschalten gehen laufende
         * Aufträge ohne Unterbrechung an den eigenen Rechenkern über; beim Einschalten startet das Programm neu.
         */
        setEnabled(on) {
          on = !!on;
          if (on === enabled) return;
          enabled = on;
          if (!on) { const old = router.sf; sf = null; router.sf = null; if (old) old.dispose(); }
          else start();
        },
        dispose() { const old = router.sf; sf = null; router.sf = null; enabled = false; if (old) old.dispose(); },
      };
      if (enabled) start();
      return router;
    }
  }

  SfClient.DEFAULTS = DEFAULTS;
  SfClient.MATE = MATE;
  SfClient.MATE_BOUND = MATE_BOUND;
  SfClient._parseInfo = parseInfo;
  SfClient._toOwnScale = toOwnScale;
  SfClient._threatGain = threatGain;

  SC.SfClient = SfClient;
  if (typeof module !== 'undefined' && module.exports) module.exports = SfClient;
})(typeof self !== 'undefined' ? self : globalThis);
