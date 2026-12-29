// Prüft den Einstiegsberater: Antworten prüfen, Empfehlung für alle Antwortkombinationen, Nachjustieren aus dem Partiearchiv.
// Aufruf: node tests/advisor-test.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'web', 'js');
for (const f of fs.readdirSync(dir).filter((n) => /^openings.*\.js$/.test(n))) require(path.join(dir, f));
const A = require(path.join(dir, 'advisor.js'));
const P = require(path.join(dir, 'profile.js'));
const O = globalThis.SC_OPENINGS;
let failed = 0;
const check = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };
const GERMAN = /[äöüßÄÖÜ]|\b(der|die|das|und|nicht|ist|den|dem|ein|eine|mit|auf|für|von|du|dein|deine|Zug|Züge|Läufer|Springer|Bauer|Bauern|Turm|Dame|König|Weiß|Schwarz|Rochade|aber|oder|wird|kann|nach|Partie|Eröffnung|Tipp|Brett|Einstellungen|Hilfe|zurück|Strategie)\b/;
const pair = (x) => !!x && typeof x.de === 'string' && typeof x.en === 'string' && x.de.length > 3 && x.en.length > 3 && x.de !== x.en && !GERMAN.test(x.en);

// ---------- 1. Fragen und Prüfung der Antworten ----------
check('Vier Fragen mit festen Kennungen', A.QUESTIONS.map((q) => q.id).join() === 'experience,goal,style,side'
  && A.question('experience').options.map((o) => o.id).join() === 'rules,casual,regular,club'
  && A.question('goal').options.map((o) => o.id).join() === 'openings,blunders,planning,play'
  && A.question('style').options.map((o) => o.id).join() === 'calm,attack,any'
  && A.question('side').options.map((o) => o.id).join() === 'w,b,any');
const texts = [];
for (const q of A.QUESTIONS) { texts.push(q.q); for (const o of q.options) texts.push(o.label); }
check('Alle Fragen und Antworten sind zweisprachig', texts.every(pair), JSON.stringify(texts.filter((x) => !pair(x)).slice(0, 3)));

const good = { experience: 'casual', goal: 'openings', style: 'calm', side: 'any' };
check('Gültige Antworten bleiben erhalten', JSON.stringify(A.sanitize(good)) === JSON.stringify(good));
check('Fremde Felder werden entfernt', JSON.stringify(A.sanitize(Object.assign({ x: '<script>', __proto__: { goal: 'play' } }, good))) === JSON.stringify(good));
check('Unvollständige oder falsche Antworten ergeben null', [null, undefined, 'x', 7, [], {}, { experience: 'rules' },
  Object.assign({}, good, { goal: 'win' }), Object.assign({}, good, { side: 1 }), Object.assign({}, good, { style: ['calm'] }),
  Object.assign({}, good, { experience: 'RULES' })].every((raw) => A.sanitize(raw) === null));
check('Ergebnis ist eine eigene Kopie', A.sanitize(good) !== good && Object.keys(A.sanitize(good)).join() === 'experience,goal,style,side');
check('Offene Fragen werden benannt', A.missing({ experience: 'rules', side: 'x' }).join() === 'goal,style,side' && A.missing(null).length === 4 && A.missing(good).length === 0);
check('Ohne gültige Antworten gibt es keine Empfehlung', A.recommend(null, O) === null && A.recommend({ experience: 'rules' }, O) === null);

