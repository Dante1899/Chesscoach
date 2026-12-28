// Prüft das Einlesen eigener Partien (web/js/pgn.js): echte Exporte, Notationsvarianten, jede Fehlermeldung, die
// Obergrenzen, bösartige Eingaben mit Zeitmessung, die Erkennung der Eröffnung und den Rückblick mit dem echten Rechenkern
// auf Deutsch und auf Englisch.
const fs = require('fs'), path = require('path');
const I18n = require('../web/js/i18n.js');
const dir = path.join(__dirname, '../web/js');
try { require(path.join(dir, 'book-en.js')); } catch (e) { /* englische Buchtexte fehlen: dann bleiben sie deutsch */ }
require('../web/js/chess.js'); require('../web/js/book.js');
const E = require('../web/js/engine.js'); const Coach = require('../web/js/coach.js');
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const Pgn = require('../web/js/pgn.js');
const SC = globalThis.SC, C = SC.Chess, START = C.START_FEN;
const OPENINGS = globalThis.SC_OPENINGS || [];
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
const fx = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Vergleichsstellung: dieselbe Partie über die SAN-Funktionen des Regelwerks nachgespielt. */
function refFen(sans, start) {
  const pos = new C.Position(start || START);
  for (const san of sans) { const m = pos.moveFromSan(san); if (!m) throw new Error('Vergleichspartie fehlerhaft: ' + san); pos.make(m); }
  return pos.fen();
}
/** Einlesen → Zugliste → C.replay → gleiche Endstellung wie die Vergleichspartie, gleiche Notation. */
function roundTrip(game, sans) {
  if (!game) return 'keine Partie';
  if (!same(game.sans, sans)) return 'Notation: ' + game.sans.join(' ');
  const fen = C.replay(game.start, game.moves).fen();
  return fen === refFen(sans, game.start) ? '' : 'Endstellung: ' + fen;
}
const one = (text, opts) => { const r = Pgn.parse(text, opts); return r.ok && r.games.length === 1 ? r.games[0] : null; };
const ucis = (text) => { const g = one(text); return g ? g.moves.join(' ') : 'FEHLER ' + JSON.stringify(Pgn.parse(text).error); };

const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ');
const LIVE = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb6 d5 Ne7 e5 Ng4 d6 cxd6 exd6 Nc6 Bg5 Nf6 O-O O-O Nc3 h6 Bh4 g5 Nxg5 hxg5 Bxg5 Kg7 Qf3 Rh8 Nd5'.split(' ');
const WILD = 'a3 g5 a4 g4 a5 g3 a6 gxh2 axb7 hxg1=Q bxa8=Q Qxf1+ Kxf1 Nf6 d4 Nc6 d5 e5 dxe6 fxe6 Bg5 Be7 Bxf6 Bxf6 Qxc6'.split(' ');
const GERMAN = 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3 O-O Re1 a6 Bb3 Ba7 h3 h6 Nbd2 Re8 Nf1 Be6 Bxe6 Rxe6 Ng3 Qd7 Be3 Bxe3 Rxe3 Rae8 Qc2 d5'.split(' ');
const KP = 'Kd3 Kd5 e4+ Ke5 Ke3 Ke6 Kd4 Kd6 e5+ Ke6 Ke4 Ke7 Kd5 Kd7 e6+ Ke7 Ke5 Ke8 Kd6 Kd8 e7+ Ke8 Ke6'.split(' ');
const KP_FEN = '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1';
const SHILLING = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1';
const SCHOLAR = '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';

// ---------- 1. Echte Exporte ----------
{
  const r = Pgn.parse(fx('lichess-blitz.pgn'));
  const g = r.ok ? r.games[0] : null;
  check('Lichess-Export mit Uhren, Bewertungen und Varianten', r.ok && r.games.length === 1 && !r.skipped.length && !r.more && !roundTrip(g, OPERA), g ? roundTrip(g, OPERA) : JSON.stringify(r.error));
  check('Lichess: Kopfzeilen', g && g.headers.White === 'paul_m' && g.headers.Black === 'duke_karl' && g.headers.WhiteElo === '1612' && g.headers.BlackElo === '1587' &&
    g.headers.TimeControl === '180+2' && g.headers.ECO === 'C41' && g.headers.Opening === 'Philidor Defense' && g.headers.Termination === 'Normal' &&
    g.headers.Date === '2024.03.09' && g.headers.Event === 'Rated Blitz game' && g.headers.Site === 'https://lichess.org/AbCdEf12' && g.headers.Result === '1-0', g && JSON.stringify(g.headers));
  check('Lichess: Form der Partie', g && g.start === START && g.plies === 33 && g.moves.length === 33 && g.moves[0] === 'e2e4' && g.moves[22] === 'e1c1' && g.result === '1-0' &&
    g.truncated === false && g.fromPosition === false && g.startPly === 0 && g.notation === 'en', g && JSON.stringify([g.plies, g.result, g.moves[22]]));
  check('Partie endet matt: Ausgang vom Brett abgelesen', g && g.end.type === 'matt' && g.end.winner === C.WHITE);
}
{
  const text = fx('chesscom-live.pgn').replace(/\n/g, '\r\n');
  const g = one(text);
  check('Chess.com-Export (Windows-Zeilenenden, Uhren in Kommentaren)', !roundTrip(g, LIVE), roundTrip(g, LIVE));
  check('Chess.com: Kopfzeilen samt unbekannter Felder', g && g.headers.White === 'anna_k84' && g.headers.Black === 'BenTheRook' && g.headers.WhiteElo === '1043' &&
    g.headers.TimeControl === '600' && g.headers.Link === 'https://www.chess.com/game/live/123456789012' && g.headers.Termination === 'anna_k84 won by resignation' && g.headers.Opening === '');
  check('Partie endet durch Aufgabe', g && g.result === '1-0' && g.end.type === 'aufgabe' && g.end.winner === C.WHITE, g && JSON.stringify(g.end));
}
{
  const g = one(fx('annotated.pgn'));
  check('Kommentare, verschachtelte Varianten, NAGs, Zeilenkommentar, Escape-Zeile', !roundTrip(g, WILD), roundTrip(g, WILD));
  check('Umwandlung mit und ohne Gleichheitszeichen, en passant mit „e.p.“', g && g.moves[9] === 'h2g1q' && g.moves[10] === 'b7a8q' && g.moves[18] === 'd5e6' && g.sans[18] === 'dxe6',
    g && [g.moves[9], g.moves[10], g.moves[18]].join(' '));
  check('Anführungszeichen in Kopfzeilen', g && g.headers.Annotator === 'J. Meier "der Wilde"' && g.headers.White === 'Meier, Jonas', g && g.headers.Annotator);
  check('Entschiedene Partie ohne Angabe des Grundes', g && g.end.type === 'ergebnis' && g.end.winner === C.WHITE && g.result === '1-0', g && JSON.stringify(g.end));
}
{
  const g = one(fx('german.pgn'));
  check('Deutsche Notation (K D T L S, 0-0, „:“ für Schlagen, ½-½)', !roundTrip(g, GERMAN) && g.notation === 'de', roundTrip(g, GERMAN));
  check('Deutsche Partie: Umlaute in Namen, Remis', g && g.headers.White === 'Krüger, Sabine' && g.headers.Black === 'Öztürk, Deniz' && g.result === '1/2-1/2' && g.end.type === 'remis' && g.end.winner === -1);
}
{
  const g = one(fx('from-position.pgn'));
  check('Partie aus einer Stellung (SetUp/FEN)', !roundTrip(g, KP) && g.start === KP_FEN && g.fromPosition === true && g.headers.FEN === KP_FEN, g ? roundTrip(g, KP) + ' ' + g.start : '');
  check('Partie endet patt', g && g.end.type === 'patt' && g.end.winner === -1 && g.result === '1/2-1/2');
  const b = one('[FEN "6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 31"]\n[SetUp "1"]\n\n31... h5 32. Rd8+ Kh7 33. Rd7 f6 *');
  check('Aus einer Stellung mit Schwarz am Zug', b && b.moves.join(' ') === 'h7h5 d1d8 g8h7 d8d7 f7f6' && b.startPly === 61 && b.fromPosition, b && b.moves.join(' '));
  const noSetup = one('[FEN "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1"]\n[SetUp "0"]\n1. e4 e5');
  check('SetUp "0": die FEN gilt nicht', noSetup && noSetup.start === START && !noSetup.fromPosition);
}
{
  const r = Pgn.parse(fx('multi.pgn'));
  check('Mehrere Partien in einem Text', r.ok && r.games.length === 3 && !r.more && r.games.map((g) => g.plies).join(',') === '4,11,10', r.ok ? r.games.map((g) => g.plies).join(',') : JSON.stringify(r.error));
  check('Mehrere Partien: Ausgang je Partie (matt, Zeit, offen)', r.ok && r.games.map((g) => g.end.type + ':' + g.end.winner + ':' + g.result).join(' ') === 'matt:1:0-1 zeit:0:1-0 offen:-1:*',
    r.ok && r.games.map((g) => g.end.type + ':' + g.end.winner + ':' + g.result).join(' '));
  check('Mehrere Partien: Kopfzeilen bleiben getrennt', r.ok && r.games[0].headers.Opening === "Barnes Opening: Fool's Mate" && r.games[1].headers.Termination === 'Time forfeit' && r.games[2].headers.Black === 'Anonymous');
  check('guessSide findet den Nutzer', r.ok && Pgn.guessSide(r.games[0], 'Tim_Lernt_Schach') === 0 && Pgn.guessSide(r.games[1], ['irgendwer', ' tim_lernt_schach ']) === 1 &&
    Pgn.guessSide(r.games[1], 'niemand') === null && Pgn.guessSide(r.games[0], ['tim_lernt_schach', 'speedy_gonzo']) === null && Pgn.guessSide(null, 'x') === null && Pgn.guessSide(r.games[0], '') === null);
  const bare = Pgn.parse('1. e4 e5 1-0 1. d4 d5 0-1\n1. c4 *');
  check('Partien ohne Kopfzeilen: das Ergebnis trennt', bare.ok && bare.games.length === 3 && bare.games.map((g) => g.moves[0]).join(' ') === 'e2e4 d2d4 c2c4');
}

