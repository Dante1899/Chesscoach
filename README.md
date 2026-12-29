# Schachcoach

Schach gegen den Computer mit Live-Coaching auf Deutsch und Englisch, für macOS, iPadOS und iOS.
Links steht das Brett, rechts erklärt der Coach jeden Zug des Computers, bewertet die eigenen
Züge und zeigt den Plan der gewählten Eröffnung.

*English:* Schachcoach is a chess trainer for macOS, iPadOS and iOS. The board is on the left, a
live coach on the right explains every computer move, judges your moves and shows the plan of the
opening you chose. The whole app is available in German and English (Settings → Language); this
document is written in German.

## Was die App kann

- **Einstieg mit Empfehlung**: Beim ersten Start stellt die App vier kurze Fragen (Erfahrung,
  Übungsziel, Spielstil, Farbe) und schlägt daraus Eröffnung, Spielstärke, Coaching-Modus und die
  Häufigkeit der Vorausdenken-Fragen vor – mit Begründung, alles änderbar, jederzeit überspringbar
  und später unter Einstellungen („Empfehlung für mich“) wiederholbar. Wer die App schon in einer
  älteren Fassung benutzt hat, bekommt die Fragen nach dem Update einmal angeboten; Einstellungen
  und Lernstand bleiben dabei unverändert, solange nichts übernommen wird.
- **Zweigeteiltes Fenster**: Brett links, Coaching rechts. Die Trennlinie lässt sich verschieben,
  auf dem iPhone liegen beide Bereiche untereinander.
- **18 voreinstellbare Strategien** aus bekannten Eröffnungen, jeweils mit Grundidee, typischen
  Plänen, Warnhinweisen und einem kommentierten Zugbaum:
  - mit Weiß: Italienisch, Spanisch, Schottisch, Damengambit, Londoner System, Englisch
  - Gambits mit Weiß: Schottisches Gambit, Königsgambit, Evans-Gambit (ein Gambit opfert in der
    Eröffnung Material, meist einen Bauern, für schnellere Entwicklung und Angriff)
  - mit Schwarz: Offenes Spiel (1…e5), Sizilianisch, Französisch, Caro-Kann, Skandinavisch,
    Abgelehntes Damengambit, Slawisch, Königsindisch, Nimzo-Indisch
  - dazu „Freies Spiel“ ohne Vorgabe
- **Coaching als Reaktion auf jeden Computerzug**: Was bezweckt der Zug, welche Variante ist
  entstanden, was droht, welche Figur hängt.
- **Dein Plan**: empfohlener Zug mit Begründung, Alternativen und Pfeil auf dem Brett.
- **Plan aus der Stellung**: Nach der Eröffnung nennt der Coach bis zu drei konkrete Planschritte
  (z. B. „e-Linie besetzen“, „Minoritätsangriff“, „Freibauer vorrücken“) und ein Stellungsbild mit
  Stärken und Schwächen – Bauernstruktur, Königssicherheit, offene Linien, Vorposten, Läuferpaar.
  Antippen markiert die gemeinten Felder. Zugvorschläge sagen, zu welchem Planschritt sie passen.
- **Chancen und Grundsätze**: Lässt der Computer etwas zu, weist der Coach darauf hin. Verstöße
  gegen Eröffnungsgrundsätze (Dame zu früh, dieselbe Figur zweimal, Rochade verschleppt) benennt er
  auch dann, wenn der Zug rechnerisch spielbar ist.
- **Blick voraus**: Die nächsten Züge der Theorie oder der berechneten Hauptvariante lassen sich
  auf dem Brett durchspielen, samt den möglichen Antworten des Gegners.
- **Vorausdenken als Übung**: Auf Wunsch (aus, manchmal, oft) fragt der Coach vor der Antwort des
  Computers „Was spielt der Gegner jetzt?“ und nach der Eröffnung „Welcher Plan passt hier?“. Du
  wählst aus wenigen Möglichkeiten, der Coach löst auf und erklärt; die Trefferquote steht im
  Fortschritt.