// ---------- 2. Empfehlung: alle 4 × 4 × 3 × 3 Kombinationen ----------
const byId = (id) => O.find((o) => o.id === id);
const MAX = { rules: 1, casual: 1, regular: 2, club: 3 };
const COACH = ['full', 'ask', 'propose', 'errors'], LOYALTY = ['high', 'mid', 'low'], KEYS = ['side', 'opening', 'level', 'coach', 'loyalty', 'predict'];
const bad = [];
let combos = 0;
const all = {};
for (const e of A.question('experience').options) for (const g of A.question('goal').options) for (const st of A.question('style').options) for (const sd of A.question('side').options) {
  const a = { experience: e.id, goal: g.id, style: st.id, side: sd.id }, key = [e.id, g.id, st.id, sd.id].join('/');
  const r = A.recommend(a, O);
  combos++;
  all[key] = r;
  const say = (what) => bad.push(`${key}: ${what}`);
  if (!r) { say('keine Empfehlung'); continue; }
  if (r.side !== 'w' && r.side !== 'b') say('Farbe ' + r.side);
  if (sd.id !== 'any' && r.side !== sd.id) say('gewünschte Farbe nicht beachtet');
  if (sd.id === 'any' && r.side !== 'w') say('ohne Wunsch sollte es Weiß sein');
  const o = byId(r.openingId);
  if (r.openingId !== 'frei') {
    if (!o) { say('unbekannte Eröffnung ' + r.openingId); continue; }
    if (o.side !== r.side) say(`${o.id} ist keine Eröffnung für ${r.side}`);
    if (o.level > MAX[e.id]) say(`${o.id} (Schwierigkeit ${o.level}) ist zu schwer`);
    if (o.tags.includes('Gambit') && (e.id === 'rules' || e.id === 'casual')) say(`Gambit ${o.id} für Anfänger`);
    if (o.tags.includes('Gambit') && st.id !== 'attack') say(`Gambit ${o.id} ohne Angriffswunsch`);
  } else if (!(g.id === 'play' && st.id === 'any')) say('freies Spiel ohne Anlass');
  if (!Number.isInteger(r.level) || r.level < 1 || r.level > 6) say('Stufe ' + r.level);
  if (!COACH.includes(r.coach)) say('Coaching ' + r.coach);
  if (!LOYALTY.includes(r.loyalty)) say('Eröffnungstreue ' + r.loyalty);
  if (!Array.isArray(r.reasons) || r.reasons.map((x) => x.key).join() !== KEYS.join()) say('Begründungen: ' + JSON.stringify((r.reasons || []).map((x) => x && x.key)));
  else for (const x of r.reasons) if (!pair(x)) say(`Begründung ${x.key} nicht zweisprachig: ${JSON.stringify(x)}`);
  if (r.reasons && !r.reasons.every((x) => /^Weil /.test(x.de) && /^Because /.test(x.en))) say('Begründung beginnt nicht mit „Weil“');
  if (g.id === 'openings' && r.loyalty !== 'high') say('Eröffnung lernen ohne Theorietreue');
  if (g.id === 'planning' && r.coach !== 'propose') say('Vorausplanen ohne „Vorschlagen“');
  if (g.id === 'play' && r.coach !== 'errors') say('Einfach spielen ohne „Nur Fehler“');
}
check(`Alle ${combos} Antwortkombinationen ergeben eine stimmige Empfehlung`, combos === 144 && bad.length === 0, bad.slice(0, 6).join(' ¦ '));

const rec = (experience, goal, style, side) => all[[experience, goal, style, side].join('/')];
let r = rec('rules', 'openings', 'calm', 'w');
check('Einsteiger, ruhig, Weiß: Italienisch oder London, Stufe 1, Begleiten, Theorie', ['italienisch', 'london'].includes(r.openingId) && r.level === 1 && r.coach === 'full' && r.loyalty === 'high', JSON.stringify(r).slice(0, 110));
r = rec('casual', 'openings', 'attack', 'w');
check('Gelegenheitsspieler mit Angriffslust: noch kein Gambit', r.openingId === 'schottisch' && /Gambit/.test(r.reasons[1].de), r.openingId);
r = rec('regular', 'openings', 'attack', 'w');
check('Regelmäßiger Spieler mit Angriffslust: ein Gambit, Modus „Fordern“', byId(r.openingId).tags.includes('Gambit') && r.coach === 'ask' && r.level === 3, r.openingId);
r = rec('club', 'play', 'attack', 'b');
check('Vereinsspieler mit Schwarz im Angriff: Sizilianisch, Stufe 5, nur Fehler, früh abweichend', r.openingId === 'sizilianisch' && r.level === 5 && r.coach === 'errors' && r.loyalty === 'low', JSON.stringify(r).slice(0, 110));
r = rec('rules', 'blunders', 'any', 'b');
check('Einsteiger mit Schwarz, weniger einstellen: einfache Eröffnung, Coach prüft jeden Zug', byId(r.openingId).level === 1 && r.side === 'b' && r.coach === 'propose', r.openingId);
r = rec('regular', 'blunders', 'calm', 'w');
check('Erfahrene, weniger einstellen: selbstständig, Coach meldet Fehler', r.coach === 'errors' && r.loyalty === 'mid');
r = rec('casual', 'play', 'any', 'any');
check('Einfach spielen ohne Vorliebe: freies Spiel mit Weiß', r.openingId === 'frei' && r.side === 'w' && r.coach === 'errors');
check('Mehr Erfahrung ergibt nie einen schwächeren Gegner', ['openings', 'blunders', 'planning', 'play'].every((g) =>
  A.EXPERIENCE.map((e) => rec(e, g, 'any', 'w').level).every((lv, i, list) => i === 0 || lv >= list[i - 1])));