// ---------- 2. Schreibweisen ----------
{
  const base = 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6 e1g1';
  const plain = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6 5. O-O';
  check('BOM, geschützte Leerzeichen, Tabulatoren, Windows-Zeilenenden', ucis('\uFEFF' + plain.replace(/ /g, '\u00A0')) === base && ucis(plain.replace(/ /g, '\t')) === base &&
    ucis('[Event "x"]\r\n\r\n' + plain.replace(/ /g, '\r\n')) === base && ucis(plain.replace(/ /g, '\u2009\u200B ')) === base, ucis('\uFEFF' + plain.replace(/ /g, '\u00A0')));
  check('Zugnummern: „1.e4“, „1...“, „1. ...“, ganz ohne', ucis('1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Bxc6 dxc6 5.O-O') === base && ucis('1. e4 1... e5 2. Nf3 2... Nc6 3. Bb5 3. ... a6 4. Bxc6 4… dxc6 5. O-O') === base &&
    ucis('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O') === base && ucis('1 e4 e5 2 Nf3 Nc6 3 Bb5 a6 4 Bxc6 dxc6 5 O-O') === base);
  check('Lange Notation und Rechenkern-Schreibweise', ucis('1. e2-e4 e7-e5 2. Ng1-f3 Nb8-c6 3. Bf1-b5 a7-a6 4. Bb5xc6 d7xc6 5. Ke1-g1') === base && ucis(base) === base && ucis('1. e2e4 e7e5 2. Ng1f3 Nb8c6 3. Bf1b5 a7a6 4. Bb5c6 d7c6 5. e1g1') === base);
  check('Rochade: O-O, 0-0, o-o, O–O, als Königszug', ['O-O', '0-0', 'o-o', 'O–O', 'Kg1', '0-0!', 'O-O+'].every((c) => ucis(plain.replace('O-O', c)) === base), ['O-O', '0-0', 'o-o', 'O–O', 'Kg1'].map((c) => ucis(plain.replace('O-O', c))).join(' | '));
  const long = '1. d4 d5 2. Nc3 Nc6 3. Bf4 Bf5 4. Qd2 Qd7 5. ';
  check('Lange Rochade: O-O-O und 0-0-0', ucis(long + 'O-O-O O-O-O').endsWith('e1c1 e8c8') && ucis(long + '0-0-0 0-0-0').endsWith('e1c1 e8c8') && ucis(long + 'Kc1 Kc8').endsWith('e1c1 e8c8'), ucis(long + '0-0-0 0-0-0'));
  check('Zeichen am Zug: ! ? !! ?? !? ?! + # und NAGs', ucis('1. e4! e5? 2. Nf3!! Nc6?? 3. Bb5!? a6?! 4. Bxc6+ $1 dxc6# $14 $146 5. O-O') === base);
  check('Fehlende oder falsche Schach- und Mattzeichen', ucis('1. f3 e5 2. g4 Qh4') === 'f2f3 e7e5 g2g4 d8h4' && ucis('1. e4+ e5#') === 'e2e4 e7e5' && one('1. f3 e5 2. g4 Qh4').sans[3] === 'Qh4#');
  check('Bewertungszeichen als eigenes Token werden überlesen', ucis('1. e4 = e5 +/= 2. Nf3 +- Nc6 ! 3. Bb5 ?? a6 4. Bxc6 dxc6 5. O-O ∞') === base);
  check('Überbestimmte Herkunft (Ngf3, N1f3, Ng1f3)', ucis('1. Ngf3') === 'g1f3' && ucis('1. N1f3') === 'g1f3' && ucis('1. Ng1f3 Ngf6') === 'g1f3 g8f6');
  check('Bauernschlag ohne „x“, mit „:“ und in Kurzform', ucis('1. e4 d5 2. ed5') === 'e2e4 d7d5 e4d5' && ucis('1. e4 d5 2. e:d5') === 'e2e4 d7d5 e4d5' && ucis('1. e4 d5 2. ed') === 'e2e4 d7d5 e4d5' && ucis('1. e4 d5 2. exd5') === 'e2e4 d7d5 e4d5');
  check('en passant: „e.p.“ als Token, angehängt und „ep“', ['exd6 e.p.', 'exd6e.p.', 'exd6 ep', 'exd6e.p.+', 'exd6'].every((x) => ucis('1. e4 Nf6 2. e5 d5 3. ' + x + ' cxd6') === 'e2e4 g8f6 e4e5 d7d5 e5d6 c7d6'));
  check('Figurinen', ucis('1. e4 e5 2. ♘f3 ♞c6 3. ♗b5 a6 4. ♗xc6 dxc6 5. O-O') === base);
  const promo = (tok) => { const g = one(`[FEN "8/4P1k1/8/8/8/8/8/4K3 w - - 0 1"]\n[SetUp "1"]\n1. ${tok}`); return g ? g.moves[0] : 'FEHLER'; };
  check('Umwandlung: e8=Q, e8Q, e8(Q), e8/Q, e8=D, e8D, e7e8q, e7-e8=Q', ['e8=Q', 'e8Q', 'e8(Q)', 'e8/Q', 'e8=D', 'e8D', 'e7e8q', 'e7-e8=Q', 'e8=Q+', 'e8=q'].every((x) => promo(x) === 'e7e8q'),
    ['e8=Q', 'e8Q', 'e8(Q)', 'e8/Q', 'e8=D', 'e8D', 'e7e8q', 'e7-e8=Q', 'e8=Q+', 'e8=q'].map(promo).join(' '));
  check('Unterverwandlung und Umwandlung ohne Angabe (Dame)', promo('e8=N') === 'e7e8n' && promo('e8S') === 'e7e8n' && promo('e8=R') === 'e7e8r' && promo('e8T') === 'e7e8r' && promo('e8=B') === 'e7e8b' &&
    promo('e8L') === 'e7e8b' && promo('e7e8b') === 'e7e8b' && promo('e7e8n') === 'e7e8n' && promo('e8') === 'e7e8q' && promo('e7e8') === 'e7e8q', [promo('e8=N'), promo('e8S'), promo('e7e8b'), promo('e8')].join(' '));
  check('Umwandlung in einen König gibt es nicht', promo('e8=K') === 'FEHLER' && Pgn.parse('1. e4=Q').error.code === 'illegalMove');
  const pin = '[FEN "4k3/8/8/8/1b6/2N5/8/4K1N1 w - - 0 1"]\n[SetUp "1"]\n1. ';
  check('Gefesselte Figur: „Ne2“ ist eindeutig, „Nce2“ unmöglich', ucis(pin + 'Ne2') === 'g1e2' && ucis(pin + 'Nge2') === 'g1e2' && Pgn.parse(pin + 'Nce2').error.code === 'illegalMove');
  check('Ergebnisse: 1-0, 0-1, 1/2-1/2, ½-½, 1–0, *', ['1-0', '0-1', '1/2-1/2', '*'].every((x) => one('1. e4 e5 ' + x).result === x) && one('1. e4 e5 ½-½').result === '1/2-1/2' && one('1. e4 e5 1–0').result === '1-0' &&
    one('[Result "0-1"]\n1. e4 e5').result === '0-1' && one('[Result "quatsch"]\n1. e4 e5').result === '*' && one('1. e4 e5').result === '*');
  check('Kopfzeilen und Züge in einer Zeile', (() => { const g = one('[White "A"][Black "B"] [Result "1-0"] 1. e4 e5 1-0'); return g && g.headers.White === 'A' && g.headers.Black === 'B' && g.plies === 2; })());
  check('Uhrzeit ohne geschweifte Klammern, offene Variante, offener Kommentar', ucis('1. e4 [%clk 0:03:00] e5 [%clk 0:02:58] 2. Nf3') === 'e2e4 e7e5 g1f3' && ucis('1. e4 e5 (1... c5 2. Nf3') === 'e2e4 e7e5' && ucis('1. e4 e5 { und so weiter') === 'e2e4 e7e5');
  check('Varianten: Tiefe, Kommentar mit Klammern, Ergebnis in der Variante', ucis('1. e4 (1. d4 d5 (1... Nf6 2. c4 {(tief)} ) 2. c4 1-0) 1... e5 ) ) 2. Nf3') === 'e2e4 e7e5 g1f3');
  const two = Pgn.parse('[Event "a"]\n1. e4 e5 (1... c5 2. Nf3\n\n[Event "b"]\n1. d4 d5 *');
  check('Offene Variante verschluckt die nächste Partie nicht', two.ok && two.games.length === 2 && two.games[1].headers.Event === 'b' && two.games[1].moves.join(' ') === 'd2d4 d7d5');
  check('Vorstoß oder Schlagen: „d5“ meint nie exd5', Pgn.parse('1. e4 d5 2. d5').error.code === 'illegalMove' && ucis('1. d4 e5 2. d5') === 'd2d4 e7e5 d4d5');
}