- **Urteil über jeden eigenen Zug**: Buchzug, bester Zug, gut, ungenau, Fehler, grober Fehler,
  mit Widerlegung und besserem Zug. Fehler lassen sich zurücknehmen und neu versuchen.
- **Vier Coaching-Modi**: Begleiten (alles sofort), Fordern (erst die Idee, Zug auf Wunsch),
  Vorschlagen (siehe nächster Punkt), Nur Fehler.
- **Modus „Vorschlagen“**: Du ziehst zuerst selbst einen Zug als Vorschlag. Der Coach prüft ihn,
  bevor er gilt: Er bestätigt ihn oder nennt eine Alternative mit Begründung und zeigt beide Züge
  als Pfeile auf dem Brett. Danach entscheidest du – eigenen Zug spielen, die Alternative nehmen
  oder neu überlegen.
- **Sechs Spielstärken** des Computers und einstellbare Eröffnungstreue (bleibt im Buch oder
  weicht ab). Bei „Bleibt in der Theorie“ kommt die gewählte Eröffnung immer aufs Brett; erst
  danach wählt der Computer auch Nebenvarianten (als „Nebenvariante“ gekennzeichnet).
- **Erkennt die gespielte Eröffnung**: Der Coach richtet sich nach der Stellung, nicht nur nach
  der Auswahl. Wer mit eingestellter Italienischer Partie 3. d4 spielt, bekommt ab da die Theorie
  der Schottischen Partie (Hinweis „Eröffnung erkannt“); 4. Lc4 führt weiter ins Schottische
  Gambit. Zurücknehmen stellt die gewählte Strategie wieder her. Stellungen, die nur aus den
  Büchern der Gegenseite bekannt sind, beantwortet der Computer mit deren Theorie.
- **Rückblick** nach der Partie: Genauigkeit, Schlüsselmomente, Lernpunkte, Mitschrift, PGN
  und der Verlauf der Stellungsbewertung als Kurve (antippen springt zur Stellung).
- **Lernpfad je Eröffnung**: Sechs Schritte führen durch jede Strategie – Idee verstehen,
  Hauptvariante üben, Partie mit treuem Gegner, Fallen kennen, Partie mit Abweichungen,
  Nebenvarianten üben. Der Reiter „Training“ zeigt, was erledigt ist und was als Nächstes dran ist;
  ein Knopf startet den nächsten Schritt mit den passenden Einstellungen.
- **Training – Eröffnung üben**: Du spielst die Züge einer Eröffnung aus dem Gedächtnis, der
  Computer antwortet nach Buch (nur die Hauptvariante oder mit Abweichungen). Nach einem
  Fehlversuch gibt es einen Hinweis, nach dem zweiten zeigt der Coach den Zug. Am Ende steht,
  welche Züge noch nicht sitzen; von der erreichten Stellung aus lässt sich weiterspielen.
- **Training – Aus Fehlern lernen**: Fehler und grobe Fehler aus den eigenen Partien landen
  automatisch in einer Sammlung. Im Fehlertraining kommt die Stellung wieder, gesucht ist der
  bessere Zug. Gelöste Aufgaben werden nach 1, 4 und 12 Tagen wiederholt (verteiltes
  Wiederholen) und gelten nach vier richtigen Lösungen in Folge als gelernt.
- **Training – Fallen**: 69 typische Eröffnungsfallen zu den 18 Strategien, jede mit Stockfish
  nachgerechnet. Entweder bestrafst du den Fehler des Gegners oder du erkennst den verlockenden
  Zug, den du selbst nicht spielen darfst. Über jeder Aufgabe steht, worum es geht (wer wem die
  Falle stellt und was zu tun ist); danach fasst „Die Falle auf einen Blick“ Köder, Strafe,
  Erkennungszeichen und einen Merksatz zusammen. Nicht gelöste Fallen kommen wieder. Gerät eine Partie in
  eine bekannte Falle, weist der Coach rechtzeitig darauf hin.