check('Empfehlung ist wiederholbar und verändert die Antworten nicht', (() => {
  const a = Object.freeze(Object.assign({}, good));
  return JSON.stringify(A.recommend(a, O)) === JSON.stringify(A.recommend(a, O));
})());
// andere oder fehlende Eröffnungsdaten: nie eine Eröffnung, die es nicht gibt
r = A.recommend({ experience: 'club', goal: 'openings', style: 'attack', side: 'w' }, []);
check('Ohne Eröffnungsdaten: freies Spiel statt einer unbekannten Kennung', r.openingId === 'frei' && pair(r.reasons[1]));
r = A.recommend({ experience: 'rules', goal: 'openings', style: 'calm', side: 'w' }, [{ id: 'neu', side: 'w', level: 1, tags: [] }, { id: 'schwer', side: 'w', level: 3, tags: [] }, null, { id: 5 }]);
check('Unbekannte Daten: leichteste passende Eröffnung der Farbe', r.openingId === 'neu' && pair(r.reasons[1]), r.openingId);

// ---------- 3. Nachjustieren ----------
const DAY = 86400000, NOW = 1_800_000_000_000;
let n = 0;
/** Partien als Kurzschrift: 'w82' = Sieg mit 82 % Genauigkeit; die letzte Partie liegt eine Stunde zurück. */
const archive = (list, level, extra) => {
  const p = P.empty();
  list.forEach((code, i) => P.recordGame(p, Object.assign({ id: 'g' + (n++), t: NOW - (list.length - i) * 3600000, op: 'italienisch', side: 0, level,
    res: code[0], acc: code.length > 1 ? +code.slice(1) : null, n: 30, book: 5, mis: 1, bl: 0 }, extra && extra[i])));
  return P.sanitize(p);
};
const S = (over) => Object.assign({ level: 2, coach: 'ask', coachSince: 0, snooze: {} }, over);
const kind = (x) => (x ? `${x.kind}→${x.to}` : 'nichts');

check('Leeres Archiv: kein Vorschlag', A.adjust(P.empty(), S(), NOW) === null && A.adjust(null, S(), NOW) === null && A.adjust(P.empty(), null, NOW) === null);
let a = A.adjust(archive(['l60', 'w80', 'w78', 'w84'], 2), S(), NOW);
check('Drei klare Siege auf der Stufe: eine Stufe höher', kind(a) === 'level-up→3' && pair(a.reason), kind(a));
check('Zwei Siege reichen nicht', A.adjust(archive(['w80', 'w84'], 2), S(), NOW) === null);
check('Siege mit schwacher Genauigkeit reichen nicht', A.adjust(archive(['w55', 'w60', 'w62'], 2), S(), NOW) === null);
check('Siege ohne Bewertung reichen nicht', A.adjust(archive(['w', 'w80', 'w90'], 2), S(), NOW) === null);
check('Siege mit mehreren groben Fehlern reichen nicht', A.adjust(archive(['w80', 'w80', 'w80'], 2, [{ bl: 1 }, { bl: 1 }, {}]), S(), NOW) === null);
check('Ein Remis unterbricht die Serie', A.adjust(archive(['w80', 'w80', 'd80', 'w80'], 2), S(), NOW) === null);
check('Siege auf einer anderen Stufe zählen nicht', A.adjust(archive(['w80', 'w80', 'w80'], 1), S(), NOW) === null);
check('Serie zählt nur ohne Unterbrechung auf der eingestellten Stufe', A.adjust(archive(['w80', 'w80', 'w80', 'w80'], 2, [{}, {}, {}, { level: 4 }]), S(), NOW) === null);
check('Auf Stufe 6 geht es nicht höher', A.adjust(archive(['w90', 'w90', 'w90'], 6), S({ level: 6 }), NOW) === null);
a = A.adjust(archive(['w70', 'l40', 'l52', 'l'], 3), S({ level: 3 }), NOW);
check('Drei Niederlagen in Folge: eine Stufe tiefer', kind(a) === 'level-down→2' && pair(a.reason), kind(a));
check('Auf Stufe 1 geht es nicht tiefer', A.adjust(archive(['l40', 'l40', 'l40'], 1), S({ level: 1 }), NOW) === null);
check('Niederlage, Sieg, Niederlage: kein Vorschlag', A.adjust(archive(['l40', 'w80', 'l40'], 3), S({ level: 3 }), NOW) === null);
a = A.adjust(archive(['d88', 'l90', 'w86', 'd95'], 2), S({ coach: 'full' }), NOW);
check('Vier sehr genaue Partien im Modus „Begleiten“: „Fordern“ vorschlagen', kind(a) === 'mode→ask' && pair(a.reason), kind(a));
check('Im Modus „Fordern“ kommt kein weiterer Modus-Vorschlag', A.adjust(archive(['d88', 'l90', 'w86', 'd95'], 2), S({ coach: 'ask' }), NOW) === null);
check('Eine ungenaue Partie dazwischen: kein Modus-Vorschlag', A.adjust(archive(['d88', 'l70', 'w86', 'd95'], 2), S({ coach: 'full' }), NOW) === null);
check('Partien vor dem Wechsel des Modus zählen nicht', A.adjust(archive(['d88', 'l90', 'w86', 'd95'], 2), S({ coach: 'full', coachSince: NOW - 2.5 * 3600000 }), NOW) === null);
a = A.adjust(archive(['w90', 'w92', 'w95', 'w91'], 2), S({ coach: 'full' }), NOW);
check('Immer nur ein Vorschlag: erst die Stufe, dann der Modus', kind(a) === 'level-up→3', kind(a));
const old = archive(['w80', 'w80', 'w80'], 2);
old.games.forEach((g) => { g.t -= 40 * DAY; });
check('Alte Partien (über 30 Tage) zählen nicht', A.adjust(old, S(), NOW) === null);
check('Kaputte Einstellungen oder Daten: kein Vorschlag, kein Absturz', A.adjust(archive(['w80', 'w80', 'w80'], 2), S({ level: 'x' }), NOW) === null
  && A.adjust({ games: [null, 5, { res: 'w' }, { res: 'w', t: 'x', level: 2 }] }, S(), NOW) === null && A.adjust(archive(['w80', 'w80', 'w80'], 2), S(), NaN) === null);