// ---------- 3. Fehlermeldungen ----------
{
  const codes = new Set();
  const err = (text, opts) => { const r = Pgn.parse(text, opts); if (!r.ok) codes.add(r.error.code); return r.ok ? { code: 'OK' } : r.error; };
  const formed = (e) => typeof e.code === 'string' && typeof e.de === 'string' && e.de.length > 10 && typeof e.en === 'string' && e.en.length > 10 && e.de !== e.en;
  check('Leere Eingabe', ['', '   \n\t \r\n', '\uFEFF', '\u00A0\u00A0'].every((x) => err(x).code === 'empty') && [undefined, null, 42, {}, ['1. e4']].every((x) => err(x).code === 'empty') && formed(err('')), err('').de);
  check('Text ohne Züge', ['Hallo, das ist meine Partie!', '{ nur ein Kommentar }', '1-0', '1. 2. 3.', '; nichts\n', '( 1. e4 e5 )', '$1 $2', '*'].every((x) => err(x).code === 'noMoves') && formed(err('1-0')),
    ['Hallo, das ist meine Partie!', '{ nur ein Kommentar }', '1-0', '1. 2. 3.', '; nichts\n', '( 1. e4 e5 )', '$1 $2', '*'].map((x) => err(x).code).join(','));
  check('Nur Kopfzeilen', err('[Event "Live Chess"]\n[White "a"]\n[Black "b"]\n[Result "1-0"]\n').code === 'headersOnly' && err('[White "a"]\n\n1-0').code === 'headersOnly' && formed(err('[White "a"]')), err('[White "a"]').de);
  check('Zu langer Text', err('1. e4 e5 ' + ' '.repeat(300000)).code === 'tooLong' && formed(err('x'.repeat(300001))) && one('1. e4 e5' + ' '.repeat(300000 - 8)).plies === 2);

  const head = '1. e4 e5 2. Sf3 Sc6 3. Lc4 Lc5 4. 0-0 Sf6 5. d3 d6 6. c3 0-0 7. Te1 a6 8. Lb3 La7 9. h3 h6 10. Sbd2 Te8 11. Sf1 Le6 12. Lxe6 Txe6 13. Sg3 Dd7 14. Le3 ';
  const r = Pgn.parse(head + 'Sxe5 15. d4');
  const e = r.error || {};
  check('Unmöglicher Zug: Meldung mit Zugnummer und Token auf Deutsch', !r.ok && e.code === 'illegalMove' && e.de === 'Zug 14 von Schwarz („Sxe5“) ist in dieser Stellung nicht möglich.', e.de);
  check('Unmöglicher Zug: Meldung auf Englisch', e.en === 'Move 14 by Black (“Sxe5”) is not possible in this position.', e.en);
  check('Unmöglicher Zug: Angaben für die Oberfläche', e.moveNo === 14 && e.side === 1 && e.ply === 27 && e.token === 'Sxe5' && e.game === 0, JSON.stringify(e));
  const p = r.partial;
  check('Unmöglicher Zug: der regelgerechte Anfang kommt als „partial“ mit', p && p.partial === true && p.plies === 27 && p.result === '*' && p.end.type === 'offen' && same(p.sans, GERMAN.slice(0, 27)) &&
    C.replay(p.start, p.moves).fen() === refFen(GERMAN.slice(0, 27)) && r.games.length === 0, p && p.sans.join(' '));
  codes.add(e.code);
  const first = Pgn.parse('1. e5 e5');
  check('Unmöglicher erster Zug: kein Anfang zum Besprechen', !first.ok && first.error.code === 'illegalMove' && first.error.moveNo === 1 && first.error.side === 0 && first.partial === null && /^Zug 1 von Weiß \(„e5“\)/.test(first.error.de), first.error.de);
  const amb = err('1. Nf3 Nf6 2. d3 d6 3. Nd2');
  check('Mehrdeutiger Zug', amb.code === 'ambiguousMove' && amb.de === 'Zug 3 von Weiß („Nd2“) ist nicht eindeutig: Mehrere Figuren können so ziehen.' &&
    amb.en === 'Move 3 by White (“Nd2”) is ambiguous: more than one piece can make this move.' && Pgn.parse('1. Nf3 Nf6 2. d3 d6 3. Nd2').partial.plies === 4, amb.de + ' / ' + amb.en);
  const bad = err('1. e4 e5 2. Nf3 xyz');
  check('Unlesbares Token mitten in der Partie', bad.code === 'badToken' && bad.de === 'Zug 2 von Schwarz: „xyz“ ist kein lesbarer Schachzug.' && bad.en === 'Move 2 by Black: “xyz” is not a readable chess move.' && bad.token === 'xyz', bad.de + ' / ' + bad.en);
  check('Nullzug und überlange Token sind keine Züge', err('1. e4 -- 2. d4').code === 'badToken' && err('1. e4 Z0').code === 'badToken' && err('1. e4 ' + 'N'.repeat(5000)).code === 'badToken' && err('1. e4 ' + 'N'.repeat(5000)).token.length <= 17);
  check('Kopfzeilen, dann Unsinn: Meldung nennt das Token', err('[White "a"]\n\nHallo').code === 'badToken');
  const late = err('[FEN "6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 31"]\n[SetUp "1"]\n31... h5 32. Rd3 Kh7 33. Rd3');
  check('Zugnummer aus der FEN in der Meldung', late.de === 'Zug 33 von Weiß („Rd3“) ist in dieser Stellung nicht möglich.' && late.moveNo === 33 && late.ply === 3, late.de);

  const v = err('[Event "Rated Chess960 game"]\n[Variant "Chess960"]\n[FEN "nrbkqbrn/pppppppp/8/8/8/8/PPPPPPPP/NRBKQBRN w KQkq - 0 1"]\n[SetUp "1"]\n\n1. e4 e5 *');
  check('Schachvariante wird abgelehnt', v.code === 'variant' && v.variant === 'Chess960' && /„Chess960“/.test(v.de) && /“Chess960”/.test(v.en) && formed(v) &&
    ['Crazyhouse', 'King of the Hill', 'Three-check', 'Antichess', 'Atomic', 'Horde', 'Racing Kings'].every((x) => err(`[Variant "${x}"]\n1. e4 e5`).code === 'variant'), v.de);
  check('Standard und „From Position“ sind keine Varianten', ['Standard', 'standard', 'From Position', 'Normal', ''].every((x) => err(`[Variant "${x}"]\n1. e4 e5`).code === 'OK'));
  const fenErr = (fen) => err(`[SetUp "1"]\n[FEN "${fen}"]\n1. Kd2`).code;
  check('Ungültige Ausgangsstellung', ['quatsch', '8/8/8/8/8/8/8/8 w - - 0 1', '4k3/8/8/8/8/8/8/4K2K w - - 0 1', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1', '4k3/8/8/8/8/8/8/3QK3 w - -; 0 1',
    '4k3/4R3/8/8/8/8/8/4K3 w - - 0 1', '4k2P/8/8/8/8/8/8/4K3 w - - 0 1', '4k3/8/8/8/8/8/8/4K3 x - - 0 1', '4k3/8/8/8/8/8/8/4K3', 'k' + '1'.repeat(200), '4kk2/8/8/8/8/8/8/4K3 w - - 0 1', '9/8/8/8/8/8/8/k6K w - - 0 1']
    .every((f) => fenErr(f) === 'badFen') && formed(err('[FEN "quatsch"]\n1. e4')), ['quatsch', '8/8/8/8/8/8/8/8 w - - 0 1', '4k3/4R3/8/8/8/8/8/4K3 w - - 0 1', '4k2P/8/8/8/8/8/8/4K3 w - - 0 1', '4k3/8/8/8/8/8/8/4K3'].map(fenErr).join(','));
  check('Gültige Ausgangsstellung mit vier oder sechs Feldern', fenErr('4k3/8/8/8/8/8/8/4K3 w - - 0 1') === 'OK' && fenErr('4k3/8/8/8/8/8/8/4K3 w - -') === 'OK' && fenErr('  4k3/8/8/8/8/8/8/4K3  w  -  -  3  9 ') === 'OK');

  const mixed = Pgn.parse('[Event "gut"]\n1. e4 e5 1-0\n\n[Event "kaputt"]\n1. e4 e5 2. Ke3 *\n\n[Event "Variante"]\n[Variant "Atomic"]\n1. e4 *\n\n[Event "auch gut"]\n1. d4 d5 *');
  check('Mehrere Partien, einige fehlerhaft: die guten kommen, die anderen stehen in „skipped“', mixed.ok && mixed.games.length === 2 && mixed.games[1].headers.Event === 'auch gut' && mixed.skipped.length === 2 &&
    mixed.skipped[0].index === 1 && mixed.skipped[0].error.code === 'illegalMove' && mixed.skipped[0].partial.plies === 2 && mixed.skipped[1].error.code === 'variant' && mixed.skipped[1].partial === null,
    JSON.stringify(mixed.skipped.map((x) => [x.index, x.error.code])));
  check('Mehrere Partien: Meldung nennt die Partie', mixed.ok && mixed.skipped[0].error.de === 'Partie 2: Zug 2 von Weiß („Ke3“) ist in dieser Stellung nicht möglich.' && /^Game 2: Move 2 by White/.test(mixed.skipped[0].error.en) &&
    /^Partie 3: Die Schachvariante/.test(mixed.skipped[1].error.de), mixed.ok && mixed.skipped[0].error.de);
  const allBad = Pgn.parse('1. e4 e5 2. Ke3 1-0\n1. d4 d5 2. Kd3 0-1');
  check('Alle Partien fehlerhaft: der erste Fehler wird gemeldet', !allBad.ok && allBad.error.code === 'illegalMove' && /^Partie 1: /.test(allBad.error.de) && allBad.partial.plies === 2 && allBad.skipped.length === 2);
  check('Jede Fehlerart hat eine eigene Kennung', ['empty', 'noMoves', 'headersOnly', 'tooLong', 'illegalMove', 'ambiguousMove', 'badToken', 'variant', 'badFen'].every((c) => codes.has(c)) && codes.size === 9, [...codes].join(','));
}

// ---------- 4. Obergrenzen ----------
{
  const many = (n) => Array.from({ length: n }, (_, i) => `[Event "Partie ${i + 1}"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0\n`).join('\n');
  let r = Pgn.parse(many(25));
  check('Höchstens 20 Partien, der Rest wird gemeldet', r.ok && r.games.length === 20 && r.more === true && r.games[19].headers.Event === 'Partie 20', r.ok && r.games.length + ' ' + r.more);
  r = Pgn.parse(many(20));
  check('Genau 20 Partien: nichts abgeschnitten', r.ok && r.games.length === 20 && r.more === false);
  r = Pgn.parse(many(5), { maxGames: 3 });
  check('Eigene Grenze für die Zahl der Partien; unsinnige Werte gelten nicht', r.ok && r.games.length === 3 && r.more && Pgn.parse(many(25), { maxGames: 999 }).games.length === 20 && Pgn.parse(many(25), { maxGames: -1 }).games.length === 20);

  let shuffle = '';
  for (let i = 0; i < 175; i++) shuffle += `${2 * i + 1}. Nf3 Nf6 ${2 * i + 2}. Ng1 Ng8 `;
  let g = one(shuffle + '1/2-1/2');
  check('Höchstens 600 Halbzüge je Partie, danach abgeschnitten', g && g.plies === 600 && g.moves.length === 600 && g.truncated === true && g.result === '1/2-1/2', g && g.plies + ' ' + g.truncated);
  g = one(shuffle + 'quatsch 1/2-1/2');
  check('Was hinter der Grenze steht, wird nicht mehr geprüft', g && g.plies === 600 && g.truncated);
  g = one('1. e4 e5 2. Nf3 Nc6 3. Bb5', { maxPlies: 4 });
  check('Eigene Grenze für die Halbzüge', g && g.plies === 4 && g.truncated && one('1. e4 e5', { maxPlies: 4 }).truncated === false);
  check('Wiederholung und 50 Züge beenden die Partie nicht vorzeitig', (() => { const x = one(shuffle.split(' 5. ')[0] + ' 5. e4 e5 *'); return x && x.plies === 10 && x.moves[8] === 'e2e4'; })());

  g = one(`[White "${'W'.repeat(500)}"]\n[Black "kurz"]\n[Event "${'ä'.repeat(121)}"]\n1. e4 e5`);
  check('Kopfzeilen werden auf 120 Zeichen gekürzt', g && g.headers.White.length === 120 && g.headers.Event.length === 120 && g.headers.Black === 'kurz', g && g.headers.White.length);
  let tags = '';
  for (let i = 0; i < 100; i++) tags += `[Extra${i} "${i}"]\n`;
  g = one(tags + '[White "kommt zu spät"]\n1. e4 e5');
  check('Höchstens 40 Kopfzeilen je Partie', g && Object.keys(g.headers).filter((k) => /^Extra/.test(k)).length === 40 && g.headers.White === '', g && Object.keys(g.headers).length);
  g = one('[constructor "x"]\n[toString "y"]\n[__proto__ "z"]\n[hasOwnProperty "w"]\n[valueOf "v"]\n[White "ok"]\n1. e4 e5');
  check('Kopfzeilen können keine eingebauten Eigenschaften überschreiben', g && g.headers.White === 'ok' && typeof g.headers.toString === 'function' && typeof g.headers.hasOwnProperty === 'function' &&
    g.headers.constructor === Object && ({}).x === undefined && Object.getPrototypeOf(g.headers) === Object.prototype && g.plies === 2);
  g = one(`[${'N'.repeat(41)} "zu langer Name"]\n[Na-me "x"]\n[1abc "x"]\n[White "ok"]\n1. e4 e5`);
  check('Unzulässige Namen von Kopfzeilen werden überlesen', g && g.headers.White === 'ok' && Object.keys(g.headers).length === 12 && g.plies === 2, g && Object.keys(g.headers).join(','));
  g = one('[White "a\u0000b\u0007c"]\n1. e4 e5');
  check('Steuerzeichen verschwinden aus Kopfzeilen', g && g.headers.White === 'a b c', g && JSON.stringify(g.headers.White));
  check('Grenzen sind abrufbar', Pgn.LIMITS.text === 300000 && Pgn.LIMITS.games === 20 && Pgn.LIMITS.plies === 600 && Pgn.LIMITS.header === 120);
}