- **Eigene Partien einlesen**: Eine Partie von Chess.com, Lichess oder aus einem anderen Programm
  als PGN einfügen, als Datei wählen oder ins Fenster ziehen. Die App erkennt die Eröffnung,
  analysiert die Partie (gründlich oder schnell, mit Fortschrittsanzeige und Abbruch) und zeigt
  denselben Rückblick wie nach einer eigenen Partie – Zug für Zug mit den Erklärungen des Coachs.
  Die gefundenen Fehler lassen sich mit einem Knopf ins Fehlertraining übernehmen. Die Partie
  verlässt das Gerät nicht.
- **Endspiel-Grundlagen**: Sechs Lektionen mit je fünf Aufgaben – Treppenmatt, Matt mit der Dame,
  Matt mit dem Turm, Quadratregel, Bauer zur Dame führen, Remis halten. In fünf der sechs
  Lektionen beurteilt der Coach jeden Zug exakt (aus vollständig berechneten Endspieltabellen,
  nicht geschätzt) und der Gegner verteidigt sich bestmöglich; das Treppenmatt mit zwei Türmen
  prüft der Rechenkern. Hinweise gibt es in drei Stufen: Idee, Figur, Zug.
- **Fortschritt**: Bilanz, Genauigkeit im Verlauf, Fehler je Partie und je Eröffnung die
  Ergebnisse und wie viele Züge du im Schnitt in der Theorie bleibst.
- Leise Töne bei Zügen und im Training (abschaltbar).
- Helle und dunkle Darstellung, Tastaturbedienung, Bedienungshilfen (VoiceOver-Beschriftungen).
- **Zwei Sprachen: Deutsch und Englisch.** Oberfläche, Coach, Eröffnungsnamen, alle Erklärungen
  der Eröffnungsbücher und die Notation (deutsch K D T L S und 0-0, englisch K Q R B N und O-O)
  wechseln gemeinsam. Beim ersten Start richtet sich die App nach der Sprache des Geräts; umstellen
  lässt sie sich jederzeit unter „Neue Partie“ und in den Einstellungen, auch mitten in der Partie.

## Aufbau

```
web/        die App selbst (HTML, CSS, JavaScript, ohne Fremdbibliotheken)
  js/i18n.js       Sprachwahl Deutsch/Englisch
  js/chess.js      Regelwerk, Zuggenerator, Notation
  js/engine.js     eigener Schachcomputer (Alpha-Beta-Suche): Gegner und Ersatz für die Analyse
  js/worker.js     Rechenkern im Hintergrund
  js/sf-client.js  Anbindung von Stockfish für die Analyse des Coachs
  stockfish/       Stockfish (WebAssembly), unverändert, mit eigener Lizenz
  js/book.js       Eröffnungsbuch (liest kommentierte Zugbäume)
  js/openings-*.js die Strategien (deutsch geschrieben)
  js/book-en.js    englische Fassung der Strategien (erzeugt, siehe „Sprachen“)
  js/coach.js      der Coach: macht aus Buch und Analyse verständliche Hinweise
  js/advisor.js    Empfehlung beim Einstieg
  js/path.js       Lernpfad je Eröffnung
  js/predict.js    Vorausdenken-Fragen
  js/traps.js      Eröffnungsfallen
  js/pgn.js        Einlesen eigener Partien (PGN)
  js/tablebase.js  Endspieltabellen (werden beim ersten Gebrauch berechnet)
  js/endgames.js   Endspiel-Lektionen
  js/profile.js    Lernstand
  js/board.js      Brettansicht
  js/app.js        Spielsteuerung und Oberfläche
native/     Xcode-Projekt, das die App als echte macOS-/iOS-App verpackt
i18n/       Übersetzungen der Eröffnungsbücher (deutsch und englisch nebeneinander), Glossar
tools/      Hilfsprogramme für die Übersetzung
tests/      automatische Prüfungen
```

Die native App ist eine schlanke SwiftUI-Hülle mit einer Web-Ansicht. Sie zeigt den Ordner `web`
aus dem App-Paket an. So gibt es genau einen Stand der Spiellogik für Mac, iPad und iPhone.