// „Nicht jetzt“: derselbe Vorschlag ruht für die nächsten drei Partien
const wins = ['l60', 'w80', 'w78', 'w84'];
let snooze = A.snooze({}, 'level-up', NOW);
check('Abgelehnter Vorschlag kommt nicht sofort wieder', A.adjust(archive(wins, 2), S({ snooze }), NOW + 1000) === null);
const later = (count) => {
  const p = archive(wins, 2);
  for (let i = 1; i <= count; i++) P.recordGame(p, { id: 'n' + i, t: NOW + i * 3600000, op: 'italienisch', side: 0, level: 2, res: 'w', acc: 85, n: 30, book: 5, mis: 0, bl: 0 });
  return p;
};
check('Nach zwei weiteren Partien ruht er noch', A.adjust(later(2), S({ snooze }), NOW + DAY) === null);
check('Nach drei weiteren Partien darf er wiederkommen', kind(A.adjust(later(3), S({ snooze }), NOW + DAY)) === 'level-up→3');
a = A.adjust(archive(['w90', 'w92', 'w95', 'w91'], 2), S({ coach: 'full', snooze }), NOW + 1000);
check('Ruht die eine Art, bleibt eine andere möglich', kind(a) === 'mode→ask', kind(a));
check('Ablehnen gilt nur für die genannte Art', kind(A.adjust(archive(['l40', 'l40', 'l40'], 3), S({ level: 3, snooze }), NOW + 1000)) === 'level-down→2');
check('Merkliste wird geprüft', JSON.stringify(A.sanitizeSnooze({ 'level-up': NOW, mode: 'x', 'level-down': -4, fremd: 5, __proto__: { mode: 7 } })) === JSON.stringify({ 'level-up': NOW })
  && JSON.stringify(A.sanitizeSnooze('x')) === '{}' && JSON.stringify(A.snooze(null, 'unbekannt', NOW)) === '{}' && JSON.stringify(A.snooze({ mode: 5 }, 'level-down', NaN)) === JSON.stringify({ mode: 5 }));
check('Vorschlag ist nie mehr als ein Schritt', [1, 2, 3, 4, 5, 6].every((lv) => {
  const up = A.adjust(archive(['w90', 'w90', 'w90'], lv), S({ level: lv }), NOW), down = A.adjust(archive(['l40', 'l40', 'l40'], lv), S({ level: lv }), NOW);
  return (!up || up.to === lv + 1) && (!down || down.to === lv - 1);
}));

// Zusatzhinweis auf die Endspiel-Grundlagen: nur für alle, die gerade erst die Regeln kennen
check('Hinweis auf die Endspiel-Grundlagen: für Einsteiger in beiden Sprachen, sonst nicht', ['rules', 'casual', 'regular', 'club'].every((experience) => {
  const tip = A.recommend({ experience, goal: 'openings', style: 'calm', side: 'w' }, O).tip;
  return experience === 'rules'
    ? !!tip && /Endspiel-Grundlagen/.test(tip.de) && /endgame basics/.test(tip.en) && /„Training“/.test(tip.de) && /“Training”/.test(tip.en)
    : tip === null;
}));

console.log(failed ? `${failed} Prüfung(en) fehlgeschlagen.` : 'Alle Prüfungen bestanden.');
process.exit(failed ? 1 : 0);