// ---------- 5. Bösartige Eingaben: Laufzeit ----------
{
  const cases = {
    '100 000 öffnende runde Klammern': '('.repeat(100000),
    '100 000 öffnende geschweifte Klammern': '{'.repeat(100000),
    '100 000 öffnende eckige Klammern': '['.repeat(100000),
    '100 000 schließende Klammern': ')'.repeat(50000) + '}'.repeat(50000),
    '300 000 Leerzeichen': ' '.repeat(300000),
    '299 990 Leerzeichen vor einem Zug': ' '.repeat(299990) + '1. e4 e5',
    'Zug, dann 299 000 Leerzeichen, dann Zug': '1. e4' + ' '.repeat(299000) + 'e5',
    'ein Token aus 300 000 Zeichen': 'x'.repeat(300000),
    'Kopfzeile mit 290 000 Leerzeichen vor dem Wert': '[White' + ' '.repeat(290000) + '"a"]\n1. e4 e5',
    'Kopfzeile mit 290 000 Zeichen Wert ohne Ende': '[White "' + 'a'.repeat(290000),
    'angefangene Kopfzeilen ohne Ende': '[a "'.repeat(70000),
    'angefangene Kopfzeilen mit Leerzeichen': ('[a' + ' '.repeat(1000)).repeat(290),
    'eckige Klammern mit Leerzeichen': '[ '.repeat(100000),
    'Rückstriche und Anführungszeichen': '[A "' + '\\"'.repeat(100000),
    'lauter Zugnummern': '1.'.repeat(140000),
    'lauter Punkte': '.'.repeat(300000),
    'lauter NAGs': '1. e4 ' + '$1 '.repeat(90000),
    'lauter Zeilenkommentare': ';\n'.repeat(140000),
    'lauter Escape-Zeilen': '%x\n'.repeat(90000),
    'Uhrzeiten ohne Kommentar': '1. e4 ' + '[%clk 0:01:00] '.repeat(19000),
    'tief verschachtelte Varianten': '1. e4 ' + '( 1. d4 '.repeat(30000) + ')'.repeat(30000) + ' e5',
    'Kommentare im Wechsel': '{a}(b)'.repeat(50000),
    '90 000 unmögliche Züge': 'e4 '.repeat(90000),
    'Bindestriche und Gleichheitszeichen': '-=x:'.repeat(75000),
    'Rochaden ohne Ende': 'O-O-'.repeat(75000),
    '20 Partien mit je 600 Halbzügen': Array.from({ length: 20 }, () => 'Nf3 Nf6 Ng1 Ng8 '.repeat(150) + '*').join('\n'),
  };
  let worst = 0, worstName = '', full = 0, slow = [], broken = [];
  for (const name of Object.keys(cases)) {
    let best = Infinity, res = null;
    // bester von drei Läufen: Andere Prozesse auf der Maschine sollen die Messung nicht verfälschen
    for (let k = 0; k < 3; k++) {
      const t0 = process.hrtime.bigint();
      try { res = Pgn.parse(cases[name]); } catch (err) { res = null; }
      best = Math.min(best, Number(process.hrtime.bigint() - t0) / 1e6);
    }
    if (!res || typeof res.ok !== 'boolean' || (!res.ok && !res.error.code)) broken.push(name);
    const limit = name.startsWith('20 Partien') ? 1500 : 100; // 12 000 echte Züge nachzuspielen dauert länger als Unsinn zu überlesen
    if (best > limit) slow.push(`${name}: ${best.toFixed(0)} ms`);
    if (limit > 100) full = best;
    if (best > worst && limit === 100) { worst = best; worstName = name; }
  }
  check(`Bösartige Eingaben (${Object.keys(cases).length}) enden ohne Ausnahme mit einem Ergebnis`, !broken.length, broken.join(', '));
  check('Bösartige Eingaben: jede in unter 100 ms', !slow.length, slow.length ? slow.join(' | ') : `langsamste: ${worstName} mit ${worst.toFixed(1)} ms; 12 000 echte Züge in ${full.toFixed(0)} ms`);
  check('Bösartige Eingaben: Ergebnis stimmt trotzdem', one(cases['299 990 Leerzeichen vor einem Zug']).plies === 2 && one(cases['Zug, dann 299 000 Leerzeichen, dann Zug']).plies === 2 &&
    one(cases['Kopfzeile mit 290 000 Leerzeichen vor dem Wert']).headers.White === 'a' && one(cases['lauter NAGs']).plies === 1 && one(cases['Uhrzeiten ohne Kommentar']).plies === 1 &&
    one(cases['tief verschachtelte Varianten']).moves.join(' ') === 'e2e4 e7e5' && Pgn.parse(cases['20 Partien mit je 600 Halbzügen']).games.length === 20 &&
    Pgn.parse(cases['90 000 unmögliche Züge']).error.code === 'illegalMove' && Pgn.parse(cases['300 000 Leerzeichen']).error.code === 'empty');
  // Laufzeit wächst höchstens linear: Die vierfache Länge darf nicht zehnmal so lange dauern (quadratisch wären es sechzehnmal)
  const timeOf = (text) => { let best = Infinity; for (let k = 0; k < 5; k++) { const t0 = process.hrtime.bigint(); Pgn.parse(text); best = Math.min(best, Number(process.hrtime.bigint() - t0) / 1e6); } return best; };
  const grow = ['[', '(', '[a "', '{a}(b)', '[ ', '1.'].map((u) => { const a = timeOf(u.repeat(Math.floor(70000 / u.length))), b = timeOf(u.repeat(Math.floor(280000 / u.length))); return { u, a, b }; });
  check('Laufzeit wächst nicht quadratisch', grow.every((x) => x.b < Math.max(40, x.a * 10)), grow.map((x) => `${JSON.stringify(x.u)} ${x.a.toFixed(1)}→${x.b.toFixed(1)} ms`).join(', '));
}