## Sprachen

Deutsch ist die Ausgangssprache. Die englischen Texte liegen an drei Stellen:

- **Oberfläche und Coach:** direkt im Code als Paar, deutsch zuerst: `t('Neue Partie', 'New game')`.
  Der Coach bildet englische Sätze mit eigenen Bausteinen, nicht Wort für Wort aus den deutschen.
- **Eröffnungsbücher:** Die Zugbäume in `web/js/openings-*.js` bleiben deutsch. Zu jedem Kommentar
  steht die englische Fassung in `i18n/en/<eröffnung>.json` (deutsch und englisch nebeneinander),
  die Namen aller Eröffnungen und Varianten in `i18n/en/names.json`. Daraus erzeugt
  `node tools/build-i18n.js` die Datei `web/js/book-en.js`, die die App lädt.
- **Menüs der Mac-App:** in `native/SchachCoach/SchachCoachApp.swift`; sie folgen der in der App
  gewählten Sprache.

Wird ein deutscher Kommentar geändert, passt seine Übersetzung nicht mehr dazu. Die App zeigt an
dieser Stelle dann den deutschen Text, und `node tests/i18n-test.js` nennt die Stelle. Ablauf für
neue oder geänderte Texte: `node tools/i18n-extract.js` (stellt die Texte zusammen), übersetzen
nach `i18n/GLOSSARY.md` und `i18n/TRANSLATING.md`, `node tools/i18n-check.js <eröffnung>` (prüft,
dass Züge und Felder mit dem Original übereinstimmen), `node tools/build-i18n.js --import`.

## Systemanforderungen

| | Mindestens | Empfohlen |
|---|---|---|
| Mac | macOS 12 (Monterey), Apple Silicon oder Intel | macOS 13 oder neuer |
| iPhone / iPad | iOS / iPadOS 16 | iPadOS 17 oder neuer für das geteilte Fenster |
| Zum Bauen | Xcode 14 auf einem Mac | aktuelles Xcode |
| Im Browser | Safari 15.4, Chrome 105, Firefox 110 | aktuelle Version |
| Speicherplatz | rund 5 MB | |
| Netzwerk | nicht erforderlich | |

Die Rechentiefe des Computers hängt von der Geschwindigkeit des Geräts ab. Die Bedenkzeit ist je
Zug begrenzt (höchstens rund 3,5 Sekunden auf der höchsten Stufe).

Die Analyse mit Stockfish braucht Safari 16.4 oder neuer, also macOS 13.3 und iOS/iPadOS 16.4.
Auf älteren Systemen (etwa macOS 12) startet Stockfish nicht; die App merkt das nach wenigen
Sekunden selbst und der Coach rechnet dann mit dem eigenen Rechenkern weiter. Alles andere
funktioniert unverändert.

Jeder Vorschlag von Stockfish wird gegengeprüft: Die App lässt die Stellung nach dem Zug noch
einmal aus Sicht des Gegners rechnen. Fällt das deutlich schlechter aus, gilt die Gegenprobe –
so empfiehlt der Coach kein „Opfer“, das einfach geschlagen wird.

## Als App bauen (Mac, iPad, iPhone)

1. `native/SchachCoach.xcodeproj` in Xcode öffnen.
2. Ziel „SchachCoach“ wählen, unter *Signing & Capabilities* das eigene Team eintragen und den
   Bundle Identifier `de.beispiel.schachcoach` durch einen eigenen ersetzen.
3. Oben als Ziel „My Mac“, ein iPhone oder ein iPad (Gerät oder Simulator) wählen, dann *Run*.

Für den Mac und den Simulator genügt eine kostenlose Apple-ID. Für ein eigenes iPhone oder iPad
reicht sie ebenfalls (die App muss dann alle sieben Tage neu installiert werden); für TestFlight
und den App Store ist das Apple Developer Program nötig.

Menübefehle auf dem Mac und mit iPad-Tastatur: Neue Partie ⌘N, Eigene Partie einlesen ⌘O, Zug zurück ⌘Z, Tipp ⌘T,
Brett drehen ⌘D, Strategie ⇧⌘S, Einstellungen ⌘,.

Das Projekt lässt sich mit `ruby native/generate_project.rb` neu erzeugen (benötigt das Gem
`xcodeproj`), falls Dateien hinzukommen.

**Stand der Prüfung:** Die Spiellogik und die Oberfläche in `web/` sind automatisch getestet,
auch in WebKit, der Browser-Technik von Safari und der Web-Ansicht der App (siehe unten). Die
Swift-Hülle und das Xcode-Projekt wurden ohne Mac erstellt und von mir nicht selbst übersetzt.
Das gilt besonders für die jüngsten Änderungen an der Hülle: der Menüpunkt „Eigene Partie
einlesen“, der Dateiauswahldialog auf dem Mac und die Auslieferung von Stockfish über
`schachcoach://`. Sollte Stockfish in der App nicht starten, zeigt die App das unter
Einstellungen → Analyse an und rechnet mit dem eigenen Rechenkern weiter.

**Wenn das Fenster leer bleibt:** Die App zeigt nach wenigen Sekunden eine Meldung mit dem Grund
an, statt leer zu bleiben. Bitte diesen Text weitergeben. In der Debug-Fassung lässt sich die
Oberfläche außerdem mit Safari untersuchen (Safari → Entwickler → Name des Geräts → Schachcoach).
Nach dem Austausch von Dateien in Xcode einmal *Product → Clean Build Folder* wählen.

## Im Browser starten

```
python3 -m http.server 8765 --directory web
```

Danach `http://localhost:8765` öffnen. Die Datei `web/index.html` lässt sich auch direkt öffnen;
dann rechnet der Computer im Hauptfenster statt im Hintergrund und etwas kürzer.

## Sicherheit und Datenschutz

- **Keine Netzwerkzugriffe.** Die App lädt nichts nach und sendet nichts. Schriften, Figuren und
  Skripte liegen im App-Paket.
- **Keine Konten, keine Werbung, kein Tracking, keine Analysedienste.** Die Datenschutzangabe
  (`PrivacyInfo.xcprivacy`) erklärt entsprechend: keine erhobenen Daten.
- **Lokale Daten:** Spielstand, Einstellungen und Lernstand (Partiearchiv mit Kennzahlen,
  Fehlersammlung, Übungsergebnisse, die letzten zehn eingelesenen Partien) liegen nur im lokalen
  Speicher der App und lassen sich in den Einstellungen löschen. Gespeicherte Daten werden beim
  Laden geprüft; die Notation wird aus der Zugliste neu berechnet.
- **Eingelesene Partien** werden als fremde Eingabe behandelt: Größe begrenzt (200 000 Zeichen),
  jeder Zug wird mit dem eigenen Regelwerk nachgespielt, Namen und Angaben werden gekürzt, von
  Steuerzeichen befreit und nur als Text angezeigt. Sie werden nirgendwohin übertragen.
- **macOS-Sandbox**, Hardened Runtime aktiv. Zwei Berechtigungen: (1) „Outgoing Connections
  (Client)“ – die Web-Ansicht des Systems (WKWebView) startet in einer Sandbox-App ohne sie nicht
  zuverlässig, auch nicht für mitgelieferte Inhalte; die App nutzt sie nicht, die Regeln im
  nächsten Punkt verbieten der Oberfläche jede Verbindung nach außen. (2) „User Selected File
  (Read Only)“ – nur damit „Datei wählen“ beim Einlesen einer Partie funktioniert; die App kann
  ausschließlich die eine Datei lesen, die du im Auswahldialog bestätigst, und nichts schreiben.
  Unter iOS fordert die App keine Berechtigungen an.