// ---------- 5b. Zufallspartien und Zufallstext (fester Startwert, also wiederholbar) ----------
{
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const german = (san) => san.replace(/O-O-O/, '0-0-0').replace(/O-O/, '0-0').replace(/[QRBN]/g, (c) => ({ Q: 'D', R: 'T', B: 'L', N: 'S' }[c]));
  const stats = { games: 0, texts: 0, plies: 0, promos: 0, eps: 0, castles: 0 };
  let bad = '';
  for (let n = 0; n < 80; n++) {
    const pos = new C.Position();
    const sans = [], uci = [], long = [];
    for (let i = 0; i < 160; i++) {
      const legal = pos.legal();
      if (!legal.length) break;
      // seltene Züge (Umwandlung, en passant, Rochade) bevorzugen, damit sie sicher vorkommen
      const rare = legal.filter((m) => C.mPromo(m) || (C.mFlags(m) & (C.F_EP | C.F_CASTLE)));
      const m = rare.length && rnd() < 0.7 ? rare[Math.floor(rnd() * rare.length)] : legal[Math.floor(rnd() * legal.length)];
      if (C.mPromo(m)) stats.promos++;
      if (C.mFlags(m) & C.F_EP) stats.eps++;
      if (C.mFlags(m) & C.F_CASTLE) stats.castles++;
      const san = pos.san(m, legal), u = pos.uci(m), type = C.mPiece(m) & 7;
      sans.push(san); uci.push(u);
      long.push((C.mFlags(m) & C.F_CASTLE) ? san : (type === 1 ? '' : ' PNBRQK'[type]) + u.slice(0, 2) + (C.mCap(m) ? 'x' : '-') + u.slice(2, 4) + (C.mPromo(m) ? '=' + u[4].toUpperCase() : ''));
      pos.make(m);
    }
    stats.games++; stats.plies += sans.length;
    const numbered = (list) => list.map((x, i) => (i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + x).join(' ');
    const styles = {
      SAN: numbered(sans), deutsch: numbered(sans.map(german)), Rechenkern: uci.join(' '), lang: numbered(long),
      'ohne Zeichen': sans.map((x, i) => (i % 2 === 0 ? (i / 2 + 1) + '.' : '') + x.replace(/[+#=]/g, '')).join(' '),
      'mit Uhren und Varianten': sans.map((x, i) => `${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'} ${x} {[%clk 0:0${i % 10}:00]} (${x} $${i}) `).join(''),
    };
    for (const k of Object.keys(styles)) {
      const r = Pgn.parse(styles[k]);
      stats.texts++;
      if (!bad && (!r.ok || r.games.length !== 1 || r.games[0].moves.join(' ') !== uci.join(' ') || !same(r.games[0].sans, sans) || C.replay(START, r.games[0].moves).fen() !== pos.fen())) {
        bad = `Partie ${n}, Schreibweise ${k}: ${JSON.stringify(r.error || r.games.length)}`;
      }
    }
  }
  check(`Zufallspartien in sechs Schreibweisen: ${stats.texts} Texte, ${stats.plies} Halbzüge, ${stats.promos} Umwandlungen, ${stats.eps}-mal en passant, ${stats.castles} Rochaden`,
    !bad && stats.promos > 20 && stats.eps > 5 && stats.castles > 10, bad);

  const alphabet = ['[', ']', '{', '}', '(', ')', '"', '\\', ' ', '\n', ';', '%', '$', '.', '1', '0', '-', '/', '*', 'e', '4', 'N', 'x', 'O', '=', 'Q', '+', '#', '!', '?', 'S', 'ä', '½', '…', '–', '\u0000', '\r', '\t',
    'White', 'FEN', 'SetUp', 'Variant', '1. e4 e5 ', '[FEN "', '8/8/8/8/8/8/8/8 w - - 0 1', '4k3/8/8/8/8/8/8/4K3 w - - 0 1', '"]\n'];
  let wrong = '', slowest = 0;
  for (let n = 0; n < 1500 && !wrong; n++) {
    let text = '';
    for (let i = Math.floor(rnd() * 400); i > 0; i--) text += alphabet[Math.floor(rnd() * alphabet.length)];
    const t0 = process.hrtime.bigint();
    try {
      const r = Pgn.parse(text);
      if (typeof r.ok !== 'boolean' || (!r.ok && !(r.error.code && r.error.de && r.error.en)) || (r.ok && !r.games.length)) wrong = 'Form: ' + JSON.stringify(text);
      // was als Partie zurückkommt, muss sich nachspielen lassen
      for (const g of r.games) C.replay(g.start, g.moves);
      for (const x of r.skipped) if (x.partial) C.replay(x.partial.start, x.partial.moves);
    } catch (err) { wrong = String(err) + ' bei ' + JSON.stringify(text); }
    slowest = Math.max(slowest, Number(process.hrtime.bigint() - t0) / 1e6);
  }
  check('1500 Zufallstexte aus PGN-Bausteinen: nie eine Ausnahme, immer ein sauberes Ergebnis', !wrong, wrong || `langsamster: ${slowest.toFixed(1)} ms`);
}

// ---------- 6. Hilfsfunktionen ----------
{
  const g = one(fx('lichess-blitz.pgn'));
  const back = Pgn.sanitizeGame(JSON.parse(JSON.stringify(g)));
  check('sanitizeGame: gespeicherte Partie kommt unverändert zurück', same(back, g));
  check('sanitizeGame: Notation wird aus der Zugliste neu abgeleitet', same(Pgn.sanitizeGame(Object.assign({}, g, { sans: g.sans.map(() => '<b>x</b>') })).sans, OPERA));
  const evil = JSON.parse('{"__proto__":{"polluted":1},"constructor":"x","White":"ok","Zu-lang":"x","Num":5}');
  const cleaned = Pgn.sanitizeGame({ moves: ['e2e4'], headers: evil });
  check('sanitizeGame: Kopfzeilen werden geprüft', cleaned && cleaned.headers.White === 'ok' && cleaned.headers.constructor === Object && cleaned.headers.Num === undefined && cleaned.headers['Zu-lang'] === undefined && ({}).polluted === undefined);
  check('sanitizeGame: verfälschte Daten werden abgelehnt', [null, 5, 'x', {}, { moves: 'e2e4' }, { moves: ['e2e5'] }, { moves: ['e2e4', 7] }, { moves: ['e2e4; alert(1)'] }, { moves: ['e7e8q'] },
    { moves: new Array(601).fill('g1f3') }, { start: 'quatsch', moves: [] }, { start: 5, moves: [] }, { start: '4k3/4R3/8/8/8/8/8/4K3 w - - 0 1', moves: [] }].every((x) => Pgn.sanitizeGame(x) === null));
  const fp = Pgn.sanitizeGame({ start: KP_FEN, moves: one(fx('from-position.pgn')).moves, result: '1/2-1/2' });
  check('sanitizeGame: Partie aus einer Stellung, Ausgang vom Brett', fp && fp.end.type === 'patt' && fp.fromPosition && same(fp.sans, KP) && Pgn.sanitizeGame({ moves: [] }).plies === 0);

  const end = (type, winner) => ({ end: { type, winner } });
  I18n.set('de');
  check('resultText auf Deutsch', Pgn.resultText(end('matt', 0), 0) === 'Schachmatt – du hast gewonnen' && Pgn.resultText(end('matt', 0), 1) === 'Schachmatt – du hast verloren' && Pgn.resultText(end('patt', -1), 0) === 'Patt – Remis' &&
    Pgn.resultText(end('aufgabe', 1), 1) === 'Dein Gegner hat aufgegeben' && Pgn.resultText(end('aufgabe', 1), 0) === 'Du hast aufgegeben' && Pgn.resultText(end('zeit', 0), 1) === 'Auf Zeit verloren' &&
    Pgn.resultText(end('remis', -1), 0) === 'Remis' && Pgn.resultText(end('offen', -1), 0) === 'Partie ohne Ergebnis' && Pgn.resultText(null, 0) === 'Partie ohne Ergebnis');
  I18n.set('en');
  check('resultText in English', Pgn.resultText(end('matt', 0), 0) === 'Checkmate – you won' && Pgn.resultText(end('matt', 0), 1) === 'Checkmate – you lost' && Pgn.resultText(end('patt', -1), 0) === 'Stalemate – draw' &&
    Pgn.resultText(end('aufgabe', 1), 1) === 'Your opponent resigned' && Pgn.resultText(end('aufgabe', 1), 0) === 'You resigned' && Pgn.resultText(end('zeit', 0), 0) === 'Won on time' &&
    Pgn.resultText(end('wiederholung', -1), 0) === 'Draw by repetition' && Pgn.resultText(end('50zuege', -1), 0) === 'Draw by the 50-move rule' && Pgn.resultText(end('ergebnis', 1), 1) === 'You won');
  I18n.set('de');
  const termination = (term, result) => one(`[Termination "${term}"]\n1. e4 e5 2. Nf3 Nc6 ${result}`).end.type;
  check('Ausgang aus der Kopfzeile „Termination“', termination('Time forfeit', '1-0') === 'zeit' && termination('BenTheRook won on time', '0-1') === 'zeit' && termination('Abandoned', '0-1') === 'abbruch' &&
    termination('anna won - game abandoned', '1-0') === 'abbruch' && termination('Normal', '0-1') === 'aufgabe' && termination('Game drawn by repetition', '1/2-1/2') === 'wiederholung' &&
    termination('Game drawn by agreement', '1/2-1/2') === 'remis' && termination('Game drawn by insufficient material', '1/2-1/2') === 'material' && termination('Game drawn by 50-move rule', '1/2-1/2') === '50zuege' &&
    termination('Game drawn by timeout vs insufficient material', '1/2-1/2') === 'material' && termination('Normal', '*') === 'offen');
  check('Matt auf dem Brett schlägt ein falsches Ergebnis im Text', (() => { const x = one('[Result "1-0"]\n1. f3 e5 2. g4 Qh4# 1-0'); return x.result === '0-1' && x.end.type === 'matt' && x.end.winner === 1; })());
}

// ---------- 7. Eröffnung erkennen ----------
{
  I18n.set('de');
  const det = (text, side) => Pgn.detectOpening(one(text), side);
  let d = det(SHILLING, 0);
  check('Italienisch wird erkannt, mit der Zahl der Buchzüge', d && d.id === 'italienisch' && d.opening.id === 'italienisch' && d.opening.name === 'Italienische Partie' && d.plies >= 5 && d.plies <= 7 &&
    d.userPlies === Math.ceil(d.plies / 2) && d.book === SC.Book.forOpening(d.opening) && d.candidates[0].id === 'italienisch' && d.candidates.every((c) => c.plies >= 2), d && JSON.stringify([d.id, d.plies, d.userPlies, d.line, d.candidates]));
  check('Zahl der Buchzüge stimmt mit dem Buch überein', (() => {
    const g = one(SHILLING), pos = new C.Position();
    let n = 0;
    for (const u of g.moves) { if (!d.book.find(pos, u)) break; n++; pos.make(pos.moveFromUci(u)); }
    return n === d.plies;
  })());
  d = det('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6', 0);
  check('Spanisch mit Weiß', d && d.id === 'spanisch' && d.plies >= 8 && !d.ambiguous, d && JSON.stringify([d.id, d.plies, d.line]));
  d = det('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6', 1);
  check('Dieselbe Partie mit Schwarz: Offenes Spiel', d && d.id === 'offenes-spiel' && d.plies >= 6, d && JSON.stringify([d.id, d.plies, d.line]));
  d = det('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6', 1);
  check('Sizilianisch mit Schwarz', d && d.id === 'sizilianisch' && d.plies === 10 && d.userPlies === 5, d && JSON.stringify([d.id, d.plies, d.line]));
  check('Sizilianisch aus Sicht von Weiß: keine Eröffnung der App', det('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6', 0) === null);
  d = det('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7', 1);
  const dw = det('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7', 0);
  check('Damengambit: je nach Seite das passende Buch', d && d.id === 'damengambit-abgelehnt' && dw && dw.id === 'damengambit', JSON.stringify([d && d.id, dw && dw.id]));
  d = det('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4', 0);
  check('Evans-Gambit statt Italienisch', d && d.id === 'evans-gambit', d && JSON.stringify([d.id, d.plies, d.candidates]));
  d = det('1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6', 0);
  check('Londoner System', d && d.id === 'london', d && JSON.stringify([d.id, d.plies]));
  check('Unbekannte Eröffnung, zu kurze Partie, Stellung: null', det('1. b3 e5 2. Bb2 Nc6', 0) === null && det('1. b3 e5 2. Bb2 Nc6', 1) === null && det('1. e4', 0) === null &&
    Pgn.detectOpening(one(fx('from-position.pgn')), 0) === null && Pgn.detectOpening(null, 0) === null && Pgn.detectOpening({ moves: ['e2e5'] }, 0) === null);
  d = det('1. e4 e5 2. Nc3 Nf6', 0);
  check('Nur der gemeinsame Anfang: Ergebnis ist als mehrdeutig markiert', d && d.plies === 2 && d.ambiguous === true && d.candidates.length >= 4, d && JSON.stringify([d.id, d.plies, d.ambiguous, d.candidates.length]));
  const lich = Pgn.detectOpening(one(fx('lichess-blitz.pgn')), 0), live = Pgn.detectOpening(one(fx('chesscom-live.pgn')), 0);
  check('Erkennung auf den Exporten', live && live.id === 'italienisch' && live.plies >= 10 && (lich === null || (lich.opening.side === 'w' && lich.plies >= 2 && lich.plies <= 8)),
    JSON.stringify([live && [live.id, live.plies], lich && [lich.id, lich.plies, lich.ambiguous]]));
  I18n.set('en');
  d = det(SHILLING, 0);
  check('Erkannte Eröffnung trägt den Namen in der eingestellten Sprache', d && d.id === 'italienisch' && d.opening.name === 'Italian Game' && d.opening.nameDe === 'Italienische Partie', d && d.opening.name);
  I18n.set('de');
}

// ---------- 8. Rechenplan und Aufbau des Rückblicks (ohne Rechenkern) ----------
{
  I18n.set('de');
  const g = one(SHILLING);
  const plan = Pgn.reviewPlan(g, 0);
  check('Rechenplan: jede Stellung mit dem Lernenden am Zug, die Mattstellung nicht', plan && plan.total === 7 && plan.steps.map((s) => s.ply).join(',') === '0,2,4,6,8,10,12' && plan.openingId === 'italienisch' && plan.userSide === 0,
    plan && plan.steps.map((s) => s.ply).join(','));
  check('Rechenplan: Buchzüge sind markiert und brauchen keine Zugbewertung', plan.steps.slice(0, 3).every((s) => s.inBook && s.evalMove === null) && plan.steps.slice(3).every((s) => !s.inBook && s.evalMove && s.evalMove.cmd === 'evalMove'),
    plan.steps.map((s) => s.inBook).join(','));
  check('Rechenplan: Aufträge wie in app.js (requestAnalysis, evalMove)', same(plan.steps[4].args, { start: START, moves: g.moves.slice(0, 8), multipv: 3, timeMs: 1100, minDepth: 8, maxMs: 6000 }) && plan.steps[4].cmd === 'analyze' &&
    same(plan.steps[4].evalMove.args, { start: START, moves: g.moves.slice(0, 8), move: 'e5f7', timeMs: 450, minDepth: 8, maxMs: 4000 }) && plan.steps[4].move === 'e5f7', JSON.stringify(plan.steps[4]));
  check('Rechenplan: Buchzüge überspringen, eigene Rechenzeiten', Pgn.reviewPlan(g, 0, { skipBook: true }).steps.map((s) => s.ply).join(',') === '6,8,10,12' && Pgn.reviewPlan(g, 0, { timeMs: 200, evalMs: 100, minDepth: 4, maxMs: 900 }).steps[4].args.timeMs === 200 &&
    Pgn.reviewPlan(g, 0, { timeMs: 'x', minDepth: 99 }).steps[4].args.timeMs === 1100 && Pgn.reviewPlan(g, 0, { minDepth: 99 }).steps[4].args.minDepth === 16);
  const pb = Pgn.reviewPlan(g, 1);
  check('Rechenplan für Schwarz', pb.steps.map((s) => s.ply).join(',') === '1,3,5,7,9,11,13' && pb.openingId === 'offenes-spiel');
  const open = one('1. e4 e5 2. Nf3 Nc6 3. Bc4');
  const po = Pgn.reviewPlan(open, 1);
  check('Rechenplan: Endstellung mit dem Lernenden am Zug gehört dazu', po.steps.map((s) => s.ply).join(',') === '1,3,5' && po.steps[2].move === null && po.steps[2].evalMove === null);
  check('Rechenplan: ohne Buch und mit vorgegebener Eröffnung', Pgn.reviewPlan(g, 0, { opening: null }).steps.every((s) => !s.inBook) && Pgn.reviewPlan(g, 0, { opening: null }).openingId === 'frei' &&
    Pgn.reviewPlan(g, 0, { opening: 'spanisch' }).steps.map((s) => s.inBook).join(',') === 'true,true,false,false,false,false,false' && Pgn.reviewPlan(g, 0, { opening: 'gibt-es-nicht' }).openingId === 'frei');
  check('Rechenplan: ungültige Partie', Pgn.reviewPlan(null, 0) === null && Pgn.reviewPlan({ moves: ['e2e5'] }, 0) === null);
  const st = plan.steps[6];
  check('needsEval: nur wenn der Zug nicht unter den Linien ist', Pgn.needsEval(st, { lines: [{ move: 'd1e2', score: -500 }] }) === true && Pgn.needsEval(st, { lines: [{ move: 'c4e2', score: -500 }] }) === false &&
    Pgn.needsEval(st, null) === false && Pgn.needsEval(plan.steps[0], { lines: [{ move: 'd2d4', score: 10 }] }) === false && Pgn.needsEval(null, null) === false);

  // ohne Rechenergebnisse: Buchzüge und Erklärungen der Gegenzüge stehen trotzdem
  let r = Pgn.buildReview(g, 0, {});
  check('Rückblick ohne Rechenergebnisse: Urteil zu jedem eigenen Zug', r && Object.keys(r.fb).join(',') === '0,2,4,6,8,10,12' && [0, 2, 4].every((p) => r.fb[p].quality === 'book') && r.fb[6].title === 'Abseits des Buchs' && r.fb[8].title === 'Zug gespielt',
    r && Object.keys(r.fb).map((k) => r.fb[k].title).join(','));
  check('Rückblick: Erklärung zu jedem Gegenzug', r && [2, 4, 6, 8, 10, 12, 14].every((p) => r.turns[p] && r.turns[p].ply === p && r.turns[p].reply && r.turns[p].reply.paragraphs.length >= 1 && r.turns[p].reply.uci === g.moves[p - 1]) &&
    r.turns[14].reply.paragraphs[0] === 'Schwarz setzt matt.' && r.turns[2].reply.inBook === true, r && JSON.stringify(Object.keys(r.turns)));
  check('Rückblick: Form wie eine Partie aus app.js', r && r.start === START && same(r.moves, g.moves) && same(r.sanEn, g.sans) && r.sans[2] === 'Sf3' && r.sans[12] === 'Le2' && r.userSide === 0 && r.status === 'over' &&
    r.result.type === 'matt' && r.result.winner === 1 && r.opening.id === 'italienisch' && r.openingId === 'italienisch' && r.home === 'italienisch' && r.book === SC.Book.forOpening(r.opening) && same(r.switches, []) &&
    r.pos.fen() === C.replay(START, g.moves).fen() && r.pos.ply === 14 && r.view === null && r.preview === null && r.evals[14] === -30000 && r.imported === true && r.lang === 'de' && r.headers.White === '');
  check('Rückblick: Zusammenfassung und Archiv-Eintrag wie gameSummary/recordGame', r && same(r.summary, Coach.summary(Object.keys(r.fb).map((k) => ({ feedback: r.fb[k] })), 0)) && r.summary.counts.book === 3 && r.summary.moves === 7 &&
    same(r.record, { op: 'italienisch', side: 0, res: 'l', acc: r.summary.accuracy, n: 7, book: 3, mis: 0, bl: 0 }) && r.title === 'Schachmatt – du hast verloren', r && JSON.stringify(r.record));

  // mit vorgegebenen Rechenergebnissen: Urteil genau wie der direkte Aufruf des Coachs
  const an12 = { lines: [{ move: 'd1e2', score: -520, pv: ['d1e2', 'e4e2', 'e1e2'] }, { move: 'c4e2', score: -29998, pv: ['c4e2', 'd4f3'] }], threat: null, static: -400, depth: 9 };
  const an10 = { lines: [{ move: 'd2d3', score: -330, pv: ['d2d3', 'g2h1'] }], threat: null, static: -300, depth: 9 };
  const played10 = { move: 'h1f1', score: -560, pv: ['h1f1', 'g2e4', 'c4e2'], best: null };
  r = Pgn.buildReview(g, 0, { 12: { an: an12, played: null }, 10: { an: an10, played: played10 } });
  const before = (n) => C.replay(START, g.moves.slice(0, n));
  const book = SC.Book.forOpening(r.opening);
  let direct = Coach.judgeMove({ pos: before(12), move: before(12).moveFromUci('c4e2'), entry: null, bookEntries: book.lookup(before(12)), analysis: an12, played: an12.lines[1], userSide: 0, ply: 12, opening: r.opening });
  check('Urteil stimmt mit dem direkten Aufruf von Coach.judgeMove überein (Zug unter den Linien)', same(r.fb[12], direct) && r.fb[12].quality === 'blunder' && /Matt in 1 Zug/.test(r.fb[12].text.join(' ')) && r.fb[12].label === '7. Le2', r.fb[12].text.join(' '));
  direct = Coach.judgeMove({ pos: before(10), move: before(10).moveFromUci('h1f1'), entry: null, bookEntries: [], analysis: an10, played: played10, userSide: 0, ply: 10, opening: r.opening });
  check('Urteil mit eigener Zugbewertung (evalMove)', same(r.fb[10], direct) && ['inacc', 'mistake', 'blunder'].includes(r.fb[10].quality) && r.evals[11] === -560 && r.evals[10] === -330 && r.evals[13] === -29998, r.fb[10].title + ' ' + JSON.stringify(r.evals));
  check('Plan, Bewertung und Fehlersammlung aus der Analyse', r.turns[12].eval === -520 && r.turns[12].plan.source === 'engine' && r.turns[12].plan.candidates[0].sanDe === 'De2' && r.turns[0].plan.source === 'book' && r.turns[8].plan.source === 'pending' &&
    same(r.an[12], an12) && r.mistakes.some((m) => m.bad === 'c4e2' && m.best === 'd1e2' && m.q === 'blunder' && same(m.moves, g.moves.slice(0, 12)) && m.op === 'italienisch' && m.side === 0), JSON.stringify(r.mistakes));
  check('Rückblick: Rechenergebnisse bleiben für einen Neuaufbau erhalten', same(Pgn.buildReview(g, 0, r.analyses).fb, r.fb));

  const junk = { 0: 'x', 2: { an: 'nope' }, 4: { an: { lines: 'x' } }, 6: { an: { lines: [{ move: 'zz', score: 'x' }, null, 7] } }, 8: { an: { lines: [{ move: 'e5f7', score: NaN }] }, played: { move: 5 } },
    10: { an: { lines: [{ move: 'd2d3', score: 10, pv: 'x' }], threat: { move: 1 } }, played: { move: 'a2a3', score: 5 } }, 12: null, 99: { an: an12 } };
  let threw = '';
  try { r = Pgn.buildReview(g, 0, junk); } catch (err) { threw = String(err); }
  check('Unbrauchbare Rechenergebnisse führen zu neutralen Urteilen, nicht zu Fehlern', !threw && r && Object.keys(r.fb).length === 7 && r.fb[8].title === 'Zug gespielt' && r.fb[10].title === 'Zug gespielt' && same(Object.keys(r.an), ['10']), threw || JSON.stringify(Object.keys(r.an)));
  check('Rückblick: ungültige Partie ergibt null', Pgn.buildReview(null, 0, {}) === null && Pgn.buildReview({ moves: ['e2e5'] }, 0, {}) === null && Pgn.buildReview({ moves: 'x' }, 0, null) === null);

  r = Pgn.buildReview(g, 0, {}, null);
  check('Ohne Buch: kein Buchzug, „Freies Spiel“', r.openingId === 'frei' && r.book === null && Object.keys(r.fb).every((k) => r.fb[k].quality !== 'book') && r.record.book === 0 && r.opening.name === 'Freies Spiel');
  const free = { id: 'frei', name: 'Eigener Name', side: 'wb', plans: ['Plan A'], watch: [], pgn: '' };
  check('Ohne Buch: die Oberfläche kann ihr eigenes „Freies Spiel“ mitgeben', Pgn.buildReview(g, 0, {}, free).opening === free && Pgn.buildReview(one('1. b3 e5 2. Bb2 Nc6'), 0, {}, undefined, undefined, free).opening === free);
  r = Pgn.buildReview(g, 0, {}, 'spanisch');
  check('Vorgegebene Eröffnung statt Erkennung', r.openingId === 'spanisch' && r.fb[2].quality === 'book' && r.fb[4].title === 'Abseits des Buchs' && /Der Buchzug ist Lb5/.test(r.fb[4].text.join(' ')) && r.detected === null, r.fb[4].text.join(' '));
  const vienna = one('1. e4 e5 2. Nc3 Nf6 3. f4 d5');
  r = Pgn.buildReview(vienna, 0, {});
  check('Mehrdeutige Erkennung wählt von selbst kein Buch, wird aber gemeldet', r.openingId === 'frei' && r.book === null && r.fb[0].quality !== 'book' && r.detected && r.detected.ambiguous === true && r.detected.plies === 2 &&
    Pgn.reviewPlan(vienna, 0).openingId === 'frei' && Pgn.reviewPlan(vienna, 0).steps.every((x) => !x.inBook), JSON.stringify([r.openingId, r.detected && r.detected.id]));
  r = Pgn.buildReview(vienna, 0, {}, r.detected.id);
  check('Mehrdeutige Erkennung: die Oberfläche kann das Buch trotzdem vorgeben', r.openingId === 'italienisch' && r.fb[0].quality === 'book' && r.fb[2].title === 'Abseits des Buchs' && /Der Buchzug ist Sf3/.test(r.fb[2].text.join(' ')), r.fb[2].text.join(' '));
  r = Pgn.buildReview(g, 1, {});
  check('Rückblick für Schwarz', r.openingId === 'offenes-spiel' && Object.keys(r.fb).join(',') === '1,3,5,7,9,11,13' && r.turns[1].reply.label === '1. e4' && r.result.winner === 1 && r.title === 'Schachmatt – du hast gewonnen' && r.record.res === 'w' &&
    r.fb[13].label === '7… Sf3#' && !r.turns[14], Object.keys(r.fb).join(',') + ' ' + r.title);

  const fp = one('[FEN "6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 31"]\n[SetUp "1"]\n\n31... h5 32. Rd8+ Kh7 33. Rd7 f6 1/2-1/2');
  r = Pgn.buildReview(fp, 1, {});
  check('Partie aus einer Stellung: richtige Zugnummern, Plätze nach der Zugliste', r && r.fb[0].label === '31… h5' && r.fb[0].ply === 0 && r.fb[2].label === '32… Kh7' && r.turns[2].reply.label === '32. Td8+' && r.turns[2].ply === 2 &&
    r.fromPosition && r.startPly === 61 && r.openingId === 'frei' && same(r.mistakes, []) && r.result.type === 'remis', r && [r.fb[0].label, r.fb[2].label, r.turns[2].reply.label].join(' | '));
  r = Pgn.buildReview(one(fx('multi.pgn').split('\n\n\n')[2]), 0, {});
  check('Partie ohne Ergebnis: kein Archiv-Eintrag mit erfundenem Ausgang', r && r.result.type === 'offen' && r.record.res === null && r.title === 'Partie ohne Ergebnis' && r.turns[10] && r.turns[10].plan, r && JSON.stringify(r.record));
}

// ---------- englische Texte prüfen (wie in coach-test-en.js) ----------
const bookTexts = new Set();
function collectBookTexts() {
  const add = (s) => { if (typeof s === 'string' && s.trim()) bookTexts.add(s); };
  for (const o0 of OPENINGS) {
    for (const o of [o0, I18n.opening(o0)]) {
      [o.name, o.nameDe, o.summary, o.idea, o.eco].forEach(add);
      (o.plans || []).forEach(add); (o.watch || []).forEach(add); (o.tags || []).forEach(add);
    }
    const book = SC.Book.forOpening(o0);
    add(book.intro);
    for (const list of book.map.values()) for (const e of list) [e.comment, e.name, e.line, e.nameDe, e.lineDe].forEach(add);
  }
}
const PROPER = /Sämisch|Göring|Jänisch|Grünfeld|Réti|Maróczy|Gligorić/g;
const GERMAN_WORDS = new Set(('der die das und nicht ist sind den dem des ein eine einen einem einer eines mit auf für von du dein deine deinen deinem deiner ' +
  'zug züge zügen läufer springer bauer bauern turm türme dame damen könig weiß schwarz rochade rochiert rochiere aber oder wird kann kannst nach zu zum zur im ' +
  'bei sich auch noch nur wenn dann sehr hier steht stehen stehst droht feld felder linie reihe matt schach figur figuren stellung gegen über vor wie es er sie ' +
  'ihn ihm sein seine mehr weniger schon merksatz grundsatz hauptzug buchzug fehler zentrum besser bester guter ungenau grober spielbar vorsicht einverstanden ' +
  'achtung dich dir ich mein hast hat habe ihr euch wir uns nicht kein keine keinen durch ohne bis seit weil dass damit dafür diese dieser diesen jede jeder ' +
  'jeden schlägt greift deckt fesselt tauscht entwickelt besetzt gewinnt stellt zieht bietet gibt nimmt wehrt rückt öffnet stützt führt holt verbindet ' +
  'ungedeckt ungedeckte ungedeckten gedeckt angegriffen freibauer freibauern vorposten gabel spieß abzug hebel raum flügel königsflügel damenflügel ' +
  'eröffnung mittelspiel endspiel bewertung gegner gegners gegnerische halte spiele tausche lauf decke prüfe kurz lang partie remis patt aufgegeben verloren gewonnen').split(/\s+/));
const GERMAN_MOVE = /(^|[^A-Za-zÄÖÜäöüß])([SLTD][a-h1-8]?x?[a-h][1-8])(?![A-Za-z])|(^|[^0-9.,])0-0(-0)?(?![0-9])/;
function leftover(s) {
  const x = s.replace(PROPER, 'X');
  const um = /[äöüÄÖÜß„]/.exec(x);
  if (um) return `Umlaut „${x.slice(Math.max(0, um.index - 12), um.index + 12)}“`;
  for (const w of x.split(/[^A-Za-zÄÖÜäöüß]+/)) if (w && GERMAN_WORDS.has(w.toLowerCase())) return `Wort „${w}“`;
  const mv = GERMAN_MOVE.exec(x);
  return mv ? `Notation „${mv[0].trim()}“` : '';
}
const bookList = () => [...bookTexts].sort((a, b) => b.length - a.length);
/** Was in `v` noch deutsch aussieht (Buchtexte zählen nicht); '' wenn alles englisch ist. */
function germanIn(v, list) {
  const SAN = /^(O-O(-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?)[+#]?$/;
  const out = [];
  let strings = 0;
  const walk = (x, key) => {
    if (typeof x === 'string') {
      if (!x) return;
      strings++;
      if (key === 'sanDe' || key === 'reply' || key === 'answer' || key === 'sans') { if (!SAN.test(x)) out.push(`Notation „${x}“ in ${key}`); return; }
      if (key === 'phase' || bookTexts.has(x)) return;
      let why = leftover(x);
      if (!why) return;
      let rest = x;
      for (const b of list) if (b.length > 2 && rest.includes(b)) rest = rest.split(b).join(' § ');
      why = leftover(rest);
      if (why) out.push(`${why} in: ${x.slice(0, 140)}`);
    } else if (Array.isArray(x)) x.forEach((y) => walk(y, key));
    else if (x && typeof x === 'object') for (const k of Object.keys(x)) walk(x[k], k);
  };
  walk(v, '');
  return { text: out.slice(0, 3).join(' | '), strings };
}
const texts = (r) => ({ fb: r.fb, turns: r.turns, summary: r.summary, title: r.title });

// ---------- 9. review(): Ablauf, Fortschritt, Abbruch – und 10. der echte Rechenkern ----------
(async () => {
  I18n.set('de');
  const g = one(SHILLING);
  const fakeLine = (args) => { const pos = C.replay(args.start, args.moves); const m = pos.legal()[0]; return { move: pos.uci(m), score: 0, pv: [pos.uci(m)] }; };
  const fake = (log) => (cmd, args) => {
    log.push(cmd + ':' + args.moves.length);
    return cmd === 'analyze' ? Promise.resolve({ lines: [fakeLine(args)], threat: null, static: 0, depth: 1 }) : Promise.resolve({ move: args.move, score: -50, pv: [args.move], best: null });
  };
  {
    const log = [], prog = [];
    const r = await Pgn.review(g, 0, fake(log), { onProgress: (a, b) => prog.push(a + '/' + b) });
    check('review: Fortschritt von 0 bis zur Gesamtzahl', prog.join(' ') === '0/7 1/7 2/7 3/7 4/7 5/7 6/7 7/7', prog.join(' '));
    check('review: Aufträge in Zugfolge, Zugbewertung nur außerhalb des Buchs', log.join(' ') === 'analyze:0 analyze:2 analyze:4 analyze:6 evalMove:6 analyze:8 evalMove:8 analyze:10 evalMove:10 analyze:12 evalMove:12', log.join(' '));
    check('review: Ergebnis wie buildReview mit denselben Rechenergebnissen', r && same(texts(r), texts(Pgn.buildReview(g, 0, r.analyses))) && r.detected && r.detected.id === 'italienisch' && Object.keys(r.analyses).join(',') === '0,2,4,6,8,10,12' &&
      r.evals[7] === -50 && r.fb[6].quality !== 'book');
  }
  {
    const log = [];
    let job = null;
    job = Pgn.review(g, 0, fake(log), { onProgress: (done) => { if (done === 2) job.cancel(); } });
    const r = await job;
    check('review: Abbruch über cancel() – Ergebnis null, keine weiteren Aufträge', r === null && log.join(' ') === 'analyze:0 analyze:2' && typeof job.cancel === 'function', log.join(' '));
    const log2 = [];
    let stop = false;
    const r2 = await Pgn.review(g, 0, (cmd, args) => { if (log2.length === 3) stop = true; return fake(log2)(cmd, args); }, { isCancelled: () => stop });
    check('review: Abbruch über isCancelled() zwischen zwei Zügen', r2 === null && log2.length === 4, log2.join(' '));
    const log3 = [];
    const r3 = await Pgn.review(g, 0, fake(log3), { isCancelled: () => true });
    check('review: sofortiger Abbruch stellt keinen Auftrag', r3 === null && log3.length === 0);
  }
  {
    let calls = 0;
    const r = await Pgn.review(g, 0, () => { calls++; return calls % 2 ? Promise.reject(new Error('abgebrochen')) : (() => { throw new Error('kaputt'); })(); });
    check('review: Ausfall des Rechenkerns ergibt neutrale Urteile statt eines Fehlers', r && calls === 7 && Object.keys(r.fb).length === 7 && r.fb[0].quality === 'book' && r.fb[8].title === 'Zug gespielt' && Object.keys(r.an).length === 0, r && r.fb[8].title);
    const sync = await Pgn.review(g, 0, (cmd, args) => (cmd === 'analyze' ? { lines: [fakeLine(args)], threat: null } : { move: args.move, score: 0, pv: [args.move] }), { skipBook: true });
    check('review: Rechenfunktion darf den Wert auch direkt liefern; skipBook', sync && Object.keys(sync.analyses).join(',') === '6,8,10,12' && sync.fb[0].quality === 'book' && sync.fb[12].quality !== null);
    check('review: ungültige Partie ergibt null', (await Pgn.review({ moves: ['e2e5'] }, 0, fake([]))) === null && (await Pgn.review(null, 0, fake([]))) === null);
    const fixed = await Pgn.review(g, 0, fake([]), { opening: 'spanisch' });
    const none = await Pgn.review(g, 0, fake([]), { opening: null, fallbackOpening: { id: 'frei', name: 'Frei', plans: [], watch: [], pgn: '' } });
    check('review: Eröffnung vorgeben oder abschalten', fixed.openingId === 'spanisch' && fixed.fb[4].quality !== 'book' && none.openingId === 'frei' && none.opening.name === 'Frei' && none.fb[0].quality !== 'book');
  }

  // ----- echter Rechenkern, Deutsch -----
  const engine = (cmd, args) => Promise.resolve(E.run(cmd, args));
  const t0 = Date.now();
  const de = await Pgn.review(g, 0, engine);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const q = (r) => Object.keys(r.fb).map((k) => r.fb[k].quality).join(',');
  check(`Echter Rechenkern (${secs} s): Buchzüge, dann die Fehler der Partie`, de && [0, 2, 4].every((p) => de.fb[p].quality === 'book') && de.fb[12].quality === 'blunder' && ['mistake', 'blunder'].includes(de.fb[8].quality) &&
    de.summary.counts.book === 3 && de.summary.moves === 7 && de.summary.moments.length >= 2 && de.summary.accuracy < 95, de && q(de));
  check('Deutsch: zugelassenes Matt wird benannt, Notation ist deutsch', de && /Das erlaubt ein Matt in 1 Zug, beginnend mit Sf3#\./.test(de.fb[12].text.join(' ')) && de.fb[12].label === '7. Le2' && de.fb[8].label === '5. Sxf7' &&
    de.sans[8] === 'Sxf7' && de.sanEn[8] === 'Nxf7' && de.turns[8].reply.label === '4… Dg5' && de.fb[12].title === 'Grober Fehler', de && de.fb[12].text.join(' '));
  check('Deutsch: Gegenzüge erklärt, Warnungen, Ausgang', de && /Schwarz greift deinen ungedeckten Springer auf e5/.test(de.turns[8].reply.paragraphs.join(' ')) && de.turns[8].reply.warnings.some((w) => w.kind === 'hanging') &&
    de.turns[12].reply.warnings.some((w) => w.kind === 'check') && de.turns[14].reply.paragraphs[0] === 'Schwarz setzt matt.' && de.title === 'Schachmatt – du hast verloren' && de.result.type === 'matt' &&
    de.evals[14] === -30000 && de.record.res === 'l' && de.record.book === 3 && de.mistakes.some((m) => m.bad === 'c4e2'), de && de.turns[8].reply.paragraphs.join(' '));
  check('Bewertungen für die Kurve: aus Sicht von Weiß, zum Ende hin verloren', de && typeof de.evals[0] === 'number' && Math.abs(de.evals[0]) < 120 && de.evals[12] < -200 && de.evals[13] < -20000 && [0, 2, 4, 6, 8, 10, 12].every((p) => de.turns[p].eval === de.evals[p]),
    de && JSON.stringify(de.evals));
  check('Rechenergebnisse gehen unverändert an den Coach', de && [0, 2, 4, 6, 8, 10, 12].every((p) => same(de.an[p], de.analyses[p].an)));
  {
    // genau wie app.js: dieselben Aufrufe von Hand, Zug für Zug (userMove, cpuMove, beginUserTurn)
    const book = SC.Book.forOpening(de.opening);
    let bad = '';
    for (let i = 0; i < g.moves.length && !bad; i++) {
      const pos = C.replay(START, g.moves.slice(0, i)), uci = g.moves[i], m = pos.moveFromUci(uci);
      if (i % 2 === 0) {
        const an = de.an[i], entry = book.find(pos, uci), bookEntries = book.lookup(pos);
        const played = entry ? null : (an.lines.find((l) => l.move === uci) || de.analyses[i].played);
        const fb = entry ? Coach.judgeMove({ pos, move: m, entry, bookEntries, userSide: 0, ply: i, opening: de.opening })
          : Coach.judgeMove({ pos, move: m, entry: null, bookEntries, analysis: an, played, userSide: 0, ply: i, opening: de.opening });
        if (!same(fb, de.fb[i])) bad = `Urteil ${i}`;
        const plan = Coach.buildPlan({ pos, book, analysis: an, userSide: 0, ply: i, opening: de.opening });
        if (!same(plan, de.turns[i].plan)) bad = bad || `Plan ${i}`;
        const tw = Coach.threatWarning(pos, an, 0, de.turns[i].reply ? de.turns[i].reply.warnings : []) || null;
        if (!same(tw, de.turns[i].threat)) bad = bad || `Drohung ${i}`;
        if (!entry && played && de.evals[i + 1] !== played.score) bad = bad || `Bewertung ${i + 1}`;
      } else {
        const entry = book.find(pos, uci);
        const reply = Coach.describeReply({ pos, move: m, entry, userSide: 0, ply: i });
        reply.sideLine = !!entry && !entry.main;
        const got = Object.assign({}, de.turns[i + 1].reply);
        delete got.theory;
        if (!same(reply, got)) bad = `Antwort ${i}`;
      }
    }
    check('Rückblick entspricht Zug für Zug den Aufrufen einer laufenden Partie in app.js', !bad && same(de.summary, Coach.summary(Object.keys(de.fb).map((k) => ({ feedback: de.fb[k] })), 0)), bad);
  }
  check('Deutsch: keine englischen Reste in den Urteilen', de && !/\b(the|your|White|Black|move|mate|check|Better|Blunder|Mistake)\b/.test(JSON.stringify([Object.keys(de.fb).map((k) => [de.fb[k].title, de.fb[k].text]), de.title, de.summary.lessons])),
    de && JSON.stringify(Object.keys(de.fb).map((k) => de.fb[k].title)));

  // ----- Englisch: derselbe Rückblick, neu aufgebaut; dann eine zweite Partie ganz auf Englisch -----
  I18n.set('en');
  collectBookTexts();
  const list = bookList();
  check('Prüfer für deutsche Reste arbeitet', !!leftover('Besser war Sf3.') && !!leftover('Txd1+ 0-0') && !!leftover('Schachmatt – du hast verloren') && !leftover('Better was Nf3. Nxe5 Rxd1+ O-O 3… Bc5') && bookTexts.size > 500, String(bookTexts.size));
  const en = Pgn.buildReview(g, 0, de.analyses);
  let left = germanIn(texts(en), list);
  check(`English: rebuilt from the same analyses, no German leftovers (${left.strings} strings)`, en && !left.text && left.strings > 150, left.text);
  check('English: same verdicts, English wording and notation', en && q(en) === q(de) && en.lang === 'en' && /That allows a mate in 1 move, starting with Nf3#\./.test(en.fb[12].text.join(' ')) && en.fb[12].label === '7. Be2' &&
    en.fb[12].title === 'Blunder' && en.sans[8] === 'Nxf7' && en.turns[8].reply.label === '4… Qg5' && en.turns[14].reply.paragraphs[0] === 'Black delivers checkmate.' && en.title === 'Checkmate – you lost' &&
    en.opening.name === 'Italian Game' && same(en.evals, de.evals) && same(en.record, de.record) && same(en.mistakes, de.mistakes), en && en.fb[12].text.join(' '));
  const g2 = one(SCHOLAR);
  const t1 = Date.now();
  const en2 = await Pgn.review(g2, 1, engine);
  left = germanIn(texts(en2), list);
  check(`English: full review with the real engine, playing Black (${((Date.now() - t1) / 1000).toFixed(1)} s)`, en2 && en2.openingId === 'offenes-spiel' && en2.fb[1].quality === 'book' && en2.fb[5].quality === 'blunder' &&
    /That allows a mate in 1 move, starting with Qxf7#\./.test(en2.fb[5].text.join(' ')) && en2.fb[5].label === '3… Nf6' && en2.turns[5].reply.warnings.some((w) => w.kind === 'mate' && /Watch out, mate threat/.test(w.text)) &&
    en2.title === 'Checkmate – you lost' && en2.result.winner === 0 && en2.evals[7] === 30000 && en2.record.res === 'l' && en2.mistakes.length >= 1 && en2.mistakes[0].bad === 'g8f6', en2 && q(en2) + ' ' + en2.fb[5].text.join(' '));
  check(`English: no German leftovers in the second review (${left.strings} strings)`, !left.text && left.strings > 60, left.text);
  const errs = ['', 'x'.repeat(300001), '[White "a"]', 'Hello there', '1. e4 e5 2. Nxe5', '1. Nf3 Nf6 2. d3 d6 3. Nd2', '1. e4 xyz', '[Variant "Atomic"]\n1. e4', '[FEN "x"]\n1. e4', '1. e4 e5 2. Ke3 1-0\n1. d4 Kd7 *']
    .map((x) => { const r = Pgn.parse(x); return [r.error.en].concat(r.skipped.map((s) => s.error.en)); });
  left = germanIn(errs, list);
  const ends = ['matt', 'patt', 'material', 'wiederholung', '50zuege', 'remis', 'zeit', 'aufgabe', 'abbruch', 'ergebnis', 'offen'].map((type) => [Pgn.resultText({ end: { type, winner: 0 } }, 0), Pgn.resultText({ end: { type, winner: 0 } }, 1)]);
  check('English: error messages and result titles are English', !left.text && left.strings >= 11 && !germanIn(ends, list).text && new Set(ends.flat()).size >= 16, left.text || germanIn(ends, list).text);

  // ----- Sprachwechsel im laufenden Betrieb: derselbe Rückblick wieder auf Deutsch -----
  I18n.set('de');
  const again = Pgn.buildReview(g, 0, en.analyses);
  check('Sprachwechsel zurück: neu aufgebauter Rückblick ist wieder deutsch und unverändert', same(texts(again), texts(de)) && again.lang === 'de' && again.opening.name === 'Italienische Partie');
  process.exit(failed ? 1 : 0);
})().catch((err) => { console.log('FAIL Ausnahme im Test – ' + String((err && err.stack) || err)); process.exit(1); });