- **Abgeschottete Web-Ansicht:** Inhalte kommen ausschließlich aus dem App-Paket über das eigene
  Schema `schachcoach://`. Pfade außerhalb des Ordners `web` werden abgewiesen, fremde Adressen
  nie geöffnet. Eine strenge Content Security Policy erlaubt nur Dateien aus dem App-Paket
  (`connect-src 'self'` – gebraucht, damit Stockfish seine eigene Programmdatei nachladen kann)
  und verbietet eingebettete Skripte, eingebettete Stile und jede Verbindung nach außen.
- **Fremdcode:** Der einzige mitgelieferte fremde Programmteil ist Stockfish (siehe „Lizenzen“).
  Es läuft getrennt von der Oberfläche in einem eigenen Hintergrundprozess, bekommt eine eigene,
  noch engere Richtlinie (darf nur seine eigene Datei laden), erhält ausschließlich Züge, die das
  eigene Regelwerk geprüft hat, und seine Antworten werden als Daten gelesen, nie ausgeführt. Die
  Richtlinie erlaubt dafür das Übersetzen von WebAssembly (`'wasm-unsafe-eval'`); `eval` für
  JavaScript bleibt verboten. In den Einstellungen lässt sich Stockfish abschalten. Sonst gilt
  weiter: keine Bibliotheken, kein `eval`, kein `innerHTML`; Texte werden ausschließlich als Text
  eingefügt.
- **Keine Verschlüsselung im Sinne der Exportregeln** (`ITSAppUsesNonExemptEncryption = NO`).

## Tests

`npm test` führt alle Prüfungen ohne Browser aus, `npm run test:e2e` die Durchläufe im Browser
(benötigt Playwright und den Server aus „Im Browser starten“). Einzeln:

```
node tests/perft.js          # Zuggenerator gegen bekannte Stellungszahlen
node tests/engine-test.js    # Schachcomputer: Matts, Taktik, Selbstspiel
node tests/validate-book.js  # jeder Buchzug regelkonform und kommentiert
node tests/book-audit.js     # Faktencheck der Kommentare gegen die Stellung (Figuren, Angriffe, Fesselungen …)
node tests/book-stockfish.js # jeder Buchzug und jede Endstellung gegen Stockfish (benötigt stockfish; dauert lange)
node tests/coach-test.js     # Coach: Urteile und Warnungen
node tests/coach-test-en.js  # Coach auf Englisch: keine deutschen Reste, englische Notation
node tests/i18n-test.js      # englische Eröffnungsbücher: vollständig, aktuell, Züge und Felder wie im Original
node tests/profile-test.js   # Lernstand: Archiv, Fehlersammlung, Wiederholungsplan
node tests/advisor-test.js   # Empfehlung beim Einstieg
node tests/path-test.js      # Lernpfad
node tests/predict-test.js   # Vorausdenken-Fragen
node tests/validate-traps.js # jede Falle regelkonform, vollständig und zweisprachig
node tests/traps-stockfish.js # jede Falle gegen Stockfish (benötigt stockfish)
node tests/pgn-test.js       # Einlesen von PGN, auch fehlerhafte und bösartige Eingaben
node tests/endgame-test.js   # Endspieltabellen und Lektionen
node tests/sf-client-test.js # Stockfish-Anbindung mit nachgestelltem Programm
node tests/e2e.js            # Durchlauf im Browser (benötigt Playwright und den Server oben)
node tests/e2e-flows.js      # weitere Abläufe: Umwandlung, Aufgeben, gespeicherte Partien, ohne Web Worker
node tests/e2e-training.js   # Training: Eröffnung üben, Fehlertraining, Fortschritt
node tests/e2e-recognize.js  # Erkennung der gespielten Eröffnung, Wechsel und Zurücknehmen
node tests/e2e-english.js    # die App auf Englisch, Umschalten der Sprache mitten in der Partie
node tests/e2e-onboarding.js # Einstieg mit Empfehlung
node tests/e2e-path.js       # Lernpfad im Reiter Training
node tests/e2e-predict.js    # Vorausdenken-Fragen in der Partie
node tests/e2e-traps.js      # Fallen-Training und Fallenhinweise in der Partie
node tests/e2e-import.js     # eigene Partie einlesen, analysieren, Fehler übernehmen
node tests/e2e-endgames.js   # Endspiel-Lektionen
node tests/e2e-chance.js     # Chance vor Plan, Wortwahl bei gefesseltem Verteidiger
node tests/e2e-trapguide.js  # Fallen-Training: Rahmen „Worum es geht“, Überblick mit Erkennungszeichen und Merksatz
node tests/e2e-stockfish.js  # das mitgelieferte Stockfish im Browser, Ausfall und Rückfall
node tests/bench-stockfish-wasm.js # Urteilsqualität mit dem mitgelieferten Stockfish messen
node tests/bench-stockfish.js  # Urteilsqualität gegen Stockfish messen (benötigt stockfish; dauert Minuten)
node tests/bench-selfplay.js   # Spielstärke zweier Fassungen des Rechenkerns im Selbstspiel
node tests/webkit-check.js   # dieselbe Oberfläche in WebKit (Safari-Technik), siehe Kopf der Datei
```

Die Browser-Tests laufen in Chromium. Weil Safari und die Web-Ansicht der App auf WebKit beruhen
und sich im Layout unterscheiden können, prüft `webkit-check.js` Brett, Figuren und ein paar Züge
zusätzlich in WebKitGTK (Linux: Pakete `webkit2gtk-driver` und `xvfb`).

## Grenzen

- **Zwei Rechenkerne.** Der Computergegner ist eine eigene, kompakte Entwicklung: ein guter
  Trainingspartner mit sechs Stufen, aber kein Spitzenprogramm. Die Urteile und Empfehlungen des
  Coachs rechnet, wo es läuft, das mitgelieferte Stockfish (kleine Fassung, ein Rechenfaden); sonst
  der eigene Rechenkern. Welcher gerade rechnet, steht unter Einstellungen → Analyse.
- **Wie gut sind die Urteile?** Gemessen an Stockfish 16 auf einem Schreibtischrechner (dieselben
  Stellungen aus den Eröffnungsbüchern, alle Züge, `tests/bench-positions.json`): Mit dem
  mitgelieferten Stockfish trifft der Coach bei 85 % der Züge dieselbe Urteilsklasse, liegt bei
  0,6 % um zwei Klassen oder mehr daneben und hat von 435 groben Fehlern keinen übersehen. Mit dem
  eigenen Rechenkern sind es 73 %, 3,5 % und 3 übersehene von 435; ruhige Stellungsfehler
  (Tempoverlust, schwächende Bauernzüge) erkennt er nur etwa zur Hälfte. Die Messungen lassen sich
  mit `tests/bench-stockfish-wasm.js` und `tests/bench-stockfish.js` wiederholen.
- Auf langsamen Geräten kann die Bewertung eines Zugs einige Sekunden dauern; die Rechenzeit ist
  begrenzt, das Urteil fällt dann aus geringerer Tiefe.
- **Eingelesene Partien:** Gelesen wird die Hauptvariante einer normalen Partie aus der
  Grundstellung. Kommentare und Nebenvarianten in der Datei werden überlesen; Partien aus einer
  vorgegebenen Stellung und Schachvarianten (z. B. Chess960) lehnt die App mit Begründung ab. Die
  Analyse wird nicht gespeichert: Öffnest du eine eingelesene Partie später erneut, wird neu
  gerechnet.
- **Endspiel-Grundlagen** decken die sechs genannten Themen ab, keine Turm-, Leichtfiguren- oder
  Mehrbauernendspiele.
- **Fallen:** Die 69 Fallen sind eine Auswahl der bekanntesten, kein vollständiges Verzeichnis.
- Plan und Stellungsbild beruhen auf festen Regeln über Bauernstruktur, Königssicherheit und
  Figurenstellung, nicht auf Berechnung. Sie geben die Richtung an, ersetzen aber nicht das
  Nachrechnen des konkreten Zugs.
- Die Eröffnungsbäume decken Haupt- und gängige Nebenvarianten ab, nicht die gesamte Theorie.
  Verlässt eine Partie das Buch, arbeitet der Coach mit den Plänen der Eröffnung und Berechnung.
- Die Eröffnungszüge und ihre Erklärungen sind aus Schachwissen geschrieben und in drei Stufen
  geprüft: (1) Stockfish 16 über jeden der rund 3000 Buchzüge und die 326 Endstellungen aller
  Varianten, (2) die Variantennamen gegen die freie Eröffnungsliste von Lichess (`chess-openings`),
  (3) ein automatischer Faktencheck der Kommentare gegen die Stellung (`tests/book-audit.js`).
  Ergebnis der letzten Durchsicht: 319 von 326 Endstellungen sind für die Seite des Lernenden
  ausgeglichen oder besser als −0,8 Bauern. Die übrigen 7 liegen in Eröffnungen, die
  Schachprogramme grundsätzlich skeptisch sehen (Königsindisch, Skandinavisch, Königsgambit); das
  steht dort jeweils unter „Darauf musst du achten“.
- Der Faktencheck arbeitet mit Mustern („Springer f6“, „greift … an“, „fesselt“). Aussagen, die
  er nicht erfasst – etwa Pläne über mehrere Züge –, sind von Hand gelesen, aber nicht maschinell
  bewiesen. In tiefen Nebenvarianten stehen spielbare, nicht immer die meistgespielten Züge.

- **Englische Fassung:** Die rund 3000 englischen Buchtexte wurden übersetzt, vollständig gegengelesen und
  maschinell darauf geprüft, dass jeder Zug und jedes Feld mit dem deutschen Original übereinstimmt
  (`tests/i18n-test.js`). Geprüft ist damit der Inhalt, nicht jeder Stil: Einzelne Formulierungen können
  hölzern klingen. Beim Umschalten mitten in der Partie werden Buchzüge, Antworten des Computers, der
  aktuelle Plan, die Urteile über die eigenen Züge und die Notation in der neuen Sprache neu erzeugt.
  Der Name der App bleibt in beiden Sprachen „Schachcoach“.

## Lizenzen der mitgelieferten Bestandteile

- Figuren „Chessnut“ von Alexis Luengas, Apache-Lizenz 2.0 (`web/img/pieces/LICENSE.txt`)
- Schriften Bricolage Grotesque und Literata, SIL Open Font License 1.1 (`web/fonts/OFL.txt`)
- **Stockfish 19 Lite (WebAssembly)**, GNU General Public License Version 3 (GPL-3.0). Unverändert
  aus dem npm-Paket `stockfish` 19.0.2 übernommen; Wortlaut der Lizenz in
  `web/stockfish/COPYING.txt`, Herkunft, Prüfsummen und Fundstelle des vollständigen Quelltexts in
  `web/stockfish/README.txt` (https://github.com/nmrugg/stockfish.js, Ursprungsprojekt
  https://github.com/official-stockfish/Stockfish).

**Was die GPL für dich bedeutet.** Für den eigenen Gebrauch: nichts. Wer die App aber an andere
weitergibt (auch kostenlos), muss die Bedingungen der GPL-3.0 einhalten – mindestens den
Lizenztext mitliefern und den Quelltext von Stockfish zugänglich machen bzw. auf ihn verweisen.
Der Schachcoach spricht mit Stockfish nur über Textzeilen wie mit einem getrennten Programm; ob
das für eine Weitergabe der übrigen App unter anderen Bedingungen genügt, ist eine Rechtsfrage,
die diese Datei nicht beantwortet. Bekannt ist außerdem, dass sich die Nutzungsbedingungen des
App Store und die GPL nach verbreiteter Auffassung nicht vertragen. Wer die App veröffentlichen
will, hat zwei saubere Wege: den gesamten Schachcoach ebenfalls unter die GPL-3.0 stellen (für
den Vertrieb außerhalb des App Store) oder den Ordner `web/stockfish/` vor dem Bauen löschen –
die App läuft dann ohne jede weitere Änderung mit dem eigenen Rechenkern.
